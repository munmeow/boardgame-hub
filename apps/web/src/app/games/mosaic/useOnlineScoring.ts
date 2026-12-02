import {MOSAIC_TIMING,scoreStepMs} from "./timing";
import {useEffect,useState,useRef} from "react";import type {MosaicRoom} from "./useMosaicOnline";import type {Game} from "./engine";import type {RoundPlan} from "./scoring";
export function useOnlineScoring(room:MosaicRoom|null){
 const [tick,setTick]=useState(0),[skipped,setSkipped]=useState("");const key=room?.game?.phase==="scoring"?room.code+":"+room.match+":"+room.game.round:"";const clock=useRef({key:"",received:0,elapsed:0});
 useEffect(()=>{if(!key||!room?.scoring)return;clock.current={key,received:performance.now(),elapsed:room.scoring.elapsed};setTick(t=>t+1);const t=window.setInterval(()=>setTick(x=>x+1),80);return()=>window.clearInterval(t)},[key,room?.scoring]);
 void tick;const g=room?.game,s=room?.scoring;if(!key||!g||!s)return {run:null,skip:()=>{}};
 const elapsed=clock.current.key===key?clock.current.elapsed+performance.now()-clock.current.received:s.elapsed;let index=-1,time=MOSAIC_TIMING.prepare;for(const step of s.steps){if(elapsed<time)break;index++;time+=scoreStepMs(step.kind)}if(elapsed>=time)index=s.steps.length;if(skipped===key)index=s.steps.length;
 const next:Game={...g,phase:s.final?"finished":"draft"};const plan:RoundPlan={next,steps:s.steps,roundSteps:s.roundSteps};return {run:{source:g,plan,index},skip:()=>setSkipped(key)}
}
