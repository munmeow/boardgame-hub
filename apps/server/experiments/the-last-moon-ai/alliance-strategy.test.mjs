import {test} from 'node:test';
import assert from 'node:assert/strict';
import {beliefEvidenceKey,createAllianceTracker,protectsSpeech,supportsCover,relatedSwapClaims} from './alliance-strategy.mjs';
import {reviewClaims} from './claims.mjs';
import {publiclyCompatibleClaim,coverOptions} from './cover.mjs';
import {createDiscussionAgent} from './discussion.mjs';
import {rand} from './reasoning.mjs';

const players=['A','B','C','D'].map(id=>({id,name:id}));
const deck=['werewolf','werewolf','seer','robber','troublemaker','villager','villager'];
const view={viewer:'A',players,deck,phase:'discussion',canAct:true,originalRole:'werewolf',observations:[{position:1,role:'werewolf'}]};
const ally=p=>({id:'B',seat:1,initialWolfAlly:true,wolfPartnerGivenOwnWolf:p,possibleProbe:false});
const c1={speaker:'B',role:'villager'},c2={speaker:'C',role:'seer'};
test('evidence key is stable under repeat, reorder and viewer public cover',()=>{
 const original=beliefEvidenceKey(view,null,[c1,c2]);
 assert.equal(beliefEvidenceKey(view,null,[c2,c1,c1,{speaker:'A',role:'villager'}]),original);
 assert.notEqual(beliefEvidenceKey(view,null,[c1,{...c2,action:{type:'seerPlayer',target:'D'}}]),original);
});
test('alliance hysteresis only counts distinct evidence revisions; no irreversible faction claim',()=>{
 const tracker=createAllianceTracker(),review=reviewClaims(view,[c1,c2]);
 const update=(key,p)=>tracker.update({key,view,review,social:[ally(p)]});
 update('1',0.8);assert.equal(tracker.get('B'),'aligned');assert.equal(supportsCover(ally(0.8),tracker),true);
 update('2',0.3);assert.equal(tracker.get('B'),'watch');assert.equal(protectsSpeech(ally(0.3),tracker),true);
 update('2',0.1);assert.equal(tracker.get('B'),'watch','same evidence is not another confirmation');
 update('3',0.3);assert.equal(tracker.get('B'),'possible-change');assert.equal(protectsSpeech(ally(0.3),tracker),false);
 update('4',0.65);assert.equal(tracker.get('B'),'possible-change');
 update('5',0.8);assert.equal(tracker.get('B'),'aligned');
 assert.equal(supportsCover({...ally(0.8),possibleProbe:true},tracker),false);
});
test('strong low confidence can prompt reassessment only with a relevant reviewed swap',()=>{
 const tracker=createAllianceTracker();
 const swap={speaker:'C',role:'troublemaker',action:{type:'troublemakerSwap',targets:['B','D']}};
 const review=reviewClaims(view,[swap]); const social=[ally(0.15)];
 assert.deepEqual(relatedSwapClaims(view,review,social[0],social).map(c=>c.speaker),['C']);
 tracker.update({key:'a',view,review,social});assert.equal(tracker.get('B'),'possible-change');
 const unrelated=reviewClaims(view,[{...swap,action:{type:'troublemakerSwap',targets:['A','D']}}]);
 assert.equal(relatedSwapClaims(view,unrelated,social[0],social).length,1,'viewer swaps affect joint partnership too');
 assert.equal(relatedSwapClaims(view,review,social[0],[...social,{id:'C',disputedClaim:true}]).length,0);
});
test('cover coordination never removes public inventory limits and rejects outgoing contradictory support',()=>{
 const cover=reviewClaims(view,[c1,c2]);
 const active=coverOptions(view,cover,{coordinationSeats:new Set(['B'])});
 const shifted=coverOptions(view,cover,{coordinationSeats:new Set()});
 assert.equal(active.find(c=>c.role==='villager').remaining,shifted.find(c=>c.role==='villager').remaining);
 assert.equal(active.find(c=>c.role==='villager').allyDuplicate,true);
 assert.equal(shifted.find(c=>c.role==='villager').allyDuplicate,false);
 const accusation={speaker:'B',role:'seer',action:{type:'seerPlayer',target:'D'},observations:[{position:3,role:'werewolf'}]};
 const claims=reviewClaims(view,[accusation,{speaker:'D',role:'villager'}]);
 assert.equal(publiclyCompatibleClaim(view,claims,claims.claims.find(c=>c.speaker==='B')),false);
});
test('an accusation before a plausible cover exists elicits a neutral question instead of revealing the initial wolf',()=>{
 const noSwaps={...view,deck:['werewolf','werewolf','seer','villager','villager','villager','villager']};
 const accusation={speaker:'B',role:'seer',action:{type:'seerPlayer',target:'A'},observations:[{position:0,role:'werewolf'}]};
 const agent=createDiscussionAgent({viewer:'A',matchId:'m',rng:rand(10),samples:32,adaptive:true});
 const e=agent.speak({view:noSwaps,claims:[accusation],round:0,matchId:'m'});
 assert.equal(e.type,'question');assert.equal(e.topic,'timing-check');assert.equal(e.target,'B');
 assert.ok(!Object.hasOwn(e,'claim'));assert.doesNotMatch(e.text.vi,/đồng đội|cùng phe/);
});
