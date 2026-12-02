import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {randomBytes} from 'node:crypto';
import * as engine from '@boardgame-hub/rail-and-ticket/engine';
import * as bots from '@boardgame-hub/rail-and-ticket/bot';
const {setup,finalResults}=engine;
import * as map from '@boardgame-hub/rail-and-ticket/map';
const {routes,names,scores}=map;
const {applyBotAction,chooseBotAction,difficulties}=bots;
export const RAIL_GRACE_MS=60_000;
const token=()=>randomBytes(32).toString('hex');
export class RailRooms{
 rooms=new Map();
 constructor(path){if(!path)return;if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});this.db=new DatabaseSync(path);this.db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS rail_rooms (code TEXT PRIMARY KEY,snapshot TEXT NOT NULL)');for(const row of this.db.prepare('SELECT snapshot FROM rail_rooms').all()){const r=JSON.parse(row.snapshot);r.members.forEach(m=>{m.socket=null;if(!m.bot&&!m.left)m.disconnectedAt=m.disconnectedAt??Date.now();if(!r.game)m.ready=!!m.bot});this.rooms.set(r.code,r)}}
 save(r){if(this.db)this.db.prepare('INSERT INTO rail_rooms(code,snapshot) VALUES(?,?) ON CONFLICT(code) DO UPDATE SET snapshot=excluded.snapshot').run(r.code,JSON.stringify({...r,members:r.members.map(m=>({...m,socket:null}))}))}
 delete(code){this.rooms.delete(code);this.db?.prepare('DELETE FROM rail_rooms WHERE code=?').run(code)}
 close(){this.db?.close()}

 listPublic(){return [...this.rooms.values()].filter(r=>r.visibility==='public'&&!r.game&&r.members.length<5&&r.members.some(m=>!m.bot&&m.socket)).map(r=>({code:r.code,seats:r.members.length}))}
 get(code){const r=this.rooms.get(String(code).trim().toUpperCase());if(!r)throw Error('Room not found');return r}
 member(r,socket){const m=r.members.find(x=>!x.bot&&x.socket===socket);if(!m)throw Error('Not a room member');return m}
 touch(r){r.revision++;r.touched=Date.now();if(this.rooms.has(r.code))this.save(r)}
 host(r,m){if(r.host!==m.id)throw Error('Host only')}
 create(name,socket,visibility='private'){if(!['private','public'].includes(visibility))throw Error('Invalid visibility');if(this.rooms.size>=250)throw Error('Room limit');let code;do{code=randomBytes(4).toString('hex').toUpperCase()}while(this.rooms.has(code));const r={code,visibility,members:[],game:null,revision:0,match:0,touched:Date.now()};const m=this.join(r,name,socket);r.host=m.id;this.rooms.set(code,r);this.save(r);return {r,m}}
 join(r,name,socket){if(r.game||r.members.length>=5)throw Error('Room full or started');if(typeof name!=='string'||!name.trim()||name.trim().length>24)throw Error('Name must be 1–24 characters');if(r.members.some(m=>m.socket===socket))throw Error('Already joined');const m={id:token(),token:token(),name:name.trim(),socket,bot:false,ready:false,disconnectedAt:null};r.members.push(m);this.touch(r);return m}
 takeover(m,now=Date.now()){return !m.bot&&!m.socket&&(!!m.left||(m.disconnectedAt!=null&&now-m.disconnectedAt>=RAIL_GRACE_MS))}
 transfer(r,now=Date.now()){const host=r.members.find(m=>m.id===r.host);if(host&&!this.takeover(host,now))return false;const next=r.members.find(m=>!m.bot&&!m.left&&m.socket);if(!next||next.id===r.host)return false;r.host=next.id;return true}
 expire(r,now=Date.now()){let changed=this.transfer(r,now);for(const m of r.members){const takeover=this.takeover(m,now);if(!!m.takeover!==takeover){m.takeover=takeover;changed=true}}if(changed)this.touch(r);return changed}
 resume(r,t,socket){const m=r.members.find(m=>!m.bot&&!m.left&&m.token===t&&typeof t==='string');if(!m)throw Error('Invalid session');this.expire(r);const previous=m.socket;m.socket=socket;m.disconnectedAt=null;m.takeover=false;this.transfer(r);this.touch(r);return {m,previous}}
 disconnect(r,m,leave=false,now=Date.now()){m.socket=null;m.disconnectedAt=now;if(leave){m.left=true;m.token=null;if(!r.game)r.members=r.members.filter(x=>x!==m)}this.expire(r,now);this.touch(r)}
 ready(r,m,ready){if(r.game)throw Error('Match started');m.ready=ready===true;this.touch(r)}
 addBot(r,m,level){this.host(r,m);if(r.game||r.members.length>=5||!difficulties.includes(level))throw Error('Cannot add bot');r.members.push({id:token(),name:level+' Bot',bot:true,level,ready:true});this.touch(r)}
 remove(r,m,id){this.host(r,m);if(r.game)throw Error('Match started');const target=r.members.find(x=>x.id===id&&x.bot);if(!target)throw Error('Unknown bot');r.members=r.members.filter(x=>x!==target);this.touch(r)}
 start(r,m){this.host(r,m);if(r.game||r.members.length<2||r.members.some(x=>!x.bot&&(!x.socket||(!x.ready&&x.id!==r.host))))throw Error('Waiting for players');r.drawEvent=null;r.history=[];r.game=setup(r.members.length);r.match++;this.touch(r)}
 rematch(r,m){this.host(r,m);if(!r.game?.ended)throw Error('Match not finished');r.members=r.members.filter(x=>!x.left);r.members.forEach(x=>{x.ready=x.bot});r.game=null;r.drawEvent=null;r.history=[];this.touch(r)}
 act(r,m,revision,a,match=r.match){const seat=r.members.indexOf(m),opening=!!r.game&&r.game.initialRemaining>0;if(!r.game||r.game.ended||seat<0||match!==r.match||(!opening&&(revision!==r.revision||r.members[r.game.active]!==m))||(opening&&(a?.kind!=='keep'||r.game.initialReady[seat])))throw Error('Not your current turn');if(!a||typeof a!=='object')throw Error('Invalid action');let action;switch(a.kind){case 'draw':if(a.index!==null&&!Number.isInteger(a.index))throw Error('Invalid index');action={kind:'draw',index:a.index};break;case 'claim':if(!Number.isInteger(a.route)||!engine.trainColors.includes(a.color))throw Error('Invalid payment');action={kind:'claim',route:a.route,color:a.color};break;case 'keep':if(!Array.isArray(a.ids)||a.ids.length>3||!a.ids.every(Number.isInteger))throw Error('Invalid tickets');action={kind:'keep',ids:a.ids};break;case 'tickets':case 'pass':action={kind:a.kind};break;default:throw Error('Invalid action')}const previous=r.game;const next=opening?engine.resolveInitialTickets(previous,seat,action.ids):applyBotAction(previous,action);if(next===r.game)throw Error('Illegal action');r.game=next;const msg=action.kind==='claim'?(()=>{const [a,b,n]=routes[action.route];return 'Claimed '+names[a]+' – '+names[b]+' · +'+scores[n]+' pts'})():action.kind==='draw'?(action.index===null?'Drew a blind train card':'Drew '+previous.market[action.index]):action.kind==='keep'?'Kept '+action.ids.length+' destination tickets':action.kind==='tickets'?'Drew destination tickets':'Passed';r.history=[{id:r.revision+1,player:seat,text:msg},...(r.history??[])].slice(0,100);this.touch(r);if(action.kind==='draw')r.drawEvent={id:r.revision,player:r.members.indexOf(m),index:action.index,card:action.index===null?null:previous.market[action.index]};this.save(r)}
 view(r,m){const g=r.game,seat=r.members.indexOf(m);return {code:r.code,visibility:r.visibility,host:r.host,match:r.match,revision:r.revision,drawEvent:r.drawEvent??null,history:r.history??[],members:r.members.map(m=>({id:m.id,name:m.name,bot:m.bot,level:m.level,ready:m.ready,connected:m.bot||!!m.socket,left:m.left,takeover:this.takeover(m),disconnectedAt:m.disconnectedAt??null})),seat,game:g?{active:g.active,owners:g.owners,draws:g.draws,finalTurns:g.finalTurns,finalTrigger:g.finalTrigger,ended:g.ended,initialRemaining:g.initialRemaining,initialReady:g.initialReady,market:g.market,deck:Array(g.deck.length).fill(null),discard:Array(g.discard.length).fill(null),ticketDeck:Array(g.ticketDeck.length).fill(null),pendingTickets:g.initialRemaining>0?(g.initialOffers[seat]??[]):g.active===seat?g.pendingTickets:[],players:g.players.map((p,i)=>({trains:p.trains,score:p.score,hand:i===seat?p.hand:Array(p.hand.length).fill(null),tickets:i===seat||g.ended?p.tickets:Array(p.tickets.length).fill(null)}))}:null,result:g?.ended?finalResults(g):null}}
}
export function registerRail(io,path){const ns=io.of('/rail'),store=new RailRooms(path),jobs=new Map();
 function publish(r){for(const m of r.members){if(m.socket)ns.sockets.get(m.socket)?.emit('rail:state',store.view(r,m))}schedule(r)}
 function schedule(r){clearTimeout(jobs.get(r.code));jobs.delete(r.code);if(!r.members.some(m=>m.socket))return;
 const now=Date.now(),deadlines=r.members.filter(m=>!m.bot&&!m.left&&!m.socket&&!m.takeover&&m.disconnectedAt!=null).map(m=>m.disconnectedAt+RAIL_GRACE_MS);
 const g=r.game,opening=!!g&&g.initialRemaining>0,eligible=m=>m.bot||store.takeover(m,now);
 const seat=!g||g.ended?-1:opening?r.members.findIndex((m,i)=>!g.initialReady[i]&&eligible(m)):g.active;
 const m=r.members[seat],botDue=m&&eligible(m)?now+650:Infinity;
 const due=Math.min(botDue,...deadlines);if(!Number.isFinite(due))return;
 const revision=r.revision;const timer=setTimeout(()=>{jobs.delete(r.code);if(store.rooms.get(r.code)!==r||r.revision!==revision)return;
 if(store.expire(r)){publish(r);return}
 if(m&&botDue<=Date.now()&&(m.bot||store.takeover(m))){try{const a=chooseBotAction(opening?engine.initialTicketView(r.game,seat):r.game,m.bot?m.level:'normal');if(!a)throw Error('No bot action');store.act(r,m,r.revision,a);publish(r)}catch(e){console.error('Rail bot action failed',String(e));}return}
 schedule(r)},Math.max(1,due-now));jobs.set(r.code,timer)}
 ns.on('connection',socket=>{let count=0,windowStart=Date.now();const handle=(event,fn)=>socket.on('rail:'+event,(d,ack)=>{if(typeof ack!=='function')return;if(Date.now()-windowStart>10000){count=0;windowStart=Date.now()}if(++count>60){ack({ok:false,error:'Too many requests'});return}try{if(!d||typeof d!=='object')throw Error('Invalid request');ack({ok:true,...fn(d)})}catch(e){ack({ok:false,error:e.message})}});
 const enter=(r,m)=>{store.expire(r);publish(r);return {room:store.view(r,m),id:m.id,token:m.token}};
 const current=d=>{const r=store.get(d.code);return [r,store.member(r,socket.id)]};
 const ensureFree=()=>{if([...store.rooms.values()].some(r=>r.members.some(m=>m.socket===socket.id)))throw Error('Leave current room first')};
 handle('create',d=>{ensureFree();const {r,m}=store.create(d.name,socket.id,d.visibility);return enter(r,m)});
 handle('list',()=>({rooms:store.listPublic()}));
 handle('join',d=>{ensureFree();const r=store.get(d.code);return enter(r,store.join(r,d.name,socket.id))});
 handle('resume',d=>{ensureFree();const r=store.get(d.code),{m,previous}=store.resume(r,d.token,socket.id);if(previous&&previous!==socket.id){const old=ns.sockets.get(previous);old?.emit('rail:replaced');old?.disconnect(true)}return enter(r,m)});
 for(const [event,fn] of Object.entries({ready:(r,m,d)=>store.ready(r,m,d.ready),bot:(r,m,d)=>store.addBot(r,m,d.level),remove:(r,m,d)=>store.remove(r,m,d.id),start:(r,m)=>store.start(r,m),rematch:(r,m)=>store.rematch(r,m),action:(r,m,d)=>store.act(r,m,d.revision,d.action,d.match)}))handle(event,d=>{const [r,m]=current(d);fn(r,m,d);publish(r);return {room:store.view(r,m)}});
 handle('leave',d=>{const [r,m]=current(d);store.disconnect(r,m,true);publish(r);return {}});
 socket.on('disconnect',()=>{for(const r of store.rooms.values()){const m=r.members.find(m=>m.socket===socket.id);if(m){store.disconnect(r,m);publish(r)}}});
 });
 setInterval(()=>{for(const [code,r] of store.rooms){if(!r.members.some(m=>m.socket)&&Date.now()-r.touched>(r.game?7*86400000:3600000)){clearTimeout(jobs.get(code));jobs.delete(code);store.delete(code)}}},60000).unref();
 return store;
}
