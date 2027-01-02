import { describe, expect, it, vi } from "vitest";
import { createRoomConnection, idleRoomConnection, roomSessionKey, type RoomTransport, type Protocol } from "./roomConnection";

type Room = { code: string; match: number; revision: number; seat: number };
const room = (revision = 1, match = 1, code = "ABCD1234", seat = 0): Room => ({ code, match, revision, seat });
const roomReply = (r: Room) => ({ ok: true, room: r });
const sessionReply = (r = room()) => ({ ...roomReply(r), id: "member-id", token: "seat-token" });

function fixture(protocol: Protocol = "rail", data = new Map<string, string>()) {
  const observers = new Map<string, (...args: never[]) => void>();
  const observer = <T extends (...args: never[]) => void>(event: string) =>
    (listener: T) => { observers.set(event, listener); return () => { observers.delete(event); }; };
  const requests: Parameters<RoomTransport<Room>["send"]>[] = [];
  const transport: RoomTransport<Room> = {
    broadcast: observer("state"),
    onConnect: observer("connect"),
    onDisconnect: observer("disconnect"),
    onReplaced: observer("replaced"),
    onKicked: observer("kicked"),
    onConnectError: observer("connect_error"),
    send: (...args) => requests.push(args),
    start: vi.fn(),
    stop: vi.fn(),
    reconnect: vi.fn(),
  };
  let state = idleRoomConnection<Room>();
  const controller = createRoomConnection({
    protocol, transport, refreshEqualRevision:protocol==="abyss"||protocol==="spl",
    storage: { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); },
      removeItem: (key) => { data.delete(key); } },
    render: (value) => { state = value; },
  });
  return {
    controller, transport, data, get state() { return state; },
    take: (name: string) => {
      const [event, payload, reply] = requests.shift()!;
      expect(event).toBe(name);
      return { payload, reply };
    },
    empty: () => expect(requests).toHaveLength(0),
    emit: (name: string, next?: Room) => { observers.get(name)?.(...(next ? [next] : []) as never[]); },
    emitRaw:(name:string,...args:unknown[])=>{observers.get(name)?.(...args as never[]);},
  };
}

function connected(protocol: Protocol = "rail") {
  const h = fixture(protocol);
  h.emit("connect");
  h.take("list").reply(null, { ok: true, rooms: [] });
  return h;
}

function joined(protocol: Protocol = "rail") {
  const h = connected(protocol);
  h.controller.request("join", { code: room().code, name: "Guest" });
  h.take("join").reply(null, sessionReply());
  return h;
}

