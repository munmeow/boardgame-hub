import {presentationDuration} from "../../experience/preferences";
import {prefersReducedMotion,scheduleTimelineStep} from "../../experience/timeline";
import {useEffect,useRef,useState} from "react";
import type {Game} from "./engine";
import {MOSAIC_TIMING,scoreStepMs} from "./timing";
import {planRound,type RoundPlan} from "./scoring";
type Progress={source:Game;plan:RoundPlan;index:number};
export function useScoring(game:Game|null,commit:(next:Game)=>void){
 const [progress,setProgress]=useState<Progress|null>(null);
 useEffect(()=>{if(game?.phase!=="scoring"){setProgress(null);return}setProgress({source:game,plan:planRound(game),index:-1})},[game]);
 const run=progress?.source===game?progress:null;
 const committed=useRef<Game|null>(null);
 const finish=(active:Progress)=>{
  if(committed.current===active.source)return;
  committed.current=active.source;
  commit(active.plan.next);
 };
 useEffect(()=>{if(!run)return;const reduced=prefersReducedMotion();const step=run.plan.steps[run.index];const delay=reduced?90:run.index<0?MOSAIC_TIMING.prepare:!step?MOSAIC_TIMING.finish:scoreStepMs(step.kind);return scheduleTimelineStep(presentationDuration(delay),()=>{if(committed.current===run.source)return;if(run.index>=run.plan.steps.length){finish(run);return}setProgress(old=>old===run?{...run,index:run.index+1}:old)})},[run,commit]);
 return {run,skip:()=>{if(run)finish(run)}}
}
