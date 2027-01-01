import {gameBotWorkers} from './bots/worker-pool.mjs';
import {createRoomBotJobs} from './bots/room-bot-jobs.mjs';
import {difficulties,chooseBotAction} from '../dist/gemstone/bot.js';
import { randomInt } from 'node:crypto';
import { PersistentSeatRooms } from './room-lifecycle.mjs';
import { registerSeatSocket } from './room-seat-socket.mjs';
// Build the shared engine to JavaScript before starting the server (including Node 22.16).
import {astralEngine,available,excessTokens,results,score} from '../dist/gemstone/engine.js';

export class GemstoneRooms extends PersistentSeatRooms {
 constructor(path,{now,rng=()=>randomInt(0,2**32)/2**32,graceMs=60_000}={}) {
  super(path,{table:'gemstone_rooms',capacity:4,difficulties,graceMs,now});
  this.rng=rng;
 }
 turnKey(r) {return r.game&&r.game.phase!=='finished'?String(r.match)+':'+r.game.turn:null;}
 start(r,m) {
  this.assertStartable(r,m);
  r.game=astralEngine.setup(r.members.map(x=>({id:x.id,name:x.name})),this.rng);
  r.game.players.forEach((p,i)=>{if(r.members[i].bot)p.botLevel=r.members[i].level;});
  r.forfeited=[]; r.match++; this.touch(r);
 }
 remove(r,m,id) {
  this.host(r,m); if(r.game)throw Error('Match started');
  const target=r.members.find(x=>x.id===id&&(x.bot||!x.socket&&this.takeover(x)));
  if(!target)throw Error('Cannot remove connected player');
  target.token=null;r.members=r.members.filter(x=>x!==target);this.touch(r);
 }
 rematch(r,m) {
  this.host(r,m); if(r.game?.phase!=='finished')throw Error('Match not finished');
  r.members=r.members.filter(x=>!x.left);
  r.members.forEach(x=>{x.ready=!!x.bot});r.game=null;r.forfeited=[];this.touch(r);
 }
 act(r,m,revision,action,match,automated=false) {
  this.expire(r);
  if(automated?!this.automated(r,m):(!m.socket||m.bot||m.left||this.timedOut(r,m)))throw Error('Seat not controlled by this actor');
  if(!r.game||r.game.phase==='finished'||r.revision!==revision||r.match!==match||r.game.players[r.game.turn].id!==m.id)throw Error('Not your current turn');
  let next=r.game;
  if(action?.kind==='returnBatch'){
   const colors=action.colors;
   if(next.phase!=='return'||!Array.isArray(colors)||colors.length!==excessTokens(next.players[next.turn].tokens)||colors.length<1||colors.length>3)throw Error('Invalid return');
   for(const color of colors){const a={kind:'return',color};if(!astralEngine.isLegalAction(next,m.id,a))throw Error('Illegal action');next=astralEngine.applyAction(next,m.id,a,this.rng);}
  }else{
   if(!astralEngine.isLegalAction(next,m.id,action))throw Error('Illegal action');
   next=astralEngine.applyAction(next,m.id,action,this.rng);
  }
  r.game=next;this.touch(r);
 }
 view(r,m) {
  const game=r.game, forfeited=r.forfeited??[];
  const rows=game?.phase==='finished'?results(game):[];
  // Remaining players keep the game's normal scoring rules; anyone who forfeits ranks last.
  const ranked=forfeited.length ? [...results({...game,players:game.players.filter(p=>!forfeited.includes(p.id))}),...game.players.filter(p=>forfeited.includes(p.id)).map(p=>({playerId:p.id,score:score(p),rank:game.players.length-forfeited.length+1,details:{structures:p.built.length,guardians:p.guardians.length}}))] : rows;
  return {...this.clockView(r),code:r.code,roomName:r.roomName||'',visibility:r.visibility,host:r.host,match:r.match,revision:r.revision,seat:r.members.indexOf(m),
   members:r.members.map(x=>({id:x.id,name:x.name,ready:x.ready,connected:!!x.bot||!!x.socket,bot:!!x.bot,level:x.level,left:!!x.left,takeover:this.takeover(x),disconnectedAt:x.disconnectedAt??null})),
   game:game?astralEngine.viewFor(game,m.id):null,
   actions:game&&game.players[game.turn].id===m.id&&m.socket&&!m.left&&!m.bot&&!this.timedOut(r,m)?available(game):[],
   results:ranked,forfeited};
 }
}
export function registerGemstone(io,path,options){
 const ns=io.of('/gemstone'),store=new GemstoneRooms(path,options),jobs=new Map(),bots=createRoomBotJobs(gameBotWorkers);
 const thinkingMs=options?.thinkingMs??650;
 function publish(r){
  for(const m of r.members)if(m.socket)ns.to(m.socket).emit('gemstone:state',store.view(r,m));
  schedule(r);
 }
 function schedule(r){
  clearTimeout(jobs.get(r.code));jobs.delete(r.code);
  const pending=bots.hasCurrent(r.code);
  // Do not simulate abandoned rooms while no human is connected.
  if(!r.members.some(m=>m.socket))return;
  const now=store.now(),game=r.game,m=game?.phase!=='finished'?r.members[game?.turn]:null;
  const actor=store.automated(r,m,now);
  const botDue=actor&&!pending?now+thinkingMs:Infinity;
  const due=Math.min(botDue,store.clockDue(r,now),...store.graceDeadlines(r));
  if(!Number.isFinite(due))return;
  const revision=r.revision,match=r.match;
  jobs.set(r.code,setTimeout(()=>{
   jobs.delete(r.code);
   if(store.rooms.get(r.code)!==r||r.revision!==revision)return;
   if(store.expire(r)){publish(r);return;}
   if(actor&&botDue<=store.now()&&store.automated(r,m)){
    const isCurrent=()=>store.rooms.get(r.code)===r&&r.revision===revision&&r.match===match&&r.game===game&&
      game.phase!=='finished'&&r.members[game.turn]===m&&r.members.some(x=>x.socket)&&store.automated(r,m);
    const finish=(error,action)=>{
     if(!isCurrent())return;
     if(error?.code==='queue-full'||error?.code==='queue-timeout'||error?.code==='timeout'){schedule(r);return;}
     try{
      const move=action??chooseBotAction(game,m.bot?m.level:'normal')??available(game)[0];
      if(move)store.act(r,m,revision,move,match,true);
      publish(r);
     }catch(e){console.error('Gemstone bot action failed',String(e));schedule(r);}
    };
    try{bots.start(r.code,'gemstone',{game,level:m.bot?m.level:'normal'},isCurrent,finish);}
    catch(error){finish(error);}
   }
   schedule(r);
  },Math.max(1,due-now)));
 }
 registerSeatSocket(ns,'gemstone',store,{publish});
 const sweep=setInterval(()=>{for(const [code,r] of store.rooms){
  if(!r.members.some(m=>m.socket)&&store.now()-r.touched>(r.game?7*86400000:3600000)){
   clearTimeout(jobs.get(code));jobs.delete(code);bots.cancel(code);store.delete(code);
  }
 }},60000);sweep.unref();
 const close=store.close.bind(store);store.close=()=>{clearInterval(sweep);for(const timer of jobs.values())clearTimeout(timer);bots.close();jobs.clear();store.rooms.clear();close();};
 return store;
}

