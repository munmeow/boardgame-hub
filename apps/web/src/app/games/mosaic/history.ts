import type {Game} from "./engine";
import {asHistoryObject,createMatchHistory,finite,isFiniteNumber} from "../../experience/history";

export type MatchRecord={id:string;date:number;score:number;rank:number;players:number;rounds:number;bonus:number};
const history=createMatchHistory<MatchRecord>("mosaic","bgh-mosaic-history-v1",value=>{
 const row=asHistoryObject(value);
 if(!row||typeof row.id!=="string"||!isFiniteNumber(row.score)||!isFiniteNumber(row.rank))return null;
 return {id:row.id,date:finite(row.date),score:row.score,rank:row.rank,
   players:finite(row.players),rounds:finite(row.rounds),bonus:finite(row.bonus)};
});
export const readHistory=history.read;
export function recordMatch(id:string,g:Game,seat:number){
 if(g.phase!=="finished")return;
 const r=g.results.find(x=>x.player===seat);
 if(r)history.record({id,date:Date.now(),score:r.score,rank:r.rank,players:g.players.length,rounds:g.round,bonus:r.bonus});
}
