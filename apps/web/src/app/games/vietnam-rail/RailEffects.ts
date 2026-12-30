import {presentationDuration} from "../../experience/preferences";
import {prefersReducedMotion,scheduleTimelineStep} from "../../experience/timeline";
import {useEffect,useMemo,useState} from "react";
import {isTicketConnected,type Game,type FinalResult,type Card} from "./engine";
import {routes,names} from "./map";
export type DrawEvent={id:number;player:number;index:number|null;card:Card|null};
export type ScoreStep={player:number;kind:"trail"|"ticket"|"bonus";length?:number;routeIds?:number[];points:number;label:string;target?:{from:number;to:number}};
export function scoreSteps(game:Game,results:FinalResult[]):ScoreStep[]{
 const ordered=[...results].sort((a,b)=>a.player-b.player),steps:ScoreStep[]=[];
 for(const r of ordered){let length=0;const ids:number[]=[];if(!r.longest.routeIds.length)steps.push({player:r.player,kind:"trail",length:0,routeIds:[],points:0,label:"Longest route"});for(const id of r.longest.routeIds){ids.push(id);length+=routes[id][2];steps.push({player:r.player,kind:"trail",length,routeIds:[...ids],points:0,label:"Longest route"})}}
 for(const r of ordered){for(const t of game.players[r.player].tickets){const done=isTicketConnected(game,r.player,t);steps.push({player:r.player,kind:"ticket",points:done?t.points:-t.points,label:names[t.from]+" → "+names[t.to],target:{from:t.from,to:t.to}})}if(r.bonus)steps.push({player:r.player,kind:"bonus",points:r.bonus,label:"Longest route bonus"})}
 return steps;
}
export function useScoreSequence(game:Game,results:FinalResult[],match:string){
 const steps=useMemo(()=>game.ended?scoreSteps(game,results):[],[game,results]);
 const [progress,setProgress]=useState({match:"",index:0});
 const index=progress.match===match?progress.index:0;
 useEffect(()=>{if(!game.ended||!results.length||index>=steps.length)return;const step=steps[index],lastTrail=step.kind==="trail"&&(steps[index+1]?.kind!=="trail"||steps[index+1]?.player!==step.player);const delay=step.kind==="trail"?(lastTrail?2400:700):step.kind==="ticket"?2400:1900;return scheduleTimelineStep(prefersReducedMotion()?80:presentationDuration(delay),()=>setProgress(old=>old.match===match&&old.index>index?old:{match,index:index+1}))},[game.ended,match,index,steps,results.length]);
 const running=game.ended&&index<steps.length;
 const current=running?steps[index]:undefined;
 const totals=results.map(r=>({player:r.player,total:r.routePoints+steps.slice(0,index).filter(s=>s.player===r.player).reduce((n,s)=>n+s.points,0)}));
 return {running,current,totals,index,steps,skip:()=>setProgress({match,index:steps.length})};
}
