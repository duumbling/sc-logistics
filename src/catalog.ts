import type { Location } from './model';
const rows=[
['Seraphim Station','Stanton','Crusader'],['Orison','Stanton','Crusader'],['Baijini Point','Stanton','ArcCorp'],['Area18','Stanton','ArcCorp'],['Lorville','Stanton','Hurston'],['Everus Harbor','Stanton','Hurston'],['New Babbage','Stanton','microTech'],['Port Tressler','Stanton','microTech'],['Grim HEX','Stanton','Yela'],['HUR-L1 Green Glade Station','Stanton','Hurston'],['HUR-L2 Faithful Dream Station','Stanton','Hurston'],['HUR-L3 Thundering Express Station','Stanton','Hurston'],['HUR-L4 Melodic Fields Station','Stanton','Hurston'],['HUR-L5 High Course Station','Stanton','Hurston'],['CRU-L1 Ambitious Dream Station','Stanton','Crusader'],['ARC-L1 Wide Forest Station','Stanton','ArcCorp'],['MIC-L1 Shallow Frontier Station','Stanton','microTech'],['SCD-1','Stanton',''],['Checkmate','Pyro','Monox'],['Orbituary','Pyro','Bloom'],['Ruin Station','Pyro','Terminus'],['Levski','Nyx','Delamar'],['Mining Outpost Shubin SCD-1','Stanton','Daymar'],['Benson Mining Outpost','Stanton','Yela'],['Rayari Kaltag Research Outpost','Stanton','Calliope'],['HDMS-Bezdek','Stanton','Arial'],['HDMS-Lathan','Stanton','Arial'],['HDMS-Edmond','Stanton','Hurston'],['HDMS-Oparei','Stanton','Hurston']
];
export const locationKey=(name:string,system:string)=>'loc:'+system.toLowerCase()+':'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
export const fallback={locations:rows.map(([name,system,region]):Location=>({id:locationKey(name,system),name,system,region,kind:'Локация'})),goods:['Titanium','Aluminum','Agricium','Medical Supplies','Processed Food','Hydrogen','Quartz','Silicon','Waste','Scrap','Distilled Spirits','Sunset Berries','Copper','Tungsten','Iron','Stims','Laranite'],updated:'',sources:0};
export type Catalog=typeof fallback;
export function getCatalog():Catalog{try{const c=JSON.parse(localStorage.getItem('sc-logistics.catalog.v1')||'null');if(c&&Array.isArray(c.locations)&&Array.isArray(c.goods))return {...fallback,...c,sources:Number(c.sources)||0};}catch{}return fallback;}
export async function syncCatalog(old:Catalog):Promise<{catalog:Catalog;success:number}>{
 const base='https://api.uexcorp.uk/2.0/';
 const endpoints=['cities','space_stations','outposts','commodities'];
 const results=await Promise.allSettled(endpoints.map(async e=>{const r=await fetch(base+e,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error(e);const body=await r.json();if(body.status==='error'||!Array.isArray(body.data)||!body.data.length)throw Error(e);return {e,data:body.data as Record<string,unknown>[]};}));
 const m=new Map([...fallback.locations,...old.locations].map(l=>[l.id,l]));const goods=new Set([...fallback.goods,...old.goods]);let success=0;
 for(const r of results)if(r.status==='fulfilled'){success++;const {e,data}=r.value;for(const item of data){if(String(item.is_available_live)==='0'||String(item.is_visible)==='0')continue;const name=typeof item.name==='string'?item.name.trim():'';if(!name)continue;if(e==='commodities'){goods.add(name);continue;}const system=String(item.star_system_name||'');if(!system)continue;const region=String(item.moon_name||item.planet_name||item.orbit_name||'');m.set(locationKey(name,system),{id:locationKey(name,system),name,system,region,kind:e==='cities'?'Город':e==='outposts'?'Аванпост':'Станция'});}}
 const catalog={locations:[...m.values()].sort((a,b)=>a.name.localeCompare(b.name)),goods:[...goods].sort(),updated:success?new Date().toISOString():old.updated,sources:success||old.sources||0};
 if(success)try{localStorage.setItem('sc-logistics.catalog.v1',JSON.stringify(catalog));}catch{}
 return {catalog,success};
}

export function mergeLocalCatalog(c:Catalog,locations:Location[],goods:string[]):Catalog{
 return {...c,locations:[...new Map([...locations,...c.locations].map(l=>[l.id,l])).values()].sort((a,b)=>a.name.localeCompare(b.name)),goods:[...new Set([...c.goods,...goods.filter(Boolean)])].sort()};
}
export const catalogNeedsRefresh=(c:Catalog,now=Date.now())=>!c.updated||!Number.isFinite(Date.parse(c.updated))||now-Date.parse(c.updated)>(c.sources===4?24:1)*3600000;
