import {createDiscussionAgent} from './discussion.mjs';
import {strategicVote,planPublicVote} from './voting.mjs';
import {assignPersonalities} from './personalities.mjs';
import {strategicNightAction} from './night.mjs';
import {createDebateLedger,compatibleSupplement} from './convergence.mjs';
/** Offline/test coordinator. Each seat receives only its own engine-generated private projection.
 * Default discussion ends on semantic convergence, not a fixed number of rounds.
 * Explicit rounds preserves the legacy fixture/replay path. */
export function createBotDiscussion({matchId,seats,rngFor,rounds,maxRounds=24,idleRounds=2,samples=96}){
 if(!Array.isArray(seats)||!seats.length||new Set(seats.map(s=>s.viewer)).size!==seats.length)throw Error('Invalid seats');
 const adaptive=rounds===undefined;
 const limit=adaptive?Math.min(48,Math.max(2,Math.trunc(maxRounds)||24)):Math.min(7,Math.max(1,Math.trunc(rounds)||5));
 const idleLimit=Math.min(4,Math.max(1,Math.trunc(idleRounds)||2));
 const rngs=new Map(seats.map(s=>[s.viewer,rngFor(s.viewer)]));
 const profiles=assignPersonalities(matchId,seats);
 const agents=new Map(seats.map(s=>[s.viewer,createDiscussionAgent({viewer:s.viewer,matchId,rng:rngs.get(s.viewer),samples,profile:profiles.get(s.viewer),adaptive})]));
 const claims=[],history=[],suggestions=[],ledger=createDebateLedger();
 let nextRound=0,debateRounds=0,idle=0,repeats=0,phase='debate',reason=null;
 const ready=views=>seats.every(s=>{const v=views?.get(s.viewer);return v?.viewer===s.viewer&&v.phase==='discussion'&&v.canAct});
 function step({views,actions}){
  if(phase==='complete'||!ready(views))return [];
  const round=nextRound++,newEvents=[];
  const planning=phase==='planning'||!adaptive&&round===limit-1&&round>0;
  let progress=0;
  for(const seat of seats){
   const view=views.get(seat.viewer),memory=actions?.get(seat.viewer);
   const event=planning
    ?planPublicVote(view,memory,rngs.get(seat.viewer),{claims:structuredClone(claims),suggestions:structuredClone(suggestions),matchId,samples,profile:profiles.get(seat.viewer)})
    :agents.get(seat.viewer).speak({view,memory,claims:structuredClone(claims),history:structuredClone(history),round,matchId});
   if(!event)continue;
   event.matchId=matchId;event.round=round;
   if((event.claim?.speaker??event.speaker)!==seat.viewer)continue;
   if(event.type==='claim'&&claims.some(c=>c.speaker===seat.viewer)){repeats++;continue}
   if(event.supplement){
    const prior=claims.find(c=>c.speaker===seat.viewer);
    if(event.type!=='answer'||!compatibleSupplement(prior,event.supplement)){repeats++;continue}
   }
   if(adaptive&&!ledger.accept(event)){repeats++;continue}
   if(event.type==='claim')claims.push(structuredClone(event.claim));
   if(event.supplement){
    const index=claims.findIndex(c=>c.speaker===seat.viewer);
    claims[index]=structuredClone(event.supplement);
   }
   if(event.type==='vote-suggestion')suggestions.push(structuredClone(event));
   history.push(structuredClone(event));newEvents.push(structuredClone(event));
   if(ledger.isProgress(event))progress++;
  }
  if(planning||!adaptive&&nextRound>=limit){phase='complete';reason??='fixed-rounds';return newEvents}
  debateRounds++;
  if(adaptive){
   idle=progress?0:idle+1;
   if(idle>=idleLimit){phase='planning';reason='no-new-content'}
   else if(debateRounds>=limit){phase='planning';reason='safety-limit'}
  }
  return newEvents;
 }
 function status(){return {phase,complete:phase==='complete',reason,debateRounds,idleRounds:idle,repeatsSuppressed:repeats,messages:history.length}}
 return Object.freeze({
  step,
  runUntilSettled(args){
   if(phase!=='complete'&&!ready(args.views))throw Error('All discussion seats require valid current private projections');
   const events=[];
   // Absolute bound additionally protects callers from a broken state transition.
   for(let i=0;phase!=='complete'&&i<=limit+1;i++)events.push(...step(args));
   if(phase!=='complete')throw Error('Discussion did not settle');
   return {events, ...status()};
  },
  get complete(){return phase==='complete'},
  get status(){return status()},
  get publicClaims(){return structuredClone(claims)},
  get messages(){return structuredClone(history)},
  get publicSuggestions(){return structuredClone(suggestions)},
  nightAction({view,rng}){
   if(!agents.has(view?.viewer))return null;
   return strategicNightAction(view,rng,profiles.get(view.viewer));
  },
  vote({view,memory,rng}){
   if(!agents.has(view?.viewer)||view.phase!=='vote')return null;
   return strategicVote(view,memory,rng,{samples,claims,suggestions,matchId,profile:profiles.get(view.viewer)}).action;
  }
 });
}
