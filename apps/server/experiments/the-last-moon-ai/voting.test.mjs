import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewVoteIntents,makeVoteModel,strategicVote,planPublicVote} from './voting.mjs';
import {rand} from './reasoning.mjs';
import {createBotDiscussion} from './discussion-rounds.mjs';

const players=['A','B','C','D'].map(id=>({id,name:id}));
const view={viewer:'A',players,phase:'vote',canAct:true,originalRole:'seer',deck:['werewolf','werewolf','seer','robber','troublemaker','villager','villager'],observations:[{position:1,role:'werewolf'}]};
const memory={type:'seerPlayer',target:'B'};
const suggest=(speaker,target,matchId='m1')=>({type:'vote-suggestion',speaker,target,matchId});
test('vote suggestions deduplicate and ignore stale, self or actual vote messages',()=>{
 const x=suggest('B','C');
 const result=reviewVoteIntents(view,[x,x,suggest('C','C'),suggest('C','A','old'),{type:'vote',speaker:'D',target:'A',matchId:'m1'},suggest('D','C'),suggest('D','B')],'m1');
 assert.deepEqual(result,[{speaker:'B',target:'C',weight:0.8},{speaker:'D',target:'B',weight:0.35}]);
 assert.deepEqual(reviewVoteIntents(view,[x],null),[]);
});
test('opponent model produces legal hypothetical ballots without final role data',()=>{
 const model=makeVoteModel({claims:[],intents:reviewVoteIntents(view,[suggest('C','B')],'m1')});
 const predicted=model({view,self:0,original:['seer','werewolf','robber','villager','werewolf','troublemaker','villager'],knowledge:[view.observations,[],[{position:2,role:'villager'}],[]],actions:[memory,null,{type:'robberSwap',target:'D'},null],rng:rand(9),basic:()=>[-1,0,1,2]});
 assert.equal(predicted.length,3);
 for(const m of predicted){assert.equal(m.votes[0],-1);assert.ok(m.weight>0);m.votes.slice(1).forEach((x,i)=>assert.ok(Number.isInteger(x)&&x>=0&&x<4&&x!==i+1));}
});
test('planning generates a non-binding public suggestion, never an actual vote',()=>{
 const discuss={...view,phase:'discussion'};
 const result=strategicVote(discuss,memory,rand(10),{planningOnly:true,matchId:'m1',samples:32});
 assert.equal(result.action,null);
 assert.ok(['B','C','D'].includes(result.plannedTarget));
 const message=planPublicVote(discuss,memory,rand(10),{matchId:'m1',samples:32});
 assert.equal(message.type,'vote-suggestion');assert.equal(message.speaker,'A');
 assert.equal(message.matchId,'m1');assert.ok(['B','C','D'].includes(message.target));
 assert.equal(Object.hasOwn(message,'utilities'),false);assert.equal(Object.hasOwn(message,'action'),false);
 assert.equal(planPublicVote(view,memory,rand(10),{matchId:'m1'}),null);
});
test('strategic vote valid and calculated outcome estimates bounded',()=>{
 const result=strategicVote(view,memory,rand(77),{samples:64,matchId:'m1',suggestions:[suggest('B','C'),suggest('D','B')]});
 assert.equal(result.action.type,'vote');assert.ok(['B','C','D'].includes(result.action.target));
 assert.equal(result.fallback,false);
 for(const vector of [result.utilities,result.selfElimination,result.wolfElimination]){
  assert.equal(vector[0],null);
  for(const p of vector.slice(1))assert.ok(Number.isFinite(p)&&p>=-1e-10&&p<=1+1e-10);
 }
 assert.equal(strategicVote({...view,canAct:false},memory,rand(1)).action,null);
});
test('coordinator keeps the public suggestion and actual ballot separate',()=>{
 const coordinator=createBotDiscussion({rounds:3,matchId:'m1',seats:[{viewer:'A'}],rngFor:()=>rand(3),samples:32});
 const args={views:new Map([['A',{...view,phase:'discussion'}]]),actions:new Map([['A',memory]])};
 coordinator.step(args);coordinator.step(args);coordinator.step(args);
 assert.equal(coordinator.publicClaims.length,1);
 assert.equal(coordinator.publicSuggestions.length,1);
 const ballot=coordinator.vote({view,memory,rng:rand(3)});
 assert.equal(ballot.type,'vote');assert.ok(['B','C','D'].includes(ballot.target));
 assert.ok(coordinator.messages.every(m=>m.type!=='vote'));
});

