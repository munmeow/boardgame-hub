import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
// Supply an independently built worktree of AI 1.9.1 (commit 7d07479).
// Example: node mixed-191-30.mjs 100 /path/to/ai191-worktree
if(!process.argv[3])throw Error('Pass the built AI 1.9.1 worktree path as argument 3');
const baseline=resolve(process.argv[3]);
const source=async p=>import(pathToFileURL(resolve(baseline,p)).href);
const ai=async name=>source('apps/server/experiments/the-last-moon-ai/'+name);
const {createEngine,closeNightSlot,validateOnlineDeck,defaultOnlineDeck}=await source('packages/the-last-moon/dist/index.js');
const {rand,team}=await ai('reasoning.mjs');
const {createDiscussionAgent:agent14}=await ai('discussion.mjs');
const {strategicVote:vote14,planPublicVote:plan14}=await ai('voting.mjs');
import {createDiscussionAgent as agent19} from '../discussion.mjs';
import {strategicVote as vote19,planPublicVote as plan19} from '../voting.mjs';
const {assignPersonalities}=await ai('personalities.mjs');
const {strategicNightAction}=await ai('night.mjs');
const {createDebateLedger,compatibleSupplement,questionSignature}=await ai('convergence.mjs');
const {publicContradictions}=await ai('dialogue.mjs');
const perPresetPairs=Number(process.argv[2]??100);
if(!Number.isSafeInteger(perPresetPairs)||perPresetPairs<1||perPresetPairs>10000)throw Error('Invalid pair count');
const pools=[
 ['Classic',defaultOnlineDeck(4)],
 ['More Bluffing',['werewolf','werewolf','seer','robber','troublemaker','tanner','drunk']],
 ['Solo-Wolf',['werewolf','minion','seer','robber','troublemaker','insomniac','tanner']]
];
const versions=['1.9.1','3.0'];
const fresh=()=>({matches:0,finished:0,illegal:0,privateChecks:0,debateRounds:0,converged:0,safetyLimit:0,minRounds:999,maxRounds:0,repeatsSuppressed:0,roundHistogram:{},only191:0,only30:0,both:0,neither:0,more191:0,more30:0,equal:0,
 versions:Object.fromEntries(versions.map(v=>[v,{seats:0,wins:0,ownRoleCorrect:0,ownTeamCorrect:0,wolfBrier:0,wolfPredictions:0,accepted:0,effectiveSamples:0,fallback:0,nightActions:0,claims:0,falseClaims:0,publicContradictedFalseClaims:0,supplements:0,repeatsSuppressed:0,questions:0,answers:0,holds:0,supports:0,suggestions:0,changedFromSuggestion:0,byRole:{},byTeam:{},byInitialRole:{},bySeat:[0,0,0,0]}]))});
