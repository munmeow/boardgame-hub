import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { io } from 'socket.io-client';

const entry = fileURLToPath(new URL('../src/index.mjs', import.meta.url));

async function startServer(db) {
  const child = spawn(process.execPath, [entry], {
    env: { ...process.env, PORT: '0', ROOM_DB_PATH: db },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  const exited = once(child, 'exit');
  const stop = async () => {
    child.kill();
    await exited;
  };
  try {
    let stdout = '';
    const port = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Server start timed out: ' + stderr)), 12000);
      function finish(callback, value) {
        clearTimeout(timeout);
        callback(value);
      }
      child.once('error', error => finish(reject, error));
      child.once('exit', () => finish(reject, new Error('Server exited: ' + stderr)));
      child.stdout.on('data', chunk => {
        stdout += chunk;
        const match = stdout.match(/listening on (\d+)/);
        if (match) finish(resolve, match[1]);
      });
    });
    return { url: 'http://127.0.0.1:' + port, stop };
  } catch (error) {
    if (child.pid) await stop();
    throw error;
  }
}

async function connect(t, url) {
  const socket = io(url, { autoConnect: false, reconnection: false, timeout: 2500 });
  t.after(() => socket.close());
  const ready = new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  socket.connect();
  await ready;
  return socket;
}

async function send(socket, event, data) {
  const result = await socket.timeout(5000).emitWithAck(event, data).catch(cause => {
    throw new Error('No acknowledgement for ' + event, {cause});
  });
  assert.equal(result.ok, true, result.error);
  return result;
}

test('a reloaded tab takes over its seat and both players resume a committed match after a server restart', { timeout: 45000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'boardgame-reconnect-'));
  const db = join(dir, 'rooms.sqlite');
  let server;
  t.after(async () => {
    if (server) await server.stop();
    await rm(dir, { recursive: true, force: true });
  });
  server = await startServer(db);
  const host = await connect(t, server.url);
  const guest = await connect(t, server.url);
  const privateHost = await connect(t, server.url);
  await send(privateHost, 'room:create', { name: 'Private Host' });
  const hostSeat = await send(host, 'room:create', { name: 'Host', visibility: 'public' });
  const { code } = hostSeat.room;
  assert.deepEqual((await send(guest, 'room:list', {})).rooms, [{ code, seats: 1 }]);
  const guestSeat = await send(guest, 'room:join', { code, name: 'Guest' });
  await send(host, 'room:ready', { code, ready: true });
  await send(guest, 'room:ready', { code, ready: true });
  const start = await send(host, 'room:start', { code });
  assert.deepEqual((await send(guest, 'room:list', {})).rooms, []);
  // Match reactions were intentionally removed in 2adddf9; this test gates session/restart behavior.
  const begun = await send(host, 'game:action', { code, version: start.room.version, action: { type: 'START_TURN' } });
  const rolled = await send(host, 'game:action', { code, version: begun.room.version, action: { type: 'ROLL_DICE' } });

  const newHost = await connect(t, server.url);
  const replaced = once(host, 'room:replaced');
  const transferred = await send(newHost, 'room:resume', { code, token: hostSeat.token });
  assert.equal(transferred.memberId, hostSeat.memberId);
  assert.deepEqual(await replaced, [{ code }]);
  assert.deepEqual(transferred.room.state, rolled.room.state);

  const oldServer = server;
  server = null;
  await oldServer.stop();
  server = await startServer(db);
  const restoredGuest = await connect(t, server.url);
  const restoredHost = await connect(t, server.url);
  const guestReply = await send(restoredGuest, 'room:resume', { code, token: guestSeat.token });
  assert.equal(guestReply.memberId, guestSeat.memberId);
  assert.equal(guestReply.room.members.find(m => m.id === hostSeat.memberId).connected, false);
  const restored = await send(restoredHost, 'room:resume', { code, token: hostSeat.token });
  assert.equal(restored.memberId, hostSeat.memberId);
  assert.deepEqual(restored.room.state, rolled.room.state);
  assert.ok(restored.room.version > rolled.room.version);
  assert.equal(restored.room.animation, null);
  assert.equal(restored.room.members.every(m => m.connected && !('token' in m)), true);
  assert.equal(restored.room.state.track.some(t => t.bundle?.treasures.some(item => 'value' in item)), false);

  const stale = await restoredHost.timeout(2500).emitWithAck('game:action', {
    code, version: rolled.room.version, action: { type: 'SKIP_TREASURE' },
  });
  assert.equal(stale.ok, false);
  const continued = await send(restoredHost, 'game:action', {
    code, version: restored.room.version, action: { type: 'SKIP_TREASURE' },
  });
  assert.equal(continued.room.state.currentPlayerIndex, 1);
});
