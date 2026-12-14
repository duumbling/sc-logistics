import {SIZES,Size,dimensions,height} from './model';
import type {Ship} from './fleet';

type Raw=Record<string,unknown>;
export type Terminal={id:string;name:string;system:string;region:string;maxSize:Size|null;auto:boolean|null;lift:boolean|null;nqa:boolean|null};
export type Quote={commodityId:string;commodity:string;terminalId:string;buy:number|null;sell:number|null;stock:number|null;demand:number|null;sizes:Size[];at:number|null;version:string};
export type Market={quotes:Quote[];terminals:Terminal[];fetchedAt:string;source:'uex'|'snapshot'|'import'};
const num=(v:unknown):number|null=>{if(v===null||v===undefined||v===''||typeof v==='boolean')return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null;};
const str=(v:unknown)=>typeof v==='string'?v.trim():'';
const id=(v:unknown)=>{const n=num(v);return n!==null&&Number.isInteger(n)&&n>0?String(n):'';};
const flag=(v:unknown)=>num(v)===null?null:Number(v)===1;
const sizeList=(v:unknown):Size[]=>{const parts=Array.isArray(v)?v:String(v??'').split(/[|,;\s]+/);return SIZES.filter(s=>parts.some(p=>num(p)===s));};
const timestamp=(v:unknown)=>{const n=num(v);return n&&n>0?n*(n<1e12?1000:1):null;};
const unavailable=(r:Raw)=>[r.is_available,r.is_available_live,r.is_visible].some(x=>num(x)===0);
function rows(v:unknown):Raw[]{const r=Array.isArray(v)?v:(v as {data?:unknown;status?:string})?.data;if(!Array.isArray(r)||!r.length)throw Error('UEX: пустой или неверный ответ');return r.filter(x=>x&&typeof x==='object');}
export function normalizeMarket(prices:unknown,terminals:unknown,fetchedAt=new Date().toISOString(),source:Market['source']='uex'):Market{
 const ts=new Map<string,Terminal>();
 for(const r of rows(terminals)){const key=id(r.id);if(!key||unavailable(r)||str(r.type)&&str(r.type)!=='commodity')continue;
  const name=str(r.fullname)||str(r.name)||str(r.displayname);if(!name)continue;const sizes=sizeList(r.max_container_size??r.mcs);
  ts.set(key,{id:key,name,system:str(r.star_system_name),region:str(r.moon_name)||str(r.planet_name)||str(r.orbit_name),maxSize:sizes.length?sizes[sizes.length-1]:null,auto:flag(r.is_auto_load),lift:flag(r.has_freight_elevator),nqa:flag(r.is_nqa)});
 }
 const qs=new Map<string,Quote>();
 for(const r of rows(prices)){const commodityId=id(r.id_commodity),terminalId=id(r.id_terminal),commodity=str(r.commodity_name);
  if(!commodityId||!terminalId||!ts.has(terminalId)||!commodity||unavailable(r))continue;
  const buy=num(r.price_buy),sell=num(r.price_sell);if(!(buy&&buy>0)&&!(sell&&sell>0))continue;
  const q:Quote={commodityId,commodity,terminalId,buy:buy&&buy>0?buy:null,sell:sell&&sell>0?sell:null,stock:num(r.scu_buy),demand:num(r.scu_sell),sizes:sizeList(r.container_sizes),at:timestamp(r.date_modified)||timestamp(r.date_added),version:str(r.game_version)};
  const key=commodityId+':'+terminalId,old=qs.get(key);if(!old||(q.at??0)>=(old.at??0))qs.set(key,q);
 }
 if(!ts.size||!qs.size)throw Error('UEX: нет совместимых торговых записей');
 return {quotes:[...qs.values()],terminals:[...ts.values()],fetchedAt,source};
}
export function validateMarket(v:unknown):Market{
 const m=v as Market;if(!m||!Array.isArray(m.quotes)||!m.quotes.length||!Array.isArray(m.terminals)||!m.terminals.length||typeof m.fetchedAt!=='string'||!Number.isFinite(Date.parse(m.fetchedAt))||!['uex','snapshot','import'].includes(m.source))throw Error('Неверный формат рыночного кэша');
 const validAmount=(n:unknown)=>n===null||typeof n==='number'&&Number.isFinite(n)&&n>=0;
 const ids=new Set<string>();
 for(const t of m.terminals){if(!t||typeof t.id!=='string'||!t.id||ids.has(t.id)||typeof t.name!=='string'||typeof t.system!=='string'||typeof t.region!=='string'||!(t.maxSize===null||SIZES.includes(t.maxSize))||![t.auto,t.lift,t.nqa].every(x=>x===null||typeof x==='boolean'))throw Error('Неверный терминал');ids.add(t.id);}
 for(const q of m.quotes){if(!q||typeof q.commodityId!=='string'||typeof q.commodity!=='string'||!ids.has(q.terminalId)||![q.buy,q.sell,q.stock,q.demand,q.at].every(validAmount)||!Array.isArray(q.sizes)||!q.sizes.every(s=>SIZES.includes(s))||typeof q.version!=='string')throw Error('Неверная рыночная запись');}
 return m;
}
const KEY='sc-logistics.market.v1';
export function getMarket():Market|null{try{return validateMarket(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{return null;}}
export function saveMarket(m:Market){try{localStorage.setItem(KEY,JSON.stringify(m));}catch{/* usable in memory */}}
async function json(url:string,ms=12000){const r=await fetch(url,{signal:AbortSignal.timeout(ms)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
export async function fetchMarket():Promise<Market>{
 const bases=['https://api.uexcorp.uk/2.0/','https://api.uexcorp.space/2.0/'];
 for(const base of bases){try{const [p,t]=await Promise.all([json(base+'commodities_prices_all'),json(base+'terminals?type=commodity')]);return normalizeMarket(p,t);}catch{/* fallback */}}
 const snap=await json(new URL('market-snapshot.json',document.baseURI).href);return normalizeMarket(snap.prices,snap.terminals,snap.fetchedAt,'snapshot');
}
export async function fetchCommodityDetails(m:Market,commodityId:string):Promise<Market>{
 if(!/^\d+$/.test(commodityId))throw Error('Неверный товар');
 for(const base of ['https://api.uexcorp.uk/2.0/','https://api.uexcorp.space/2.0/']){
  try{const response=await json(base+'commodities_prices?id_commodity='+encodeURIComponent(commodityId));const details=new Map<string,Raw>();
   for(const r of rows(response)){if(id(r.id_commodity)===commodityId)details.set(id(r.id_terminal),r);}
   const quotes=m.quotes.map(q=>{if(q.commodityId!==commodityId)return q;const r=details.get(q.terminalId);if(!r)return q;const sizes=sizeList(r.container_sizes);return {...q,sizes:sizes.length?sizes:q.sizes,version:str(r.game_version)||q.version};});
   if(!quotes.some(q=>q.commodityId===commodityId&&q.sizes.length))throw Error('UEX не сообщил размеры');
   return {...m,quotes};
  }catch{/* try next host */}
 }
 throw Error('Размеры контейнеров не удалось уточнить через UEX.');
}
export function importMarket(v:unknown):Market{const x=v as {prices?:unknown;terminals?:unknown;fetchedAt?:string};if(x&&x.prices&&x.terminals)return normalizeMarket(x.prices,x.terminals,x.fetchedAt&&Number.isFinite(Date.parse(x.fetchedAt))?x.fetchedAt:new Date().toISOString(),'import');return {...validateMarket(v),source:'import'};}

export type TradeFilter={budget:number;reserve:number;capacity:number;system:string;origin:string;destination:string;commodity:string;sameSystem:boolean;knownSizes:boolean;allowUnknownQuantity:boolean;maxAgeHours:number;sort:'profit'|'roi'|'margin';loading:'any'|'auto'|'manual'};
export const defaultFilter:TradeFilter={budget:100000,reserve:0,capacity:0,system:'all',origin:'all',destination:'all',commodity:'all',sameSystem:true,knownSizes:false,allowUnknownQuantity:false,maxAgeHours:0,sort:'profit',loading:'any'};
export type TradeRoute={id:string;commodity:string;commodityId:string;origin:Terminal;destination:Terminal;buy:Quote;sell:Quote;quantity:number;size:Size;count:number;cost:number;revenue:number;profit:number;roi:number;margin:number;verifiedSizes:boolean;unknownQuantity:boolean;ageHours:number|null};
export function calculateTrade(qty:number,buy:number,sell:number,fee=0){const q=Math.max(0,Math.floor(qty)),cost=q*buy,revenue=q*sell,profit=revenue-cost-fee;return {quantity:q,cost,revenue,profit,roi:cost?profit/cost*100:0,margin:sell-buy};}
/** Construct a feasible uniform-container tiling per zone. This is a conservative
 * lower bound, not an optimal mixed-size arrangement. */
export function uniformSlots(ship:Ship,size:Size):number{
 return ship.zones.reduce((n,g)=>{if(size>g.maxSize)return n;const [w,h]=dimensions(size);const count=Math.max(Math.floor(g.width/w)*Math.floor(g.length/h),Math.floor(g.width/h)*Math.floor(g.length/w));return n+count*Math.floor(g.height/height(size));},0);
}
export function tradeLoad(ship:Ship,limit:number,sizes:Size[],slots?:Map<Size,number>):{quantity:number;size:Size;count:number}|null{
 let best:{quantity:number;size:Size;count:number}|null=null;
 for(const size of sizes){const count=Math.min(Math.floor(limit/size),slots?.get(size)??uniformSlots(ship,size));if(count<=0)continue;const quantity=count*size;if(!best||quantity>best.quantity||quantity===best.quantity&&count<best.count)best={quantity,size,count};}
 return best;
}
const permitted=(q:Quote,t:Terminal,size:Size)=>(t.maxSize===null||size<=t.maxSize)&&(!q.sizes.length||q.sizes.includes(size));
function age(a:Quote,b:Quote,now:number){return a.at===null||b.at===null?null:Math.max(0,(now-Math.min(a.at,b.at))/3600000);}
export function searchRoutes(m:Market,ship:Ship,f:TradeFilter,now=Date.now(),limit=150):{routes:TradeRoute[];matches:number}{
 const terminals=new Map(m.terminals.map(t=>[t.id,t])),groups=new Map<string,Quote[]>();
 for(const q of m.quotes){if(f.commodity!=='all'&&q.commodityId!==f.commodity)continue;const t=terminals.get(q.terminalId)!;if(!t||f.system!=='all'&&t.system!==f.system)continue;const g=groups.get(q.commodityId)??[];g.push(q);groups.set(q.commodityId,g);}
 const budget=Math.max(0,f.budget-f.reserve),capacity=Math.min(ship.capacity,f.capacity>0?Math.floor(f.capacity):ship.capacity),slots=new Map(SIZES.map(s=>[s,uniformSlots(ship,s)]));
 const routes:TradeRoute[]=[];let matches=0;
 const metric=(r:TradeRoute)=>f.sort==='roi'?r.roi:f.sort==='margin'?r.margin:r.profit;
 const order=(a:TradeRoute,b:TradeRoute)=>metric(b)-metric(a)||b.profit-a.profit||a.id.localeCompare(b.id);
 for(const group of groups.values()){
  const buyers=group.filter(q=>q.buy&&q.buy>0&&(f.origin==='all'||q.terminalId===f.origin));
  const sellers=group.filter(q=>q.sell&&q.sell>0&&(f.destination==='all'||q.terminalId===f.destination));
  for(const a of buyers){const o=terminals.get(a.terminalId)!;const price=a.buy!;if(price>budget||a.stock===0||a.stock===null&&!f.allowUnknownQuantity)continue;
   if(f.loading==='auto'&&o.auto!==true||f.loading==='manual'&&o.lift!==true)continue;
   for(const b of sellers){if(a.terminalId===b.terminalId||b.sell!<=price||b.demand===0||b.demand===null&&!f.allowUnknownQuantity)continue;
    const d=terminals.get(b.terminalId)!;if(f.sameSystem&&(!o.system||o.system!==d.system))continue;if(f.loading==='auto'&&d.auto!==true||f.loading==='manual'&&d.lift!==true)continue;
    const verifiedSizes=a.sizes.length>0&&b.sizes.length>0;if(f.knownSizes&&!verifiedSizes)continue;
    const sizes=SIZES.filter(s=>permitted(a,o,s)&&permitted(b,d,s));
    const aHours=age(a,b,now);if(f.maxAgeHours>0&&(aHours===null||aHours>f.maxAgeHours))continue;
    const available=Math.min(capacity,Math.floor(budget/price),a.stock??Infinity,b.demand??Infinity);
    const load=tradeLoad(ship,available,sizes,slots);if(!load)continue;
    const calc=calculateTrade(load.quantity,price,b.sell!);matches++;
    routes.push({id:a.commodityId+':'+a.terminalId+':'+b.terminalId,commodity:a.commodity,commodityId:a.commodityId,origin:o,destination:d,buy:a,sell:b,...load,...calc,verifiedSizes,unknownQuantity:a.stock===null||b.demand===null,ageHours:aHours});
    if(routes.length>limit*4){routes.sort(order);routes.length=limit;}
   }
  }
 }
 return {routes:routes.sort(order).slice(0,limit),matches};
}
