import {useEffect,useRef,useState} from "react";
import {io,type Socket} from "socket.io-client";
import type {PublicRoom,Visibility} from "../../online/RoomEntry";
import type {ScoreStep} from "./scoring";
import type {Action,Tile,Game} from "./engine";
import type {Difficulty} from "./bot";
export type MosaicRoom={code:string;visibility:Visibility;host:string;match:number;revision:number;drawEvent?:{id:number;player:number;row:Action['row'];color:Tile;count:number}|null;scoring?:{steps:ScoreStep[];roundSteps:number;final:boolean;elapsed:number;remaining:number}|null;seat:number;members:{id:string;name:string;bot:boolean;level?:Difficulty;ready:boolean;connected:boolean;left?:boolean;takeover?:boolean;disconnectedAt?:number|null}[];game:Game|null};
type Session={code:string;id:string;token:string};
type Reply={ok:boolean;error?:string;room?:MosaicRoom;id?:string;token?:string;rooms?:PublicRoom[]};
const KEY="mosaic-online-session";
export function useMosaicOnline(enabled:boolean){
 const [room,setRoom]=useState<MosaicRoom|null>(null),[connected,setConnected]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const [publicRooms,setPublicRooms]=useState<PublicRoom[]>([]);
 const socket=useRef<Socket|null>(null),session=useRef<Session|null>(null),pending=useRef(false),epoch=useRef(0);
 function update(r:MosaicRoom){setRoom(old=>old&&old.code===r.code&&old.revision>=r.revision?old:r)}
 function clear(){session.current=null;try{sessionStorage.removeItem(KEY)}catch{/* unavailable */}setRoom(null)}
 useEffect(()=>{if(!enabled)return;try{session.current=JSON.parse(sessionStorage.getItem(KEY)||"null")}catch{session.current=null}
 const s=io((import.meta.env.VITE_GAME_SERVER_URL||"http://localhost:3001").replace(/\/$/,"")+"/mosaic");socket.current=s;
 s.on("mosaic:state",update);s.on("mosaic:replaced",()=>{clear();setError("Session opened elsewhere");s.disconnect()});
 s.on("connect",()=>{const generation=++epoch.current;setError("");const old=session.current;if(!old){setConnected(true);return}setConnected(false);pending.current=true;setBusy(true);s.timeout(8000).emit("mosaic:resume",old,(err:Error|null,r:Reply)=>{if(generation!==epoch.current)return;pending.current=false;setBusy(false);if(err){setError("Reconnect failed; retrying");s.disconnect().connect();return}if(r?.ok&&r.room)update(r.room);else{setError(r?.error||"Resume failed");clear()}setConnected(true)})});
 s.on("disconnect",()=>{epoch.current++;setConnected(false);pending.current=false;setBusy(false)});s.on("connect_error",()=>setError("Cannot connect to server"));
 let listing=false;const refresh=()=>{if(!s.connected||session.current||pending.current||listing)return;listing=true;s.timeout(8000).emit("mosaic:list",{},(err:Error|null,r:Reply)=>{listing=false;if(!err&&r?.ok&&r.rooms&&!session.current)setPublicRooms(r.rooms)})};s.on("connect",refresh);const listTimer=window.setInterval(refresh,5000);refresh();
 return()=>{window.clearInterval(listTimer);s.disconnect();socket.current=null;pending.current=false};
 },[enabled]);
 function request(event:string,data:Record<string,unknown>={}){const s=socket.current;if(!s?.connected||pending.current)return;const generation=epoch.current;pending.current=true;setBusy(true);setError("");s.timeout(8000).emit("mosaic:"+event,{code:room?.code,...data},(err:Error|null,r:Reply)=>{if(generation!==epoch.current)return;pending.current=false;setBusy(false);if(err||!r?.ok){setError(r?.error||"Request timed out");if(err&&session.current)s.disconnect().connect();else if(err&&(event==="create"||event==="join")){setRoom(null);s.disconnect().connect();}return}if(event==="leave"){clear();return}if(r.room)update(r.room);if(r.room&&r.id&&r.token){session.current={code:r.room.code,id:r.id,token:r.token};try{sessionStorage.setItem(KEY,JSON.stringify(session.current))}catch{/* unavailable */}}})}
 return {room,connected,error,busy,publicRooms,request,action:(action:Action)=>request("action",{revision:room?.revision,match:room?.match,action})};
}
