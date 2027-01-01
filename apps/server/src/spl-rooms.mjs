import {lobbyReadiness} from '../../../packages/game-core/dist/index.js';
import {applyRoomSettings} from './room-settings.mjs';
import {systemClock, normalizeRoomCode, validatePlayerName, validateRoomVisibility, validateTurnSeconds, RoomSnapshots} from './room-lifecycle.mjs';
import {validRequest, RequestLimits, publicError} from './spl-security.mjs';
import {buildTimeline} from './spl-timeline.mjs';
import {gameBotWorkers} from './bots/worker-pool.mjs';
import {createRoomBotJobs} from './bots/room-bot-jobs.mjs';
import {randomBytes, randomInt} from 'node:crypto';
import {setupGame, applyAction, viewFor, activePlayerId, chooseBotAction, results, recordStats, BOT_LEVELS} from '@boardgame-hub/salt-pepper-lime';
// Client receives only the current public view; bot history stays on the server.
function clientView(state,id){const v=viewFor(state,id);delete v.publicReveals;return v;}
export const TURN_MS=30000, CHALLENGE_MS=15000, GRACE_MS=30000, EMPTY_MS=300000;
export class SplRooms {
  rooms=new Map();
  constructor({now=systemClock,path}={}) {
    this.now=now;
    if(!path)return;
    this.snapshots=new RoomSnapshots(path,'spl_rooms',{busyTimeout:true,synchronousFull:true});
    for(const r of this.snapshots.load()){
      for(const m of r.members){
        m.socket=null;
        if(!m.bot&&!m.left)m.disconnectedAt??=now();
        if(!r.state)m.ready=!!m.bot;
      }
      r.emptySince??=now();
      // Do not replay an old animation or expire a connected human's old deadline after restart.
      r.previous=null;r.timeline=null;r.availableAt=now();
      if(r.state)this.resetDeadline(r);else r.deadline=0;
      this.rooms.set(r.code,r);
    }
  }
  save(r){this.snapshots?.save({...r,members:r.members.map(m=>({...m,socket:null})),previous:null,timeline:null});}
  delete(code){this.snapshots?.delete(code);this.rooms.delete(code);}
  close(){this.snapshots?.close();}
  create(name,socket,visibility='private',turnSeconds){validateRoomVisibility(visibility);const limit=validateTurnSeconds(turnSeconds);if(this.rooms.size>=500)throw Error('Room limit reached');let code;do{code=randomBytes(4).toString('hex').toUpperCase()}while(this.rooms.has(code));const r={code,visibility,turnSeconds:limit,members:[],state:null,revision:0,touched:this.now(),availableAt:0,choosing:null,deadline:0,matchId:0,emptySince:null};const m=this.add(r,name,socket);r.host=m.id;this.rooms.set(code,r);this.save(r);return {r,m};}
  listPublic(){return [...this.rooms.values()].filter(r=>r.visibility==='public'&&!r.state&&r.members.length<6&&r.members.some(m=>!m.bot&&m.socket)).map(r=>({code:r.code,seats:r.members.length,...(r.roomName?{name:r.roomName}:{})}));}
  get(code){const r=this.rooms.get(normalizeRoomCode(code));if(!r)throw Error('Room not found');return r;}
  add(r,name,socket){if(r.state||r.members.length>=6)throw Error('Room is full or started');const playerName=validatePlayerName(name,'Enter a name (1–24 characters)');const m={id:randomBytes(12).toString('hex'),token:randomBytes(32).toString('hex'),name:playerName,socket,ready:false,bot:false};r.members.push(m);this.touch(r);return m;}
  member(r,socket){const m=r.members.find(m=>!m.bot&&m.socket===socket);if(!m)throw Error('Not a room member');return m;}
  touch(r){r.revision++;r.touched=this.now();r.emptySince=r.members.some(x=>!x.bot&&x.socket)?null:r.emptySince??r.touched;if(this.rooms.has(r.code))this.save(r);}
  transfer(r){if(r.members.some(x=>x.id===r.host&&!x.bot&&x.socket))return;const next=r.members.find(x=>!x.bot&&x.socket);if(next)r.host=next.id;}
  disconnect(r,m,leave=false,now=this.now()){m.socket=null;m.disconnectedAt=now;if(leave){m.left=true;m.token=null;if(!r.state)r.members=r.members.filter(x=>x!==m);}this.transfer(r);this.touch(r);}
  remove(r,m,id){this.hostOnly(r,m);if(r.state)throw Error('Match started');const target=r.members.find(x=>x.id===id&&x.id!==m.id);if(!target)throw Error('Unknown player');r.members=r.members.filter(x=>x!==target);target.token=null;this.touch(r);return target;}
  rematch(r,m,now=this.now()){this.hostOnly(r,m);if(r.state?.phase!=='finished'||now<r.availableAt)throw Error('Match not finished');r.members=r.members.filter(x=>x.bot||!x.left);for(const x of r.members)x.ready=x.bot;r.state=null;r.stats={};r.previous=null;r.timeline=null;r.choosing=null;r.availableAt=0;r.deadline=0;this.touch(r);}
  resetDeadline(r){const limit=r.turnSeconds??TURN_MS/1000;r.deadline=!r.state||r.state.phase==='finished'||limit===0?0:r.availableAt+(r.state.phase==='challenge'?CHALLENGE_MS:limit*1000);}
  begin(r,m,version,now=this.now()){if(!r.state||r.state.phase!=='challenge'||activePlayerId(r.state)!==m.id||r.state.version!==version||now<r.availableAt||r.choosing||(r.deadline>0&&now>=r.deadline))throw Error('Not your challenge');r.choosing=m.id;r.deadline=r.turnSeconds===0?0:now+CHALLENGE_MS;this.touch(r);}
  autoAt(r,m){if(m.bot||m.left)return r.availableAt+800;if(!m.socket)return Math.max(r.availableAt,m.disconnectedAt+GRACE_MS);return r.deadline||Infinity;}
  // Injectable policy for regression tests; bots retain their own public memory.
  botPolicy=chooseBotAction;
  auto(r,m,now=this.now(),policy=this.botPolicy){
    if(!r.state||activePlayerId(r.state)!==m.id||now<r.availableAt||!Number.isFinite(this.autoAt(r,m))||now<this.autoAt(r,m))return false;
    const version=r.state.version;
    const fallback=r.state.phase==='challenge'?(r.choosing?{type:'CHALLENGE',aspect:'number'}:{type:'ALLOW'}):{type:'DRAW'};
    try{
      let a;
      if(!m.bot&&m.socket&&r.state.phase==='challenge'&&!r.choosing)a={type:'ALLOW'};
      else a=policy(viewFor(r.state,m.id),Math.random,m.bot?m.level:'normal');
      if(r.choosing&&a?.type!=='CHALLENGE')a={type:'CHALLENGE',aspect:Math.random()<.5?'number':'flavor'};
      this.act(r,m.id,version,a,now);
    }catch(error){
      if(r.state.version!==version)throw error;
      console.warn('SPL bot policy fallback',String(error));
      this.act(r,m.id,version,fallback,now);
    }
    return true;
  }

