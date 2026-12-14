import {History,parseHistory} from './history';
import {Box,Position,State,Size,Grid,boxes,dimensions,height,normalizeRoute,parseState,stops,empty,pack,TITAN} from './model';
export type Zone=Grid&{id:string;name:string};
export type Ship={id:string;name:string;manufacturer:string;zones:Zone[];capacity:number;source:string};
const zone=(id:string,name:string,width:number,length:number,height:number,maxSize:number):Zone=>({id,name,width,length,height,maxSize});
const ship=(id:string,name:string,manufacturer:string,zones:Zone[]):Ship=>({id,name,manufacturer,zones,capacity:zones.reduce((s,z)=>s+z.width*z.length*z.height,0),source:'https://api.star-citizen.wiki/vehicles/'+id+'?version=4.10.3-LIVE.13165946'});
const mid=()=>[zone('mid-left','Средний отсек · левый',2,1,3,2),zone('mid-right','Средний отсек · правый',2,1,3,2)];
export const SHIPS:Ship[]=[
 ship(TITAN.id,'Avenger Titan','Aegis Dynamics',[zone('main','Основной отсек',2,4,1,4)]),
 ship('drak-cutlass-black','Cutlass Black','Drake Interplanetary',[zone('main','Основная сетка',4,5,2,16),zone('rear','Задняя сетка',1,3,2,2)]),
 ship('crus-spirit-c1','C1 Spirit','Crusader Industries',[zone('left','Левая сетка',2,8,2,32),zone('right','Правая сетка',2,8,2,32)]),
 ship('misc-freelancer','Freelancer','MISC',[...mid(),zone('rear','Задний отсек',2,9,3,32)]),
 ship('misc-freelancer-max','Freelancer MAX','MISC',[...mid(),zone('rear','Задний отсек',4,9,3,32)]),
 ship('rsi-constellation-taurus','Constellation Taurus','RSI',[zone('main','Основной грузовой лифт',4,14,3,32),zone('tail','Хвостовой отсек',2,3,1,4)]),
 ship('drak-caterpillar','Caterpillar','Drake Interplanetary',[zone('front','Носовой отсек · основная сетка',5,4,3,16),zone('front-extra','Носовой отсек · малая сетка',5,2,2,16),...Array.from({length:4},(_,i)=>[zone('module-'+(i+1),'Модуль '+(i+1)+' · основная сетка',4,6,4,24),zone('module-'+(i+1)+'-edge','Модуль '+(i+1)+' · торцевая сетка',4,1,2,2),zone('module-'+(i+1)+'-side','Модуль '+(i+1)+' · боковая сетка',1,5,4,2)]).flat()]),
 ship('crus-starlifter-c2','C2 Hercules','Crusader Industries',[zone('large','Основная сетка',8,15,4,32),zone('small','Малая сетка',6,9,4,32)])
];
export const findShip=(id:string)=>SHIPS.find(s=>s.id===id)??SHIPS[0];
export const zoneId=(p:Position,s:Ship)=>p.zone??s.zones[0].id;
export const level=(p:Position)=>p.z??0;
export function fitsShip(ship:Ship,b:Box,p:Position,positions:Record<string,Position>,all:Box[]):boolean{
 const id=zoneId(p,ship),g=ship.zones.find(z=>z.id===id);if(!g)return false;
 const [w,h]=dimensions(b.size,p.rot),z=level(p),d=height(b.size);
 if(b.size>g.maxSize||![p.x,p.y,z].every(Number.isInteger)||p.x<0||p.y<0||z<0||p.x+w>g.width||p.y+h>g.length||z+d>g.height)return false;
 return all.every(a=>{const q=positions[a.id];if(a.id===b.id||!q||zoneId(q,ship)!==id)return true;const [aw,ah]=dimensions(a.size,q.rot),az=level(q);return p.x+w<=q.x||q.x+aw<=p.x||p.y+h<=q.y||q.y+ah<=p.y||z+d<=az||az+height(a.size)<=z;});
}
export function moveShip(ship:Ship,b:Box,x:number,y:number,zone:string,z:number,positions:Record<string,Position>,all:Box[]):Position|null{
 const old=positions[b.id];if(old?.locked)return null;const p={x,y,zone,z,rot:old?.rot??false,locked:false};return fitsShip(ship,b,p,positions,all)?p:null;
}
export function rotateShip(ship:Ship,b:Box,positions:Record<string,Position>,all:Box[]):Position|null{
 const old=positions[b.id];if(!old||old.locked)return null;
 const [ow,oh]=dimensions(b.size,old.rot),[w,h]=dimensions(b.size,!old.rot);if(ow===oh)return null;
 const candidates:Position[]=[];
 for(let y=old.y-h+1;y<old.y+oh;y++)for(let x=old.x-w+1;x<old.x+ow;x++){const p={...old,x,y,rot:!old.rot};if(fitsShip(ship,b,p,positions,all))candidates.push(p);}
 candidates.sort((a,b)=>Math.abs(a.x-old.x)+Math.abs(a.y-old.y)-Math.abs(b.x-old.x)-Math.abs(b.y-old.y));return candidates[0]??null;
}
type Mode='route'|'size'|'order';
/** Bounded first-fit search on separate 3D occupancy grids. No cross-zone placement. */
export function packShip(state:State,ship:Ship,mode:Mode='route'):State{
 if(ship.id===TITAN.id){const p=pack(state,TITAN.grid,mode);return {...p,positions:Object.fromEntries(Object.entries(p.positions).map(([id,q])=>[id,{...q,zone:'main',z:0}]))};}
 const all=boxes(state),positions:Record<string,Position>={},occupancy=new Map(ship.zones.map(g=>[g.id,new Uint8Array(g.width*g.length*g.height)]));
 const index=(g:Zone,x:number,y:number,z:number)=>(z*g.length+y)*g.width+x;
 const eachCell=(g:Zone,b:Box,p:Position,fn:(i:number)=>boolean)=>{const [w,h]=dimensions(b.size,p.rot);for(let z=level(p);z<level(p)+height(b.size);z++)for(let y=p.y;y<p.y+h;y++)for(let x=p.x;x<p.x+w;x++)if(!fn(index(g,x,y,z)))return false;return true;};
 const mark=(g:Zone,b:Box,p:Position)=>{positions[b.id]=p;const cells=occupancy.get(g.id)!;eachCell(g,b,p,i=>{cells[i]=1;return true;});};
 for(const b of all){const p=state.positions[b.id];if(p?.locked&&fitsShip(ship,b,p,positions,all)){const g=ship.zones.find(g=>g.id===zoneId(p,ship))!;mark(g,b,p);}}
 const route=stops(state).map(l=>l.id),rank=(b:Box)=>Math.max(0,route.indexOf(b.to.id));
 // Big boxes first avoids fragmenting grids; route/grouping break ties.
 const sorted=all.filter(b=>!positions[b.id]).sort((a,b)=>b.size-a.size||(mode==='order'?a.order.localeCompare(b.order):rank(a)-rank(b)));
 for(const b of sorted){let best:{g:Zone;p:Position;score:number}|undefined;
  const orientations=dimensions(b.size)[0]===dimensions(b.size)[1]?[false]:[false,true];
  for(const g of ship.zones){if(b.size>g.maxSize)continue;const cells=occupancy.get(g.id)!;
   for(const rot of orientations){const [w,h]=dimensions(b.size,rot),d=height(b.size);
    for(let z=0;z<=g.height-d;z++)for(let y=0;y<=g.length-h;y++)for(let x=0;x<=g.width-w;x++){
     const p={x,y,z,zone:g.id,rot,locked:false};
     if(!eachCell(g,b,p,i=>cells[i]===0))continue;
     // Floor first; prefer smallest compatible bay, pack early stops near the ramp.
     const near=(y+h/2)/g.length,score=z*1000+g.width*g.length*g.height/1000+(mode==='route'?(1-near)*10:near)+x/100;
     if(!best||score<best.score)best={g,p,score};
    }
   }
  }if(best)mark(best.g,b,best.p);
 }
 return normalizeRoute({...state,positions});
}
export function parseShipState(v:unknown,ship:Ship):State{
 const s=parseState(v,true),all=boxes(s),positions:Record<string,Position>={};
 for(const b of all){const p=s.positions[b.id];if(!p)continue;if(typeof p.locked!=='boolean'||typeof p.rot!=='boolean'||!fitsShip(ship,b,p,positions,all))throw Error('Недопустимая раскладка корабля '+ship.name);positions[b.id]={...p,zone:zoneId(p,ship),z:level(p)};}
 return {...s,positions};
}
export type Fleet={active:string;manifests:Record<string,State>;history?:History};
export function getFleet():Fleet{
 try{const raw=localStorage.getItem('sc-logistics.fleet.v2');if(raw)return parseFleet(JSON.parse(raw));}catch{}
 try{const old=JSON.parse(localStorage.getItem('sc-logistics.v1')||'null');return {active:TITAN.id,manifests:{[TITAN.id]:parseShipState(old,SHIPS[0])}};}catch{return {active:TITAN.id,manifests:{[TITAN.id]:empty()}};}
}
export function parseFleet(v:unknown):Fleet{
 const f=v as Fleet;if(!f||typeof f.active!=='string'||!SHIPS.some(s=>s.id===f.active)||!f.manifests||typeof f.manifests!=='object')throw Error('Неверный формат флота');
 const manifests:Record<string,State>={};for(const ship of SHIPS){if(f.manifests[ship.id])manifests[ship.id]=parseShipState(f.manifests[ship.id],ship);}
 return {active:f.active,manifests,history:parseHistory(f.history??[])};
}
export function recommend(state:State):Ship|null{const bs=boxes(state),total=bs.reduce((n,b)=>n+b.size,0);if(!total)return null;
 for(const ship of [...SHIPS].sort((a,b)=>a.capacity-b.capacity)){if(ship.capacity<total)continue;const result=packShip({...state,positions:{}},ship);if(Object.keys(result.positions).length===bs.length)return ship;}return null;
}
