import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOT_LEVELS,setupGame,activePlayerId,applyAction,viewFor,chooseBotAction,legalClaims,results} from '../dist/index.js';
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
test('all four levels choose legal actions and finish seeded mixed matches',()=>{
 for(let seed=1;seed<=40;seed++){
  const rng=seeded(seed), n=2+seed%5;
  let s=setupGame(Array.from({length:n},(_,i)=>({id:`p${i}`,name:`P${i}`})),rng), steps=0;
  while(s.phase!=='finished'&&steps++<2000){const id=activePlayerId(s),v=viewFor(s,id),a=chooseBotAction(v,rng,BOT_LEVELS[(Number(id.slice(1))+seed)%4]);
   if(a.type==='PLAY'){assert(v.hand.some(c=>c.id===a.cardId));assert(legalClaims(v.topClaim??undefined).some(c=>c.number===a.claim.number&&c.flavor===a.claim.flavor));}
   s=applyAction(s,id,a);
   assert.equal(new Set([...s.deck,...s.pile.map(e=>e.card),...s.players.flatMap(p=>[...p.hand,...p.captured])].map(c=>c.id)).size,101);
  } assert.equal(s.phase,'finished'); assert(results(s).winners.length);
 }
});
test('public history records only actual challenged card, survives later turns and old saves',()=>{
 let s=setupGame([{id:'a',name:'A'},{id:'b',name:'B'}],seeded(8));
 const card=s.players[0].hand[0];s=applyAction(s,'a',{type:'PLAY',cardId:card.id,claim:{number:1,flavor:'salt'}});
 assert.deepEqual(viewFor(s,'b').publicReveals,[]);
 s=applyAction(s,'b',{type:'CHALLENGE',aspect:'number'});
 assert.deepEqual(viewFor(s,'b').publicReveals,[{source:'a',card,claim:{number:1,flavor:'salt'}}]);
 s=applyAction(s,activePlayerId(s),{type:'DRAW'});assert.equal(viewFor(s,'a').publicReveals.length,1);
});
test('hard and expert detect an impossible declared number using public counts',()=>{
 let s=setupGame([{id:'a',name:'A'},{id:'b',name:'B'}],seeded(9));
 s=applyAction(s,'a',{type:'PLAY',cardId:s.players[0].hand[0].id,claim:{number:1,flavor:'salt'}});
 const v=viewFor(s,'b');
 v.hand=[];v.publicReveals=[];
 for(const f of ['salt','pepper','lime'])for(let i=1;i<=3;i++)v.publicReveals.push({source:'a',card:{id:`${f}-1-${i}`,kind:'standard',number:1,flavor:f},claim:{number:1,flavor:f}});
 for(let i=1;i<=5;i++)v.publicReveals.push({source:'a',card:{id:`any-number-${i}`,kind:'any-number'},claim:{number:1,flavor:'salt'}});
 for(const level of ['hard','expert'])assert.deepEqual(chooseBotAction(v,()=>.5,level),{type:'CHALLENGE',aspect:'number'});
});
