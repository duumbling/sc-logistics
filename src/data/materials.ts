export type Material={name:string;rs:number;quality?:Partial<Record<string,number>>};
export const materials:Material[]=[
{name:'Quantainium',rs:3170,quality:{F:344,E:514,D:669,C:762,B:852,A:901,S:974,Perfect:1000}},
{name:'Stileron',rs:3185,quality:{F:330,E:517,D:681,C:747,B:874,A:947,S:972,Perfect:1000}},
{name:'Savrilium',rs:3200,quality:{F:322,E:580,D:636,C:776,B:878,A:905,S:967,Perfect:1000}},
{name:'Ouratite',rs:3370},
{name:'Riccite',rs:3385,quality:{F:325,E:525,D:671,C:743,B:870,A:942,S:965,Perfect:1000}},
{name:'Lindinium',rs:3400},
{name:'Beryl',rs:3540},
{name:'Taranite',rs:3555,quality:{F:310,E:525,D:646,C:718,B:853,A:925,S:957,Perfect:1000}},
{name:'Borase',rs:3570},
{name:'Gold',rs:3585},
{name:'Bexalite',rs:3600},
{name:'Laranite',rs:3825,quality:{F:0,E:0,D:0,C:0,B:0,A:0,S:975,Perfect:1000}},
{name:'Aslarite',rs:3840},
{name:'Titanium',rs:3855,quality:{F:295,E:516,D:622,C:784,B:866,A:916,S:959,Perfect:1000}},
{name:'Tungsten',rs:3870,quality:{F:363,E:530,D:662,C:787,B:858,A:902,S:964,Perfect:1000}},
{name:'Agricium',rs:3885},
{name:'Torite',rs:3900,quality:{F:262,E:528,D:661,C:785,B:873,A:944,S:951,Perfect:1000}},
{name:'Hephaestanite',rs:4180},
{name:'Tin',rs:4195,quality:{F:340,E:537,D:664,C:704,B:880,A:940,S:964,Perfect:1000}},
{name:'Quartz',rs:4210,quality:{F:330,E:552,D:641,C:710,B:899,A:914,S:969,Perfect:1000}},
{name:'Corundum',rs:4225},
{name:'Copper',rs:4240},
{name:'Silicon',rs:4255,quality:{F:310,E:510,D:672,C:782,B:889,A:926,S:968,Perfect:1000}},
{name:'Iron',rs:4270},
{name:'Aluminum',rs:4285},
{name:'Ice',rs:4300,quality:{F:322,E:561,D:659,C:714,B:873,A:922,S:966,Perfect:1000}}
];
export const tiers=['F','E','D','C','B','A','S','Perfect'];
export function identifyRS(value:number){return materials.flatMap(m=>Array.from({length:7},(_,i)=>({material:m,count:i+1,expected:m.rs*(i+1),delta:Math.abs(value-m.rs*(i+1))}))).filter(x=>x.delta<=Math.max(3,x.expected*.002)).sort((a,b)=>a.delta-b.delta);}
