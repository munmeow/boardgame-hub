import {ConfirmButton} from '../../ui/CommonDialogs';
import {useEffect,useState} from 'react';
import {defaultOnlineDeck,inventory,validateOnlineDeck,canEditOnlineDeck} from '@boardgame-hub/the-last-moon';
import {RoomEntry,type Visibility} from '../../online/RoomEntry';
import {OnlineLobbyFrame} from '../../online/OnlineLobbyFrame';
import {readNickname} from '../../PlayerProfile';
import {RoomStatus,SeatStatus} from './RoomStatus';
import './moon-online.css';
import {WaitingRoom} from '../../online/WaitingRoom';
import {useRoomConnection} from '../../online/useRoomConnection';
import {RoleCard,roleNames,type Role,type MoonLocale} from './RoleCard';
export type MoonView={viewer:string;phase:string;players:{id:string;name:string}[];deck:Role[];originalRole:Role;observations:{position:number;role:Role}[];canAct:boolean;visiblePeers:number[];canPeekCenter:boolean;ownVote:number|null;discussionReady?:number;originalRoles?:Role[];finalRoles?:Role[];votes?:(number|null)[];eliminated?:number[];winners?:number[];swaps?:number[][]};
export type MoonRoom={night?:{slot:number;total:number;remainingMs:number;running?:boolean;timeline?:{elapsedMs:number;totalMs:number;stageRemainingMs:number}}|null;narration?:{stage:"intro"|"wake"|"action"|"sleep"|"dawn";clip:string|null;durationMs:number;remainingMs:number}|null;code:string;roomName?:string;visibility?:Visibility;match:number;revision:number;host:string;self:string;deck:Role[]|null;paused:boolean;canAddBot?:boolean;members:{id:string;name:string;ready:boolean;connected:boolean;takeover:boolean;bot?:boolean;personality?:string|null}[];chat?:{id:string;sender:string;text:string;clientId?:string;bot?:boolean;translations?:{vi:string;en:string}}[];game:null|MoonView};
type Connection=ReturnType<typeof useMoonConnection>;
export function useMoonConnection(){return useRoomConnection<MoonRoom>('the-last-moon',true);}
const roles=Object.keys(inventory) as Role[];
const occurrences=(deck:readonly Role[],role:Role)=>deck.filter(r=>r===role).length;
const sameDeck=(a:readonly Role[],b:readonly Role[])=>a.length===b.length&&roles.every(r=>occurrences(a,r)===occurrences(b,r));

