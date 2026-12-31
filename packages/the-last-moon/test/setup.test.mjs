import {test} from "node:test";
import assert from "node:assert/strict";
import {inventory,defaultDeck,validateDeck,deal} from "../dist/index.js";
test("inventory and all default decks",()=>{
 assert.equal(Object.values(inventory).reduce((a,b)=>a+b,0),15);
 for(let n=3;n<=10;n++) assert.equal(validateDeck(n,defaultDeck(n)),true);
 assert.equal(validateDeck(3,["werewolf","mason","seer","robber","villager","villager"]),false);
 assert.equal(validateDeck(3,["werewolf","mason","mason","seer","villager","villager"]),true);
 assert.equal(validateDeck(3,["werewolf","insomniac","seer","villager","villager","villager"]),false);
});
test("deterministic deal and card conservation",()=>{
 for(let n=3;n<=10;n++){
 const players=Array.from({length:n},(_,i)=>({id:String(i),name:String(i)}));
 const state=deal(players,()=>0.5);
 assert.deepEqual(state,deal(players,()=>0.5));
 assert.equal(new Set(state.positions).size,n+3);
 assert.equal(state.original.length,n);
 }
});
