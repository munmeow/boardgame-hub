import {performance} from 'node:perf_hooks';

// Preserve the small-table sample count; bound the cost of larger tables.
export function onlineAiSamples(seats){
 return seats<=4?96:seats<=6?64:seats<=8?48:32;
}

// Cooperative, soft budget: a started synchronous job cannot be interrupted.
// Rotate from the most recently admitted room, even if other rooms are paused.
export function createAiRoomScheduler({clock=()=>performance.now(),budgetMs=80,maxRoomsPerSweep=4}={}){
 let cursor=0;
 return {sweep(rooms,eligible,visit){
  const n=rooms.length,start=clock();let admitted=0,last=-1;
  if(!n){cursor=0;return {admitted,elapsedMs:0}}
  const first=cursor%n;
  for(let i=0;i<n;i++){
   const index=(first+i)%n,r=rooms[index];
   const allowAi=admitted<maxRoomsPerSweep&&(admitted===0||clock()-start<budgetMs)&&eligible(r);
   if(allowAi){admitted++;last=index}
   visit(r,allowAi);
  }
  cursor=((last<0?first:last)+1)%n;
  return {admitted,elapsedMs:clock()-start};
 }};
}
