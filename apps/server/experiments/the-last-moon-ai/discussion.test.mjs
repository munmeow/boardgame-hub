import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createDiscussionAgent,discussionIntent,teamBeliefs,renderClaim} from './discussion.mjs';
import {estimateBeliefs,rand} from './reasoning.mjs';
import {createBotDiscussion} from './discussion-rounds.mjs';
const players=['A','B','C','D'].map(id=>({id,name:id}));
const view={viewer:'A',players,phase:'discussion',canAct:true,originalRole:'seer',deck:['werewolf','werewolf','seer','robber','troublemaker','villager','villager'],observations:[{position:1,role:'werewolf'}]};
const memory={type:'seerPlayer',target:'B'};
test('intention follows inferred final team, including changed roles',()=>{
 assert.equal(discussionIntent(view,{ownDistribution:{werewolf:0.75,seer:0.25},afterWolf:[0.75,0.1,0.1,0.1]}),'wolf-cover');
 assert.equal(discussionIntent(view,{ownDistribution:{tanner:0.8,seer:0.2}}),'draw-suspicion');
 assert.equal(discussionIntent(view,{ownDistribution:{minion:0.8,seer:0.2},afterWolf:[0,0.7,0.1,0.1]}),'shield-wolves');
 assert.equal(discussionIntent(view,{ownDistribution:{seer:0.5,werewolf:0.5}}),'cautious');
 assert.equal(discussionIntent(view,{ownDistribution:{seer:0.7,werewolf:0.3}}),'share-evidence');
 assert.equal(teamBeliefs(view,{fallback:true}).village,1);
});
test('discussion estimates beliefs but does not choose a vote',()=>{
 const b=estimateBeliefs(view,memory,rand(33),{samples:64});
 assert.equal(b.fallback,false);assert.equal(b.action,null);assert.equal(b.utilities,null);assert.equal(b.beforeWolf[1],1);
 assert.equal(view.phase,'discussion');
});
test('one consistent public claim, no duplicate round or cross-match action',()=>{
 const agent=createDiscussionAgent({viewer:'A',matchId:1,rng:rand(123),samples:32});
 const args={view,memory,matchId:1,round:0,claims:[]};
 const first=agent.speak(args);
 assert.equal(first.type,'claim');assert.equal(first.claim.speaker,'A');
 assert.equal(Object.hasOwn(first,'intent'),false);assert.equal(Object.hasOwn(first,'beliefs'),false);
 assert.equal(agent.speak(args),null);
 assert.equal(agent.speak({...args,matchId:2,round:1}),null);
 assert.equal(agent.speak({...args,view:{...view,phase:'vote'},round:1}),null);
 const later=agent.speak({...args,round:1,claims:[first.claim,{speaker:'C',role:'villager'}]});
 assert.ok(later===null||later.type==='question');
});
test('renderer distinguishes original role from end-of-night observations',()=>{
 const night=renderClaim(view,{speaker:'A',role:'seer',observations:[{position:1,role:'werewolf'}]});
 const last=renderClaim(view,{speaker:'A',role:'insomniac',observations:[{position:0,role:'werewolf'}]});
 assert.match(night.en,/starting role/);assert.match(night.en,/During my night action/);assert.match(last.en,/At the end of night/);
});
test('coordinator keeps public history separate and prevents repeated claims',()=>{
 const coordinator=createBotDiscussion({rounds:3,matchId:'r1',seats:[{viewer:'A'}],rngFor:()=>rand(9),samples:32});
 const args={views:new Map([['A',view]]),actions:new Map([['A',memory]])};
 const events=coordinator.step(args);
 assert.equal(events.length,1);assert.equal(events[0].type,'claim');
 events[0].claim.role='hunter';assert.notEqual(coordinator.publicClaims[0].role,'hunter');
 coordinator.step(args);coordinator.step(args);
 assert.equal(coordinator.publicClaims.length,1);assert.deepEqual(coordinator.step(args),[]);
});

