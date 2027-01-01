import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewClaims} from './claims.mjs';
import {publicContradictions,challengeTopic,renderQuestion,answerQuestion,unansweredQuestion} from './dialogue.mjs';
import {createDiscussionAgent,renderClaim} from './discussion.mjs';
import {createBotDiscussion} from './discussion-rounds.mjs';
import {coordinateWolfVote} from './voting.mjs';
import {assignPersonalities,personality,personalityIds} from './personalities.mjs';
import {strategicNightAction,seerPlayerProbability} from './night.mjs';
import {reasoning,rand} from './reasoning.mjs';
const players=['A','B','C','D'].map(id=>({id,name:id}));
const deck=['werewolf','werewolf','seer','robber','troublemaker','villager','villager'];
const seer={viewer:'C',players,deck,phase:'discussion',canAct:true,originalRole:'seer',observations:[{position:4,role:'robber'},{position:5,role:'troublemaker'}]};
const sc={speaker:'C',role:'seer',action:{type:'seerCenter',centers:[0,1]},observations:seer.observations};
const tc={speaker:'D',role:'troublemaker'};
const wolf={...seer,viewer:'A',phase:'vote',originalRole:'werewolf',observations:[{position:3,role:'werewolf'}]};
test('center role contradiction becomes concrete challenge with explicit public source',()=>{
 const review=reviewClaims(seer,[tc]);
 const topic=challengeTopic(seer,review,review.claims[0],sc);
 assert.equal(topic.type,'center-capacity');
 const q=renderQuestion(seer,'C','D',topic,'m',1);
 assert.match(q.text.vi,/Kẻ gây rối ở trung tâm/);
 assert.equal(q.topic,'center-capacity');
});
test('later Robber observations do not imply an original role contradiction',()=>{
 const c={speaker:'B',role:'robber',action:{type:'robberSwap',target:'D'},observations:[{position:1,role:'villager'}]};
 assert.deepEqual(publicContradictions(seer,[c,tc]),[]);
});
test('unsupported role observation does not generate a concrete contradiction',()=>{
 assert.deepEqual(publicContradictions(seer,[{...sc,action:null},tc]),[]);
});
test('reply only restates previously disclosed evidence, never private extra facts',()=>{
 const q=renderQuestion(seer,'C','D',{type:'missing-action',role:'troublemaker'},'m',1);
 const v={...seer,viewer:'D',originalRole:'werewolf',observations:[{position:0,role:'werewolf'}]};
 const a=answerQuestion(v,q,tc,renderClaim);
 assert.equal(a.replyTo,q.id);assert.ok(!a.text.vi.includes('Ma sói'));
 assert.ok(!Object.hasOwn(a,'observations'));assert.ok(!Object.hasOwn(a,'claim'));
});
test('question selection is match-scoped, only earlier rounds and once per id',()=>{
 const q=renderQuestion(wolf,'D','A',{type:'evidence'},'m',1);
 assert.equal(unansweredQuestion(wolf,[q],new Set(),'m',1),undefined);
 assert.equal(unansweredQuestion(wolf,[q],new Set(),'other',2),undefined);
 assert.equal(unansweredQuestion(wolf,[q],new Set([q.id]),'m',2),undefined);
 assert.equal(unansweredQuestion(wolf,[q],new Set(),'m',2),q);
});
test('agent replies to a valid earlier challenge, preserving its original claim',()=>{
 const a=createDiscussionAgent({viewer:'C',matchId:'m',rng:rand(12),profile:personality('analyst')});
 const x=a.speak({view:seer,memory:sc.action,round:0,matchId:'m'});
 assert.equal(x.type,'claim');
 const q=renderQuestion(seer,'B','C',{type:'evidence'},'m',1);
 const ans=a.speak({view:seer,memory:sc.action,round:2,matchId:'m',claims:[x.claim],history:[q]});
 assert.equal(ans.type,'answer');assert.equal(ans.replyTo,q.id);assert.match(ans.text.vi,/Tiên tri/);
 assert.notEqual(a.speak({view:seer,memory:sc.action,round:3,matchId:'m',claims:[x.claim],history:[q]})?.type,'answer');
});
test('wolf aligns near-optimal votes but ignores unknown allies or far-worse choices',()=>{
 const r={fallback:false,plannedTarget:'C',action:{type:'vote',target:'C'},ownDistribution:{werewolf:0.8,villager:0.2},afterWolf:[0.8,0.2,0.2,0.9],utilities:[null,0.67,0.69,0.2]};
 const s=[{speaker:'D',target:'B',weight:0.8}];
 assert.equal(coordinateWolfVote(wolf,r,s,personality('cooperative')).plannedTarget,'B');
 assert.equal(coordinateWolfVote(wolf,r,[{speaker:'B',target:'D',weight:0.8}]).plannedTarget,'C');
 assert.equal(coordinateWolfVote(wolf,{...r,utilities:[null,0.4,0.69,0.2]},s).plannedTarget,'C');
 assert.equal(coordinateWolfVote(wolf,{...r,action:null},s).action,null);
 assert.equal(coordinateWolfVote({...wolf,originalRole:'villager'},r,s).plannedTarget,'C');
});
test('advanced samples stay bounded and private evidence remains pinned',()=>{
 const r=reasoning({...seer,phase:'vote'},sc.action,rand(18),{samples:64,advanced:true,claims:[tc]});
 assert.ok(r.accepted>=64&&r.accepted<=128);
 assert.equal(r.ownDistribution.seer,1);
 assert.equal(r.fallback,false);
});
test('seer action policy stays legal and has room-size and style variation',()=>{
 const v={...seer,phase:'night'};
 const large={...v,players:Array.from({length:10},(_,i)=>({id:String(i),name:String(i)}))};
 assert.ok(seerPlayerProbability(large)>seerPlayerProbability(v));
 assert.ok(seerPlayerProbability(v,personality('aggressive'))>seerPlayerProbability(v,personality('cautious')));
 for(let i=0;i<50;i++){
  const a=strategicNightAction(v,rand(i*1234));
  if(a.type==='seerPlayer')assert.ok(players.some(p=>p.id===a.target&&p.id!==v.viewer));
  else {assert.equal(a.type,'seerCenter');assert.equal(new Set(a.centers).size,2)}
 }
 assert.equal(strategicNightAction({...v,canAct:false},rand(1)),null);
});
test('profiles stable, distinct where possible, and explicitly configurable',()=>{
 const seats=players.map(p=>({viewer:p.id}));
 const a=assignPersonalities('match',seats),b=assignPersonalities('match',seats);
 assert.deepEqual(a,b);assert.equal(new Set([...a.values()].map(p=>p.id)).size,4);
 assert.equal(assignPersonalities('match',[{viewer:'A',personality:'deceiver'}]).get('A').id,'deceiver');
 assert.equal(personalityIds.length,6);
});
test('five-round coordinator uses private seat profiles, public history and sealed vote API',()=>{
 const c=createBotDiscussion({rounds:5,matchId:'m',seats:[{viewer:'C',personality:'analyst'}],rngFor:()=>rand(22)});
 const args={views:new Map([['C',seer]]),actions:new Map([['C',sc.action]])};
 for(let i=0;i<5;i++)c.step(args);
 assert.deepEqual(c.step(args),[]);assert.equal(c.publicClaims.length,1);assert.equal(c.publicSuggestions.length,1);
 assert.ok(c.messages.every(m=>m.matchId==='m'&&!Object.hasOwn(m,'profile')&&!Object.hasOwn(m,'beliefs')&&m.type!=='vote'));
 assert.equal(c.vote({view:{...seer,phase:'vote'},memory:sc.action,rng:rand(1)}).type,'vote');
});
