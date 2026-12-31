import {useEffect,useState} from 'react';
import {useMatchPreferences} from '../../experience/preferences';
import type {MoonRoom} from './Lobby';
import {roleNames,type Role,type MoonLocale} from './RoleCard';
const order:Role[]=['werewolf','minion','mason','seer','robber','troublemaker','drunk','insomniac'];
export function Narrator({room,locale,connected}:{room:MoonRoom;locale:MoonLocale;connected:boolean}){
 const vi=locale==='vi',g=room.game,clock=room.night,paused=room.paused||!connected;
 const preferences=useMatchPreferences();
 const [voice,setVoice]=useState(false),[ms,setMs]=useState(clock?.remainingMs??0);
 const role=clock&&g?order.filter(r=>g.deck.includes(r))[clock.slot]:undefined;
 const name=role?roleNames[role][vi?0:1]:'';
 const line=paused?(vi?'Đang chờ kết nối lại.':'Waiting for reconnection.'):g?.phase==='night'?(vi?name+', hãy thức dậy.':name+', wake up.'):g?.phase==='reveal'?(vi?'Hãy xem nhân vật của mình.':'Look at your role.'):g?.phase==='discussion'?(vi?'Trời sáng rồi. Hãy thảo luận.':'The sun rises. Discuss together.'):g?.phase==='vote'?(vi?'Hãy chọn người bạn muốn loại.':'Choose a player to eliminate.'):(vi?'Trận đấu kết thúc.':'The match is over.');
 useEffect(()=>{
  const initial=clock?.remainingMs??0,start=performance.now();
  const update=()=>setMs(Math.max(0,initial-(paused?0:performance.now()-start)));
  update();if(!clock||paused)return;
  const id=window.setInterval(update,100);return()=>window.clearInterval(id);
 },[clock?.slot,clock?.remainingMs,paused,clock]);
 useEffect(()=>{
  if(!voice||!preferences.sound||!('speechSynthesis' in window))return;
  const speech=new SpeechSynthesisUtterance(line);speech.lang=vi?'vi-VN':'en-US';speech.rate=.9;speech.volume=preferences.volume/100;
  window.speechSynthesis.cancel();window.speechSynthesis.speak(speech);
  return()=>window.speechSynthesis.cancel();
 },[voice,line,vi,room.match,clock?.slot,preferences.sound,preferences.volume]);
 return <aside className="tlm-narrator"><div><p role="status">{line}</p>{'speechSynthesis' in window&&<button type="button" aria-pressed={voice} disabled={!preferences.sound} onClick={()=>setVoice(v=>!v)}>{!preferences.sound?(vi?'Âm thanh đang tắt':'Sound is off'):voice?(vi?'Tắt giọng đọc':'Mute narrator'):(vi?'Bật giọng đọc':'Enable narrator')}</button>}</div>{clock&&<><p>{clock.slot+1}/{clock.total} · {Math.ceil(ms/1000)}s</p><progress max={15000} value={ms} aria-label={vi?'Thời gian còn lại':'Time remaining'}/></>}</aside>;
}
