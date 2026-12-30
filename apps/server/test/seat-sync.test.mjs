import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PersistentSeatRooms} from '../src/room-lifecycle.mjs';
import {registerSeatSocket} from '../src/room-seat-socket.mjs';

class Store extends PersistentSeatRooms {
  constructor(){super(undefined,{table:'gemstone_rooms',capacity:4,difficulties:['normal'],graceMs:60_000});}
  view(r,m){return {code:r.code,match:r.match,revision:r.revision,seat:m.id,privateHand:m.hand??[]};}
}

function fixture(){
  const store=new Store(),sockets=new Map();let connect,publishes=0;
  const ns={sockets,on(event,handler){assert.equal(event,'connection');connect=handler;}};
  registerSeatSocket(ns,'gemstone',store,{publish(){publishes++;}});
  function socket(id){
    const handlers=new Map();let disconnected=false;
    const s={id,on(event,fn){handlers.set(event,fn);},emit(){},disconnect(){disconnected=true;handlers.get('disconnect')?.();}};
    sockets.set(id,s);connect(s);
    return {get disconnected(){return disconnected;},call(event,data){let response;handlers.get('gemstone:'+event)(data,r=>{response=r;});return response;}};
  }
  return {store,socket,get publishes(){return publishes;}};
}
test('conditional sync is read-only, member-scoped, and repairs a missed revision',()=>{
  const f=fixture(),a=f.socket('a'),b=f.socket('b'),outside=f.socket('outside');
  const first=a.call('create',{name:'A'}),code=first.room.code;
  const second=b.call('join',{code,name:'B'}),r=f.store.get(code);
  r.members[0].hand=['A-only'];r.members[1].hand=['B-only'];
  const revision=r.revision,publishes=f.publishes;
  assert.deepEqual(a.call('sync',{code,match:r.match,revision}),{ok:true,unchanged:true});
  const missed=a.call('sync',{code,match:r.match,revision:revision-1});
  assert.equal(missed.room.revision,revision);
  assert.deepEqual(missed.room.privateHand,['A-only']);
  assert.equal(b.call('sync',{code}).room.seat,second.id);
  assert.equal(outside.call('sync',{code}).ok,false);
  assert.equal(r.revision,revision);
  assert.equal(f.publishes,publishes);
});
test('resume retransmission on same socket does not bump revision or reassign another seat',()=>{
  const f=fixture(),a=f.socket('a'),b=f.socket('b'),next=f.socket('next');
  const first=a.call('create',{name:'A'}),code=first.room.code;
  const other=b.call('join',{code,name:'B'});
  const r=f.store.get(code);
  const resumed=next.call('resume',{code,token:first.token});
  assert.ok(resumed.ok);assert.equal(a.disconnected,true);
  const rev=r.revision,publishes=f.publishes;
  assert.equal(next.call('resume',{code,token:first.token}).id,first.id);
  assert.equal(next.call('resume',{code,token:other.token}).ok,false);
  assert.equal(r.revision,rev);assert.equal(f.publishes,publishes);
  assert.equal(a.call('sync',{code}).ok,false);
});
