export type CargoRow={id:string;material:string;quality:string;amount:number;location:string;created:string};
export type LocationRow={id:string;name:string;kind:string;note:string};
const KEY='sc-mining-assistant-v1';
export type Saved={cargo:CargoRow[];locations:LocationRow[];prices:any[];scanLog:{id:string;rs:number;material:string;time:string}[];refinery:any[]};
export const empty:Saved={cargo:[],locations:[],prices:[],scanLog:[],refinery:[]};
export function load():Saved{try{return {...empty,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{return empty;}}
export function save(s:Saved){localStorage.setItem(KEY,JSON.stringify(s));}
export const uid=()=>crypto.randomUUID?.()??String(Date.now()+Math.random());
