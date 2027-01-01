import {getGame,lobbyPolicyFor} from '@boardgame-hub/game-core';
import {LobbyReadyLeave,LobbyStartButton,LobbyBotControls} from '../../online/LobbyActions';
import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import {OnlineLobbyFrame} from "../../online/OnlineLobbyFrame";
import {WaitingRoom} from "../../online/WaitingRoom";
import {readNickname} from "../../PlayerProfile";
import {useState} from "react";
import {RoomEntry,type Visibility} from "../../online/RoomEntry";
import {difficulties,type Difficulty} from "./bot";
import type {useRailOnline} from "./useRailOnline";
import "./rail-online.css";
export function RailOnlineLobby({net}:{net:ReturnType<typeof useRailOnline>}){
 const [name,setName]=useState(readNickname),[code,setCode]=useState(()=>window.location.hash.split("/")[4]?.toUpperCase()??""),[visibility,setVisibility]=useState<Visibility>("private"),[level,setLevel]=useState<Difficulty>("normal");
 const {room,connected,busy,error,request,publicRooms}=net;
 const disabled=busy||!connected,limits=getGame('rail-and-ticket');
 const {self:me,isHost:host,canStart}=lobbyPolicyFor(room?.members??[],room?.host,room?.members[room.seat]?.id,limits.minPlayers,limits.maxPlayers);

 return <OnlineLobbyFrame gameName="Rail and Ticket" themeClass="rail-online" status={<ConnectionStatus connected={connected} restoring={!!room||busy} busy={busy} error={error} onRetry={net.retry}/>} error={isConnectionNotice(error)?undefined:error}>
 {!room?<RoomEntry name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={8} maxSeats={limits.maxPlayers} connected={connected} disabled={disabled} rooms={publicRooms} turnOptions={[0,30,45,60,90,120]} onCreate={turnSeconds=>request("create",{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>request("join",{code:roomCode,name:name.trim()})}/>:<WaitingRoom code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>request('settings',settings):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={"/games/rail-and-ticket/online/"+room.code} maxSeats={limits.maxPlayers} players={room.members.map(m=>({
   id:m.id,name:m.name,isHost:m.id===room.host,isBot:m.bot,self:m.id===me?.id,connected:m.connected,ready:m.ready||m.id===room.host,
   role:m.bot?(m.level?m.level[0].toUpperCase()+m.level.slice(1)+" Bot":"Bot"):m.id===room.host?"Host":"Player",
   actions:host&&(m.bot||(!m.connected&&m.takeover))&&<button disabled={disabled} onClick={()=>request("remove",{id:m.id})}>Remove</button>,
 }))}><LobbyReadyLeave host={host} self={me} disabled={disabled} onReady={ready=>request('ready',{ready})} onLeave={()=>request('leave')}/>{host&&<><LobbyBotControls levels={difficulties} level={level} onLevel={setLevel} onAdd={()=>request('bot',{level})} disabled={disabled} full={room.members.length>=limits.maxPlayers} /><LobbyStartButton host={host} canStart={canStart} disabled={disabled} onStart={()=>request('start')}/></>}</WaitingRoom>}</OnlineLobbyFrame>
}

