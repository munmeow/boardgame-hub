import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GAMES} from '../../packages/game-core/dist/index.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const manifest=JSON.parse(read('docs/framework-compliance.json'));
const ids=GAMES.filter(g=>g.onlineRoute).map(g=>g.id);
assert.deepEqual(Object.keys(manifest).sort(),ids.sort(),'Every online game must have a reviewed compliance entry');
for(const id of ids){
 const item=manifest[id],source=read(item.lobby),backend=read(item.backend);
 for(const required of ['RoomEntry','WaitingRoom','LobbyReadyLeave','LobbyStartButton','lobbyPolicyFor']){
  assert.ok(source.includes(required),id+': missing shared '+required);
 }
 assert.ok(!/window\.(confirm|alert)\s*\(/.test(source),id+': native dialog in online lobby');
 assert.ok(read(item.transport).includes('useRoomConnection'),id+': shared transport required');
 assert.ok(!source.includes('socket.io-client'),id+': direct socket in game lobby');
 if(item.backendLegacy){
  assert.ok(item.reason,id+': legacy exception requires a migration reason');
  assert.ok(backend.includes('lobbyReadiness'),id+': legacy must share readiness policy');
 }else{
  assert.ok(backend.includes('extends PersistentSeatRooms')&&backend.includes('registerSeatSocket'),id+': shared backend required');
 }
}
assert.ok(read('apps/server/src/room-lifecycle.mjs').includes('lobbyReadiness'),'Shared backend must use core readiness policy');
console.log('Framework compliance: '+ids.length+' online games; shared client transport; backend legacy exceptions explicitly tracked');
