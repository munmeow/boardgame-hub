import {randomBytes,randomInt} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {registerSeatSocket} from './room-seat-socket.mjs';
import {PersistentSeatRooms} from './room-lifecycle.mjs';
import {engine,createEngine,validateOnlineDeck,defaultOnlineDeck,nightSchedule,closeNightSlot,botAction} from '../../../packages/the-last-moon/dist/index.js';
import {nightCue,actionMs,nightTimeline} from './the-last-moon-narration.mjs';
const rng=()=>randomInt(0,2**32)/2**32;
export class LastMoonRooms extends PersistentSeatRooms {
 constructor({now=()=>performance.now()}={}){super(null,{capacity:10,difficulties:[],graceMs:120000,now});}
 create(name,socket){
  if(this.rooms.size>=250)throw Error('Room limit');
  let code;do{code=randomBytes(3).toString('hex').toUpperCase()}while(this.rooms.has(code));
  const r={code,visibility:'private',members:[],game:null,revision:0,match:0,touched:this.now()};
  const m=this.join(r,name,socket);r.host=m.id;this.rooms.set(code,r);return {r,m};
 }
 addBot(){throw Error('No lobby bots');}
 remove(r,m,id){this.host(r,m);if(r.game)throw Error('Match started');const target=r.members.find(x=>x.id===id&&this.takeover(x));if(!target)throw Error('Cannot remove player');r.members=r.members.filter(x=>x!==target);r.deck=null;r.members.forEach(x=>x.ready=false);this.touch(r);}
 join(r,name,socket){const m=super.join(r,name,socket);r.deck=null;r.members.forEach(x=>x.ready=false);return m;}
 disconnect(r,m,leave=false,now=this.now()){this.pump(r);super.disconnect(r,m,leave,now);if(leave&&!r.game){r.deck=null;r.members.forEach(x=>x.ready=false);}this.pump(r);}
 resume(r,token,socket){this.pump(r);const result=super.resume(r,token,socket);this.pump(r);return result;}
 configure(r,m,deck){this.host(r,m);if(r.game||!validateOnlineDeck(r.members.length,deck))throw Error('Invalid deck');r.deck=[...deck];r.members.forEach(x=>x.ready=false);this.touch(r);}
 start(r,m){
  this.assertStartable(r,m);if(r.members.length<3||r.members.some(x=>!x.ready))throw Error('Waiting for ready players');
  const deck=r.deck??defaultOnlineDeck(r.members.length);
  if(!validateOnlineDeck(r.members.length,deck))throw Error('Invalid deck');
  r.game=createEngine(deck).setup(r.members.map(({id,name})=>({id,name})),rng);r.match++;r.chat=[];r.deadline=null;r.remaining=null;r.narration=null;r.introVariant=randomInt(1,6);r.dawnVariant=randomInt(1,6);this.touch(r);r.phaseStartRevision=r.revision;
 }
 rematch(r,m){this.host(r,m);if(r.game?.phase!=='finished')throw Error('Match not finished');r.members=r.members.filter(x=>!x.left);r.members.forEach(x=>x.ready=false);r.game=null;r.chat=[];r.deck=null;r.deadline=null;r.remaining=null;r.narration=null;r.introVariant=randomInt(1,6);r.dawnVariant=randomInt(1,6);this.touch(r);}
 paused(r){return r.members.some(m=>!m.socket&&!this.takeover(m));}
 cue(r,stage,at){
  const role=nightSchedule(r.game.cards.map(c=>c.role))[r.game.step];
  r.narration=nightCue(stage,role,stage==='intro'?r.introVariant:r.dawnVariant);
  r.deadline=at+r.narration.durationMs;r.remaining=null;this.touch(r);
 }
 gated(r){return !!r.narration&&r.narration.stage!=='action';}
 pump(r){
  if(!r.game||r.game.phase==='finished')return;
  const now=this.now();
  if(this.paused(r)){if(r.deadline!=null){r.remaining=Math.max(0,r.deadline-now);r.deadline=null;}return;}
  if(r.narration&&r.deadline==null){r.deadline=now+(r.remaining??r.narration.durationMs);r.remaining=null;}
  if(r.game.phase==='night'&&!r.narration)this.cue(r,'intro',now);
  while(r.narration&&now>=r.deadline){
   const at=r.deadline,stage=r.narration.stage;
   if(stage==='intro')this.cue(r,'wake',at);
   else if(stage==='wake')this.cue(r,'action',at);
   else if(stage==='action')this.cue(r,'sleep',at);
   else if(stage==='sleep'){
    r.game=closeNightSlot(r.game,rng);
    this.cue(r,r.game.phase==='night'?'wake':'dawn',at);
   }else{r.narration=null;r.deadline=null;r.remaining=null;this.touch(r);if(r.game.phase==='discussion')r.phaseStartRevision=r.revision;}
  }
  if(this.gated(r))return;
  for(let i=0;i<50;i++){
   if(r.game.phase==='night'&&!r.narration){this.cue(r,'intro',now);break;}
   const d=engine.decision(r.game);
   if(d.kind==='finished')break;
   if(d.kind==='automatic'){if(r.game.phase==='night')break;r.game=engine.advance(r.game,rng);this.touch(r);continue;}
   const member=r.members.find(m=>d.actors.includes(m.id)&&this.takeover(m));
   if(!member)break;
   const action=botAction(engine.viewFor(r.game,member.id),rng);
   if(!action||!engine.isLegalAction(r.game,member.id,action))throw Error('Invalid bot action');
   this.applySeatAction(r,member,action);
  }
 }
 // Confirming a role or declaring discussion readiness is independent of other seats.
 // Accept a real, older snapshot of this same phase/seat only for these two intents.
 acceptsRevision(r,m,revision,action){
  if(revision===this.revisionFor(r,m))return true;
  const simultaneous=(r.game?.phase==='reveal'&&action?.type==='confirmRole')||(r.game?.phase==='discussion'&&action?.type==='readyDiscussion');
  if(!simultaneous||!Number.isSafeInteger(revision)||!Number.isSafeInteger(r.phaseStartRevision))return false;
  const publicRevision=(revision-(m.privateRevision??0))/1000;
  return Number.isSafeInteger(publicRevision)&&publicRevision>=r.phaseStartRevision&&publicRevision<=r.revision;
 }
 act(r,m,revision,action,match){
  this.pump(r);
  if(!r.game||this.paused(r)||this.gated(r)||match!==r.match||!this.acceptsRevision(r,m,revision,action)||!m.socket||!engine.isLegalAction(r.game,m.id,action))throw Error('Invalid or stale action');
  this.applySeatAction(r,m,action);
  this.pump(r);
 }
 // Bot takeover must obey exactly the same private revision rules as human actions.
 applySeatAction(r,m,action){
  const secret=r.game.phase==='night'||r.game.phase==='vote';
  const phase=r.game.phase;
  r.game=engine.applyAction(r.game,m.id,action,rng);
  if(secret&&r.game.phase===phase){m.privateRevision=(m.privateRevision??0)+1;r.touched=this.now();}else this.touch(r);
 }
 // A same-revision timing snapshot is read-only; other games retain unchanged replies.
 shouldRefreshSnapshot(r){return !!r.narration&&!this.paused(r);}
 chat(r,m,message,clientId,match){
  if(r.game?.phase!=='discussion'||this.paused(r)||!m.socket)throw Error('Chat unavailable');
  if(match!==undefined&&match!==r.match)throw Error('Invalid or stale action');
  if(typeof message!=='string'||!message.trim()||message.trim().length>500)throw Error('Invalid message');
  if(clientId!==undefined&&(typeof clientId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(clientId)))throw Error('Invalid message');
  const duplicate=clientId&&r.chat?.find(x=>x.sender===m.id&&x.clientId===clientId);
  if(duplicate){if(duplicate.text!==message.trim())throw Error('Invalid message');return false;}
  const now=this.now();if(m.lastChat!=null&&now-m.lastChat<750)throw Error('Chat rate limit');
  m.lastChat=now;r.chat??=[];r.chat.push({id:randomBytes(12).toString('hex'),sender:m.id,text:message.trim(),...(clientId?{clientId}:{})});if(r.chat.length>200)r.chat.shift();this.touch(r);return true;
 }
 revisionFor(r,m){return r.revision*1000+(m.privateRevision??0);}
 view(r,m){
  const narration=r.narration?{...r.narration,remainingMs:Math.max(0,Math.min(r.narration.durationMs,r.deadline==null?r.remaining??r.narration.durationMs:r.deadline-this.now()))}:null;
  const schedule=r.game?.phase==='night'?nightSchedule(r.game.cards.map(c=>c.role)):null;
  const night=schedule?{slot:r.game.step,total:schedule.length,timeline:nightTimeline(schedule,r.game.step,narration,r.introVariant),remainingMs:narration?.stage==='action'?narration.remainingMs:narration?.stage==='sleep'?0:actionMs,running:narration?.stage==='action'}:null;
  const game=r.game?engine.viewFor(r.game,m.id):null;
  if(game&&this.gated(r)){game.canAct=false;game.visiblePeers=[];game.canPeekCenter=false;}
  return {night,narration,self:m.id,chat:r.game?.phase==='discussion'?(r.chat??[]).map(({clientId,...entry})=>entry.sender===m.id&&clientId?{...entry,clientId}:entry):[],code:r.code,visibility:r.visibility,host:r.host,match:r.match,revision:this.revisionFor(r,m),deck:r.deck??null,paused:!!r.game&&r.game.phase!=='finished'&&this.paused(r),members:r.members.map(x=>({id:x.id,name:x.name,ready:x.ready,connected:!!x.socket,takeover:this.takeover(x)})),game};}
}

