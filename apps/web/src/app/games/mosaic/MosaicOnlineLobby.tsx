import {ConfirmButton} from '../../ui/CommonDialogs';
import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import {OnlineLobbyFrame} from "../../online/OnlineLobbyFrame";
import {WaitingRoom} from "../../online/WaitingRoom";
import {readNickname} from "../../PlayerProfile";
import {useState} from "react";
import {RoomEntry,type Visibility} from "../../online/RoomEntry";
import {difficulties,type Difficulty} from "./bot";
import type {useMosaicOnline} from "./useMosaicOnline";
import "../vietnam-rail/rail-online.css";
export function MosaicOnlineLobby({net}:{net:ReturnType<typeof useMosaicOnline>}){
 const [name,setName]=useState(readNickname),[code,setCode]=useState(()=>window.location.hash.split("/")[4]?.toUpperCase()??""),[visibility,setVisibility]=useState<Visibility>("private"),[level,setLevel]=useState<Difficulty>("normal");
 const {room,connected,busy,error,request,publicRooms}=net;
 const disabled=busy||!connected,me=room?.members[room.seat],host=!!me&&room?.host===me.id;
 const canStart=!!room&&room.members.length>=2&&room.members.every(m=>m.connected&&(m.bot||m.ready||m.id===room.host));

 return <OnlineLobbyFrame gameName="Mosaic" themeClass="rail-online" status={<ConnectionStatus connected={connected} restoring={!!room||busy} busy={busy} error={error} onRetry={net.retry}/>} error={isConnectionNotice(error)?undefined:error}>
 {!room?<RoomEntry name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={8} maxSeats={4} connected={connected} disabled={disabled} rooms={publicRooms} turnOptions={[0,30,45,60,90,120]} onCreate={turnSeconds=>request("create",{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>request("join",{code:roomCode,name:name.trim()})}/>:<WaitingRoom code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>request('settings',settings):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={"/games/mosaic/online/"+room.code} maxSeats={4} players={room.members.map(m=>({
   id:m.id,name:m.name,isHost:m.id===room.host,isBot:m.bot,self:m.id===me?.id,connected:m.connected,ready:m.ready||m.id===room.host,
   role:m.bot?(m.level?m.level[0].toUpperCase()+m.level.slice(1)+" Bot":"Bot"):m.id===room.host?"Host":"Player",
   actions:host&&(m.bot||(!m.connected&&m.takeover))&&<button disabled={disabled} onClick={()=>request("remove",{id:m.id})}>Remove</button>,
 }))}><div className="bgh-room-actions">{!host&&<button disabled={disabled||!me} onClick={()=>request("ready",{ready:!me?.ready})}>{me?.ready?"Not ready":"Ready"}</button>}<ConfirmButton disabled={disabled} title="Leave room?" description="You will leave your current seat." confirmLabel="Leave room" onConfirm={()=>request("leave")}>Leave room</ConfirmButton></div>{host&&<><div className="bgh-room-actions"><select aria-label="Bot difficulty" value={level} onChange={e=>setLevel(e.target.value as Difficulty)}>{difficulties.map(l=><option key={l} value={l}>{l[0].toUpperCase()+l.slice(1)}</option>)}</select><button disabled={disabled||room.members.length>=4} onClick={()=>request("bot",{level})}>Add bot</button></div><button disabled={disabled||!canStart} onClick={()=>request("start")}>Start match</button></>}</WaitingRoom>}</OnlineLobbyFrame>
}

