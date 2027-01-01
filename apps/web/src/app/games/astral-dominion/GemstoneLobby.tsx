import {getGame,lobbyPolicyFor} from '@boardgame-hub/game-core';
import {LobbyReadyLeave,LobbyStartButton,LobbyBotControls} from '../../online/LobbyActions';
import {difficulties,difficultyGuide,difficultyGuideVI,type Difficulty} from "./bot";
import {useState} from "react";
import {RoomEntry,type Visibility} from "../../online/RoomEntry";
import {OnlineLobbyFrame} from "../../online/OnlineLobbyFrame";
import "./gemstone-online.css";
import {WaitingRoom} from "../../online/WaitingRoom";
import {readNickname} from "../../PlayerProfile";
import {gemstoneServerUrl,useGemstoneOnline} from "./useGemstoneOnline";
import {GemstoneConnectionNotice} from "./GemstoneConnectionNotice";
import type {Language} from "./i18n";
export function GemstoneLobby({net,lang,onLanguageChange}:{net:ReturnType<typeof useGemstoneOnline>;lang:Language;onLanguageChange:(language:Language)=>void}){
 const [name,setName]=useState(readNickname),[code,setCode]=useState(()=>window.location.hash.split("/")[4]?.toUpperCase()??""),[visibility,setVisibility]=useState<Visibility>("private"),[level,setLevel]=useState<Difficulty>("normal");
 const {room,connected,busy,request,publicRooms}=net;
 const disabled=busy||!connected,limits=getGame('astral-dominion');
 const {self:me,isHost:host,canStart}=lobbyPolicyFor(room?.members??[],room?.host,room?.members[room.seat]?.id,limits.minPlayers,limits.maxPlayers);
 const vi=lang==="vi";
 const label=(l:Difficulty)=>l[0].toUpperCase()+l.slice(1);
 return <OnlineLobbyFrame gameName="Gemstone Dynasty" themeClass="gemstone-online" language={lang}
 status={<GemstoneConnectionNotice net={net} lang={lang} available={!!gemstoneServerUrl}/>}
 actions={<><button type="button" lang="en" aria-label="English" aria-pressed={lang==="en"} onClick={()=>onLanguageChange("en")}>EN</button><button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={lang==="vi"} onClick={()=>onLanguageChange("vi")}>VI</button></>}>
 {!!gemstoneServerUrl&&<>
 {!room?<RoomEntry language={lang} name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={8} maxSeats={limits.maxPlayers} connected={connected} disabled={disabled} rooms={publicRooms} turnOptions={[0,30,45,60,90,120]} onCreate={turnSeconds=>request("create",{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>request("join",{code:roomCode,name:name.trim()})}/>:<WaitingRoom language={lang} hideEmptyNotice code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>request('settings',settings):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={"/games/gemstone-dynasty/online/"+room.code} maxSeats={limits.maxPlayers} players={room.members.map(m=>({id:m.id,name:m.name,isHost:m.id===room.host,isBot:m.bot,self:m.id===me?.id,connected:m.connected,ready:m.ready||m.id===room.host,role:m.bot?label(m.level??"normal")+" Bot":m.id===room.host?(vi?"Chủ phòng":"Host"):(vi?"Người chơi":"Player"),actions:host&&(m.bot||!m.connected&&m.takeover)&&<button disabled={disabled} onClick={()=>request("remove",{id:m.id})}>{vi?"Xóa":"Remove"}</button>}))}>
 <LobbyReadyLeave host={host} self={me} disabled={disabled} language={lang} onReady={ready=>request('ready',{ready})} onLeave={()=>request('leave')}/>
 {host&&<><LobbyBotControls levels={difficulties} level={level} onLevel={setLevel} onAdd={()=>request('bot',{level})} disabled={disabled} full={room.members.length>=limits.maxPlayers} language={lang} hint={(vi?difficultyGuideVI:difficultyGuide)[level]} label={label}/><LobbyStartButton host={host} canStart={canStart} disabled={disabled} language={lang} onStart={()=>request('start')}/></>}
 </WaitingRoom>}</>}</OnlineLobbyFrame>;
}

