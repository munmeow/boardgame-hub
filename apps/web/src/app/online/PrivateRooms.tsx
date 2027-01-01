import {getGame,lobbyPolicyFor} from '@boardgame-hub/game-core';
import {LobbyReadyLeave,LobbyStartButton,LobbyBotControls} from './LobbyActions';
import {ConfirmButton,RoomNotice} from '../ui/CommonDialogs';
import {ConnectionStatus} from "./ConnectionStatus";
import {isConnectionNotice} from "./connectionStatusModel";
import {useRoomConnection} from "./useRoomConnection";
import {WaitingRoom} from "./WaitingRoom";
import {readNickname} from "../PlayerProfile";
import {useState} from 'react';
import './rooms.css';
import { RoomEntry } from './RoomEntry';
import OnlineGame, { type OnlineRoom } from './OnlineGame';
import type { GameAction } from '@boardgame-hub/abyss-relay/engine/actions';

type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';
type Member = { id: string; name: string; ready: boolean; connected: boolean; isBot: boolean; difficulty?: Difficulty; playerId: string | null };
type Room = Omit<OnlineRoom, 'members'> & { members: Member[]; roomName?:string };
const BOT_LABELS: Record<Difficulty, string> = {easy:'Easy Bot',normal:'Normal Bot',hard:'Hard Bot',expert:'Expert Bot'};
export default function PrivateRooms() {
  const net=useRoomConnection<Room&{match:number;revision:number}>('abyss',true);
  const {room,memberId,connected,busy,error,publicRooms,retry:retryConnection,request:send}=net;
  const [name,setName]=useState(readNickname);
  const [code,setCode]=useState(()=>window.location.hash.split('/')[2]||'');
  const [difficulty,setDifficulty]=useState<Difficulty>('normal');
  const [visibility,setVisibility]=useState<'private'|'public'>('private');
  const limits=getGame('abyss-relay');
  const {self:me,isHost:host,canStart}=lobbyPolicyFor((room?.members??[]).map(m=>({...m,bot:m.isBot})),room?.hostId,memberId,limits.minPlayers,limits.maxPlayers);
  const disabled=busy||!connected;

  function gameAction(action: GameAction, duration?: number) {
    if(!room) return;
    const safeAction=action.type==='ROLL_DICE'?{type:'ROLL_DICE'}:action;
    void send('action',{code:room.code,version:room.version,action:safeAction,duration});
  }
  if(room?.state) return <OnlineGame room={room} memberId={memberId} connected={connected} busy={busy} error={error} onRetry={retryConnection} onAction={gameAction} onRestart={()=>{if(host)void send('reset',{code:room.code});}} onRematch={()=>{if(host)void send('rematch',{code:room.code});}} />;
  return <main className="bgh-rooms"><header className="bgh-room-heading"><p className="bgh-eyebrow">ABYSS RELAY · ONLINE</p><h1>Online rooms</h1><ConnectionStatus connected={connected} restoring={!!room||!!net.savedSessionCode} busy={busy} error={error} onRetry={retryConnection}/></header>
    {error && !isConnectionNotice(error) && <RoomNotice>{error}</RoomNotice>}
    {!room ? <RoomEntry name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={6} connected={connected} disabled={disabled||!!net.savedSessionCode} rooms={publicRooms} turnOptions={[0,30,45,60,90,120]} onCreate={turnSeconds=>void send('create',{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>void send('join',{code:roomCode,name:name.trim()})}/> : <WaitingRoom code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>void send('settings',{code:room.code,...settings}):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={"/rooms/"+room.code} maxSeats={limits.maxPlayers} players={room.members.map(m=>({
   id:m.id,name:m.name,isHost:m.id===room.hostId,isBot:m.isBot,self:m.id===memberId,connected:m.connected,ready:m.ready,
   role:m.isBot?(m.difficulty?BOT_LABELS[m.difficulty]:"Bot"):m.id===room.hostId?"Host":"Player",
   actions:<>{host&&m.isBot&&!room.state&&<button disabled={disabled} onClick={()=>void send("bot:remove",{code:room.code,id:m.id})}>Remove</button>}{host&&!m.isBot&&m.id!==memberId&&!room.state&&<ConfirmButton className="bgh-kick-button" disabled={disabled} title={`Kick ${m.name}?`} description="This player will be removed from the room." confirmLabel="Kick" onConfirm={()=>void send("kick",{code:room.code,id:m.id})}>Kick</ConfirmButton>}</>,
 }))}>
    {<> <LobbyReadyLeave host={host} self={me} disabled={disabled} onReady={ready=>void send('ready',{code:room.code,ready})} onLeave={()=>void send('leave',{code:room.code})}/>{host&&<><LobbyBotControls levels={['easy','normal','hard','expert'] as const} level={difficulty} onLevel={setDifficulty} label={l=>l==='expert'?'Expert (assisted dice)':l[0].toUpperCase()+l.slice(1)} disabled={disabled} full={room.members.length>=limits.maxPlayers} onAdd={()=>void send('bot:add',{code:room.code,difficulty})}/><LobbyStartButton host={host} canStart={canStart} disabled={disabled} onStart={()=>void send('start',{code:room.code})}/></>}</>}
    </WaitingRoom>}
  </main>;
}

