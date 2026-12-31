import {randomBytes,randomInt} from 'node:crypto';
import {PersistentSeatRooms} from './room-lifecycle.mjs';
import {engine,createEngine,validateDeck,defaultDeck,nightSchedule,closeNightSlot,botAction} from '../../../packages/the-last-moon/dist/index.js';
const rng=()=>randomInt(0,2**32)/2**32;
export class LastMoonRooms extends PersistentSeatRooms {
 constructor({now}={}){super(null,{capacity:10,difficulties:[],graceMs:120000,now});}
 create(name,socket){
  if(this.rooms.size>=250)throw Error('Room limit');
  let code;do{code=randomBytes(3).toString('hex').toUpperCase()}while(this.rooms.has(code));
  const r={code,visibility:'private',members:[],game:null,revision:0,match:0,touched:this.now()};
  const m=this.join(r,name,socket);r.host=m.id;this.rooms.set(code,r);return {r,m};
 }
 addBot(){throw Error('No lobby bots');}
 remove(r,m,id){this.host(r,m);if(r.game)throw Error('Match started');const target=r.members.find(x=>x.id===id&&!x.socket);if(!target)throw Error('Cannot remove player');r.members=r.members.filter(x=>x!==target);this.touch(r);}
 configure(r,m,deck){this.host(r,m);if(r.game||!validateDeck(r.members.length,deck))throw Error('Invalid deck');r.deck=[...deck];r.members.forEach(x=>x.ready=false);this.touch(r);}
 start(r,m){
  this.assertStartable(r,m);if(r.members.length<3||r.members.some(x=>!x.ready))throw Error('Waiting for ready players');
  const deck=r.deck??defaultDeck(r.members.length);
  r.game=createEngine(deck).setup(r.members.map(({id,name})=>({id,name})),rng);r.match++;r.deadline=null;r.remaining=null;this.touch(r);
 }
 rematch(r,m){this.host(r,m);if(r.game?.phase!=='finished')throw Error('Match not finished');r.members=r.members.filter(x=>!x.left);r.members.forEach(x=>x.ready=false);r.game=null;r.deck=null;r.deadline=null;r.remaining=null;this.touch(r);}
 paused(r){return r.members.some(m=>!m.socket&&!this.takeover(m));}
 pump(r){
  if(!r.game||r.game.phase==='finished')return;
  const now=this.now();
  if(this.paused(r)){if(r.deadline!=null){r.remaining=Math.max(0,r.deadline-now);r.deadline=null;}return;}
  if(r.game.phase==='night'){
   if(r.deadline==null){r.deadline=now+(r.remaining??15000);r.remaining=null;}
   while(r.game.phase==='night'&&now>=r.deadline){r.game=closeNightSlot(r.game,rng);r.deadline+=15000;this.touch(r);}
   if(r.game.phase!=='night')r.deadline=null;
  }
  for(let i=0;i<50;i++){
   const d=engine.decision(r.game);
   if(d.kind==='finished')break;
   if(d.kind==='automatic'){if(r.game.phase==='night')break;r.game=engine.advance(r.game,rng);this.touch(r);continue;}
   const member=r.members.find(m=>d.actors.includes(m.id)&&this.takeover(m));
   if(!member)break;
   const action=botAction(engine.viewFor(r.game,member.id),rng);
   if(!action||!engine.isLegalAction(r.game,member.id,action))throw Error('Invalid bot action');
   r.game=engine.applyAction(r.game,member.id,action,rng);this.touch(r);
  }
  if(r.game.phase==='night'&&r.deadline==null)r.deadline=now+15000;
 }
 act(r,m,revision,action,match){
  this.pump(r);
  if(!r.game||this.paused(r)||match!==r.match||revision!==r.revision||!m.socket||!engine.isLegalAction(r.game,m.id,action))throw Error('Invalid or stale action');
  r.game=engine.applyAction(r.game,m.id,action,rng);this.touch(r);this.pump(r);
 }
 view(r,m){return {code:r.code,visibility:r.visibility,host:r.host,match:r.match,revision:r.revision,deck:r.deck??null,paused:!!r.game&&r.game.phase!=='finished'&&this.paused(r),members:r.members.map(x=>({id:x.id,name:x.name,ready:x.ready,connected:!!x.socket,takeover:this.takeover(x)})),game:r.game?engine.viewFor(r.game,m.id):null};}
}
