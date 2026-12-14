import {Box,Location,Position,State,boxes,dimensions,height,normalizeRoute} from './model';
import {Ship,packShip,fitsShip,zoneId} from './fleet';

export type Strategy='capacity'|'locality';
export type Visit={location:Location;pickup:Box[];dropoff:Box[];onboard:number};
export type Trip={id:number;boxes:Box[];positions:Record<string,Position>;visits:Visit[];scu:number;jumps:number};
export type TripPlan={trips:Trip[];unfit:Box[];deferred:Box[];lowerBound:number;total:number;visits:number;jumps:number;strategy:Strategy};
const volume=(bs:Box[])=>bs.reduce((n,b)=>n+b.size,0);
const compatible=(ship:Ship,b:Box)=>ship.zones.some(g=>b.size<=g.maxSize&&height(b.size)<=g.height&&[false,true].some(rot=>{const [w,h]=dimensions(b.size,rot);return w<=g.width&&h<=g.length;}));
const locality=(a:Location|undefined,b:Location)=>!a?0:a.id===b.id?0:a.system!==b.system?8:a.region&&b.region&&a.region===b.region?1:3;
const from=(b:Box)=>b.from??b.to;

/** A visit can unload already-picked boxes and collect new boxes at the same stop.
 * All containers of a trip fit together; this conservative approach never assumes
 * a delivery will free capacity before a later pickup. No invented distances. */
