import {RoomNotice} from '../ui/CommonDialogs';
import type {ReactNode} from "react";
import "./rooms.css";

type Props={
 gameName:string;
 themeClass?:string;
 language?:"en"|"vi";
 status:ReactNode;
 actions?:ReactNode;
 error?:ReactNode;
 children:ReactNode;
};

/** Shared online entry and waiting-room shell. Game themes may change colors,
 * but the heading, status, width, card grid and responsive spacing stay common. */
export function OnlineLobbyFrame({gameName,themeClass,language="en",status,actions,error,children}:Props){
 const vi=language==="vi";
 return <main className={["bgh-rooms",themeClass].filter(Boolean).join(" ")} lang={language}>
  <header className="bgh-room-heading">
   <div className="bgh-room-heading-line"><div>
    <p className="bgh-eyebrow">{gameName.toUpperCase()} · {vi?"TRỰC TUYẾN":"ONLINE"}</p>
    <h1>{vi?"Phòng trực tuyến":"Online rooms"}</h1>
   </div>{actions&&<div className="bgh-room-heading-actions">{actions}</div>}</div>
   {status}
  </header>
  {error&&<RoomNotice>{error}</RoomNotice>}
  {children}
 </main>;
}
