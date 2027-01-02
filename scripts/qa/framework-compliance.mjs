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
 assert.ok(['combined','activity','private-phase'].includes(item.matchInfoMode),id+': reviewed match information policy required');
 const infoCount=(match.match(/<MatchInfo\b/g)||[]).length;
 if(item.matchInfoMode==='private-phase'){
  assert.equal(id,'the-last-moon','Private-phase exception needs review');
  assert.equal(infoCount,0,id+': private observations stay phase-owned');
 }else{
  assert.equal(infoCount,1,id+': exactly one public match info owner required');
  assert.equal(match.includes('<MatchInfo mode="activity"'),item.matchInfoMode==='activity',id+': match information mode mismatch');
 }
 const sharedLobby=read('apps/web/src/app/online/OnlineLobbyFrame.tsx');
 const lobbySource=item.lobbyComposition==='seat-lobby-content'?sharedLobby:source;
 if(item.lobbyComposition){
  assert.equal(item.lobbyComposition,'seat-lobby-content',id+': unknown lobby composition');
  assert.ok(source.includes('<SeatLobbyContent'),id+': shared seat composition required');
 }
 assert.ok(source.includes('<OnlineLobbyFrame'),id+': common lobby frame required');
 for(const required of ['RoomEntry','WaitingRoom','LobbyReadyLeave','LobbyStartButton','lobbyPolicyFor']){
  assert.ok(lobbySource.includes(required),id+': missing shared '+required);
 }
 assert.ok(lobbySource.includes('useLobbyEntry'),id+': shared lobby draft/metadata required');
 assert.ok(!/window\.(confirm|alert)\s*\(/.test(source),id+': native dialog in online lobby');
 assert.ok(read(item.transport).includes('useRoomConnection'),id+': shared transport required');
 assert.ok(!source.includes('socket.io-client'),id+': direct socket in game lobby');
 assert.equal(item.backendContract,'room-lifecycle-v5',id+': shared lifecycle contract required');
 assert.ok(!item.backendAdapter,id+': backend exemption is no longer allowed');
 const binding=id==='abyss-relay'?read('apps/server/src/index.mjs'):backend;
 assert.ok(backend.includes('extends PersistentSeatRooms')&&binding.includes('registerSeatSocket('),id+': shared persistent seat lifecycle and socket registration required');
 assert.ok(!item.wireCompatibility,id+': legacy wire exception retired');
 assert.ok(!binding.includes('wire:{')&&!binding.includes('eventName:'),id+': canonical socket event naming required');
}
assert.ok(read('apps/server/src/room-lifecycle-core.mjs').includes('lobbyReadiness'),'Shared lifecycle must use core readiness policy');
assert.ok(read('apps/server/src/room-lifecycle.mjs').includes('extends RoomLifecycle'),'Persistent seats must inherit lifecycle');
assert.ok(read('apps/server/src/room-seat-socket.mjs').includes('createRoomRequestBinder(socket'),'Seat sockets must use shared request binder');
assert.ok(!read('apps/server/src/room-seat-socket.mjs').includes('wire'),'Legacy wire adapter cannot be reintroduced');
assert.ok(!read('apps/web/src/app/online/roomProtocol.ts').includes("protocol==='"),'Protocol-specific namespace/action/payload exceptions are forbidden');
// Five turn-based room schedulers share keyed timer ownership; Moon uses a phase sweep.
const timerConsumers=['index','spl-rooms','rail-rooms','mosaic-rooms','gemstone-rooms'];
for(const file of timerConsumers){
 const source=read('apps/server/src/'+file+'.mjs');
 assert.ok(source.includes('createRoomBotJobs(')&&source.includes('.timers'),file+': shared room timer domain required');
 assert.ok(!/\b(?:setTimeout|clearTimeout)\s*\(/.test(source),file+': use shared room timers instead of direct timer creation');
}
assert.ok(read('apps/server/src/bots/room-bot-jobs.mjs').includes('createRoomTimers('),'Room jobs must own shared timer domain');
// Shared guide content is reused in library and match; TurnNotice owns attention.
const guideApp=read('apps/web/src/app/App.tsx');
const matchExperience=read('apps/web/src/app/ui/MatchExperience.tsx');
assert.ok(guideApp.includes('GameQuickStart'),'Library and selectable game toolbar must reuse the guide owner');
assert.equal((guideApp.match(/<MatchToolbar\b/g)||[]).length,1,'Only App may mount the match toolbar');
assert.ok(guideApp.includes('createPortal(<MatchToolbar')&&guideApp.includes('createToolbarDock')&&guideApp.includes('rules={<GameQuickStart'),'App owns a single dockable toolbar and original guide');
assert.ok(!matchExperience.includes('InTableSettings'),'Legacy duplicate toolbar must not exist');
for(const file of ['SaltPepperLime','OnlineSPL']){
 const source=read('apps/web/src/app/games/salt-pepper-lime/'+file+'.tsx');
 assert.ok(source.includes('ref={toolbarHostRef}')&&!source.includes('InTableSettings')&&!source.includes('GameQuickStart'),'Fixed tables provide a dock, not a second toolbar or guide');
}
assert.ok(!/function\s+(QuickStart|SPLQuickStart|RailQuickStart)\s*\(/.test(guideApp),'Do not copy guide implementations back into App');
assert.ok(guideApp.includes('pageTitle.setBase')&&matchExperience.includes('pageTitle.setAttention'),'Page title and turn attention must share one owner');
assert.ok(!matchExperience.includes('MatchActivityLog'),'Standalone activity dialog has been consolidated into MatchInfo');
assert.equal((matchExperience.match(/className="bgh-match-events"/g)||[]).length,1,'One public log renderer');
assert.ok(!read('apps/web/src/app/games/vietnam-rail/VietnamRail.tsx').includes('vr-action-log'),'Rail action history must not duplicate MatchInfo');
for(const path of ['games/deep-sea-adventure/components/DeepSeaAdventure.tsx','games/salt-pepper-lime/SaltPepperLime.tsx']){
 assert.equal((read('apps/web/src/app/'+path).match(/<MatchInfo\b/g)||[]).length,1,path+': local game uses one public info owner');
}
// Existing compatibility imports must never turn into a second engine implementation.
for(const [folder,pkg,modules] of [
 ['deep-sea-adventure','abyss-relay',['bot/bot','bot/simulation','engine/actions','engine/movement','engine/oxygen','engine/round','engine/scoring','engine/setup','engine/state','engine/treasure','engine/turn','rules/constants','types/index']],
 ['vietnam-rail','rail-and-ticket',['engine','bot','map','tickets']],
 ['mosaic','mosaic',['engine','bot','scoring','timing']],
]){
 for(const module of modules){
  const file='apps/web/src/app/games/'+folder+'/'+module+'.ts';
  const target='@boardgame-hub/'+pkg+'/'+(module==='types/index'?'types':module);
  const body=read(file).replace(/^\s*\/\/[^\n]*$/gm,'').trim();
  assert.ok(body==='export * from "'+target+'";'||body==='export type * from "'+target+'";',file+': compatibility file must only re-export the canonical workspace module');
 }
}
console.log('Framework compliance: '+ids.length+' online games; shared PersistentSeatRooms, seat socket registration, transport, registry and match-action policy; no backend exemptions');
