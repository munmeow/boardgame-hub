import {sharedRoomErrorText} from "../../online/roomErrorText";
import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import type {Language} from "./i18n";
import type {useGemstoneOnline} from "./useGemstoneOnline";

export function GemstoneConnectionNotice({net,lang,inMatch=false,available=true}:{net:ReturnType<typeof useGemstoneOnline>;lang:Language;inMatch?:boolean;available?:boolean}){
 const vi=lang==="vi",replaced=net.error==="Session opened elsewhere";
 return <div className={inMatch?"ad-connection"+(!net.connected?" ad-connection-offline":""):"bgh-room-connection"}>
  <ConnectionStatus language={lang} connected={net.connected} restoring={!!net.room||net.busy} busy={net.busy} available={available} error={net.error} onRetry={net.retry}/>
  {inMatch&&net.connected&&net.room&&<small className="ad-room-code">{net.room.code}</small>}
  {inMatch&&!net.connected&&!replaced&&<small>{vi?"Bot Thường tiếp quản sau 60 giây mất kết nối.":"A Normal Bot takes over after 60 seconds offline."}</small>}
  {replaced&&<button type="button" onClick={()=>window.location.reload()}>{vi?"Về sảnh":"Back to lobby"}</button>}
  {net.error&&!isConnectionNotice(net.error)&&<span className={inMatch?"ad-connection-error":"bgh-room-error"} role="alert">{sharedRoomErrorText(net.error,lang)??net.error}</span>}
 </div>;
}
