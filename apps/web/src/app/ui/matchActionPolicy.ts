export type MatchActionState={hostId?:string|null;selfId?:string|null;connected:boolean;busy?:boolean;paused?:boolean;blocked?:boolean};
/** Client guard only. Server must still authorize and validate the phase. */
export function canUseHostMatchAction(state:MatchActionState){
 return !!state.selfId&&state.hostId===state.selfId&&state.connected&&!state.busy&&!state.paused&&!state.blocked;
}
