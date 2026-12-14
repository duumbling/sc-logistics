import {describe,it,expect} from 'vitest';
import {SHIPS} from './fleet';
import {HULLS} from './hulls';
import {hullLayout} from './hullLayout';
describe('3D hull cargo layout',()=>{
 it('maps all eight hulls with a finite positive scale and preserves cargo units',()=>{for(const ship of SHIPS){const l=hullLayout(ship);expect(l.scale).toBeGreaterThan(0);expect(Number.isFinite(l.scale)).toBe(true);expect(Object.keys(l.origins)).toHaveLength(ship.zones.length);for(const g of ship.zones){const r=HULLS[ship.id].zones.find(r=>r.id===g.id)!,o=l.origins[g.id];expect(o.x+g.width/2).toBeCloseTo((r.x+r.w/2-120)*l.scale);expect(o.z+g.length/2).toBeCloseTo((r.y+r.h/2-160)*l.scale);expect(g.width).toBeLessThanOrEqual(r.w*l.scale+1e-8);expect(g.length).toBeLessThanOrEqual(r.h*l.scale+1e-8);}}});
 it('never overlaps distinct cargo grids',()=>{for(const ship of SHIPS){const l=hullLayout(ship);for(const [i,a] of ship.zones.entries())for(const b of ship.zones.slice(i+1)){const p=l.origins[a.id],q=l.origins[b.id],eps=1e-8;expect(p.x+a.width<=q.x+eps||q.x+b.width<=p.x+eps||p.z+a.length<=q.z+eps||q.z+b.length<=p.z+eps).toBe(true);}}});
});
