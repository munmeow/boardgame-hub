import type {Game} from "./engine";
const KEY="bgh-mosaic-history-v1";
export type MatchRecord={id:string;date:number;score:number;rank:number;players:number;rounds:number;bonus:number};
export function readHistory():MatchRecord[]{try{const v:unknown=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v.filter(x=>x&&typeof x.id==="string"&&typeof x.score==="number"&&typeof x.rank==="number"):[]}catch{return []}}
export function recordMatch(id:string,g:Game,seat:number){if(g.phase!=="finished")return;const r=g.results.find(x=>x.player===seat);if(!r)return;try{const records=readHistory();if(records.some(x=>x.id===id))return;localStorage.setItem(KEY,JSON.stringify([{id,date:Date.now(),score:r.score,rank:r.rank,players:g.players.length,rounds:g.round,bonus:r.bonus},...records].slice(0,100)))}catch{/* storage unavailable */}}
