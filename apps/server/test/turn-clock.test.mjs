import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PersistentSeatRooms,validateTurnSeconds} from '../src/room-lifecycle.mjs';
import {GemstoneRooms} from '../src/gemstone-rooms.mjs';
import {MosaicRooms} from '../src/mosaic-rooms.mjs';
import {RailRooms} from '../src/rail-rooms.mjs';
import {SplRooms} from '../src/spl-rooms.mjs';
import {Rooms} from '../src/rooms.mjs';
import {available} from '../dist/gemstone/engine.js';
import * as mosaic from '@boardgame-hub/mosaic/engine';

class Demo extends PersistentSeatRooms {
 constructor(now){super(undefined,{table:'gemstone_rooms',capacity:4,difficulties:['normal'],graceMs:60_000,now});}
 turnKey(r){return r.game?.active==null?null:String(r.game.active);}
}
test('allowed turn limits reject coercion and preserve fallback',()=>{
 assert.equal(validateTurnSeconds(undefined,45),45);
 assert.equal(validateTurnSeconds(0),0);
 for(const x of [1,31,-1,Infinity,'60',null])assert.throws(()=>validateTurnSeconds(x));
 assert.throws(()=>validateTurnSeconds(0,30,false));
});
test('shared clock survives same-turn updates, resets on next turn and pauses empty rooms',()=>{
 let now=1000;const s=new Demo(()=>now);
 const {r,m}=s.create('A','a','private',30),b=s.join(r,'B','b');
 assert.equal(r.turnDeadline,null);
 r.game={active:0};s.touch(r);assert.equal(r.turnDeadline,31000);
 now=30999;s.touch(r);assert.equal(s.automated(r,m),false);assert.equal(r.turnDeadline,31000);
 now++;assert.equal(s.automated(r,m),true);
 r.game={active:1};s.touch(r);assert.equal(r.turnDeadline,61000);assert.equal(s.automated(r,b),false);
 s.disconnect(r,m);s.disconnect(r,b);assert.equal(r.turnDeadline,null);
 now+=100000;s.resume(r,b.token,'new-b');assert.equal(r.turnDeadline,now+30000);
});
test('unlimited retains existing disconnected-seat grace',()=>{
 let now=1000;const s=new Demo(()=>now),{r,m}=s.create('A','a'),b=s.join(r,'B','b');
 r.game={active:0};s.touch(r);assert.equal(r.turnDeadline,null);
 s.disconnect(r,m);now+=59999;assert.equal(s.automated(r,m),false);
 now++;assert.equal(s.automated(r,m),true);assert.equal(s.automated(r,b),false);
});
function started(Store){
 let now=1000;const s=new Store(undefined,{now:()=>now});
 const {r,m}=s.create('A','a','private',30),b=s.join(r,'B','b');s.ready(r,b,true);s.start(r,m);
 return {s,r,m,b,advance:ms=>{now+=ms;},now:()=>now};
}
test('Gemstone expired human move is rejected; normal automation completes turn',()=>{
 const {s,r,advance}=started(GemstoneRooms);
 try{
  const m=r.members[r.game.turn],action=available(r.game).find(a=>a.kind==='gather');
  advance(30000);assert.equal(s.view(r,m).actions.length,0);
  assert.throws(()=>s.act(r,m,r.revision,action,r.match));
  s.act(r,m,r.revision,action,r.match,true);
  assert.notEqual(r.members[r.game.turn],m);assert.equal(r.turnDeadline,61000);
 }finally{s.close();}
});
test('Mosaic and Rail enforce a server deadline including Rail opening tickets',()=>{
 const m=started(MosaicRooms),r=started(RailRooms);
 try{
  const actor=m.r.members[m.r.game.active],move=mosaic.legalActions(m.r.game)[0];
  m.advance(30000);assert.throws(()=>m.s.act(m.r,actor,m.r.revision,move,m.r.match));
  m.s.act(m.r,actor,m.r.revision,move,m.r.match,true);
  const ids=r.r.game.initialOffers[0].slice(0,2).map(t=>t.id);
  const action={kind:'keep',ids};
  r.advance(30000);assert.throws(()=>r.s.act(r.r,r.m,r.r.revision,action,r.r.match));
  r.s.act(r.r,r.m,r.r.revision,action,r.r.match,true);
  assert.equal(r.r.game.initialReady[0],true);assert.equal(r.r.turnDeadline,31000);
 }finally{m.s.close();r.s.close();}
});
test('SPL and Abyss honor explicit per-room settings',()=>{
 let now=1000;
 const spl=new SplRooms({now:()=>now});
 const {r,m}=spl.create('Host','a','private',90),b=spl.add(r,'Guest','b');
 b.ready=true;spl.start(r,m);assert.equal(r.deadline-r.availableAt,90000);
 assert.equal(spl.create('Unlimited','c','private',0).r.turnSeconds,0);
 const abyss=new Rooms({now:()=>now,turnMs:45000});
 const {room}=abyss.create('a','Host','private',60);
 abyss.join('b',room.code,'Guest');abyss.ready('a',room.code,true);abyss.ready('b',room.code,true);
 abyss.start('a',room.code);assert.equal(room.turnDeadline,61000);
});

