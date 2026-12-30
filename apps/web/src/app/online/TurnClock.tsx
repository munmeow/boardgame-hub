import {useEffect,useState} from "react";
type ClockRoom={turnDeadline?:number|null;serverNow?:number}|null|undefined;
export function TurnClock({room,language="en"}:{room:ClockRoom;language?:"en"|"vi"}){
 const deadline=room?.turnDeadline,serverNow=room?.serverNow;
 const [remaining,setRemaining]=useState(0);
 useEffect(()=>{
  if(deadline==null||serverNow==null)return;
  const end=Date.now()+deadline-serverNow;
  const tick=()=>setRemaining(Math.max(0,Math.ceil((end-Date.now())/1000)));
  tick();const timer=window.setInterval(tick,250);return ()=>window.clearInterval(timer);
 },[deadline,serverNow]);
 if(deadline==null||serverNow==null)return null;
 const vi=language==="vi";
 return <span role="timer" aria-label={vi?"Thời gian lượt":"Turn time remaining"} style={{fontVariantNumeric:"tabular-nums",whiteSpace:"nowrap",fontWeight:700,color:remaining<=10?"#e87060":undefined}} title={vi?"Hết giờ: bot sẽ hoàn thành lượt":"On expiry, a bot finishes the turn"}>{remaining>0?Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0"):(vi?"Hết giờ":"Time up")}</span>;
}
