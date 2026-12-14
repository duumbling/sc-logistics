import type { Location } from './model';
const rows=[
['Seraphim Station','Stanton','Crusader'],['Orison','Stanton','Crusader'],['Baijini Point','Stanton','ArcCorp'],['Area18','Stanton','ArcCorp'],['Lorville','Stanton','Hurston'],['Everus Harbor','Stanton','Hurston'],['New Babbage','Stanton','microTech'],['Port Tressler','Stanton','microTech'],['Grim HEX','Stanton','Yela'],['HUR-L1 Green Glade Station','Stanton','Hurston'],['HUR-L2 Faithful Dream Station','Stanton','Hurston'],['HUR-L3 Thundering Express Station','Stanton','Hurston'],['HUR-L4 Melodic Fields Station','Stanton','Hurston'],['HUR-L5 High Course Station','Stanton','Hurston'],['CRU-L1 Ambitious Dream Station','Stanton','Crusader'],['ARC-L1 Wide Forest Station','Stanton','ArcCorp'],['MIC-L1 Shallow Frontier Station','Stanton','microTech'],['SCD-1','Stanton',''],['Checkmate','Pyro','Monox'],['Orbituary','Pyro','Bloom'],['Ruin Station','Pyro','Terminus'],['Levski','Nyx','Delamar'],['Mining Outpost Shubin SCD-1','Stanton','Daymar'],['Benson Mining Outpost','Stanton','Yela'],['Rayari Kaltag Research Outpost','Stanton','Calliope'],['HDMS-Bezdek','Stanton','Arial'],['HDMS-Lathan','Stanton','Arial'],['HDMS-Edmond','Stanton','Hurston'],['HDMS-Oparei','Stanton','Hurston']
];
const key=(name:string,system:string)=>'loc:'+system.toLowerCase()+':'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
export const fallback={locations:rows.map(([name,system,region]):Location=>({id:key(name,system),name,system,region,kind:'Локация'})),goods:['Titanium','Aluminum','Agricium','Medical Supplies','Processed Food','Hydrogen','Quartz','Silicon','Waste','Scrap','Distilled Spirits','Sunset Berries','Copper','Tungsten','Iron','Stims','Laranite'],updated:''};
export type Catalog=typeof fallback;
export function getCatalog():Catalog{try{const c=JSON.parse(localStorage.getItem('sc-logistics.catalog.v1')||'null');if(c&&Array.isArray(c.locations)&&Array.isArray(c.goods))return c;}catch{}return fallback;}
export async function syncCatalog(old:Catalog):Promise<{catalog:Catalog;success:number}>{
 const base='https://api.uexcorp.uk/2.0/';
 const endpoints=['cities','space_stations','outposts','commodities'];
 const results=await Promise.allSettled(endpoints.map(async e=>{const r=await fetch(base+e,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error(e);const body=await r.json();if(!Array.isArray(body.data)||!body.data.length)throw Error(e);return {e,data:body.data as Record<string,unknown>[]};}));
 const m=new Map([...fallback.locations,...old.locations].map(l=>[l.id,l]));const goods=new Set([...fallback.goods,...old.goods]);let success=0;
 for(const r of results)if(r.status==='fulfilled'){success++;const {e,data}=r.value;for(const item of data){if(item.is_available_live===0||item.is_visible===0)continue;const name=typeof item.name==='string'?item.name.trim():'';if(!name)continue;if(e==='commodities'){goods.add(name);continue;}const system=String(item.star_system_name||'');if(!system)continue;const region=String(item.moon_name||item.planet_name||item.orbit_name||'');m.set(key(name,system),{id:key(name,system),name,system,region,kind:e==='cities'?'Город':e==='outposts'?'Аванпост':'Станция'});}}
 const catalog={locations:[...m.values()].sort((a,b)=>a.name.localeCompare(b.name)),goods:[...goods].sort(),updated:success?new Date().toISOString():old.updated};
 if(success)try{localStorage.setItem('sc-logistics.catalog.v1',JSON.stringify(catalog));}catch{}
 return {catalog,success};
}
