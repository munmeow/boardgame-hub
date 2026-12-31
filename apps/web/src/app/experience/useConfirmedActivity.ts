import {useEffect,useRef,useState} from "react";

export type ConfirmedActivity<Event extends object> = Event & {sequence:number;matchKey:string};
type Snapshot<Game>={game:Game;matchKey:string;connected:boolean;revision?:number};

/**
 * Transient presentation of a confirmed change. The game supplies a pure,
 * player-safe adapter; this hook knows no game rules or private state.
 * A new match, lost connection or skipped revision establishes a fresh baseline.
 */
export function useConfirmedActivity<Game,Event extends object>({
 game,matchKey,connected,revision,derive,durationMs=2600,
}:{
 game:Game|null;matchKey:string;connected:boolean;revision?:number;
 derive:(before:Game,after:Game)=>Event|null;durationMs?:number;
}):ConfirmedActivity<Event>|null{
 const prior=useRef<Snapshot<Game>|null>(null);
 const timer=useRef<number|undefined>(undefined),sequence=useRef(0);
 const [activity,setActivity]=useState<ConfirmedActivity<Event>|null>(null);
 useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 useEffect(()=>{
  const old=prior.current;
  prior.current=game===null?null:{game,matchKey,connected,revision};
  if(game===null||!old||old.matchKey!==matchKey||!old.connected||!connected||
    (revision!==undefined&&old.revision!==undefined&&(revision<old.revision||revision>old.revision+1))){
   window.clearTimeout(timer.current);setActivity(null);return;
  }
  if(old.game===game)return;
  const event=derive(old.game,game);
  if(!event)return;
  window.clearTimeout(timer.current);
  setActivity({...event,matchKey,sequence:++sequence.current});
  timer.current=window.setTimeout(()=>setActivity(null),durationMs);
 },[game,matchKey,connected,revision,derive,durationMs]);
 return activity?.matchKey===matchKey&&connected?activity:null;
}