import {createServer} from 'node:http';
import {Server} from 'socket.io';
import {io as connect} from 'socket.io-client';
import {registerGemstone} from '../src/gemstone-rooms.mjs';
test('live socket clock expires and advances a connected human seat, without disconnecting it',async()=>{
 const http=createServer(),io=new Server(http),store=registerGemstone(io,undefined,{thinkingMs:5});
 await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+http.address().port+'/gemstone',sockets=[];
 const open=async()=>{const s=connect(url,{forceNew:true,transports:['websocket']});sockets.push(s);await new Promise((resolve,reject)=>{s.once('connect',resolve);s.once('connect_error',reject)});return s;};
 const call=(s,event,data)=>new Promise((resolve,reject)=>s.timeout(3000).emit('gemstone:'+event,data,(err,reply)=>err?reject(err):resolve(reply)));
 try{
  const a=await open(),b=await open();
  const first=await call(a,'create',{name:'A',turnSeconds:30}),code=first.room.code;
  assert.ok(first.ok);assert.ok((await call(b,'join',{code,name:'B'})).ok);
  assert.ok((await call(b,'ready',{code,ready:true})).ok);
  assert.ok((await call(a,'start',{code})).ok);
  const r=store.get(code),seat=r.game.turn,current=r.members[seat];
  const token=current.token;
  // Keep the production duration validation; shorten only this test fixture's existing deadline.
  r.turnDeadline=store.now()+200;
  const c=await open();assert.ok((await call(c,'resume',{code,token})).ok);
  const end=Date.now()+8000;
  while(r.game.turn===seat&&Date.now()<end)await new Promise(resolve=>setTimeout(resolve,50));
  assert.notEqual(r.game.turn,seat);
  assert.equal(current.socket,c.id);
  assert.ok(r.turnDeadline>store.now());
 }finally{
  for(const s of sockets)s.disconnect();
  await new Promise(resolve=>io.close(resolve));store.close();
 }
});

test('all five games create unlimited rooms by default',()=>{
 for(const Store of [GemstoneRooms,MosaicRooms,RailRooms]){
  const s=new Store(undefined,{now:()=>1000});
  try{const {r}=s.create('Host','a');assert.equal(r.turnSeconds,0);}finally{s.close();}
 }
 const spl=new SplRooms({now:()=>1000});
 assert.equal(spl.create('Host','a').r.turnSeconds,0);
 const abyss=new Rooms({now:()=>1000,turnMs:45000});
 assert.equal(abyss.create('a','Host').room.turnSeconds,0);
});
test('unlimited SPL does not force a human turn or challenge, but disconnected seats still automate',()=>{
 let now=1000;const spl=new SplRooms({now:()=>now});
 const {r,m}=spl.create('Host','a'),b=spl.add(r,'Guest','b');b.ready=true;spl.start(r,m);
 now=r.availableAt+120000;assert.equal(r.deadline,0);assert.equal(spl.view(r,m).deadline,0);assert.equal(spl.auto(r,m),false);
 spl.act(r,m.id,r.state.version,{type:'PLAY',cardId:r.state.players[0].hand[0].id,claim:{number:1,flavor:'salt'}},now);
 now=r.availableAt+120000;assert.equal(spl.auto(r,b),false);spl.begin(r,b,r.state.version,now);
 assert.equal(r.deadline,0);now+=120000;assert.equal(spl.auto(r,b),false);
 spl.disconnect(r,b,false,now);assert.equal(spl.auto(r,b),false);assert.ok(Number.isFinite(spl.autoAt(r,b)));
 now=spl.autoAt(r,b);assert.equal(spl.auto(r,b),true);
});
test('unlimited Abyss waits for connected humans and still takes over disconnected seats',()=>{
 let now=1000;const s=new Rooms({now:()=>now,turnMs:45000});
 const {room,member}=s.create('a','Host');s.join('b',room.code,'Guest');
 s.ready('a',room.code,true);s.ready('b',room.code,true);s.start('a',room.code);
 now+=120000;assert.equal(room.turnDeadline,null);assert.equal(s.takeOver(room),null);
 s.disconnect('a');now+=59999;assert.equal(s.takeOver(room),null);
 now++;assert.equal(s.takeOver(room),room);assert.equal(room.takeoverPlayerId,member.playerId);
 s.botAct(room,room.version,{type:'START_TURN'});assert.equal(room.takeoverPlayerId,member.playerId);
 s.botAct(room,room.version,{type:'ROLL_DICE'});s.botAct(room,room.version,{type:'SKIP_TREASURE'});
 assert.equal(room.takeoverPlayerId,null);assert.equal(room.turnDeadline,null);
});
