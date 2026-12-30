import {test} from "node:test";
import assert from "node:assert/strict";
import {engine,resolveVotes,createEngine} from "../dist/index.js";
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
 if(d.kind==="automatic"){s=engine.advance(s,rng);continue;}
 const id=d.actors[0],i=Number(id),other=String((i+1)%n),other2=String((i+2)%n);
 const candidates=[{type:"confirmRole"},{type:"wolfPeek",center:0},{type:"wolfAcknowledge"},{type:"minionAcknowledge"},{type:"masonAcknowledge"},{type:"seerPlayer",target:other},{type:"robberSwap",target:other},{type:"troublemakerSwap",targets:[other,other2]},{type:"drunkSwap",center:0},{type:"insomniacAcknowledge"},{type:"readyDiscussion"},{type:"vote",target:other}];
 const a=candidates.find(a=>engine.isLegalAction(s,id,a));assert.ok(a);
 const before=JSON.stringify(s),view=engine.viewFor(s,id);
 assert.equal("positions" in view,false);assert.equal("votes" in view,false);assert.equal("step" in view,false);
 assert.equal(engine.isLegalAction(s,id,{...a,extra:true}),false);
 s=engine.applyAction(s,id,a,rng);
 assert.equal(new Set(s.positions).size,n+3);
 assert.equal(JSON.stringify(JSON.parse(before)),before);
 }
 assert.equal(engine.results(s).length,n);
 assert.equal("finalRoles" in engine.viewFor(s,"0"),true);
 }
});
test("custom deck rejects invalid configuration",()=>{
 assert.throws(()=>createEngine(["werewolf"]).setup([{id:"a",name:"A"},{id:"b",name:"B"},{id:"c",name:"C"}],()=>0.5));
});
