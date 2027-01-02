import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {RailRooms} from '../src/rail-rooms.mjs';
import {MosaicRooms} from '../src/mosaic-rooms.mjs';
import {Rooms} from '../src/rooms.mjs';
import {PersistentSeatRooms} from '../src/room-lifecycle.mjs';
import {RoomStore} from '../src/room-store.mjs';
import {SplRooms} from '../src/spl-rooms.mjs';

for(const [game,Store,table] of [['Rail',RailRooms,'rail_rooms'],['Mosaic',MosaicRooms,'mosaic_rooms']]){
 test(game+' keeps exactly 60 seconds of host grace and restores the human seat',()=>{
  let now=1_000_000;
  const store=new Store(undefined,{now:()=>now});
  try {
   const {r,m}=store.create('Host','s1'), peer=store.join(r,'Guest','s2');
   store.ready(r,peer,true);
   store.start(r,m);
   store.disconnect(r,m);
   const revision=r.revision;
   now+=59_999;
   assert.equal(store.expire(r),false);
   assert.equal(r.host,m.id);
   assert.equal(r.revision,revision);
   assert.equal(store.view(r,peer).members[0].takeover,false);
   now+=1;
   assert.equal(store.expire(r),true);
   assert.equal(r.host,peer.id);
   assert.equal(store.view(r,peer).members[0].takeover,true);
   const match=r.match;
   const resume=store.resume(r,m.token,'s3');
   assert.equal(resume.m,m);
   assert.equal(r.host,peer.id);
   assert.equal(r.match,match);
   assert.equal(store.view(r,m).members[0].takeover,false);
   const replacement=store.resume(r,m.token,'s4');
   assert.equal(replacement.previous,'s3');
   assert.equal(store.member(r,'s4'),m);
   assert.throws(()=>store.member(r,'s3'),/Not a room member/);
  } finally { store.close(); }
 });
 test(game+' opens legacy snapshot table and normalizes connections after restart',()=>{
  const dir=mkdtempSync(join(tmpdir(),'room-lifecycle-')),path=join(dir,'suite.sqlite');
  const legacy={code:'A1B2C3D4',visibility:'private',members:[
   {id:'host',token:'legacy-token',name:'Host',socket:'old-sock',bot:false,ready:true,disconnectedAt:null},
  ],game:null,host:'host',revision:9,match:3,touched:100};
  let store;
  try {
   const original=new DatabaseSync(path);
   original.exec(`CREATE TABLE ${table} (code TEXT PRIMARY KEY,snapshot TEXT NOT NULL)`);
   original.prepare(`INSERT INTO ${table} VALUES (?, ?)`).run(legacy.code,JSON.stringify(legacy));
   original.close();
   store=new Store(path,{now:()=>200});
   const r=store.get(' a1b2c3d4 ');
   assert.equal(r.match,3);
   assert.equal(r.revision,9);
   assert.equal(r.members[0].socket,null);
   assert.equal(r.members[0].disconnectedAt,200);
   assert.equal(r.members[0].ready,false);
   const {m}=store.resume(r,'legacy-token','new-sock');
   const view=store.view(r,m);
   assert.equal(view.members[0].connected,true);
   assert.equal('token' in view.members[0],false);
   const inspector=new DatabaseSync(path);
   try {
    const snapshot=JSON.parse(inspector.prepare(`SELECT snapshot FROM ${table} WHERE code=?`).get(r.code).snapshot);
    assert.equal(snapshot.members[0].socket,null);
    assert.equal(snapshot.members[0].token,'legacy-token');
   } finally {inspector.close();}
  } finally {store?.close();rmSync(dir,{recursive:true,force:true});}
 });
}

