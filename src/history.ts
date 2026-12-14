import {Box,Contract,Location,Size,State,boxes,empty,parseState,SIZES,uid} from './model';
import type {Ship} from './fleet';

export type DeliveryRow={orderId:string;orderName:string;lineId:string;from:Location;to:Location;cargo:string;size:Size;count:number};
export type HistoryEvent={id:string;at:string;shipId:string;shipName:string;deliveries:DeliveryRow[];completed:Contract[]};
export type History=HistoryEvent[];
export const contractSCU=(c:Contract)=>c.lines.reduce((a,l)=>a+SIZES.reduce((n,size)=>n+size*(l.counts[size]??0),0),0);
export const deliveredSCU=(e:HistoryEvent)=>e.deliveries.reduce((n,r)=>n+r.size*r.count,0);
export const earned=(e:HistoryEvent)=>e.completed.reduce((n,c)=>n+c.pay,0);

/** Call only after a user-confirmed delivery, never after moving or repacking. */
export function deliveryEvent(before:State,after:State,ship:Pick<Ship,'id'|'name'>,at=new Date().toISOString(),id:string=uid()):HistoryEvent|null{
 const remaining=new Set(boxes(after).map(b=>b.id));
 const contracts=new Map(before.orders.map(o=>[o.id,o]));
 const remainingOrders=new Set(after.orders.map(o=>o.id));
 const rows=new Map<string,DeliveryRow>();
 for(const b of boxes(before)){if(remaining.has(b.id))continue;
  const o=contracts.get(b.order)!;const line=o.lines.find(l=>l.id===b.line)!;
  const key=JSON.stringify([b.order,b.line,b.size]),row=rows.get(key);
  if(row)row.count++;else rows.set(key,{orderId:o.id,orderName:o.name,lineId:line.id,from:{...line.from},to:{...line.to},cargo:b.cargo,size:b.size,count:1});
 }
 if(!rows.size)return null;
 const affected=new Set([...rows.values()].map(r=>r.orderId));
 return {id,at,shipId:ship.id,shipName:ship.name,deliveries:[...rows.values()],completed:before.orders.filter(o=>affected.has(o.id)&&!remainingOrders.has(o.id)).map(o=>structuredClone(o))};
}
export function parseHistory(v:unknown):History{
 if(!Array.isArray(v))throw Error('Неверный формат истории');
 const ids=new Set<string>();
 const isLoc=(l:Location)=>l&&['id','name','system','region','kind'].every(k=>typeof l[k as keyof Location]==='string')&&l.id&&l.name;
 for(const e of v as History){
  if(!e||typeof e.id!=='string'||!e.id||ids.has(e.id)||typeof e.at!=='string'||!Number.isFinite(Date.parse(e.at))||typeof e.shipId!=='string'||!e.shipId||typeof e.shipName!=='string'||!Array.isArray(e.deliveries)||!e.deliveries.length||!Array.isArray(e.completed))throw Error('Некорректная запись истории');
  ids.add(e.id);
  for(const r of e.deliveries){if(!r||!['orderId','orderName','lineId','cargo'].every(k=>typeof r[k as keyof DeliveryRow]==='string')||!r.orderId||!r.lineId||!isLoc(r.from)||!isLoc(r.to)||!SIZES.includes(r.size)||!Number.isSafeInteger(r.count)||r.count<1||r.count>100)throw Error('Некорректный груз в истории');}
  parseState({...empty(),orders:e.completed},true);
  if(e.completed.some(o=>!e.deliveries.some(r=>r.orderId===o.id)))throw Error('Некорректное завершение контракта');
 }
 return v as History;
}
export function dayKey(at:string|Date):string{
 const d=typeof at==='string'?new Date(at):at;
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function dateWindow(period:'all'|'today'|'7'|'30'|'custom',now=new Date()):{from:string;to:string}{
 if(period==='all'||period==='custom')return {from:'',to:''};
 const from=new Date(now);from.setDate(from.getDate()-(period==='today'?0:Number(period)-1));
 return {from:dayKey(from),to:dayKey(now)};
}
export type HistoryFilter={from?:string;to?:string;ship?:string;q?:string;completedOnly?:boolean};
export function filterHistory(history:History,f:HistoryFilter):History{
 const q=(f.q??'').trim().toLowerCase();
 return history.filter(e=>{const day=dayKey(e.at);return (!f.from||day>=f.from)&&(!f.to||day<=f.to)&&(!f.ship||f.ship==='all'||e.shipId===f.ship)&&(!f.completedOnly||e.completed.length>0)&&(!q||[e.shipName,...e.completed.map(c=>c.name),...e.deliveries.flatMap(r=>[r.orderName,r.cargo,r.from.name,r.to.name,r.from.system,r.to.system])].some(x=>x.toLowerCase().includes(q)));}).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
}
export type Metric={id:string;name:string;scu:number;containers:number;contracts:number;revenue:number};
export type DayMetric={day:string;revenue:number;scu:number;contracts:number};
export function summarize(history:History){
 let revenue=0,scu=0,containers=0,contracts=0,contractedSCU=0;
 const daily=new Map<string,DayMetric>(),ships=new Map<string,Metric>(),routes=new Map<string,Metric>(),goods=new Map<string,Metric>();
 const metric=(map:Map<string,Metric>,id:string,name:string)=>{let r=map.get(id);if(!r){r={id,name,scu:0,containers:0,contracts:0,revenue:0};map.set(id,r);}return r;};
 for(const e of history){
  const cash=earned(e),volume=deliveredSCU(e),count=e.deliveries.reduce((n,r)=>n+r.count,0);
  revenue+=cash;scu+=volume;containers+=count;contracts+=e.completed.length;contractedSCU+=e.completed.reduce((n,c)=>n+contractSCU(c),0);
  const day=dayKey(e.at),d=daily.get(day)??{day,revenue:0,scu:0,contracts:0};d.revenue+=cash;d.scu+=volume;d.contracts+=e.completed.length;daily.set(day,d);
  const ship=metric(ships,e.shipId,e.shipName);ship.scu+=volume;ship.containers+=count;ship.contracts+=e.completed.length;ship.revenue+=cash;
  for(const r of e.deliveries){const route=metric(routes,JSON.stringify([r.from.id,r.to.id]),r.from.name+' → '+r.to.name);const cargo=metric(goods,r.cargo,r.cargo);for(const x of [route,cargo]){x.scu+=r.size*r.count;x.containers+=r.count;}}
 }
 return {revenue,scu,containers,contracts,contractedSCU,average:contracts?revenue/contracts:0,perSCU:contractedSCU?revenue/contractedSCU:0,daily:[...daily.values()].sort((a,b)=>a.day.localeCompare(b.day)),ships:[...ships.values()].sort((a,b)=>b.revenue-a.revenue||b.scu-a.scu),routes:[...routes.values()].sort((a,b)=>b.scu-a.scu),goods:[...goods.values()].sort((a,b)=>b.scu-a.scu)};
}
export function historyCSV(history:History):string{
 const quote=(v:string|number)=>{let s=String(v);if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
 const rows:(string|number)[][]=[['Дата','Корабль','Тип записи','Контракт','Откуда','Куда','Товар','Размер SCU','Контейнеров','SCU','aUEC']];
 for(const e of history){
  for(const r of e.deliveries)rows.push([e.at,e.shipName,'Доставка',r.orderName,r.from.name,r.to.name,r.cargo,r.size,r.count,r.size*r.count,0]);
  for(const o of e.completed)rows.push([e.at,e.shipName,'Завершение',o.name,'','','',0,0,0,o.pay]);
 }
 return '\uFEFF'+rows.map(r=>r.map(quote).join(';')).join('\r\n');
}
