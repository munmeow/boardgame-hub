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
 for(let i=0;i<3;i++)await act(i,{type:'confirmRole'});
 assert.equal((await sync(0)).game.phase,'night');
 time=120000;store.pump(store.get(code));
 assert.equal((await sync(0)).game.phase,'discussion');
 await req(0,'chat',{code,message:'hello'});
 assert.equal((await sync(1)).chat[0].text,'hello');
 for(let i=0;i<3;i++)await act(i,{type:'readyDiscussion'});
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
