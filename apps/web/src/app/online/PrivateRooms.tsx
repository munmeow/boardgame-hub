import {TURN_SECONDS,lobbyPolicyFor} from '@boardgame-hub/game-core';
import {LobbyReadyLeave,LobbyStartButton,LobbyBotControls,LobbyReadinessNotice} from './LobbyActions';
import {ConfirmButton} from '../ui/CommonDialogs';
import {ConnectionStatus} from "./ConnectionStatus";
import {isConnectionNotice} from "./connectionStatusModel";
import {useRoomConnection} from "./useRoomConnection";
import {WaitingRoom} from "./WaitingRoom";
import {useLobbyEntry} from "./lobbyEntry";
import {OnlineLobbyFrame} from "./OnlineLobbyFrame";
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
  const net=useRoomConnection<Room>('abyss',true,undefined,{refreshEqualRevision:true});
  const {room,memberId,connected,busy,error,publicRooms,retry:retryConnection,request:send}=net;
  const {game:limits,name,setName,code,setCode,visibility,setVisibility,codeLength,invitePath}=useLobbyEntry('abyss-relay');
  const [difficulty,setDifficulty]=useState<Difficulty>('normal');
  const {self:me,isHost:host,canStart,enough,withinCapacity,ready}=lobbyPolicyFor((room?.members??[]).map(m=>({...m,bot:m.isBot})),room?.hostId,memberId,limits.minPlayers,limits.maxPlayers);
  const disabled=busy||!connected;

  function gameAction(action: GameAction, duration?: number) {
    if(!room) return;
    const safeAction=action.type==='ROLL_DICE'?{type:'ROLL_DICE'}:action;
    void send('action',{code:room.code,match:room.match,revision:room.revision,action:safeAction,duration});
  }
  if(room?.state) return <OnlineGame room={room} memberId={memberId} connected={connected} busy={busy} error={error} onRetry={retryConnection} onAction={gameAction} onRestart={()=>{if(host)void send('reset',{code:room.code});}} onRematch={()=>{if(host)void send('rematch',{code:room.code});}} />;
  return <OnlineLobbyFrame gameName={limits.name} status={<ConnectionStatus connected={connected} restoring={!!room||!!net.savedSessionCode} busy={busy} error={error} onRetry={retryConnection}/>} error={isConnectionNotice(error)?undefined:error}>
    {!room ? <RoomEntry name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={codeLength} maxSeats={limits.maxPlayers} connected={connected} disabled={disabled||!!net.savedSessionCode} rooms={publicRooms} turnOptions={TURN_SECONDS} onCreate={turnSeconds=>void send('create',{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>void send('join',{code:roomCode,name:name.trim()})}/> : <WaitingRoom code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>void send('settings',{code:room.code,...settings}):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={invitePath(room.code)} maxSeats={limits.maxPlayers} players={room.members.map(m=>({
   id:m.id,name:m.name,isHost:m.id===room.hostId,isBot:m.isBot,self:m.id===memberId,connected:m.connected,ready:m.ready,
   role:m.isBot?(m.difficulty?BOT_LABELS[m.difficulty]:"Bot"):m.id===room.hostId?"Host":"Player",
   actions:<>{host&&m.isBot&&!room.state&&<button disabled={disabled} onClick={()=>void send("remove",{code:room.code,id:m.id})}>Remove</button>}{host&&!m.isBot&&m.id!==memberId&&!room.state&&<ConfirmButton className="bgh-kick-button" disabled={disabled} title={`Kick ${m.name}?`} description="This player will be removed from the room." confirmLabel="Kick" onConfirm={()=>void send("remove",{code:room.code,id:m.id})}>Kick</ConfirmButton>}</>,
 }))}>
    {<> <LobbyReadyLeave host={host} self={me} disabled={disabled} onReady={ready=>void send('ready',{code:room.code,ready})} onLeave={()=>void send('leave',{code:room.code})}/>{host&&<><LobbyBotControls levels={['easy','normal','hard','expert'] as const} level={difficulty} onLevel={setDifficulty} label={l=>l==='expert'?'Expert (assisted dice)':l[0].toUpperCase()+l.slice(1)} disabled={disabled} full={room.members.length>=limits.maxPlayers} onAdd={()=>void send('bot',{code:room.code,level:difficulty})}/><LobbyStartButton host={host} canStart={canStart} disabled={disabled} onStart={()=>void send('start',{code:room.code})}/></>}</>}
    <LobbyReadinessNotice host={host} connected={connected} busy={busy} enough={enough} withinCapacity={withinCapacity} ready={ready} minSeats={limits.minPlayers}/>
    </WaitingRoom>}
  </OnlineLobbyFrame>;
}

