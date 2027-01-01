import {ConnectionStatus} from "../../online/ConnectionStatus";
import {isConnectionNotice} from "../../online/connectionStatusModel";
import type {Language} from "./i18n";
import type {useGemstoneOnline} from "./useGemstoneOnline";

export function GemstoneConnectionNotice({net,lang,inMatch=false,available=true}:{net:ReturnType<typeof useGemstoneOnline>;lang:Language;inMatch?:boolean;available?:boolean}){
 const vi=lang==="vi",replaced=net.error==="Session opened elsewhere";
 const errors:Record<string,string>={"Cannot connect to server":"Không kết nối được máy chủ","Reconnect failed; retrying":"Kết nối lại thất bại, đang thử lại","Request timed out":"Yêu cầu quá thời gian","Not your current turn":"Không phải lượt hiện tại","Room not found":"Không tìm thấy phòng","Room full or started":"Phòng đã đầy hoặc ván đã bắt đầu","Invalid session":"Phiên không còn hợp lệ","Waiting for players":"Đang chờ người chơi","Resume failed":"Không thể khôi phục phiên"};
 return <div className={inMatch?"ad-connection"+(!net.connected?" ad-connection-offline":""):"bgh-room-connection"}>
  <ConnectionStatus language={lang} connected={net.connected} restoring={!!net.room||net.busy} busy={net.busy} available={available} error={net.error} onRetry={net.retry}/>
  {inMatch&&net.connected&&net.room&&<small className="ad-room-code">{net.room.code}</small>}
  {inMatch&&!net.connected&&!replaced&&<small>{vi?"Bot Thường tiếp quản sau 60 giây mất kết nối.":"A Normal Bot takes over after 60 seconds offline."}</small>}
  {replaced&&<button type="button" onClick={()=>window.location.reload()}>{vi?"Về sảnh":"Back to lobby"}</button>}
  {net.error&&!isConnectionNotice(net.error)&&<span className={inMatch?"ad-connection-error":"bgh-room-error"} role="alert">{vi?errors[net.error]??net.error:net.error}</span>}
 </div>;
}
