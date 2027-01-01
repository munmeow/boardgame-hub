import {reasoning,team} from './reasoning.mjs';
import {reviewClaims} from './claims.mjs';
import {personality} from './personalities.mjs';

const clamp=(p,min=0,max=1)=>Math.max(min,Math.min(max,p));
const mix=(a,b,w)=>a*(1-w)+b*w;
const playerName=(view,id)=>view.players.find(p=>p.id===id)?.name??id;
const seatIndex=(view,id)=>view.players.findIndex(p=>p.id===id);

/** Public, non-binding suggestions only. Never accept locked ballots or private votes. */
export function reviewVoteIntents(view,raw,matchId){
 const ids=new Set(view.players.map(p=>p.id)),latest=new Map(),changed=new Set();
 if(matchId==null||!Array.isArray(raw))return [];
 for(const message of raw.slice(0,200)){
  if(message?.type!=='vote-suggestion'||message.matchId!==matchId||!ids.has(message.speaker)||!ids.has(message.target)||message.speaker===message.target)continue;
  const previous=latest.get(message.speaker);
  if(previous&&previous.target!==message.target)changed.add(message.speaker);
  latest.set(message.speaker,{speaker:message.speaker,target:message.target});
 }
 return [...latest.values()].map(m=>({...m,weight:changed.has(m.speaker)?0.35:0.8}));
}

