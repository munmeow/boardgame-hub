import test from 'node:test';
import assert from 'node:assert/strict';
import { Rooms } from '../src/rooms.mjs';
function fixture(){const rooms=new Rooms(); const {room,member}=rooms.create('a','Alice'); const {member:other}=rooms.join('b',room.code,'Bob'); rooms.ready('a',room.code,true);rooms.ready('b',room.code,true);rooms.start('a',room.code);return {rooms,room,member,other};}
const act=(rooms,room,socket,action)=>rooms.act(socket,room.code,room.version,action);
test('room start requires host and ready players',()=>{const r=new Rooms();const {room}=r.create('a','Alice');r.join('b',room.code,'Bob');assert.throws(()=>r.start('b',room.code),/Host/);assert.throws(()=>r.start('a',room.code),/ready/);});
test('public state redacts hidden values and session tokens',()=>{const {rooms,room}=fixture();const view=rooms.view(room);assert.equal(view.state.track.length,32);assert.ok(view.state.track.every(t=>!('value' in t.bundle.treasures[0])));assert.ok(view.members.every(m=>!('token' in m)&&!('socketId' in m)));assert.equal(typeof room.state.track[0].bundle.treasures[0].value,'number');});
test('reject wrong player, stale version, client dice and illegal stages',()=>{const {rooms,room}=fixture();assert.throws(()=>act(rooms,room,'b',{type:'START_TURN'}),/turn/);assert.throws(()=>rooms.act('a',room.code,0,{type:'START_TURN'}),/Stale/);act(rooms,room,'a',{type:'START_TURN'});assert.throws(()=>act(rooms,room,'a',{type:'ROLL_DICE',dice:{first:3,second:3,total:6}}),/Client/);assert.throws(()=>act(rooms,room,'a',{type:'PICK_UP_TREASURE'}));const {action}=act(rooms,room,'a',{type:'ROLL_DICE'});assert.ok(action.dice.total>=2&&action.dice.total<=6);});
test('resume preserves seat, token private, host migration',()=>{const {rooms,room,member,other}=fixture();rooms.disconnect('a');assert.equal(room.hostId,other.id);assert.throws(()=>rooms.resume('c',room.code,'invalid'));const resumed=rooms.resume('c',room.code,member.token);assert.equal(resumed.member.playerId,'player-1');assert.equal(rooms.resume('d',room.code,member.token).previousSocketId,'c');assert.throws(()=>rooms.member(room,'c'),/Not a room member/);});
test('full match with valid actions and treasure conservation',()=>{const {rooms,room}=fixture();let count=0;while(room.state.phase!=='finished'&&count++<2000){const s=room.state;const p=s.players[s.currentPlayerIndex];const socket=room.members.find(m=>m.playerId===p.id).socketId;let a;if(s.phase==='round-ended'){act(rooms,room,'a',{type:'NEXT_ROUND'});continue;}switch(s.turnStage){case 'breathe':a={type:'START_TURN'};break;case 'declare':a={type:'DECLARE_DIRECTION',turnBack:p.cargo.length>=1||p.diver.position>=10};break;case 'swim':a={type:'ROLL_DICE'};break;case 'treasure':a={type:'SKIP_TREASURE'};if(p.cargo.length===0&&s.track[p.diver.position-1]?.bundle&&s.track.filter(t=>t.type==='blank').length<12)a={type:'PICK_UP_TREASURE'};break;}act(rooms,room,socket,a);const n=room.state.track.reduce((v,t)=>v+(t.bundle?.treasures.length||0),0)+room.state.players.reduce((v,p)=>v+p.collected.length+p.cargo.reduce((c,b)=>c+b.treasures.length,0),0);assert.equal(n,32);for(const player of rooms.view(room).state.players)for(const bundle of player.cargo)assert.ok(bundle.treasures.every(t=>!('value' in t)));}assert.equal(room.state.phase,'finished');});
test('host can configure bots, capacity and ready status enforced',()=>{const r=new Rooms();const {room}=r.create('a','Alice');r.join('b',room.code,'Bob');assert.throws(()=>r.addBot('b',room.code,'normal'),/Host/);assert.throws(()=>r.addBot('a',room.code,'invalid'),/difficulty/);for(const d of ['easy','normal','hard','expert'])r.addBot('a',room.code,d);assert.equal(room.members.length,6);assert.throws(()=>r.addBot('a',room.code,'normal'));assert.throws(()=>r.join('c',room.code,'Carol'));const bot=room.members.find(m=>m.isBot);assert.ok(r.view(room).members.find(m=>m.id===bot.id).connected);assert.throws(()=>r.removeBot('b',room.code,bot.id),/Host/);r.removeBot('a',room.code,bot.id);assert.equal(room.members.length,5);r.ready('a',room.code,true);r.ready('b',room.code,true);r.start('a',room.code);assert.equal(room.state.players.length,5);assert.throws(()=>r.addBot('a',room.code,'normal'));});
test('leave lobby frees seat, transfers host and removes empty rooms',()=>{const r=new Rooms();const {room}=r.create('a','Alice');const {member}=r.join('b',room.code,'Bob');r.addBot('a',room.code,'normal');r.leave('a',room.code);assert.equal(room.hostId,member.id);assert.equal(room.members.length,2);assert.equal(r.leave('b',room.code),null);assert.throws(()=>r.get(room.code),/not found/);});
test('host can reset started preview to lobby',()=>{const {rooms,room}=fixture();assert.throws(()=>rooms.resetLobby('b',room.code),/Host/);rooms.resetLobby('a',room.code);assert.equal(room.state,null);assert.ok(room.members.every(m=>!m.ready&&!m.playerId));});
test('online animation lock and redacted prior snapshot',()=>{const r=new Rooms({animationLocks:true});const {room}=r.create('a','Alice');r.addBot('a',room.code,'normal');r.ready('a',room.code,true);r.start('a',room.code);act(r,room,'a',{type:'START_TURN'});r.act('a',room.code,room.version,{type:'ROLL_DICE'},99999);const view=r.view(room);assert.equal(view.animation.rollDuration,2400);assert.ok(view.availableAt>Date.now());assert.ok(view.animation.before.track.every(t=>!t.bundle||t.bundle.treasures.every(t=>!('value' in t))));assert.throws(()=>r.commit(room,{type:'SKIP_TREASURE'}),/Animation/);});
test('bot acts only on current bot turn and game can finish with bot',async()=>{const {chooseBotAction}=await import('@boardgame-hub/abyss-relay');const r=new Rooms();const {room}=r.create('a','Alice');r.addBot('a',room.code,'normal');r.ready('a',room.code,true);r.start('a',room.code);assert.throws(()=>r.botAct(room,room.version,{type:'START_TURN'}),/Stale/);let i=0;while(room.state.phase!=='finished'&&i++<2000){const s=room.state;if(s.phase==='round-ended'){act(r,room,'a',{type:'NEXT_ROUND'});continue;}const bot=room.members.find(m=>m.playerId===s.players[s.currentPlayerIndex].id).isBot;let a=chooseBotAction(s,'normal');assert.ok(a);if(bot)r.botAct(room,room.version,a);else act(r,room,'a',a.type==='ROLL_DICE'?{type:'ROLL_DICE'}:a);}assert.equal(room.state.phase,'finished');assert.ok(room.history.length>0);});

