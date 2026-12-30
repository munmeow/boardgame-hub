import {useSyncExternalStore} from "react";

export type MatchPreferences={sound:boolean;volume:number;notifications:boolean;motionSpeed:1|1.5|2};
const KEY="bgh-match-preferences-v1";
const defaults:MatchPreferences={sound:false,volume:70,notifications:true,motionSpeed:1};
function load():MatchPreferences{
 try{
  const raw=localStorage.getItem(KEY);
  if(!raw){
   const old=["bgh-sound","bgh-gemstone-sound","bgh-rail-sound","bgh-mosaic-sound"].some(k=>localStorage.getItem(k)==="on");
   const spl=JSON.parse(localStorage.getItem("bgh-spl-experience-v1")??"null");
   return {...defaults,sound:old||spl?.sound===true,motionSpeed:[1,1.5,2].includes(spl?.motionSpeed)?spl.motionSpeed:1};
  }
  const s=JSON.parse(raw);
  return {sound:s.sound===true,volume:typeof s.volume==="number"&&Number.isFinite(s.volume)?Math.max(0,Math.min(100,s.volume)):70,notifications:s.notifications!==false,motionSpeed:[1,1.5,2].includes(s.motionSpeed)?s.motionSpeed:1};
 }catch{return defaults}
}
let preferences=load();
const listeners=new Set<()=>void>();
export const getMatchPreferences=()=>preferences;
export function setMatchPreferences(next:Partial<MatchPreferences>){
 preferences={...preferences,...next};
 try{localStorage.setItem(KEY,JSON.stringify(preferences))}catch{/* preferences still work for this session */}
 listeners.forEach(fn=>fn());
}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export function useMatchPreferences(){return useSyncExternalStore(subscribe,getMatchPreferences,getMatchPreferences)}
export function presentationDuration(ms:number){return Math.max(0,Math.round(ms/getMatchPreferences().motionSpeed))}
