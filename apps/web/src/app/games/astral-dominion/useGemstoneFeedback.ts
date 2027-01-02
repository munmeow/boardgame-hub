import {useMatchPreference} from "../../experience/preferences";
import {useEffect,useRef} from "react";
import {playGameSound as playCue,unlockGameAudio as unlockCue} from "../../gameSound";
import {total,type State,type View} from "./engine";

type Game=State|View;
type Cue=Parameters<typeof playCue>[0];
function reservedCount(p:Game["players"][number]){return "sealedCount" in p?Number(p.sealedCount):p.sealed.length;}
function actionCue(previous:Game,next:Game):Cue|undefined{
 if(previous.phase==="finished")return;
 if(next.phase==="finished")return "trophy";
 const before=previous.players[previous.turn],after=next.players.find(p=>p.id===before?.id);
 if(!before||!after)return;
 if(after.guardians.length>before.guardians.length)return "trophy";
 if(after.built.length>before.built.length)return "play";
 if(reservedCount(after)>reservedCount(before))return "draw";
 // Confirmed collection or return; individual chip selection is silent.
 if(total(before.tokens)!==total(after.tokens)||Object.entries(before.tokens).some(([color,count])=>after.tokens[color as keyof typeof after.tokens]!==count))return "draw";
 return;
}

/** Match-scoped, authoritative feedback. Busy flags, reconnects, language and
 * return/noble phases must not create extra turns or replay old actions. */
export function useGemstoneFeedback({game,matchKey,online,viewerId,connected}:{game:Game|null;matchKey:string;online:boolean;viewerId?:string;connected:boolean}){
 const sound=useMatchPreference("sound");
 const soundRef=useRef(sound);soundRef.current=sound;
 const previous=useRef<{game:Game;matchKey:string;connected:boolean}|null>(null);

 useEffect(()=>{
  if(!sound)return;
  const unlock=()=>unlockCue();
  window.addEventListener("pointerdown",unlock,{once:true});
  window.addEventListener("keydown",unlock,{once:true});
  return()=>{window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);};
 },[sound]);

 useEffect(()=>{
  const prior=previous.current;
  previous.current=game?{game,matchKey,connected}:null;
  if(!game||!prior||prior.matchKey!==matchKey||!prior.connected||!connected||!soundRef.current)return;
  if(online&&game.phase!=="finished"&&prior.game.players[prior.game.turn]?.id!==viewerId)return;
  const cue=actionCue(prior.game,game);
  if(cue)playCue(cue);
 },[game,matchKey,online,viewerId,connected]);

 return {sound};
}