const rows=[],records=[],total=fresh(),started=performance.now();
const winTally=(dict,k,w)=>{const a=dict[k]??={seats:0,wins:0};a.seats++;a.wins+=+w};
for(const [pi,[pool,deck]] of pools.entries()){
 assert.ok(validateOnlineDeck(4,deck));const engine=createEngine(deck),r=fresh();
 for(let j=0;j<perPresetPairs;j++){
  const seed=20270101+pi*1000003+j*31337,baseId=pool+':'+j;
  const A=[[0,1],[0,2],[0,3]][j%3];
  let starting=null;
  for(let leg=0;leg<2;leg++){
   const matchId=baseId+':'+leg;
   const policy=Array.from({length:4},(_,i)=>(A.includes(i)!==Boolean(leg))?'1.9.1':'3.0');
   const players=Array.from({length:4},(_,i)=>({id:String(i),name:'Bot '+(i+1)}));
   const profiles=assignPersonalities(baseId,players.map(p=>({viewer:p.id})));
   const grng=players.map((_,i)=>rand(seed+997*(i+1)));
   const drng=players.map((_,i)=>rand(seed+17011*(i+1)));
   const agents=players.map((p,i)=>(policy[i]==='1.9.1'?agent14:agent19)({viewer:p.id,matchId,rng:drng[i],samples:96,profile:profiles.get(p.id),adaptive:true}));
   let s=engine.setup(players,rand(seed)),memory=new Map(),privateChecks=0;
   const initial=[...s.original];
   if(leg===0)starting=initial;else assert.deepEqual(initial,starting);
   function view(id){
    const v=engine.viewFor(s,id);assert.equal(v.viewer,id);
    if(s.phase!=='finished'){
     for(const key of ['positions','cards','finalRoles','originalRoles','votes','swaps','winners','eliminated'])assert.ok(!Object.hasOwn(v,key),'private leak '+key);
     privateChecks++;
    }
    return v;
   }
   function apply(id,a){assert.ok(engine.isLegalAction(s,id,a),JSON.stringify({pool,j,leg,id,a,phase:s.phase}));s=engine.applyAction(s,id,a,grng[+id])}
   players.forEach(p=>apply(p.id,{type:'confirmRole'}));
   const nightBySeat=[0,0,0,0];
   while(s.phase==='night'){
    for(const p of players){const v=view(p.id);if(!v.canAct)continue;
     const a=strategicNightAction(v,grng[+p.id],profiles.get(p.id));
     memory.set(p.id,a);apply(p.id,a);nightBySeat[+p.id]++;
    }s=closeNightSlot(s,rand(seed+s.step+89));
   }
   assert.equal(s.phase,'discussion');
   const claims=[],suggestions=[],history=[],views=players.map(p=>view(p.id)),ledger=createDebateLedger();
   let idle=0,debateRounds=0;const repeats=[0,0,0,0];
   // Same shared adaptive conversation and semantic duplicate suppression for both versions.
   function publish(e,i,round){
    if(!e)return false;
    const v=views[i];e.matchId=matchId;e.round=round;
    if(e.type==='question'&&!e.id){
     e.id='q:'+round+':'+v.viewer;e.topic=e.text.vi.includes('mâu thuẫn')?'conflict':'evidence';
     e.topicKey=questionSignature(e.target,{type:e.topic},claims.find(c=>c.speaker===e.target));
    }
    assert.equal(e.claim?.speaker??e.speaker,v.viewer);
    for(const k of ['beliefs','intent','utilities','profile','ownDistribution','afterWolf','social','tracker','cachedBeliefs'])assert.ok(!Object.hasOwn(e,k));
    assert.notEqual(e.type,'vote');
    if(e.type==='claim')assert.ok(!claims.some(c=>c.speaker===v.viewer));
    if(e.supplement)assert.ok(e.type==='answer'&&compatibleSupplement(claims.find(c=>c.speaker===v.viewer),e.supplement));
    if(!ledger.accept(e)){repeats[i]++;return false}
    if(e.type==='claim')claims.push(structuredClone(e.claim));
    if(e.supplement)claims[claims.findIndex(c=>c.speaker===v.viewer)]=structuredClone(e.supplement);
    if(e.type==='vote-suggestion')suggestions.push(structuredClone(e));
    history.push(structuredClone(e));
    return ledger.isProgress(e);
   }
   for(;debateRounds<24&&idle<2;debateRounds++){
    let progress=0;
    for(let i=0;i<4;i++){
     const v=views[i];
     const e=agents[i].speak({view:v,memory:memory.get(v.viewer),claims:structuredClone(claims),history:structuredClone(history),round:debateRounds,matchId});
     if(publish(e,i,debateRounds))progress++;
    }
    idle=progress?0:idle+1;
   }
   const reason=idle>=2?'no-new-content':'safety-limit';
   for(let i=0;i<4;i++){
    const v=views[i],options={claims:structuredClone(claims),suggestions:structuredClone(suggestions),matchId,samples:96,profile:profiles.get(v.viewer)};
    publish((policy[i]==='1.9.1'?plan14:plan19)(v,memory.get(v.viewer),drng[i],options),i,debateRounds);
   }
   const contradicted=new Set(publicContradictions(views[0],claims).map(c=>c.target));
   assert.equal(suggestions.length,4);
   players.forEach(p=>apply(p.id,{type:'readyDiscussion'}));assert.equal(s.phase,'vote');
   const voteViews=players.map(p=>view(p.id));
   const decisions=voteViews.map((v,i)=>(policy[i]==='1.9.1'?vote14:vote19)(v,memory.get(v.viewer),rand(seed+90001*(i+1)),{samples:96,claims,suggestions,matchId,profile:profiles.get(v.viewer)}));
   for(const p of players){
    const other=players.filter(q=>q.id!==p.id),before=other.map(q=>view(q.id));
    apply(p.id,decisions[+p.id].action);
    if(s.phase==='vote')other.forEach((q,k)=>assert.deepEqual(view(q.id),before[k]));
   }
   assert.equal(s.phase,'resolve');s=engine.advance(s,rand(seed));assert.equal(s.phase,'finished');
   const final=s.positions.slice(0,4).map(i=>s.cards[i].role),byWin=Object.fromEntries(versions.map(v=>[v,s.winners.filter(i=>policy[i]===v).length]));
   for(const row of [r,total]){
    row.matches++;row.finished++;row.privateChecks+=privateChecks;
    row.debateRounds+=debateRounds;row.converged+=+(reason==='no-new-content');row.safetyLimit+=+(reason==='safety-limit');
    row.minRounds=Math.min(row.minRounds,debateRounds);row.maxRounds=Math.max(row.maxRounds,debateRounds);row.roundHistogram[debateRounds]=(row.roundHistogram[debateRounds]??0)+1;row.repeatsSuppressed+=repeats.reduce((a,b)=>a+b,0);
    if(byWin['1.9.1']&&byWin['3.0'])row.both++;else if(byWin['1.9.1'])row.only191++;else if(byWin['3.0'])row.only30++;else row.neither++;
    if(byWin['1.9.1']>byWin['3.0'])row.more191++;else if(byWin['3.0']>byWin['1.9.1'])row.more30++;else row.equal++;
    for(let i=0;i<4;i++){
     const vr=row.versions[policy[i]],d=decisions[i],w=s.winners.includes(i);
     vr.seats++;vr.wins+=+w;vr.bySeat[i]+=+w;vr.nightActions+=nightBySeat[i];
     winTally(vr.byRole,final[i],w);winTally(vr.byInitialRole,initial[i],w);winTally(vr.byTeam,team(final[i]),w);
     const c=claims.find(c=>+c.speaker===i);if(c){vr.claims++;vr.falseClaims+=+(c.role!==initial[i]);vr.publicContradictedFalseClaims+=+(c.role!==initial[i]&&contradicted.has(c.speaker))}
     vr.repeatsSuppressed+=repeats[i];vr.supplements+=history.filter(e=>e.supplement&&+e.speaker===i).length;
     for(const type of ['question','answer','hold','support'])vr[type+'s']+=history.filter(m=>m.type===type&&+m.speaker===i).length;
     const suggestion=suggestions.find(c=>+c.speaker===i);if(suggestion){vr.suggestions++;vr.changedFromSuggestion+=+(suggestion.target!==d.action.target)}
     vr.fallback+=+d.fallback;if(d.fallback)continue;
     vr.ownRoleCorrect+=+(d.ownPrediction===final[i]);vr.ownTeamCorrect+=+(team(d.ownPrediction)===team(final[i]));vr.accepted+=d.accepted;vr.effectiveSamples+=d.effectiveSamples;
     for(let k=0;k<4;k++)if(k!==i){vr.wolfBrier+=(d.afterWolf[k]-(final[k]==='werewolf'?1:0))**2;vr.wolfPredictions++}
    }
   }
   records.push({pool,j,leg,policy,initial,final,winners:s.winners,eliminated:s.eliminated,byWin,debateRounds,reason,repeats, ...(j===0?{history,votes:s.votes}:{})});
  }
  if((j+1)%10===0)console.error(pool+': '+(j+1)*2+'/'+perPresetPairs*2);
 }
 rows.push({pool,...r});console.error(pool+' complete');
}
console.log(JSON.stringify({commits:{'1.9.1':'7d07479dcd6005a41693b1da7fb09e0e22030d02','3.0':'8fd4adc0ece1456f182d30acaee54c5db5135bdb'},rows,total,records,ms:Math.round(performance.now()-started)},null,2));
