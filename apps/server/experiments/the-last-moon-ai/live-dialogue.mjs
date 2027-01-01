import {analyzeHumanChat,fold} from './human-language.mjs';
import {clarifyMessages} from './language-dictionary.mjs';
import {contextPrompt,missingActionContext,parseContextReply} from './conversation-context.mjs';
import {createDiscussionAgent} from './discussion.mjs';
import {assignPersonalities} from './personalities.mjs';
import {planPublicVote,strategicVote} from './voting.mjs';
import {strategicNightAction} from './night.mjs';
import {createDebateLedger,compatibleSupplement,claimSignature,questionSignature} from './convergence.mjs';

// AI must serve people and never act to harm a person outside the fictitious game.
// No tools, network, arbitrary code or actual-world actions are exposed. Chat is data.
// The only executable actions are engine-validated game intents, authorized by room host.
export const humanSafetyPrinciple='AI serves people; no real-world harm, no actions outside the authorized game.';
export function createLiveBotDialogue({matchId,seats,deck,rngFor,now=()=>Date.now(),paceMs=1000,quietMs=2500,samples=96,maxBotEvents=100,contextWaitMs=12000}){
 const players=seats.map(({id,name})=>({id,name})),bots=seats.filter(s=>s.bot),humanIds=new Set(seats.filter(s=>!s.bot).map(s=>s.id));
 const profiles=assignPersonalities(matchId,bots.map(s=>({viewer:s.id,personality:s.personality})));
 const rngs=new Map(bots.map(s=>[s.id,rngFor(s.id)]));
 const agents=new Map(bots.map(s=>[s.id,createDiscussionAgent({viewer:s.id,matchId,rng:rngs.get(s.id),samples,profile:profiles.get(s.id),adaptive:true})]));
 const claims=[],history=[],suggestions=[],seenHuman=new Set(),humanRevision=new Map();
 let ledger=createDebateLedger();
 let serial=0,cursor=0,idle=0,nextAt=0,lastHuman=now(),events=0,planning=false,complete=false;
 const published=new Set();
 // Small FIFO for accepted human questions. Two opportunities per question,
 // alternating with normal discussion so one human cannot monopolize the room.
 const directQuestions=new Map();let lastPriority=false;
 function enqueueDirect(q){
  if(!bots.some(b=>b.id===q.target))return;
  if(directQuestions.size>=16)directQuestions.delete(directQuestions.keys().next().value);
  directQuestions.set(q.id,{target:q.target,attempts:0});
 }
 function nextDirect(active){
  for(const [id,q] of directQuestions){
   const bot=active.find(b=>b.id===q.target);
   if(!bot||q.attempts>=2){directQuestions.delete(id);continue}
   q.attempts++;if(q.attempts>=2)directQuestions.delete(id);
   return bot;
  }
  return null;
 }
 // One pending clarification per human; no bot chorus or open-ended conversation loop.
 const pendingClarifications=new Map(),clarified=new Map(),clarifyCount=new Map();
 // Only the latest emitted, targeted prompt can license a short answer.
 // No reference is carried across human messages, rooms, rematches or expiry.
 let responseWindow=null;
 const waitMs=Number.isFinite(contextWaitMs)?Math.max(0,Math.min(20000,contextWaitMs)):12000;
 function openResponseWindow(sender,context){
  if(context&&waitMs&&humanIds.has(sender))responseWindow={sender,context:structuredClone(context),expires:now()+waitMs};
 }
 function consumeResponseWindow(sender){
  const w=responseWindow;responseWindow=null;
  return w?.sender===sender&&now()<w.expires?w.context:null;
 }
 function queueClarification(sender,text,{reason,target,context=null}){
  if(!bots.length||target&&!bots.some(b=>b.id===target))return false;
  const key=fold(text).replace(/[.!?]+$/,'');
  if(clarified.get(sender)?.has(key)||(clarifyCount.get(sender)??0)>=3)return false;
  pendingClarifications.set(sender,{reason,target,key,context});
  return true;
 }
 function clarificationEvent(active){
  for(const [sender,request] of pendingClarifications){
   const bot=request.target?active.find(b=>b.id===request.target):active[cursor++%active.length];
   pendingClarifications.delete(sender);
   if(!bot)continue;
   const count=clarifyCount.get(sender)??0;
   if(count>=3)continue;
   const seen=clarified.get(sender)??new Set();if(seen.has(request.key))continue;
   seen.add(request.key);clarified.set(sender,seen);clarifyCount.set(sender,count+1);
   const m=clarifyMessages[request.reason]??clarifyMessages.unknown;
   const prompt=contextPrompt(request.context,players);
   const who=players.find(p=>p.id===sender)?.name??'';
   const round=serial++;
   if(prompt)openResponseWindow(sender,request.context);
   return {type:'clarification',speaker:bot.id,target:sender,matchId,round,
    text:{vi:who+', '+(prompt?.vi??m.vi[count%m.vi.length]),en:who+', '+(prompt?.en??m.en[count%m.en.length])}};
  }
  return null;
 }
 function remember(e){
  history.push(structuredClone(e));if(history.length>200)history.shift();
 }
 function updateClaim(c){
  const prior=claims.filter(x=>x.speaker===c.speaker);
  if(prior.some(x=>claimSignature(x)===claimSignature(c)))return false;
  if(prior.length===1&&compatibleSupplement(prior[0],c)){claims[claims.indexOf(prior[0])]=structuredClone(c);return true}
  // A plain repeat of existing role must not erase earlier evidence.
  if(prior.length===1&&prior[0].role===c.role&&!c.action&&!c.observations?.length)return false;
  // At most 3 contradictory versions; reviewClaims drops inconsistent statements.
  if(prior.length>=3)return false;
  claims.push(structuredClone(c));return true;
 }
 function ingestHuman({sender,text,id,matchId:incoming}){
  if(incoming!==matchId||!humanIds.has(sender)||typeof id!=='string'||!id||seenHuman.has(id)||complete)return false;
  // Bounded dedup memory; room transport already rate limits chat.
  if(seenHuman.size>=1000)return false;seenHuman.add(id);
  lastHuman=now();idle=0;planning=false;published.clear();
  const context=consumeResponseWindow(sender);
  pendingClarifications.delete(sender); // never emit a prompt superseded by a newer message
  const previous=claims.filter(c=>c.speaker===sender);
  let {parsed,clarification}=analyzeHumanChat({text,sender,players,deck,previous:previous.length===1?previous[0]:null});
  // An explicit complete message wins; only an otherwise unparsed reply fills the slot.
  if(context&&clarification&&!clarification.target){
   const claim=parseContextReply({text,context,sender,players,deck});
   if(claim){parsed={claim};clarification=null}
  }
  let changed=clarification?queueClarification(sender,text,clarification):false;
  if(parsed.claim&&updateClaim(parsed.claim)){
   const version=(humanRevision.get(sender)??0)+1;humanRevision.set(sender,version);
   remember({type:'claim',claim:parsed.claim,speaker:sender,matchId,round:serial++,revision:version});changed=true;
  }
  if(parsed.question){
   const {target,topic}=parsed.question,round=serial++;
   const q={type:'question',speaker:sender,target,matchId,round,id:'q:'+round+':'+sender,topic,topicKey:questionSignature(target,{type:topic},claims.find(c=>c.speaker===target))};
   if(ledger.accept(q)){remember(q);enqueueDirect(q);changed=true}
  }
  if(parsed.suggestion){
   const e={type:'vote-suggestion',speaker:sender,target:parsed.suggestion.target,matchId,round:serial++};
   const last=suggestions.findLast(x=>x.speaker===sender);
   if(last?.target!==e.target&&suggestions.length<200){suggestions.push(e);remember(e);changed=true}
  }
  return changed;
 }
 function wantsTick(humansReady=false){
  if(complete||!bots.length||now()<nextAt)return false;
  if(responseWindow&&!humansReady&&now()<responseWindow.expires)return false;
  // An idle room needs no seat projections until a new human message or readiness.
  if((idle>=bots.length*2||events>=maxBotEvents)&&(!humansReady||now()-lastHuman<quietMs)){
   return !humansReady&&events<maxBotEvents&&pendingClarifications.size>0;
  }
  return true;
 }
 function releaseDiscussion(){
  // Voting still needs public claims, suggestions and seat RNG/profile; discard
  // cached posteriors, conversation histories and question dedup after discussion.
  agents.clear();history.length=0;seenHuman.clear();humanRevision.clear();
  directQuestions.clear();pendingClarifications.clear();clarified.clear();clarifyCount.clear();
  published.clear();responseWindow=null;ledger=null;
 }
 function tick({views,actions,humansReady=false}){
  if(!wantsTick(humansReady))return null;
  if(!bots.every(b=>views.get(b.id)?.phase==='discussion'&&views.get(b.id)?.viewer===b.id))return null;
  const active=bots.filter(b=>views.get(b.id)?.canAct);
  if(!active.length)return null;
  // Give the addressed human a brief opportunity to respond, but never delay
  // readiness or create an unbounded thinking loop.
  if(responseWindow){
   if(!humansReady&&now()<responseWindow.expires)return null;
   responseWindow=null;
  }
  // Clarify before the convergence idle gate, even after agents have gone quiet.
  // Readiness is a human decision; no prompt may delay a ready room indefinitely.
  if(!humansReady&&events<maxBotEvents){
   const clarification=clarificationEvent(active);
   if(clarification){nextAt=now()+paceMs;events++;remember(clarification);return {event:structuredClone(clarification)}}
  }
  if(idle>=active.length*2||events>=maxBotEvents){
   // Human readiness is required, so bots can never force an end to discussion.
   if(!humansReady||now()-lastHuman<quietMs)return null;
   planning=true;
  }
  const priority=!planning&&!humansReady&&!lastPriority&&events<maxBotEvents?nextDirect(active):null;
  lastPriority=!!priority;
  const bot=planning?active.find(b=>!published.has(b.id)):priority??active[cursor++%active.length];
  if(!bot){complete=true;releaseDiscussion();return {ready:true}}
  const v=views.get(bot.id),memory=actions.get(bot.id),round=serial++;
  // Trusted synchronous internal readers never mutate these collections.
  // Clones remain at public getters and emitted event boundaries.
  const opts={claims,suggestions,matchId,samples,profile:profiles.get(bot.id)};
  const e=planning?planPublicVote(v,memory,rngs.get(bot.id),opts):agents.get(bot.id).speak({view:v,memory,claims:opts.claims,history,round,matchId});
  nextAt=now()+paceMs;
  if(planning)published.add(bot.id);
  if(!e){idle++;return null}
  e.matchId=matchId;e.round=round;
  if((e.claim?.speaker??e.speaker)!==bot.id||!ledger.accept(e)){idle++;return null}
  if(e.type==='claim'&&!updateClaim(e.claim)){idle++;return null}
  if(e.supplement){const p=claims.find(c=>c.speaker===bot.id);if(!compatibleSupplement(p,e.supplement)){idle++;return null}claims[claims.indexOf(p)]=structuredClone(e.supplement)}
  if(e.type==='vote-suggestion')suggestions.push(structuredClone(e));
  if(e.type==='answer'&&e.replyTo)directQuestions.delete(e.replyTo);
  remember(e);events++;idle=ledger.isProgress(e)?0:idle+1;
  if(!humansReady&&e.type==='question'&&e.topic==='missing-action'&&humanIds.has(e.target)){
   const own=claims.filter(c=>c.speaker===e.target);
   if(own.length===1)openResponseWindow(e.target,missingActionContext(own[0]));
  }
  return {event:structuredClone(e)};
 }
 return Object.freeze({
  ingestHuman,tick,wantsTick,
  get complete(){return complete},
  get publicClaims(){return structuredClone(claims)},
  get publicSuggestions(){return structuredClone(suggestions)},
  nightAction(view){return agents.has(view?.viewer)?strategicNightAction(view,rngs.get(view.viewer),profiles.get(view.viewer)):null},
  vote(view,memory){return rngs.has(view?.viewer)?strategicVote(view,memory,rngs.get(view.viewer),{claims,suggestions,matchId,samples,profile:profiles.get(view.viewer)}).action:null}
 });
}
