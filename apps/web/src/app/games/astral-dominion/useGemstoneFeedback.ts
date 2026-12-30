import {useEffect,useRef,useState} from "react";
import {playCue,unlockCue} from "../salt-pepper-lime/Experience";
import {total,type State,type View} from "./engine";

const SOUND_KEY="bgh-gemstone-sound";
const TURN_NOTICE_MS=1800;
type Game=State|View;
type Cue=Parameters<typeof playCue>[0];
function savedSound(){try{return localStorage.getItem(SOUND_KEY)==="on";}catch{return false;}}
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
 const [sound,setSound]=useState(savedSound);
 const soundRef=useRef(sound);soundRef.current=sound;
 const [toast,setToast]=useState<string|null>(null);
 const lastNotice=useRef<string|null>(null);
 const previous=useRef<{game:Game;matchKey:string;connected:boolean}|null>(null);
 const ownTurn=!!game&&game.phase!=="finished"&&(!online||game.players[game.turn]?.id===viewerId);
 const turnKey=ownTurn&&game?JSON.stringify([matchKey,game.round,game.turn]):null;

 useEffect(()=>{
  if(!sound)return;
  const unlock=()=>unlockCue();
  window.addEventListener("pointerdown",unlock,{once:true});
  window.addEventListener("keydown",unlock,{once:true});
  return()=>{window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);};
 },[sound]);
 function toggleSound(){
  const next=!sound;setSound(next);soundRef.current=next;
  try{localStorage.setItem(SOUND_KEY,next?"on":"off");}catch{/* storage unavailable */}
  if(next){unlockCue();playCue("play");}
 }

 useEffect(()=>{
  const prior=previous.current;
  previous.current=game?{game,matchKey,connected}:null;
  if(!game||!prior||prior.matchKey!==matchKey||!prior.connected||!connected||!soundRef.current)return;
  if(online&&game.phase!=="finished"&&prior.game.players[prior.game.turn]?.id!==viewerId)return;
  const cue=actionCue(prior.game,game);
  if(cue)playCue(cue);
 },[game,matchKey,online,viewerId,connected]);

 useEffect(()=>{
  if(!turnKey||!connected){setToast(null);return;}
  if(lastNotice.current===turnKey)return;
  lastNotice.current=turnKey;
  setToast(turnKey);
 },[turnKey,connected]);
 useEffect(()=>{
  if(!toast||toast!==turnKey||!connected)return;
  const chime=window.setTimeout(()=>{if(soundRef.current)playCue("flip");},160);
  const hide=window.setTimeout(()=>setToast(null),TURN_NOTICE_MS);
  return()=>{window.clearTimeout(chime);window.clearTimeout(hide);};
 },[toast,turnKey,connected]);
 return {sound,toggleSound,turnNotice:!!toast&&toast===turnKey&&connected};
}
