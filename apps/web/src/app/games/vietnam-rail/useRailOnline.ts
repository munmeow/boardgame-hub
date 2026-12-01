import {useEffect,useRef,useState} from "react";
import {io,type Socket} from "socket.io-client";
import type {Game,FinalResult} from "./engine";
import type {BotAction,Difficulty} from "./bot";
export type RailRoom={code:string;host:string;match:number;revision:number;seat:number;members:{id:string;name:string;bot:boolean;level?:Difficulty;ready:boolean;connected:boolean;left?:boolean}[];game:Game|null;result:FinalResult[]|null};
type Session={code:string;id:string;token:string};
type Reply={ok:boolean;error?:string;room?:RailRoom;id?:string;token?:string};
const KEY="rail-online-session";
export function useRailOnline(enabled:boolean){
 const [room,setRoom]=useState<RailRoom|null>(null),[connected,setConnected]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const socket=useRef<Socket|null>(null),session=useRef<Session|null>(null),pending=useRef(false);
 function update(r:RailRoom){setRoom(old=>old&&old.code===r.code&&old.revision>r.revision?old:r)}
 function clear(){session.current=null;try{sessionStorage.removeItem(KEY)}catch{/* unavailable */}setRoom(null)}
 useEffect(()=>{if(!enabled)return;try{session.current=JSON.parse(sessionStorage.getItem(KEY)||"null")}catch{session.current=null}
 const s=io((import.meta.env.VITE_GAME_SERVER_URL||"http://localhost:3001").replace(/\/$/,"")+"/rail");socket.current=s;
 s.on("rail:state",update);s.on("rail:replaced",()=>{clear();setError("Session opened elsewhere");s.disconnect()});
 s.on("connect",()=>{setConnected(true);setError("");const old=session.current;if(old)s.timeout(8000).emit("rail:resume",old,(err:Error|null,r:Reply)=>{if(!err&&r?.ok&&r.room)update(r.room);else{setError(r?.error||"Resume failed");if(!err)clear()}})});
 s.on("disconnect",()=>setConnected(false));s.on("connect_error",()=>setError("Cannot connect to server"));
 return()=>{s.disconnect();socket.current=null;pending.current=false};
 },[enabled]);
 function request(event:string,data:Record<string,unknown>={}){const s=socket.current;if(!s?.connected||pending.current)return;pending.current=true;setBusy(true);setError("");s.timeout(8000).emit("rail:"+event,{code:room?.code,...data},(err:Error|null,r:Reply)=>{pending.current=false;setBusy(false);if(err||!r?.ok){setError(r?.error||"Request timed out");return}if(event==="leave"){clear();return}if(r.room)update(r.room);if(r.room&&r.id&&r.token){session.current={code:r.room.code,id:r.id,token:r.token};try{sessionStorage.setItem(KEY,JSON.stringify(session.current))}catch{/* unavailable */}}})}
 return {room,connected,error,busy,request,action:(action:BotAction)=>request("action",{revision:room?.revision,action})};
}
