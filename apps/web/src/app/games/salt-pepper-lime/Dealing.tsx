import {presentationDuration} from "../../experience/preferences";
import {prefersReducedMotion,scheduleTimelineStep} from "../../experience/timeline";
import { useLayoutEffect, useRef, useState } from 'react';
import { CardBack } from './GeometricCards';
import type { CSSProperties } from 'react';
export function dealCount(step:number, players:number, index:number) {
  return Math.min(6, Math.max(0, Math.floor((step+players-1-index)/players)));
}
export function DealCard({step,players,onDone}:{step:number;players:string[];onDone:()=>void}) {
  const done=useRef(onDone); done.current=onDone;
  const [style,setStyle]=useState<CSSProperties|null>(null);
  useLayoutEffect(()=>{
    const root=document.querySelector('.spl-v75');
    const source=root?.querySelector('[data-deal-source]')?.getBoundingClientRect();
    const target=root?.querySelector(`[data-deal-target="${players[step%players.length]}"]`)?.getBoundingClientRect();
    const reduced=prefersReducedMotion();
    const duration=reduced?0:presentationDuration(source&&target?125:35);
    if(source&&target&&!reduced){
      const width=Math.min(48,source.width);
      const x=source.left+source.width/2-width/2, y=source.top+source.height/2-width*.75;
      setStyle({left:x,top:y,width,animationDuration:duration+'ms','--deal-x':`${target.left+target.width/2-width/2-x}px`,'--deal-y':`${target.top+target.height/2-width*.75-y}px`} as CSSProperties);
    }
    return scheduleTimelineStep(duration,()=>done.current());
  },[step,players.join(',')]);
  return style?<div className="spl-deal-flight" style={style} aria-hidden="true"><CardBack/></div>:null;
}
