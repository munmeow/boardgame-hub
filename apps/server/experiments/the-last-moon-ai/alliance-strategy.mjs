// Speech strategy only; sealed vote always uses fresh estimated outcome utility.
import {claimSignature} from './convergence.mjs';
import {protectWolfPartner} from './social-reasoning.mjs';

/** Repeated/reordered claims and social pressure cannot resample a stable evidence set. */
export function beliefEvidenceKey(view,memory,claims){
 const publicClaims=[...new Set((Array.isArray(claims)?claims:[]).slice(0,200)
  .filter(c=>c&&typeof c.speaker==='string'&&c.speaker!==view.viewer).map(c=>JSON.stringify([c.speaker,claimSignature(c)])))].sort();
 const observations=(view.observations??[]).map(o=>[o.position,o.role]).sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1]));
 return JSON.stringify([view.viewer,view.originalRole,view.deck,view.players.map(p=>p.id),observations,memory??null,publicClaims]);
}
function involved(c){
 const a=c.action;
 if(a?.type==='robberSwap')return [c.speaker,a.target];
 if(a?.type==='troublemakerSwap')return a.targets??[];
 return [];
}
/** Only public, structurally reviewed swap claims count as a reason to ask.
 * They remain unverified; a question never names a private relationship. */
export function relatedSwapClaims(view,review,profile,social=[]){
 return review.claims.filter(c=>c.reliability>=0.8&&!review.conflicts.some(x=>x.speakers?.includes(c.speaker))
  &&!social.find(p=>p.id===c.speaker)?.disputedClaim
  &&involved(c).some(id=>id===profile.id||id===view.viewer));
}
export function createAllianceTracker(){
 let revision=null;const states=new Map();
 return Object.freeze({
  update({key,view,review,social}){
   if(key===revision)return;
   revision=key;
   for(const p of social){
    if(!p.initialWolfAlly||p.id===view.viewer)continue;
    const prior=states.get(p.id),confidence=p.wolfPartnerGivenOwnWolf;
    if(confidence==null)continue; // missing estimates never establish a change
    const sources=relatedSwapClaims(view,review,p,social);
    const low=confidence<0.40,high=confidence>=0.72;
    const consecutiveLow=low?(prior?.consecutiveLow??0)+1:0;
    // Hysteresis: weak/noisy evidence moves to watch rather than immediately
    // treating the original ally as an enemy. Strong low plus swap evidence,
    // or two distinct revisions with low support, licenses cautious reassessment.
    let status='watch';
    if(high)status='aligned';
    else if(prior?.status==='possible-change'&&confidence<0.72)status='possible-change';
    else if(low&&(consecutiveLow>=2||confidence<=0.20&&sources.length))status='possible-change';
    else if(confidence>=0.65&&prior?.status!=='watch')status='aligned';
    states.set(p.id,{status,consecutiveLow});
   }
  },
  get(id){return states.get(id)?.status??'unknown'}
 });
}
export function protectsSpeech(profile,tracker){
 if(!profile)return false;
 if(!tracker||!profile.initialWolfAlly)return protectWolfPartner(profile);
 // Unknown/watch remains protected against a public accusation. Asking about
 // a public swap is still permitted. No guaranteed partner at the final vote.
 return tracker.get(profile.id)!=='possible-change'||profile.wolfPartnerGivenOwnWolf==null||profile.wolfPartnerGivenOwnWolf>=0.40;
}
export function supportsCover(profile,tracker){
 return !!profile?.initialWolfAlly&&(profile.wolfPartnerGivenOwnWolf??0)>=0.65&&!profile.possibleProbe
  &&(!tracker||tracker.get(profile.id)==='aligned');
}
