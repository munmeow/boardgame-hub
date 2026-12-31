import {useEffect,useRef,useState} from 'react';
import {useMatchPreferences} from '../../experience/preferences';
import type {MoonRoom} from './Lobby';
import {primeMoonAudio} from './audioGesture';

const root='/games/the-last-moon/voice/vi/';
const clips=["batdaudem1","batdaudem2","batdaudem3","batdaudem4","batdaudem5","hoikindingu","hoikinthucday","kegayroidingu","kegayroithucday","kematngudingu","kematnguthucday","kephanboidingu","kephanboithucday","kesayruoudingu","kesayruouthucday","ketromdingu","ketromthucday","ketthucdem1","ketthucdem2","ketthucdem3","ketthucdem4","ketthucdem5","masoidingu","masoithucday","tientridingu","tientrithucday"];
const preference='bgh-last-moon-recorded-voice';
export function RecordedNarrator({room,paused}:{room:MoonRoom;paused:boolean}){
 const preferences=useMatchPreferences(),cue=room.narration;
 const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem(preference)==='on';}catch{return false;}});
 const [blocked,setBlocked]=useState(false);
 const audio=useRef<HTMLAudioElement|null>(null),playSequence=useRef(0);
 const current=useRef({cue,paused,receivedAt:performance.now()});
 if(current.current.cue!==cue||current.current.paused!==paused)current.current={cue,paused,receivedAt:performance.now()};
 const permitted=preferences.sound&&preferences.volume>0;
 const clip=cue?.clip;
 const key=room.code+':'+room.match+':'+(room.night?.slot??'dawn')+':'+cue?.stage+':'+clip;
 function play(){
  const a=audio.current,c=current.current.cue;
  if(!a||!c?.clip||!permitted||current.current.paused||document.hidden)return;
  const url=root+c.clip+'.mp3';
  const sequence=++playSequence.current;
  if(a.getAttribute('src')!==url)a.src=url;
  const offset=()=>{const snapshot=current.current;const active=snapshot.cue;if(!active||active.clip!==c.clip)return c.durationMs/1000;return Math.max(0,(active.durationMs-active.remainingMs+performance.now()-snapshot.receivedAt)/1000);};
  if(offset()>=(c.durationMs-250)/1000)return;
  a.volume=preferences.volume/100;
  const seek=()=>{
   if(sequence!==playSequence.current||current.current.paused||document.hidden)return;
   const time=offset();
   if(time>=(c.durationMs-250)/1000){a.pause();return;}
   try{a.currentTime=time;}catch{/* media is not seekable yet */}
  };
  if(a.readyState>=1)seek();
  else a.addEventListener('loadedmetadata',seek,{once:true});
  a.play().then(()=>{if(sequence===playSequence.current)setBlocked(false);}).catch(()=>{if(sequence===playSequence.current)setBlocked(true);});
 }
 useEffect(()=>{
  if(!enabled)return;
  const controller=new AbortController();
  for(const name of clips)void fetch(root+name+'.mp3',{cache:'force-cache',signal:controller.signal}).catch(()=>{});
  return ()=>controller.abort();
 },[enabled]);
 useEffect(()=>{
  const a=audio.current;if(!a||!clip)return;
  playSequence.current++;a.pause();
  if(enabled&&permitted&&!paused&&clip)play();
  return ()=>{playSequence.current++;a.pause();};
 },[key,enabled,permitted,paused]);
 useEffect(()=>{if(audio.current)audio.current.volume=preferences.volume/100;},[preferences.volume]);
 useEffect(()=>{
  const visibility=()=>{if(document.hidden){playSequence.current++;audio.current?.pause();}else if(enabled)play();};
  document.addEventListener('visibilitychange',visibility);
  return ()=>document.removeEventListener('visibilitychange',visibility);
 },[enabled,permitted,preferences.volume]);
 function toggle(){
  const next=!enabled||blocked;
  setEnabled(next);setBlocked(false);
  try{localStorage.setItem(preference,next?'on':'off');}catch{/* optional */}
  if(next){if(clip&&!paused)play();else primeMoonAudio(audio.current);}else{playSequence.current++;audio.current?.pause();}
 }
 return <div className="tlm-voice-controls">
  <audio ref={audio} preload="auto" aria-hidden="true"/>
  <button type="button" aria-pressed={enabled&&!blocked} disabled={!permitted} onClick={toggle}>
   {!permitted?'Âm thanh tắt':blocked?'Tiếp tục giọng đọc':enabled?'Giọng đọc: Bật':'Giọng đọc: Tắt'}
  </button>
  {!permitted&&<small className="moon-voice-hint">Bật âm thanh trên thanh công cụ để nghe quản trò.</small>}
  {permitted&&blocked&&<small className="moon-voice-hint" role="status">Nhấn tiếp tục để cho phép trình duyệt phát giọng đọc.</small>}
 </div>;
}
