import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateGameRegistration, validatePublicDirectoryRegistration} from './framework-registration.mjs';
import {GAMES} from '../../packages/game-core/dist/index.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
validateGameRegistration(GAMES, read, {requireReleaseApproval: process.env.GITHUB_REF === 'refs/heads/main' || process.env.GITHUB_BASE_REF === 'main'});
validatePublicDirectoryRegistration(GAMES, read('apps/server/src/index.mjs'));
const manifest=JSON.parse(read('docs/framework-compliance.json'));
const ids=GAMES.filter(g=>g.onlineRoute).map(g=>g.id);
assert.deepEqual(Object.keys(manifest).sort(),ids.sort(),'Every online game must have a reviewed compliance entry');
const online=GAMES.filter(g=>g.onlineRoute);
for(const game of online){
 assert.ok(game.onlineConfig,game.id+': online metadata required');
 const config=game.onlineConfig;
 assert.ok(config.protocol&&config.sessionKey&&[6,8].includes(config.codeLength)&&['main','gemstone'].includes(config.server)&&config.directoryIcon&&config.directoryTone,game.id+': incomplete online metadata');
}
for(const key of ['protocol','sessionKey']){
 assert.equal(new Set(online.map(g=>g.onlineConfig[key])).size,online.length,'Duplicate '+key);
}
for(const id of ids){
 const item=manifest[id],source=read(item.lobby),backend=read(item.backend),match=read(item.match);
 assert.ok(match.includes('canUseHostMatchAction')||match.includes('RematchControl'),id+': shared host match-action guard required');
 assert.ok(match.includes('TurnNotice'),id+': shared turn notice required');
 for(const required of ['RoomEntry','WaitingRoom','LobbyReadyLeave','LobbyStartButton','lobbyPolicyFor']){
  assert.ok(source.includes(required),id+': missing shared '+required);
 }
 assert.ok(!/window\.(confirm|alert)\s*\(/.test(source),id+': native dialog in online lobby');
 assert.ok(read(item.transport).includes('useRoomConnection'),id+': shared transport required');
 assert.ok(!source.includes('socket.io-client'),id+': direct socket in game lobby');
 assert.equal(item.backendContract,'room-lifecycle-v5',id+': shared lifecycle contract required');
 assert.ok(!item.backendAdapter,id+': backend exemption is no longer allowed');
 if(item.wireCompatibility){
  assert.ok(['abyss-relay','salt-pepper-lime'].includes(id),id+': new legacy wire adapter not permitted');
  assert.ok(backend.includes('extends RoomLifecycle')&&backend.includes('this.readiness(')&&backend.includes('this.publicLobby('),id+': compatibility wire must use common lifecycle');
  const binding=id==='abyss-relay'?read('apps/server/src/index.mjs'):backend;
  assert.ok(binding.includes('createRoomRequestBinder(socket'),id+': shared request binder required');
 }else{
  assert.ok(backend.includes('extends PersistentSeatRooms')&&backend.includes('registerSeatSocket'),id+': shared backend required');
 }
}
assert.ok(read('apps/server/src/room-lifecycle-core.mjs').includes('lobbyReadiness'),'Shared lifecycle must use core readiness policy');
assert.ok(read('apps/server/src/room-lifecycle.mjs').includes('extends RoomLifecycle'),'Persistent seats must inherit lifecycle');
assert.ok(read('apps/server/src/room-seat-socket.mjs').includes('createRoomRequestBinder(socket'),'Seat sockets must use shared request binder');
console.log('Framework compliance: '+ids.length+' online games; shared lifecycle, request binder, transport, registry and match-action policy; no legacy backend exemptions');
