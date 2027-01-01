import { useState, type ReactNode } from "react";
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

export function WaitingRoom({ language = "en", code, visibility, roomName, onSettings, settingsDisabled, invitePath, maxSeats, players, hideEmptyNotice, turnSeconds, children }: WaitingRoomProps) {
  const vi = language === "vi";
  // Scope feedback to this room, including when joining another room without remounting the page.
  const [feedback, setFeedback] = useState<{ path: string; text: string }>();
  const notice = feedback?.path === invitePath ? feedback.text : "";

  async function copyInvite() {
    const link = new URL(window.location.href);
    link.hash = invitePath;
    try {
      await navigator.clipboard.writeText(link.href);
      setFeedback({ path: invitePath, text: vi ? "Đã sao chép lời mời" : "Invite copied" });
    } catch {
      setFeedback({ path: invitePath, text: (vi ? "Chia sẻ mã phòng: " : "Share room code: ") + code });
    }
  }

  return (
    <section className="bgh-room-card bgh-room-waiting">
      <div className="bgh-room-top">
        <div><small>{visibility === "public" ? (vi ? "PHÒNG CÔNG KHAI" : "PUBLIC ROOM") : (vi ? "PHÒNG RIÊNG" : "PRIVATE ROOM")}</small><h2>{roomName||code}</h2>{roomName&&<small>{code}</small>}</div>
        <button onClick={() => void copyInvite()}>{vi ? "Sao chép lời mời" : "Copy invite"}</button>
      </div>
      {onSettings&&<RoomSettings key={code+':'+(roomName||'')+':'+visibility} name={roomName||''} visibility={visibility||'private'} disabled={!!settingsDisabled} vi={vi} onSave={onSettings}/>}
      {(!hideEmptyNotice || notice) && <p role="status">{notice}</p>}
      {turnSeconds!==undefined&&<small>{vi?"Giới hạn lượt: ":"Turn time: "}{turnSeconds===0?(vi?"Không giới hạn":"Unlimited"):(vi?turnSeconds+" giây":turnSeconds+" seconds")}</small>}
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


function RoomSettings({name,visibility,disabled,vi,onSave}:{name:string;visibility:Visibility;disabled:boolean;vi:boolean;onSave:(settings:{name:string;visibility:Visibility})=>void}){
 const [draft,setDraft]=useState(name),[kind,setKind]=useState(visibility);
 return <form className="bgh-room-actions" onSubmit={e=>{e.preventDefault();onSave({name:draft.trim(),visibility:kind});}}>
  <label>{vi?'Tên phòng':'Room name'}<input maxLength={40} value={draft} disabled={disabled} onChange={e=>setDraft(e.target.value)} placeholder={vi?'Không bắt buộc':'Optional'}/></label>
  <label>{vi?'Loại phòng':'Visibility'}<select value={kind} disabled={disabled} onChange={e=>setKind(e.target.value==='public'?'public':'private')}><option value="private">{vi?'Riêng tư':'Private'}</option><option value="public">{vi?'Công khai':'Public'}</option></select></label>
  <button disabled={disabled||(draft.trim()===name&&kind===visibility)}>{vi?'Lưu':'Save'}</button>
 </form>;
}
