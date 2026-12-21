import {prefersReducedMotion,scheduleTimelineStep} from "../../experience/timeline";
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { GameState, Card } from '@boardgame-hub/salt-pepper-lime';
import { CardBack, CardFace, TrophyCard } from './GeometricCards';

export type Flight = { from: string; to: string; kind: 'card' | 'pile' | 'trophy'; duration: number; count?: number; face?: Card; flip?: "in" | "out" };
export function planFlights(before: GameState, after: GameState): Flight[] {
  const steps: Flight[] = [];
  if (after.pile.length > before.pile.length) {
    const played = after.pile.at(-1)!;
    steps.push({from: played.playerId, to:'pile', kind:'card', duration:420, ...(played.playerId==='p0'?{face:played.card,flip:'out' as const}:{})});
  }
  if (after.event.reveal && before.pile.length && !after.pile.length) {
    steps.push({from:'pile',to:after.event.reveal.winner,kind:'pile',duration:620,count:before.pile.length});
  }
  for (const p of after.players) {
    const old = before.players.find(x=>x.id===p.id)!;
    if(p.trophies>old.trophies) steps.push({from:'trophy',to:p.id,kind:'trophy',duration:700});
  }
  // Engine can stop drawing early at World's End; animate only actual new cards.
  const ordered = [...after.players].sort((a,b)=>Number(b.id===after.event.reveal?.loser)-Number(a.id===after.event.reveal?.loser));
  for(const p of ordered){
    const old = before.players.find(x=>x.id===p.id)!;
    const added=p.hand.filter(c=>!old.hand.some(x=>x.id===c.id));
    for(const card of added){
      if(before.deck.some(c=>c.id===card.id))steps.push({from:'deck',to:p.id,kind:'card',duration:added.length>=4?170:340,...(p.id==='p0'?{face:card,flip:'in' as const}:{})});
    }
  }
  return steps;
}
export function CardMotion({flight,onDone}:{flight:Flight;onDone:()=>void}) {
  const done=useRef(onDone);done.current=onDone;
  const [style,setStyle]=useState<CSSProperties|null>(null);
  useLayoutEffect(()=>{
    const root=document.querySelector('.spl-v75');
    const rect=(id:string)=>root?.querySelector(`[data-motion-anchor="${id}"]`)?.getBoundingClientRect();
    const a=(flight.from==='p0'&&flight.flip==='out'?root?.querySelector('.spl-hand-card[aria-pressed="true"]')?.getBoundingClientRect():undefined)??rect(flight.from);
    const b=(flight.to==='p0'&&flight.flip==='in'?root?.querySelector('[data-deal-target="p0"]')?.getBoundingClientRect():undefined)??rect(flight.to);
    const reduced=prefersReducedMotion();
    if(a&&b&&!reduced){
      const w=Math.max(28,Math.min(64,a.width,b.width));
      const x=a.left+a.width/2-w/2,y=a.top+a.height/2-w*.75;
      setStyle({left:x,top:y,width:w,'--motion-x':`${b.left+b.width/2-w/2-x}px`,'--motion-y':`${b.top+b.height/2-w*.75-y}px`,'--motion-duration':`${flight.duration}ms`} as CSSProperties);
    }
    return scheduleTimelineStep(a&&b&&!reduced?flight.duration:0,()=>done.current());
  },[flight]);
  return style?<div className="spl-motion-flight" style={style} aria-hidden="true">{flight.kind==='trophy'?<TrophyCard/>:flight.face?<div className="spl-motion-flipper" data-flip={flight.flip}><div className="spl-motion-back"><CardBack/></div><div className="spl-motion-face"><CardFace card={flight.face}/></div></div>:<CardBack/>}{flight.kind==='pile'&&<span>+{flight.count}</span>}</div>:null;
}
