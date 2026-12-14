import {describe,it,expect} from 'vitest';
import {empty,pack,boxes,deliver,removeOrder,parseState,TITAN,dimensions,fits,dragAnchor,moveTarget,rotationTarget,type Contract,type State} from './model';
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

describe('Manual cargo controls',()=>{
 const setup=(size:1|2|4)=>{const s=withOrders(order('a',{1:Number(size===1),2:Number(size===2),4:Number(size===4)}));const [b]=boxes(s);return {b,s};};
 it('keeps grabbed offset for a multi-cell crate, including gaps and borders',()=>{
  expect(dragAnchor(188,272,100,100,42,44,46,84)).toEqual({x:1,y:2});
  expect(dragAnchor(146,184,100,100,42,44,46,84)).toEqual({x:0,y:0});
 });
 it('allows movement from either end of a two-cell container',()=>{const {b}=setup(2),positions={[b.id]:{x:0,y:0,rot:false,locked:false}};expect(moveTarget(TITAN.grid,b,1,2,positions,[b])).toEqual({x:1,y:2,rot:false,locked:false});expect(moveTarget(TITAN.grid,b,0,3,positions,[b])).toBeNull();});
 it('allows overlap with its own former footprint but not a different container',()=>{const s=withOrders(order('a',{1:1,2:1,4:0}));const all=boxes(s),large=all.find(b=>b.size===2)!,small=all.find(b=>b.size===1)!;const positions={[large.id]:{x:0,y:0,rot:false,locked:false},[small.id]:{x:0,y:3,rot:false,locked:false}};expect(moveTarget(TITAN.grid,large,0,1,positions,all)).not.toBeNull();expect(moveTarget(TITAN.grid,large,0,2,positions,all)).toBeNull();});
 it('blocks locked movement and rotation',()=>{const {b}=setup(2),positions={[b.id]:{x:0,y:0,rot:false,locked:true}};expect(moveTarget(TITAN.grid,b,1,1,positions,[b])).toBeNull();expect(rotationTarget(TITAN.grid,b,positions,[b])).toBeNull();});
 it('rotates a two-SCU crate at the edge using nearest legal anchor',()=>{const {b}=setup(2),positions={[b.id]:{x:1,y:1,rot:false,locked:false}};expect(rotationTarget(TITAN.grid,b,positions,[b])).toEqual({x:0,y:1,rot:true,locked:false});});
 it('rejects rotation if every overlapping horizontal position is occupied',()=>{const s=withOrders(order('a',{1:0,2:2,4:0}));const all=boxes(s),[a,b]=all;const positions={[a.id]:{x:0,y:1,rot:false,locked:false},[b.id]:{x:1,y:1,rot:false,locked:false}};expect(rotationTarget(TITAN.grid,a,positions,all)).toBeNull();});
 it('does not rotate square footprints',()=>{const {b}=setup(4);expect(rotationTarget(TITAN.grid,b,{[b.id]:{x:0,y:0,rot:false,locked:false}},[b])).toBeNull();});
});
