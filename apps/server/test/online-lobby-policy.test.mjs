import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Rooms} from '../src/rooms.mjs';
import {SplRooms} from '../src/spl-rooms.mjs';
import {RailRooms} from '../src/rail-rooms.mjs';
import {MosaicRooms} from '../src/mosaic-rooms.mjs';
import {GemstoneRooms} from '../src/gemstone-rooms.mjs';
import {LastMoonRooms} from '../src/the-last-moon-rooms.mjs';

const levels=['easy','normal','hard','expert'];
const title=level=>level[0].toUpperCase()+level.slice(1);
test('Abyss: only connected non-host humans must be ready; bot names are title case',()=>{
 const store=new Rooms(),{room,member:host}=store.create('h','Host');
 store.join('g',room.code,'Guest');
 assert.throws(()=>store.start('h',room.code),/ready/i);
 assert.throws(()=>store.start('g',room.code),/host/i);
 for(const level of levels)store.addBot('h',room.code,level);
 assert.deepEqual(room.members.filter(m=>m.isBot).map(m=>m.name),levels.map(l=>title(l)+' Bot'));
 store.ready('g',room.code,true);
 assert.equal(host.ready,false);
 store.start('h',room.code);
 assert.ok(room.state);
});
for(const [game,Store] of [['Rail and Ticket',RailRooms],['Mosaic',MosaicRooms],['Gemstone Dynasty',GemstoneRooms]]){
 test(game+': host readiness exempt; supported bot names are capitalized',()=>{
  const store=new Store(undefined,{now:()=>0});
  try{
   const {r,m}=store.create('Host','h'),peer=store.join(r,'Guest','g');
   assert.throws(()=>store.start(r,m));assert.throws(()=>store.start(r,peer));
   for(const level of store.difficulties){store.addBot(r,m,level);const bot=r.members.at(-1);assert.equal(bot.name,title(level)+' Bot');store.remove(r,m,bot.id);}
   store.addBot(r,m,'normal');store.ready(r,peer,true);assert.equal(m.ready,false);
   store.start(r,m);assert.ok(r.game);
  }finally{store.close();}
 });
}
test('Salt, Pepper, Lime: host readiness exempt and bot names are title case',()=>{
 const store=new SplRooms({now:()=>0});
 try{
  const {r,m}=store.create('Host','h'),peer=store.add(r,'Guest','g');
  assert.throws(()=>store.start(r,m));assert.throws(()=>store.start(r,peer));
  for(const level of levels)store.bot(r,m,level);
  assert.deepEqual(r.members.filter(x=>x.bot).map(x=>x.name),levels.map((l,i)=>title(l)+' Bot '+(i+2)));
  peer.ready=true;assert.equal(m.ready,false);store.start(r,m);assert.ok(r.state);
 }finally{store.close();}
});
test('Last Moon: host can start at three seats, after other human is ready; AI personality names preserved',()=>{
 const store=new LastMoonRooms({now:()=>0,enableAdvancedBots:true});
 try{
  const {r,m}=store.create('Host','h'),peer=store.join(r,'Guest','g');
  store.ready(r,peer,true);assert.throws(()=>store.start(r,m));
  store.addBot(r,m,'normal');assert.equal(r.members.at(-1).name,'Bot Ethan');
  assert.throws(()=>store.start(r,m));assert.throws(()=>store.start(r,peer));
  store.ready(r,peer,true);assert.equal(m.ready,false);
  store.start(r,m);assert.ok(r.game);
 }finally{store.close();}
});
