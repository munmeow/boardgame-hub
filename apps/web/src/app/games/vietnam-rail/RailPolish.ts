import {presentationDuration} from "../../experience/preferences";
import {asHistoryObject,createMatchHistory,finite,isFiniteNumber} from "../../experience/history";
import {useEffect,useRef,useState} from "react";
import {isTicketConnected,type Game,type FinalResult} from "./engine";
import {routes,names,scores} from "./map";
export type RailLog={id:number;player:number;text:string};
type Notice={text:string;kind:"ticket"|"round"};
type MatchRecord={id:string;date:number;mode:string;won:boolean;score:number;longest:number;completed:number;failed:number;bots:string[]};
const history=createMatchHistory<MatchRecord>("rail","bgh-rail-history-v1",value=>{
 const row=asHistoryObject(value);
 if(!row||typeof row.id!=="string"||!isFiniteNumber(row.score)||typeof row.won!=="boolean")return null;
 const bots=Array.isArray(row.bots)?row.bots.filter((bot):bot is string=>typeof bot==="string"):[];
 return {id:row.id,date:finite(row.date),mode:row.mode==="Online"?"Online":"Local",won:row.won,score:row.score,
   longest:finite(row.longest),completed:finite(row.completed),failed:finite(row.failed),bots};
});
export const readHistory=history.read;
export function recordRailMatch(id:string,mode:string,result:FinalResult,bots:string[]){
 history.record({id,date:Date.now(),mode,won:result.rank===1,score:result.total,longest:result.longest.length,
   completed:result.completedCount,failed:result.failedCount,bots});
}
export function useRailPolish(game:Game,match:string,seat:number,playing:boolean,drawEvent:{id:number;player:number;index:number|null;card:string|null}|null|undefined){
 const [placed,setPlaced]=useState<number[]>([]),[notice,setNotice]=useState<Notice|null>(null),[log,setLog]=useState<RailLog[]>([]);
 const previous=useRef<{match:string;game:Game;drawId:number;completed:number[]} | null>(null),seq=useRef(0),placeTimer=useRef<number|undefined>(undefined),noticeTimer=useRef<number|undefined>(undefined);
 useEffect(()=>()=>{window.clearTimeout(placeTimer.current);window.clearTimeout(noticeTimer.current)},[]);
 useEffect(()=>{if(!playing){previous.current=null;return}const completed=game.players[seat]?.tickets.filter(t=>t&&isTicketConnected(game,seat,t)).map(t=>t.id)??[];const p=previous.current;previous.current={match,game,drawId:drawEvent?.id??0,completed};if(!p||p.match!==match){setPlaced([]);setNotice(null);setLog([]);return}
 const items:RailLog[]=[];const add=(player:number,text:string)=>items.push({id:++seq.current,player,text});
 const fresh=Object.keys(game.owners).map(Number).filter(i=>p.game.owners[i]===undefined);if(fresh.length){setPlaced(fresh);window.clearTimeout(placeTimer.current);placeTimer.current=window.setTimeout(()=>setPlaced([]),1500);for(const i of fresh){const [a,b,n]=routes[i];add(game.owners[i],"Claimed "+names[a]+" – "+names[b]+" · +"+scores[n]+" pts")}}
 if(drawEvent&&drawEvent.id>p.drawId)add(drawEvent.player,drawEvent.index===null?"Drew a blind train card":"Drew "+(drawEvent.card??"a face-up card"));
 game.players.forEach((q,i)=>{const delta=q.tickets.length-(p.game.players[i]?.tickets.length??0);if(delta>0)add(i,"Kept "+delta+" destination ticket"+(delta===1?"":"s"))});
 if(p.game.finalTurns===null&&game.finalTurns!==null){setNotice({kind:"round",text:"FINAL ROUND · One last turn each"});window.clearTimeout(noticeTimer.current);noticeTimer.current=window.setTimeout(()=>setNotice(null),3800)}
 else if(completed.some(id=>!p.completed.includes(id))){setNotice({kind:"ticket",text:"DESTINATION TICKET COMPLETED"});window.clearTimeout(noticeTimer.current);noticeTimer.current=window.setTimeout(()=>setNotice(null),2600)}
 if(items.length)setLog(old=>[...items.reverse(),...old].slice(0,100));
 },[game,match,seat,playing,drawEvent]);
 return {placed,notice,log};
}

export function useAnimatedScores(targets:number[],match:string){const key=targets.join(",");const [shown,setShown]=useState(targets);const current=useRef({match,values:targets});useEffect(()=>{const end=key.split(",").map(Number);if(current.current.match!==match||current.current.values.length!==end.length||window.matchMedia("(prefers-reduced-motion: reduce)").matches){current.current={match,values:end};setShown(end);return}const start=[...current.current.values];if(start.every((n,i)=>n===end[i]))return;const t0=performance.now();let frame=0;const tick=(now:number)=>{const p=Math.min(1,(now-t0)/Math.max(1,presentationDuration(550))),values=end.map((n,i)=>Math.round(start[i]+(n-start[i])*p));current.current={match,values};setShown(values);if(p<1)frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame)},[key,match]);return shown}
