import {useEffect,useState} from "react";
import type {Game} from "./engine";
import {planRound,type RoundPlan} from "./scoring";
type Progress={source:Game;plan:RoundPlan;index:number};
export function useScoring(game:Game|null,commit:(next:Game)=>void){
 const [progress,setProgress]=useState<Progress|null>(null);
 useEffect(()=>{if(game?.phase!=="scoring"){setProgress(null);return}setProgress({source:game,plan:planRound(game),index:-1})},[game]);
 const run=progress?.source===game?progress:null;
 useEffect(()=>{if(!run)return;const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;const step=run.plan.steps[run.index];const delay=reduced?90:run.index<0?850:!step?1600:step.kind==="tile"?850:step.kind==="floor"?1100:1200;const t=window.setTimeout(()=>{if(run.index>=run.plan.steps.length){commit(run.plan.next);return}setProgress(old=>old===run?{...run,index:run.index+1}:old)},delay);return()=>window.clearTimeout(t)},[run,commit]);
 return {run,skip:()=>{if(run)commit(run.plan.next)}}
}
