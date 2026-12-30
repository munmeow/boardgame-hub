import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import {io as connect} from 'socket.io-client';
import {GemstoneRooms,registerGemstone} from '../src/gemstone-rooms.mjs';
import {COLORS,total} from '../dist/gemstone/engine.js';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
function started(s){const {r,m}=s.create('A','a');const b=s.join(r,'B','b');s.ready(r,b,true);s.start(r,m);return {r,m,b};}
test('online matches initialize the correct bank for two, three and four players',()=>{
 for(const [count,gems] of [[2,4],[3,5],[4,7]]){
  const s=new GemstoneRooms();try{
   const {r,m}=s.create('A','a'),members=[m];
   for(let i=1;i<count;i++){const member=s.join(r,'Player '+i,'socket-'+i);s.ready(r,member,true);members.push(member);}
   s.start(r,m);
   const expected={diamond:gems,ruby:gems,sapphire:gems,emerald:gems,onyx:gems,gold:5};
   assert.deepEqual(r.game.bank,expected);assert.deepEqual(r.game.supply,expected);
   assert.equal(total(r.game.bank),gems*5+5);
   for(const member of members)assert.deepEqual(s.view(r,member).game.bank,expected);
  }finally{s.close();}
 }
});
test('authoritative moves, hidden reserves, stale revision and capacity',()=>{
 const s=new GemstoneRooms();try{const {r,m,b}=started(s),rev=r.revision;
  assert.throws(()=>s.act(r,b,rev,{kind:'sealDeck',tier:1},r.match));
  assert.throws(()=>s.act(r,m,rev-1,{kind:'sealDeck',tier:1},r.match));
  assert.throws(()=>s.act(r,m,rev,{kind:'sealDeck',tier:99},r.match));
  s.act(r,m,rev,{kind:'sealDeck',tier:1},r.match);
  const a=s.view(r,m),v=s.view(r,b);assert.equal(a.game.players[0].sealed.length,1);
  assert.equal(v.game.players[0].sealed.length,0);assert.equal(v.game.players[0].sealedCount,1);
  assert.equal(v.game.decks,undefined);assert.equal(v.members[0].token,undefined);assert.equal(v.game.deckCounts[0],35);
  assert.deepEqual(a.actions,[]);assert.ok(v.actions.length);assert.throws(()=>s.act(r,m,rev,{kind:'sealDeck',tier:1},r.match));
  assert.throws(()=>s.addBot(r,m,'easy'));
 }finally{s.close();}
});
test('return batch is atomic, invalid payload leaves revision and state unchanged',()=>{
 const s=new GemstoneRooms();try{const {r,m}=started(s);
  for(const c of COLORS){r.game.players[0].tokens[c]=2;r.game.bank[c]-=2;}
  s.act(r,m,r.revision,{kind:'sealDeck',tier:1},r.match);
  assert.equal(r.game.phase,'return');assert.equal(total(r.game.players[0].tokens),11);
  const before=JSON.stringify(r.game),rev=r.revision;
  assert.throws(()=>s.act(r,m,rev,{kind:'returnBatch',colors:['bad']},r.match));
  assert.equal(JSON.stringify(r.game),before);assert.equal(r.revision,rev);
  s.act(r,m,rev,{kind:'returnBatch',colors:['diamond']},r.match);
  assert.equal(total(r.game.players[0].tokens),10);assert.equal(r.game.players[0].tokens.gold,1);assert.equal(r.game.turn,1);
 }finally{s.close();}
});
test('persistent resume, expiry and forfeiture without bots',()=>{
 const d=mkdtempSync(join(tmpdir(),'gemstone-'));let now=1000,s=new GemstoneRooms(join(d,'room.sqlite'),{now:()=>now});try{
  const {r,m,b}=started(s);const code=r.code,token=m.token,tokenB=b.token,match=r.match;
  s.act(r,m,r.revision,{kind:'sealDeck',tier:2},match);s.close();
  s=new GemstoneRooms(join(d,'room.sqlite'),{now:()=>now});const restored=s.get(code);
  const resumed=s.resume(restored,token,'a2').m;const peer=s.resume(restored,tokenB,'b2').m;
  assert.equal(s.view(restored,resumed).game.players[0].sealed.length,1);
  s.disconnect(restored,resumed,false,now);now+=59999;s.expire(restored);assert.notEqual(restored.game.phase,'finished');
  now++;s.expire(restored);assert.equal(restored.game.phase,'finished');
  assert.deepEqual(s.view(restored,peer).forfeited,[resumed.id]);assert.equal(s.view(restored,peer).results[0].playerId,peer.id);
  s.rematch(restored,peer);assert.equal(restored.game,null);assert.equal(restored.members.length,1);
 }finally{s.close();rmSync(d,{recursive:true,force:true});}
});
const call=(s,event,data)=>new Promise((resolve,reject)=>s.timeout(3000).emit('gemstone:'+event,data,(err,res)=>err?reject(err):resolve(res)));
const open=url=>new Promise((resolve,reject)=>{const s=connect(url,{transports:['websocket'],forceNew:true,reconnection:false});s.once('connect',()=>resolve(s));s.once('connect_error',reject);});
test('two sockets create, join, start, synchronize and resume',async()=>{
 const http=createServer(),io=new Server(http),store=registerGemstone(io);
 await new Promise(r=>http.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+http.address().port+'/gemstone';
 let a,b;try{a=await open(url);b=await open(url);const first=await call(a,'create',{name:'A',visibility:'public'}),code=first.room.code;
 assert.ok(first.ok);assert.equal((await call(b,'list',{})).rooms[0].code,code);
 assert.ok((await call(b,'join',{code,name:'B'})).ok);assert.ok((await call(b,'ready',{code,ready:true})).ok);
 const start=await call(a,'start',{code});assert.ok(start.ok);const revision=start.room.revision,match=start.room.match;
 const broadcast=new Promise((resolve,reject)=>{const handler=state=>{if(state.match!==match||state.revision<=revision)return;clearTimeout(timer);b.off('gemstone:state',handler);resolve(state);};const timer=setTimeout(()=>{b.off('gemstone:state',handler);reject(Error('No action revision broadcast'));},3000);b.on('gemstone:state',handler);});
 const move=await call(a,'action',{code,revision,match,action:{kind:'sealDeck',tier:1}});assert.ok(move.ok);
 const other=await broadcast;assert.equal(other.game.turn,1);assert.equal(other.game.players[0].sealed.length,0);
 a.disconnect();await new Promise(r=>setTimeout(r,30));a=await open(url);const resumed=await call(a,'resume',{code,token:first.token});assert.ok(resumed.ok);assert.equal(resumed.room.game.players[0].sealed.length,1);
 }finally{a?.disconnect();b?.disconnect();await new Promise(r=>io.close(r));store.close();}
});
