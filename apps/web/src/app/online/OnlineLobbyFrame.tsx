import {TURN_SECONDS,lobbyPolicyFor,type GameId,type Visibility} from '@boardgame-hub/game-core';
import {useState} from 'react';
import {useLobbyEntry} from './lobbyEntry';
import {RoomEntry,type PublicRoom} from './RoomEntry';
import {WaitingRoom} from './WaitingRoom';
import {LobbyBotControls,LobbyReadyLeave,LobbyStartButton,LobbyReadinessNotice} from './LobbyActions';
import {RoomNotice} from '../ui/CommonDialogs';
import type {ReactNode} from "react";
import "./rooms.css";

type Props={
 gameName:string;
 themeClass?:string;
 language?:"en"|"vi";
 status:ReactNode;
 actions?:ReactNode;
 error?:ReactNode;
 children:ReactNode;
};

/** Shared online entry and waiting-room shell. Game themes may change colors,
 * but the heading, status, width, card grid and responsive spacing stay common. */
export function OnlineLobbyFrame({gameName,themeClass,language="en",status,actions,error,children}:Props){
 const vi=language==="vi";
 return <main className={["bgh-rooms",themeClass].filter(Boolean).join(" ")} lang={language}>
  <header className="bgh-room-heading">
   <div className="bgh-room-heading-line"><div>
    <p className="bgh-eyebrow">{gameName.toUpperCase()} · {vi?"TRỰC TUYẾN":"ONLINE"}</p>
    <h1>{vi?"Phòng trực tuyến":"Online rooms"}</h1>
   </div>{actions&&<div className="bgh-room-heading-actions">{actions}</div>}</div>
   {status}
  </header>
  {error&&<RoomNotice language={language}>{error}</RoomNotice>}
  {children}
 </main>;
}

type SeatMember<L extends string>={id:string;name:string;bot?:boolean;level?:L;ready:boolean;connected:boolean;takeover?:boolean};
type SeatLobby<L extends string>={code:string;roomName?:string;visibility:Visibility;turnSeconds?:number;host:string;seat:number;members:SeatMember<L>[]};
type SeatLobbyConnection<L extends string>={room:SeatLobby<L>|null;connected:boolean;busy:boolean;publicRooms:PublicRoom[];request:(event:string,data?:Record<string,unknown>)=>void};

/** Reuse the existing room UI for canonical seated games; caller owns theme and status. */
export function SeatLobbyContent<L extends string>({gameId,net,levels,defaultLevel,language='en',hint,label,fallbackBotLevel,hideEmptyNotice=false}:{
 gameId:GameId;net:SeatLobbyConnection<L>;levels:readonly L[];defaultLevel:L;language?:'en'|'vi';hint?:(level:L)=>string;label?:(level:L)=>string;fallbackBotLevel?:L;hideEmptyNotice?:boolean;
}){
 const entry=useLobbyEntry(gameId),limits=entry.game;
 const [level,setLevel]=useState<L>(defaultLevel);
 const {room,connected,busy,request,publicRooms}=net,disabled=busy||!connected,vi=language==='vi';
 const {self:me,isHost:host,canStart,enough,withinCapacity,ready}=lobbyPolicyFor(room?.members??[],room?.host,room?.members[room.seat]?.id,limits.minPlayers,limits.maxPlayers);
 const levelName=(value:L)=>label?.(value)??value[0].toUpperCase()+value.slice(1);
 if(!room)return <RoomEntry language={language} name={entry.name} onName={entry.setName} code={entry.code} onCode={entry.setCode} visibility={entry.visibility} onVisibility={entry.setVisibility} codeLength={entry.codeLength} maxSeats={limits.maxPlayers} connected={connected} disabled={disabled} rooms={publicRooms} turnOptions={TURN_SECONDS} onCreate={turnSeconds=>request('create',{name:entry.name.trim(),visibility:entry.visibility,turnSeconds})} onJoin={code=>request('join',{code,name:entry.name.trim()})}/>;
 return <WaitingRoom language={language} hideEmptyNotice={hideEmptyNotice} code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>request('settings',settings):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={entry.invitePath(room.code)} maxSeats={limits.maxPlayers} players={room.members.map(m=>{
  const botLevel=m.level??fallbackBotLevel;
  return {id:m.id,name:m.name,isHost:m.id===room.host,isBot:m.bot,self:m.id===me?.id,connected:m.connected,ready:m.ready||m.id===room.host,
   role:m.bot?(botLevel?levelName(botLevel)+' Bot':'Bot'):m.id===room.host?(vi?'Chủ phòng':'Host'):(vi?'Người chơi':'Player'),
   actions:host&&(m.bot||(!m.connected&&m.takeover))&&<button disabled={disabled} onClick={()=>request('remove',{id:m.id})}>{vi?'Xóa':'Remove'}</button>};
 })}>
  <LobbyReadyLeave host={host} self={me} disabled={disabled} language={language} onReady={ready=>request('ready',{ready})} onLeave={()=>request('leave')}/>
  {host&&<><LobbyBotControls levels={levels} level={level} onLevel={setLevel} onAdd={()=>request('bot',{level})} disabled={disabled} full={room.members.length>=limits.maxPlayers} language={language} hint={hint?.(level)} label={label}/><LobbyStartButton host={host} canStart={canStart} disabled={disabled} language={language} onStart={()=>request('start')}/></>}
 <LobbyReadinessNotice host={host} connected={connected} busy={busy} enough={enough} withinCapacity={withinCapacity} ready={ready} minSeats={limits.minPlayers} language={language}/>
 </WaitingRoom>;
}
