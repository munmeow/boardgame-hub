import {estimateBeliefs,team} from './reasoning.mjs';
import {reviewClaims} from './claims.mjs';
import {choosePlausibleCover,publiclyCompatibleClaim} from './cover.mjs';
import {personality} from './personalities.mjs';
import {challengeTopic,renderQuestion,unansweredQuestion,answerQuestion,publicContradictions} from './dialogue.mjs';
import {questionSignature,compatibleSupplement} from './convergence.mjs';
import {socialProfiles,protectWolfPartner} from './social-reasoning.mjs';

const label={
 werewolf:['Ma sói','Werewolf'],minion:['Kẻ phản bội','Minion'],mason:['Hội kín','Mason'],
 seer:['Tiên tri','Seer'],robber:['Kẻ trộm','Robber'],troublemaker:['Kẻ gây rối','Troublemaker'],
 drunk:['Kẻ say rượu','Drunk'],insomniac:['Kẻ mất ngủ','Insomniac'],hunter:['Thợ săn','Hunter'],
 tanner:['Thợ thuộc da','Tanner'],villager:['Dân làng','Villager']
};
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
export function discussionIntent(view,beliefs,profile=personality()){
 const p=teamBeliefs(view,beliefs),self=view.players.findIndex(x=>x.id===view.viewer);
 if(p.tanner>=0.55&&p.tanner>=p.wolf&&p.tanner>=p.village)return 'draw-suspicion';
 if(p.wolf>=profile.wolf&&p.wolf>=p.village){
  const minion=beliefs?.ownDistribution?.minion??+(view.originalRole==='minion');
  const otherWolf=(beliefs?.afterWolf??[]).reduce((sum,q,i)=>sum+(i===self?0:q),0);
  return minion>=0.55&&otherWolf>=0.6?'shield-wolves':'wolf-cover';
 }
 return p.village>=profile.disclose?'share-evidence':'cautious';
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
function bluff(view,review,intent,rng,memory,profile){
 const role=choosePlausibleCover(view,review,{intent,memory,margin:profile.coverRisk},rng);
 // No fabricated action or observation is better than a claim we cannot support.
 // Preserve a consistent story after it is made; if no cover fits, defer.
 return role?{speaker:view.viewer,role}:null;
}
function targetFor(view,beliefs,review,intent,asked,rng,profile,ownClaim,history,social){
 const allies=new Set(social.filter(protectWolfPartner).map(p=>p.id)),wolfSide=intent==='wolf-cover'||intent==='shield-wolves';
 const contested=new Set([...review.conflicts.flatMap(c=>c.speakers),...publicContradictions(view,[...review.claims,...(ownClaim?[ownClaim]:[])]).map(c=>c.target)]);
 const previous=new Set(history.filter(e=>e.type==='question').map(e=>e.topicKey));
 const candidates=review.claims.filter(c=>!wolfSide||!allies.has(c.speaker)).map(c=>{
  const topic=challengeTopic(view,review,c,ownClaim),topicKey=questionSignature(c.speaker,topic,c);
  return {...c,topic,topicKey};
 }).filter(c=>!asked.has(c.topicKey)&&!previous.has(c.topicKey));
 if(!candidates.length)return null;
 const scores=candidates.map(c=>{
  const p=beliefs?.afterWolf?.[c.seat]??0.2;
  const suspicion=contested.has(c.speaker)?0.40*profile.evidence:0; // clarification priority, not faction probability
  return {...c,score:profile.aggression*(wolfSide?-p:intent==='draw-suspicion'?0:p)+suspicion};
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
export function createDiscussionAgent({viewer,matchId,rng,samples=96,maxQuestions,profile=personality(),adaptive=false}){
 if(typeof rng!=='function'||typeof viewer!=='string'||matchId==null)throw new Error('Invalid agent identity');
 const asked=new Set(),answered=new Set();let lastRound=-1,claimSent=false,publishedClaim=null,supported=false;
 const questions=Math.min(adaptive?16:3,Math.max(0,Math.trunc(maxQuestions??(adaptive?profile.questions*3:profile.questions))||0));
 return Object.freeze({
  speak({view,memory=null,claims=[],history=[],round,matchId:currentMatch}){
   if(currentMatch!==matchId||view?.viewer!==viewer||view.phase!=='discussion'||!view.canAct)return null;
   if(!Number.isSafeInteger(round)||round<0||round<=lastRound)return null;
   lastRound=round;
   // Caller must supply only authenticated voluntary public claims scoped to this match.
   if(!claimSent&&Array.isArray(claims)&&claims.some(c=>c?.speaker===viewer))claimSent=true;
   const review=reviewClaims(view,claims),beliefs=estimateBeliefs(view,memory,rng,{samples,claims,advanced:true});
   const intent=discussionIntent(view,beliefs,profile);
   const social=socialProfiles(view,beliefs,review,history,matchId,publishedClaim);
   if(claimSent&&answered.size<(adaptive?16:2)){
    const q=unansweredQuestion(view,Array.isArray(history)?history:[],answered,matchId,round);
    if(q){
     answered.add(q.id);
     let supplement=null;
     // Only reveal genuinely remembered night evidence, never fabricate new details
     // for an existing cover. Starting-role commitment stays unchanged.
     if(adaptive&&!social.find(p=>p.id===q.speaker)?.possibleProbe&&publishedClaim?.role===view.originalRole&&
        (intent==='share-evidence'||intent==='cautious'&&teamBeliefs(view,beliefs).village>=0.5)){
      const expanded=truth(view,memory,true);
      if(compatibleSupplement(publishedClaim,expanded)){publishedClaim=structuredClone(expanded);supplement=expanded;}
     }
     const reply=answerQuestion(view,q,publishedClaim,renderClaim);
     if(supplement)reply.supplement=supplement;
     // If this exact reply was already made, consider the issue addressed;
     // continue looking for a different useful contribution this turn.
     if(supplement||!adaptive||!history.some(e=>e.type==='answer'&&e.speaker===viewer&&e.answerKey===reply.answerKey))return reply;
    }
   }
   if(!claimSent){
    const claim=intent==='share-evidence'?truth(view,memory,true):intent==='cautious'?truth(view,memory,false):bluff(view,review,intent,rng,memory,profile);
    if(!claim)return {type:'hold',speaker:viewer,text:{vi:'Tôi muốn nghe thêm thông tin trước khi đưa ra lời khai.',en:'I would like to hear more information before making a claim.'}};
    claimSent=true;publishedClaim=structuredClone(claim);
    return {type:'claim',claim,text:renderClaim(view,claim)};
   }
   // Respond to a public accusation with a neutral timing question. This
   // works identically for an ally or opponent; no private clue enters the text.
   // Motive remains unknown, even if a known initial ally is probing our cover.
   if(adaptive&&asked.size<questions){
    const prior=new Set(history.map(e=>e.topicKey).filter(Boolean));
    const pressure=social.find(p=>{
     if(!p.directObservation)return false;
     const c=review.claims.find(c=>c.speaker===p.id);
     const key=questionSignature(p.id,{type:'timing-check'},c);
     return !asked.has(key)&&!prior.has(key);
    });
    if(pressure){
     const c=review.claims.find(x=>x.speaker===pressure.id),topic={type:'timing-check'};
     asked.add(questionSignature(pressure.id,topic,c));
     return renderQuestion(view,viewer,pressure.id,topic,matchId,round,c);
    }
   }
   // A wolf may defend a known teammate's coherent public cover, but never
   // claim private confirmation or endorse a contradiction. No private coordination channel.
   if(!supported&&['wolf-cover','shield-wolves'].includes(intent)&&['werewolf','minion'].includes(view.originalRole)){
    const known=new Set(view.observations.filter(o=>o.position<view.players.length&&o.role==='werewolf').map(o=>o.position));
    const ally=review.claims.find(c=>{
     const p=social[c.seat];
     return known.has(c.seat)&&(p?.wolfPartnerGivenOwnWolf??0)>=0.65&&!p.possibleProbe&&publiclyCompatibleClaim(view,review,c,publishedClaim);
    });
    if(ally){
     supported=true;const who=name(view,ally.speaker);
     return {type:'support',speaker:viewer,target:ally.speaker,text:{
      vi:'Lời khai của '+who+' hiện vẫn phù hợp với những thông tin công khai. Tôi muốn nghe thêm bằng chứng từ những người còn lại.',
      en:who+"'s claim is still compatible with the public information. I would like to hear more evidence from the others."}};
    }
   }
   if(asked.size>=questions)return null;
   const previous=new Set(history.filter(e=>e.type==='question').map(e=>e.topicKey));
   const changed=review.conflicts.filter(c=>c.type==='changed-claim').flatMap(c=>c.speakers).find(id=>{
    const qkey=questionSignature(id,{type:'changed-claim'},null);
    return !asked.has(qkey)&&!previous.has(qkey)&&!(['wolf-cover','shield-wolves'].includes(intent)&&protectWolfPartner(social.find(p=>p.id===id)));
   });
   if(changed){
    const topic={type:'changed-claim'},qkey=questionSignature(changed,topic,null);
    asked.add(qkey);return renderQuestion(view,viewer,changed,topic,matchId,round);
   }
   const target=targetFor(view,beliefs,review,intent,asked,rng,profile,publishedClaim,history,social);
   if(!target)return null;
   asked.add(target.topicKey);
   return renderQuestion(view,viewer,target.speaker,target.topic,matchId,round,target);
  }
 });
}

