import {useMemo,useState} from 'react';
import {Catalog} from './catalog';
import {SHIPS} from './fleet';
import {Preferences,searchScore,toggleFavorite} from './operations';
import ShipSilhouette from './ShipSilhouette';
type Props={catalog:Catalog;preferences:Preferences;onPrefs:(p:Preferences)=>void;onRefresh:()=>void;busy:boolean;status:string;onClose:()=>void};
export default function CatalogPage({catalog,preferences,onPrefs,onRefresh,busy,status,onClose}:Props){
 const [tab,setTab]=useState<'locations'|'goods'|'ships'|'systems'>('locations'),[q,setQ]=useState(''),[system,setSystem]=useState('all'),[kind,setKind]=useState('all'),[only,setOnly]=useState(false);
 const systems=[...new Set(['Stanton','Pyro','Nyx',...catalog.locations.map(l=>l.system)])].sort();
 const kinds=[...new Set(catalog.locations.map(l=>l.kind))].sort();
 const locations=useMemo(()=>catalog.locations.filter(l=>(system==='all'||system===l.system)&&(kind==='all'||kind===l.kind)&&(!only||preferences.locations.includes(l.id))).map(l=>({l,score:Math.max(searchScore(l.name,q),searchScore(l.system+' '+l.region,q))})).filter(x=>x.score).sort((a,b)=>b.score-a.score||Number(preferences.locations.includes(b.l.id))-Number(preferences.locations.includes(a.l.id))||a.l.name.localeCompare(b.l.name)).map(x=>x.l),[catalog,q,system,kind,only,preferences]);
 const goods=catalog.goods.filter(g=>searchScore(g,q)&&(!only||preferences.goods.includes(g))).sort((a,b)=>searchScore(b,q)-searchScore(a,q)||Number(preferences.goods.includes(b))-Number(preferences.goods.includes(a))||a.localeCompare(b));
 const ships=SHIPS.filter(s=>searchScore(s.name+' '+s.manufacturer,q));
 const systemRows=systems.filter(s=>searchScore(s,q));
 const star=(on:boolean,fn:()=>void,label:string)=><button type="button" className={'favorite '+(on?'on':'')} aria-label={(on?'Убрать из избранного: ':'В избранное: ')+label} aria-pressed={on} onClick={fn}>{on?'★':'☆'}</button>;
 return <section className="panel catalog-page"><div className="panel-head"><div><small>REFERENCE DATABASE</small><h2>Игровые справочники</h2></div><button onClick={onClose}>← К планировщику</button></div>
 <div className="catalog-intro"><div><b>Данные UEX и локальный каталог</b><small>{catalog.updated?'Последняя успешная синхронизация: '+new Date(catalog.updated).toLocaleString('ru-RU'):'Локальный резервный каталог · неполный'}</small><small>{status}</small></div><button className="primary" onClick={onRefresh} disabled={busy}>{busy?'Обновляем…':'↻ Обновить данные'}</button></div>
 <div className="catalog-tabs">{([{id:'locations',label:'Локации',n:catalog.locations.length},{id:'goods',label:'Товары',n:catalog.goods.length},{id:'ships',label:'Корабли',n:SHIPS.length},{id:'systems',label:'Системы',n:systems.length}] as const).map(t=><button key={t.id} className={tab===t.id?'active':''} onClick={()=>{setTab(t.id);setQ('');setOnly(false);}}>{t.label} <small>{t.n}</small></button>)}</div>
 <div className="catalog-filters"><input aria-label="Поиск по справочнику" placeholder="Поиск по названию…" value={q} onChange={e=>setQ(e.target.value)}/>{tab==='locations'&&<><select aria-label="Звёздная система" value={system} onChange={e=>setSystem(e.target.value)}><option value="all">Все системы</option>{systems.map(s=><option key={s}>{s}</option>)}</select><select aria-label="Тип локации" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">Все типы</option>{kinds.map(k=><option key={k}>{k}</option>)}</select></>}{(tab==='locations'||tab==='goods')&&<button className={only?'active':''} onClick={()=>setOnly(v=>!v)}>★ Избранное</button>}</div>
 <div className="catalog-rows">
 {tab==='locations'&&locations.map(l=><div key={l.id} className="catalog-row"><div><b>{l.name}</b><small>{l.system} · {l.region||'—'} · {l.kind}</small></div>{star(preferences.locations.includes(l.id),()=>onPrefs({...preferences,locations:toggleFavorite(preferences.locations,l.id)}),l.name)}</div>)}
 {tab==='goods'&&goods.map(g=><div className="catalog-row" key={g}><b>{g}</b>{star(preferences.goods.includes(g),()=>onPrefs({...preferences,goods:toggleFavorite(preferences.goods,g)}),g)}</div>)}
 {tab==='ships'&&ships.map(s=><div key={s.id} className="catalog-row"><ShipSilhouette ship={s} mini/><div className="catalog-ship"><b>{s.name}</b><small>{s.manufacturer} · {s.zones.length} сеток</small><small>{s.zones.map(z=>z.width+'×'+z.length+'×'+z.height).join(' · ')}</small></div><strong>{s.capacity} SCU</strong></div>)}
 {tab==='systems'&&systemRows.map(s=><div key={s} className="catalog-row"><b>{s}</b><button onClick={()=>{setSystem(s);setKind('all');setQ('');setTab('locations');}}>Локации · {catalog.locations.filter(l=>l.system===s).length}</button></div>)}
 {(tab==='locations'?locations.length:tab==='goods'?goods.length:tab==='ships'?ships.length:systemRows.length)===0&&<p className="empty">Ничего не найдено</p>}
 </div><p className="hint">Справочник кораблей содержит только модели с реализованной грузовой сеткой. UEX — данные сообщества; полнота зависит от ответа сервиса. Избранное хранится в браузере.</p></section>;
}
