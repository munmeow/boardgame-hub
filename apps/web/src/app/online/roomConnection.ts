import type { PublicRoom } from "./RoomEntry";
import { createConnectionEpoch } from "./connectionEpoch";

export type Protocol = "rail" | "mosaic" | "gemstone" | "the-last-moon";
type VersionedRoom = { code: string; revision: number; match: number };
type Session = { code: string; id: string; token: string };
type Reply<R> = { ok: boolean; error?: string; room?: R; id?: string; token?: string; rooms?: PublicRoom[] };
type ReplyHandler<R> = (error: Error | null, reply?: Reply<R>) => void;

export interface RoomTransport<R> {
  broadcast(listener: (room: R) => void): () => void;
  onConnect(listener: () => void): () => void;
  onDisconnect(listener: () => void): () => void;
  onReplaced(listener: () => void): () => void;
  onConnectError(listener: () => void): () => void;
  send(event: string, data: object, reply: ReplyHandler<R>): void;
  start(): void;
  stop(): void;
  reconnect(): void;
}

export type RoomConnectionState<R> = {
  room: R | null;
  connected: boolean;
  error: string;
  busy: boolean;
  publicRooms: PublicRoom[];
};

type SessionStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export const roomSessionKey = (protocol: Protocol) => `${protocol}-online-session`;

export function idleRoomConnection<R>(): RoomConnectionState<R> {
  return { room: null, connected: false, error: "", busy: false, publicRooms: [] };
}

function readSession(store: SessionStore | undefined, key: string): Session | null {
  try {
    const value: unknown = JSON.parse(store?.getItem(key) ?? "null");
    if (!value || typeof value !== "object") return null;
    const fields = value as Partial<Session>;
    return typeof fields.code === "string" && fields.code && typeof fields.id === "string" &&
      fields.id && typeof fields.token === "string" && fields.token
      ? { code: fields.code, id: fields.id, token: fields.token } : null;
  } catch { return null; }
}

