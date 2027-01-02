import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {useMatchPreference} from '../../experience/preferences';
import {playGameSound,type SoundCue} from '../../gameSound';
import type {MoonLocale} from './RoleCard';

export function useMoonMotionStyle():CSSProperties{
 const motionSpeed=useMatchPreference("motionSpeed");
 return {'--tlm-fade-ms':Math.round(420/motionSpeed)+'ms','--tlm-control-ms':Math.round(180/motionSpeed)+'ms'} as CSSProperties;
}

/** Public transitions only. Never emit a cue for a private action or a local handoff. */
export function useMoonPhaseCue(scope:string|null,phase:string|null,quietDawn=false){
 const sound=useMatchPreference("sound"),last=useRef<string|null>(null);
 useEffect(()=>{
  if(!scope||!phase){last.current=null;return;}
  const id=scope+':'+phase;
  if(last.current===id)return;
  last.current=id;
  const cue:SoundCue|undefined=phase==='reveal'?'flip':phase==='discussion'&&!quietDawn?'turn':phase==='vote'?'play':phase==='finished'?'trophy':undefined;
  if(sound&&cue&&!document.hidden)playGameSound(cue);
 },[scope,phase,sound,quietDawn]);
}

/** Uses the browser's installed speech voices. The caller supplies public text
 * only; no private action payloads or seat observations enter this component. */
export function MoonVoiceControls({line,announcementKey,locale}:{line:string;announcementKey:string;locale:MoonLocale}){
 const vi=locale==='vi',sound=useMatchPreference('sound'),volume=useMatchPreference('volume');
 const [voice,setVoice]=useState(false),last=useRef<string|null>(null);
 const supported=typeof window!=='undefined'&&'speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
 const canSpeak=supported&&sound&&volume>0;
 const key=announcementKey+':'+locale+':'+line;
 const speak=()=>{
  if(!canSpeak||!line.trim()||document.hidden)return;
  const speech=new SpeechSynthesisUtterance(line);
  speech.lang=vi?'vi-VN':'en-US';speech.rate=.9;speech.volume=volume/100;
  const voices=window.speechSynthesis.getVoices();
  const selected=voices.find(v=>v.lang.toLowerCase()===speech.lang.toLowerCase())??voices.find(v=>v.lang.toLowerCase().startsWith(locale+'-'));
  if(selected)speech.voice=selected;
  last.current=key;
  window.speechSynthesis.cancel();window.speechSynthesis.speak(speech);
 };
 useEffect(()=>{
  if(!supported)return;
  if(!voice||!canSpeak){window.speechSynthesis.cancel();return;}
  if(last.current!==key)speak();
  return()=>window.speechSynthesis.cancel();
 },[key,voice,canSpeak,volume,supported]);
 useEffect(()=>{
  if(!supported)return;
  const hide=()=>{if(document.hidden)window.speechSynthesis.cancel();};
  document.addEventListener('visibilitychange',hide);
  return()=>{document.removeEventListener('visibilitychange',hide);window.speechSynthesis.cancel();};
 },[supported]);
 if(!supported)return <small className="tlm-voice-note">{vi?'Thiết bị không hỗ trợ giọng đọc.':'Speech is unavailable on this device.'}</small>;
 return <div className="tlm-voice-controls">
 <button type="button" aria-pressed={voice} disabled={!canSpeak} onClick={()=>{if(voice){window.speechSynthesis.cancel();setVoice(false);}else{setVoice(true);speak();}}}>{!canSpeak?(vi?'Âm thanh tắt':'Sound off'):voice?(vi?'Tắt giọng đọc':'Mute narrator'):(vi?'Bật giọng đọc':'Enable narrator')}</button>
 {voice&&canSpeak&&<button type="button" onClick={speak}>{vi?'Đọc lại':'Replay'}</button>}
 </div>;
}
