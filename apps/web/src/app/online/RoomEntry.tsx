import {saveNickname} from "../PlayerProfile";
import type { ReactNode } from 'react';
import './rooms.css';

export type PublicRoom = { code:string; seats:number };
export type Visibility = 'private'|'public';
type EntryProps = {
  name:string; onName:(name:string)=>void; code:string; onCode:(code:string)=>void;
  visibility:Visibility; onVisibility:(v:Visibility)=>void; codeLength:number; maxSeats?:number;
  connected:boolean; disabled:boolean; rooms:PublicRoom[];
  onCreate:()=>void; onJoin:(code:string)=>void; extra?:ReactNode;
};
export function RoomEntry({name,onName,code,onCode,visibility,onVisibility,codeLength,maxSeats=6,connected,disabled,rooms,onCreate,onJoin,extra}:EntryProps){
  const canJoin=!disabled&&!!name.trim();
  return <div className="bgh-room-layout">
    <section className="bgh-room-card bgh-room-entry">
      <label>Nickname<input maxLength={24} value={name} onChange={e=>onName(e.target.value)} placeholder="Your name"/></label>
      <label>Room visibility<select value={visibility} onChange={e=>onVisibility(e.target.value==='public'?'public':'private')}><option value="private">Private · invite code</option><option value="public">Public · listed below</option></select></label>
      <button disabled={!canJoin} onClick={()=>{saveNickname(name);onCreate()}}>Create room</button>
      <hr/>
      <form onSubmit={e=>{e.preventDefault();if(canJoin&&code.trim().length===codeLength){saveNickname(name);onJoin(code.trim())}}}>
        <label>Room code<input maxLength={codeLength} value={code} onChange={e=>onCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))} placeholder={codeLength===8?'A1B2C3D4':'ABC123'}/></label>
        <button disabled={!canJoin||code.trim().length!==codeLength}>Join room</button>
      </form>{extra}
    </section>
    <aside className="bgh-room-card bgh-public-rooms" aria-label="Public rooms">
      <div className="bgh-public-heading"><h2>Public rooms</h2><span className="bgh-status">{rooms.length} open</span></div>
      <p className="bgh-public-hint">Join an open room or create your own.</p>
      {!connected?<p>Connecting…</p>:!rooms.length?<p className="bgh-public-empty">No open public rooms.</p>:<div className="bgh-room-members">{rooms.map(r=><div className="bgh-room-member" key={r.code}><div><strong>{r.code}</strong><small>{r.seats} / {maxSeats} seats filled</small></div><button disabled={!canJoin} onClick={()=>{saveNickname(name);onJoin(r.code)}}>Join</button></div>)}</div>}
    </aside>
  </div>;
}
