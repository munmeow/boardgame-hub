import {TURN_SECONDS} from '../../../packages/game-core/dist/index.js';
export {TURN_SECONDS};
import {seatFields} from './room-lifecycle-policy.mjs';
import {RoomLifecycle} from './room-lifecycle-core.mjs';
import {applyRoomSettings} from './room-settings.mjs';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {randomBytes} from 'node:crypto';

export const systemClock = () => Date.now();
export const normalizeRoomCode = code => String(code).trim().toUpperCase();
export function validatePlayerName(name, message = 'Name must be 1–24 characters') {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 24) throw Error(message);
  return name.trim();
}
export function validateRoomVisibility(visibility) {
  if (visibility !== 'private' && visibility !== 'public') throw Error('Invalid visibility');
}
export function validateTurnSeconds(value, fallback=0, allowUnlimited=true) {
  if(value===undefined)return fallback;
  if(!TURN_SECONDS.includes(value)||(!allowUnlimited&&value===0))throw Error('Invalid turn limit');
  return value;
}
const allowedTables = new Set(['rooms','rail_rooms','mosaic_rooms','gemstone_rooms','spl_rooms']);

// Share prepared statements, not snapshot formats: the existing tables are unchanged.
export class RoomSnapshots {
  constructor(path, table, {busyTimeout = false, synchronousFull = false} = {}) {
    if (!allowedTables.has(table)) throw Error('Unknown room snapshot table');
    if (path !== ':memory:') mkdirSync(dirname(path), {recursive:true});
    this.db = new DatabaseSync(path);
    if (busyTimeout) this.db.exec('PRAGMA busy_timeout = 5000');
    this.db.exec('PRAGMA journal_mode = WAL');
    if (synchronousFull) this.db.exec('PRAGMA synchronous = FULL');
    this.db.exec(`CREATE TABLE IF NOT EXISTS ${table} (code TEXT PRIMARY KEY, snapshot TEXT NOT NULL)`);
    this.read = this.db.prepare(`SELECT snapshot FROM ${table}`);
    this.upsert = this.db.prepare(`INSERT INTO ${table} (code, snapshot) VALUES (?, ?) ON CONFLICT(code) DO UPDATE SET snapshot = excluded.snapshot`);
    this.remove = this.db.prepare(`DELETE FROM ${table} WHERE code = ?`);
  }
  load() { return this.read.all().map(({snapshot}) => JSON.parse(snapshot)); }
  save(room) { this.upsert.run(room.code, JSON.stringify(room)); }
  delete(code) { this.remove.run(code); }
  close() { this.db.close(); }
}

const seatToken = () => randomBytes(32).toString('hex');

