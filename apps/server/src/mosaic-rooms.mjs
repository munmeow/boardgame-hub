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
import {Worker} from 'node:worker_threads';
export const MOSAIC_GRACE_MS=60_000;
export class MosaicRooms extends PersistentSeatRooms{
 constructor(path,{now}={}){super(path,{table:'mosaic_rooms',capacity:4,difficulties,graceMs:MOSAIC_GRACE_MS,now})}
 remove(r,m,id,now=this.now()){this.host(r,m);if(r.game)throw Error('Match started');const target=r.members.find(x=>x.id===id&&(x.bot||(!x.socket&&this.takeover(x,now))));if(!target)throw Error('Cannot remove connected player');target.token=null;r.members=r.members.filter(x=>x!==target);this.touch(r)}
 start(r,m){this.assertStartable(r,m);r.scoring=null;r.drawEvent=null;r.history=[];r.game=setupGame(r.members.map(x=>x.name));r.match++;this.touch(r)}
 rematch(r,m){this.host(r,m);if(r.game?.phase!=='finished')throw Error('Match not finished');r.members=r.members.filter(x=>!x.left);r.members.forEach(x=>{x.ready=x.bot});r.game=null;r.scoring=null;r.drawEvent=null;r.history=[];this.touch(r)}
 act(r,m,revision,a,match){if(!r.game||r.game.phase!=='draft'||revision!==r.revision||match!==r.match||r.members[r.game.active]!==m)throw Error('Not your current turn');if(!a||typeof a!=='object')throw Error('Invalid action');const action={source:a.source,color:a.color,row:a.row};const previous=r.game,next=draftTiles(previous,action);if(next===previous)throw Error('Illegal action');r.game=next;r.drawEvent={id:r.revision+1,player:previous.active,row:action.row,color:action.color,count:engine.sourceTiles(previous,action.source).filter(c=>c===action.color).length};if(next.phase==='scoring'){const plan=planRound(next),start=this.now()+MOSAIC_TIMING.scoringLead,duration=MOSAIC_TIMING.prepare+plan.steps.reduce((s,x)=>s+scoreStepMs(x.kind),0)+MOSAIC_TIMING.finish;r.scoring={plan,start,end:start+duration}}this.touch(r)}
 finish(r){if(r.game?.phase!=='scoring'||!r.scoring)return false;r.game=r.scoring.plan.next;r.scoring=null;r.drawEvent=null;this.touch(r);return true}
 view(r,m){const g=r.game;return {code:r.code,visibility:r.visibility,host:r.host,match:r.match,revision:r.revision,drawEvent:r.drawEvent??null,seat:r.members.indexOf(m),members:r.members.map(x=>({id:x.id,name:x.name,bot:x.bot,level:x.level,ready:x.ready,connected:x.bot||!!x.socket,left:x.left,takeover:this.takeover(x),disconnectedAt:x.disconnectedAt??null})),game:g?{...g,bag:Array(g.bag.length).fill(null),discard:Array(g.discard.length).fill(null)}:null,scoring:r.scoring?{steps:r.scoring.plan.steps,roundSteps:r.scoring.plan.roundSteps,final:r.scoring.plan.next.phase==='finished',elapsed:this.now()-r.scoring.start,remaining:Math.max(0,r.scoring.end-this.now())}:null}}
}
export function registerMosaic(io,path,options){
 const ns=io.of('/mosaic'),store=new MosaicRooms(path,options),jobs=new Map(),workers=new Map();let activeWorkers=0;
 function publish(r){for(const m of r.members)if(m.socket)ns.sockets.get(m.socket)?.emit('mosaic:state',store.view(r,m));schedule(r)}
 function schedule(r){clearTimeout(jobs.get(r.code));jobs.delete(r.code);if(!r.members.some(m=>m.socket))return;
 const now=store.now(),g=r.game,m=g?.phase==='draft'?r.members[g.active]:null,deadlines=store.graceDeadlines(r);
 const botDue=m&&(m.bot||store.takeover(m,now))&&!workers.has(r.code)?now+MOSAIC_TIMING.draft:Infinity;
 const due=Math.min(botDue,r.scoring?.end??Infinity,...deadlines);if(!Number.isFinite(due))return;const revision=r.revision;
 jobs.set(r.code,setTimeout(()=>{jobs.delete(r.code);if(store.rooms.get(r.code)!==r||r.revision!==revision)return;if(store.expire(r)){publish(r);return}if(r.scoring&&r.scoring.end<=store.now()){store.finish(r);publish(r);return}if(m&&botDue<=store.now()&&(m.bot||store.takeover(m))){if(activeWorkers>=2){schedule(r);return}let worker;try{worker=new Worker(new URL('./mosaic-bot-worker.mjs',import.meta.url),{workerData:{game:r.game,level:m.bot?m.level:'normal'}})}catch(e){const a=legalActions(r.game)[0];if(a)store.act(r,m,r.revision,a,r.match);publish(r);return}
 activeWorkers++;workers.set(r.code,worker);let done=false;const finish=(a)=>{if(done)return;done=true;clearTimeout(timeout);activeWorkers--;workers.delete(r.code);void worker.terminate();if(store.rooms.get(r.code)!==r)return;if(r.revision===revision&&r.game?.phase==='draft'&&r.members[r.game.active]===m&&(m.bot||store.takeover(m))){try{store.act(r,m,revision,a??legalActions(r.game)[0],r.match)}catch{try{store.act(r,m,revision,legalActions(r.game)[0],r.match)}catch(e){console.error('Mosaic bot failed',e)}}}publish(r)};const timeout=setTimeout(()=>finish(null),15000);worker.on('message',msg=>{if(msg?.kind==='mosaic:bot')finish(msg.action)});worker.once('error',()=>finish(null));worker.once('exit',()=>finish(null));schedule(r);return}schedule(r)},Math.max(1,due-now)))}
 registerSeatSocket(ns,'mosaic',store,{publish,onEnter:r=>{if(r.scoring&&r.scoring.end<=store.now())store.finish(r)}});
 const sweep=setInterval(()=>{for(const [code,r] of store.rooms){if(!r.members.some(m=>m.socket)&&store.now()-r.touched>(r.game?7*86400000:3600000)){clearTimeout(jobs.get(code));jobs.delete(code);store.delete(code)}}},60000);sweep.unref();
 const close=store.close.bind(store);store.close=()=>{clearInterval(sweep);for(const t of jobs.values())clearTimeout(t);for(const w of workers.values())void w.terminate();store.rooms.clear();close()};return store
}
