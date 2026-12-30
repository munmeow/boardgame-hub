import {useState} from "react";
import {RoomEntry,type Visibility} from "../../online/RoomEntry";
import {WaitingRoom} from "../../online/WaitingRoom";
import {readNickname} from "../../PlayerProfile";
import {gemstoneServerUrl,useGemstoneOnline} from "./useGemstoneOnline";
import type {Language} from "./i18n";
export function GemstoneLobby({net,lang}:{net:ReturnType<typeof useGemstoneOnline>;lang:Language}){
 const [name,setName]=useState(readNickname),[code,setCode]=useState(()=>window.location.hash.split("/")[4]?.toUpperCase()??""),[visibility,setVisibility]=useState<Visibility>("private");
 const {room,connected,busy,error,request,publicRooms}=net;
 const disabled=busy||!connected,me=room?.members[room.seat],host=me?.id===room?.host;
 const canStart=!!room&&room.members.length>=2&&room.members.every(m=>m.connected&&(m.ready||m.id===room.host));
 const vi=lang==="vi";
 return <section className="bgh-rooms ad-online-lobby"><h2>{vi?"Phòng trực tuyến":"Online rooms"}</h2>
 {!gemstoneServerUrl?<p role="status">{vi?"Máy chủ Preview chưa được cấu hình.":"Preview game server is not configured."}</p>:<>
 <span className="bgh-status">{connected?(vi?"Đã kết nối":"Connected"):(vi?"Đang kết nối":"Connecting / offline")}</span>
 {error&&<p role="alert" className="bgh-room-error">{error}</p>}
 {!room?<RoomEntry name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={8} maxSeats={4} connected={connected} disabled={disabled} rooms={publicRooms} onCreate={()=>request("create",{name:name.trim(),visibility})} onJoin={roomCode=>request("join",{code:roomCode,name:name.trim()})}/>:<WaitingRoom code={room.code} visibility={room.visibility} invitePath={"/games/gemstone-dynasty/online/"+room.code} maxSeats={4} players={room.members.map(m=>({id:m.id,name:m.name,self:m.id===me?.id,connected:m.connected,ready:m.ready||m.id===room.host,role:m.id===room.host?(vi?"Chủ phòng":"Host"):(vi?"Người chơi":"Player"),actions:host&&!m.connected&&m.takeover&&<button disabled={disabled} onClick={()=>request("remove",{id:m.id})}>{vi?"Xóa":"Remove"}</button>}))}>
 <div className="bgh-room-actions"><button disabled={disabled||!me} onClick={()=>request("ready",{ready:!me?.ready})}>{me?.ready?(vi?"Chưa sẵn sàng":"Not ready"):(vi?"Sẵn sàng":"Ready")}</button><button disabled={disabled} onClick={()=>request("leave")}>{vi?"Rời phòng":"Leave room"}</button></div>
 {host&&<button disabled={disabled||!canStart} onClick={()=>request("start")}>{vi?"Bắt đầu":"Start match"}</button>}
 </WaitingRoom>}</>}</section>;
}
