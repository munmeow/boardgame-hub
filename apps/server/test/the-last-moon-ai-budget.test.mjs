import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAiRoomScheduler,onlineAiSamples} from '../src/the-last-moon-ai-budget.mjs';
test('large rooms have bounded samples, small rooms retain 96',()=>{
 assert.deepEqual([3,4,5,6,7,8,9,10].map(onlineAiSamples),[96,96,64,64,48,48,32,32]);
});
test('soft budget rotates eligible rooms while visiting every room',()=>{
 let now=0;const s=createAiRoomScheduler({clock:()=>now,budgetMs:80,maxRoomsPerSweep:4});
 const rooms=Array.from({length:20},(_,i)=>i),jobs=[];
 for(let k=0;k<10;k++){
  const seen=[];const x=s.sweep(rooms,r=>r%2===0,(r,allowAi)=>{seen.push(r);if(allowAi){jobs.push(r);now+=45}});
  assert.equal(new Set(seen).size,20);assert.equal(x.admitted,2);assert.equal(x.elapsedMs,90);
 }
 assert.deepEqual(jobs,[0,2,4,6,8,10,12,14,16,18,0,2,4,6,8,10,12,14,16,18]);
});
test('count cap, dynamic room list and idle sweep',()=>{
 const s=createAiRoomScheduler({clock:()=>0,maxRoomsPerSweep:2});
 let jobs=[];const visit=(r,yes)=>{if(yes)jobs.push(r)};
 assert.equal(s.sweep([0,1,2,3,4],()=>true,visit).admitted,2);
 assert.deepEqual(jobs,[0,1]);jobs=[];
 s.sweep([0,1,2,3],()=>true,visit);assert.deepEqual(jobs,[2,3]);
 assert.equal(s.sweep([],()=>true,visit).admitted,0);
 assert.equal(s.sweep([9,10],()=>false,visit).admitted,0);
});
