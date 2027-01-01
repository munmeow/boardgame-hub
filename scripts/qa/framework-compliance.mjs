import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GAMES} from '../../packages/game-core/dist/index.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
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
 if(item.backendAdapter){
  assert.ok(item.reason,id+': compatibility adapter requires a reason');
  assert.ok(backend.includes('lobbyReadiness'),id+': adapter must share readiness policy');
  assert.ok(backend.includes('room-lifecycle-policy.mjs'),id+': adapter must share lifecycle policies');
 }else{
  assert.ok(backend.includes('extends PersistentSeatRooms')&&backend.includes('registerSeatSocket'),id+': shared backend required');
 }
}
assert.ok(read('apps/server/src/room-lifecycle.mjs').includes('lobbyReadiness'),'Shared backend must use core readiness policy');
assert.ok(read('apps/server/src/room-lifecycle.mjs').includes('room-lifecycle-policy.mjs'),'Shared backend must use lifecycle policy');
console.log('Framework compliance: '+ids.length+' online games; shared transport, registry metadata, backend lifecycle and match-action policy; compatibility adapters explicitly tracked');
