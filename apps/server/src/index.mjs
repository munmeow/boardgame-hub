import {registerLastMoon} from './the-last-moon-rooms.mjs';
import {registerGemstone} from './gemstone-rooms.mjs';
import {registerMosaic} from './mosaic-rooms.mjs';
import {registerRail} from './rail-rooms.mjs';
import {registerSpl} from "./spl-rooms.mjs";
import express from 'express';
import {registerPublicRoomDirectory} from './public-room-directory.mjs';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'node:url';
import { RoomStore } from './room-store.mjs';
import { Rooms } from './rooms.mjs';
import { fallbackBotAction, normalizeBotAction } from './bot-action.mjs';
import { gameBotWorkers } from './bots/worker-pool.mjs';
import { createRoomBotJobs } from './bots/room-bot-jobs.mjs';
const origins=(process.env.WEB_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(s=>s.trim()).filter(Boolean);
const app=express();
app.get('/health',(_req,res)=>res.json({ok:true,service:'boardgame-hub-server'}));
const http=createServer(app);
const io=new Server(http,{cors:{origin:origins},allowRequest:(req,cb)=>cb(null,!req.headers.origin||origins.includes(req.headers.origin)),maxHttpBufferSize:16*1024});
const dbPath = process.env.ROOM_DB_PATH || fileURLToPath(new URL('../data/rooms.sqlite', import.meta.url));
const store = new RoomStore(dbPath);
const configuredTurnMs = Number(process.env.TURN_MS ?? 45_000);
const turnMs = Number.isSafeInteger(configuredTurnMs) && configuredTurnMs > 0 ? Math.min(configuredTurnMs, 300_000) : 45_000;
const splRooms=registerSpl(io,dbPath);
const railRooms=registerRail(io,dbPath);
const mosaicRooms=registerMosaic(io,dbPath);
const gemstoneRooms=registerGemstone(io,dbPath);
const moonRooms=registerLastMoon(io);
const rooms=new Rooms({animationLocks:true, store, turnMs});
rooms.sweep();
registerPublicRoomDirectory(app,origins,{
 'abyss-relay':()=>rooms.publicRooms(),
 'salt-pepper-lime':()=>splRooms.listPublic(),
 'rail-and-ticket':()=>railRooms.listPublic(),
 'mosaic':()=>mosaicRooms.listPublic(),
 'astral-dominion':()=>gemstoneRooms.listPublic(),
 'the-last-moon':()=>moonRooms.listPublic(),
});
const jobs=new Map();
const clocks = new Map();
const isAutomated = (room, member) => member.isBot || room.takeoverPlayerId === member.playerId;
const botJobs=createRoomBotJobs(gameBotWorkers);
function schedule(room){
  if(jobs.has(room.code)||botJobs.hasCurrent(room.code)||room.state?.phase!=='playing'||!room.members.some(m=>m.socketId))return;
  const bot=room.members.find(m=>isAutomated(room,m)&&m.playerId===room.state.players[room.state.currentPlayerIndex].id);
  if(!bot)return;
  const timer=setTimeout(()=>{
    jobs.delete(room.code);
    if(rooms.rooms.get(room.code)!==room||room.state?.phase!=='playing'||!room.members.some(m=>m.socketId))return;
    const current=room.members.find(m=>isAutomated(room,m)&&m.playerId===room.state.players[room.state.currentPlayerIndex].id);
    if(!current)return;
    const version=room.version;
    const useFallback = room.botFailure?.version === version && room.botFailure.attempts >= 2;
    if (!current.isBot || useFallback) {
      try {
        rooms.persist(room.code, () => rooms.botAct(room, version, fallbackBotAction(room.state)));
      } catch (error) {
        console.error('Unable to commit fallback turn action', error);
      }
      publish(room);
      return;
    }
    const started=Date.now();
    const timeoutMs=current.difficulty==='expert'?60000:15000;
    const failed=(error)=>{
      if(room.version!==version)return;
      const attempts=(room.botFailure?.version===version?room.botFailure.attempts:0)+1;
      room.botFailure={version,attempts};
      console.error('Bot decision failed', {room:room.code,difficulty:current.difficulty,stage:room.state.turnStage,attempts,elapsedMs:Date.now()-started,error:String(error)});
    };
    const isCurrent=()=>rooms.rooms.get(room.code)===room&&room.version===version&&room.state?.phase==='playing'&&
      room.members.some(m=>m.socketId)&&room.members.includes(current)&&isAutomated(room,current)&&
      room.state.players[room.state.currentPlayerIndex].id===current.playerId;
    const finish=(error,action)=>{
      if(!isCurrent())return;
      if(error?.code==='queue-full'||error?.code==='queue-timeout'){schedule(room);return;}
      try {
        if(error)throw error;
        const normalized=normalizeBotAction(action,room.state);
        if(!normalized)throw new Error('Invalid bot action');
        const player=room.state.players[room.state.currentPlayerIndex];
        if(process.env.BOT_TRACE==='1' || normalized.type==='DECLARE_DIRECTION') {
          console.info('[Bot decision]', JSON.stringify({room:room.code,version,difficulty:current.difficulty,round:room.state.round,stage:room.state.turnStage,oxygen:room.state.oxygen,lastTurn:room.state.lastTurn,position:player.diver.position,cargo:player.cargo.length,action:normalized,elapsedMs:Date.now()-started}));
        }
        rooms.persist(room.code, () => rooms.botAct(room,version,normalized));
        room.botFailure=null;
      } catch(error){failed(error);}
      publish(room);
    };
    try {
      botJobs.start(room.code,'abyss',{state:room.state,history:room.history||[],difficulty:current.difficulty},isCurrent,finish,{timeoutMs});
    } catch(error){finish(error);}
  },Math.max(700,(room.availableAt||0)-Date.now()+100));
  jobs.set(room.code,timer);
}
function scheduleTurnClock(room) {
  const queued = clocks.get(room.code);
  const deadline = rooms.takeoverDeadline(room);
  if (deadline != null && queued?.deadline === deadline) return;
  if (queued) {
    clearTimeout(queued.timer);
    clocks.delete(room.code);
  }
  if (deadline == null || !room.members.some(member => member.socketId)) return;
  const timer = setTimeout(() => {
    clocks.delete(room.code);
    if (rooms.rooms.get(room.code) !== room || rooms.takeoverDeadline(room) !== deadline) return;
    try {
      const changed = rooms.persist(room.code, () => rooms.takeOver(room) ?? room);
      publish(changed);
    } catch (error) {
      console.error('Unable to start AFK takeover', error);
      room.turnDeadline = Date.now() + 1000;
      publish(room);
    }
  }, Math.max(0, deadline - Date.now()));
  clocks.set(room.code, { deadline, timer });
}

const publish = room => {
  io.to(room.code).emit('room:state', rooms.view(room));
  scheduleTurnClock(room);
  schedule(room);
};
io.on('connection',socket=>{
  let count=0, windowStart=Date.now();
  const handle=(event,fn)=>socket.on(event,(data,ack)=>{
    if(typeof ack!=='function') return;
    if(Date.now()-windowStart>10_000){count=0;windowStart=Date.now();}
    if(++count>60){ack({ok:false,error:'Too many requests'});return;}
    try{if(!data||typeof data!=='object') throw new Error('Invalid request'); const result=fn(data); ack({ok:true,...result});}catch(error){ack({ok:false,error:error instanceof Error?error.message:'Request failed'});}
  });
  const save = (d, operation) => rooms.persist(d.code, operation);
  const enter=({room,member})=>{socket.join(room.code);publish(room);return {memberId:member.id,token:member.token,room:rooms.view(room)};};
  handle('room:create',d=>enter(rooms.persist(null, () => rooms.create(socket.id,d.name,d.visibility,d.turnSeconds))));
  handle('room:list', () => ({ rooms: rooms.publicRooms() }));
  handle('room:join',d=>enter(save(d, () => rooms.join(socket.id,d.code,d.name))));
  handle('room:resume',d=>{
    const resumed=save(d, () => rooms.resume(socket.id,d.code,d.token));
    if(resumed.previousSocketId && resumed.previousSocketId!==socket.id){
      const previous=io.sockets.sockets.get(resumed.previousSocketId);
      if(previous){previous.leave(resumed.room.code);previous.emit('room:replaced',{code:resumed.room.code});previous.disconnect(true);}
    }
    return enter(resumed);
  });
  handle('room:settings',d=>{const room=save(d,()=>rooms.settings(socket.id,d.code,d));publish(room);return {room:rooms.view(room)};});
  handle('room:ready',d=>{const room=save(d, () => rooms.ready(socket.id,d.code,d.ready));publish(room);return {room:rooms.view(room)};});
  handle('room:bot:add',d=>{const room=save(d, () => rooms.addBot(socket.id,d.code,d.difficulty));publish(room);return {room:rooms.view(room)};});
  handle('room:bot:remove',d=>{const room=save(d, () => rooms.removeBot(socket.id,d.code,d.id));publish(room);return {room:rooms.view(room)};});
  handle('room:sync',d=>{const room=rooms.get(d.code);rooms.member(room,socket.id);return {room:rooms.view(room)};});
  handle('room:kick',d=>{
    const {room,target}=save(d, () => rooms.kick(socket.id,d.code,d.id));
    const kicked=target.socketId?io.sockets.sockets.get(target.socketId):null;
    if(kicked){
      kicked.emit('room:kicked',{code:room.code,message:'You were removed from the room by the host.'});
      kicked.leave(room.code);
    }
    console.info('[Room kick]',{room:room.code,memberId:target.id});
    publish(room);
    return {room:rooms.view(room)};
  });
  handle('room:leave',d=>{const room=save(d, () => rooms.leave(socket.id,d.code));socket.leave(String(d.code).trim().toUpperCase());if(room)publish(room);return {};});
  handle('room:reset',d=>{const room=save(d, () => rooms.resetLobby(socket.id,d.code));publish(room);return {room:rooms.view(room)};});
  handle('room:rematch',d=>{const room=save(d, () => rooms.rematch(socket.id,d.code));publish(room);return {room:rooms.view(room)};});
  handle('room:start',d=>{const room=save(d, () => rooms.start(socket.id,d.code));publish(room);return {room:rooms.view(room)};});
  handle('game:action',d=>{const {room,action}=save(d, () => rooms.act(socket.id,d.code,d.version,d.action,d.duration)); const view=rooms.view(room);io.to(room.code).emit('game:committed',{version:room.version,action,room:view});publish(room);return {room:view};});
  socket.on('disconnect', () => {
    for (const room of rooms.disconnect(socket.id)) {
      try {
        store.save(room);
      } catch (error) {
        console.error('Unable to save room after disconnect', error);
      }
      publish(room);
    }
  });
});
setInterval(() => {
  try {
    rooms.sweep();
  } catch (error) {
    console.error('Unable to expire rooms', error);
  }
}, 60_000).unref();
const port=Number(process.env.PORT||3001);
http.listen(port,'0.0.0.0',()=>console.log(`Boardgame Hub server listening on ${http.address().port}`));


