import {useEffect,useMemo,useState} from "react";
export function remainingSeconds(end:number|null,now:number){return end===null?0:Math.max(0,Math.ceil((end-now)/1000));}
export function useCountdownSeconds(end:number|null,now:()=>number=Date.now){
 const [seconds,setSeconds]=useState(()=>remainingSeconds(end,now()));
 useEffect(()=>{
  if(end===null){setSeconds(0);return;}
  const tick=()=>{const remaining=remainingSeconds(end,now());setSeconds(remaining);return remaining;};
  if(tick()===0)return;
  const timer=window.setInterval(()=>{if(tick()===0)window.clearInterval(timer);},250);
  return ()=>window.clearInterval(timer);
 },[end,now]);
 return seconds;
}
type ClockRoom={turnDeadline?:number|null;serverNow?:number}|null|undefined;
export function TurnClock({room,language="en"}:{room:ClockRoom;language?:"en"|"vi"}){
 const deadline=room?.turnDeadline,serverNow=room?.serverNow;
 const end=useMemo(()=>deadline==null||serverNow==null?null:Date.now()+deadline-serverNow,[deadline,serverNow]);
 const remaining=useCountdownSeconds(end);
 if(deadline==null||serverNow==null)return null;
 const vi=language==="vi";
 return <span role="timer" aria-label={vi?"Thời gian lượt":"Turn time remaining"} style={{fontVariantNumeric:"tabular-nums",whiteSpace:"nowrap",fontWeight:700,color:remaining<=10?"#e87060":undefined}} title={vi?"Hết giờ: bot sẽ hoàn thành lượt":"On expiry, a bot finishes the turn"}>{remaining>0?Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0"):(vi?"Hết giờ":"Time up")}</span>;
}