test('host can kick another human and revoke resume token',()=>{const r=new Rooms();const {room,member:host}=r.create('a','Alice');const {member}=r.join('b',room.code,'Bob');r.addBot('a',room.code,'normal');assert.throws(()=>r.kick('b',room.code,host.id),/Host/);assert.throws(()=>r.kick('a',room.code,host.id),/Cannot kick/);assert.throws(()=>r.kick('a',room.code,room.members.find(m=>m.isBot).id),/Cannot kick/);const before=room.version;const result=r.kick('a',room.code,member.id);assert.equal(result.target.socketId,'b');assert.equal(room.version,before+1);assert.throws(()=>r.resume('c',room.code,member.token),/Invalid/);assert.throws(()=>r.ready('b',room.code,true),/Not a room member/);r.join('b',room.code,'Bob');});
test('host can kick disconnected player only before game starts',()=>{const r=new Rooms();const {room}=r.create('a','Alice');const {member}=r.join('b',room.code,'Bob');r.disconnect('b');r.kick('a',room.code,member.id);const {member:next}=r.join('c',room.code,'Carol');r.ready('a',room.code,true);r.ready('c',room.code,true);r.start('a',room.code);assert.throws(()=>r.kick('a',room.code,next.id),/Game already started/);});

test('AFK takeover finishes only the expired turn', () => {
  const rooms = new Rooms({ turnMs: 45_000 });
  const { room } = rooms.create('host', 'Host', 'public',45);
  rooms.join('guest', room.code, 'Guest');
  rooms.ready('host', room.code, true);
  rooms.ready('guest', room.code, true);
  rooms.start('host', room.code);
  assert.equal(rooms.takeOver(room, room.turnDeadline - 1), null);
  rooms.takeOver(room, room.turnDeadline);
  assert.equal(room.takeoverPlayerId, room.state.players[0].id);
  assert.throws(() => rooms.act('host', room.code, room.version, { type: 'START_TURN' }), /Time expired/);
  for (const type of ['START_TURN', 'ROLL_DICE', 'SKIP_TREASURE']) {
    rooms.botAct(room, room.version, { type });
  }
  assert.equal(room.takeoverPlayerId, null);
  assert.equal(room.state.currentPlayerIndex, 1);
  assert.ok(room.turnDeadline > Date.now());
  assert.deepEqual(room.log.map(entry => entry.type), ['AFK', 'START_TURN', 'ROLL_DICE', 'SKIP_TREASURE']);
  assert.equal(room.log[2].automated, true);
});

test('rematch is host only and returns the same seated crew to readiness', () => {
  const { rooms, room } = fixture();
  assert.throws(() => rooms.rematch('a', room.code), /not finished/);
  room.state.phase = 'finished';
  assert.throws(() => rooms.rematch('b', room.code), /Host/);
  const ids = room.members.map(member => member.id);
  rooms.rematch('a', room.code);
  assert.equal(room.state, null);
  assert.deepEqual(room.members.map(member => member.id), ids);
  assert.equal(room.members.every(member => !member.ready), true);
});

test('kicked socket cannot sync, ready or leave with revoked membership',()=>{const r=new Rooms();const {room}=r.create('host','Host');const {member}=r.join('guest',room.code,'Guest');r.kick('host',room.code,member.id);assert.throws(()=>r.member(r.get(room.code),'guest'),/Not a room member/);assert.throws(()=>r.ready('guest',room.code,true),/Not a room member/);assert.throws(()=>r.leave('guest',room.code),/Not a room member/);assert.throws(()=>r.resume('new',room.code,member.token),/Invalid/);assert.equal(r.view(room).members.length,1);});