export function createRoomConnection<R extends VersionedRoom>(options: {
  protocol: Protocol;
  transport: RoomTransport<R>;
  storage?: SessionStore;
  render(state: RoomConnectionState<R>): void;
}) {
  const { transport, storage, render } = options;
  const key = roomSessionKey(options.protocol);
  let state = idleRoomConnection<R>();
  let session = readSession(storage, key);
  let disposed = false;
  let replaced = false;
  const epoch = createConnectionEpoch();
  let serial = 0;
  let pending: { id: number; kind: string } | null = null;
  let listRequest: number | null = null;
  let syncRequest: number | null = null;
  let buffered: R | null = null;

  function change(patch: Partial<RoomConnectionState<R>>) {
    if (disposed) return;
    state = { ...state, ...patch };
    render(state);
  }

  function save(next: Session | null) {
    session = next;
    listRequest = null;
    syncRequest = null;
    try {
      if (next) storage?.setItem(key, JSON.stringify(next));
      else storage?.removeItem(key);
    } catch { /* Memory session is authoritative for this tab. */ }
  }

  function invalidate() {
    epoch.rotate();
    pending = null;
    listRequest = null;
    syncRequest = null;
    buffered = null;
  }

  function accept(room: R, allowEqualRevision = false) {
    if (room.code !== session?.code) return;
    const old = state.room;
    if (old?.code === room.code && (old.match > room.match ||
      (old.match === room.match && (old.revision > room.revision || (!allowEqualRevision && old.revision === room.revision))))) return;
    change({ room });
  }

  function chooseSnapshot(room: R) {
    const next = buffered?.code === room.code && (buffered.match > room.match ||
      (buffered.match === room.match && buffered.revision > room.revision)) ? buffered : room;
    buffered = null;
    return next;
  }

  function onState(room: R) {
    if (disposed || replaced) return;
    if (pending?.kind === "resume" || pending?.kind === "create" || pending?.kind === "join") {
      // Servers publish before acknowledging. Do not expose that view until the
      // guarded acknowledgement confirms which room this connection joined.
      if (pending.kind === "resume" && room.code !== session?.code) return;
      if (!buffered || buffered.code !== room.code || room.match > buffered.match ||
        (room.match === buffered.match && room.revision > buffered.revision)) buffered = room;
      return;
    }
    if (state.connected) accept(room);
  }

  function refresh() {
    if (disposed || replaced || !state.connected || pending) return;
    if (session) {
      if (syncRequest !== null) return;
      const id = ++serial;
      const currentConnection = epoch.capture();
      const code = session.code;
      const requestedSnapshot = state.room;
      syncRequest = id;
      transport.send("sync", { code, match: state.room?.match, revision: state.room?.revision }, (error, reply) => {
        if (disposed || !currentConnection() || syncRequest !== id || session?.code !== code) return;
        syncRequest = null;
        if (!error && reply?.ok && reply.room) accept(reply.room, options.protocol === 'the-last-moon' && state.room === requestedSnapshot);
        // An unrecognized sync event on an older backend is harmless;
        // only a definite loss of room membership warrants a new resume.
        if (!error && !pending && !reply?.ok && ["Room not found", "Not a room member"].includes(reply?.error ?? "")) {
          change({ connected: false, error: "Room connection lost; reconnecting" });
          transport.reconnect();
        }
      });
      return;
    }
    if (listRequest !== null) return;
    const id = ++serial;
    const currentConnection = epoch.capture();
    listRequest = id;
    transport.send("list", {}, (error, reply) => {
      if (disposed || !currentConnection() || listRequest !== id) return;
      listRequest = null;
      if (!error && reply?.ok && reply.rooms && !session && !pending) change({ publicRooms: reply.rooms });
    });
  }

  function send(kind: string, data: object, apply: ReplyHandler<R>) {
    const id = ++serial;
    const currentConnection = epoch.capture();
    listRequest = null;
    pending = { id, kind };
    change({ busy: true });
    transport.send(kind, data, (error, reply) => {
      if (disposed || !currentConnection() || pending?.id !== id) return;
      pending = null;
      apply(error, reply);
    });
  }

  function onConnect() {
    if (disposed || replaced) return;
    invalidate();
    if (!session) {
      change({ room: null, connected: true, busy: false, error: "" });
      refresh();
      return;
    }
    const saved = session;
    change({ connected: false, error: "" });
    send("resume", saved, (error, reply) => {
      if (error) {
        buffered = null;
        change({ busy: false, error: "Reconnect failed; retrying" });
        transport.reconnect();
        return;
      }
      if (reply?.ok && reply.room?.code === saved.code) {
        // A successful resume establishes a new connection baseline, even
        // if a restarted backend restored an earlier persisted snapshot.
        change({ room: chooseSnapshot(reply.room), connected: true, busy: false });
        return;
      }
      buffered = null;
      save(null);
      change({ room: null, connected: true, busy: false, error: reply?.error || "Resume failed" });
      refresh();
    });
  }

  const cleanup = [
    transport.broadcast(onState),
    transport.onConnect(onConnect),
    transport.onDisconnect(() => {
      invalidate();
      change({ connected: false, busy: false, publicRooms: [] });
    }),
    transport.onConnectError(() => { if (!replaced) change({ error: "Cannot connect to server" }); }),
    transport.onReplaced(() => {
      if (disposed || replaced) return;
      replaced = true;
      invalidate();
      save(null);
      change({ room: null, connected: false, busy: false, publicRooms: [], error: "Session opened elsewhere" });
      transport.stop();
    }),
  ];

  return {
    start() { if (!disposed) { render(state); transport.start(); } },
    refresh,
    // A manual retry only reconnects; it never replays a pending mutation or
    // reclaims a seat explicitly replaced by another tab.
    retry() {
      if (disposed || replaced || state.connected || pending) return;
      invalidate();
      change({ error: "", busy: false });
      transport.reconnect();
    },
    request(kind: string, data: Record<string, unknown> = {}) {
      if (disposed || replaced || !state.connected || pending) return;
      const attaching = kind === "create" || kind === "join";
      if (attaching ? !!session : !session) return;
      buffered = null;
      change({ error: "" });
      send(kind, { code: session?.code, ...data }, (error, reply) => {
        if (error || !reply?.ok) {
          buffered = null;
          change({ busy: false, error: reply?.error || "Request timed out" });
          // The server may have committed the action. Resume instead of
          // retrying the mutation, and reconnect to free unacknowledged seats.
          if (error && (session || attaching)) transport.reconnect();
          else refresh();
          return;
        }
        if (kind === "leave") {
          buffered = null;
          save(null);
          change({ room: null, busy: false });
          refresh();
          return;
        }
        if (attaching) {
          if (!reply.room || !reply.id || !reply.token) {
            buffered = null;
            change({ busy: false, error: "Room session not confirmed" });
            transport.reconnect();
            return;
          }
          save({ code: reply.room.code, id: reply.id, token: reply.token });
          change({ room: chooseSnapshot(reply.room), busy: false, publicRooms: [] });
          return;
        }
        if (reply.room) accept(reply.room);
        change({ busy: false });
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      invalidate();
      cleanup.forEach(remove => remove());
      transport.stop();
    },
  };
}

