import {estimateBeliefs,team} from './reasoning.mjs';
import {reviewClaims} from './claims.mjs';

const label={
 werewolf:['Ma sói','Werewolf'],minion:['Kẻ phản bội','Minion'],mason:['Hội kín','Mason'],
 seer:['Tiên tri','Seer'],robber:['Kẻ trộm','Robber'],troublemaker:['Kẻ gây rối','Troublemaker'],
 drunk:['Kẻ say rượu','Drunk'],insomniac:['Kẻ mất ngủ','Insomniac'],hunter:['Thợ săn','Hunter'],
 tanner:['Thợ thuộc da','Tanner'],villager:['Dân làng','Villager']
};
const covers=['villager','hunter','drunk','insomniac','mason','seer','robber','troublemaker'];
const count=(xs,x)=>xs.filter(y=>y===x).length;
const pick=(xs,rng)=>xs[Math.min(xs.length-1,Math.floor(rng()*xs.length))];
const name=(view,id)=>view.players.find(p=>p.id===id)?.name??id;
const position=(view,i,lang)=>i<view.players.length?view.players[i]?.name??String(i):(lang===0?'lá giữa ':'center card ')+(i-view.players.length+1);

export function teamBeliefs(view,beliefs){
 const p={village:0,wolf:0,tanner:0};
 if(!beliefs?.fallback&&beliefs?.ownDistribution){
  for(const [role,prob] of Object.entries(beliefs.ownDistribution))p[team(role)]+=prob;
 }else p[team(view.originalRole)]=1;
 return p;
}
export function discussionIntent(view,beliefs){
 const p=teamBeliefs(view,beliefs),self=view.players.findIndex(x=>x.id===view.viewer);
 if(p.tanner>=0.55&&p.tanner>=p.wolf&&p.tanner>=p.village)return 'draw-suspicion';
 if(p.wolf>=0.60&&p.wolf>=p.village){
  const minion=beliefs?.ownDistribution?.minion??+(view.originalRole==='minion');
  const otherWolf=(beliefs?.afterWolf??[]).reduce((sum,q,i)=>sum+(i===self?0:q),0);
  return minion>=0.55&&otherWolf>=0.6?'shield-wolves':'wolf-cover';
 }
 return p.village>=0.65?'share-evidence':'cautious';
}
function chooseCover(view,review,intent,rng){
 const candidate=covers.filter(role=>view.deck.includes(role)&&role!==view.originalRole);
 if(!candidate.length)return view.originalRole;
 const claimed=review.claims.map(c=>c.role);
 const centerKnown=view.observations.filter(o=>o.position>=view.players.length).map(o=>o.role);
 const scored=candidate.map(role=>{
  const pressure=count(claimed,role)/Math.max(1,count(view.deck,role));
  const easy=role==='villager'?1.5:role==='hunter'?0.9:0;
  const seen=centerKnown.includes(role)?1.4:0;
  return {role,score:intent==='draw-suspicion'||intent==='shield-wolves'?3*pressure-0.2*easy:easy+seen-2.5*pressure};
 }).sort((a,b)=>b.score-a.score);
 return pick(scored.filter(x=>Math.abs(x.score-scored[0].score)<1e-9),rng).role;
}
function ownAction(view,memory){
 if(!memory)return undefined;
 const other=id=>view.players.some(p=>p.id===id&&id!==view.viewer);
 const center=i=>Number.isInteger(i)&&i>=0&&i<3;
 switch(view.originalRole){
  case 'werewolf':if(memory.type==='wolfPeek'&&center(memory.center))return {type:'wolfPeek',center:memory.center};break;
  case 'seer':
   if(memory.type==='seerPlayer'&&other(memory.target))return {type:memory.type,target:memory.target};
   if(memory.type==='seerCenter'&&Array.isArray(memory.centers)&&memory.centers.length===2&&memory.centers.every(center)&&memory.centers[0]!==memory.centers[1])return {type:memory.type,centers:[...memory.centers]};
   break;
  case 'robber':if(memory.type==='robberSwap'&&other(memory.target))return {type:memory.type,target:memory.target};break;
  case 'troublemaker':if(memory.type==='troublemakerSwap'&&Array.isArray(memory.targets)&&memory.targets.length===2&&memory.targets.every(other)&&memory.targets[0]!==memory.targets[1])return {type:memory.type,targets:[...memory.targets]};break;
  case 'drunk':if(memory.type==='drunkSwap'&&center(memory.center))return {type:memory.type,center:memory.center};break;
 }
}
function truth(view,memory,disclose){
 const claim={speaker:view.viewer,role:view.originalRole};
 if(disclose){
  const action=ownAction(view,memory);
  if(action)claim.action=action;
  if(view.observations.length)claim.observations=view.observations.map(o=>({position:o.position,role:o.role}));
 }
 return claim;
}
function suspectedWolves(view,beliefs){
 const set=new Set(view.observations.filter(o=>o.position<view.players.length&&o.role==='werewolf').map(o=>view.players[o.position].id));
 view.players.forEach((p,i)=>{if((beliefs?.afterWolf?.[i]??0)>=0.55)set.add(p.id)});
 return set;
}
function bluff(view,beliefs,review,intent,rng){
 const role=chooseCover(view,review,intent,rng);
 const claim={speaker:view.viewer,role};
 if(intent==='wolf-cover'&&role==='seer'&&role!==view.originalRole&&rng()<0.5){
  const allies=suspectedWolves(view,beliefs);
  const candidates=view.players.filter(p=>p.id!==view.viewer&&!allies.has(p.id));
  if(candidates.length&&view.deck.includes('werewolf')){
   const target=pick(candidates,rng);
   claim.action={type:'seerPlayer',target:target.id};
   claim.observations=[{position:view.players.findIndex(p=>p.id===target.id),role:'werewolf'}];
  }
 }
 return claim;
}
function targetFor(view,beliefs,review,intent,asked,rng){
 const allies=suspectedWolves(view,beliefs),wolfSide=intent==='wolf-cover'||intent==='shield-wolves';
 const contested=new Set(review.conflicts.flatMap(c=>c.speakers));
 const candidates=review.claims.filter(c=>!asked.has(c.speaker)&&(!wolfSide||!allies.has(c.speaker)));
 if(!candidates.length)return null;
 const scores=candidates.map(c=>{
  const p=beliefs?.afterWolf?.[c.seat]??0.2;
  const suspicion=contested.has(c.speaker)?0.45:0;
  return {...c,score:(wolfSide?-p:intent==='draw-suspicion'?0:p)+suspicion};
 }).sort((a,b)=>b.score-a.score);
 return pick(scores.filter(c=>Math.abs(c.score-scores[0].score)<1e-9),rng);
}
export function renderClaim(view,claim){
 const out=[['Vai trò ban đầu của tôi là '+label[claim.role][0]+'.'],['My starting role was '+label[claim.role][1]+'.']];
 const a=claim.action;
 if(a?.type==='troublemakerSwap'){out[0].push('Tôi đã đổi bài của '+a.targets.map(id=>name(view,id)).join(' và ')+'.');out[1].push('I swapped '+a.targets.map(id=>name(view,id)).join(' and ')+'.')}
 if(a?.type==='robberSwap'){out[0].push('Tôi đã đổi bài với '+name(view,a.target)+'.');out[1].push('I swapped my card with '+name(view,a.target)+'.')}
 if(a?.type==='drunkSwap'){out[0].push('Tôi đã đổi với lá giữa '+(a.center+1)+'.');out[1].push('I swapped with center card '+(a.center+1)+'.')}
 for(const o of claim.observations??[]){
  const when=claim.role==='insomniac'?['Cuối đêm','At the end of night']:['Lúc đến lượt của tôi','During my night action'];
  out[0].push(when[0]+', tôi thấy '+position(view,o.position,0)+' là '+label[o.role][0]+'.');
  out[1].push(when[1]+', I saw '+position(view,o.position,1)+' as '+label[o.role][1]+'.');
 }
 return {vi:out[0].join(' '),en:out[1].join(' ')};
}
/** One instance per authenticated seat and match; no access to actual hidden board. */
export function createDiscussionAgent({viewer,matchId,rng,samples=96,maxQuestions=2}){
 if(typeof rng!=='function'||typeof viewer!=='string'||matchId==null)throw new Error('Invalid agent identity');
 const asked=new Set();let lastRound=-1,claimSent=false;
 const questions=Math.min(2,Math.max(0,Math.trunc(maxQuestions)||0));
 return Object.freeze({
  speak({view,memory=null,claims=[],round,matchId:currentMatch}){
   if(currentMatch!==matchId||view?.viewer!==viewer||view.phase!=='discussion'||!view.canAct)return null;
   if(!Number.isSafeInteger(round)||round<0||round<=lastRound)return null;
   lastRound=round;
   // Caller must supply only authenticated voluntary public claims scoped to this match.
   if(!claimSent&&Array.isArray(claims)&&claims.some(c=>c?.speaker===viewer))claimSent=true;
   if(claimSent&&asked.size>=questions)return null;
   const review=reviewClaims(view,claims),beliefs=estimateBeliefs(view,memory,rng,{samples,claims});
   const intent=discussionIntent(view,beliefs);
   if(!claimSent){
    const claim=intent==='share-evidence'?truth(view,memory,true):intent==='cautious'?truth(view,memory,false):bluff(view,beliefs,review,intent,rng);
    claimSent=true;
    return {type:'claim',claim,text:renderClaim(view,claim)};
   }
   const target=targetFor(view,beliefs,review,intent,asked,rng);
   if(!target)return null;
   asked.add(target.speaker);
   const who=name(view,target.speaker),conflict=review.conflicts.some(c=>c.speakers.includes(target.speaker));
   return {type:'question',speaker:viewer,target:target.speaker,text:conflict
    ?{vi:who+', lời khai của bạn có điểm mâu thuẫn. Bạn giải thích rõ hơn được không?',en:who+', there is a conflict involving your claim. Can you clarify?'}
    :{vi:who+', bạn có thể giải thích căn cứ cho lời khai không?',en:who+', could you explain the evidence behind your claim?'}};
  }
 });
}
