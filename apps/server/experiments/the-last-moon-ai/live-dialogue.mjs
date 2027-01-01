import {parseHumanChat} from './human-language.mjs';
import {createDiscussionAgent} from './discussion.mjs';
import {assignPersonalities} from './personalities.mjs';
import {planPublicVote,strategicVote} from './voting.mjs';
import {strategicNightAction} from './night.mjs';
import {createDebateLedger,compatibleSupplement,claimSignature,questionSignature} from './convergence.mjs';

// AI must serve people and never act to harm a person outside the fictitious game.
// No tools, network, arbitrary code or actual-world actions are exposed. Chat is data.
// The only executable actions are engine-validated game intents, authorized by room host.
export const humanSafetyPrinciple='AI serves people; no real-world harm, no actions outside the authorized game.';
export function createLiveBotDialogue({matchId,seats,deck,rngFor,now=()=>Date.now(),paceMs=1000,quietMs=2500,samples=96,maxBotEvents=100}){
 const players=seats.map(({id,name})=>({id,name})),bots=seats.filter(s=>s.bot),humanIds=new Set(seats.filter(s=>!s.bot).map(s=>s.id));
 const profiles=assignPersonalities(matchId,bots.map(s=>({viewer:s.id,personality:s.personality})));
 const rngs=new Map(bots.map(s=>[s.id,rngFor(s.id)]));
 const agents=new Map(bots.map(s=>[s.id,createDiscussionAgent({viewer:s.id,matchId,rng:rngs.get(s.id),samples,profile:profiles.get(s.id),adaptive:true})]));
 const claims=[],history=[],suggestions=[],seenHuman=new Set(),ledger=createDebateLedger(),humanRevision=new Map();
 let serial=0,cursor=0,idle=0,nextAt=0,lastHuman=now(),events=0,planning=false,complete=false;
 const published=new Set();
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
  const previous=claims.filter(c=>c.speaker===sender);
  const parsed=parseHumanChat({text,sender,players,deck,previous:previous.length===1?previous[0]:null});
  let changed=false;
  if(parsed.claim&&updateClaim(parsed.claim)){
   const version=(humanRevision.get(sender)??0)+1;humanRevision.set(sender,version);
   remember({type:'claim',claim:parsed.claim,speaker:sender,matchId,round:serial++,revision:version});changed=true;
  }
  if(parsed.question){
   const {target,topic}=parsed.question,round=serial++;
   const q={type:'question',speaker:sender,target,matchId,round,id:'q:'+round+':'+sender,topic,topicKey:questionSignature(target,{type:topic},claims.find(c=>c.speaker===target))};
   if(ledger.accept(q)){remember(q);changed=true}
  }
  if(parsed.suggestion){
   const e={type:'vote-suggestion',speaker:sender,target:parsed.suggestion.target,matchId,round:serial++};
   const last=suggestions.findLast(x=>x.speaker===sender);
   if(last?.target!==e.target&&suggestions.length<200){suggestions.push(e);remember(e);changed=true}
  }
  return changed;
 }
 function tick({views,actions,humansReady=false}){
  if(complete||!bots.length||now()<nextAt)return null;
  if(!bots.every(b=>views.get(b.id)?.phase==='discussion'&&views.get(b.id)?.viewer===b.id))return null;
  const active=bots.filter(b=>views.get(b.id)?.canAct);
  if(!active.length)return null;
  if(idle>=active.length*2||events>=maxBotEvents){
   // Human readiness is required, so bots can never force an end to discussion.
   if(!humansReady||now()-lastHuman<quietMs)return null;
   planning=true;
  }
  const bot=planning?active.find(b=>!published.has(b.id)):active[cursor++%active.length];
  if(!bot){complete=true;return {ready:true}}
  const v=views.get(bot.id),memory=actions.get(bot.id),round=serial++;
  const opts={claims:structuredClone(claims),suggestions:structuredClone(suggestions),matchId,samples,profile:profiles.get(bot.id)};
  const e=planning?planPublicVote(v,memory,rngs.get(bot.id),opts):agents.get(bot.id).speak({view:v,memory,claims:opts.claims,history:structuredClone(history),round,matchId});
  nextAt=now()+paceMs;
  if(planning)published.add(bot.id);
  if(!e){idle++;return null}
  e.matchId=matchId;e.round=round;
  if((e.claim?.speaker??e.speaker)!==bot.id||!ledger.accept(e)){idle++;return null}
  if(e.type==='claim'&&!updateClaim(e.claim)){idle++;return null}
  if(e.supplement){const p=claims.find(c=>c.speaker===bot.id);if(!compatibleSupplement(p,e.supplement)){idle++;return null}claims[claims.indexOf(p)]=structuredClone(e.supplement)}
  if(e.type==='vote-suggestion')suggestions.push(structuredClone(e));
  remember(e);events++;idle=ledger.isProgress(e)?0:idle+1;
  return {event:structuredClone(e)};
 }
 return Object.freeze({
  ingestHuman,tick,
  get complete(){return complete},
  get publicClaims(){return structuredClone(claims)},
  get publicSuggestions(){return structuredClone(suggestions)},
  nightAction(view){return agents.has(view?.viewer)?strategicNightAction(view,rngs.get(view.viewer),profiles.get(view.viewer)):null},
  vote(view,memory){return agents.has(view?.viewer)?strategicVote(view,memory,rngs.get(view.viewer),{claims,suggestions,matchId,samples,profile:profiles.get(view.viewer)}).action:null}
 });
}
