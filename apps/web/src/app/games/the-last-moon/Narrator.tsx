import {nightSchedule} from '@boardgame-hub/the-last-moon';
import {NightCycle} from './NightCycle';
import {RecordedNarrator} from './RecordedNarrator';
import {MoonAmbience} from './MoonAmbience';
import {MoonVoiceControls} from './MoonPresentation';
import type {MoonRoom} from './Lobby';
import {roleNames,type MoonLocale} from './RoleCard';
export function Narrator({room,locale,connected,boardTimerTarget}:{room:MoonRoom;locale:MoonLocale;connected:boolean;boardTimerTarget?:HTMLDivElement|null}){
 const vi=locale==='vi',g=room.game,clock=room.night,paused=room.paused||!connected;
 const role=clock&&g?nightSchedule(g.deck)[clock.slot]:undefined;
 const name=role?roleNames[role][vi?0:1]:'';
 const stage=room.narration?.stage;
 const line=paused?(vi?'Đang chờ kết nối lại.':'Waiting for reconnection.'):g?.phase==='night'?(stage==='intro'?(vi?'Đêm đã xuống. Mọi người hãy nhắm mắt.':'Night falls. Close your eyes.'):stage==='sleep'?(vi?name+', hãy đi ngủ.':name+', go to sleep.'):stage==='action'?(vi?name+', hãy thực hiện nhiệm vụ.':name+', take your action.'):(vi?name+', hãy thức dậy.':name+', wake up.')):g?.phase==='reveal'?(vi?'Hãy xem nhân vật của mình.':'Look at your role.'):g?.phase==='discussion'?(vi?'Trời sáng rồi. Hãy thảo luận.':'The sun rises. Discuss together.'):g?.phase==='vote'?(vi?'Hãy chọn người bạn muốn loại.':'Choose a player to eliminate.'):(vi?'Trận đấu kết thúc.':'The match is over.');
 return <aside className="tlm-narrator" data-phase={g?.phase}>
  {(clock||g?.phase==='discussion')&&<NightCycle locale={locale} paused={paused} clock={clock??undefined} stage={stage} online boardTimerTarget={boardTimerTarget} dawn={g?.phase==='discussion'}/>}
  <div className="moon-narrator-controls"><p role="status">{line}</p><div className="moon-audio-panel">{vi?<RecordedNarrator room={room} paused={paused}/>:<MoonVoiceControls line={line} announcementKey={room.code+':'+room.match+':'+g?.phase+':'+(g?.phase==='night'?(clock?.slot??0)+':'+stage:'')+':'+paused} locale={locale}/>}<MoonAmbience locale={locale} phase={g?.phase==='night'?'night':stage==='dawn'?'dawn':null} paused={paused} action={stage==='action'}/></div></div></aside>;
}
