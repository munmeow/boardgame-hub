export type MatchActionState={hostId?:string|null;selfId?:string|null;connected:boolean;busy?:boolean;paused?:boolean;blocked?:boolean};
export function matchActionUnavailableReason(state:MatchActionState):"reconnectForRematch"|"rematchNoSeat"|"waitHost"|"rematchPending"|"rematchPaused"|"rematchUnavailable"|null{
 if(!state.connected)return "reconnectForRematch";
 if(!state.selfId)return "rematchNoSeat";
 if(state.hostId!==state.selfId)return "waitHost";
 if(state.busy)return "rematchPending";
 if(state.paused)return "rematchPaused";
 if(state.blocked)return "rematchUnavailable";
 return null;
}
/** Client guard only. Server must still authorize and validate the phase. */
export function canUseHostMatchAction(state:MatchActionState){
 return matchActionUnavailableReason(state)===null;
}
