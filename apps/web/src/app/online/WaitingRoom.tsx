import { useEffect, useState, type ReactNode } from "react";
import {InviteDialog} from "./InviteDialog";
import type { Visibility } from "./RoomEntry";

export type WaitingPlayer = {
  id: string;
  name: string;
  role: string;
  self: boolean;
  connected: boolean;
  ready: boolean;
  isHost?: boolean;
  isBot?: boolean;
  actions?: ReactNode;
};

type WaitingRoomProps = {
  language?: "en" | "vi";
  code: string;
  visibility?: Visibility;
  roomName?: string;
  onSettings?: (settings:{name:string;visibility:Visibility})=>void;
  settingsDisabled?: boolean;
  invitePath: string;
  maxSeats: number;
  turnSeconds?: number;
  players: readonly WaitingPlayer[];
  hideEmptyNotice?: boolean;
  children: ReactNode;
};

export function WaitingRoom({ language = "en", code, visibility, roomName, onSettings, settingsDisabled, invitePath, maxSeats, players, turnSeconds, children }: WaitingRoomProps) {
  const vi = language === "vi";
  const [editing,setEditing]=useState(false);
  const canEdit=!!onSettings;
  // Close only after the authoritative room metadata changes, not on a failed request.
  useEffect(()=>setEditing(false),[code,roomName,visibility,canEdit]);
  return (
    <section className="bgh-room-card bgh-room-waiting">
      <div className="bgh-room-summary">
        <div className="bgh-room-top">
          <div className="bgh-room-identity">
            <small>{visibility === "public" ? (vi ? "PHÒNG CÔNG KHAI" : "PUBLIC ROOM") : (vi ? "PHÒNG RIÊNG" : "PRIVATE ROOM")}</small>
            <h2 data-room-code={!roomName}>{roomName||code}</h2>
            <div className="bgh-room-meta">
              {roomName&&<small className="bgh-room-code">{code}</small>}
              {turnSeconds!==undefined&&<small>{vi?"Giới hạn lượt: ":"Turn time: "}{turnSeconds===0?(vi?"Không giới hạn":"Unlimited"):(vi?turnSeconds+" giây":turnSeconds+" seconds")}</small>}
            </div>
          </div>
          <div className="bgh-room-top-actions">
            {onSettings&&<button type="button" className="bgh-room-edit" aria-expanded={editing} disabled={!!settingsDisabled} onClick={()=>setEditing(open=>!open)}>{vi?"Chỉnh sửa phòng":"Edit room"}</button>}
            <InviteDialog key={invitePath} code={code} path={invitePath} language={language}/>
          </div>
        </div>
        {onSettings&&editing&&<RoomSettings key={code+':'+(roomName||'')+':'+visibility} name={roomName||''} visibility={visibility||'private'} disabled={!!settingsDisabled} vi={vi} onSave={onSettings} onCancel={()=>setEditing(false)}/>}
      </div>
      <h3>{vi ? "Người chơi" : "Players"} · {players.length}/{maxSeats}</h3>
      <div className="bgh-room-members">
        {players.map(player => {
          const status = !player.connected ? "offline" : (player.isHost || player.isBot || player.ready) ? "ready" : "waiting";
          const label = status === "offline" ? (vi ? "Mất mạng" : "Offline") : player.isHost ? (vi ? "Không cần sẵn sàng" : "Ready not required") : status === "ready" ? (vi ? "Sẵn sàng" : "Ready") : (vi ? "Chưa sẵn sàng" : "Not ready");
          return (
            <div className="bgh-room-member" key={player.id}>
              <div><strong>{player.isBot?player.name.replace(/^(easy|normal|hard|expert)(?=\s+bot\b)/i,l=>l[0].toUpperCase()+l.slice(1).toLowerCase()):player.name}{player.self ? (vi ? " (bạn)" : " (you)") : ""}</strong><small>{player.role}</small></div>
              <span className={`bgh-member-status bgh-member-status--${status}`}>{label}</span>
              {player.actions}
            </div>
          );
        })}
      </div>
      {children}
    </section>
  );
}


function RoomSettings({name,visibility,disabled,vi,onSave,onCancel}:{name:string;visibility:Visibility;disabled:boolean;vi:boolean;onSave:(settings:{name:string;visibility:Visibility})=>void;onCancel:()=>void}){
 const [draft,setDraft]=useState(name),[kind,setKind]=useState(visibility);
 const canSave=!disabled&&(draft.trim()!==name||kind!==visibility);
 return <form className="bgh-room-settings-form" onSubmit={e=>{e.preventDefault();if(canSave)onSave({name:draft.trim(),visibility:kind});}}>
  <label>{vi?'Tên phòng':'Room name'}<input maxLength={40} value={draft} disabled={disabled} onChange={e=>setDraft(e.target.value)} placeholder={vi?'Không bắt buộc':'Optional'}/></label>
  <label>{vi?'Loại phòng':'Visibility'}<select value={kind} disabled={disabled} onChange={e=>setKind(e.target.value==='public'?'public':'private')}><option value="private">{vi?'Riêng tư':'Private'}</option><option value="public">{vi?'Công khai':'Public'}</option></select></label>
  <div className="bgh-room-settings-actions"><button type="button" className="bgh-room-edit" onClick={onCancel}>{vi?'Hủy':'Cancel'}</button><button type="submit" disabled={!canSave}>{vi?'Lưu':'Save'}</button></div>
 </form>;
}