test('Abyss preserves its storage and uses the injected clock for turn deadlines',()=>{
 const store=new RoomStore(':memory:');
 let now=42_000;
 const rooms=new Rooms({now:()=>now,turnMs:1000,store});
 try {
  const {room}=rooms.create('one','Host','private',30);
  rooms.join('two',room.code,'Guest');
  rooms.ready('one',room.code,true);
  rooms.ready('two',room.code,true);
  rooms.start('one',room.code);
  assert.equal(rooms.view(room).serverNow,42_000);
  assert.equal(room.turnDeadline,72_000);
  now=71_999;
  assert.equal(rooms.takeOver(room),null);
  now=72_000;
  assert.equal(rooms.takeOver(room),room);
  store.save(room);
  assert.equal(store.load()[0].turnDeadline,null);
  assert.equal(store.load()[0].members[0].socketId,null);
 } finally {store.close();}
});
test('SPL preserves its independent ready and timing policy with the shared clock',()=>{
 const now=()=>123_456;
 const store=new SplRooms({now});
 const {r,m}=store.create('  Host  ','a','private',30);
 const peer=store.add(r,'Guest','b');
 assert.equal(m.name,'Host');
 assert.equal(r.touched,now());
 peer.ready=true;
 store.start(r,m);
 assert.equal(store.view(r,m).serverNow,now());
 assert.ok(r.availableAt>now());
 assert.equal(r.deadline,r.availableAt+30_000);
});


test('SPL restores persisted state, sessions and a fresh turn deadline after restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'spl-recovery-')),path=join(dir,'rooms.sqlite');
 let now=1000000,store=new SplRooms({now:()=>now,path});
 try{
  const {r,m}=store.create('Host','a','private',30),peer=store.add(r,'Guest','b');
  peer.ready=true;store.start(r,m);
  const state=JSON.stringify(r.state),code=r.code,token=m.token,revision=r.revision;
  store.close();now+=60000;
  store=new SplRooms({now:()=>now,path});
  const restored=store.get(code);
  assert.equal(JSON.stringify(restored.state),state);
  assert.equal(restored.revision,revision);
  assert.equal(restored.members[0].socket,null);
  assert.equal(restored.members[0].disconnectedAt,now);
  assert.equal(restored.previous,null);assert.equal(restored.timeline,null);
  assert.equal(restored.deadline,now+30000);
  const resumed=store.resume(restored,token,'new-a');
  assert.equal(resumed.id,m.id);assert.equal(resumed.socket,'new-a');
  const view=store.view(restored,resumed);
  assert.equal(view.members[0].connected,true);
  assert.equal('token' in view.members[0],false);
  store.delete(code);assert.equal(store.snapshots.load().length,0);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});

test('Abyss and SPL share persistent seat base without changing persisted field names',()=>{
 const snapshots=new RoomStore(':memory:');
 const abyss=new Rooms({store:snapshots});
 const spl=new SplRooms({path:':memory:'});
 try{
  assert.ok(abyss instanceof PersistentSeatRooms);
  assert.ok(spl instanceof PersistentSeatRooms);
  const {room,member}=abyss.persist(null,()=>abyss.create('a','Host'));
  const saved=snapshots.load()[0];
  assert.equal(room.code.length,6);
  assert.equal(saved.hostId,member.id);
  assert.equal(saved.members[0].token,member.token);
  assert.equal(saved.members[0].socketId,null);
  assert.equal('game' in saved,false);
  const {r,m}=spl.create('Host','s');
  const stored=spl.snapshots.load()[0];
  assert.equal(r.code.length,8);
  assert.equal(stored.host,m.id);
  assert.equal(stored.members[0].socket,null);
  assert.equal(stored.members[0].token,m.token);
  assert.equal('game' in stored,false);
 }finally{snapshots.close();spl.close();}
});

test('shared snapshot transaction restores the existing Abyss room on a failed write',()=>{
 let fail=false;
 const store={load:()=>[],save:()=>{if(fail)throw Error('disk failure');},delete:()=>{}};
 const rooms=new Rooms({store});
 const {room}=rooms.persist(null,()=>rooms.create('a','Host'));
 const version=room.version;
 fail=true;
 assert.throws(()=>rooms.persist(room.code,()=>rooms.ready('a',room.code,true)),/storage is temporarily unavailable/);
 assert.equal(rooms.rooms.get(room.code),room);
 assert.equal(room.version,version);
 assert.equal(room.members[0].ready,false);
});