export function planVisits(bs:Box[],start?:Location,preferred:string[]=[]):Visit[]{
 const waiting=new Map<string,Box[]>(),onboard=new Map<string,Box[]>(),result:Visit[]=[];
 const locations=new Map<string,Location>();
 for(const b of bs){const l=from(b);locations.set(l.id,l);locations.set(b.to.id,b.to);const group=waiting.get(l.id)??[];group.push(b);waiting.set(l.id,group);}
 let previous=start,load=0;
 const ranks=new Map(preferred.map((id,i)=>[id,i]));
 while(waiting.size||onboard.size){
  const options=[...new Set([...waiting.keys(),...onboard.keys()])];
  const candidates=options.map(id=>({l:locations.get(id)!,collect:waiting.get(id)??[],drop:onboard.get(id)??[],cost:locality(previous,locations.get(id)!),rank:ranks.get(id)??preferred.length})).sort((a,b)=>a.cost-b.cost||Number(b.drop.length>0)-Number(a.drop.length>0)||(b.collect.length+b.drop.length)-(a.collect.length+a.drop.length)||a.rank-b.rank||a.l.name.localeCompare(b.l.name)||a.l.id.localeCompare(b.l.id));
  const {l,collect,drop}=candidates[0];
  const delivered=[...drop];onboard.delete(l.id);waiting.delete(l.id);load-=volume(drop);
  for(const b of collect){if(b.to.id===l.id)delivered.push(b);else{const group=onboard.get(b.to.id)??[];group.push(b);onboard.set(b.to.id,group);load+=b.size;}}
  result.push({location:l,pickup:collect,dropoff:delivered,onboard:load});previous=l;
 }
 return result;
}
function systemJumps(visits:Visit[],start?:Location):number{let last=start,n=0;for(const v of visits){if(last&&last.system!==v.location.system)n++;last=v.location;}return n;}
const MAX_TRIPS=100,MAX_BOXES=4000;
function build(s:State,ship:Ship,all:Box[],strategy:Strategy,start?:Location):TripPlan{
 const unfit=all.filter(b=>!compatible(ship,b)),eligible=all.filter(b=>compatible(ship,b));
 const locked=eligible.filter(b=>s.positions[b.id]?.locked);
 const lockedIds=new Set(locked.map(b=>b.id));
 const sorted=eligible.filter(b=>!lockedIds.has(b.id));
 const rank=(b:Box)=>{const i=s.route.indexOf(b.to.id);return i<0?s.route.length:i;};
 const bySize=(a:Box,b:Box)=>b.size-a.size||rank(a)-rank(b)||a.id.localeCompare(b.id);
 sorted.sort(strategy==='capacity'?bySize:(a,b)=>rank(a)-rank(b)||from(a).system.localeCompare(from(b).system)||from(a).id.localeCompare(from(b).id)||bySize(a,b));
 const bounded=[...locked,...sorted].slice(0,MAX_BOXES);
 let remaining=bounded.slice(),previous=start;
 const trips:Trip[]=[];const placedIds=new Set<string>();
 while(remaining.length&&trips.length<MAX_TRIPS){
  const first=trips.length===0,seed=remaining[0];
  const ordered=strategy==='locality'?[...remaining].sort((a,b)=>Number(first&&lockedIds.has(b.id))-Number(first&&lockedIds.has(a.id))||Number(b.to.id===seed.to.id)-Number(a.to.id===seed.to.id)||Number(from(b).id===from(seed).id)-Number(from(a).id===from(seed).id)||rank(a)-rank(b)||bySize(a,b)):remaining;
  const batch:Box[]=[];let sum=0;
  // Limit candidate work for large manifests; never omit a locked box from trip 1.
  for(const b of ordered){if(first&&lockedIds.has(b.id)||sum<ship.capacity*2){batch.push(b);sum+=b.size;}}
  const ids=new Set(batch.map(b=>b.id));
  const scoped:State={...s,positions:first?s.positions:{},delivered:[...s.delivered,...all.filter(b=>!ids.has(b.id)).map(b=>b.id)]};
  // This temporary delivered mask is local to the packing computation only.
  const provisional=packShip(scoped,ship,'route');
  const chosen=batch.filter(b=>provisional.positions[b.id]);
  if(!chosen.length)break;
  const visits=planVisits(chosen,previous,s.route);
  // Repack only this trip in the computed drop-off order, preserving fixed boxes.
  const chosenSet=new Set(chosen.map(b=>b.id));
  const order=[...new Set(visits.filter(v=>v.dropoff.length).map(v=>v.location.id))];
  const final=packShip({...scoped,route:order,delivered:[...s.delivered,...all.filter(b=>!chosenSet.has(b.id)).map(b=>b.id)]},ship,'route');
  const positions=chosen.every(b=>final.positions[b.id])?final.positions:provisional.positions;
  trips.push({id:trips.length+1,boxes:chosen,positions,visits,scu:volume(chosen),jumps:systemJumps(visits,previous)});
  previous=visits[visits.length-1]?.location??previous;
  for(const b of chosen)placedIds.add(b.id);
  remaining=remaining.filter(b=>!chosenSet.has(b.id));
 }
 const deferred=eligible.filter(b=>!placedIds.has(b.id));
 return {trips,unfit,deferred,lowerBound:Math.ceil(volume(eligible)/ship.capacity),total:volume(all),visits:trips.reduce((n,t)=>n+t.visits.length,0),jumps:trips.reduce((n,t)=>n+t.jumps,0),strategy};
}
export function planTrips(s:State,ship:Ship,mode:Strategy|'auto'='auto',start?:Location):TripPlan{
 const all=boxes(s);
 if(mode!=='auto')return build(s,ship,all,mode,start);
 const a=build(s,ship,all,'capacity',start),b=build(s,ship,all,'locality',start);
 // First complete as much as possible, then reduce trips, system transitions, visits.
 const key=(p:TripPlan)=>[volume(p.deferred),p.trips.length,p.jumps,p.visits];
 const x=key(a),y=key(b);for(let i=0;i<x.length;i++){if(x[i]!==y[i])return x[i]<y[i]?a:b;}return a;
}
export function canApplyTrip(s:State,trip:Trip):boolean{
 const all=boxes(s),ids=new Set(all.map(b=>b.id));
 if(!trip.boxes.length||!trip.boxes.every(b=>ids.has(b.id)))return false;
 return Object.entries(s.positions).every(([id,p])=>!p.locked||!!trip.positions[id]&&p.x===trip.positions[id].x&&p.y===trip.positions[id].y&&(p.z??0)===(trip.positions[id].z??0)&&(p.zone??'main')===(trip.positions[id].zone??'main')&&p.rot===trip.positions[id].rot&&trip.positions[id].locked);
}
export function applyTrip(s:State,ship:Ship,trip:Trip):State{
 if(!canApplyTrip(s,trip))throw Error('Рейс несовместим с текущими зафиксированными контейнерами.');
 const all=boxes(s),ids=new Set(trip.boxes.map(b=>b.id)),positions:Record<string,Position>={};
 for(const b of all){if(!ids.has(b.id))continue;const p=trip.positions[b.id];if(!p||!fitsShip(ship,b,p,positions,all))throw Error('Раскладка рейса устарела. Пересчитайте план.');positions[b.id]=p;}
 const route=[...new Set([...trip.visits.filter(v=>v.dropoff.length).map(v=>v.location.id),...s.route])];
 return normalizeRoute({...s,positions,route});
}
