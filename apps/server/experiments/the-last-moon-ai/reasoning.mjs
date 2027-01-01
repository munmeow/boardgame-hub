import {botAction,resolveVotes} from '../../../../packages/the-last-moon/dist/index.js';
import {reviewClaims,evidenceWeight} from './claims.mjs';
export const rand=seed=>{let x=seed>>>0;return()=>((x=Math.imul(x,1664525)+1013904223|0)>>>0)/4294967296;};
const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
const shuffle=(arr,rng)=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
const index=(v,id)=>v.players.findIndex(p=>p.id===id);
const eqObs=(a,b)=>a.length===b.length&&a.every(x=>b.some(y=>x.position===y.position&&x.role===y.role));
export const team=r=>r==='werewolf'||r==='minion'?'wolf':r==='tanner'?'tanner':'village';
export function reasoning(view,memory,rng,{samples=96,claims=[],beliefOnly=false}={}){
 if((view.phase!=='vote'&&!(beliefOnly&&view.phase==='discussion'))||!view.canAct)return {action:null,fallback:true};
 samples=Math.min(512,Math.max(16,Math.floor(samples)||96));
 const evidence=reviewClaims(view,claims);
 const n=view.players.length,self=index(view,view.viewer),own=view.originalRole,obs=view.observations;
 const pinned=new Map([[self,own]]);
 if(['werewolf','minion','mason','seer'].includes(own))for(const o of obs)pinned.set(o.position,o.role);
 if(own==='robber'&&memory?.type==='robberSwap'&&obs.length)pinned.set(index(view,memory.target),obs[0].role);
 const available=[...view.deck];
 for(const role of pinned.values()){const k=available.indexOf(role);if(k<0)return {action:beliefOnly?null:botAction(view,rng),fallback:true};available.splice(k,1)}
 const blank=Array.from({length:n+3},(_,i)=>i).filter(i=>!pinned.has(i));
 const seatIds=view.players.map(p=>p.id),positions=seatIds.map((_,i)=>i),others=i=>positions.filter(p=>p!==i);
 const finalCounts=Object.create(null),initialWolf=Array(n).fill(0),finalWolf=Array(n).fill(0),utility=Array(n).fill(0);
 let accepted=0,attempts=0,totalWeight=0,weightSquares=0; const choices=others(self);
 while(accepted<samples&&attempts++<samples*24){
  const original=Array(n+3);
  for(const [i,r] of pinned)original[i]=r;
  const pool=shuffle([...available],rng);blank.forEach((p,i)=>original[p]=pool[i]);
  const cards=[...original],knowledge=positions.map(()=>[]),actions=positions.map(()=>null);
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
   }else{const centers=shuffle([0,1,2],rng).slice(0,2);centers.forEach(c=>see(i,n+c));actions[i]={type:'seerCenter',centers}}
  }
  for(const i of positions.filter(i=>original[i]==='robber')){
   if(i===self&&memory?.type!=='robberSwap')continue;
   const target=i===self?index(view,memory.target):pick(others(i),rng);
   swap(i,target);see(i,i);actions[i]={type:'robberSwap',target:seatIds[target]};
  }
  for(const i of positions.filter(i=>original[i]==='troublemaker')){
   if(i===self&&memory?.type!=='troublemakerSwap')continue;
   const [a,b]=i===self?memory.targets.map(id=>index(view,id)):shuffle(others(i),rng).slice(0,2);
   swap(a,b);actions[i]={type:'troublemakerSwap',targets:[seatIds[a],seatIds[b]]};
  }
  for(const i of positions.filter(i=>original[i]==='drunk')){
   const center=i===self&&memory?.type==='drunkSwap'?memory.center:Math.floor(rng()*3);
   swap(i,n+center);actions[i]={type:'drunkSwap',center};
  }
  for(const i of positions.filter(i=>original[i]==='insomniac'))see(i,i);
  if(!eqObs(obs,knowledge[self]))continue;
  const weight=evidenceWeight(evidence,original,knowledge,actions);
  accepted++;totalWeight+=weight;weightSquares+=weight*weight;finalCounts[cards[self]]=(finalCounts[cards[self]]??0)+weight;
  for(const i of positions){initialWolf[i]+=weight*+(original[i]==='werewolf');finalWolf[i]+=weight*+(cards[i]==='werewolf')}
  if(!beliefOnly){
   const votes=positions.map(i=>i===self?-1:index(view,botAction({viewer:seatIds[i],players:view.players,phase:'vote',canAct:true,originalRole:original[i],observations:knowledge[i]},rng).target));
   for(const target of choices){votes[self]=target;utility[target]+=weight*+resolveVotes(cards.slice(0,n),votes).winners.includes(self)}
  }
 }
 if(!accepted)return {action:beliefOnly?null:botAction(view,rng),fallback:true};
 const rank=choices.sort((a,b)=>utility[b]-utility[a]||finalWolf[b]-finalWolf[a]||a-b);
 const best=rank.filter(i=>utility[i]===utility[rank[0]]);
 const target=beliefOnly?null:pick(best,rng);
 return {action:beliefOnly?null:{type:'vote',target:seatIds[target]},fallback:false,accepted,conflicts:evidence.conflicts,effectiveSamples:totalWeight*totalWeight/weightSquares,
  ownPrediction:Object.entries(finalCounts).sort((a,b)=>b[1]-a[1])[0][0],
  ownDistribution:Object.fromEntries(Object.entries(finalCounts).map(([r,c])=>[r,c/totalWeight])),
  beforeWolf:initialWolf.map(x=>x/totalWeight),afterWolf:finalWolf.map(x=>x/totalWeight),
  utilities:beliefOnly?null:utility.map((x,i)=>i===self?null:x/totalWeight)};
}

/** Beliefs for discussion without selecting any action. */
export function estimateBeliefs(view,memory,rng,options={}){
 return reasoning(view,memory,rng,{...options,beliefOnly:true});
}
