import {engine,type State} from "@boardgame-hub/the-last-moon";
import type {MoonView} from "./Lobby";

/** UI-only authorization for one explicitly opened private window.
 * Reopening the same seat issues a fresh ticket; queued callbacks from a closed
 * window cannot act in a later window. No match or role data is stored here. */
export type PrivateTicket={scope:string};
export function createPrivateHandoff(){
 let active:PrivateTicket|null=null,committed=false;
 const allows=(ticket:PrivateTicket|null,scope:string|null)=>!!ticket&&active===ticket&&ticket.scope===scope;
 return {
  open(scope:string):PrivateTicket|null{
   if(active)return null;
   active={scope};committed=false;return active;
  },
  allows,
  canSubmit(ticket:PrivateTicket|null,scope:string|null){return allows(ticket,scope)&&!committed;},
  commit(ticket:PrivateTicket|null,scope:string|null){
   if(!allows(ticket,scope)||committed)return false;
   committed=true;return true;
  },
  close(){const hadWindow=active!==null;active=null;committed=false;return hadWindow;},
 };
}

/** Keep a confirmed action within the current presentation segment even if the
 * engine has advanced. The final voter can see their own sealed ballot only. */
export function acknowledgedPrivateView(state:State,previous:MoonView,phase:State["phase"],slot:number):MoonView{
 if(state.phase===phase&&state.step===slot)return {...engine.viewFor(state,previous.viewer),canAct:false};
 const index=state.players.findIndex(p=>p.id===previous.viewer);
 return {...previous,canAct:false,...(previous.phase==="vote"&&index>=0?{ownVote:state.votes[index]}:{})};
}
