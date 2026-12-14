import {describe,it,expect} from 'vitest';
import {empty,pack,boxes,deliver,removeOrder,parseState,TITAN,dimensions,fits,type Contract,type State} from './model';
const loc=(id:string)=>({id,name:id,system:'Stanton',region:'',kind:'Station'});
const order=(id:string,counts:{1:number;2:number;4:number},to=id):Contract=>({id,name:id,pay:50000,color:'#53b8ef',lines:[{id:'a',from:loc('origin'),to:loc(to),cargo:'Titanium',counts}]});
const withOrders=(...orders:Contract[]):State=>({...empty(),orders});
describe('Titan planner',()=>{
 it('fills eight SCU with two 4-SCU crates',()=>{const s=pack(withOrders(order('a',{1:0,2:0,4:2})));expect(Object.keys(s.positions)).toHaveLength(2);expect(dimensions(4)).toEqual([2,2]);expect(boxes(s).every(b=>fits(TITAN.grid,b,s.positions[b.id],s.positions,boxes(s)))).toBe(true);});
 it('leaves excess cargo pending',()=>{const s=pack(withOrders(order('a',{1:0,2:0,4:3})));expect(boxes(s)).toHaveLength(3);expect(Object.keys(s.positions)).toHaveLength(2);});
 it('packs four plus two plus two ones',()=>{const s=pack(withOrders(order('a',{1:2,2:1,4:1})));expect(Object.keys(s.positions)).toHaveLength(4);});
 it('never moves locked cargo when adding another order',()=>{let s=pack(withOrders(order('a',{1:0,2:1,4:0})));const id=boxes(s)[0].id;s.positions[id].locked=true;const original={...s.positions[id]};s=pack({...s,orders:[...s.orders,order('b',{1:0,2:0,4:1})]});expect(s.positions[id]).toEqual(original);});
 it('puts first destination closer to ramp for equal loads',()=>{const s=pack({...withOrders(order('a',{1:0,2:0,4:1}),order('b',{1:0,2:0,4:1})),route:['a','b']});expect(s.positions['a:a:4:0'].y).toBeGreaterThan(s.positions['b:a:4:0'].y);});
 it('partial delivery does not move remaining cargo',()=>{const s=pack(withOrders(order('a',{1:2,2:0,4:0})));const [a,b]=boxes(s),next=deliver(s,a.id);expect(boxes(next)).toHaveLength(1);expect(next.positions[b.id]).toEqual(s.positions[b.id]);expect(deliver(next,b.id).orders).toHaveLength(0);});
 it('removing a contract frees only its positions',()=>{const s=pack(withOrders(order('a',{1:1,2:0,4:0}),order('b',{1:1,2:0,4:0})));expect(removeOrder(s,'a').positions['b:a:1:0']).toEqual(s.positions['b:a:1:0']);});
 it('validates import and rejects overlapping containers',()=>{const s=pack(withOrders(order('a',{1:2,2:0,4:0})));expect(parseState(s)).toEqual(s);const [a,b]=boxes(s);expect(()=>parseState({...s,positions:{...s.positions,[b.id]:s.positions[a.id]}})).toThrow();});
});
