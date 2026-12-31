import {performance} from "node:perf_hooks";

/** Server-only clock. Room adapter must serialize tick, actions and disconnects.
 * onSlot closes exactly one engine slot; onExpire aborts the unscored match.
 * No actor or role information is emitted by this clock. */
export function createNightClock({slots,onSlot,onExpire,now=()=>performance.now(),slotMs=15000,graceMs=120000}){
 if(!Number.isInteger(slots)||slots<1||slots>8)throw new Error("Invalid slot count");
 let index=0,deadline=now()+slotMs,remaining=slotMs,pausedAt=null,ended=false;
 const missing=new Set();
 function tick(){
   if(ended)return;
   const t=now();
   if(pausedAt!==null){
     if(t-pausedAt>=graceMs){ended=true;onExpire();}
     return;
   }
   while(!ended&&t>=deadline){
     onSlot(index);
     index++;
     if(index===slots){ended=true;break;}
     deadline+=slotMs;
   }
 }
 function disconnect(id){
   tick();if(ended||missing.has(id))return;
   missing.add(id);
   if(pausedAt===null){pausedAt=now();remaining=Math.max(0,deadline-pausedAt);}
 }
 function reconnect(id){
   tick();if(ended||!missing.delete(id))return;
   if(!missing.size){deadline=now()+remaining;pausedAt=null;}
 }
 function snapshot(){
   const left=ended?0:pausedAt!==null?remaining:Math.max(0,deadline-now());
   return {paused:pausedAt!==null&&!ended,ended,remainingMs:ended?0:(slots-index-1)*slotMs+left};
 }
 return {tick,disconnect,reconnect,snapshot,stop(){ended=true;}};
}
