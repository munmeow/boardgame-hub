import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerSeatSocket,publishSeatViews} from '../src/room-seat-socket.mjs';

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
 const room={code:'ABC123',members:[]};
 const store={get:code=>{assert.equal(code,room.code);return room;},member:(r,id)=>({id})};
 const detached=[];
 registerSeatSocket(ns,'abyss',store,{publish:()=>{},wire:{
  binderOptions:{validate:(event,data)=>event==='room:resume'&&typeof data.code==='string'},
  eventName:event=>'room:'+event,
  adapt:({socket,replace})=>({
   ensureFree:()=>{},beforeEnter:()=>{},attached:()=>undefined,
   resume:(_r,data)=>({m:{id:socket.id},previous:data.previous}),
   entryReply:(r,m)=>({memberId:m.id,room:r}),
   replacePrevious:(previous,r)=>replace(previous,'room:replaced',{payload:{code:r.code}}),
   disconnect:()=>detached.push(socket.id),
  })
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
 const {ns,connect}=fixture(),room={code:'ABC123',members:[]};
 registerSeatSocket(ns,'spl',{get:()=>room},{publish:()=>{},wire:{
  binderOptions:{},adapt:({replace})=>({
   ensureFree:()=>{},beforeEnter:()=>{},attached:()=>undefined,
   resume:(_r,d)=>({m:{},previous:d.previous}),entryReply:()=>({}),
   replacePrevious:previous=>replace(previous,'spl:replaced',{disconnect:false}),
  })
 }});
 const old=connect('old'),next=connect('next');
 assert.deepEqual(next.request('spl:resume',{previous:'old'}),{ok:true});
 assert.deepEqual(old.events,[['spl:replaced'],['disconnect',false]]);
});
test('legacy aliases share authorization, one mutation, one publish and legacy ACK',()=>{
 const {ns,connect}=fixture(),room={code:'ABC123',members:[],revision:1};let mutations=0,broadcasts=0;
 const store={get:code=>{assert.equal(code,room.code);return room;},member:(_r,id)=>{if(id!=='allowed')throw Error('Not a room member');return {id};},view:(_r,m)=>({self:m.id})};
 registerSeatSocket(ns,'spl',store,{publish:()=>broadcasts++,wire:{
  binderOptions:{},eventName:event=>'spl:'+(event==='action'?'act':event),
  adapt:()=>({currentCode:()=>room.code,alwaysSnapshot:true,alwaysPublish:true,
   actions:{action:()=>{mutations++;room.revision++;}},
   mutationReply:()=>({}),
  })
 }});
 const denied=connect('denied'),allowed=connect('allowed');
 assert.equal(allowed.handlers.has('spl:action'),false);
 assert.deepEqual(denied.request('spl:act',{}),{ok:false,error:'Not a room member'});
 assert.deepEqual(allowed.request('spl:act',{}),{ok:true});
 assert.equal(mutations,1);assert.equal(broadcasts,1);
 assert.deepEqual(allowed.request('spl:sync',{revision:room.revision}),{ok:true,room:{self:'allowed'}});
 assert.equal(broadcasts,1);
});

test('shared publish sends only recipient-specific views to connected sockets',()=>{
 const deliveries=[];
 const ns={sockets:new Map(['a','b'].map(id=>[id,{emit:(event,view)=>deliveries.push({id,event,view})}]))};
 const room={members:[{id:'seat-a',socket:'a'},{id:'seat-b',socket:'b'},{id:'offline',socket:'missing'},{id:'bot'}]};
 const store={view:(_room,member)=>({privateFor:member.id})};
 publishSeatViews(ns,'test',store,room);
 assert.deepEqual(deliveries,[{id:'a',event:'test:state',view:{privateFor:'seat-a'}},{id:'b',event:'test:state',view:{privateFor:'seat-b'}}]);
});
test('game-specific seat actions share member authorization, ACK and publish policy',()=>{
 const {ns,connect}=fixture(),room={code:'ABC123',members:[]};let broadcasts=0;
 const store={now:()=>100,get:()=>room,member:(_r,socket)=>{if(socket!=='allowed')throw Error('Not a room member');return {id:'member'};},view:(_r,m)=>({self:m.id})};
 registerSeatSocket(ns,'test',store,{publish:()=>broadcasts++,extraActions:{chat:(_r,_m,d)=>d.newMessage}});
 const denied=connect('denied'),allowed=connect('allowed');
 assert.deepEqual(denied.request('test:chat',{code:room.code,newMessage:true}),{ok:false,error:'Not a room member'});
 assert.deepEqual(allowed.request('test:chat',{code:room.code,newMessage:false}),{ok:true,room:{self:'member'}});
 assert.equal(broadcasts,0);
 assert.deepEqual(allowed.request('test:chat',{code:room.code,newMessage:true}),{ok:true,room:{self:'member'}});
 assert.equal(broadcasts,1);
});
