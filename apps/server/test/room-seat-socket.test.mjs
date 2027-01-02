import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerSeatSocket} from '../src/room-seat-socket.mjs';

function fixture(){
 const sockets=new Map();
 let connected;
 const ns={sockets,on(event,fn){assert.equal(event,'connection');connected=fn;}};
 function connect(id){
  const handlers=new Map(),events=[];
  const socket={id,handshake:{address:'local'},on(event,fn){handlers.set(event,fn);},
   emit(...args){events.push(args);},disconnect(close){events.push(['disconnect',close]);}};
  sockets.set(id,socket);connected(socket);
  return {socket,handlers,events,request(event,data){let ack;handlers.get(event)(data,result=>{ack=result;});return ack;}};
 }
 return {ns,connect};
}
test('compatibility registration retains exact root events, ACK validation, replacement and disconnect',()=>{
 const {ns,connect}=fixture();
 const room={code:'ABC123'};
 const store={get:code=>{assert.equal(code,room.code);return room;},member:(r,id)=>({id})};
 const detached=[];
 registerSeatSocket(ns,'abyss',store,{wire:{
  binderOptions:{validate:(event,data)=>event==='room:resume'&&typeof data.code==='string'},
  eventName:event=>event,
  configure:({socket,handle,current,replace})=>{
   handle('room:resume',data=>{
    const [r,m]=current(data.code);
    replace(data.previous,'room:replaced',{payload:{code:r.code}});
    return {memberId:m.id,room:r};
   });
   return ()=>detached.push(socket.id);
  }
 }});
 const old=connect('old'),next=connect('next');
 assert.ok(next.handlers.has('room:resume'));
 assert.equal(next.handlers.has('abyss:room:resume'),false);
 assert.deepEqual(next.request('room:resume',{}),{ok:false,error:'Invalid request'});
 assert.deepEqual(next.request('room:resume',{code:room.code,previous:'old'}),{ok:true,memberId:'next',room});
 assert.deepEqual(old.events,[['room:replaced',{code:room.code}],['disconnect',true]]);
 next.handlers.get('disconnect')();
 assert.deepEqual(detached,['next']);
});
test('compatibility registration preserves SPL namespace prefix and namespace-only replacement',()=>{
 const {ns,connect}=fixture();
 registerSeatSocket(ns,'spl',{}, {wire:{binderOptions:{},configure:({handle,replace})=>{
  handle('resume',d=>{replace(d.previous,'spl:replaced',{disconnect:false});return {};});
 }}});
 const old=connect('old'),next=connect('next');
 assert.deepEqual(next.request('spl:resume',{previous:'old'}),{ok:true});
 assert.deepEqual(old.events,[['spl:replaced'],['disconnect',false]]);
});
