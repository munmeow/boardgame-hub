import {test} from "node:test";
import assert from "node:assert/strict";
import {engine,resolveVotes,createEngine,closeNightSlot,NIGHT_SLOT_MS,nightDurationMs,nightSchedule,botAction} from "../dist/index.js";
test("ties, no deaths, hunter and tanner",()=>{
 assert.deepEqual(resolveVotes(["werewolf","villager","villager"],[1,2,0]).eliminated,[]);
 assert.deepEqual(resolveVotes(["werewolf","hunter","tanner","villager"],[1,2,1,0]).eliminated,[1,2]);
 assert.deepEqual(resolveVotes(["werewolf","villager","tanner","villager"],[2,0,0,2]),{eliminated:[0,2],winners:[1,2,3]});
 assert.deepEqual(resolveVotes(["villager","minion","villager"],[1,2,0]).winners,[0,2]);
});
test("complete seeded games, immutable actions and private projections",()=>{
 for(let n=3;n<=10;n++)for(let seed=1;seed<=20;seed++){
 let v=seed;const rng=()=>((v=Math.imul(v,1664525)+1013904223|0)>>>0)/4294967296;
 const players=Array.from({length:n},(_,i)=>({id:String(i),name:String(i)}));
 let s=engine.setup(players,rng),steps=0;
 while(engine.decision(s).kind!=="finished"){
 assert.ok(++steps<150);
 const d=engine.decision(s);
 if(d.kind==="automatic"){s=s.phase==="night"?closeNightSlot(s,rng):engine.advance(s,rng);continue;}
 const id=d.actors[0],i=Number(id),other=String((i+1)%n),other2=String((i+2)%n);
 const candidates=[{type:"confirmRole"},{type:"wolfPeek",center:0},{type:"wolfAcknowledge"},{type:"minionAcknowledge"},{type:"masonAcknowledge"},{type:"seerPlayer",target:other},{type:"robberSwap",target:other},{type:"troublemakerSwap",targets:[other,other2]},{type:"drunkSwap",center:0},{type:"insomniacAcknowledge"},{type:"readyDiscussion"},{type:"vote",target:other}];
 const a=candidates.find(a=>engine.isLegalAction(s,id,a));assert.ok(a);
 const before=JSON.stringify(s),view=engine.viewFor(s,id);
 assert.equal("positions" in view,false);assert.equal("votes" in view,false);assert.equal("step" in view,false);
 assert.equal(engine.isLegalAction(s,id,{...a,extra:true}),false);
 const previous=s;
 s=engine.applyAction(s,id,a,rng);
 assert.equal(new Set(s.positions).size,n+3);
 assert.equal(JSON.stringify(previous),before);
 }
 assert.equal(engine.results(s).length,n);
 assert.equal("finalRoles" in engine.viewFor(s,"0"),true);
 }
});
test("custom deck rejects invalid configuration",()=>{
 assert.throws(()=>createEngine(["werewolf"]).setup([{id:"a",name:"A"},{id:"b",name:"B"},{id:"c",name:"C"}],()=>0.5));
});

test("lone wolf sees peek eligibility only in own night window",()=>{
 const e=createEngine(["werewolf","seer","robber","villager","villager","villager"]);
 const players=["a","b","c"].map(id=>({id,name:id}));
 let s=e.setup(players,()=>0.999);
 for(const p of players)s=e.applyAction(s,p.id,{type:"confirmRole"},()=>0.5);
 assert.equal(e.viewFor(s,"a").canPeekCenter,true);
 assert.equal(e.viewFor(s,"b").canPeekCenter,false);
 assert.deepEqual(e.viewFor(s,"a").visiblePeers,[]);
 s=e.applyAction(s,"a",{type:"wolfPeek",center:0},()=>0.5);
 assert.equal(e.viewFor(s,"a").observations.length,1);
 assert.equal(e.viewFor(s,"b").observations.length,0);
 s=closeNightSlot(s,()=>0.5);
 assert.equal(e.isLegalAction(s,"b",{type:"seerCenter",centers:[0,,]}),false);
});
test("wolf and mason recognition is private",()=>{
 const e=createEngine(["werewolf","werewolf","mason","mason","villager","villager","villager"]);
 const players=["a","b","c","d"].map(id=>({id,name:id}));
 let s=e.setup(players,()=>0.999);
 for(const p of players)s=e.applyAction(s,p.id,{type:"confirmRole"},()=>0.5);
 assert.deepEqual(e.viewFor(s,"a").visiblePeers,[1]);
 assert.deepEqual(e.viewFor(s,"c").visiblePeers,[]);
 for(const id of ["a","b"])s=e.applyAction(s,id,{type:"wolfAcknowledge"},()=>0.5);
 s=closeNightSlot(s,()=>0.5);
 assert.deepEqual(e.viewFor(s,"c").visiblePeers,[3]);
 assert.deepEqual(e.viewFor(s,"a").visiblePeers,[]);
});

test("configured slots include center roles but exclude unselected roles",()=>{
 const e=createEngine(["werewolf","drunk","villager","seer","robber","villager"]);
 const players=["a","b","c"].map(id=>({id,name:id}));
 let s=e.setup(players,()=>0.999);
 for(const p of players)s=e.applyAction(s,p.id,{type:"confirmRole"},()=>0.5);
 s=e.applyAction(s,"a",{type:"wolfAcknowledge"},()=>0.5);
 assert.equal(s.step,0);
 assert.throws(()=>e.advance(s,()=>0.5),/deadline/);
 assert.equal(NIGHT_SLOT_MS,15000);assert.equal(nightDurationMs(s.cards.map(c=>c.role)),60000);
 assert.deepEqual(nightSchedule(s.cards.map(c=>c.role)),["werewolf","seer","robber","drunk"]);
 for(let i=0;i<4;i++){assert.equal(s.phase,"night");assert.equal(s.step,i);s=closeNightSlot(s,()=>0.5);}
 assert.equal(s.phase,"discussion");
 assert.equal(s.swaps.length,1);assert.deepEqual(s.swaps[0],[1,4]);
});

test("basic takeover bots complete seeded games using private projections",()=>{
 for(let n=3;n<=10;n++)for(let seed=1;seed<=20;seed++){
 let v=seed;const rng=()=>((v=Math.imul(v,1664525)+1013904223|0)>>>0)/4294967296;
 let s=engine.setup(Array.from({length:n},(_,i)=>({id:String(i),name:String(i)})),rng),steps=0;
 while(s.phase!=="finished"){
 assert.ok(++steps<150);
 const d=engine.decision(s);
 if(d.kind==="automatic"){s=s.phase==="night"?closeNightSlot(s,rng):engine.advance(s,rng);continue;}
 for(const id of d.actors){
 const a=botAction(engine.viewFor(s,id),rng);
 assert.ok(a);assert.ok(engine.isLegalAction(s,id,a));
 s=engine.applyAction(s,id,a,rng);
 }
 }
 assert.equal(engine.results(s).length,n);
 }
});
