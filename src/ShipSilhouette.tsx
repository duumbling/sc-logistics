import {matchesCargo} from './operations';
import {useId} from 'react';
import {HULLS} from './hulls';
import {Ship,zoneId,level} from './fleet';
import {Box,Position,dimensions,height} from './model';
type Props={ship:Ship;zone?:string;layer?:number;all?:Box[];positions?:Record<string,Position>;active?:string;onZone?:(id:string)=>void;mini?:boolean};
const NO_BOXES:Box[]=[];const NO_POSITIONS:Record<string,Position>={};
export default function ShipSilhouette({ship,zone,layer=0,all=NO_BOXES,positions=NO_POSITIONS,active='all',onZone,mini=false}:Props){
 const uid=useId(),hull=HULLS[ship.id];if(!hull)return null;
 const gradient='hull-'+uid;
 const drawing=<svg className={mini?'hull-icon':'hull-map'} viewBox="0 0 240 320" role={mini?'img':undefined} aria-label={'Силуэт '+ship.name+', вид сверху'} aria-hidden={mini?true:undefined}>
 <defs><linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#344c60"/><stop offset="1" stopColor="#1c2e3e"/></linearGradient></defs>
 <path d={hull.outline} fill={'url(#'+gradient+')'} stroke="#718fa5" strokeWidth={mini?4:1.6} strokeLinejoin="round"/>
 {hull.panels.map((d,i)=><path key={i} d={d} fill="none" stroke="#7997ad" strokeOpacity=".33" strokeWidth="1.15" strokeLinejoin="round"/>)}
 {!mini&&hull.zones.map(r=>{
  const g=ship.zones.find(g=>g.id===r.id);if(!g)return null;
  const cargo=all.filter(b=>positions[b.id]&&zoneId(positions[b.id],ship)===r.id);
  const used=cargo.reduce((a,b)=>a+b.size,0),cap=g.width*g.length*g.height,current=r.id===zone,shownLayer=current?layer:0;
  const visible=cargo.filter(b=>level(positions[b.id])<=shownLayer&&shownLayer<level(positions[b.id])+height(b.size));
  return <g key={r.id} className={'hull-zone '+(current?'current':'')} role="button" tabIndex={0} aria-pressed={current} aria-label={g.name+' · '+used+' / '+cap+' SCU'} onClick={()=>onZone?.(r.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onZone?.(r.id);}}}>
   <title>{g.name} · {used}/{cap} SCU</title>
   <rect className="hull-zone-base" x={r.x} y={r.y} width={r.w} height={r.h} rx="1.5"/>
   {visible.map(b=>{const p=positions[b.id],[w,h]=dimensions(b.size,p.rot),cw=r.w/g.width,ch=r.h/g.length;return <rect key={b.id} x={r.x+p.x*cw+.35} y={r.y+p.y*ch+.35} width={Math.max(.1,w*cw-.7)} height={Math.max(.1,h*ch-.7)} rx=".5" fill={b.color} opacity={matchesCargo(b,active)? .85:.2} pointerEvents="none"/>;})}
   <rect className="hull-zone-outline" x={r.x} y={r.y} width={r.w} height={r.h} rx="1.5" fill="none"/>
  </g>;
 })}
 </svg>;
 if(mini)return drawing;
 return <aside className="hull-overview"><div className="hull-label"><span>ВИД СВЕРХУ</span><span>↑ НОС</span></div>{drawing}<div className="hull-legend"><span className="hull-swatch"/>Активная сетка</div><small>Выбери отсек на силуэте</small><small className="hull-note">Условный контур · не в масштабе</small></aside>;
}