export function MoonLobby({connection,locale='vi',inviteCode='',onLocaleChange}:{connection:Connection;locale?:MoonLocale;inviteCode?:string;onLocaleChange:(locale:MoonLocale)=>void}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const [name,setName]=useState(readNickname),[code,setCode]=useState(inviteCode),[visibility,setVisibility]=useState<Visibility>('private');
 useEffect(()=>{setCode(inviteCode.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6));},[inviteCode]);
 const {room,connected,busy,request,error,publicRooms}=connection;
 const disabled=!connected||busy;
 const sessionReplaced=error==='Session opened elsewhere';
 return <OnlineLobbyFrame gameName="The Last Moon" themeClass="moon-online" language={locale}
  status={<RoomStatus connection={connection} locale={locale} showSeats={false}/>}
  actions={<><button type="button" lang="en" aria-label="English" aria-pressed={!vi} onClick={()=>onLocaleChange('en')}>EN</button><button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={vi} onClick={()=>onLocaleChange('vi')}>VI</button></>}>
  {sessionReplaced?null:!room?<RoomEntry language={locale} name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={6} maxSeats={10} connected={connected} disabled={disabled} rooms={publicRooms} onCreate={()=>request('create',{name:name.trim(),visibility})} onJoin={roomCode=>request('join',{name:name.trim(),code:roomCode})} extra={<p className="moon-entry-note">{t('3–10 người chơi · Chia sẻ mã phòng hoặc liên kết mời với bạn bè.','3–10 players · Share a room code or invite link with friends.')}</p>}/>:<MoonWaiting key={room.code+':'+room.members.map(m=>m.id).sort().join(',')+':'+(room.deck?.join(',')??'default')} room={room} connection={connection} locale={locale}/>}
 </OnlineLobbyFrame>;
}
function DeckGrid({deck,editing=false,disabled=false,playerCount,locale,onChange}:{deck:readonly Role[];editing?:boolean;disabled?:boolean;playerCount:number;locale:MoonLocale;onChange?:(deck:Role[])=>void}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 return <div className="moon-deck-grid">{roles.filter(role=>editing||occurrences(deck,role)>0).map(role=>{
  const count=occurrences(deck,role);
  return <article key={role} className="moon-deck-item" data-count={count}>
   <RoleCard role={role} locale={locale}/>
   <div className="moon-count">
    {editing&&<button type="button" className="moon-secondary" disabled={disabled||!canEditOnlineDeck(playerCount,deck,role,-1)} aria-label={t('Bớt ','Remove ')+roleNames[role][vi?0:1]} onClick={()=>{const index=deck.indexOf(role);onChange?.(deck.filter((_,i)=>i!==index));}}>−</button>}
    <strong aria-label={roleNames[role][vi?0:1]+': '+count}>{editing?count:'×'+count}</strong>
    {editing&&<button type="button" className="moon-secondary" disabled={disabled||!canEditOnlineDeck(playerCount,deck,role,1)} aria-label={t('Thêm ','Add ')+roleNames[role][vi?0:1]} onClick={()=>onChange?.([...deck,role])}>+</button>}
   </div>
  </article>;
 })}</div>;
}
function MoonWaiting({room,connection,locale}:{room:MoonRoom;connection:Connection;locale:MoonLocale}){
 const vi=locale==='vi',t=(a:string,b:string)=>vi?a:b;
 const {connected,busy,request}=connection,disabled=!connected||busy;
 const me=room.members.find(m=>m.id===room.self),host=room.host===room.self;
 const enough=room.members.length>=3,playerCount=Math.max(3,room.members.length),target=playerCount+3;
 const preset=defaultOnlineDeck(playerCount),applied=room.deck??preset,custom=!sameDeck(applied,preset);
 const [draft,setDraft]=useState<Role[]|null>(null);
 const editing=host&&draft!==null,shown=host&&draft!==null?draft:applied;
 const valid=enough&&validateOnlineDeck(playerCount,shown);
 const ready=room.members.every(m=>m.connected&&(m.bot||m.ready||m.id===room.host));
 const changed=editing&&!sameDeck(shown,applied);
 const canStart=!disabled&&host&&valid&&ready&&!changed;
 const hint=!enough?t('Cần ít nhất 3 người chơi.','At least 3 players are required.'):changed?t('Áp dụng hoặc hủy bộ bài đang chỉnh sửa.','Apply or discard the deck changes.'):!valid?t('Bộ bài chưa hợp lệ.','The deck is invalid.'):!ready?t('Đang chờ người chơi còn lại sẵn sàng.','Waiting for the other players to be ready.'):host?t('Có thể bắt đầu trận đấu.','Ready to start the match.'):t('Đang chờ chủ phòng bắt đầu.','Waiting for the host to start.');
 const errors=editing?[
   shown.length!==target?t('Cần đủ '+target+' lá bài.','Select exactly '+target+' cards.'):null,
   !occurrences(shown,'werewolf')?t('Cần ít nhất 1 Ma sói.','Include at least 1 Werewolf.'):null,
   occurrences(shown,'mason')===1?t('Hội kín phải có đủ 2 lá hoặc bỏ cả hai.','Masons must appear as a pair or not at all.'):null,
   occurrences(shown,'insomniac')&&!occurrences(shown,'robber')&&!occurrences(shown,'troublemaker')?t('Kẻ mất ngủ cần Kẻ trộm hoặc Kẻ gây rối.','Insomniac requires Robber or Troublemaker.'):null,
   playerCount===4&&shown.length===target&&!valid?t('Chỉ chấp nhận Classic, More Bluffing hoặc Solo-Wolf.','Only Classic, More Bluffing or Solo-Wolf is supported.'):null,
 ].filter(Boolean):[];
 return <div className="moon-waiting-layout">
  <WaitingRoom language={locale} hideEmptyNotice code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>request('settings',settings):undefined} visibility={room.visibility??'private'} invitePath={'/games/the-last-moon/online/'+room.code} maxSeats={10}
   players={room.members.map(m=>({...m,isHost:m.id===room.host,isBot:!!m.bot,self:m.id===room.self,role:m.id===room.host?t('Chủ phòng','Host'):m.bot?'Normal Bot':t('Người chơi','Player'),actions:host&&(m.bot||m.takeover&&!m.connected)?<button type="button" className="bgh-kick-button" disabled={disabled} onClick={()=>request('remove',{id:m.id})}>{m.bot?t('Xóa bot','Remove bot'):t('Xóa ghế','Remove seat')}</button>:undefined}))}>
   <SeatStatus room={room} locale={locale}/>
   {host&&room.canAddBot&&<button type="button" className="moon-secondary" disabled={disabled} onClick={()=>request('bot',{level:'normal'})}>{t('Thêm bot AI','Add AI bot')}</button>}
   <div className="bgh-room-actions moon-ready-actions">
    {!host&&<button type="button" className={me?.ready?'moon-secondary':'moon-primary'} disabled={disabled||!me} onClick={()=>request('ready',{ready:!me?.ready})}>{me?.ready?t('Hủy sẵn sàng','Not ready'):t('Sẵn sàng','Ready')}</button>}
    <ConfirmButton language={locale} className="moon-danger" disabled={disabled} title={t('Rời phòng?','Leave room?')} description={t('Bạn sẽ rời ghế hiện tại.','You will leave your current seat.')} confirmLabel={t('Rời phòng','Leave room')} onConfirm={()=>request('leave')}>{t('Rời phòng','Leave room')}</ConfirmButton>
   </div>
   {host&&<><button type="button" className="moon-primary moon-start" disabled={!canStart} onClick={()=>request('start')}>{t('Bắt đầu trận đấu','Start match')}</button><p role="status" className="moon-start-hint">{hint}</p></>}
  </WaitingRoom>
  <section className="bgh-room-card moon-deck-panel" aria-label={t('Bộ nhân vật','Role deck')}>
   <header className="moon-deck-heading"><div><h2>{t('Bộ nhân vật','Role deck')}</h2><small>{editing?t('Bản chỉnh sửa chưa áp dụng','Unsaved deck changes'):custom?t('Bộ tùy chỉnh','Custom deck'):t('Bộ mặc định','Default deck')}</small></div><strong className="moon-deck-size" data-valid={valid} aria-live="polite">{shown.length}/{target}</strong></header>
   {!enough&&<p className="moon-entry-note">{t('Xem trước bộ bài cố định cho 3 người. Tùy chỉnh từ 4 người.','Preview of the fixed three-player deck. Editing unlocks at four players.')}</p>}
   {host&&<div className="moon-deck-tabs">
    <button type="button" className="moon-secondary" disabled={disabled||!enough} aria-pressed={!editing&&!custom} onClick={()=>{if(!custom){setDraft(null);return;}setDraft([...preset]);}}>{t('Mặc định','Default')}</button>
    <button type="button" className="moon-secondary" disabled={disabled||!enough} aria-pressed={editing||custom} onClick={()=>setDraft(d=>d??[...applied])}>{t('Tùy chỉnh','Custom')}</button>
   </div>}
   <DeckGrid deck={shown} editing={editing} disabled={disabled} playerCount={playerCount} locale={locale} onChange={setDraft}/>
   {editing&&<><div className="moon-deck-validation" aria-live="polite">{errors.length>0?<ul>{errors.map(e=><li key={e}>{e}</li>)}</ul>:valid?<p>{playerCount===3?t('Bộ bài 3 người cố định.','Fixed three-player deck.'):t('Bộ bài hợp lệ.','Deck is valid.')}</p>:<p>{t('Bộ bài không hợp lệ.','Invalid deck.')}</p>}</div>
    <div className="bgh-room-actions moon-deck-actions">
     <button type="button" className="moon-secondary" disabled={disabled} onClick={()=>setDraft(null)}>{t('Hủy chỉnh sửa','Cancel')}</button>
     <button type="button" className="moon-secondary" disabled={disabled} onClick={()=>setDraft([...preset])}>{t('Khôi phục mặc định','Reset default')}</button>
     <button type="button" className="moon-primary" disabled={disabled||!valid||!changed} onClick={()=>request('configure',{deck:shown})}>{t('Áp dụng','Apply')}</button>
    </div></>}
   {!editing&&<p className="moon-entry-note">{t('Số lá bài = số người chơi + 3 lá ở giữa.','Deck size = players + 3 center cards.')}</p>}
  </section>
 </div>;
}

