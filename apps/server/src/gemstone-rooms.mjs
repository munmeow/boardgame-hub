import { randomInt } from 'node:crypto';
import { PersistentSeatRooms } from './room-lifecycle.mjs';
import { registerSeatSocket } from './room-seat-socket.mjs';
// Build the shared engine to JavaScript before starting the server (including Node 22.16).
import {astralEngine,available,excessTokens,results,score,withdrawPlayers} from '../dist/gemstone/engine.js';

export class GemstoneRooms extends PersistentSeatRooms {
 constructor(path,{now,rng=()=>randomInt(0,2**32)/2**32}={}) {
  super(path,{table:'gemstone_rooms',capacity:4,difficulties:[],graceMs:60_000,now});
  this.rng=rng;
 }
 start(r,m) {
  this.assertStartable(r,m);
  r.game=astralEngine.setup(r.members.map(x=>({id:x.id,name:x.name})),this.rng);
  r.forfeited=[]; r.match++; this.touch(r);
 }
 remove(r,m,id) {
  this.host(r,m); if(r.game)throw Error('Match started');
  const target=r.members.find(x=>x.id===id&&!x.socket&&this.takeover(x));
  if(!target)throw Error('Cannot remove connected player');
  target.token=null;r.members=r.members.filter(x=>x!==target);this.touch(r);
 }
 rematch(r,m) {
  this.host(r,m); if(r.game?.phase!=='finished')throw Error('Match not finished');
  r.members=r.members.filter(x=>!x.left&&!this.takeover(x));
  r.members.forEach(x=>{x.ready=false});r.game=null;r.forfeited=[];this.touch(r);
 }
 expire(r,now=this.now()) {
  const changed=super.expire(r,now);
  if(r.game&&r.game.phase!=='finished'){
   const lost=r.members.filter(m=>(m.left||this.takeover(m,now))&&!(r.forfeited??[]).includes(m.id));
   if(lost.length){r.game=withdrawPlayers(r.game,lost.map(m=>m.id));r.forfeited=r.game.withdrawn??[];this.touch(r);return true;}
  }
  return changed;
 }
 act(r,m,revision,action,match) {
  this.expire(r);
  if(!r.game||r.game.phase==='finished'||r.forfeited?.includes(m.id)||r.revision!==revision||r.match!==match||r.game.players[r.game.turn].id!==m.id)throw Error('Not your current turn');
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
  const ranked=game?.phase==='finished'&&forfeited.length ? [...results({...game,players:game.players.filter(p=>!forfeited.includes(p.id))}),...game.players.filter(p=>forfeited.includes(p.id)).map(p=>({playerId:p.id,score:score(p),rank:game.players.length-forfeited.length+1,details:{structures:p.built.length,guardians:p.guardians.length}}))] : rows;
  return {code:r.code,visibility:r.visibility,host:r.host,match:r.match,revision:r.revision,seat:r.members.indexOf(m),
   members:r.members.map(x=>({id:x.id,name:x.name,ready:x.ready,connected:!!x.socket,left:!!x.left,takeover:this.takeover(x)})),
   game:game?astralEngine.viewFor(game,m.id):null,
   actions:game&&game.players[game.turn].id===m.id&&m.socket&&!m.left&&!forfeited.includes(m.id)?available(game):[],
   results:ranked,forfeited};
 }
}
export function registerGemstone(io,path,options){
 const ns=io.of('/gemstone'),store=new GemstoneRooms(path,options);
 const publish=r=>{for(const m of r.members)if(m.socket)ns.to(m.socket).emit('gemstone:state',store.view(r,m));};
 registerSeatSocket(ns,'gemstone',store,{publish});
 const sweep=setInterval(()=>{for(const [code,r] of store.rooms){
  if(store.expire(r))publish(r);
  if(!r.members.some(m=>m.socket)&&store.now()-r.touched>(r.game?7*86400000:3600000))store.delete(code);
 }},1000);sweep.unref();
 const close=store.close.bind(store);store.close=()=>{clearInterval(sweep);store.rooms.clear();close();};
 return store;
}
