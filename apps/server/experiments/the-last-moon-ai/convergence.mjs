// Semantic keys use structured assertions and actions, not wording or translations.
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const key=v=>JSON.stringify(canonical(v));
const actionKey=a=>a?key({...a,...(a.centers?{centers:[...a.centers].sort()}:{}),...(a.targets?{targets:[...a.targets].sort()}: {})}):'';
const obsKeys=claim=>[...new Set((claim?.observations??[]).map(o=>key([o.position,o.role])))].sort();
export function claimSignature(claim){
 return claim?key([claim.role,actionKey(claim.action),obsKeys(claim)]):'no-claim';
}
export function questionSignature(target,topic,claim){
 // Same issue and same evidence should not be raised by a second speaker.
 // A genuinely new observation or an expanded claim may reopen it.
 return key([target,topic.type,topic.role??null,topic.observed??null,topic.position??null,
  [...(topic.positions??[])].sort((a,b)=>a-b),claimSignature(claim)]);
}
export function compatibleSupplement(previous,next){
 if(!previous||!next||previous.speaker!==next.speaker||previous.role!==next.role)return false;
 if(previous.action&&actionKey(previous.action)!==actionKey(next.action))return false;
 const nextObs=obsKeys(next),prevObs=obsKeys(previous);
 if(!prevObs.every(o=>nextObs.includes(o)))return false;
 const positions=new Map();
 for(const o of next.observations??[]){
  if(positions.has(o.position)&&positions.get(o.position)!==o.role)return false;
  positions.set(o.position,o.role);
 }
 return claimSignature(previous)!==claimSignature(next);
}
export function eventSignature(event){
 switch(event.type){
  case 'claim':return key(['claim',event.claim?.speaker,claimSignature(event.claim)]);
  case 'question':return key(['question',event.topicKey??[event.target,event.topic]]);
  case 'answer':return key(['answer',event.speaker,event.answerKey??event.replyTo]);
  case 'support':return key(['support',event.speaker,event.target]);
  case 'hold':return key(['hold',event.speaker]);
  case 'vote-suggestion':return key(['vote-suggestion',event.speaker]);
  default:return null;
 }
}
export function createDebateLedger(){
 const seen=new Set();
 return Object.freeze({
  accept(event){
   const signature=eventSignature(event);
   if(!signature||seen.has(signature))return false;
   seen.add(signature);return true;
  },
  // Holds express hesitation but provide no new content.
  isProgress(event){return event.type!=='hold'&&event.type!=='vote-suggestion'}
 });
}