function weightedChoice(items,score,rng,weights){
 let sum=0;
 for(let j=0;j<items.length;j++){weights[j]=Math.max(0.05,score(items[j]));sum+=weights[j]}
 let roll=rng()*sum;
 for(let j=0;j<items.length;j++){roll-=weights[j];if(roll<0)return items[j]}
 return items.at(-1);
}
function currentTeamGuess(original,observations,self){
 if(original==='robber'||original==='insomniac'){
  const seen=observations.find(o=>o.position===self);
  if(seen)return team(seen.role);
 }
 return team(original);
}
function observationRisk(view,i,role,stage,confidence,risk,tanner){
 if(i<0||i>=view.players.length)return;
 // Late-night card changes make observations less definitive, except Insomniac.
 const w=stage==='insomniac'?confidence:confidence*(view.deck.includes('troublemaker')?0.50:0.72);
 risk[i]=mix(risk[i],+(role==='werewolf'),w);
 tanner[i]=mix(tanner[i],+(role==='tanner'),w);
}
function shiftRisk(risk,tanner,a,b,confidence){
 if(a<0||b<0||a>=risk.length||b>=risk.length||a===b)return;
 const x=risk[a],y=risk[b],tx=tanner[a],ty=tanner[b];
 risk[a]=mix(x,y,confidence);risk[b]=mix(y,x,confidence);
 tanner[a]=mix(tx,ty,confidence);tanner[b]=mix(ty,tx,confidence);
}
function hypotheticalPreference({view,original,knowledge,actions,actor,reviewed,intents,social,rng,scratch}){
 // This is a synthetic seat view inside an imagined world, not access to a real opponent's data.
 const n=view.players.length,actorId=view.players[actor].id,role=original[actor],observations=knowledge[actor];
 const {risk,tanner,pressure,knownAllies,weights,choices,prior,tPrior}=scratch;
 risk.fill(prior);tanner.fill(tPrior);pressure.fill(0);knownAllies.fill(false);
 const side=currentTeamGuess(role,observations,actor);
 // Initial role claims weakly affect suspicion; specific observations have greater weight.
 for(const c of reviewed.claims){
  observationRisk(view,c.seat,c.role,c.role,0.22*c.reliability,risk,tanner);
  if(['seer','mason','minion','werewolf'].includes(c.role))for(const o of c.observations)observationRisk(view,o.position,o.role,c.role,0.55*c.reliability,risk,tanner);
 }
 for(const o of observations)if(['seer','mason','minion','werewolf'].includes(role))observationRisk(view,o.position,o.role,role,0.9,risk,tanner);
 // Respect night order: Robber precedes Troublemaker; public actions are uncertain.
 for(const c of reviewed.claims.filter(c=>c.role==='robber'&&c.action?.type==='robberSwap')){
  shiftRisk(risk,tanner,c.seat,seatIndex(view,c.action.target),0.5*c.reliability);
  for(const o of c.observations)observationRisk(view,o.position,o.role,'robber',0.65*c.reliability,risk,tanner);
 }
 if(role==='robber'&&actions[actor]?.type==='robberSwap'){
  shiftRisk(risk,tanner,actor,seatIndex(view,actions[actor].target),1);
  for(const o of observations)observationRisk(view,o.position,o.role,'robber',0.9,risk,tanner);
 }
 for(const c of reviewed.claims.filter(c=>c.role==='troublemaker'&&c.action?.type==='troublemakerSwap')){
  const [a,b]=c.action.targets.map(id=>seatIndex(view,id));shiftRisk(risk,tanner,a,b,0.55*c.reliability);
 }
 if(role==='troublemaker'&&actions[actor]?.type==='troublemakerSwap'){
  const [a,b]=actions[actor].targets.map(id=>seatIndex(view,id));shiftRisk(risk,tanner,a,b,1);
 }
 for(const c of reviewed.claims.filter(c=>c.role==='insomniac'))for(const o of c.observations)observationRisk(view,o.position,o.role,'insomniac',0.65*c.reliability,risk,tanner);
 for(const suggestion of intents){
  if(suggestion.speaker===actorId)continue;
  const p=seatIndex(view,suggestion.target);
  if(p>=0)pressure[p]+=suggestion.weight;
 }
 for(const o of observations)if(o.position<n&&o.role==='werewolf')knownAllies[o.position]=true;
 const score=i=>{
  const wolf=clamp(risk[i]),neutral=clamp(tanner[i]);
  let base;
  if(side==='tanner')base=0.65+1/(1+pressure[i]); // do not strengthen a rival target
  else if(side==='wolf')base=(1.1+2*(1-wolf))*(1-0.65*neutral)*(knownAllies[i]&&wolf>=0.45?0.35:1);
  else base=0.35+3.2*wolf-0.3*neutral;
  if(social&&side!=='tanner')base*=1+0.65*pressure[i];
  return base;
 };
 return weightedChoice(choices[actor],score,rng,weights);
}
/** Predict several plausible opponent policies per hypothesis; never read actual votes. */
export function makeVoteModel({claims=[],intents=[]}={}){
 // A review depends only on public claims, deck, seat and original role.
 // Reuse within this forecast, never across different belief calls or matches.
 const reviews=new WeakMap(),workspaces=new WeakMap();
 function workspace(view){
  let w=workspaces.get(view);
  if(!w){
   const n=view.players.length,positions=view.players.map((_,i)=>i);
   w={risk:Array(n),tanner:Array(n),pressure:Array(n),knownAllies:Array(n),weights:Array(n-1),
    choices:positions.map(i=>positions.filter(j=>i!==j)),prior:view.deck.filter(r=>r==='werewolf').length/view.deck.length,
    tPrior:view.deck.filter(r=>r==='tanner').length/view.deck.length};
   workspaces.set(view,w);
  }
  return w;
 }
 function reviewedFor(view,actor,role){
  let bySeat=reviews.get(view);if(!bySeat){bySeat=new Map();reviews.set(view,bySeat)}
  const key=actor+':'+role;
  if(!bySeat.has(key))bySeat.set(key,reviewClaims({...view,viewer:view.players[actor].id,originalRole:role},claims));
  return bySeat.get(key);
 }
 return ({view,self,original,knowledge,actions,rng,basic})=>{
  const n=view.players.length,scratch=workspace(view);
  const forecast=social=>Array.from({length:n},(_,actor)=>actor===self?-1:hypotheticalPreference({view,original,knowledge,actions,actor,reviewed:reviewedFor(view,actor,original[actor]),intents:social?intents:[],social,rng,scratch}));
  return intents.length
   ?[{votes:basic(),weight:0.25},{votes:forecast(false),weight:0.45},{votes:forecast(true),weight:0.30}]
   :[{votes:basic(),weight:0.40},{votes:forecast(false),weight:0.60}];
 };
}
/** Align within a bounded estimated win-rate cost; only public suggestions made by
 * wolves this seat legally recognized and still believes are wolves can trigger this.
 * No sealed votes, secret messages, or actual final roles are supplied. */
