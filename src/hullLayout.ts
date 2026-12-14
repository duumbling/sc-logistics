import {Ship} from './fleet';
import {HULLS} from './hulls';

export type HullLayout={scale:number;origins:Record<string,{x:number;z:number}>;width:number;length:number;height:number};
/** Fit real square cargo cells into the existing schematic zone rectangles.
 *  One global scale per ship; no stretching or overlap between zones. */
export function hullLayout(ship:Ship):HullLayout{
 const hull=HULLS[ship.id];if(!hull)throw Error('Missing hull: '+ship.id);
 const scale=Math.max(...ship.zones.map(g=>{const r=hull.zones.find(r=>r.id===g.id);if(!r)throw Error('Missing zone: '+g.id);return Math.max(g.width/r.w,g.length/r.h);}));
 const origins=Object.fromEntries(ship.zones.map(g=>{const r=hull.zones.find(r=>r.id===g.id)!;return [g.id,{x:(r.x+r.w/2-120)*scale-g.width/2,z:(r.y+r.h/2-160)*scale-g.length/2}];}));
 return {scale,origins,width:240*scale,length:320*scale,height:Math.max(...ship.zones.map(g=>g.height))};
}
