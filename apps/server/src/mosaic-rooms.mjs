import {gameBotWorkers} from './bots/worker-pool.mjs';
import {createRoomBotJobs} from './bots/room-bot-jobs.mjs';
import {PersistentSeatRooms} from './room-lifecycle.mjs';
import {registerSeatSocket} from './room-seat-socket.mjs';
import * as engine from '@boardgame-hub/mosaic/engine';
import * as bots from '@boardgame-hub/mosaic/bot';
const {setupGame,draftTiles,legalActions}=engine;
const {difficulties}=bots;
import * as scoring from '@boardgame-hub/mosaic/scoring';
const {planRound}=scoring;
import * as timing from '@boardgame-hub/mosaic/timing';
const {MOSAIC_TIMING,scoreStepMs}=timing;
export const MOSAIC_GRACE_MS=60_000;
export class MosaicRooms extends PersistentSeatRooms{
 constructor(path,{now}={}){super(path,{table:'mosaic_rooms',capacity:4,difficulties,graceMs:MOSAIC_GRACE_MS,now})}
 turnKey(r){return r.game?.phase==='draft'?String(r.match)+':'+r.game.round+':'+r.game.active:null;}
 remove(r,m,id,now=this.now()){this.host(r,m);if(r.game)throw Error('Match started');const target=r.members.find(x=>x.id===id&&(x.bot||(!x.socket&&this.takeover(x,now))));if(!target)throw Error('Cannot remove connected player');target.token=null;r.members=r.members.filter(x=>x!==target);this.touch(r)}
 start(r,m){this.assertStartable(r,m);r.scoring=null;r.drawEvent=null;r.history=[];r.game=setupGame(r.members.map(x=>x.name));r.match++;this.touch(r)}
 rematch(r,m){this.host(r,m);if(r.game?.phase!=='finished')throw Error('Match not finished');r.members=r.members.filter(x=>!x.left);r.members.forEach(x=>{x.ready=x.bot});r.game=null;r.scoring=null;r.drawEvent=null;r.history=[];this.touch(r)}
 act(r,m,revision,a,match,automated=false){if(!automated&&this.timedOut(r,m))throw Error('Turn expired');if(!r.game||r.game.phase!=='draft'||revision!==r.revision||match!==r.match||r.members[r.game.active]!==m)throw Error('Not your current turn');if(!a||typeof a!=='object')throw Error('Invalid action');const action={source:a.source,color:a.color,row:a.row};const previous=r.game,next=draftTiles(previous,action);if(next===previous)throw Error('Illegal action');r.game=next;r.drawEvent={id:r.revision+1,player:previous.active,row:action.row,color:action.color,count:engine.sourceTiles(previous,action.source).filter(c=>c===action.color).length};if(next.phase==='scoring'){const plan=planRound(next),start=this.now()+MOSAIC_TIMING.scoringLead,duration=MOSAIC_TIMING.prepare+plan.steps.reduce((s,x)=>s+scoreStepMs(x.kind),0)+MOSAIC_TIMING.finish;r.scoring={plan,start,end:start+duration}}this.touch(r)}
 finish(r){if(r.game?.phase!=='scoring'||!r.scoring)return false;r.game=r.scoring.plan.next;r.scoring=null;r.drawEvent=null;this.touch(r);return true}
 view(r,m){const g=r.game;return {...this.clockView(r),code:r.code,roomName:r.roomName||'',visibility:r.visibility,host:r.host,match:r.match,revision:r.revision,drawEvent:r.drawEvent??null,seat:r.members.indexOf(m),members:r.members.map(x=>({id:x.id,name:x.name,bot:x.bot,level:x.level,ready:x.ready,connected:x.bot||!!x.socket,left:x.left,takeover:this.takeover(x),disconnectedAt:x.disconnectedAt??null})),game:g?{...g,bag:Array(g.bag.length).fill(null),discard:Array(g.discard.length).fill(null)}:null,scoring:r.scoring?{steps:r.scoring.plan.steps,roundSteps:r.scoring.plan.roundSteps,final:r.scoring.plan.next.phase==='finished',elapsed:this.now()-r.scoring.start,remaining:Math.max(0,r.scoring.end-this.now())}:null}}
}
export function registerMosaic(io,path,options){
 const ns=io.of('/mosaic'),store=new MosaicRooms(path,options),jobs=new Map(),bots=createRoomBotJobs(gameBotWorkers);
 function publish(r){for(const m of r.members)if(m.socket)ns.sockets.get(m.socket)?.emit('mosaic:state',store.view(r,m));schedule(r)}
 function schedule(r){
  clearTimeout(jobs.get(r.code));jobs.delete(r.code);
  const pending=bots.hasCurrent(r.code);
  if(!r.members.some(m=>m.socket))return;
  const now=store.now(),g=r.game,m=g?.phase==='draft'?r.members[g.active]:null;
  const deadlines=store.graceDeadlines(r);
  const botDue=store.automated(r,m,now)&&!pending?now+MOSAIC_TIMING.draft:Infinity;
  const due=Math.min(botDue,store.clockDue(r,now),r.scoring?.end??Infinity,...deadlines);if(!Number.isFinite(due))return;
  const revision=r.revision,match=r.match;
  jobs.set(r.code,setTimeout(()=>{
   jobs.delete(r.code);if(store.rooms.get(r.code)!==r||r.revision!==revision)return;
   if(store.expire(r)){publish(r);return}
   if(r.scoring&&r.scoring.end<=store.now()){store.finish(r);publish(r);return}
   if(m&&botDue<=store.now()&&store.automated(r,m)){
    const isCurrent=()=>store.rooms.get(r.code)===r&&r.revision===revision&&r.match===match&&
      r.members.some(x=>x.socket)&&r.game?.phase==='draft'&&r.members[r.game.active]===m&&store.automated(r,m);
    const finish=(error,action)=>{
     if(!isCurrent())return;
     if(error?.code==='queue-full'||error?.code==='queue-timeout'){schedule(r);return}
     try{store.act(r,m,revision,action??legalActions(r.game)[0],match,true)}catch{
      try{store.act(r,m,revision,legalActions(r.game)[0],match,true)}catch(e){console.error('Mosaic bot failed',e)}
     }
     publish(r);
    };
    try{bots.start(r.code,'mosaic',{game:r.game,level:m.bot?m.level:'normal'},isCurrent,finish)}
    catch(error){finish(error)}
   }
   // Grace and scoring deadlines stay independent of queued bot decisions.
   schedule(r);
  },Math.max(1,due-now)));
 }
 registerSeatSocket(ns,'mosaic',store,{publish,onEnter:r=>{if(r.scoring&&r.scoring.end<=store.now())store.finish(r)}});
 const sweep=setInterval(()=>{for(const [code,r] of store.rooms){if(!r.members.some(m=>m.socket)&&store.now()-r.touched>(r.game?7*86400000:3600000)){clearTimeout(jobs.get(code));jobs.delete(code);bots.cancel(code);store.delete(code)}}},60000);sweep.unref();
 const close=store.close.bind(store);store.close=()=>{clearInterval(sweep);for(const t of jobs.values())clearTimeout(t);bots.close();jobs.clear();store.rooms.clear();close()};return store
}

