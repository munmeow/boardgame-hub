import assert from 'node:assert/strict';
import {setup,apply,legal,total,score,results,ENERGIES,CATALOG,TARGET,LIMIT} from '../../apps/server/dist/gemstone/engine.js';
import {chooseBotAction,difficulties} from '../../apps/server/dist/gemstone/bot.js';
const makeRng=seed=>{let n=seed>>>0;return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;}};
const shuffled=(list,rng)=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const stat=Object.fromEntries(difficulties.map(level=>[level,{first:0,sole:0,tiedFirst:0,winCredit:0,points:0,ranks:0,purchased:0,nobles:0,reserved:0,actions:{},rankCounts:[0,0,0,0],seats:[0,0,0,0],winsBySeat:[0,0,0,0]}]));
const games=[],errors=[];const start=performance.now();const allIds=new Set(CATALOG.map(c=>c.id));
let checks=0;let order=[];
const count=Number(process.argv[2]??100);if(!Number.isInteger(count)||count<4||count>10000||count%4!==0)throw Error('Choose a multiple of four between 4 and 10000');
for(let index=0;index<count;index++){
 const seed=index+1;
 if(index%4===0)order=shuffled(difficulties,makeRng((seed*2654435761)>>>0));
 const k=index%4;const seats=[...order.slice(k),...order.slice(0,k)];
 const rngFor=Object.fromEntries(difficulties.map((l,i)=>[l,makeRng(((seed*747796405)+(i+1)*2891336453)>>>0)]));
 let s=setup(seats.map(l=>({id:l,name:l})),makeRng((seed*2246822519)>>>0));
 const actionsByLevel=Object.fromEntries(difficulties.map(l=>[l,{}]));let actions=0,turns=0,maxHand=0,overflowPhases=0;
 try {
  assert.equal(total(s.bank),40);
  while(s.phase!=='finished'&&actions<600){
   const acting=s.players[s.turn].id;const a=chooseBotAction(s,acting,rngFor[acting]);assert.ok(legal(s,acting,a),'illegal move');
   const before=s; s=apply(s,acting,a);actions++;
   actionsByLevel[acting][a.kind]=(actionsByLevel[acting][a.kind]??0)+1;
   maxHand=Math.max(maxHand,...s.players.map(p=>total(p.tokens)));
   if(s.phase==='return')overflowPhases++;
   if(s.turn!==before.turn||s.phase==='finished')turns++;
   for(const color of ENERGIES){
    assert.ok(s.bank[color]>=0&&Number.isInteger(s.bank[color]));
    assert.equal(s.bank[color]+s.players.reduce((n,p)=>n+p.tokens[color],0),s.supply[color], 'token conservation');
    for(const p of s.players)assert.ok(p.tokens[color]>=0&&Number.isInteger(p.tokens[color]));
   }
   const cards=[...s.market.flat(),...s.decks.flat(),...s.players.flatMap(p=>[...p.built,...p.sealed])];
   assert.equal(cards.length,90);assert.equal(new Set(cards.map(c=>c.id)).size,90);assert.ok(cards.every(c=>allIds.has(c.id)));
   const nobles=[...s.guardians,...s.players.flatMap(p=>p.guardians)];assert.equal(nobles.length,5);assert.equal(new Set(nobles.map(g=>g.id)).size,5);
   for(let i=0;i<4;i++){const p=s.players[i];assert.ok(p.sealed.length<=3);assert.ok(total(p.tokens)<=(s.phase==='return'&&s.turn===i?LIMIT+3:LIMIT),'hand limit');}
   checks++;
  }
  const rankings=results(s);let reason=s.phase==='finished'?s.endReason:'timeout';
  const winners=rankings.filter(p=>p.rank===1);
  if(reason==='target')assert.ok(winners.every(w=>w.score>=TARGET));
  if(reason==='target')assert.equal(turns%4,0,'unequal completed turns');
  games.push({seed,seats,actions,turns,round:s.round,reason,winners:winners.map(w=>w.playerId),maxHand,overflowPhases,players:s.players.map(p=>({level:p.id,score:score(p),rank:rankings.find(r=>r.playerId===p.id)?.rank,purchased:p.built.length,nobles:p.guardians.length,reserved:p.sealed.length})),actionsByLevel});
  for(let i=0;i<4;i++){const p=s.players[i],st=stat[p.id],r=rankings.find(x=>x.playerId===p.id);st.seats[i]++;st.points+=score(p);st.purchased+=p.built.length;st.nobles+=p.guardians.length;st.reserved+=p.sealed.length;
   if(r){st.ranks+=r.rank;st.rankCounts[r.rank-1]++;if(r.rank===1){st.first++;st.winCredit+=1/winners.length;st.winsBySeat[i]++;if(winners.length===1)st.sole++;else st.tiedFirst++;}}
   for(const [a,n] of Object.entries(actionsByLevel[p.id]))st.actions[a]=(st.actions[a]??0)+n;
  }
 }catch(e){errors.push({seed,seats,actions,error:String(e)});}
 if((index+1)%20===0)console.log('Progress',index+1,'finished',games.filter(g=>g.reason==='target'||g.reason==='stalemate').length,'errors',errors.length);
}
const summarize=arr=>({min:Math.min(...arr),max:Math.max(...arr),mean:arr.reduce((n,x)=>n+x,0)/arr.length,median:[...arr].sort((a,b)=>a-b).slice(Math.floor((arr.length-1)/2),Math.floor(arr.length/2)+1).reduce((n,x)=>n+x,0)/(arr.length%2===0?2:1)});
const outcome={games:games.length,errors,checks,reasons:Object.fromEntries(['target','stalemate','timeout'].map(r=>[r,games.filter(g=>g.reason===r).length])),sharedWins:games.filter(g=>g.winners.length>1).length,rounds:summarize(games.map(g=>g.round)),turns:summarize(games.map(g=>g.turns)),actions:summarize(games.map(g=>g.actions)),winnerVP:summarize(games.flatMap(g=>g.players.filter(p=>g.winners.includes(p.level)).map(p=>p.score))),totalOverflowPhases:games.reduce((n,g)=>n+g.overflowPhases,0),maxHand:Math.max(...games.map(g=>g.maxHand)),elapsedSeconds:(performance.now()-start)/1000,stat,roundHistogram:Object.fromEntries([...new Set(games.map(g=>g.round))].sort((a,b)=>a-b).map(r=>[r,games.filter(g=>g.round===r).length])),timeoutSeeds:games.filter(g=>g.reason==='timeout').map(g=>g.seed)};
console.log(JSON.stringify(outcome,null,2));if(errors.length||outcome.reasons.timeout)process.exitCode=1;
