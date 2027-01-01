import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDebateLedger,claimSignature,questionSignature,compatibleSupplement} from './convergence.mjs';
import {createBotDiscussion} from './discussion-rounds.mjs';
import {createDiscussionAgent} from './discussion.mjs';
import {renderQuestion} from './dialogue.mjs';
import {personality} from './personalities.mjs';
import {rand} from './reasoning.mjs';
import {createEngine,defaultOnlineDeck,closeNightSlot} from '../../../../packages/the-last-moon/dist/index.js';
const players=['A','B','C','D'].map(id=>({id,name:id}));
const deck=defaultOnlineDeck(4);
const base={speaker:'C',role:'seer'};
const expanded={...base,action:{type:'seerCenter',centers:[0,1]},observations:[{position:4,role:'robber'},{position:5,role:'troublemaker'}]};
test('semantic questions deduplicate across speakers and phrasing, reopen only on new evidence',()=>{
 const ledger=createDebateLedger(),topic={type:'missing-action',role:'seer'};
 const a={type:'question',speaker:'A',target:'C',topicKey:questionSignature('C',topic,base),text:{vi:'Một'}};
 assert.ok(ledger.accept(a));
 assert.equal(ledger.accept({...a,speaker:'B',text:{vi:'Hai'}}),false);
 assert.ok(ledger.accept({...a,topicKey:questionSignature('C',topic,expanded)}));
});
test('dedup ignores target order and observational ordering in same claim',()=>{
 const x={...expanded,action:{type:'seerCenter',centers:[1,0]},observations:[...expanded.observations].reverse()};
 assert.equal(claimSignature(x),claimSignature(expanded));
});
test('claim supplement may add evidence but never replace original role or earlier facts',()=>{
 assert.ok(compatibleSupplement(base,expanded));
 assert.equal(compatibleSupplement(expanded,base),false);
 assert.equal(compatibleSupplement(base,{...expanded,role:'robber'}),false);
 assert.equal(compatibleSupplement(expanded,{...expanded,observations:[...expanded.observations,{position:4,role:'werewolf'}]}),false);
 assert.equal(compatibleSupplement(expanded,expanded),false);
});
test('identical answer from same speaker is not republished for a different question',()=>{
 const ledger=createDebateLedger(),a={type:'answer',speaker:'C',target:'A',replyTo:'q:1:A',answerKey:claimSignature(base)};
 assert.ok(ledger.accept(a));
 assert.equal(ledger.accept({...a,target:'B',replyTo:'q:2:B'}),false);
 assert.ok(ledger.accept({...a,answerKey:claimSignature(expanded)}));
});
test('holds are published once and do not extend the debate',()=>{
 const ledger=createDebateLedger(),h={type:'hold',speaker:'D'};
 assert.ok(ledger.accept(h));assert.equal(ledger.accept(h),false);assert.equal(ledger.isProgress(h),false);
});
test('truthful cautious agent can add its actual observation once when questioned',()=>{
 const view={viewer:'C',players,deck,phase:'discussion',canAct:true,originalRole:'seer',observations:expanded.observations};
 // Force cautious disclosure for this fixture, without changing role or reading other data.
 const agent=createDiscussionAgent({viewer:'C',matchId:'m',rng:rand(4),adaptive:true,profile:{...personality('cautious'),disclose:1.01}});
 const first=agent.speak({view,memory:expanded.action,round:0,matchId:'m'});
 assert.deepEqual(first.claim,base);
 const q=renderQuestion(view,'A','C',{type:'missing-action',role:'seer'},'m',1,base);
 const reply=agent.speak({view,memory:expanded.action,claims:[base],history:[q],round:2,matchId:'m'});
 assert.deepEqual(reply.supplement,expanded);
 const q2=renderQuestion(view,'B','C',{type:'evidence'},'m',3,expanded);
 const second=agent.speak({view,memory:expanded.action,claims:[expanded],history:[q,reply,q2],round:4,matchId:'m'});
 assert.ok(!second?.supplement);assert.notEqual(second?.type,'answer');
});
function fixture(maxRounds=24){
 const engine=createEngine(deck);let s=engine.setup(players,rand(20270101));
 const c=createBotDiscussion({matchId:'adaptive-fixture',seats:players.map(p=>({viewer:p.id})),rngFor:id=>rand(id.charCodeAt(0)*123),samples:32,maxRounds});
 const actions=new Map();
 const rng=rand(88);
 function apply(p,a){assert.ok(engine.isLegalAction(s,p.id,a));s=engine.applyAction(s,p.id,a,rng)}
 players.forEach(p=>apply(p,{type:'confirmRole'}));
 while(s.phase==='night'){
  for(const p of players){const v=engine.viewFor(s,p.id);if(v.canAct){const a=c.nightAction({view:v,rng});actions.set(p.id,a);apply(p,a)}}
  s=closeNightSlot(s,rng);
 }
 return {c,args:{views:new Map(players.map(p=>[p.id,engine.viewFor(s,p.id)])),actions}};
}
test('adaptive debate ends after inactivity, emits exactly one public suggestion per seat',()=>{
 const {c,args}=fixture();
 const done=c.runUntilSettled(args);
 assert.equal(done.reason,'no-new-content');assert.ok(done.debateRounds>=2&&done.debateRounds<24);
 assert.ok(c.complete);assert.equal(c.publicSuggestions.length,4);
 assert.equal(new Set(c.publicClaims.map(x=>x.speaker)).size,c.publicClaims.length);
 const q=c.messages.filter(e=>e.type==='question');assert.equal(new Set(q.map(e=>e.topicKey)).size,q.length);
 const a=c.messages.filter(e=>e.type==='answer');assert.equal(new Set(a.map(e=>e.speaker+':'+e.answerKey)).size,a.length);
 assert.deepEqual(c.step(args),[]);
 assert.equal(c.runUntilSettled(args).events.length,0);
});
test('safety cap is observable rather than falsely reported as natural convergence',()=>{
 const {c,args}=fixture(2);const done=c.runUntilSettled(args);
 assert.equal(done.reason,'safety-limit');assert.equal(done.debateRounds,2);assert.equal(c.publicSuggestions.length,4);
});
test('missing private projection does not consume a discussion round or falsely conclude',()=>{
 const {c,args}=fixture();const views=new Map(args.views);views.delete('C');
 assert.deepEqual(c.step({...args,views}),[]);
 assert.equal(c.status.debateRounds,0);
 assert.throws(()=>c.runUntilSettled({...args,views}));
 assert.equal(c.complete,false);
});
