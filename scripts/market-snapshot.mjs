// Optional same-origin fallback for browsers where direct UEX requests fail.
import {mkdir,writeFile} from 'node:fs/promises';
if(process.env.CI){
 for(const base of ['https://api.uexcorp.uk/2.0/','https://api.uexcorp.space/2.0/']){
  try{
   const get=async path=>{const r=await fetch(base+path,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();if(!Array.isArray(data.data)||!data.data.length)throw Error('empty response');return data;};
   const [prices,terminals]=await Promise.all([get('commodities_prices_all'),get('terminals?type=commodity')]);
   await mkdir('public',{recursive:true});await writeFile('public/market-snapshot.json',JSON.stringify({fetchedAt:new Date().toISOString(),prices,terminals}));
   console.log('UEX snapshot: '+prices.data.length+' quotes, '+terminals.data.length+' terminals');break;
  }catch(e){console.warn('UEX snapshot unavailable at '+base+': '+e.message);}
 }
}
