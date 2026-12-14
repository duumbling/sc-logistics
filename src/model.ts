export type Size=1|2|4|8|16|24|32;
export type Counts=Record<1|2|4,number>&Partial<Record<8|16|24|32,number>>;
export type Location={id:string;name:string;system:string;region:string;kind:string};
export type Contract={id:string;name:string;pay:number;color:string;lines:Line[]};
export type Line={id:string;from:Location;to:Location;cargo:string;counts:Counts};
export type Box={id:string;order:string;line:string;size:Size;cargo:string;from?:Location;to:Location;color:string};
export type Position={x:number;y:number;rot:boolean;locked:boolean;zone?:string;z?:number};
export type State={orders:Contract[];positions:Record<string,Position>;delivered:string[];route:string[]};
export type Grid={width:number;length:number;height:number;maxSize:number};
export const TITAN={id:'aegs-avenger-titan',name:'Aegis Avenger Titan',grid:{width:2,length:4,height:1,maxSize:4},capacity:8};
export const COLORS=['#53b8ef','#efb25c','#a5d77b','#d396ed','#ef8797','#55d5c1','#b5a2ff','#e1d06b'];
export const SIZES=[1,2,4,8,16,24,32] as const;
export function height(size:Size){return size>=8?2:1;}
export const empty=():State=>({orders:[],positions:{},delivered:[],route:[]});
export const uid=()=>globalThis.crypto?.randomUUID?.()??Math.random().toString(36).slice(2)+Date.now();
export function dimensions(size:Size,rot=false):[number,number] {const p:[number,number]=size>=4?[2,size===4?2:size/4]:size===2?[1,2]:[1,1];return rot?[p[1],p[0]]:p;}
export function boxes(s:State):Box[]{const done=new Set(s.delivered);return s.orders.flatMap(o=>o.lines.flatMap(l=>SIZES.flatMap(size=>Array.from({length:l.counts[size]??0},(_,i)=>({id:[o.id,l.id,size,i].join(':'),order:o.id,line:l.id,size,cargo:l.cargo,from:l.from,to:l.to,color:o.color}))))).filter(b=>!done.has(b.id));}
export function fits(g:Grid,b:Box,p:Position,other:Record<string,Position>,all:Box[]):boolean{
 const [w,h]=dimensions(b.size,p.rot);
 if(b.size>g.maxSize||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.y<0||p.x+w>g.width||p.y+h>g.length)return false;
 return all.every(a=>{const q=other[a.id];if(a.id===b.id||!q)return true;const [aw,ah]=dimensions(a.size,q.rot);return p.x+w<=q.x||q.x+aw<=p.x||p.y+h<=q.y||q.y+ah<=p.y;});
}
export function stops(s:State):Location[]{const m=new Map(boxes(s).map(b=>[b.to.id,b.to]));const keys=[...new Set([...s.route,...m.keys()])];return keys.flatMap(k=>m.has(k)?[m.get(k)!]:[]);}
export function normalizeRoute(s:State):State{return {...s,route:stops(s).map(l=>l.id)};}
export function pack(s:State,g:Grid=TITAN.grid,mode:'route'|'size'|'order'='route'):State {
 // Exact search for the first single-deck grid; geometry data lives outside UI.
 const all=boxes(s), pos:Record<string,Position>={};let mask=0;
 const bit=(b:Box,p:Position)=>{const [w,h]=dimensions(b.size,p.rot);let m=0;for(let y=p.y;y<p.y+h;y++)for(let x=p.x;x<p.x+w;x++)m|=1<<(y*g.width+x);return m;};
 if(g.width*g.length>24||g.height!==1)throw Error('Для этой сетки нужен расширенный алгоритм');
 for(const b of all){const p=s.positions[b.id];if(p?.locked&&fits(g,b,p,pos,all)){pos[b.id]=p;mask|=bit(b,p);}}
 const route=stops(s).map(l=>l.id);const rank=(b:Box)=>Math.max(0,route.indexOf(b.to.id));
 const sorted=all.filter(b=>!pos[b.id]).sort((a,b)=>mode==='route'?rank(a)-rank(b)||b.size-a.size:mode==='order'?a.order.localeCompare(b.order)||b.size-a.size:b.size-a.size||rank(a)-rank(b));
 const limit:Record<number,number>={};const candidates=sorted.filter(b=>b.size<=g.maxSize&&(limit[b.size]=(limit[b.size]??0)+1)<=Math.floor(g.width*g.length/b.size));
 const choices=candidates.map(b=>{const list:{p:Position;m:number;score:number}[]=[];for(const rot of b.size===2||b.size>=16?[false,true]:[false]){const [w,h]=dimensions(b.size,rot);for(let y=0;y<=g.length-h;y++)for(let x=0;x<=g.width-w;x++){const p={x,y,rot,locked:false};const near=y+(h-1)/2;const priority=mode==='route'?Math.max(1,route.length-rank(b)):1;const score=b.size*100000+priority*near*b.size*10;list.push({p,m:bit(b,p),score});}}return list;});
 type Sol={score:number;placements:[string,Position][]};const memo=new Map<string,Sol>();
 function dfs(i:number,used:number):Sol{if(i===candidates.length)return {score:0,placements:[]};const key=i+':'+used;const cached=memo.get(key);if(cached)return cached;let best=dfs(i+1,used);for(const c of choices[i])if(!(c.m&used)){const n=dfs(i+1,used|c.m);if(c.score+n.score>best.score)best={score:c.score+n.score,placements:[[candidates[i].id,c.p],...n.placements]};}memo.set(key,best);return best;}
 for(const [id,p] of dfs(0,mask).placements)pos[id]=p;
 return normalizeRoute({...s,positions:pos});
}
export function deliver(s:State,id:string):State{const b=boxes(s).find(b=>b.id===id);if(!b)return s;const delivered=[...s.delivered,id],positions={...s.positions};delete positions[id];const next={...s,delivered,positions};if(!boxes(next).some(x=>x.order===b.order))return removeOrder(next,b.order);return normalizeRoute(next);}
export function removeOrder(s:State,id:string):State{return normalizeRoute({...s,orders:s.orders.filter(o=>o.id!==id),positions:Object.fromEntries(Object.entries(s.positions).filter(([key])=>!key.startsWith(id+':'))),delivered:s.delivered.filter(key=>!key.startsWith(id+':'))});}
export function parseState(v:unknown,skipPositions=false):State{
 const s=v as State;if(!s||!Array.isArray(s.orders)||!Array.isArray(s.delivered)||!Array.isArray(s.route)||!s.positions||typeof s.positions!=='object')throw Error('Неверный формат резервной копии');
 const loc=(l:Location)=>l&&['id','name','system','region','kind'].every(k=>typeof l[k as keyof Location]==='string')&&l.id&&l.name;
 const orderIds=new Set<string>();for(const o of s.orders){if(!o||typeof o.id!=='string'||!o.id||o.id.includes(':')||orderIds.has(o.id)||typeof o.name!=='string'||typeof o.color!=='string'||!/^#[0-9a-f]{6}$/i.test(o.color)||!Number.isSafeInteger(o.pay)||o.pay<0||!Array.isArray(o.lines)||!o.lines.length)throw Error('Неверный контракт');orderIds.add(o.id);const ids=new Set<string>();for(const l of o.lines){if(!l||typeof l.id!=='string'||!l.id||l.id.includes(':')||ids.has(l.id)||!loc(l.from)||!loc(l.to)||typeof l.cargo!=='string'||!l.counts||!SIZES.every(n=>Number.isInteger(l.counts[n]??0)&&(l.counts[n]??0)>=0&&(l.counts[n]??0)<=100)||!SIZES.some(n=>(l.counts[n]??0)>0))throw Error('Неверная строка груза');ids.add(l.id);}}
 if(!s.delivered.every(x=>typeof x==='string')||!s.route.every(x=>typeof x==='string'))throw Error('Неверные идентификаторы');
 if(skipPositions)return normalizeRoute(s);
 const all=boxes(s);const positions:Record<string,Position>={};for(const b of all){const p=s.positions[b.id];if(p){if(typeof p.rot!=='boolean'||typeof p.locked!=='boolean'||!fits(TITAN.grid,b,p,positions,all))throw Error('Недопустимая раскладка');positions[b.id]=p;}}
 return normalizeRoute({...s,positions});
}

/** Snap the grabbed point to the nearest grid anchor without shifting the box under the pointer. */
export function dragAnchor(clientX:number,clientY:number,left:number,top:number,pitchX:number,pitchY:number,grabX:number,grabY:number):{x:number;y:number}{
 return {x:Math.round((clientX-left-grabX)/pitchX),y:Math.round((clientY-top-grabY)/pitchY)};
}
export function moveTarget(g:Grid,b:Box,x:number,y:number,positions:Record<string,Position>,all:Box[]):Position|null{
 const old=positions[b.id];if(old?.locked)return null;
 const p={x,y,rot:old?.rot??false,locked:false};
 return fits(g,b,p,positions,all)?p:null;
}
/** Rotate in place, or use the nearest overlapping legal anchor when at the edge. */
export function rotationTarget(g:Grid,b:Box,positions:Record<string,Position>,all:Box[]):Position|null{
 const old=positions[b.id];if(!old||old.locked||b.size!==2)return null;
 const [ow,oh]=dimensions(b.size,old.rot),[w,h]=dimensions(b.size,!old.rot);
 const candidates:Position[]=[];
 for(let y=old.y-h+1;y<old.y+oh;y++)for(let x=old.x-w+1;x<old.x+ow;x++){
  const p={...old,x,y,rot:!old.rot};if(fits(g,b,p,positions,all))candidates.push(p);
 }
 candidates.sort((a,b)=>Math.abs(a.x-old.x)+Math.abs(a.y-old.y)-Math.abs(b.x-old.x)-Math.abs(b.y-old.y));
 return candidates[0]??null;
}
