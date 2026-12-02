import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {randomBytes} from 'node:crypto';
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
const token=()=>randomBytes(32).toString('hex');
export class MosaicRooms{
 rooms=new Map();
 constructor(path){if(!path)return;if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});this.db=new DatabaseSync(path);this.db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS mosaic_rooms (code TEXT PRIMARY KEY,snapshot TEXT NOT NULL)');for(const row of this.db.prepare('SELECT snapshot FROM mosaic_rooms').all()){const r=JSON.parse(row.snapshot);r.members.forEach(m=>{m.socket=null;if(!m.bot&&!m.left)m.disconnectedAt=m.disconnectedAt??Date.now();if(!r.game)m.ready=!!m.bot});this.rooms.set(r.code,r)}}
 save(r){if(this.db)this.db.prepare('INSERT INTO mosaic_rooms(code,snapshot) VALUES(?,?) ON CONFLICT(code) DO UPDATE SET snapshot=excluded.snapshot').run(r.code,JSON.stringify({...r,members:r.members.map(m=>({...m,socket:null}))}))}
 delete(code){this.rooms.delete(code);this.db?.prepare('DELETE FROM mosaic_rooms WHERE code=?').run(code)}
 close(){this.db?.close()}

 listPublic(){return [...this.rooms.values()].filter(r=>r.visibility==='public'&&!r.game&&r.members.length<4&&r.members.some(m=>!m.bot&&m.socket)).map(r=>({code:r.code,seats:r.members.length}))}
 get(code){const r=this.rooms.get(String(code).trim().toUpperCase());if(!r)throw Error('Room not found');return r}
 member(r,socket){const m=r.members.find(x=>!x.bot&&x.socket===socket);if(!m)throw Error('Not a room member');return m}
 touch(r){r.revision++;r.touched=Date.now();if(this.rooms.has(r.code))this.save(r)}
 host(r,m){if(r.host!==m.id)throw Error('Host only')}
 create(name,socket,visibility='private'){if(!['private','public'].includes(visibility))throw Error('Invalid visibility');if(this.rooms.size>=250)throw Error('Room limit');let code;do{code=randomBytes(4).toString('hex').toUpperCase()}while(this.rooms.has(code));const r={code,visibility,members:[],game:null,revision:0,match:0,touched:Date.now()};const m=this.join(r,name,socket);r.host=m.id;this.rooms.set(code,r);this.save(r);return {r,m}}
 join(r,name,socket){if(r.game||r.members.length>=4)throw Error('Room full or started');if(typeof name!=='string'||!name.trim()||name.trim().length>24)throw Error('Name must be 1–24 characters');if(r.members.some(m=>m.socket===socket))throw Error('Already joined');const m={id:token(),token:token(),name:name.trim(),socket,bot:false,ready:false,disconnectedAt:null};r.members.push(m);this.touch(r);return m}
 takeover(m,now=Date.now()){return !m.bot&&!m.socket&&(!!m.left||(m.disconnectedAt!=null&&now-m.disconnectedAt>=MOSAIC_GRACE_MS))}
 transfer(r,now=Date.now()){const host=r.members.find(m=>m.id===r.host);if(host&&!this.takeover(host,now))return false;const next=r.members.find(m=>!m.bot&&!m.left&&m.socket);if(!next||next.id===r.host)return false;r.host=next.id;return true}
 expire(r,now=Date.now()){let changed=this.transfer(r,now);for(const m of r.members){const takeover=this.takeover(m,now);if(!!m.takeover!==takeover){m.takeover=takeover;changed=true}}if(changed)this.touch(r);return changed}
 resume(r,t,socket){const m=r.members.find(m=>!m.bot&&!m.left&&m.token===t&&typeof t==='string');if(!m)throw Error('Invalid session');this.expire(r);const previous=m.socket;m.socket=socket;m.disconnectedAt=null;m.takeover=false;this.transfer(r);this.touch(r);return {m,previous}}
 disconnect(r,m,leave=false,now=Date.now()){m.socket=null;m.disconnectedAt=now;if(leave){m.left=true;m.token=null;if(!r.game)r.members=r.members.filter(x=>x!==m)}this.expire(r,now);this.touch(r)}
 ready(r,m,ready){if(r.game)throw Error('Match started');m.ready=ready===true;this.touch(r)}
 addBot(r,m,level){this.host(r,m);if(r.game||r.members.length>=4||!difficulties.includes(level))throw Error('Cannot add bot');r.members.push({id:token(),name:level+' Bot',bot:true,level,ready:true});this.touch(r)}
 remove(r,m,id,now=Date.now()){this.host(r,m);if(r.game)throw Error('Match started');const target=r.members.find(x=>x.id===id&&(x.bot||(!x.socket&&this.takeover(x,now))));if(!target)throw Error('Cannot remove connected player');target.token=null;r.members=r.members.filter(x=>x!==target);this.touch(r)}
 start(r,m){this.host(r,m);if(r.game||r.members.length<2||r.members.some(x=>!x.bot&&(!x.socket||(!x.ready&&x.id!==r.host))))throw Error('Waiting for players');r.scoring=null;r.drawEvent=null;r.history=[];r.game=setupGame(r.members.map(x=>x.name));r.match++;this.touch(r)}
 rematch(r,m){this.host(r,m);if(r.game?.phase!=='finished')throw Error('Match not finished');r.members=r.members.filter(x=>!x.left);r.members.forEach(x=>{x.ready=x.bot});r.game=null;r.scoring=null;r.drawEvent=null;r.history=[];this.touch(r)}
 act(r,m,revision,a,match){if(!r.game||r.game.phase!=='draft'||revision!==r.revision||match!==r.match||r.members[r.game.active]!==m)throw Error('Not your current turn');if(!a||typeof a!=='object')throw Error('Invalid action');const action={source:a.source,color:a.color,row:a.row};const previous=r.game,next=draftTiles(previous,action);if(next===previous)throw Error('Illegal action');r.game=next;r.drawEvent={id:r.revision+1,player:previous.active,row:action.row,color:action.color,count:engine.sourceTiles(previous,action.source).filter(c=>c===action.color).length};if(next.phase==='scoring'){const plan=planRound(next),start=Date.now()+MOSAIC_TIMING.scoringLead,duration=MOSAIC_TIMING.prepare+plan.steps.reduce((s,x)=>s+scoreStepMs(x.kind),0)+MOSAIC_TIMING.finish;r.scoring={plan,start,end:start+duration}}this.touch(r)}
 finish(r){if(r.game?.phase!=='scoring'||!r.scoring)return false;r.game=r.scoring.plan.next;r.scoring=null;r.drawEvent=null;this.touch(r);return true}
 view(r,m){const g=r.game;return {code:r.code,visibility:r.visibility,host:r.host,match:r.match,revision:r.revision,drawEvent:r.drawEvent??null,seat:r.members.indexOf(m),members:r.members.map(x=>({id:x.id,name:x.name,bot:x.bot,level:x.level,ready:x.ready,connected:x.bot||!!x.socket,left:x.left,takeover:this.takeover(x),disconnectedAt:x.disconnectedAt??null})),game:g?{...g,bag:Array(g.bag.length).fill(null),discard:Array(g.discard.length).fill(null)}:null,scoring:r.scoring?{steps:r.scoring.plan.steps,roundSteps:r.scoring.plan.roundSteps,final:r.scoring.plan.next.phase==='finished',elapsed:Date.now()-r.scoring.start,remaining:Math.max(0,r.scoring.end-Date.now())}:null}}
}
export function registerMosaic(io,path){
 const ns=io.of('/mosaic'),store=new MosaicRooms(path),jobs=new Map(),workers=new Map();let activeWorkers=0;
 function publish(r){for(const m of r.members)if(m.socket)ns.sockets.get(m.socket)?.emit('mosaic:state',store.view(r,m));schedule(r)}
 function schedule(r){clearTimeout(jobs.get(r.code));jobs.delete(r.code);if(!r.members.some(m=>m.socket))return;
 const now=Date.now(),g=r.game,m=g?.phase==='draft'?r.members[g.active]:null,deadlines=r.members.filter(x=>!x.bot&&!x.left&&!x.socket&&!x.takeover&&x.disconnectedAt!=null).map(x=>x.disconnectedAt+MOSAIC_GRACE_MS);
 const botDue=m&&(m.bot||store.takeover(m,now))&&!workers.has(r.code)?now+MOSAIC_TIMING.draft:Infinity;
 const due=Math.min(botDue,r.scoring?.end??Infinity,...deadlines);if(!Number.isFinite(due))return;const revision=r.revision;
 jobs.set(r.code,setTimeout(()=>{jobs.delete(r.code);if(store.rooms.get(r.code)!==r||r.revision!==revision)return;if(store.expire(r)){publish(r);return}if(r.scoring&&r.scoring.end<=Date.now()){store.finish(r);publish(r);return}if(m&&botDue<=Date.now()&&(m.bot||store.takeover(m))){if(activeWorkers>=2){schedule(r);return}let worker;try{worker=new Worker(new URL('./mosaic-bot-worker.mjs',import.meta.url),{workerData:{game:r.game,level:m.bot?m.level:'normal'}})}catch(e){const a=legalActions(r.game)[0];if(a)store.act(r,m,r.revision,a,r.match);publish(r);return}
 activeWorkers++;workers.set(r.code,worker);let done=false;const finish=(a)=>{if(done)return;done=true;clearTimeout(timeout);activeWorkers--;workers.delete(r.code);void worker.terminate();if(store.rooms.get(r.code)!==r)return;if(r.revision===revision&&r.game?.phase==='draft'&&r.members[r.game.active]===m&&(m.bot||store.takeover(m))){try{store.act(r,m,revision,a??legalActions(r.game)[0],r.match)}catch{try{store.act(r,m,revision,legalActions(r.game)[0],r.match)}catch(e){console.error('Mosaic bot failed',e)}}}publish(r)};const timeout=setTimeout(()=>finish(null),15000);worker.on('message',msg=>{if(msg?.kind==='mosaic:bot')finish(msg.action)});worker.once('error',()=>finish(null));worker.once('exit',()=>finish(null));schedule(r);return}schedule(r)},Math.max(1,due-now)))}
 ns.on('connection',socket=>{let count=0,windowStart=Date.now();const handle=(event,fn)=>socket.on('mosaic:'+event,(d,ack)=>{if(typeof ack!=='function')return;if(Date.now()-windowStart>10000){count=0;windowStart=Date.now()}if(++count>60){ack({ok:false,error:'Too many requests'});return}try{if(!d||typeof d!=='object')throw Error('Invalid request');ack({ok:true,...fn(d)})}catch(e){ack({ok:false,error:e.message})}});
 const enter=(r,m)=>{store.expire(r);if(r.scoring&&r.scoring.end<=Date.now())store.finish(r);publish(r);return {room:store.view(r,m),id:m.id,token:m.token}};
 const current=d=>{const r=store.get(d.code);return [r,store.member(r,socket.id)]};
 const ensureFree=()=>{if([...store.rooms.values()].some(r=>r.members.some(m=>m.socket===socket.id)))throw Error('Leave current room first')};
 handle('create',d=>{ensureFree();const {r,m}=store.create(d.name,socket.id,d.visibility);return enter(r,m)});
 handle('list',()=>({rooms:store.listPublic()}));
 handle('join',d=>{ensureFree();const r=store.get(d.code);return enter(r,store.join(r,d.name,socket.id))});
 handle('resume',d=>{ensureFree();const r=store.get(d.code),{m,previous}=store.resume(r,d.token,socket.id);if(previous&&previous!==socket.id){const old=ns.sockets.get(previous);old?.emit('mosaic:replaced');old?.disconnect(true)}return enter(r,m)});
 for(const [event,fn] of Object.entries({ready:(r,m,d)=>store.ready(r,m,d.ready),bot:(r,m,d)=>store.addBot(r,m,d.level),remove:(r,m,d)=>store.remove(r,m,d.id),start:(r,m)=>store.start(r,m),rematch:(r,m)=>store.rematch(r,m),action:(r,m,d)=>store.act(r,m,d.revision,d.action,d.match)}))handle(event,d=>{const [r,m]=current(d);fn(r,m,d);publish(r);return {room:store.view(r,m)}});
 handle('leave',d=>{const [r,m]=current(d);store.disconnect(r,m,true);publish(r);return {}});
 socket.on('disconnect',()=>{for(const r of store.rooms.values()){const m=r.members.find(m=>m.socket===socket.id);if(m){store.disconnect(r,m);publish(r)}}});
 });
 const sweep=setInterval(()=>{for(const [code,r] of store.rooms){if(!r.members.some(m=>m.socket)&&Date.now()-r.touched>(r.game?7*86400000:3600000)){clearTimeout(jobs.get(code));jobs.delete(code);store.delete(code)}}},60000);sweep.unref();
 const close=store.close.bind(store);store.close=()=>{clearInterval(sweep);for(const t of jobs.values())clearTimeout(t);for(const w of workers.values())void w.terminate();store.rooms.clear();close()};return store
}
