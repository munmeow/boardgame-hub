import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRoomRequestBinder} from '../src/room-request-binder.mjs';
import {RequestLimits} from '../src/request-limits.mjs';

function fake(address='local'){
 const handlers=new Map(),socket={handshake:{address},on:(event,fn)=>handlers.set(event,fn)};
 return {socket,send(event,data){let result;handlers.get(event)(data,reply=>{assert.equal(result,undefined,'only one acknowledgement');result=reply;});return result;},noAck(event,data){handlers.get(event)(data);}};
}
test('shared binder rejects malformed envelopes and missing acknowledgement; recovers after rate window',()=>{
 let now=0,calls=0;
 const socket=fake();createRoomRequestBinder(socket.socket,{now:()=>now,socketLimit:3})('room:join',d=>{calls++;return {code:d.code}});
 socket.noAck('room:join',{code:'ABC'});
 assert.deepEqual(socket.send('room:join',[]),{ok:false,error:'Invalid request'});
 assert.deepEqual(socket.send('room:join',{code:'ABC'}),{ok:true,code:'ABC'});
 assert.deepEqual(socket.send('room:join',null),{ok:false,error:'Invalid request'});
 assert.deepEqual(socket.send('room:join',{code:'ABC'}),{ok:false,error:'Too many requests'});
 now=10001;
 assert.deepEqual(socket.send('room:join',{code:'ABC'}),{ok:true,code:'ABC'});
 assert.equal(calls,2);
});
test('SPL-compatible binder preserves strict validator, public error mapping and IP create quota',()=>{
 let now=0;const limits=new RequestLimits();
 const a=fake(),b=fake();
 for(const f of [a,b])createRoomRequestBinder(f.socket,{now:()=>now,limits,validate:(_e,d)=>d.valid===true,formatError:()=> 'Request failed'})('spl:create',d=>{if(d.fail)throw Error('private detail');return {}});
 assert.deepEqual(a.send('spl:create',{}),{ok:false,error:'Invalid request'});
 assert.deepEqual(a.send('spl:create',{valid:true,fail:true}),{ok:false,error:'Request failed'});
 for(let i=0;i<11;i++)assert.equal((i%2?a:b).send('spl:create',{valid:true}).ok,true);
 assert.deepEqual(b.send('spl:create',{valid:true}),{ok:false,error:'Too many room requests'});
 now=60001;assert.equal(b.send('spl:create',{valid:true}).ok,true);
});
