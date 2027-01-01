import {gameBotWorkers} from './bots/worker-pool.mjs';
import {createRoomBotJobs} from './bots/room-bot-jobs.mjs';
import {PersistentSeatRooms} from './room-lifecycle.mjs';
import {registerSeatSocket} from './room-seat-socket.mjs';
import * as engine from '@boardgame-hub/rail-and-ticket/engine';
import * as bots from '@boardgame-hub/rail-and-ticket/bot';
const {setup,finalResults}=engine;
import * as map from '@boardgame-hub/rail-and-ticket/map';
const {routes,names,scores}=map;
const {applyBotAction,difficulties}=bots;
export const RAIL_GRACE_MS=60_000;
export class RailRooms extends PersistentSeatRooms{
 constructor(path,{now}={}){super(path,{table:'rail_rooms',capacity:5,difficulties,graceMs:RAIL_GRACE_MS,now})}
 turnKey(r){const g=r.game;return !g||g.ended?null:g.initialRemaining>0?String(r.match)+':opening':String(r.match)+':'+g.active;}
 remove(r,m,id){this.host(r,m);if(r.game)throw Error('Match started');const target=r.members.find(x=>x.id===id&&(x.bot||!x.socket&&this.takeover(x)));if(!target)throw Error('Cannot remove connected player');target.token=null;r.members=r.members.filter(x=>x!==target);this.touch(r)}
 start(r,m){this.assertStartable(r,m);r.drawEvent=null;r.history=[];r.game=setup(r.members.length);r.match++;this.touch(r)}
 rematch(r,m){this.host(r,m);if(!r.game?.ended)throw Error('Match not finished');r.members=r.members.filter(x=>!x.left);r.members.forEach(x=>{x.ready=x.bot});r.game=null;r.drawEvent=null;r.history=[];this.touch(r)}
 act(r,m,revision,a,match=r.match,automated=false){if(!automated&&this.timedOut(r,m))throw Error('Turn expired');const seat=r.members.indexOf(m),opening=!!r.game&&r.game.initialRemaining>0;if(!r.game||r.game.ended||seat<0||match!==r.match||(!opening&&(revision!==r.revision||r.members[r.game.active]!==m))||(opening&&(a?.kind!=='keep'||r.game.initialReady[seat])))throw Error('Not your current turn');if(!a||typeof a!=='object')throw Error('Invalid action');let action;switch(a.kind){case 'draw':if(a.index!==null&&!Number.isInteger(a.index))throw Error('Invalid index');action={kind:'draw',index:a.index};break;case 'claim':if(!Number.isInteger(a.route)||!engine.trainColors.includes(a.color))throw Error('Invalid payment');action={kind:'claim',route:a.route,color:a.color};break;case 'keep':if(!Array.isArray(a.ids)||a.ids.length>3||!a.ids.every(Number.isInteger))throw Error('Invalid tickets');action={kind:'keep',ids:a.ids};break;case 'tickets':case 'pass':action={kind:a.kind};break;default:throw Error('Invalid action')}const previous=r.game;const next=opening?engine.resolveInitialTickets(previous,seat,action.ids):applyBotAction(previous,action);if(next===r.game)throw Error('Illegal action');r.game=next;const msg=action.kind==='claim'?(()=>{const [a,b,n]=routes[action.route];return 'Claimed '+names[a]+' – '+names[b]+' · +'+scores[n]+' pts'})():action.kind==='draw'?(action.index===null?'Drew a blind train card':'Drew '+previous.market[action.index]):action.kind==='keep'?'Kept '+action.ids.length+' destination tickets':action.kind==='tickets'?'Drew destination tickets':'Passed';r.history=[{id:r.revision+1,player:seat,text:msg},...(r.history??[])].slice(0,100);if(action.kind==='draw')r.drawEvent={id:r.revision+1,player:seat,index:action.index,card:action.index===null?null:previous.market[action.index]};this.touch(r)}
 view(r,m){const g=r.game,seat=r.members.indexOf(m);return {...this.clockView(r),code:r.code,roomName:r.roomName||'',visibility:r.visibility,host:r.host,match:r.match,revision:r.revision,drawEvent:r.drawEvent??null,history:r.history??[],members:r.members.map(m=>({id:m.id,name:m.name,bot:m.bot,level:m.level,ready:m.ready,connected:m.bot||!!m.socket,left:m.left,takeover:this.takeover(m),disconnectedAt:m.disconnectedAt??null})),seat,game:g?{active:g.active,owners:g.owners,draws:g.draws,finalTurns:g.finalTurns,finalTrigger:g.finalTrigger,ended:g.ended,initialRemaining:g.initialRemaining,initialReady:g.initialReady,market:g.market,deck:Array(g.deck.length).fill(null),discard:Array(g.discard.length).fill(null),ticketDeck:Array(g.ticketDeck.length).fill(null),pendingTickets:g.initialRemaining>0?(g.initialOffers[seat]??[]):g.active===seat?g.pendingTickets:[],players:g.players.map((p,i)=>({trains:p.trains,score:p.score,hand:i===seat?p.hand:Array(p.hand.length).fill(null),tickets:i===seat||g.ended?p.tickets:Array(p.tickets.length).fill(null)}))}:null,result:g?.ended?finalResults(g):null}}
}
export function registerRail(io,path,options){
 const ns=io.of('/rail'),store=new RailRooms(path,options),jobs=new Map(),botJobs=createRoomBotJobs(gameBotWorkers);
 function publish(r){for(const m of r.members){if(m.socket)ns.sockets.get(m.socket)?.emit('rail:state',store.view(r,m))}schedule(r)}
 function schedule(r){
  clearTimeout(jobs.get(r.code));jobs.delete(r.code);
  const pending=botJobs.hasCurrent(r.code);
  if(!r.members.some(m=>m.socket))return;
  const now=store.now(),deadlines=store.graceDeadlines(r);
  const g=r.game,opening=!!g&&g.initialRemaining>0,eligible=m=>store.automated(r,m,now);
  const seat=!g||g.ended?-1:opening?r.members.findIndex((m,i)=>!g.initialReady[i]&&eligible(m)):g.active;
  const m=r.members[seat],botDue=m&&eligible(m)&&!pending?now+650:Infinity;
  const due=Math.min(botDue,store.clockDue(r,now),...deadlines);if(!Number.isFinite(due))return;
  const revision=r.revision,match=r.match;
  jobs.set(r.code,setTimeout(()=>{
   jobs.delete(r.code);if(store.rooms.get(r.code)!==r||r.revision!==revision)return;
   if(store.expire(r)){publish(r);return}
   if(m&&botDue<=store.now()&&store.automated(r,m)){
    const isCurrent=()=>store.rooms.get(r.code)===r&&r.revision===revision&&r.match===match&&
      r.members.some(x=>x.socket)&&r.members[seat]===m&&r.game===g&&!g.ended&&
      (opening?!g.initialReady[seat]:g.active===seat)&&store.automated(r,m);
    const finish=(error,action)=>{
     if(!isCurrent())return;
     if(error?.code==='queue-full'||error?.code==='queue-timeout'||error?.code==='timeout'){schedule(r);return}
     try{if(error)throw error;if(!action)throw Error('No bot action');store.act(r,m,revision,action,match,true);publish(r)}
     catch(e){console.error('Rail bot action failed',String(e));schedule(r)}
    };
    const snapshot=opening?engine.initialTicketView(g,seat):g;
    try{botJobs.start(r.code,'rail',{game:snapshot,level:m.bot?m.level:'normal'},isCurrent,finish)}
    catch(error){finish(error)}
   }
   schedule(r);
  },Math.max(1,due-now)));
 }
 registerSeatSocket(ns,'rail',store,{publish});
 const sweep=setInterval(()=>{for(const [code,r] of store.rooms){if(!r.members.some(m=>m.socket)&&store.now()-r.touched>(r.game?7*86400000:3600000)){clearTimeout(jobs.get(code));jobs.delete(code);botJobs.cancel(code);store.delete(code)}}},60000);sweep.unref();
 const close=store.close.bind(store);store.close=()=>{clearInterval(sweep);for(const timer of jobs.values())clearTimeout(timer);botJobs.close();jobs.clear();store.rooms.clear();close()};
 return store;
}

