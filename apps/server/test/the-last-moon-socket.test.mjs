import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import {io as client} from 'socket.io-client';
import {registerLastMoon} from '../src/the-last-moon-rooms.mjs';
test('three real sockets complete a private match', {timeout:15000}, async()=>{
 let time=0;const http=createServer(),io=new Server(http),store=registerLastMoon(io,{now:()=>time});
 const sockets=[];
 try{
 await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+http.address().port+'/the-last-moon';
 for(let i=0;i<3;i++){const s=client(url,{transports:['websocket'],forceNew:true});sockets.push(s);await new Promise((resolve,reject)=>{s.once('connect',resolve);s.once('connect_error',reject)});}
 const req=async(i,event,data={})=>{const reply=await sockets[i].timeout(2000).emitWithAck('the-last-moon:'+event,data);assert.equal(reply.ok,true,reply.error);return reply;};
 const a=await req(0,'create',{name:'A',visibility:'private'}),code=a.room.code;
 const b=await req(1,'join',{code,name:'B'}),c=await req(2,'join',{code,name:'C'});
 const ids=[a.id,b.id,c.id];
 const sync=async i=>(await req(i,'sync',{code})).room;
 const act=async(i,action)=>{const room=await sync(i);return req(i,'action',{code,match:room.match,revision:room.revision,action});};
 for(let i=0;i<3;i++)await req(i,'ready',{code,ready:true});
 await req(0,'start',{code});
 const revealViews=await Promise.all([0,1,2].map(sync));
 await Promise.all(revealViews.map((room,i)=>req(i,'action',{code,match:room.match,revision:room.revision,action:{type:'confirmRole'}})));
 const night=await sync(0);
 assert.equal(night.game.phase,'night');
 assert.equal(night.night.timeline.elapsedMs,0);
 const r=store.get(code);
 time+=1000;
 const refreshed=(await req(0,'sync',{code,match:night.match,revision:night.revision})).room;
 assert.equal(refreshed.revision,night.revision);
 assert.equal(refreshed.night.timeline.elapsedMs,1000);
 assert.equal(refreshed.night.timeline.totalMs,night.night.timeline.totalMs);
 while(r.narration){time=r.deadline;store.pump(r);}
 assert.equal((await sync(0)).game.phase,'discussion');
 const message={code,match:(await sync(0)).match,message:'hello',clientId:'test-message-1'};
 const delivered=(await req(0,'chat',message)).room;
 assert.equal(delivered.chat[0].clientId,message.clientId);
 const duplicate=(await req(0,'chat',message)).room;
 assert.equal(duplicate.chat.length,1);
 const other=await sync(1);
 assert.equal(other.chat[0].text,'hello');
 assert.equal('clientId' in other.chat[0],false);
 const stale=await sockets[0].timeout(2000).emitWithAck('the-last-moon:chat',{...message,match:message.match-1});
 assert.equal(stale.ok,false);
 const discussionViews=await Promise.all([0,1,2].map(sync));
 await Promise.all(discussionViews.map((room,i)=>req(i,'action',{code,match:room.match,revision:room.revision,action:{type:'readyDiscussion'}})));
 let leaked=0;const listener=()=>leaked++;sockets[1].on('the-last-moon:state',listener);
 const before=await sync(1);
 await act(0,{type:'vote',target:ids[1]});
 assert.deepEqual(await sync(1),before);
 assert.equal(leaked,0);sockets[1].off('the-last-moon:state',listener);
 await act(1,{type:'vote',target:ids[0]});await act(2,{type:'vote',target:ids[0]});
 const end=await sync(2);assert.equal(end.game.phase,'finished');assert.equal(end.game.finalRoles.length,6);assert.deepEqual(end.game.votes,[1,0,0]);
 await req(0,'rematch',{code});assert.equal((await sync(1)).game,null);
 }finally{for(const s of sockets)s.disconnect();store.close();await new Promise(resolve=>io.close(resolve));}
});

