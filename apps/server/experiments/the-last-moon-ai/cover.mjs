import {publicContradictions} from './dialogue.mjs';
// Select a plausible ORIGINAL-role cover using only the seat's own night knowledge
// and authenticated public claims. No hidden player state or private ally channel.
const coverRoles=['villager','hunter','seer','robber','troublemaker','drunk','insomniac','mason'];
const initialObservers=new Set(['seer','werewolf','minion','mason']);
const count=(xs,r)=>xs.filter(x=>x===r).length;
const pick=(xs,rng)=>xs[Math.min(xs.length-1,Math.floor(rng()*xs.length))];

function credibleInitialObservation(c,o,n){
 if(c.role==='seer')return c.action?.type==='seerPlayer'
  ?o.position===c.targetSeat
  :c.action?.type==='seerCenter'&&o.position>=n&&c.action.centers.includes(o.position-n);
 if(c.role==='werewolf')return o.position<n&&o.role==='werewolf'||
  c.action?.type==='wolfPeek'&&o.position===n+c.action.center;
 if(c.role==='minion')return o.position<n&&o.role==='werewolf';
 if(c.role==='mason')return o.position<n&&o.role==='mason';
 return false;
}

/** Publicly plausible role covers; observed positions counted once, never double-counted. */
export function coverOptions(view,review,{intent='wolf-cover',memory=null,coordinationSeats=null}={}){
 const n=view.players.length,self=view.players.findIndex(p=>p.id===view.viewer);
 if(self<0)return [];
 const claims=review.claims.filter(c=>c.seat!==self);
 const observations=new Map(),privatePositions=new Set();
 const markPrivate=(p,r)=>{if(p!==self){observations.set(p,new Set([r]));privatePositions.add(p)}};
 if(initialObservers.has(view.originalRole))for(const o of view.observations)markPrivate(o.position,o.role);
 if(view.originalRole==='robber'&&memory?.type==='robberSwap'){
  const seen=view.observations.find(o=>o.position===self),target=view.players.findIndex(p=>p.id===memory.target);
  if(seen&&target>=0)markPrivate(target,seen.role);
 }
 // Only action-consistent initial observations from non-contested public claims.
 // Different reports about the same position are alternatives, not two cards.
 for(const c of claims.filter(c=>c.reliability>=0.8)){
  const targetSeat=view.players.findIndex(p=>p.id===c.action?.target);
  for(const o of c.observations){
   if(o.position===self||privatePositions.has(o.position)||!credibleInitialObservation({...c,targetSeat},o,n))continue;
   if(!observations.has(o.position))observations.set(o.position,new Set());
   observations.get(o.position).add(o.role);
  }
 }
 // A credible initial observation of this seat is public evidence against any incompatible cover.
 const exposed=new Set();
 for(const c of claims.filter(c=>c.reliability>=0.8)){
  const targetSeat=view.players.findIndex(p=>p.id===c.action?.target);
  for(const o of c.observations)if(o.position===self&&credibleInitialObservation({...c,targetSeat},o,n))exposed.add(o.role);
 }
 const allies=new Set();
 // Wolf/minion knowledge is limited to the wolves identified during the night.
 // In particular, a wolf cannot discover an unannounced minion from hidden state.
 if(['werewolf','minion'].includes(view.originalRole))for(const o of view.observations)
  if(o.position<n&&o.position!==self&&o.role==='werewolf')allies.add(o.position);
 const claimedAllies=claims.filter(c=>allies.has(c.seat)&&(!coordinationSeats||coordinationSeats.has(c.speaker)));
 const out=[];
 for(const role of coverRoles){
  if(!view.deck.includes(role))continue;
  if(exposed.size===1&&!exposed.has(role))continue;
  const max=count(view.deck,role),used=new Set();
  // Public role declarations and observations constrain the story. A known ally's
  // public cover still consumes apparent inventory even if we know it is a lie.
  for(const c of claims)if(c.role===role)used.add(c.seat);
  for(const [p,roles] of observations)if(roles.size===1&&roles.has(role))used.add(p);
  if(used.size>=max)continue;
  const allyDuplicate=claimedAllies.some(c=>c.role===role);
  const simple=role==='villager'?3:role==='hunter'?1.9:role==='drunk'?0.9:0;
  const remaining=max-used.size;
  // Prefer simple roles, unused claim capacity and complementary ally covers.
  // Tanner still seeks attention, but never by asserting an impossible role.
  const score=(intent==='draw-suspicion'?0.15*simple:simple)+1.2*remaining-1.1*used.size-(allyDuplicate?2.5:0);
  out.push({role,score,remaining,allyDuplicate});
 }
 return out.sort((a,b)=>b.score-a.score||a.role.localeCompare(b.role));
}
export function choosePlausibleCover(view,review,options,rng){
 const candidates=coverOptions(view,review,options);
 if(!candidates.length)return null;
 return pick(candidates.filter(c=>candidates[0].score-c.score<=Math.max(0,options?.margin??0)+1e-9),rng).role;
}

/** Can an ally's already public cover be defended using public evidence alone? */
export function publiclyCompatibleClaim(view,review,candidate,ownClaim=null){
 if(!candidate||!view.deck.includes(candidate.role)||candidate.reliability<0.8||review.conflicts.some(c=>c.speakers?.includes(candidate.speaker)))return false;
 const n=view.players.length,role=candidate.role,used=new Set();
 const claims=[...review.claims,...(ownClaim?[{...ownClaim,seat:view.players.findIndex(p=>p.id===view.viewer),reliability:1,observations:ownClaim.observations??[]}]:[])];
 // Do not endorse an outgoing accusation or an inventory contradiction merely
 // because the candidate's own role has enough copies. All checks are public.
 if(publicContradictions(view,claims).some(c=>c.target===candidate.speaker||c.source===candidate.speaker))return false;
 const centerReports=new Map();
 for(const c of claims){
  if(c.role===role)used.add(c.seat);
  if(c.reliability<0.8)continue;
  const targetSeat=view.players.findIndex(p=>p.id===c.action?.target);
  for(const o of c.observations??[]){
   if(!credibleInitialObservation({...c,targetSeat},o,n))continue;
   if(o.position===candidate.seat&&o.role!==role)return false;
   if(o.position>=n){
    if(!centerReports.has(o.position))centerReports.set(o.position,new Set());
    centerReports.get(o.position).add(o.role);
   }
  }
 }
 for(const [p,roles] of centerReports)if(roles.size===1&&roles.has(role))used.add(p);
 return used.size<=count(view.deck,role);
}
