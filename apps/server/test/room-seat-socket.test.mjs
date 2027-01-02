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
test('all seat operation policies use the canonical namespace, ACK and replacement',()=>{
 const {ns,connect}=fixture(),room={code:'ABC123',members:[]};
 const store={get:code=>{assert.equal(code,room.code);return room;},view:r=>r};
 const detached=[];
 registerSeatSocket(ns,'abyss',store,{publish:()=>{},
  binderOptions:{validate:(event,data)=>event==='abyss:resume'&&typeof data.code==='string'},
  operations:({socket,replace})=>({
   ensureFree:()=>{},beforeEnter:()=>{},attached:()=>undefined,
   resume:(_r,data)=>({m:{id:socket.id,token:'t'},previous:data.previous}),
   replacePrevious:(previous,r)=>replace(previous,'abyss:replaced',{payload:{code:r.code},disconnect:false}),
   disconnect:()=>detached.push(socket.id),
  })
 });
 const old=connect('old'),next=connect('next');
 assert.equal(next.handlers.has('room:resume'),false);
 assert.deepEqual(next.request('abyss:resume',{}),{ok:false,error:'Invalid request'});
 assert.deepEqual(next.request('abyss:resume',{code:room.code,previous:'old'}),{ok:true,id:'next',token:'t',room});
 assert.deepEqual(old.events,[['abyss:replaced',{code:room.code}],['disconnect',false]]);
 next.handlers.get('disconnect')();
 assert.deepEqual(detached,['next']);
});
test('canonical mutation policy enforces room membership and publishes exactly once',()=>{
 const {ns,connect}=fixture(),room={code:'ABC123',members:[],revision:1};let mutations=0,broadcasts=0;
 const store={get:code=>{assert.equal(code,room.code);return room;},member:(_r,id)=>{if(id!=='allowed')throw Error('Not a room member');return {id};},view:(_r,m)=>({self:m.id})};
 registerSeatSocket(ns,'spl',store,{publish:()=>broadcasts++,binderOptions:{},
  operations:()=>({alwaysSnapshot:true,alwaysPublish:true,actions:{action:()=>{mutations++;room.revision++;}}})
 });
 const denied=connect('denied'),allowed=connect('allowed');
 assert.equal(allowed.handlers.has('spl:act'),false);
 assert.deepEqual(denied.request('spl:action',{code:room.code}),{ok:false,error:'Not a room member'});
 assert.deepEqual(allowed.request('spl:action',{code:room.code}),{ok:true,room:{self:'allowed'}});
 assert.equal(mutations,1);assert.equal(broadcasts,1);
 assert.deepEqual(allowed.request('spl:sync',{code:room.code,revision:room.revision}),{ok:true,room:{self:'allowed'}});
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
