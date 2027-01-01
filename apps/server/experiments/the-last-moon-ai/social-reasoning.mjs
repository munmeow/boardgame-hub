// Private, seat-local social estimates. A mismatched claim is not proof of intent
// or faction. All probability mass comes from imagined legal worlds, not actual cards.
import {claimMatchesWorld} from './claims.mjs';
import {initialFacts} from './dialogue.mjs';

export const factionOf=r=>r==='werewolf'||r==='minion'?'wolf':r==='tanner'?'tanner':'village';
const initialObservers=new Set(['seer','werewolf','minion','mason']);
const clamp=v=>Math.max(0,Math.min(1,v));
export function knownInitialRoles(view){
 const known=new Map();
 if(initialObservers.has(view.originalRole))for(const o of view.observations??[]){
  if(Number.isInteger(o.position)&&o.position>=0&&o.position<view.players.length&&view.deck.includes(o.role))known.set(o.position,o.role);
 }
 return known;
}
export function createSocialAccumulator(view,claims){
 const n=view.players.length,self=view.players.findIndex(p=>p.id===view.viewer);
 const bySeat=new Map(claims.map(c=>[c.seat,c]));
 const initial=knownInitialRoles(view);
 const rows=view.players.map(()=>({factions:{wolf:0,village:0,tanner:0},same:0,wolfTogether:0,fit:0}));
 let ownWolf=0;
 return {
  add({original,cards,knowledge,actions,weight}){
   const side=factionOf(cards[self]);if(side==='wolf')ownWolf+=weight;
   for(let i=0;i<n;i++){
    const sideOfSeat=factionOf(cards[i]),row=rows[i];
    row.factions[sideOfSeat]+=weight;
    if(side===sideOfSeat)row.same+=weight;
    if(side==='wolf'&&sideOfSeat==='wolf')row.wolfTogether+=weight;
    const c=bySeat.get(i);
    if(c&&claimMatchesWorld(c,original,knowledge,actions))row.fit+=weight;
   }
  },
  finish(totalWeight){
   return rows.map((row,i)=>{
    const known=initial.get(i);
    return {seat:i,initialRoleKnown:known??null,
     initialAlly:known?factionOf(known)===factionOf(view.originalRole):false,
     faction:Object.fromEntries(Object.entries(row.factions).map(([side,w])=>[side,clamp(w/totalWeight)])),
     sameFaction:clamp(row.same/totalWeight),
     wolfPartnerGivenOwnWolf:ownWolf>0?clamp(row.wolfTogether/ownWolf):null,
     claimFit:bySeat.has(i)?clamp(row.fit/totalWeight):null};
   });
  }
 };
}
/** A private observation can disprove a starting-role claim, without assigning motive. */
export function capKnownFalseClaims(view,claims){
 const initial=knownInitialRoles(view);
 return claims.map(c=>initial.has(c.seat)&&initial.get(c.seat)!==c.role?
  {...c,reliability:Math.min(c.reliability,0.35)}:c);
}
/** Public targeting indicators are descriptive, never direct inputs to world likelihood. */
export function socialProfiles(view,beliefs,review,history=[],matchId,ownClaim=null){
 const self=view.players.findIndex(p=>p.id===view.viewer),initial=knownInitialRoles(view);
 const ids=new Set(view.players.map(p=>p.id)),questions=new Map(),suggestions=new Set();
 for(const e of (Array.isArray(history)?history:[]).slice(-100)){
  if(e?.matchId!==matchId||e.target!==view.viewer||e.speaker===view.viewer||!ids.has(e.speaker))continue;
  if(e.type==='question'&&typeof e.topicKey==='string'){
   const q=questions.get(e.speaker)??new Set();q.add(e.topicKey);questions.set(e.speaker,q);
  }
  if(e.type==='vote-suggestion')suggestions.add(e.speaker);
 }
 const disputed=new Set(review.conflicts.flatMap(c=>c.speakers??[]));
 return view.players.map((p,i)=>{
  const row=beliefs?.social?.[i],c=review.claims.find(x=>x.speaker===p.id);
  const known=initial.get(i),initialAlly=known?factionOf(known)===factionOf(view.originalRole):false;
  const directObservation=c?initialFacts(view,c).find(o=>o.position===self&&(o.role==='werewolf'||ownClaim&&o.role!==ownClaim.role)):null;
  const questionCount=Math.min(3,questions.get(p.id)?.size??0),votePressure=suggestions.has(p.id);
  const disputedClaim=disputed.has(p.id)||!!(known&&c&&known!==c.role);
  // Heuristic only: pressure toward the viewer could be a probe, a genuine
  // accusation, a bluff or an honest misunderstanding. Never assert the motive.
  const possibleProbe=!!(directObservation||questionCount>=2||votePressure&&questionCount>=1);
  return {id:p.id,seat:i,initialAlly,initialWolfAlly:initialAlly&&factionOf(view.originalRole)==='wolf',claimFit:row?.claimFit??null,
   sameFaction:row?.sameFaction??null,wolfPartnerGivenOwnWolf:row?.wolfPartnerGivenOwnWolf??null,
   faction:row?.faction??null,disputedClaim,questionCount,votePressure,directObservation,possibleProbe};
 });
}
/** A known initial partner is not guaranteed to remain a partner after swaps. */
export function protectWolfPartner(profile){
 if(!profile)return false;
 const p=profile.wolfPartnerGivenOwnWolf;
 if(profile.initialWolfAlly)return p==null||p>=0.40;
 return p!=null&&p>=0.75;
}
