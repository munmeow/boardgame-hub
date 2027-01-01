import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {setImmediate} from 'node:timers/promises';
import {createEngine,closeNightSlot,defaultOnlineDeck,botAction} from '../../../../../packages/the-last-moon/dist/index.js';
import {onlineAiSamples} from '../../../src/the-last-moon-ai-budget.mjs';
import {strategicVote} from '../voting.mjs';
import {rand} from '../reasoning.mjs';

const gamesPerSize=Number(process.argv[2]??8);
if(!Number.isSafeInteger(gamesPerSize)||gamesPerSize<1||gamesPerSize>1000)throw Error('Invalid game count');
const hash=createHash('sha256'),started=performance.now(),cpuStart=process.cpuUsage();
let forecasts=0,games=0,fallbacks=0,peakHeap=0;
for(let n=3;n<=10;n++)for(let j=0;j<gamesPerSize;j++){
 const seed=314159+n*100003+j*31337,rng=rand(seed),deck=defaultOnlineDeck(n);
 const engine=createEngine(deck),players=Array.from({length:n},(_,i)=>({id:'p'+i,name:'Player '+i}));
 let state=engine.setup(players,rng);const memory=new Map(),matchId=n+':'+j;
 for(const p of players)state=engine.applyAction(state,p.id,{type:'confirmRole'},rng);
 while(state.phase==='night'){
  for(const p of players){
   const v=engine.viewFor(state,p.id);if(!v.canAct)continue;
   const a=botAction(v,rng);assert.ok(engine.isLegalAction(state,p.id,a));
   memory.set(p.id,a);state=engine.applyAction(state,p.id,a,rng);
  }
  state=closeNightSlot(state,rng);
 }
 // Voluntary statements; mix coherent true/false starting-role claims.
 const claims=players.map((p,i)=>({speaker:p.id,role:i%3===0?deck[(i+j)%deck.length]:engine.viewFor(state,p.id).originalRole}));
 const suggestions=players.map((p,i)=>({type:'vote-suggestion',matchId,speaker:p.id,target:players[(i+1)%n].id}));
 for(const p of players)state=engine.applyAction(state,p.id,{type:'readyDiscussion'},rng);
 for(const [i,p] of players.entries()){
  const view=engine.viewFor(state,p.id),result=strategicVote(view,memory.get(p.id),rand(seed+17*(i+1)),{claims,suggestions,matchId,samples:onlineAiSamples(n)});
  assert.ok(engine.isLegalAction(state,p.id,result.action));hash.update(JSON.stringify(result));forecasts++;fallbacks+=+result.fallback;
 }
 games++;peakHeap=Math.max(peakHeap,process.memoryUsage().heapUsed);
 // Real event loop opportunities; no forced GC inside the timed workload.
 await setImmediate();
}
const cpu=process.cpuUsage(cpuStart),wallMs=performance.now()-started,peakRSSMiB=process.resourceUsage().maxRSS/1024;
if(global.gc)global.gc();
console.log(JSON.stringify({games,forecasts,fallbacks,digest:hash.digest('hex'),wallMs,cpuMs:(cpu.user+cpu.system)/1000,peakRSSMiB,observedHeapMiB:peakHeap/1048576,afterWorkHeapMiB:process.memoryUsage().heapUsed/1048576,explicitFinalGC:!!global.gc},null,2));
