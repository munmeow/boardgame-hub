import {useEffect,useRef,useState} from 'react';
import {useMatchPreference} from '../../experience/preferences';
import type {MoonLocale} from './RoleCard';
import {primeMoonAudio} from './audioGesture';

const preference='bgh-last-moon-ambience';
const root='/games/the-last-moon/ambience/';
export function MoonAmbience({locale,phase,paused,action}:{locale:MoonLocale;phase:'night'|'dawn'|null;paused:boolean;action:boolean}){
 const vi=locale==='vi';
 const sound=useMatchPreference("sound"),volume=useMatchPreference("volume");
 const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem(preference)!=='off';}catch{return true;}});
 const [blocked,setBlocked]=useState(false);
 const audio=useRef<HTMLAudioElement|null>(null),sequence=useRef(0);
 const permitted=sound&&volume>0;
 const gain=(phase==='dawn'?.10:action?.18:.10)*volume/100;
 function play(){
  const a=audio.current;
  if(!a||!phase||paused||!permitted||document.hidden)return;
  const key=++sequence.current;
  const url=root+phase+'.mp3';
  a.loop=true;
  if(a.getAttribute('src')!==url){a.src=url;a.volume=0;}
  a.play().then(()=>{if(key===sequence.current)setBlocked(false);}).catch(()=>{if(key===sequence.current)setBlocked(true);});
 }
 useEffect(()=>{
  if(!phase)return;
  if(enabled&&permitted&&!paused)play();else{sequence.current++;audio.current?.pause();}
  return ()=>{sequence.current++;audio.current?.pause();};
 },[phase,paused,enabled,permitted]);
 useEffect(()=>{
  const a=audio.current;if(!a)return;
  const target=enabled&&permitted&&!paused&&phase?gain:0;
  const start=performance.now(),from=a.volume;
  let frame=0;
  const step=()=>{const p=Math.min(1,(performance.now()-start)/450);a.volume=from+(target-from)*p;if(p<1)frame=requestAnimationFrame(step);};
  step();
  return ()=>cancelAnimationFrame(frame);
 },[gain,enabled,permitted,paused,phase]);
 useEffect(()=>{
  const visibility=()=>{if(document.hidden){sequence.current++;audio.current?.pause();}else if(enabled)play();};
  document.addEventListener('visibilitychange',visibility);
  return ()=>document.removeEventListener('visibilitychange',visibility);
 },[phase,paused,enabled,permitted]);
 function toggle(){
  const next=!enabled||blocked;setEnabled(next);setBlocked(false);
  try{localStorage.setItem(preference,next?'on':'off');}catch{/* optional */}
  if(next){if(phase&&!paused)play();else primeMoonAudio(audio.current);}else{sequence.current++;audio.current?.pause();}
 }
 return <div className="tlm-voice-controls">
  <audio ref={audio} loop preload="none" aria-hidden="true"/>
  <button type="button" disabled={!permitted} aria-pressed={enabled&&!blocked} onClick={toggle}>{vi?(blocked?'Bật âm nền':enabled?'Âm nền: Bật':'Âm nền: Tắt'):(blocked?'Enable ambience':enabled?'Ambience: On':'Ambience: Off')}</button>
 </div>;
}
