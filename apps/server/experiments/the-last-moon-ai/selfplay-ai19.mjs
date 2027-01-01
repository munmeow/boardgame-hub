import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createEngine,closeNightSlot,validateOnlineDeck,defaultOnlineDeck} from '../../../../packages/the-last-moon/dist/index.js';
import {rand,team} from './reasoning.mjs';
import {createBotDiscussion} from './discussion-rounds.mjs';
import {strategicVote} from './voting.mjs';
import {assignPersonalities} from './personalities.mjs';

const pools=[
 ['Classic',defaultOnlineDeck(4)],
 ['More Bluffing',['werewolf','werewolf','seer','robber','troublemaker','tanner','drunk']],
 ['Solo-Wolf',['werewolf','minion','seer','robber','troublemaker','insomniac','tanner']]
];
const rows=[];
// Default 300 completed matches (100 per preset); supply per-preset count to override.
const perPreset=Number(process.argv[2]??100);
if(!Number.isSafeInteger(perPreset)||perPreset<1||perPreset>10000)throw Error('Invalid matches per preset');
const fresh=()=>({matches:0,finished:0,initialNoWolf:0,noWolf:0,noElimination:0,multiElimination:0,wolfEliminated:0,
 villageWins:0,wolfWins:0,tannerWins:0,noWinner:0,coWins:0,
 debateRounds:0,converged:0,safetyLimit:0,repeatsSuppressed:0,claims:0,falseClaims:0,questions:0,answers:0,holds:0,supports:0,suggestions:0,changedFromSuggestion:0,
 nightActions:0,votes:0,illegal:0,privateChecks:0,fallback:0,roleSwapped:0,
 ownRoleCorrect:0,ownTeamCorrect:0,wolfBrier:0,wolfPredictions:0,
 effectiveSamples:0,accepted:0,byRole:{},byTeam:{},bySeat:[0,0,0,0],
 finals:[],ms:0});