export function registerLastMoon(io,options){
 const ns=io.of('/the-last-moon'),store=new LastMoonRooms(options);
 const publish=r=>{store.pump(r);for(const m of r.members)if(m.socket)ns.sockets.get(m.socket)?.emit('the-last-moon:state',store.view(r,m));};
 registerSeatSocket(ns,'the-last-moon',store,{publish});
 ns.on('connection',socket=>{
  socket.on('the-last-moon:chat',(d,ack)=>{
   if(typeof ack!=='function')return;
   try{const r=store.get(d.code),m=store.member(r,socket.id);const added=store.chat(r,m,d.message,d.clientId,d.match);if(added)publish(r);ack({ok:true,room:store.view(r,m)});}catch(e){ack({ok:false,error:e.message});}
  });
  socket.on('the-last-moon:configure',(d,ack)=>{
   if(typeof ack!=='function')return;
   try{const r=store.get(d.code),m=store.member(r,socket.id);store.configure(r,m,d.deck);publish(r);ack({ok:true,room:store.view(r,m)});}
   catch(e){ack({ok:false,error:e.message});}
  });
 });
 const timer=setInterval(()=>{
  for(const r of store.rooms.values()){
   try{
    const before=r.revision;store.expire(r);store.pump(r);
    if(r.revision!==before)publish(r);
    if((!r.game||r.game.phase==='finished')&&store.now()-r.touched>1800000)store.delete(r.code);
   }catch(e){console.error('Last Moon room tick failed',e);}
  }
 },250);timer.unref();
 const close=store.close.bind(store);store.close=()=>{clearInterval(timer);close();};return store;
}
