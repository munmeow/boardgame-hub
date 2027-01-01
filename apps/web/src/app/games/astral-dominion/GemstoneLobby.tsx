import {ConfirmButton} from '../../ui/CommonDialogs';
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
 const disabled=busy||!connected,me=room?.members[room.seat],host=me?.id===room?.host;
 const canStart=!!room&&room.members.length>=2&&room.members.every(m=>m.connected&&(m.bot||m.ready||m.id===room.host));
 const vi=lang==="vi";
 const label=(l:Difficulty)=>l[0].toUpperCase()+l.slice(1);
 return <OnlineLobbyFrame gameName="Gemstone Dynasty" themeClass="gemstone-online" language={lang}
 status={<GemstoneConnectionNotice net={net} lang={lang} available={!!gemstoneServerUrl}/>}
 actions={<><button type="button" lang="en" aria-label="English" aria-pressed={lang==="en"} onClick={()=>onLanguageChange("en")}>EN</button><button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={lang==="vi"} onClick={()=>onLanguageChange("vi")}>VI</button></>}>
 {!!gemstoneServerUrl&&<>
 {!room?<RoomEntry language={lang} name={name} onName={setName} code={code} onCode={setCode} visibility={visibility} onVisibility={setVisibility} codeLength={8} maxSeats={4} connected={connected} disabled={disabled} rooms={publicRooms} turnOptions={[0,30,45,60,90,120]} onCreate={turnSeconds=>request("create",{name:name.trim(),visibility,turnSeconds})} onJoin={roomCode=>request("join",{code:roomCode,name:name.trim()})}/>:<WaitingRoom language={lang} hideEmptyNotice code={room.code} roomName={room.roomName} settingsDisabled={disabled} onSettings={host?settings=>request('settings',settings):undefined} visibility={room.visibility} turnSeconds={room.turnSeconds} invitePath={"/games/gemstone-dynasty/online/"+room.code} maxSeats={4} players={room.members.map(m=>({id:m.id,name:m.name,isHost:m.id===room.host,isBot:m.bot,self:m.id===me?.id,connected:m.connected,ready:m.ready||m.id===room.host,role:m.bot?label(m.level??"normal")+" Bot":m.id===room.host?(vi?"Chủ phòng":"Host"):(vi?"Người chơi":"Player"),actions:host&&(m.bot||!m.connected&&m.takeover)&&<button disabled={disabled} onClick={()=>request("remove",{id:m.id})}>{vi?"Xóa":"Remove"}</button>}))}>
 <div className="bgh-room-actions">{!host&&<button disabled={disabled||!me} onClick={()=>request("ready",{ready:!me?.ready})}>{me?.ready?(vi?"Hủy sẵn sàng":"Not ready"):(vi?"Sẵn sàng":"Ready")}</button>}<ConfirmButton language={lang} disabled={disabled} title={vi?"Rời phòng?":"Leave room?"} description={vi?"Bạn sẽ rời ghế hiện tại.":"You will leave your current seat."} confirmLabel={vi?"Rời phòng":"Leave room"} onConfirm={()=>request("leave")}>{vi?"Rời phòng":"Leave room"}</ConfirmButton></div>
 {host&&<><div className="bgh-room-actions"><select aria-label={vi?"Độ khó bot":"Bot difficulty"} title={(vi?difficultyGuideVI:difficultyGuide)[level]} value={level} onChange={e=>setLevel(e.target.value as Difficulty)}>{difficulties.map(l=><option key={l} value={l}>{label(l)}</option>)}</select><button disabled={disabled||room.members.length>=4} onClick={()=>request("bot",{level})}>{vi?"Thêm bot":"Add bot"}</button></div><button disabled={disabled||!canStart} onClick={()=>request("start")}>{vi?"Bắt đầu":"Start match"}</button></>}
 </WaitingRoom>}</>}</OnlineLobbyFrame>;
}

