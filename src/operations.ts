import {Box,Contract,Location,State,boxes,normalizeRoute,uid,parseState,empty} from './model';
export type Preferences={locations:string[];goods:string[];templates:Contract[]};
export const defaultPrefs=():Preferences=>({locations:[],goods:[],templates:[]});
export function parsePrefs(v:unknown):Preferences{
 const p=v as Preferences;
 if(!p||!Array.isArray(p.locations)||!p.locations.every(x=>typeof x==='string')||!Array.isArray(p.goods)||!p.goods.every(x=>typeof x==='string')||!Array.isArray(p.templates))throw Error('Неверные настройки');
 parseState({...empty(),orders:p.templates},true);
 return {locations:[...new Set(p.locations)],goods:[...new Set(p.goods)],templates:p.templates};
}
export function getPrefs():Preferences{try{return parsePrefs(JSON.parse(localStorage.getItem('sc-logistics.preferences.v1')||'null'));}catch{return defaultPrefs();}}
export function cloneContract(o:Contract):Contract{return {...structuredClone(o),id:uid(),lines:o.lines.map(l=>({...structuredClone(l),id:uid()}))};}
export function toggleFavorite(items:string[],id:string):string[]{return items.includes(id)?items.filter(x=>x!==id):[...items,id];}
export function matchesCargo(b:Box,active:string):boolean{
 if(active==='all')return true;
 if(active.startsWith('to:'))return b.to.id===active.slice(3);
 if(active.startsWith('from:'))return b.from?.id===active.slice(5);
 return b.order===active;
}
export function groups(s:State,by:'from'|'to'):{location:Location;orders:Contract[];scu:number;count:number}[]{
 const map=new Map<string,{location:Location;orders:Contract[];scu:number;count:number}>();
 const orderMap=new Map(s.orders.map(o=>[o.id,o]));
 for(const b of boxes(s)){const l=by==='to'?b.to:b.from;if(!l)continue;
  const g=map.get(l.id)??{location:l,orders:[],scu:0,count:0};g.scu+=b.size;g.count++;const o=orderMap.get(b.order)!;if(!g.orders.some(x=>x.id===o.id))g.orders.push(o);map.set(l.id,g);
 }
 return [...map.values()];
}
/** Deliver only the placed containers for this destination; leave queued cargo and other destinations untouched. */
export function deliverStop(s:State,id:string):State{
 const all=boxes(s),done=all.filter(b=>b.to.id===id&&s.positions[b.id]);
 if(!done.length)return s;
 const ids=new Set(done.map(b=>b.id)),affected=new Set(done.map(b=>b.order));
 const delivered=[...new Set([...s.delivered,...ids])];
 const finished=new Set([...affected].filter(o=>!all.some(b=>b.order===o&&!ids.has(b.id))));
 return normalizeRoute({...s,orders:s.orders.filter(o=>!finished.has(o.id)),delivered:delivered.filter(x=>!finished.has(x.split(':')[0])),positions:Object.fromEntries(Object.entries(s.positions).filter(([id])=>!ids.has(id)))});
}
const norm=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function distance(a:string,b:string){let prev=Array.from({length:b.length+1},(_,i)=>i),older=prev;for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++){let v=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,older[j-2]+1);row.push(v);}older=prev;prev=row;}return prev[b.length];}
export function searchScore(value:string,query:string):number{
 const a=norm(value),q=norm(query);if(!q)return 1;if(a===q)return 100;if(a.startsWith(q))return 80;if(a.includes(q))return 60;
 const words=a.split(' ');if(words.map(w=>w[0]).join('').startsWith(q)&&q.length>=2)return 45;
 if(q.length>=3&&words.some(w=>distance(w.slice(0,q.length),q)<= (q.length>=7?2:1)))return 30;
 if(q.length>=4&&distance(a,q)<=2)return 25;
 return 0;
}
