import {describe,it,expect} from 'vitest';
import {SHIPS} from './fleet';
import {HULLS} from './hulls';
describe('Ship silhouettes',()=>{
 it('provides a separate vector outline for every supported ship',()=>{
 expect(Object.keys(HULLS).sort()).toEqual(SHIPS.map(s=>s.id).sort());
 expect(new Set(Object.values(HULLS).map(h=>h.outline)).size).toBe(SHIPS.length);
 for(const ship of SHIPS){expect(HULLS[ship.id].outline).toMatch(/^M/);expect(HULLS[ship.id].panels.length).toBeGreaterThan(0);}
 });
 it('maps every cargo zone exactly once, within the viewBox',()=>{
 for(const ship of SHIPS){const zones=HULLS[ship.id].zones;expect(zones.map(z=>z.id).sort()).toEqual(ship.zones.map(z=>z.id).sort());for(const r of zones){expect(r.x).toBeGreaterThanOrEqual(0);expect(r.y).toBeGreaterThanOrEqual(0);expect(r.w).toBeGreaterThan(0);expect(r.h).toBeGreaterThan(0);expect(r.x+r.w).toBeLessThanOrEqual(240);expect(r.y+r.h).toBeLessThanOrEqual(320);}}
 });
 it('does not overlap interactive cargo zones',()=>{for(const ship of SHIPS){const zones=HULLS[ship.id].zones;for(const [i,a] of zones.entries())for(const b of zones.slice(i+1)){expect(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y).toBe(true);}}});
});
