import {useEffect,useState} from "react";
import "./connection-status.css";

export type ConnectionStatusProps={
 connected:boolean;
 restoring?:boolean;
 busy?:boolean;
 error?:string;
 available?:boolean;
 language?:"vi"|"en";
 onRetry?:()=>void;
};

import {isReplaced} from "./connectionStatusModel";


function StatusView({tone,title,description,elapsed,language="en",onRetry,retryDisabled=false}:{
 tone:"ready"|"waiting"|"warning"|"offline";title:string;description?:string;elapsed?:number;language?:"vi"|"en";onRetry?:()=>void;retryDisabled?:boolean;
}){
 const vi=language==="vi";
 return <div className="bgh-server-status" data-tone={tone} data-compact={!description||undefined} lang={language}>
  <span className="bgh-server-indicator" aria-hidden="true"/>
  <div className="bgh-server-copy"><div role="status" aria-live="polite" aria-atomic="true"><strong>{title}</strong>{description&&<p>{description}</p>}</div>
   {elapsed!==undefined&&<small aria-live="off">{vi?"Thời gian chờ: ":"Waiting: "}{Math.floor(elapsed/60).toString().padStart(2,"0")}:{(elapsed%60).toString().padStart(2,"0")}</small>}
  </div>
  {onRetry&&<button type="button" className="bgh-server-retry" disabled={retryDisabled} onClick={onRetry}>{vi?"Thử kết nối lại":"Retry connection"}</button>}
 </div>;
}

/** Mounted only during an active wait: no background polling, requests, or idle timers. */
function PendingStatus({restoring,busy,error="",language="en",onRetry}:ConnectionStatusProps){
 const vi=language==="vi";
 const [started]=useState(()=>performance.now());
 const [elapsed,setElapsed]=useState(0);
 const [online,setOnline]=useState(()=>typeof navigator==="undefined"||navigator.onLine!==false);
 const [retryUntil,setRetryUntil]=useState(0);
 useEffect(()=>{
  const tick=()=>setElapsed(Math.max(0,Math.floor((performance.now()-started)/1000)));
  const network=()=>setOnline(navigator.onLine!==false);
  const timer=window.setInterval(tick,1000);
  window.addEventListener("online",network);window.addEventListener("offline",network);
  return ()=>{window.clearInterval(timer);window.removeEventListener("online",network);window.removeEventListener("offline",network)};
 },[started]);
 const slow=elapsed>=45,waking=elapsed>=8||!!error;
 const title=!online?(vi?"Thiết bị đang mất mạng":"Device is offline"):restoring?(slow?(vi?"Khôi phục phòng lâu hơn dự kiến":"Room recovery is taking longer"):(vi?"Đang kết nối lại phòng…":"Reconnecting to your room…")):slow?(vi?"Kết nối lâu hơn dự kiến":"Connection is taking longer"):waking?(vi?"Đang chờ máy chủ phản hồi…":"Waiting for the game server…"):(vi?"Đang kết nối máy chủ…":"Connecting to the game server…");
 const description=!online?(vi?"Kiểm tra Wi-Fi hoặc dữ liệu di động.":"Check your Wi-Fi or mobile data."):restoring?(vi?"Giữ nguyên trang. Hệ thống sẽ thử khôi phục ghế và cập nhật bàn chơi.":"Keep this page open. We’ll try to restore your seat and update the board."):waking?(vi?"Máy chủ có thể đang khởi động sau thời gian không hoạt động. Hệ thống tự động thử kết nối lại.":"The server may be waking after a period of inactivity. We’ll retry automatically."):(vi?"Đang thiết lập kết nối. Bạn có thể nhập thông tin phòng trong lúc chờ.":"Establishing a connection. You can enter your room details while waiting.");
 const retry=online&&onRetry&&(elapsed>=12||!!error)&&!busy?()=>{setRetryUntil(elapsed+5);onRetry()}:undefined;
 return <StatusView tone={!online?"offline":slow?"warning":"waiting"} title={title} description={description} elapsed={elapsed} language={language} onRetry={retry} retryDisabled={elapsed<retryUntil}/>;
}

export function ConnectionStatus(props:ConnectionStatusProps){
 const {connected,error="",available=true,language="en"}=props,vi=language==="vi";
 if(!available)return <StatusView tone="offline" title={vi?"Máy chủ chưa được cấu hình":"Game server not configured"} description={vi?"Chế độ trực tuyến chưa khả dụng ở môi trường này.":"Online mode is unavailable in this environment."} language={language}/>;
 if(isReplaced(error))return <StatusView tone="offline" title={vi?"Phiên đã mở ở nơi khác":"Session opened elsewhere"} description={vi?"Tiếp tục chơi ở cửa sổ đã kết nối. Phiên cũ không được tự động khôi phục.":"Continue in the connected window. This previous session will not be restored automatically."} language={language}/>;
 if(connected)return <StatusView tone="ready" title={vi?"Đã kết nối":"Connected"} language={language}/>;
 return <PendingStatus {...props}/>;
}
