import assert from 'node:assert/strict';
import {inventory,validateDeck,validateOnlineDeck,createEngine,closeNightSlot,nightSchedule,botAction,resolveVotes} from '../../../packages/the-last-moon/dist/index.js';
import {LastMoonRooms} from '../src/the-last-moon-rooms.mjs';
import {nightCue,actionMs,voiceLengths} from '../src/the-last-moon-narration.mjs';
const rand=seed=>{let x=seed>>>0;return()=>((x=Math.imul(x,1664525)+1013904223|0)>>>0)/4294967296;};
const players=n=>Array.from({length:n},(_,i)=>({id:String(i),name:'QA '+i}));
const roles=Object.entries(inventory), decks=[];
function enumerate(i,deck){
 if(deck.length>13)return;
 if(i===roles.length){if(deck.length>=6&&validateDeck(deck.length-3,deck))decks.push(deck);return;}
 const [role,max]=roles[i];for(let n=0;n<=max;n++)enumerate(i+1,[...deck,...Array(n).fill(role)]);
}
enumerate(0,[]);
function oracle(cards,votes){
 const counts=Array(cards.length).fill(0);for(const v of votes)counts[v]++;
 const best=Math.max(...counts);const eliminated=counts.map((c,i)=>best>=2&&c===best?i:-1).filter(i=>i>=0);
 for(const i of [...eliminated])if(cards[i]==='hunter'&&!eliminated.includes(votes[i]))eliminated.push(votes[i]);
 eliminated.sort((a,b)=>a-b);
 const deadRoles=eliminated.map(i=>cards[i]);const wolf=cards.includes('werewolf'),wolfDead=deadRoles.includes('werewolf'),tannerDead=deadRoles.includes('tanner');
 const winners=[];for(let i=0;i<cards.length;i++){
  const r=cards[i];let win=false;
  if(r==='tanner')win=eliminated.includes(i);
  else if(r==='werewolf')win=!wolfDead&&!tannerDead;
  else if(r==='minion')win=!tannerDead&&(wolf?!wolfDead:deadRoles.some(x=>x!=='minion'));
  else win=wolfDead||(!wolf&&eliminated.length===0);
  if(win)winners.push(i);
 }
 return {eliminated,winners};
}
const deckCount={},actions={},roleSeats={},coverage=new Set(),cardRole=r=>r.cards[r.positions[0]].role;
let matches=0,checks=0;
function legalChoices(s,id){
 const other=s.players.filter(p=>p.id!==id).map(p=>p.id);
 return [
  ...['confirmRole','readyDiscussion','wolfAcknowledge','minionAcknowledge','masonAcknowledge','insomniacAcknowledge','skip'].map(type=>({type})),
  ...[0,1,2].flatMap(center=>[{type:'wolfPeek',center},{type:'drunkSwap',center}]),
  ...other.flatMap(target=>[{type:'seerPlayer',target},{type:'robberSwap',target},{type:'vote',target}]),
  ...[[0,1],[0,2],[1,2]].map(centers=>({type:'seerCenter',centers})),
  ...other.flatMap((a,i)=>other.slice(i+1).map(b=>({type:'troublemakerSwap',targets:[a,b]})))
 ];
}
for(const [di,deck] of decks.entries()){
 const n=deck.length-3;deckCount[n]=(deckCount[n]??0)+1;
 for(let v=0;v<3;v++){
  const rng=rand(1009*(di+1)+v),e=createEngine(deck);let s=e.setup(players(n),rng),steps=0;
  s.original.forEach(role=>roleSeats[role]=(roleSeats[role]??0)+1);
  const schedule=nightSchedule(deck);let slots=0;
  while(s.phase!=='finished'){
   assert.ok(++steps<=150);const d=e.decision(s);
   assert.equal(new Set(s.positions).size,n+3);
   for(const p of s.players){
    const view=e.viewFor(s,p.id);
    assert.equal(view.originalRole,s.original[Number(p.id)]);
    assert.equal(view.ownVote,s.votes[Number(p.id)]);
    for(const k of ['positions','cards','done','originalRoles','finalRoles','votes','swaps','winners','eliminated'])assert.equal(Object.hasOwn(view,k),false);
    checks++;
   }
   if(d.kind==='automatic'||(s.phase==='night'&&v===2&&rng()<.4)){
    if(s.phase==='night'){assert.equal(schedule[s.step],schedule[slots]);slots++;s=closeNightSlot(s,rng);}
    else s=e.advance(s,rng);continue;
   }
   const id=d.actors[Math.floor(rng()*d.actors.length)],old=s;
   const choices=legalChoices(s,id).filter(a=>e.isLegalAction(s,id,a));
   assert.ok(choices.length>0);
   const action=v===1?botAction(e.viewFor(s,id),rng):choices[Math.floor(rng()*choices.length)];
   assert.ok(action&&e.isLegalAction(s,id,action));actions[action.type]=(actions[action.type]??0)+1;
   if(s.phase==='night')coverage.add(s.original[Number(id)]);
   const before=structuredClone(s);
   s=e.applyAction(s,id,action,rng);
   assert.deepEqual(old,before);
   assert.ok(!e.isLegalAction(s,id,action)||s.phase!==old.phase);
   if((old.phase==='night'||old.phase==='vote')&&s.phase===old.phase)
    for(const p of old.players.filter(p=>p.id!==id))assert.deepEqual(e.viewFor(s,p.id),e.viewFor(old,p.id));
  }
  assert.equal(slots,schedule.length);
  const final=s.positions.slice(0,n).map(i=>s.cards[i].role);
  assert.deepEqual({eliminated:s.eliminated,winners:s.winners},oracle(final,s.votes));
  matches++;
 }
}
console.log(JSON.stringify({decks:decks.length,deckCount,matches,privateProjectionChecks:checks,actions,activeRoles:[...coverage],roleSeats},null,2));
let serverMatches=0,pauseChecks=0,stages=0;
for(let n=3;n<=10;n++){
 const candidates=decks.filter(d=>d.length===n+3&&validateOnlineDeck(n,d));
 for(let i=0;i<25;i++){
  const deck=candidates[Math.floor(i*(candidates.length-1)/24)],rng=rand(n*100+i);let now=0;
  const store=new LastMoonRooms({now:()=>now});const {r,m}=store.create('QA0','s0');
  const members=[m,...Array.from({length:n-1},(_,j)=>store.join(r,'QA'+(j+1),'s'+(j+1)))];
  store.configure(r,m,deck);for(const p of members)store.ready(r,p,true);store.start(r,m);
  for(const p of members)store.act(r,p,store.revisionFor(r,p),{type:'confirmRole'},r.match);
  const time0=store.view(r,m).night.timeline;
  assert.equal(time0.elapsedMs,0);let elapsed=0,actionsSeen=0;
  const expected=voiceLengths['batdaudem'+r.introVariant]+nightSchedule(deck).reduce((t,role)=>t+nightCue('wake',role).durationMs+actionMs+nightCue('sleep',role).durationMs,0);
  assert.equal(time0.totalMs,expected);
  while(r.game.phase==='night'){
   const stage=r.narration.stage,deadline=r.deadline,initial=store.view(r,m);
   stages++;
   assert.equal(initial.night.timeline.elapsedMs,elapsed);
   if(stage==='action'){actionsSeen++;assert.equal(initial.night.remainingMs,15000);}
   if(stage==='action'&&actionsSeen===1){
    now+=5000;const remaining=store.view(r,m).night.remainingMs;
    store.disconnect(r,members[1]);const frozen=store.view(r,m).night.timeline.elapsedMs;
    now+=60000;store.pump(r);assert.equal(store.view(r,m).night.timeline.elapsedMs,frozen);
    store.resume(r,members[1].token,'resume');
    assert.equal(store.view(r,m).night.remainingMs,remaining);
    pauseChecks++;
   }
   if(stage==='action'){
    for(const p of members){
     const view=store.view(r,p);
     if(view.game.canAct){const a=botAction(view.game,rng);store.act(r,p,store.revisionFor(r,p),a,r.match);}
    }
   }
   const duration=initial.narration.durationMs;
   now=r.deadline-1;store.pump(r);
   assert.equal(store.view(r,m).night.timeline.elapsedMs,elapsed+duration-1);
   assert.equal(r.narration.stage,stage);
   now=r.deadline;store.pump(r);elapsed+=duration;
  }
  assert.equal(elapsed,expected);
  assert.equal(actionsSeen,nightSchedule(deck).length);
  assert.equal(r.game.phase,'discussion');assert.equal(r.narration.stage,'dawn');assert.equal(store.view(r,m).night,null);
  assert.throws(()=>store.act(r,m,store.revisionFor(r,m),{type:'readyDiscussion'},r.match));
  now=r.deadline;store.pump(r);
  for(const p of members)store.act(r,p,store.revisionFor(r,p),{type:'readyDiscussion'},r.match);
  assert.equal(r.game.phase,'vote');
  for(const [j,p] of members.entries())store.act(r,p,store.revisionFor(r,p),{type:'vote',target:members[(j+1)%n].id},r.match);
  assert.equal(r.game.phase,'finished');assert.deepEqual(r.game.eliminated,[]);
  const final=store.view(r,m).game;for(const p of members)assert.deepEqual(store.view(r,p).game.finalRoles,final.finalRoles);
  store.rematch(r,m);assert.equal(r.game,null);assert.equal(r.members.length,n);
  store.close();serverMatches++;
 }
}
console.log(JSON.stringify({serverMatches,pauseChecks,stages},null,2));
