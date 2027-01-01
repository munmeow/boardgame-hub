import {botAction,resolveVotes} from '../../../../packages/the-last-moon/dist/index.js';
import {reviewClaims,evidenceWeight} from './claims.mjs';
import {publicContradictions} from './dialogue.mjs';
import {seerPlayerProbability} from './night.mjs';
import {createSocialAccumulator,capKnownFalseClaims,factionOf} from './social-reasoning.mjs';
export const rand=seed=>{let x=seed>>>0;return()=>((x=Math.imul(x,1664525)+1013904223|0)>>>0)/4294967296;};
const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
const shuffle=(arr,rng)=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
const index=(v,id)=>v.players.findIndex(p=>p.id===id);
const eqObs=(a,b)=>a.length===b.length&&a.every(x=>b.some(y=>x.position===y.position&&x.role===y.role));
export const team=factionOf;
export function reasoning(view,memory,rng,{samples=96,claims=[],beliefOnly=false,planningOnly=false,voteModel=null,advanced=false}={}){
 if((view.phase!=='vote'&&!((beliefOnly||planningOnly)&&view.phase==='discussion'))||!view.canAct)return {action:null,fallback:true};
 const fallback=()=>{
  if(beliefOnly)return {action:null,fallback:true};
  const a=botAction({...view,phase:'vote'},rng);
  return {action:planningOnly?null:a,plannedTarget:a?.target??null,fallback:true};
 };
 samples=Math.min(512,Math.max(16,Math.floor(samples)||96));
 const evidence=reviewClaims(view,claims);
 if(advanced){
  const conflicts=publicContradictions(view,evidence.claims);
  const disputed=new Set(conflicts.flatMap(c=>[c.target,c.source]).filter(Boolean));
  evidence.claims=evidence.claims.map(c=>disputed.has(c.speaker)?{...c,reliability:Math.min(c.reliability,0.65)}:c);
  evidence.conflicts=[...evidence.conflicts,...conflicts];
  evidence.claims=capKnownFalseClaims(view,evidence.claims);
 }
 const n=view.players.length,self=index(view,view.viewer),own=view.originalRole,obs=view.observations;
 const pinned=new Map([[self,own]]);
 if(['werewolf','minion','mason','seer'].includes(own))for(const o of obs)pinned.set(o.position,o.role);
 if(own==='robber'&&memory?.type==='robberSwap'&&obs.length)pinned.set(index(view,memory.target),obs[0].role);
 const available=[...view.deck];
 for(const role of pinned.values()){const k=available.indexOf(role);if(k<0)return fallback();available.splice(k,1)}
 const blank=Array.from({length:n+3},(_,i)=>i).filter(i=>!pinned.has(i));
 const seatIds=view.players.map(p=>p.id),positions=seatIds.map((_,i)=>i);
 const otherSeats=positions.map(i=>positions.filter(p=>p!==i)),others=i=>otherSeats[i];
 // Per-call scratch only; no mutable state is shared by different seats or matches.
 const pool=[...available],cards=Array(n+3),finalRoles=Array(n),voteScratch=Array(n);
 const finalCounts=Object.create(null),initialWolf=Array(n).fill(0),finalWolf=Array(n).fill(0),utility=Array(n).fill(0),selfOut=Array(n).fill(0),wolfOut=Array(n).fill(0);
 const social=advanced?createSocialAccumulator(view,evidence.claims):null;
 let accepted=0,attempts=0,totalWeight=0,weightSquares=0; const choices=others(self);
 const maxSamples=advanced?Math.min(512,samples*2):samples;
 const needsMore=()=>accepted<samples||(advanced&&accepted<maxSamples&&totalWeight*totalWeight/Math.max(Number.EPSILON,weightSquares)<samples*0.55);
 while(needsMore()&&attempts++<maxSamples*24){
  const original=Array(n+3);
  for(const [i,r] of pinned)original[i]=r;
  for(let i=0;i<available.length;i++)pool[i]=available[i];
  shuffle(pool,rng);blank.forEach((p,i)=>original[p]=pool[i]);
  for(let i=0;i<cards.length;i++)cards[i]=original[i];
  const knowledge=positions.map(()=>[]),actions=positions.map(()=>null);
  const see=(actor,p)=>knowledge[actor].push({position:p,role:cards[p]});
  const swap=(a,b)=>{[cards[a],cards[b]]=[cards[b],cards[a]]};
  for(const i of positions){
   const r=original[i];if(!['werewolf','minion','mason'].includes(r))continue;
   const target=r==='mason'?'mason':'werewolf';
   const peers=others(i).filter(j=>original[j]===target);
   peers.forEach(j=>see(i,j));
   if(r==='werewolf'&&!peers.length){
    if(i===self){if(memory?.type==='wolfPeek'){see(i,n+memory.center);actions[i]=memory}}
    else {const center=Math.floor(rng()*3);see(i,n+center);actions[i]={type:'wolfPeek',center}}
   }
  }
  for(const i of positions.filter(i=>original[i]==='seer')){
   if(i===self){
    actions[i]=memory;
    if(memory?.type==='seerPlayer')see(i,index(view,memory.target));
    if(memory?.type==='seerCenter')memory.centers.forEach(c=>see(i,n+c));
   }else if(advanced&&rng()<seerPlayerProbability(view)){const target=pick(others(i),rng);see(i,target);actions[i]={type:'seerPlayer',target:seatIds[target]}}else{const centers=shuffle([0,1,2],rng).slice(0,2);centers.forEach(c=>see(i,n+c));actions[i]={type:'seerCenter',centers}}
  }
  for(const i of positions.filter(i=>original[i]==='robber')){
   if(i===self&&memory?.type!=='robberSwap')continue;
   const target=i===self?index(view,memory.target):pick(others(i),rng);
   swap(i,target);see(i,i);actions[i]={type:'robberSwap',target:seatIds[target]};
  }
  for(const i of positions.filter(i=>original[i]==='troublemaker')){
   if(i===self&&memory?.type!=='troublemakerSwap')continue;
   const [a,b]=i===self?memory.targets.map(id=>index(view,id)):shuffle([...others(i)],rng).slice(0,2);
   swap(a,b);actions[i]={type:'troublemakerSwap',targets:[seatIds[a],seatIds[b]]};
  }
  for(const i of positions.filter(i=>original[i]==='drunk')){
   const center=i===self&&memory?.type==='drunkSwap'?memory.center:Math.floor(rng()*3);
   swap(i,n+center);actions[i]={type:'drunkSwap',center};
  }
  for(const i of positions.filter(i=>original[i]==='insomniac'))see(i,i);
  if(!eqObs(obs,knowledge[self]))continue;
  const weight=evidenceWeight(evidence,original,knowledge,actions);
  social?.add({original,cards,knowledge,actions,weight});
  accepted++;totalWeight+=weight;weightSquares+=weight*weight;finalCounts[cards[self]]=(finalCounts[cards[self]]??0)+weight;
  for(const i of positions){initialWolf[i]+=weight*+(original[i]==='werewolf');finalWolf[i]+=weight*+(cards[i]==='werewolf')}
  if(!beliefOnly){
   // Opponent policy sees only hypothetical original roles, their observations/actions,
   // and public evidence. The imagined true final cards stay with the outcome scorer.
   const basic=()=>positions.map(i=>i===self?-1:index(view,botAction({viewer:seatIds[i],players:view.players,phase:'vote',canAct:true,originalRole:original[i],observations:knowledge[i]},rng).target));
   const proposed=typeof voteModel==='function'?voteModel({view,self,original,knowledge,actions,evidence,rng,basic}):null;
   const models=Array.isArray(proposed)?proposed.filter(m=>Number.isFinite(m?.weight)&&m.weight>0&&Array.isArray(m.votes)&&m.votes.length===n&&m.votes.every((x,i)=>i===self?x===-1:Number.isInteger(x)&&x>=0&&x<n&&x!==i)):[];
   const ballots=models.length?models:[{votes:basic(),weight:1}];
   const modelWeight=ballots.reduce((sum,m)=>sum+m.weight,0);
   for(let i=0;i<n;i++)finalRoles[i]=cards[i];
   for(const target of choices)for(const model of ballots){
    for(let i=0;i<n;i++)voteScratch[i]=model.votes[i];voteScratch[self]=target;
    const result=resolveVotes(finalRoles,voteScratch),w=weight*model.weight/modelWeight;
    utility[target]+=w*+result.winners.includes(self);
    selfOut[target]+=w*+result.eliminated.includes(self);
    wolfOut[target]+=w*+result.eliminated.some(i=>cards[i]==='werewolf');
   }
  }
 }
 if(!accepted)return fallback();
 const rank=choices.sort((a,b)=>utility[b]-utility[a]||finalWolf[b]-finalWolf[a]||a-b);
 const best=rank.filter(i=>utility[i]===utility[rank[0]]);
 const target=beliefOnly?null:pick(best,rng);
 return {action:beliefOnly||planningOnly?null:{type:'vote',target:seatIds[target]},plannedTarget:beliefOnly?null:seatIds[target],fallback:false,accepted,conflicts:evidence.conflicts,effectiveSamples:totalWeight*totalWeight/weightSquares,
  ownPrediction:Object.entries(finalCounts).sort((a,b)=>b[1]-a[1])[0][0],
  ownDistribution:Object.fromEntries(Object.entries(finalCounts).map(([r,c])=>[r,c/totalWeight])),
  beforeWolf:initialWolf.map(x=>x/totalWeight),afterWolf:finalWolf.map(x=>x/totalWeight),
  ...(social?{social:social.finish(totalWeight)}:{}),
  utilities:beliefOnly?null:utility.map((x,i)=>i===self?null:x/totalWeight),
  selfElimination:beliefOnly?null:selfOut.map((x,i)=>i===self?null:x/totalWeight),
  wolfElimination:beliefOnly?null:wolfOut.map((x,i)=>i===self?null:x/totalWeight)};
}

/** Beliefs for discussion without selecting any action. */
export function estimateBeliefs(view,memory,rng,options={}){
 return reasoning(view,memory,rng,{...options,beliefOnly:true});
}