  resume(r,token,socket){const m=typeof token==='string'&&r.members.find(m=>!m.bot&&m.token===token);if(!m)throw Error('Invalid session');if(m.left)throw Error('Session ended');m.socket=socket;m.disconnectedAt=null;this.transfer(r);this.touch(r);return m;}
  settings(r,m,data){this.hostOnly(r,m);if(r.state)throw Error('Match started');applyRoomSettings(r,data);this.touch(r);}
  hostOnly(r,m){if(m.id!==r.host)throw Error('Host only');}
  bot(r,m,level){this.hostOnly(r,m);if(r.state||r.members.length>=6||!BOT_LEVELS.includes(level))throw Error('Cannot add bot');r.members.push({id:randomBytes(12).toString('hex'),name:`${level[0].toUpperCase()+level.slice(1)} Bot ${r.members.length}`,bot:true,level,ready:true});this.touch(r);}
  start(r,m){this.hostOnly(r,m);if(r.state||!lobbyReadiness(r.members.map(m=>({id:m.id,bot:m.bot,connected:!!m.socket,ready:m.ready})),r.host,2,6).canStart)throw Error('Waiting for ready players');r.matchId++;r.state=setupGame(r.members.map(({id,name})=>({id,name})),()=>randomInt(0,2**32)/2**32);r.stats={};r.previous=null;r.timeline=buildTimeline(null,r.state,null,null,this.now());r.availableAt=r.timeline.endAt;this.resetDeadline(r);this.touch(r);}
  act(r,id,version,action,now=this.now()){if(!r.state||version!==r.state.version||now<r.availableAt)throw Error('Wait for current state');if(!action||typeof action!=='object')throw Error('Invalid action');let a;switch(action.type){case 'PLAY':a={type:'PLAY',cardId:action.cardId,claim:{number:action.claim?.number,flavor:action.claim?.flavor}};break;case 'CHALLENGE':a={type:'CHALLENGE',aspect:action.aspect};break;case 'DRAW':case 'ALLOW':a={type:action.type};break;default:throw Error('Invalid action');}if(r.choosing&& (r.choosing!==id||a.type!=='CHALLENGE'))throw Error('Choose challenge type first');const before=r.state;const next=applyAction(before,id,a);const stats=recordStats(r.stats,before,id,a,next);const timeline=buildTimeline(before,next,a,id,now);r.state=next;r.stats=stats;r.previous=before;r.timeline=timeline;r.choosing=null;r.availableAt=r.timeline.endAt;this.resetDeadline(r);this.touch(r);}
  view(r,m){const actor=r.state&&r.members.find(x=>x.id===activePlayerId(r.state));const deadline=actor?this.autoAt(r,actor):0;return {stats:r.state?.phase==='finished'?structuredClone(r.stats):null,previousDeckCount:r.previous?Math.max(0,r.previous.deck.length-1):undefined,code:r.code,roomName:r.roomName||'',visibility:r.visibility,turnSeconds:r.turnSeconds??TURN_MS/1000,host:r.host,matchId:r.matchId,deadline:Number.isFinite(deadline)?deadline:0,revision:r.revision,deckCount:r.state?Math.max(0,r.state.deck.length-1):0,timeline:r.timeline??null,previous:r.previous&&this.now()<r.availableAt?clientView(r.previous,m.id):null,availableAt:r.availableAt,serverNow:this.now(),choosing:r.choosing,members:r.members.map(({id,name,bot,level,ready,socket,left,disconnectedAt})=>({id,name,bot,level,ready,connected:bot||!!socket,takeover:!bot&&!socket&&(left||this.now()-disconnectedAt>=GRACE_MS)})),game:r.state?clientView(r.state,m.id):null,result:r.state?.phase==='finished'?results(r.state):null};}
}
export function registerSpl(io,path){
 const ns=io.of('/spl'),store=new SplRooms({path}),jobs=new Map(),limits=new RequestLimits();
 const botJobs=createRoomBotJobs(gameBotWorkers);
 const hasHuman=(r)=>r.members.some(m=>!m.bot&&m.socket);
 function publish(r){for(const m of r.members)if(m.socket){const socket=ns.sockets.get(m.socket);if(socket)socket.emit('spl:state',store.view(r,m));}schedule(r);}
 function schedule(r,minDelay=20){
  clearTimeout(jobs.get(r.code));jobs.delete(r.code);
  if(botJobs.hasCurrent(r.code)||!r.state||!hasHuman(r))return;
  const actor=activePlayerId(r.state),m=r.members.find(x=>x.id===actor);
  if(!m||!Number.isFinite(store.autoAt(r,m)))return;
  const snapshot=r.state,revision=r.revision,match=r.matchId;
  const isCurrent=()=>store.rooms.get(r.code)===r&&r.state===snapshot&&r.revision===revision&&r.matchId===match&&hasHuman(r);
  function runAuto(policy){
   if(!isCurrent())return;
   try{if(store.auto(r,m,store.now(),policy))publish(r);else schedule(r);}
   catch(e){console.error('SPL automatic action failed',e);if(isCurrent()&&!jobs.has(r.code)){jobs.set(r.code,setTimeout(()=>schedule(r),2000));}}
  }
  const timer=setTimeout(()=>{
   jobs.delete(r.code);
   if(!isCurrent())return;
   const now=store.now();
   if(now<r.availableAt||now<store.autoAt(r,m)){schedule(r);return}
   // Connected players who simply let the challenge window expire still allow
   // the card without any bot policy, as before.
   if(!m.bot&&m.socket&&snapshot.phase==='challenge'&&!r.choosing){runAuto();return}
   const finish=(error,action)=>{
    if(!isCurrent())return;
    if(error?.code==='queue-full'||error?.code==='queue-timeout'){schedule(r,250);return}
    runAuto(()=>{if(error)throw error;return action});
   };
   try{
    botJobs.start(r.code,'spl',{view:viewFor(snapshot,m.id),level:m.bot?m.level:'normal'},isCurrent,finish);
   }catch(error){finish(error)}
  },Math.max(minDelay,store.autoAt(r,m)-store.now()));
  jobs.set(r.code,timer);
 }
 ns.on('connection',socket=>{let code=null, count=0, since=Date.now();const bind=(event,fn)=>socket.on(event,(d,ack)=>{if(typeof ack!=='function')return;const now=Date.now();if(now-since>10000){count=0;since=now}const address=socket.handshake.address||'unknown';if(++count>50||!limits.allow('ip:'+address,600,10000,now))return ack({ok:false,error:'Too many requests'});if(!validRequest(event,d))return ack({ok:false,error:'Invalid request'});if(['spl:create','spl:join','spl:resume'].includes(event)&&!limits.allow('entry:'+address,60,60000,now))return ack({ok:false,error:'Too many room requests'});if(event==='spl:create'&&!limits.allow('create:'+address,12,60000,now))return ack({ok:false,error:'Too many room requests'});try{ack({ok:true,...fn(d)});}catch(e){const error=publicError(e);if(error==='Request failed')console.error('SPL request failed',event,e?.name);ack({ok:false,error});}});const current=()=>{const r=store.get(code);return [r,store.member(r,socket.id)]};const enter=(r,m)=>{const host=r.host;store.transfer(r);if(host!==r.host)store.touch(r);code=r.code;publish(r);return {room:store.view(r,m),id:m.id,token:m.token};};const fresh=()=>{if(code)throw Error('Already in room');};
 bind('spl:list',()=>({rooms:store.listPublic()}));
 bind('spl:create',d=>{fresh();const {r,m}=store.create(d.name,socket.id,d.visibility??'private',d.turnSeconds);return enter(r,m)});
 bind('spl:join',d=>{fresh();const r=store.get(d.code);return enter(r,store.add(r,d.name,socket.id))});
 bind('spl:resume',d=>{const r=store.get(d.code);const attached=r.members.find(m=>!m.bot&&!m.left&&m.token===d.token&&m.socket===socket.id);if(attached&&code===r.code)return {room:store.view(r,attached),id:attached.id,token:attached.token};fresh();const previous=r.members.find(x=>!x.bot&&x.token===d.token)?.socket;const m=store.resume(r,d.token,socket.id);if(previous&&previous!==socket.id){const old=ns.sockets.get(previous);if(old){old.emit('spl:replaced');old.disconnect();}}return enter(r,m)});
 bind('spl:sync',()=>{const [r,m]=current();return {room:store.view(r,m)}});
 bind('spl:settings',d=>{const [r,m]=current();store.settings(r,m,d);publish(r);return {room:store.view(r,m)};});
 bind('spl:ready',d=>{const [r,m]=current();if(r.state)throw Error('Match started');m.ready=d.ready===true;store.touch(r);publish(r);return {}});
 bind('spl:bot',d=>{const [r,m]=current();store.bot(r,m,d.level);publish(r);return {}});
 bind('spl:remove',d=>{const [r,m]=current();const target=store.remove(r,m,d.id);if(target.socket){const old=ns.sockets.get(target.socket);if(old){old.emit('spl:kicked');old.disconnect();}}publish(r);return {}});
 bind('spl:rematch',()=>{const [r,m]=current();store.rematch(r,m);publish(r);return {}});
 bind('spl:start',()=>{const [r,m]=current();store.start(r,m);publish(r);return {}});
 bind('spl:challenge:begin',d=>{const [r,m]=current();if(d.matchId!==r.matchId)throw Error('Old match');store.begin(r,m,d.version);publish(r);return {}});
 bind('spl:act',d=>{const [r,m]=current();if(d.matchId!==r.matchId||(r.deadline>0&&Date.now()>=r.deadline))throw Error('Turn expired or old match');store.act(r,m.id,d.version,d.action);publish(r);return {}});
 bind('spl:leave',()=>{const [r,m]=current();store.disconnect(r,m,true);code=null;publish(r);return {}});
 socket.on('disconnect',()=>{if(!code)return;const r=store.rooms.get(code);const m=r?.members.find(x=>x.socket===socket.id);if(m){store.disconnect(r,m);publish(r);}});
 });
 const sweep=setInterval(()=>{limits.sweep();for(const [code,r] of store.rooms)if(r.emptySince!==null&&store.now()-r.emptySince>=(r.state?7*86400000:3600000)){
  clearTimeout(jobs.get(code));jobs.delete(code);botJobs.cancel(code);store.delete(code);
 }},10000);sweep.unref();
 const close=store.close.bind(store);store.close=()=>{clearInterval(sweep);for(const timer of jobs.values())clearTimeout(timer);jobs.clear();botJobs.close();store.rooms.clear();close();};
 return store;}


