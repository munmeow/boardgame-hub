import {test} from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {getGame} from '../../../packages/game-core/dist/index.js';
// Explicit fixtures for the shipped room stores; add a dedicated fixture for each new online game.
const GAMES=['abyss-relay','salt-pepper-lime','rail-and-ticket','mosaic','astral-dominion','the-last-moon'].map(getGame);
import {publicRoomDirectory,registerPublicRoomDirectory} from '../src/public-room-directory.mjs';
import {Rooms} from '../src/rooms.mjs';
import {SplRooms} from '../src/spl-rooms.mjs';
import {RailRooms} from '../src/rail-rooms.mjs';
import {MosaicRooms} from '../src/mosaic-rooms.mjs';
import {GemstoneRooms} from '../src/gemstone-rooms.mjs';
import {LastMoonRooms} from '../src/the-last-moon-rooms.mjs';

test('directory exposes only open public rooms from every lobby, with capacity and no member details',()=>{
 const abyss=new Rooms();
 const stores=[new SplRooms(),new RailRooms(),new MosaicRooms(),new GemstoneRooms(),new LastMoonRooms()];
 try{
  const open=abyss.create('a','Public host','public').room;
  abyss.create('b','Private host','private');
  const expected=[open.code];
  for(const store of stores){
   expected.push(store.create('Public host','a','public').r.code);
   store.create('Private host','b','private');
  }
  const providers=Object.fromEntries(GAMES.map((game,i)=>[game.id,i===0?()=>abyss.publicRooms():()=>stores[i-1].listPublic()]));
  const result=publicRoomDirectory(providers);
  assert.deepEqual(result.games,GAMES.map((game,i)=>({gameId:game.id,rooms:[{code:expected[i],seats:1,maxSeats:game.maxPlayers}]})));
  open.members[0].socketId=null;
  for(const store of stores)store.rooms.get(expected[stores.indexOf(store)+1]).members[0].socket=null;
  assert.ok(publicRoomDirectory(providers).games.every(game=>game.rooms.length===0));
 }finally{for(const store of stores)store.close();}
});

test('directory deduplicates and strips private fields, rejects full and invalid summaries',()=>{
 const result=publicRoomDirectory({'abyss-relay':()=>[
  {code:'ABC123',seats:2,token:'secret',members:[{name:'Host'}]},
  {code:'ABC123',seats:3},{code:'FFF123',seats:6},{code:'BAD',seats:1},{code:'DDD123',seats:0},
 ]});
 assert.deepEqual(result,{games:[{gameId:'abyss-relay',rooms:[{code:'ABC123',seats:2,maxSeats:6}]}]});
});

test('HTTP directory has no-store and only allowed CORS origins',async()=>{
 const app=express();
 registerPublicRoomDirectory(app,['https://hub.example'],{'abyss-relay':()=>[]});
 const server=app.listen(0,'127.0.0.1');
 try{
  await new Promise(resolve=>server.once('listening',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/api/public-rooms';
  const allowed=await fetch(url,{headers:{Origin:'https://hub.example'}});
  assert.equal(allowed.status,200);
  assert.equal(allowed.headers.get('access-control-allow-origin'),'https://hub.example');
  assert.equal(allowed.headers.get('cache-control'),'no-store');
  assert.deepEqual(await allowed.json(),{games:[{gameId:'abyss-relay',rooms:[]}]});
  const denied=await fetch(url,{headers:{Origin:'https://other.example'}});
  assert.equal(denied.status,403);
  assert.equal(denied.headers.get('access-control-allow-origin'),null);
 }finally{await new Promise(resolve=>server.close(resolve));}
});

test('room settings are host-only, atomic, and reflected in public list across games',()=>{
 const abyss=new Rooms();
 const stores=[new SplRooms(),new RailRooms(),new MosaicRooms(),new GemstoneRooms(),new LastMoonRooms()];
 try{
  const {room}=abyss.create('h','Host','private');
  abyss.join('g',room.code,'Guest');
  assert.throws(()=>abyss.settings('g',room.code,{name:'Guest room',visibility:'public'}),/Host/);
  abyss.settings('h',room.code,{name:'Open table',visibility:'public'});
  assert.equal(abyss.publicRooms()[0].name,'Open table');
  assert.throws(()=>abyss.settings('h',room.code,{name:'x'.repeat(41),visibility:'private'}));
  assert.equal(room.visibility,'public');
  abyss.settings('h',room.code,{name:'',visibility:'private'});
  assert.equal(abyss.publicRooms().length,0);
  for(const store of stores){
   const {r,m}=store.create('Host','h','private');
   const guest=store instanceof SplRooms?store.add(r,'Guest','g'):store.join(r,'Guest','g');
   assert.throws(()=>store.settings(r,guest,{name:'Guest room',visibility:'public'}),/Host/);
   store.settings(r,m,{name:'Open table',visibility:'public'});
   assert.equal(store.listPublic()[0].name,'Open table');
   assert.throws(()=>store.settings(r,m,{name:'x'.repeat(41),visibility:'private'}));
   assert.equal(r.visibility,'public');
   store.settings(r,m,{name:'',visibility:'private'});
   assert.equal(store.listPublic().length,0);
  }
 }finally{for(const store of stores)store.close();}
});

test('directory uses registered code length for each game',()=>{const result=publicRoomDirectory({mosaic:()=>[{code:'ABC123',seats:1},{code:'ABC12345',seats:1}]});assert.deepEqual(result.games[0].rooms.map(r=>r.code),['ABC12345']);});