export class PersistentSeatRooms extends RoomLifecycle {
  rooms = new Map();
  constructor(path, {table, capacity, difficulties, graceMs, now, fields=seatFields,
    snapshotStore, restoreRoom, serializeRoom}={}) {
    super(fields);
    Object.assign(this, {capacity, difficulties, graceMs, now: now ?? systemClock});
    // A game can retain its on-disk schema and restore policy without a separate room store base.
    this.serializeRoom=serializeRoom??(room=>({...room,members:room.members.map(member=>({...member,socket:null}))}));
    this.snapshots=snapshotStore??(path?new RoomSnapshots(path,table,{busyTimeout:true,synchronousFull:true}):null);
    if (!this.snapshots) return;
    for (const room of this.snapshots.load()) {
      if(restoreRoom) restoreRoom(room,this);
      else {
        for (const member of room.members) {
          member.socket = null;
          if (!member.bot && !member.left) member.disconnectedAt ??= this.now();
          if (!room.game) member.ready = !!member.bot;
        }
        room.turnKey=null;room.turnDeadline=null;
      }
      this.rooms.set(room.code, room);
    }
  }
  save(room) {
    this.snapshots?.save(this.serializeRoom(room));
  }
  // For games that must commit an entire mutation atomically to the snapshot store.
  // Roll back in-place so scheduled jobs retaining the room reference see the restored state.
  persistMutation(code, mutate, normalize=normalizeRoomCode) {
    if(!this.snapshots)return mutate();
    const existing=this.rooms.get(normalize(code));
    const previous=existing&&structuredClone(existing);
    const result=mutate();
    const room=result?.room??result;
    try {
      if(room)this.save(room);
      else if(existing)this.snapshots.delete(existing.code);
    } catch(error) {
      if(existing){
        for(const key of Object.keys(existing))if(!(key in previous))delete existing[key];
        Object.assign(existing,previous);
        this.rooms.set(existing.code,existing);
      } else if(room)this.rooms.delete(room.code);
      console.error('Unable to save room',error);
      throw Error('Room storage is temporarily unavailable');
    }
    return result;
  }
  delete(code) { this.rooms.delete(code); this.snapshots?.delete(code); }
  close() { this.snapshots?.close(); }
  listPublic() {
    return this.publicLobby(this.capacity);
  }
  get(code) {
    const room=this.rooms.get(normalizeRoomCode(code));
    if(!room) throw Error('Room not found');
    return room;
  }
  // A decision clock differs from the disconnected-seat grace period.
  // Keep the same deadline throughout an active seat's multi-step turn.
  turnKey(room) { return null; }
  updateTurnClock(room) {
    const key=room.turnSeconds&&room.members.some(m=>m.socket)?this.turnKey(room):null;
    if(key==null){room.turnKey=null;room.turnDeadline=null;return;}
    if(room.turnKey!==key||room.turnDeadline==null){
      room.turnKey=key;room.turnDeadline=this.now()+room.turnSeconds*1000;
    }
  }
  timedOut(room,member,now=this.now()) {
    return !!member.socket&&room.turnDeadline!=null&&now>=room.turnDeadline;
  }
  automated(room,member,now=this.now()) {
    return !!member&&(member.bot||this.takeover(member,now)||this.timedOut(room,member,now));
  }
  clockDue(room,now=this.now()) {
    return room.turnDeadline!=null&&room.turnDeadline>now?room.turnDeadline:Infinity;
  }
  clockView(room) {
    return {turnSeconds:room.turnSeconds??0,turnDeadline:room.turnDeadline??null,serverNow:this.now()};
  }
  touch(room) {
    this.updateTurnClock(room);
    room.revision++;
    room.touched=this.now();
    if(this.rooms.has(room.code)) this.save(room);
  }
  settings(room,member,data) { this.host(room,member);if(room.game)throw Error('Match started');applyRoomSettings(room,data);this.touch(room); }
  host(room,member) { this.authorizeHost(room,member); }
  create(name,socket,visibility='private',turnSeconds) {
    validateRoomVisibility(visibility);
    const limit=validateTurnSeconds(turnSeconds);
    if(this.rooms.size>=250) throw Error('Room limit');
    let code;
    do { code=randomBytes(4).toString('hex').toUpperCase(); } while(this.rooms.has(code));
    const r={code,visibility,turnSeconds:limit,members:[],game:null,revision:0,match:0,touched:this.now()};
    const m=this.join(r,name,socket);
    r.host=m.id;
    this.rooms.set(code,r);
    this.save(r);
    return {r,m};
  }
  join(room,name,socket) {
    if(room.game||room.members.length>=this.capacity) throw Error('Room full or started');
    const playerName=validatePlayerName(name);
    if(room.members.some(m=>m.socket===socket)) throw Error('Already joined');
    const m={id:seatToken(),token:seatToken(),name:playerName,socket,bot:false,ready:false,disconnectedAt:null};
    room.members.push(m);
    this.touch(room);
    return m;
  }
  takeover(m,now=this.now()) { return !m.bot&&!m.socket&&(!!m.left||(m.disconnectedAt!=null&&now-m.disconnectedAt>=this.graceMs)); }
  transfer(room,now=this.now()) {
    const host=room.members.find(m=>m.id===room.host);
    if(host&&!this.takeover(host,now)) return false;
    const next=this.connectedHost(room);
    if(!next||next.id===room.host) return false;
    room.host=next.id;
    return true;
  }
  expire(room,now=this.now()) {
    let changed=this.transfer(room,now);
    for(const member of room.members) {
      const takeover=this.takeover(member,now);
      if(!!member.takeover!==takeover) { member.takeover=takeover; changed=true; }
    }
    if(changed) this.touch(room);
    return changed;
  }
  resume(room,token,socket) {
    const m=this.findSession(room,token);
    if(m?.left)throw Error('Invalid session');
    if(!m) throw Error('Invalid session');
    this.expire(room);
    const previous=m.socket;
    m.socket=socket; m.disconnectedAt=null; m.takeover=false;
    this.transfer(room); this.touch(room);
    return {m,previous};
  }
  disconnect(room,member,leave=false,now=this.now()) {
    member.socket=null; member.disconnectedAt=now;
    if(leave) {
      member.left=true; member.token=null;
      if(!room.game) room.members=room.members.filter(x=>x!==member);
    }
    this.expire(room,now); this.touch(room);
  }
  ready(room,member,ready) {
    if(room.game) throw Error('Match started');
    member.ready=ready===true;
    this.touch(room);
  }
  addBot(room,member,level) {
    this.host(room,member);
    if(room.game||room.members.length>=this.capacity||!this.difficulties.includes(level)) throw Error('Cannot add bot');
    room.members.push({id:seatToken(),name:level[0].toUpperCase()+level.slice(1)+' Bot',bot:true,level,ready:true});
    this.touch(room);
  }
  assertStartable(room,member) {
    this.host(room,member);
    if(room.game||!this.readiness(room,2,this.capacity).canStart) throw Error('Waiting for players');
  }
  graceDeadlines(room) {
    return room.members.filter(m=>!m.bot&&!m.left&&!m.socket&&!m.takeover&&m.disconnectedAt!=null).map(m=>m.disconnectedAt+this.graceMs);
  }
}