describe("shared URL namespace session lifecycle", () => {
  it("does not expose broadcast before joining, and adopts a newer snapshot for the confirmed room", () => {
    const h = connected();
    h.controller.request("join", { code: room().code, name: "Guest" });
    const joining = h.take("join");
    expect(joining.payload).toEqual({ code: room().code, name: "Guest" });
    h.emit("state", room(2));
    expect(h.state).toMatchObject({ room: null, busy: true });
    joining.reply(null, sessionReply());
    expect(h.state).toMatchObject({ room: room(2), busy: false });
    expect(h.data.has(roomSessionKey("rail"))).toBe(true);
    expect(h.data.has(roomSessionKey("mosaic"))).toBe(false);
    h.emit("state", room(90, 3, "OTHER"));
    h.emit("state", room(1));
    expect(h.state.room).toEqual(room(2));
  });

  it("blocks duplicates in one tab without blocking a second Rail seat at the same revision", () => {
    const a = joined(), b = connected();
    b.controller.request("join", { code: room().code, name: "Second" });
    b.take("join").reply(null, { ...sessionReply(room(1, 1, room().code, 1)), id: "second", token: "different" });
    const first = { revision: 1, match: 1, action: { kind: "keep", ids: [8, 40] } };
    const second = { revision: 1, match: 1, action: { kind: "keep", ids: [3, 64] } };
    a.controller.request("action", first);
    a.controller.request("action", first);
    b.controller.request("action", second);
    const ackA = a.take("action");
    const ackB = b.take("action");
    expect(ackA.payload).toEqual({ code: room().code, ...first });
    expect(ackB.payload).toEqual({ code: room().code, ...second });
    a.empty(); b.empty();
    a.emit("state", room(3));
    ackA.reply(null, roomReply(room(2)));
    ackB.reply(null, roomReply(room(3, 1, room().code, 1)));
    a.controller.request("action", { revision: 3, match: 1, action: { kind: "draw" } });
    ackA.reply(null, roomReply(room(20)));
    expect(a.state).toMatchObject({ room: room(3), busy: true });
    a.take("action").reply(null, roomReply(room(4)));
    expect(a.state).toMatchObject({ room: room(4), busy: false });
  });

  it("ignores old action replies on reconnect and accepts the new connection snapshot baseline", () => {
    const h = joined("mosaic");
    h.emit("state", room(11));
    h.controller.request("action");
    const stale = h.take("action");
    h.emit("disconnect");
    h.emit("connect");
    const resume = h.take("resume");
    expect(resume.payload).toEqual({ code: room().code, id: "member-id", token: "seat-token" });
    h.controller.request("action");
    h.empty();
    stale.reply(null, roomReply(room(100)));
    expect(h.state).toMatchObject({ connected: false, busy: true, room: room(11) });
    h.emit("state", room(3));
    resume.reply(null, sessionReply(room(2)));
    expect(h.state).toMatchObject({ connected: true, busy: false, room: room(3) });
    h.emit("state", room(100, 0));
    expect(h.state.room).toEqual(room(3));
  });

  it("separates stored sessions and leaves the newer tab in control upon replacement", () => {
    const shared = new Map<string, string>();
    shared.set(roomSessionKey("rail"), JSON.stringify({ code: room().code, id: "rail-id", token: "rail-token" }));
    shared.set(roomSessionKey("mosaic"), JSON.stringify({ code: "MOSAIC", id: "mo-id", token: "mo-token" }));
    const rail = fixture("rail", shared);
    rail.emit("connect");
    const resume = rail.take("resume");
    rail.emit("replaced");
    resume.reply(null, sessionReply());
    rail.emit("connect");
    rail.empty();
    expect(rail.transport.stop).toHaveBeenCalledOnce();
    expect(rail.state).toMatchObject({ error: "Session opened elsewhere", connected: false, room: null });
    expect(shared.has(roomSessionKey("rail"))).toBe(false);
    expect(shared.has(roomSessionKey("mosaic"))).toBe(true);
    const mosaic = fixture("mosaic", shared);
    mosaic.emit("connect");
    expect(mosaic.take("resume").payload).toEqual({ code: "MOSAIC", id: "mo-id", token: "mo-token" });
  });

  it("does not replay a mutation after a timeout or apply old list replies after a reconnect", () => {
    const h = joined();
    h.controller.request("ready", { ready: true });
    h.take("ready").reply(new Error("timeout"));
    expect(h.transport.reconnect).toHaveBeenCalledOnce();
    h.empty();
    const fresh = fixture();
    fresh.emit("connect");
    const first = fresh.take("list");
    fresh.emit("disconnect");
    fresh.emit("connect");
    fresh.take("list").reply(null, { ok: true, rooms: [{ code: "NOW", seats: 2 }] });
    first.reply(null, { ok: true, rooms: [{ code: "OLD", seats: 6 }] });
    expect(fresh.state.publicRooms).toEqual([{ code: "NOW", seats: 2 }]);
  });

  it("retries a disconnected Gemstone seat without replaying a move or interrupting resume", () => {
    const h = joined("gemstone");
    h.controller.request("action", { revision: 1, match: 1, action: { kind: "sealDeck", tier: 1 } });
    const stale = h.take("action");
    h.emit("disconnect");
    h.controller.retry();
    expect(h.transport.reconnect).toHaveBeenCalledOnce();
    h.empty();
    h.emit("connect");
    const resume = h.take("resume");
    h.controller.retry();
    h.empty();
    expect(h.transport.reconnect).toHaveBeenCalledOnce();
    stale.reply(null, roomReply(room(100)));
    resume.reply(null, sessionReply(room(3)));
    expect(h.state).toMatchObject({ connected: true, busy: false, room: room(3) });
    h.controller.retry();
    expect(h.transport.reconnect).toHaveBeenCalledOnce();
    h.emit("replaced");
    h.controller.retry();
    expect(h.transport.reconnect).toHaveBeenCalledOnce();
    h.empty();
  });

  it("ignores delayed replies and detaches listeners at teardown", () => {
    const h = joined();
    h.controller.request("leave");
    const leave = h.take("leave");
    h.controller.dispose();
    const final = h.state;
    leave.reply(null, { ok: true });
    h.emit("state", room(8));
    expect(h.state).toBe(final);
    expect(h.transport.stop).toHaveBeenCalledOnce();
  });
  it("repairs missed broadcasts without blocking moves or regressing a newer snapshot", () => {
    const h = joined("gemstone");
    h.controller.refresh();
    const sync = h.take("sync");
    expect(sync.payload).toEqual({ code: room().code, match: 1, revision: 1 });
    h.controller.refresh();
    h.empty();
    expect(h.state.busy).toBe(false);
    h.controller.request("action", { revision: 1, match: 1 });
    const action = h.take("action");
    h.emit("state", room(4));
    sync.reply(null, roomReply(room(3)));
    expect(h.state.room).toEqual(room(4));
    action.reply(null, roomReply(room(5)));
    h.controller.refresh();
    h.take("sync").reply(null, roomReply(room(7)));
    expect(h.state).toMatchObject({ room: room(7), connected: true, busy: false });
  });

  it("ignores stale sync acknowledgements after reconnect and repairs a rejected move", () => {
    const h = joined();
    h.controller.refresh();
    const oldSync = h.take("sync");
    h.emit("disconnect"); h.emit("connect");
    h.take("resume").reply(null, sessionReply(room(3)));
    oldSync.reply(null, roomReply(room(100)));
    expect(h.state.room).toEqual(room(3));
    h.controller.request("action", { revision: 3, match: 1 });
    h.take("action").reply(null, { ok: false, error: "Not your current turn" });
    h.take("sync").reply(null, roomReply(room(6)));
    expect(h.state).toMatchObject({ room: room(6), busy: false });
  });

  it("reconnects on confirmed loss of membership, not on a sync timeout", () => {
    const h = joined();
    h.controller.refresh();
    h.take("sync").reply(new Error("timeout"));
    expect(h.transport.reconnect).not.toHaveBeenCalled();
    h.controller.refresh();
    h.take("sync").reply(null, { ok: false, error: "Not a room member" });
    expect(h.transport.reconnect).toHaveBeenCalledOnce();
    expect(h.state.connected).toBe(false);
  });

});


