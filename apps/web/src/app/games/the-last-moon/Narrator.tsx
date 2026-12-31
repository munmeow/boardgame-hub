import {useEffect,useState} from 'react';
import {MoonVoiceControls} from './MoonPresentation';
import type {MoonRoom} from './Lobby';
import {roleNames,type Role,type MoonLocale} from './RoleCard';
const order:Role[]=['werewolf','minion','mason','seer','robber','troublemaker','drunk','insomniac'];
export function Narrator({room,locale,connected}:{room:MoonRoom;locale:MoonLocale;connected:boolean}){
 const vi=locale==='vi',g=room.game,clock=room.night,paused=room.paused||!connected;
 const [ms,setMs]=useState(clock?.remainingMs??0);
 const role=clock&&g?order.filter(r=>g.deck.includes(r))[clock.slot]:undefined;
 const name=role?roleNames[role][vi?0:1]:'';
 const line=paused?(vi?'Đang chờ kết nối lại.':'Waiting for reconnection.'):g?.phase==='night'?(vi?name+', hãy thức dậy.':name+', wake up.'):g?.phase==='reveal'?(vi?'Hãy xem nhân vật của mình.':'Look at your role.'):g?.phase==='discussion'?(vi?'Trời sáng rồi. Hãy thảo luận.':'The sun rises. Discuss together.'):g?.phase==='vote'?(vi?'Hãy chọn người bạn muốn loại.':'Choose a player to eliminate.'):(vi?'Trận đấu kết thúc.':'The match is over.');
 useEffect(()=>{
  const initial=clock?.remainingMs??0,start=performance.now();
  const update=()=>setMs(Math.max(0,initial-(paused?0:performance.now()-start)));
  update();if(!clock||paused)return;
  const id=window.setInterval(update,100);return()=>window.clearInterval(id);
 },[clock?.slot,clock?.remainingMs,paused,clock]);
 return <aside className="tlm-narrator" data-phase={g?.phase}><div><p role="status">{line}</p><MoonVoiceControls line={line} announcementKey={room.code+':'+room.match+':'+g?.phase+':'+(clock?.slot??0)+':'+paused} locale={locale}/></div>{clock&&<><p>{clock.slot+1}/{clock.total} · {Math.ceil(ms/1000)}s</p><progress max={15000} value={ms} aria-label={vi?'Thời gian còn lại':'Time remaining'}/></>}</aside>;
}