const aggregate=fresh(),started=performance.now();
for(const [poolIndex,[name,deck]] of pools.entries()){
 assert.ok(validateOnlineDeck(4,deck));
 const engine=createEngine(deck),row=fresh(),begin=performance.now();
 for(let j=0;j<perPreset;j++){
  const seed=20270101+poolIndex*1000003+j*31337,matchId=name+':'+j;
  const players=Array.from({length:4},(_,i)=>({id:String(i),name:'Bot '+(i+1)}));
  const seats=players.map(p=>({viewer:p.id}));
  const profiles=assignPersonalities(matchId,seats);
  const discussion=createBotDiscussion({matchId,seats,rngFor:id=>rand(seed+17011*(+id+1)),samples:96});
  const rngs=players.map((_,i)=>rand(seed+997*(i+1)));
  let state=engine.setup(players,rand(seed)),memory=new Map(),nightActions=0,privacyChecks=0;
  const initial=[...state.original];
  function view(id){
   const v=engine.viewFor(state,id);
   assert.equal(v.viewer,id);
   if(state.phase!=='finished'){
    for(const k of ['positions','cards','finalRoles','originalRoles','votes','swaps','winners','eliminated'])assert.ok(!Object.hasOwn(v,k),'leaked '+k);
    privacyChecks++;
   }
   return v;
  }
  function apply(id,action){
   if(!engine.isLegalAction(state,id,action))throw Error('Illegal action: '+JSON.stringify({name,j,id,action,phase:state.phase}));
   state=engine.applyAction(state,id,action,rngs[+id]);
  }
  players.forEach(p=>apply(p.id,{type:'confirmRole'}));
  while(state.phase==='night'){
   for(const p of players){
    const v=view(p.id);if(!v.canAct)continue;
    const a=discussion.nightAction({view:v,rng:rngs[+p.id]});memory.set(p.id,a);apply(p.id,a);nightActions++;
   }
   state=closeNightSlot(state,rand(seed+state.step+89));
  }
  assert.equal(state.phase,'discussion');
  const discussionViews=new Map(players.map(p=>[p.id,view(p.id)]));
  const settled=discussion.runUntilSettled({views:discussionViews,actions:memory});
  assert.ok(settled.complete);
  const claims=discussion.publicClaims,suggestions=discussion.publicSuggestions,messages=discussion.messages;
  assert.ok(claims.length<=4);
  assert.equal(suggestions.length,4);
  assert.equal(new Set(claims.map(c=>c.speaker)).size,claims.length);
  assert.ok(messages.every(m=>m.type!=='vote'&&!Object.hasOwn(m,'beliefs')&&!Object.hasOwn(m,'utilities')&&!Object.hasOwn(m,'intent')));
  for(const p of players)apply(p.id,{type:'readyDiscussion'});
  assert.equal(state.phase,'vote');
  const voteViews=players.map(p=>view(p.id));
  // All decisions use the same pre-vote snapshots, not other seats' sealed choices.
  const decisions=voteViews.map((v,i)=>strategicVote(v,memory.get(v.viewer),rand(seed+90001*(i+1)),{samples:96,claims,suggestions,matchId,profile:profiles.get(v.viewer)}));
  for(const p of players){
   const before=players.filter(q=>q.id!==p.id).map(q=>view(q.id));
   apply(p.id,decisions[+p.id].action);
   if(state.phase==='vote')for(const [k,q]of players.filter(q=>q.id!==p.id).entries())assert.deepEqual(view(q.id),before[k]);
  }
  assert.equal(state.phase,'resolve');state=engine.advance(state,rand(seed));assert.equal(state.phase,'finished');
  const final=state.positions.slice(0,4).map(i=>state.cards[i].role),winnerTeams=new Set(state.winners.map(i=>team(final[i])));
  const won=state.winners.length>0;
  for(const r of [row,aggregate]){
   r.matches++;r.finished++;r.debateRounds+=settled.debateRounds;r.converged+=+(settled.reason==='no-new-content');r.safetyLimit+=+(settled.reason==='safety-limit');r.repeatsSuppressed+=settled.repeatsSuppressed;r.initialNoWolf+=+!initial.includes('werewolf');r.noWolf+=+!final.includes('werewolf');
   r.noElimination+=+(state.eliminated.length===0);r.multiElimination+=+(state.eliminated.length>1);
   r.wolfEliminated+=+state.eliminated.some(i=>final[i]==='werewolf');
   r.villageWins+=+winnerTeams.has('village');r.wolfWins+=+winnerTeams.has('wolf');r.tannerWins+=+winnerTeams.has('tanner');r.noWinner+=+!won;r.coWins+=+(winnerTeams.size>1);
   r.claims+=claims.length;r.falseClaims+=claims.filter(c=>c.role!==initial[+c.speaker]).length;
   r.questions+=messages.filter(m=>m.type==='question').length;r.answers+=messages.filter(m=>m.type==='answer').length;r.holds+=messages.filter(m=>m.type==='hold').length;r.supports+=messages.filter(m=>m.type==='support').length;r.suggestions+=suggestions.length;
   r.changedFromSuggestion+=suggestions.filter(s=>decisions[+s.speaker].action.target!==s.target).length;
   r.nightActions+=nightActions;r.votes+=4;r.privateChecks+=privacyChecks;
   r.roleSwapped+=final.filter((x,i)=>x!==initial[i]).length;
   for(let i=0;i<4;i++){
    const role=final[i],side=team(role),won=state.winners.includes(i),d=decisions[i];
    const a=r.byRole[role]??={seats:0,wins:0},b=r.byTeam[side]??={seats:0,wins:0};
    a.seats++;a.wins+=+won;b.seats++;b.wins+=+won;r.bySeat[i]+=+won;
    r.fallback+=+d.fallback;
    if(d.fallback)continue;
    r.ownRoleCorrect+=+(d.ownPrediction===role);r.ownTeamCorrect+=+(team(d.ownPrediction)===side);
    r.accepted+=d.accepted;r.effectiveSamples+=d.effectiveSamples;
    for(let k=0;k<4;k++)if(k!==i){r.wolfBrier+=(d.afterWolf[k]-(final[k]==='werewolf'?1:0))**2;r.wolfPredictions++}
   }
  }
  if(j===0)row.example={initial,final,discussionStatus:settled.reason,debateRounds:settled.debateRounds,claims:claims.map(c=>({speaker:c.speaker,role:c.role})),messages:messages.map(m=>m.text.vi),suggestions:suggestions.map(s=>({speaker:s.speaker,target:s.target})),votes:state.votes,eliminated:state.eliminated,winners:state.winners};
  if((j+1)%25===0)console.error(name+': '+(j+1)+'/'+perPreset);
 }
 row.ms=Math.round(performance.now()-begin);rows.push({pool:name,...row});console.error(name+' complete');
}
aggregate.ms=Math.round(performance.now()-started);
console.log(JSON.stringify({policy:'AI 1.9.1',matchesPerPreset:perPreset,rows,aggregate},null,2));