for(let size=4;size<=10;size++){
 test(`private room with ${size} sockets: resume, sealed votes and rematch`,{timeout:20000},async()=>{
  let time=0;
  const http=createServer(),io=new Server(http),store=registerLastMoon(io,{now:()=>time});
  const sockets=[];
  try{
   await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve));
   const url='http://127.0.0.1:'+http.address().port+'/the-last-moon';
   const connect=async i=>{
    const socket=client(url,{transports:['websocket'],forceNew:true,reconnection:false});
    sockets[i]=socket;
    await new Promise((resolve,reject)=>{socket.once('connect',resolve);socket.once('connect_error',reject);});
   };
   const send=(i,event,data)=>sockets[i].timeout(3000).emitWithAck('the-last-moon:'+event,data);
   const req=async(i,event,data)=>{
    const reply=await send(i,event,data);
    assert.equal(reply.ok,true,reply.error);
    return reply;
   };
   await connect(0);
   const host=await req(0,'create',{name:'Seat 1',visibility:'private'});
   const code=host.room.code,seats=[host],last=size-1;
   const sync=async i=>(await req(i,'sync',{code})).room;
   const action=async(i,action)=>{
    const {match,revision}=await sync(i);
    return req(i,'action',{code,match,revision,action});
   };
   for(let i=1;i<size;i++){
    await connect(i);
    seats.push(await req(i,'join',{code,name:'Seat '+(i+1)}));
   }
   for(let i=0;i<size;i++)await req(i,'ready',{code,ready:true});
   await req(0,'start',{code});
   for(let i=0;i<size;i++){
    const view=await sync(i);
    assert.equal(view.game.viewer,seats[i].id);
    assert.equal(view.game.players.length,size);
    assert.equal('finalRoles' in view.game,false);
    assert.equal(view.members.some(m=>'token' in m),false);
    await action(i,{type:'confirmRole'});
   }
   const night=await sync(last);
   assert.equal(night.game.phase,'night');
   assert.equal(night.narration.stage,'intro');
   assert.equal((await sync(0)).narration.clip,night.narration.clip);
   const r=store.get(code);
   time=r.deadline;store.pump(r);
   assert.equal(r.narration.stage,'wake');
   time=r.deadline;store.pump(r);
   assert.equal(r.narration.stage,'action');
   time+=5000;
   const pause=new Promise(resolve=>{
    const onState=room=>{if(room.paused){sockets[0].off('the-last-moon:state',onState);resolve(room);}};
    sockets[0].on('the-last-moon:state',onState);
   });
   sockets[last].disconnect();
   assert.equal((await pause).night.remainingMs,10000);
   time+=60000;
   await connect(last);
   const resumed=(await req(last,'resume',{code,token:seats[last].token})).room;
   assert.equal(resumed.paused,false);
   assert.equal(resumed.game.viewer,seats[last].id);
   assert.equal(resumed.game.originalRole,night.game.originalRole);
   assert.equal(resumed.night.remainingMs,10000);
   while(r.narration){time=r.deadline;store.pump(r);}
   assert.equal((await sync(0)).game.phase,'discussion');
   for(let i=0;i<size;i++)await action(i,{type:'readyDiscussion'});
   const before=await sync(last);
   const {match,revision}=await sync(0);
   const vote={code,match,revision,action:{type:'vote',target:seats[1].id}};
   await req(0,'action',vote);
   assert.equal((await send(0,'action',vote)).ok,false);
   assert.deepEqual(await sync(last),before);
   for(let i=1;i<size;i++)await action(i,{type:'vote',target:seats[(i+1)%size].id});
   const end=await sync(0);
   assert.equal(end.game.phase,'finished');
   assert.deepEqual(end.game.eliminated,[]);
   assert.equal(end.game.finalRoles.length,size+3);
   for(let i=1;i<size;i++){
    const result=(await sync(i)).game;
    assert.deepEqual(result.finalRoles,end.game.finalRoles);
    assert.deepEqual(result.winners,end.game.winners);
    assert.deepEqual(result.votes,end.game.votes);
   }
   await req(0,'rematch',{code});
   const lobby=await sync(last);
   assert.equal(lobby.game,null);
   assert.equal(lobby.members.length,size);
   assert.ok(lobby.members.every(m=>!m.ready));
  }finally{
   for(const socket of sockets)socket.disconnect();
   store.close();
   await new Promise(resolve=>io.close(resolve));
  }
 });
}

test('public socket discovery, private exclusion, join and hide on start',{timeout:15000},async()=>{
 const http=createServer(),io=new Server(http),store=registerLastMoon(io,{now:()=>0,enableAdvancedBots:false});
 const sockets=[];
 try{
  await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+http.address().port+'/the-last-moon';
  for(let i=0;i<4;i++){
   const s=client(url,{transports:['websocket'],forceNew:true,reconnection:false});sockets.push(s);
   await new Promise((resolve,reject)=>{s.once('connect',resolve);s.once('connect_error',reject);});
  }
  const send=(i,event,data={})=>sockets[i].timeout(2000).emitWithAck('the-last-moon:'+event,data);
  const req=async(i,event,data={})=>{const reply=await send(i,event,data);assert.equal(reply.ok,true,reply.error);return reply;};
  const privateRoom=await req(0,'create',{name:'Private'});
  assert.equal(privateRoom.room.visibility,'private');
  const bad=await send(1,'create',{name:'Invalid',visibility:'unlisted'});
  assert.equal(bad.ok,false);
  const publicRoom=await req(1,'create',{name:'Public',visibility:'public'}),code=publicRoom.room.code;
  assert.equal(publicRoom.room.visibility,'public');
  assert.deepEqual((await req(2,'list')).rooms,[{code,seats:1}]);
  const guest=await req(2,'join',{name:'Guest',code});
  assert.equal(guest.room.visibility,'public');
  assert.deepEqual((await req(3,'list')).rooms,[{code,seats:2}]);
  await req(3,'join',{name:'Third',code});
  for(const i of [1,2,3])await req(i,'ready',{code,ready:true});
  await req(1,'start',{code});
  assert.deepEqual((await req(0,'list')).rooms,[]);
  assert.equal((await req(2,'sync',{code})).room.visibility,'public');
 }finally{for(const s of sockets)s.disconnect();store.close();await new Promise(resolve=>io.close(resolve));}
});
