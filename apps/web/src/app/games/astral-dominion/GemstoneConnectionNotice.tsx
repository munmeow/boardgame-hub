import type {Language} from "./i18n";
import type {useGemstoneOnline} from "./useGemstoneOnline";

export function GemstoneConnectionNotice({net,lang,inMatch=false}:{net:ReturnType<typeof useGemstoneOnline>;lang:Language;inMatch?:boolean}){
 const vi=lang==="vi",replaced=net.error==="Session opened elsewhere";
 const recovering=!net.connected&&net.busy;
 const transportRetry=!net.connected&&net.error==="Cannot connect to server";
 if(inMatch&&net.connected&&!net.error)return <small className="ad-room-code" role="status">{net.room?.code}{net.busy?" · …":""}</small>;
 const message=replaced?(vi?"Phiên đã mở ở nơi khác":"Session opened elsewhere"):recovering?(vi?"Đang khôi phục phiên chơi…":"Restoring your session…"):net.connected?(vi?"Đã kết nối":"Connected"):(vi?"Đang kết nối tự động…":"Connecting automatically…");
 const errors:Record<string,string>={"Cannot connect to server":"Không kết nối được máy chủ","Reconnect failed; retrying":"Kết nối lại thất bại, đang thử lại","Request timed out":"Yêu cầu quá thời gian","Not your current turn":"Không phải lượt hiện tại","Room not found":"Không tìm thấy phòng","Room full or started":"Phòng đã đầy hoặc ván đã bắt đầu","Invalid session":"Phiên không còn hợp lệ","Waiting for players":"Đang chờ người chơi","Resume failed":"Không thể khôi phục phiên"};
 return <div className={inMatch?"ad-connection"+(!net.connected?" ad-connection-offline":""):"bgh-room-connection"}>
  <span role="status" className={inMatch?"ad-connection-message":"bgh-status"}>{message}{inMatch&&!net.connected&&!replaced&&<small>{vi?" Bot Thường tiếp quản sau 60 giây; kết nối lại để tiếp tục.":" A Normal Bot takes over after 60 seconds; reconnect to resume."}</small>}</span>
  {!net.connected&&!recovering&&!replaced&&<button type="button" onClick={net.retry}>{vi?"Thử lại":"Retry"}</button>}
  {replaced&&<button type="button" onClick={()=>window.location.reload()}>{vi?"Về sảnh":"Back to lobby"}</button>}
  {transportRetry&&!inMatch&&<small role="status">{vi?"Máy chủ có thể đang khởi động. Hệ thống đang tự thử kết nối lại.":"The server may be starting. Retrying automatically."}</small>}
  {net.error&&!replaced&&!(transportRetry&&!inMatch)&&<span className={inMatch?"ad-connection-error":"bgh-room-error"} role="alert">{vi?errors[net.error]??net.error:net.error}</span>}
 </div>;
}
