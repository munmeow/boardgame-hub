// Context is a short-lived dialogue slot, not a role inference model.
// Never interpret a bare answer without a preceding public, targeted prompt.
import {fold,roleOf,resolveName} from './human-language.mjs';
import {uncertainty,negation,questionEnding} from '../../src/language/vietnamese.mjs';

export function missingActionContext(claim){
 if(!claim||claim.action||claim.observations?.length)return null;
 switch(claim.role){
  case 'seer':return {kind:'seer-observation'};
  case 'robber':return {kind:'robber-target'};
  case 'troublemaker':return {kind:'troublemaker-targets'};
  case 'drunk':return {kind:'drunk-center'};
  case 'insomniac':return {kind:'insomniac-final-role'};
  case 'werewolf':return {kind:'wolf-recognition'};
  case 'minion':return {kind:'minion-peers'};
  case 'mason':return {kind:'mason-peer'};
  default:return null;
 }
}
export function contextPrompt(context,players){
 const name=id=>players.find(p=>p.id===id)?.name??'';
 switch(context?.kind){
  case 'starting-role':return {vi:'Vai trò ban đầu của bạn là gì?',en:'What was your starting role?'};
  case 'seer-player-role':return {vi:'Bạn xem bài '+name(context.target)+' ra vai trò gì?',en:'Which role did you see on '+name(context.target)+"'s card?"};
  case 'seer-observation':return {vi:'Bạn xem bài của ai và thấy vai trò gì? Nếu xem hai lá giữa, hãy ghi số và vai trò của cả hai.',en:'Whose card and which role did you see? If you examined center cards, give both numbers and roles.'};
  case 'seer-second-center':{
   const number=context.first.position-players.length+1;
   return {vi:'Bạn còn xem lá giữa số mấy và thấy vai trò gì (ngoài lá '+number+')?',en:'Which other center card and role did you see (besides card '+number+')?'};
  }
  case 'drunk-center':return {vi:'Bạn đã đổi với lá giữa số mấy (1, 2 hay 3)?',en:'Which center card did you swap with (1, 2 or 3)?'};
  case 'wolf-center-role':return {vi:'Bạn đã xem lá giữa '+(context.center+1)+' ra vai trò gì?',en:'Which role did you see on center card '+(context.center+1)+'?'};
  case 'insomniac-final-role':return {vi:'Bạn xem lá của mình cuối đêm ra vai trò gì?',en:'What role did you see on your own card at the end of night?'};
  case 'wolf-recognition':return {vi:'Bạn nhận ra Sói nào, hay xem lá giữa số mấy và ra vai trò gì?',en:'Which wolf did you recognize, or which center card and role did you see?'};
  case 'minion-peers':return {vi:'Bạn nhận ra những Ma Sói nào?',en:'Which werewolves did you recognize?'};
  case 'mason-peer':return {vi:'Bạn nhận ra ai trong Hội kín?',en:'Which Mason did you recognize?'};
  case 'robber-target':return {vi:'Bạn đã đổi bài của mình với ai?',en:'Whose card did you swap with your own?'};
  case 'troublemaker-targets':return {vi:'Bạn đã đổi bài của hai người nào?',en:'Which two players did you swap?'};
  case 'troublemaker-other':return {vi:'Ngoài '+name(context.target)+', bạn đổi bài với người nào nữa?',en:'Besides '+name(context.target)+', which other player was part of the swap?'};
  default:return null;
 }
}
export function parseContextReply({text,context,sender,players,deck}){
 if(!context||typeof text!=='string'||!text.trim()||text.length>500||!players.some(p=>p.id===sender))return null;
 const t=fold(text).replace(/[.!]+$/,'').trim();
 if(/["`“”;?]/.test(t)||uncertainty.test(t)||negation.test(t)||questionEnding.test(t))return null;
 const role=raw=>{const r=roleOf(raw);return r&&deck.includes(r)?r:null};
 const player=raw=>resolveName(raw,players,sender);
 const claim=(r,action,observations)=>deck.includes(r)?{speaker:sender,role:r,...(action?{action}:{}),...(observations?{observations}:{})}:null;
 const center=raw=>{
  const m=raw.match(/^(?:(?:la (?:bai )?giua|center(?: card)?|bai giua|giua) (?:so )?)?([1-3])\s+(?:(?:la|is|was|ra|as) )?(.+)$/);
  const r=m&&role(m[2]);return r?{position:players.length+Number(m[1])-1,role:r}:null;
 };
 const seerCenter=os=>os.length===2&&os[0].position!==os[1].position?claim('seer',{type:'seerCenter',centers:os.map(o=>o.position-players.length)},os):null;
 const peers=(r,expected,max)=>{
  const names=t.split(/,\s*|\s+(?:va|and)\s+/),ps=names.map(player);
  if(!ps.length||ps.length>max||!ps.every(Boolean)||new Set(ps.map(p=>p.id)).size!==ps.length||!deck.includes(expected))return null;
  return claim(r,null,ps.map(p=>({position:players.indexOf(p),role:expected})));
 };
 switch(context.kind){
  case 'drunk-center':{
   const m=t.match(/^(?:(?:la (?:bai )?giua|center(?: card)?|bai giua|giua) (?:so )?)?([1-3])$/);
   return m?claim('drunk',{type:'drunkSwap',center:Number(m[1])-1}):null;
  }
  case 'wolf-center-role':{
   const r=role(t),at=context.center;
   return r&&Number.isInteger(at)&&at>=0&&at<=2?claim('werewolf',{type:'wolfPeek',center:at},[{position:players.length+at,role:r}]):null;
  }
  case 'wolf-recognition':{
   const o=center(t);
   if(o)return claim('werewolf',{type:'wolfPeek',center:o.position-players.length},[o]);
   return peers('werewolf','werewolf',1);
  }
  case 'minion-peers':return peers('minion','werewolf',2);
  case 'mason-peer':return peers('mason','mason',1);
  case 'insomniac-final-role':{
   const r=role(t);
   return r?claim('insomniac',null,[{position:players.findIndex(p=>p.id===sender),role:r}]):null;
  }
  case 'starting-role':{
   const r=role(t);return r?claim(r):null;
  }
  case 'seer-player-role':{
   const p=players.find(x=>x.id===context.target&&x.id!==sender),r=role(t);
   return p&&r?claim('seer',{type:'seerPlayer',target:p.id},[{position:players.indexOf(p),role:r}]):null;
  }
  case 'seer-observation':{
   const centers=t.split(/,\s*|\s+(?:va|and)\s+/).map(center);
   if(centers.length===2&&centers.every(Boolean))return seerCenter(centers);
   const m=t.match(/^(.+?) (?:la|is|was|ra|as) (.+)$/);
   const p=m&&player(m[1]),r=m&&role(m[2]);
   return p&&r?claim('seer',{type:'seerPlayer',target:p.id},[{position:players.indexOf(p),role:r}]):null;
  }
  case 'seer-second-center':{
   const first=context.first,second=center(t);
   if(!first||!Number.isInteger(first.position)||first.position<players.length||first.position>=players.length+3||!deck.includes(first.role)||!second)return null;
   return seerCenter([first,second]);
  }
  case 'robber-target':{
   const p=player(t);return p?claim('robber',{type:'robberSwap',target:p.id}):null;
  }
  case 'troublemaker-targets':{
   const m=t.match(/^(.+?) (?:va|voi|and) (.+)$/);
   const a=m&&player(m[1]),b=m&&player(m[2]);
   return a&&b&&a.id!==b.id?claim('troublemaker',{type:'troublemakerSwap',targets:[a.id,b.id]}):null;
  }
  case 'troublemaker-other':{
   const a=players.find(x=>x.id===context.target&&x.id!==sender),b=player(t);
   return a&&b&&a.id!==b.id?claim('troublemaker',{type:'troublemakerSwap',targets:[a.id,b.id]}):null;
  }
  default:return null;
 }
}
