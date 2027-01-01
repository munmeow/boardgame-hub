import {claimSignature,questionSignature} from './convergence.mjs';
// Structured public debate: questions are not evidence, repeated answers do not increase
// claim confidence. No free-text parser and no fabricated night-action confirmations.
const roles={werewolf:['Ma sói','Werewolf'],minion:['Kẻ phản bội','Minion'],mason:['Hội kín','Mason'],seer:['Tiên tri','Seer'],robber:['Kẻ trộm','Robber'],troublemaker:['Kẻ gây rối','Troublemaker'],drunk:['Kẻ say rượu','Drunk'],insomniac:['Kẻ mất ngủ','Insomniac'],hunter:['Thợ săn','Hunter'],tanner:['Thợ thuộc da','Tanner'],villager:['Dân làng','Villager']};
const active=new Set(['seer','robber','troublemaker','drunk','insomniac','mason','minion','werewolf']);
const name=(v,id)=>v.players.find(p=>p.id===id)?.name??id;
const count=(a,r)=>a.filter(x=>x===r).length;
const label=(r,l)=>roles[r]?.[l]??r;
const seatOf=(v,id)=>v.players.findIndex(p=>p.id===id);
export function initialFacts(view,claim){
 const n=view.players.length,a=claim.action;
 return (claim.observations??[]).filter(o=>{
  if(!Number.isInteger(o.position)||o.position<0||o.position>=n+3||!view.deck.includes(o.role))return false;
  if(claim.role==='seer')return a?.type==='seerCenter'&&o.position>=n&&a.centers?.includes(o.position-n)||a?.type==='seerPlayer'&&o.position===seatOf(view,a.target);
  if(claim.role==='werewolf')return o.position<n&&o.role==='werewolf'||a?.type==='wolfPeek'&&o.position===n+a.center;
  if(claim.role==='minion')return o.position<n&&o.role==='werewolf';
  if(claim.role==='mason')return o.position<n&&o.role==='mason';
  return false;
 });
}
// Additional *soft* conflicts beyond claims.reviewClaims; stage-aware initial evidence only.
export function publicContradictions(view,claims){
 const n=view.players.length,out=[];
 for(const target of claims){
  const seat=seatOf(view,target.speaker),role=target.role;
  if(seat<0||!view.deck.includes(role))continue;
  const declared=claims.filter(c=>c.role===role).map(c=>seatOf(view,c.speaker)).filter(i=>i>=0);
  const center=new Set(),sources=new Set();
  for(const source of claims){
   if(source.speaker===target.speaker)continue;
   for(const o of initialFacts(view,source)){
    if(o.position===seat&&o.role!==role)out.push({type:'initial-role',target:target.speaker,source:source.speaker,role,observed:o.role,position:seat});
    if(o.position>=n&&o.role===role){center.add(o.position);sources.add(source.speaker)}
   }
  }
  if(center.size&&new Set([...declared,...center]).size>count(view.deck,role))
   out.push({type:'center-capacity',target:target.speaker,source:[...sources][0],role,positions:[...center]});
 }
 return out;
}
export function challengeTopic(view,review,target,ownClaim){
 const all=[...review.claims,...(ownClaim?[ownClaim]:[])];
 const conflict=publicContradictions(view,all).find(c=>c.target===target.speaker);
 if(conflict)return conflict;
 if(review.conflicts.some(c=>c.type==='changed-claim'&&c.speakers.includes(target.speaker)))return {type:'changed-claim'};
 if(review.conflicts.some(c=>c.speakers.includes(target.speaker)))return {type:'conflict'};
 if(active.has(target.role)&&!target.action&&!target.observations?.length)return {type:'missing-action',role:target.role};
 return {type:'evidence'};
}
export function renderQuestion(view,speaker,target,topic,matchId,round,claim=null){
 const who=name(view,target), source=name(view,topic.source);
 let vi,en;
 if(topic.type==='center-capacity'){
  vi=who+', '+source+' đã khai thấy '+label(topic.role,0)+' ở trung tâm. Lời khai của bạn khiến số lá vai trò này vượt bộ bài. Bạn giải thích thế nào?';
  en=who+', '+source+' reported '+label(topic.role,1)+' in the center. Your claim exceeds the card count. Can you explain?';
 }else if(topic.type==='initial-role'){
  vi=who+', '+source+' khai thấy bạn là '+label(topic.observed,0)+' trước khi đổi bài, khác vai trò bạn đã khai. Bạn giải thích thế nào?';
  en=who+', '+source+' reported you as '+label(topic.observed,1)+' before swaps, different from your claim. Can you explain?';
 }else if(topic.type==='swap-check'){
  vi=who+', bạn xác nhận lại những người đã đổi bài và thứ tự hành động được không? Vai trò ban đầu có thể khác vai trò cuối đêm.';
  en=who+', could you confirm the players involved in your reported swap and its place in the night order? Starting roles may differ from final roles.';
 }else if(topic.type==='timing-check'){
  vi=who+', bạn có thể xác nhận đó là lá bạn thấy vào lúc sử dụng kỹ năng hay suy đoán về vai trò cuối đêm? Mình chưa muốn kết luận khi chưa rõ thứ tự đổi bài.';
  en=who+', can you confirm whether that was the card you saw during your night action or an inference about the final role? I would rather not conclude before the swap order is clear.';
 }else if(topic.type==='missing-action'){
  const prompts={
   seer:['Bạn xem bài ai và thấy vai trò gì, hoặc hai lá giữa nào?','Whose card and role did you see, or which two center cards?'],
   robber:['Bạn đã đổi bài của mình với ai?','Whose card did you swap with your own?'],
   troublemaker:['Bạn đã đổi bài của hai người nào?','Which two players did you swap?'],
   drunk:['Bạn đổi với lá giữa số mấy?','Which center card did you swap with?'],
   insomniac:['Bạn xem lá của mình cuối đêm ra vai trò gì?','What role did you see on your own card at the end of night?'],
   mason:['Bạn nhận ra ai trong Hội kín?','Which Mason did you recognize?'],
   minion:['Bạn nhận ra những Ma Sói nào?','Which werewolves did you recognize?'],
   werewolf:['Bạn nhận ra Sói nào, hay xem lá giữa số mấy và ra vai trò gì?','Which wolf did you recognize, or which center card and role did you see?']
  };
  const prompt=prompts[topic.role]??['Bạn đã dùng kỹ năng đêm như thế nào?','How did you use your night ability?'];
  vi=who+', bạn khai là '+label(topic.role,0)+'. '+prompt[0];
  en=who+', you claimed '+label(topic.role,1)+'. '+prompt[1];
 }else if(topic.type==='changed-claim'||topic.type==='conflict'){
  vi=who+', lời khai của bạn có điểm mâu thuẫn. Bạn giải thích rõ hơn được không?';
  en=who+', your claim conflicts with another statement. Could you clarify?';
 }else{
  vi=who+', bạn có thể giải thích căn cứ cho lời khai không?';
  en=who+', could you explain the evidence behind your claim?';
 }
 return {type:'question',speaker,target,matchId,round,id:'q:'+round+':'+speaker,topic:topic.type,topicKey:questionSignature(target,topic,claim),text:{vi,en}};
}
export function unansweredQuestion(view,history,answered,matchId,round){
 const ids=new Set(view.players.map(p=>p.id));
 return history.slice(-100).find(q=>q?.type==='question'&&q.matchId===matchId&&q.target===view.viewer&&ids.has(q.speaker)&&q.speaker!==view.viewer&&Number.isSafeInteger(q.round)&&q.round>=0&&q.round<round&&q.id==='q:'+q.round+':'+q.speaker&&!answered.has(q.id));
}
export function answerQuestion(view,q,claim,renderClaim){
 const who=name(view,q.speaker);
 if(q.topic==='role'&&claim){
  // A role question may only restate the bot's already published role.
  return {type:'answer',speaker:view.viewer,target:q.speaker,matchId:q.matchId,replyTo:q.id,
   answerKey:'role:'+claimSignature(claim),text:{
    vi:who+', vai trò ban đầu tôi đã khai là '+label(claim.role,0)+'.',
    en:who+', my publicly claimed starting role is '+label(claim.role,1)+'.'}};
 }
 const evidence=claim&&(claim.action||claim.observations?.length);
 const response=evidence?renderClaim(view,claim):null;
 // A bluff without evidence stays a claim, never invents extra observations in a reply.
 const vi=response?who+', tôi nhắc lại: '+response.vi+' Đây là dữ kiện ở đúng thời điểm tôi quan sát, không nhất thiết là vai trò cuối đêm.'
  :who+', '+(claim?'tôi giữ nguyên lời khai ban đầu, nhưng chưa có thêm bằng chứng công khai để xác nhận.':'tôi muốn nghe thêm dữ kiện trước khi xác nhận vai trò.');
 const en=response?who+', to restate: '+response.en+' This was my observation at that time, not necessarily the final role.'
  :who+', '+(claim?'I stand by my original claim, but have no additional public evidence to confirm it.':'I want to hear more evidence before confirming a role.');
 return {type:'answer',speaker:view.viewer,target:q.speaker,matchId:q.matchId,replyTo:q.id,answerKey:claimSignature(claim),text:{vi,en}};
}
