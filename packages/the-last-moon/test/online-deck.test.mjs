import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inventory,defaultDeck,defaultOnlineDeck,validateDeck,validateOnlineDeck,canEditOnlineDeck} from '../dist/index.js';
const classic=['werewolf','werewolf','seer','robber','troublemaker','villager','villager'];
const bluff=['werewolf','werewolf','seer','robber','troublemaker','tanner','drunk'];
const solo=['werewolf','minion','seer','robber','troublemaker','insomniac','tanner'];
const old=['werewolf','werewolf','seer','robber','troublemaker','villager','minion'];
test('online presets are exact unordered pools while local validation stays unrestricted',()=>{
 assert.deepEqual(defaultOnlineDeck(3),defaultDeck(3));
 assert.deepEqual(defaultOnlineDeck(4),classic);
 assert.deepEqual(defaultDeck(4),old);
 for(const deck of [classic,bluff,solo])assert.ok(validateOnlineDeck(4,[...deck].reverse()));
 assert.ok(validateDeck(4,old));
 assert.equal(validateOnlineDeck(4,old),false);
 for(let n=5;n<=10;n++){assert.deepEqual(defaultOnlineDeck(n),defaultDeck(n));assert.ok(validateOnlineDeck(n,defaultDeck(n)));}
 for(const role of Object.keys(inventory))for(const delta of [-1,1])assert.equal(canEditOnlineDeck(3,defaultOnlineDeck(3),role,delta),false);
});
test('four-seat +/- graph reaches every preset and only permitted complete pools',()=>{
 const key=deck=>[...deck].sort().join(',');
 const expected=new Set([classic,bluff,solo].map(key));
 const pending=[classic],seen=new Set([key(classic)]),complete=new Set();
 while(pending.length){
  const deck=pending.pop();
  assert.equal(canEditOnlineDeck(4,deck,'seer',-1),false);
  assert.equal(canEditOnlineDeck(4,deck,'robber',-1),false);
  assert.equal(canEditOnlineDeck(4,deck,'troublemaker',-1),false);
  assert.equal(canEditOnlineDeck(4,deck,'hunter',1),false);
  if(deck.length===7){assert.ok(validateOnlineDeck(4,deck));complete.add(key(deck));}
  for(const role of Object.keys(inventory))for(const delta of [-1,1]){
   if(!canEditOnlineDeck(4,deck,role,delta))continue;
   const next=delta===1?[...deck,role]:deck.filter((_,i)=>i!==deck.indexOf(role));
   if(!seen.has(key(next))){seen.add(key(next));pending.push(next);}
  }
 }
 assert.deepEqual(complete,expected);
 assert.ok(canEditOnlineDeck(5,defaultOnlineDeck(5),'seer',-1));
});