export function coordinateWolfVote(view,result,intents,profile=personality()){
 if(result.fallback||!result.plannedTarget||!['werewolf','minion'].includes(view.originalRole))return result;
 const side=Object.entries(result.ownDistribution??{}).reduce((p,[r,x])=>p+(team(r)==='wolf'?x:0),0);
 if(side<0.65)return result;
 const n=view.players.length,self=seatIndex(view,view.viewer);
 const known=new Set(view.observations.filter(o=>o.position<n&&o.position!==self&&o.role==='werewolf').map(o=>o.position));
 const votes=new Map();
 for(const i of intents){
  const ally=seatIndex(view,i.speaker),target=seatIndex(view,i.target);
  const partner=result.social?.[ally]?.wolfPartnerGivenOwnWolf;
  const targetPartner=result.social?.[target]?.wolfPartnerGivenOwnWolf;
  // Existing callers without joint estimates retain the legacy conservative guard.
  const allyStillLikely=partner!=null?partner>=0.65:(result.afterWolf?.[ally]??0)>=0.60;
  const protectedTarget=targetPartner!=null?targetPartner>=0.40:known.has(target)||(result.afterWolf?.[target]??1)>=0.60;
  if(!known.has(ally)||!allyStillLikely||target<0||target===self||protectedTarget)continue;
  votes.set(target,(votes.get(target)??0)+i.weight);
 }
 const best=seatIndex(view,result.plannedTarget),utility=result.utilities?.[best];
 if(!Number.isFinite(utility))return result;
 const choices=[...votes].filter(([target])=>Number.isFinite(result.utilities[target])&&utility-result.utilities[target]<=profile.coordination+1e-9)
  .sort((a,b)=>b[1]-a[1]||result.utilities[b[0]]-result.utilities[a[0]]||a[0]-b[0]);
 if(!choices.length)return result;
 const target=view.players[choices[0][0]].id;
 return {...result,plannedTarget:target,action:result.action?{type:'vote',target}:null};
}
export function strategicVote(view,memory,rng,{claims=[],suggestions=[],matchId=null,samples=96,planningOnly=false,profile=personality()}={}){
 if(!view?.canAct||(planningOnly?view.phase!=='discussion':view.phase!=='vote'))return {action:null,plannedTarget:null,fallback:true};
 const intents=reviewVoteIntents(view,suggestions,matchId);
 const result=reasoning(view,memory,rng,{claims,samples,planningOnly,advanced:true,voteModel:makeVoteModel({claims,intents})});
 return coordinateWolfVote(view,result,intents,profile);
}
export function planPublicVote(view,memory,rng,options={}){
 if(options.matchId==null)return null;
 const result=strategicVote(view,memory,rng,{...options,planningOnly:true});
 const target=result.plannedTarget;
 if(!target||target===view.viewer||!view.players.some(p=>p.id===target))return null;
 const who=playerName(view,target);
 // No estimated probabilities, strategy, own role, or actual locked vote leaves this function.
 return {type:'vote-suggestion',matchId:options.matchId,speaker:view.viewer,target,
  text:{vi:'Tôi đang nghiêng về bỏ phiếu cho '+who+'. Mọi người vẫn tự quyết định.',en:'I am leaning towards voting for '+who+'. Everyone should make their own decision.'}};
}

