import {saveNickname} from "../PlayerProfile";
import { useEffect, useId, useState, type ReactNode } from 'react';
import {clearPublicRoomJoin,takePublicRoomJoin} from './publicRoomJoinIntent';
import './rooms.css';

export type PublicRoom = { code:string; seats:number; name?:string };
export type Visibility = 'private'|'public';
type EntryProps = {
  language?:"en"|"vi";
  name:string; onName:(name:string)=>void; code:string; onCode:(code:string)=>void;
  visibility:Visibility; onVisibility:(v:Visibility)=>void; codeLength:number; maxSeats?:number;
  connected:boolean; disabled:boolean; rooms:PublicRoom[];
  privateOnly?:boolean; turnOptions?:readonly number[]; defaultTurnSeconds?:number;
  onCreate:(turnSeconds?:number)=>void; onJoin:(code:string)=>void; extra?:ReactNode;
};
export function RoomEntry({language='en',name,onName,code,onCode,visibility,onVisibility,codeLength,maxSeats=6,connected,disabled,rooms,onCreate,onJoin,extra,turnOptions,defaultTurnSeconds=0,privateOnly=false}:EntryProps){
  const vi=language==='vi';
  const [turnSeconds,setTurnSeconds]=useState(defaultTurnSeconds);
  const nicknameMissing=!name.trim();
  const nicknameHint=useId();
  const canJoin=connected&&!disabled&&!nicknameMissing;
  useEffect(()=>{
    if(canJoin&&code.trim().length===codeLength&&takePublicRoomJoin(window.location.hash,code.trim())){clearPublicRoomJoin();saveNickname(name);onJoin(code.trim());}
  },[canJoin,code,codeLength,name,onJoin]);
  return <div className="bgh-room-layout" data-private-only={privateOnly||undefined}>
    <section className="bgh-room-card bgh-room-entry">
      <label>{vi?"Tên người chơi":"Nickname"}<input name="nickname" autoComplete="nickname" maxLength={24} aria-describedby={nicknameMissing?nicknameHint:undefined} value={name} onChange={e=>{clearPublicRoomJoin();onName(e.target.value)}} placeholder={vi?"Tên của bạn":"Your name"}/></label>
      {nicknameMissing&&<p id={nicknameHint} className="bgh-public-hint">{vi?"Nhập tên để tạo hoặc tham gia phòng.":"Enter a nickname to create or join a room."}</p>}
      {(!privateOnly||turnOptions)&&<div className="bgh-room-options">{!privateOnly&&<label>{vi?"Loại phòng":"Room visibility"}<select value={visibility} onChange={e=>onVisibility(e.target.value==='public'?'public':'private')}><option value="private">{vi?"Riêng tư · mã mời":"Private · invite code"}</option><option value="public">{vi?"Công khai · trong danh sách":"Public · listed below"}</option></select></label>}
      {turnOptions&&<label>{vi?"Giới hạn lượt":"Turn time limit"}<select value={turnSeconds} onChange={e=>setTurnSeconds(Number(e.target.value))}>{turnOptions.map(seconds=><option key={seconds} value={seconds}>{seconds===0?(vi?"Không giới hạn":"Unlimited"):(vi?seconds+" giây":seconds+" seconds")}</option>)}</select></label>}
      </div>}
      <button disabled={!canJoin} onClick={()=>{clearPublicRoomJoin();saveNickname(name);onCreate(turnOptions?turnSeconds:undefined)}}>{privateOnly?(vi?"Tạo phòng riêng":"Create private room"):(vi?"Tạo phòng":"Create room")}</button>
      <hr/>
      <form className="bgh-room-join" onSubmit={e=>{e.preventDefault();if(canJoin&&code.trim().length===codeLength){clearPublicRoomJoin();saveNickname(name);onJoin(code.trim())}}}>
        <label>{vi?"Mã phòng":"Room code"}<input name="roomCode" autoComplete="off" maxLength={codeLength} autoCapitalize="characters" autoCorrect="off" spellCheck={false} value={code} onChange={e=>{clearPublicRoomJoin();onCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}} placeholder={codeLength===8?'A1B2C3D4':'ABC123'}/></label>
        <button disabled={!canJoin||code.trim().length!==codeLength}>{vi?"Vào phòng":"Join room"}</button>
      </form>{extra}
    </section>
    {!privateOnly&&<aside className="bgh-room-card bgh-public-rooms" aria-label={vi?"Phòng công khai":"Public rooms"}>
      <div className="bgh-public-heading"><h2>{vi?"Phòng công khai":"Public rooms"}</h2>{connected&&<span className="bgh-status">{rooms.length} {vi?"phòng":"open"}</span>}</div>
      <p className="bgh-public-hint">{vi?"Tham gia phòng mở hoặc tạo phòng mới.":"Join an open room or create your own."}</p>
      {!connected?<p>{vi?"Đang kết nối…":"Connecting…"}</p>:!rooms.length?<p className="bgh-public-empty">{vi?"Chưa có phòng công khai.":"No open public rooms."}</p>:<div className="bgh-room-members">{rooms.map(r=><div className="bgh-room-member" key={r.code}><div><strong>{r.name||r.code}</strong>{r.name&&<small>{r.code}</small>}<small>{r.seats} / {maxSeats} {vi?"người chơi":"seats filled"}</small></div><button disabled={!canJoin} onClick={()=>{clearPublicRoomJoin();saveNickname(name);onJoin(r.code)}}>{vi?"Vào":"Join"}</button></div>)}</div>}
    </aside>}
  </div>;
}

