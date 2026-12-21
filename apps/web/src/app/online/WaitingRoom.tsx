import { useState, type ReactNode } from "react";
import type { Visibility } from "./RoomEntry";

export type WaitingPlayer = {
  id: string;
  name: string;
  role: string;
  self: boolean;
  connected: boolean;
  ready: boolean;
  actions?: ReactNode;
};

type WaitingRoomProps = {
  code: string;
  visibility?: Visibility;
  invitePath: string;
  maxSeats: number;
  players: readonly WaitingPlayer[];
  hideEmptyNotice?: boolean;
  children: ReactNode;
};

export function WaitingRoom({ code, visibility, invitePath, maxSeats, players, hideEmptyNotice, children }: WaitingRoomProps) {
  // Scope feedback to this room, including when joining another room without remounting the page.
  const [feedback, setFeedback] = useState<{ path: string; text: string }>();
  const notice = feedback?.path === invitePath ? feedback.text : "";

  async function copyInvite() {
    const link = new URL(window.location.href);
    link.hash = invitePath;
    try {
      await navigator.clipboard.writeText(link.href);
      setFeedback({ path: invitePath, text: "Invite copied" });
    } catch {
      setFeedback({ path: invitePath, text: "Share room code: " + code });
    }
  }

  return (
    <section className="bgh-room-card bgh-room-waiting">
      <div className="bgh-room-top">
        <div><small>{visibility === "public" ? "PUBLIC ROOM" : "PRIVATE ROOM"}</small><h2>{code}</h2></div>
        <button onClick={() => void copyInvite()}>Copy invite</button>
      </div>
      {(!hideEmptyNotice || notice) && <p role="status">{notice}</p>}
      <h3>Players · {players.length}/{maxSeats}</h3>
      <div className="bgh-room-members">
        {players.map(player => {
          const status = !player.connected ? "offline" : player.ready ? "ready" : "waiting";
          const label = status === "offline" ? "Offline" : status === "ready" ? "Ready" : "Not ready";
          return (
            <div className="bgh-room-member" key={player.id}>
              <div><strong>{player.name}{player.self ? " (you)" : ""}</strong><small>{player.role}</small></div>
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
