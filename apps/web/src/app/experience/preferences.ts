import {useSyncExternalStore} from "react";

export type MatchPreferences={sound:boolean;volume:number;notifications:boolean;motionSpeed:1|1.5|2};
const KEY="bgh-match-preferences-v1";
const defaults:MatchPreferences={sound:false,volume:70,notifications:true,motionSpeed:1};
export function normalizeMatchPreferences(value:unknown):MatchPreferences{
 const s=value&&typeof value==="object"?value as Partial<MatchPreferences>:{};
 return {sound:s.sound===true,volume:typeof s.volume==="number"&&Number.isFinite(s.volume)?Math.max(0,Math.min(100,s.volume)):defaults.volume,notifications:s.notifications!==false,motionSpeed:s.motionSpeed===1||s.motionSpeed===1.5||s.motionSpeed===2?s.motionSpeed:1};
}
function load():MatchPreferences{
 try{
  const raw=localStorage.getItem(KEY);
  if(!raw){
   const old=["bgh-sound","bgh-gemstone-sound","bgh-rail-sound","bgh-mosaic-sound"].some(k=>localStorage.getItem(k)==="on");
   const spl=JSON.parse(localStorage.getItem("bgh-spl-experience-v1")??"null");
   return normalizeMatchPreferences({...defaults,sound:old||spl?.sound===true,motionSpeed:spl?.motionSpeed});
  }
  const s=JSON.parse(raw);
  return normalizeMatchPreferences(s);
 }catch{return defaults}
}
let preferences=load();
const listeners=new Set<()=>void>();
export const getMatchPreferences=()=>preferences;
export function setMatchPreferences(next:Partial<MatchPreferences>){
 const normalized=normalizeMatchPreferences({...preferences,...next});
 const changed=normalized.sound!==preferences.sound||normalized.volume!==preferences.volume||normalized.notifications!==preferences.notifications||normalized.motionSpeed!==preferences.motionSpeed;
 if(changed)preferences=normalized;
 try{localStorage.setItem(KEY,JSON.stringify(preferences))}catch{/* preferences still work for this session */}
 if(changed)listeners.forEach(fn=>fn());
}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export function useMatchPreferences(){return useSyncExternalStore(subscribe,getMatchPreferences,getMatchPreferences)}
/** Primitive snapshots avoid invalidating consumers of unrelated settings. */
export function useMatchPreference<K extends keyof MatchPreferences>(key:K):MatchPreferences[K]{
 const snapshot=()=>preferences[key];
 return useSyncExternalStore(subscribe,snapshot,snapshot);
}
export function presentationDuration(ms:number){return Math.max(0,Math.round(ms/getMatchPreferences().motionSpeed))}
