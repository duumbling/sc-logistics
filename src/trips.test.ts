import {describe,it,expect} from 'vitest';
import {Box,Contract,Location,State,boxes,empty} from './model';
import {SHIPS,fitsShip,packShip} from './fleet';
import {planTrips,planVisits,canApplyTrip,applyTrip} from './trips';
const loc=(id:string,system='Stanton',region='Crusader'):Location=>({id,name:id,system,region,kind:'Station'});
const order=(id:string,from:Location,to:Location,counts:Contract['lines'][0]['counts']):Contract=>({id,name:id,pay:50000,color:'#53b8ef',lines:[{id:'a',from,to,cargo:'Titanium',counts}]});
const state=(...orders:Contract[]):State=>({...empty(),orders});
const titan=SHIPS[0],c1=SHIPS[2];
describe('Multi-trip planning',()=>{
 it('splits 20 SCU into three feasible Titan flights and includes each box once',()=>{
 const s=state(order('a',loc('A'),loc('B'),{1:0,2:0,4:5})),p=planTrips(s,titan);
 expect(p.trips.map(t=>t.scu)).toEqual([8,8,4]);expect(p.lowerBound).toBe(3);expect(p.unfit).toEqual([]);expect(p.deferred).toEqual([]);
 const ids=p.trips.flatMap(t=>t.boxes.map(b=>b.id));expect(ids.sort()).toEqual(boxes(s).map(b=>b.id).sort());
 for(const t of p.trips)expect(t.boxes.every(b=>fitsShip(titan,b,t.positions[b.id],t.positions,t.boxes))).toBe(true);
 });
 it('combines multiple orders in one flight',()=>{const s=state(order('a',loc('A'),loc('B'),{1:0,2:0,4:1}),order('b',loc('A'),loc('B'),{1:0,2:2,4:0}));const p=planTrips(s,titan);expect(p.trips).toHaveLength(1);expect(p.trips[0].visits).toHaveLength(2);expect(p.trips[0].visits[0].pickup).toHaveLength(3);expect(p.trips[0].visits[1].dropoff).toHaveLength(3);});
 it('distinguishes oversize crates from capacity overflow',()=>{const s=state(order('a',loc('A'),loc('B'),{1:2,2:0,4:0,32:1}));const p=planTrips(s,titan);expect(p.unfit.map(b=>b.size)).toEqual([32]);expect(p.trips[0].scu).toBe(2);expect(p.deferred).toEqual([]);});
 it('uses two separate C1 grids and never crosses their boundaries',()=>{const s=state(order('a',loc('A'),loc('B'),{1:0,2:0,4:0,32:3}));const p=planTrips(s,c1);expect(p.trips.map(t=>t.scu)).toEqual([64,32]);for(const t of p.trips)expect(t.boxes.every(b=>fitsShip(c1,b,t.positions[b.id],t.positions,t.boxes))).toBe(true);});
 it('respects pickup precedence, including same-stop cargo and cyclic destinations',()=>{const s=state(order('a',loc('A'),loc('B'),{1:1,2:0,4:0}),order('b',loc('B'),loc('A'),{1:1,2:0,4:0}),order('c',loc('B'),loc('B'),{1:1,2:0,4:0}));const all=boxes(s),visits=planVisits(all,loc('A'));const got=new Set<string>(),done=new Set<string>();for(const v of visits){for(const b of v.pickup){expect(got.has(b.id)).toBe(false);got.add(b.id);}for(const b of v.dropoff){expect(got.has(b.id)).toBe(true);expect(done.has(b.id)).toBe(false);done.add(b.id);}expect(v.onboard).toBe(got.size-done.size);}expect(done.size).toBe(all.length);expect(visits[visits.length-1].onboard).toBe(0);});
 it('counts system changes from the chosen start and keeps existing delivery order as a tie-breaker',()=>{const a=loc('A','Stanton'),b=loc('B','Pyro'),s=state(order('a',a,b,{1:1,2:0,4:0}));expect(planTrips(s,titan,'auto',b).jumps).toBe(2);expect(planTrips(s,titan,'auto',a).jumps).toBe(1);});
 it('preserves locked positions and refuses incompatible trip application',()=>{let s=packShip(state(order('a',loc('A'),loc('B'),{1:0,2:0,4:4})),titan);const id=Object.keys(s.positions)[0];s.positions[id].locked=true;const p=planTrips(s,titan);expect(p.trips[0].positions[id]).toEqual(s.positions[id]);expect(canApplyTrip(s,p.trips[0])).toBe(true);expect(canApplyTrip(s,p.trips[1])).toBe(false);expect(()=>applyTrip(s,titan,p.trips[1])).toThrow();});
 it('applying a trip never delivers or removes contracts and queues other boxes',()=>{const s=state(order('a',loc('A'),loc('B'),{1:0,2:0,4:5}));const p=planTrips(s,titan);const next=applyTrip(s,titan,p.trips[1]);expect(next.orders).toEqual(s.orders);expect(next.delivered).toEqual(s.delivered);expect(boxes(next)).toHaveLength(5);expect(Object.keys(next.positions).sort()).toEqual(p.trips[1].boxes.map(b=>b.id).sort());expect(s.positions).toEqual({});});
 it('reports unfinished work instead of claiming complete results at planning limit',()=>{const s=state(order('a',loc('A'),loc('B'),{1:0,2:0,4:100}),order('b',loc('A'),loc('B'),{1:0,2:0,4:100}),order('c',loc('A'),loc('B'),{1:0,2:0,4:1}));const p=planTrips(s,titan,'capacity');expect(p.trips).toHaveLength(100);expect(p.deferred).toHaveLength(1);});
});
