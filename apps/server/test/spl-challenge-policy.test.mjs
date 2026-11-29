import test from 'node:test';
import assert from 'node:assert/strict';
import {createDeck,setupGame,viewFor,chooseBotAction,BOT_LEVELS} from '@boardgame-hub/salt-pepper-lime';
test('both aspects are considered, including non-final Hard challenges',()=>{
 const deck=createDeck();const state=setupGame([{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}]);
 const v=viewFor(state,'b');v.phase='challenge';v.actorId='b';v.topClaim={number:5,flavor:'salt'};v.window={source:'a',candidates:['b','c'],index:0,lastCard:false};v.pileCount=8;v.hand=deck.filter(c=>c.kind==='standard'&&c.flavor==='salt').slice(0,6);
 for(const level of BOT_LEVELS){let n=0,f=0;let seed=123;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);for(let i=0;i<3000;i++){const a=chooseBotAction(v,rng,level);if(a.type==='CHALLENGE'){if(a.aspect==='number')n++;else f++;}}assert.ok(n+f>0,level+' must challenge before final card');assert.ok(f>0,level+' must consider flavor');}
});
test('certain flavor lie is challenged by informed bots',()=>{const state=setupGame([{id:'a',name:'A'},{id:'b',name:'B'}]);const v=viewFor(state,'b');v.phase='challenge';v.actorId='b';v.topClaim={number:5,flavor:'salt'};v.window={source:'a',candidates:['b'],index:0,lastCard:false};v.pileCount=2;v.publicReveals=createDeck().filter(c=>c.kind==='any-flavor'||c.kind==='standard'&&c.flavor==='salt').map(card=>({source:'a',card,claim:{number:5,flavor:'salt'}}));for(const level of ['hard','expert'])assert.deepEqual(chooseBotAction(v,()=>.5,level),{type:'CHALLENGE',aspect:'flavor'});});