describe('session migration and snapshot refresh policy',()=>{
 it('resumes an existing Abyss memberId session and migrates the saved credential while retaining the storage key',()=>{
  const data=new Map([[roomSessionKey('abyss'),JSON.stringify({code:room().code,memberId:'member-id',token:'seat-token'})]]);
  const h=fixture('abyss',data);
  h.emit('connect');
  expect(h.take('resume').payload).toEqual({code:room().code,id:'member-id',token:'seat-token'});
  // Recreate the resume to provide the ACK after simulating a network reconnect.
  h.emit('disconnect');h.emit('connect');
  h.take('resume').reply(null,sessionReply());
  expect(h.state).toMatchObject({memberId:'member-id',savedSessionCode:room().code,connected:true});
  h.controller.request('leave');h.take('leave').reply(null,{ok:true});
  h.take('list').reply(null,{ok:true,rooms:[]});
  h.controller.request('join',{code:room().code,name:'Guest'});
  h.take('join').reply(null,sessionReply());
  expect(JSON.parse(data.get('bgh-room-session')!)).toEqual({code:room().code,id:'member-id',token:'seat-token'});
 });
 it('retains SPL session on transient resume rejection; only terminal failure forgets the seat',()=>{
  const data=new Map([[roomSessionKey('spl'),JSON.stringify({code:room().code,id:'member-id',token:'seat-token'})]]);
  const h=fixture('spl',data);h.emit('connect');
  h.take('resume').reply(null,{ok:false,error:'Too many requests'});
  expect(h.state.savedSessionCode).toBe(room().code);
  expect(h.transport.reconnect).toHaveBeenCalledWith(1500);
  h.emit('disconnect');h.emit('connect');h.take('resume').reply(null,{ok:false,error:'Invalid session'});
  expect(data.has(roomSessionKey('spl'))).toBe(false);
  expect(h.state).toMatchObject({connected:true,savedSessionCode:null,error:'Invalid session'});
 });
 it('ignores stale kick, clears kicked seat, rejects late mutation acknowledgement and keeps notice after reconnect',()=>{
  const h=joined('abyss');
  h.controller.request('ready',{ready:true});const old=h.take('ready');
  h.emitRaw('kicked','OTHER','Other room');
  expect(h.state.savedSessionCode).toBe(room().code);
  h.emitRaw('kicked',room().code,'Removed by host');
  expect(h.state).toMatchObject({room:null,savedSessionCode:null,error:'Removed by host',connected:false});
  old.reply(null,roomReply(room(10)));
  h.emit('disconnect');h.emit('connect');
  h.take('list').reply(null,{ok:true,rooms:[]});
  expect(h.state).toMatchObject({room:null,connected:true,error:'Removed by host'});
 });
 it('does not let an equal revision sync replace a newer snapshot and accepts policy-enabled equal revision broadcasts',()=>{
  const h=joined('spl');h.controller.refresh();const sync=h.take('sync');
  h.emit('state',room(1,1,room().code,2));
  expect(h.state.room?.seat).toBe(2);
  sync.reply(null,roomReply(room(1,1,room().code,3)));
  expect(h.state.room?.seat).toBe(2);
 });
});
