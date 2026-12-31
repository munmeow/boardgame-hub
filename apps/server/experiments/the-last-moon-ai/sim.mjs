import assert from 'node:assert/strict';
import {createEngine,botAction,closeNightSlot,validateOnlineDeck,defaultOnlineDeck} from '../../../../packages/the-last-moon/dist/index.js';
import {reasoning,rand,team} from './reasoning.mjs';
const core=['werewolf','werewolf','seer','robber','troublemaker'];
const decks=[
 ['3 Classic',defaultOnlineDeck(3)],
 ['4 Classic',defaultOnlineDeck(4)],
 ['4 More Bluffing',[...core,'tanner','drunk']],
 ['4 Solo-Wolf',['werewolf','minion','seer','robber','troublemaker','insomniac','tanner']],
 ['5 Balanced',[...core,'minion','tanner','villager']],
 ['6 Balanced',[...core,'minion','tanner','villager','villager']]
];
const fakeRates=[0,0.3,0.65],variants=['basic','ai11','truthful','mixed','deceptive'];
const fresh=()=>({deals:0,claimsSent:0,claimsFalse:0,variants:Object.fromEntries(variants.map(v=>[v,{wins:0,role:0,team:0,brier:0,targets:0,accepted:0,effective:0,fallback:0,conflicts:0,gained:0,lost:0}]))});
const total=fresh(),repeats=Number(process.argv[2]??300);
assert.ok(Number.isInteger(repeats)&&repeats>0&&repeats<=10000);
function publicClaim(view,memory,rng,lie){
 // Simulated public communication only, constructed by the claiming seat from its projection.
 if(rng()<lie){const alternatives=[...new Set(view.deck)].filter(r=>r!==view.originalRole);return {speaker:view.viewer,role:alternatives[Math.floor(rng()*alternatives.length)]}}
 return {speaker:view.viewer,role:view.originalRole,action:memory,observations:view.observations};
}
function collect(r,name,q,win,baseWin,actual,view,seat){
 const z=r.variants[name];z.wins+=+win;z.gained+=+(!baseWin&&win);z.lost+=+(baseWin&&!win);
 if(name==='basic'){z.role+=+(actual[seat]===view.originalRole);z.team+=+(team(actual[seat])===team(view.originalRole));return}
 if(q.fallback){z.fallback++;return}
 z.role+=+(actual[seat]===q.ownPrediction);z.team+=+(team(actual[seat])===team(q.ownPrediction));
 z.accepted+=q.accepted;z.effective+=q.effectiveSamples;z.conflicts+=q.conflicts.length;
 for(let k=0;k<actual.length;k++)if(k!==seat){z.brier+=(q.afterWolf[k]-+(actual[k]==='werewolf'))**2;z.targets++}
}
for(let di=0;di<decks.length;di++){
 const [name,deck]=decks[di],n=deck.length-3,e=createEngine(deck),row=fresh();
 assert.ok(validateOnlineDeck(n,deck));
 for(let j=0;j<repeats;j++){
  const seed=718239+19897*(di+1)+137*j,players=Array.from({length:n},(_,i)=>({id:String(i),name:'Bot '+(i+1)}));
  let state=e.setup(players,rand(seed));const memory=Array(n).fill(null),nightRng=players.map((_,i)=>rand(seed+100003*(i+1)));
  for(const p of players)state=e.applyAction(state,p.id,{type:'confirmRole'},nightRng[+p.id]);
  while(state.phase==='night'){
   for(const p of players){const v=e.viewFor(state,p.id);if(!v.canAct)continue;const a=botAction(v,nightRng[+p.id]);assert.ok(e.isLegalAction(state,p.id,a));memory[+p.id]=a;state=e.applyAction(state,p.id,a,nightRng[+p.id])}
   state=closeNightSlot(state,rand(seed+555));
  }
  for(const p of players)state=e.applyAction(state,p.id,{type:'readyDiscussion'},rand(seed));
  const views=players.map(p=>e.viewFor(state,p.id)),seat=j%n,view=views[seat],actual=state.positions.slice(0,n).map(i=>state.cards[i].role);
  for(const v of views)for(const key of ['positions','finalRoles','originalRoles','votes','swaps'])assert.ok(!Object.hasOwn(v,key));
  const basic=views.map((v,i)=>botAction(v,rand(seed+210011*(i+1))));
  const claims=fakeRates.map((rate,k)=>views.filter((_,i)=>i!==seat).map(v=>publicClaim(v,memory[+v.viewer],rand(seed+357119*(+v.viewer+1)),rate)));
  const qs=[reasoning(view,memory[seat],rand(seed+450011*(seat+1)),{samples:128}),...claims.map(c=>reasoning(view,memory[seat],rand(seed+450011*(seat+1)),{samples:128,claims:c}))];
  function finish(actions){let s=state;for(let i=0;i<n;i++){assert.ok(e.isLegalAction(s,String(i),actions[i]));s=e.applyAction(s,String(i),actions[i],rand(seed))}s=e.advance(s,rand(seed));assert.equal(s.phase,'finished');return s.winners.includes(seat)}
  const base=finish(basic);
  const wins=[base,...qs.map(q=>finish(basic.map((a,i)=>i===seat?q.action:a)))];
  for(const r of [row,total]){
   r.deals++;r.claimsSent+=claims.flat().length;r.claimsFalse+=claims.flat().filter(c=>c.role!==views[+c.speaker].originalRole).length;
   for(let k=0;k<variants.length;k++)collect(r,variants[k],qs[k-1],wins[k],base,actual,view,seat);
  }
 }
 console.log(name,JSON.stringify(row));
}
console.log('TOTAL',JSON.stringify(total));
