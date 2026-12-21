import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { createBotWorkerPool } from '../src/bots/worker-pool.mjs';
import { createRoomBotJobs } from '../src/bots/room-bot-jobs.mjs';
import { runSeededLeague, seededRandom, withLegacyRandom } from '../src/bots/simulation.mjs';
import * as mosaic from '@boardgame-hub/mosaic/engine';
import * as rail from '@boardgame-hub/rail-and-ticket/engine';

class TestWorker extends EventEmitter {
  posted = [];
  postMessage(msg) { this.posted.push(msg); }
  ref() {}
  unref() {}
  terminate() { this.terminated = true; return this.termination; }
  respond(index, value) {
    this.emit('message', { kind: 'bot-pool:result', ok: true, id: this.posted[index].id, value });
  }
}

function fixture(options = {}) {
  const workers = [];
  const pool = createBotWorkerPool({ size: 1, maxQueued: 2, createWorker: () => {
    const w = new TestWorker(); workers.push(w); return w;
  }, ...options });
  return [pool, workers];
}

test('pool bounds pending work, executes FIFO across games and reuses its worker', async () => {
  const [pool, workers] = fixture();
  try {
    const a = pool.submit('rail', {});
    const b = pool.submit('mosaic', {});
    const c = pool.submit('rail', {});
    assert.throws(() => pool.submit('mosaic', {}), { code:'queue-full' });
    assert.equal(workers.length, 1);
    const w = workers[0];
    assert.equal(w.posted.length, 1);
    w.respond(0, 'a');
    w.respond(1, 'b');
    w.respond(2, 'c');
    assert.deepEqual(await Promise.all([a.promise,b.promise,c.promise]), ['a','b','c']);
    assert.deepEqual(w.posted.map(x => x.game), ['rail','mosaic','rail']);
  } finally { await pool.close(); }
});

test('queued stale work is skipped and a changed active turn never gets its result', async () => {
  const [pool, workers] = fixture();
  try {
    let version = 1;
    const opts = { isCurrent: () => version === 1 };
    const a = pool.submit('rail', {}, opts);
    const b = pool.submit('rail', {}, opts);
    const c = pool.submit('mosaic', {});
    const check = Promise.all([assert.rejects(a.promise,{code:'stale'}),assert.rejects(b.promise,{code:'stale'})]);
    version++;
    workers[0].respond(0, 'stale');
    assert.equal(workers[0].posted[1].game, 'mosaic');
    workers[0].respond(1,'fresh');
    assert.equal(await c.promise,'fresh');
    await check;
  } finally { await pool.close(); }
});

test('cancelled or timed-out workers hold their slots until termination completes', async () => {
  const [pool, workers] = fixture();
  try {
    const a = pool.submit('rail', {});
    const b = pool.submit('mosaic', {}, { timeoutMs: 10 });
    const stale = assert.rejects(a.promise, { code:'stale' });
    const timeout = assert.rejects(b.promise, { code:'timeout' });
    let release;
    workers[0].termination = new Promise(resolve => { release = resolve; });
    a.cancel();
    await stale;
    assert.equal(workers.length, 1);
    release();
    await timeout;
    assert.equal(workers.length, 2);
    assert.ok(workers[0].terminated);
    assert.ok(workers[1].terminated);
    const c = pool.submit('rail', {});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(workers.length, 3);
    workers[2].respond(0, 'next');
    assert.equal(await c.promise, 'next');
  } finally { await pool.close(); }
});

test('room replacement cancels old work without committing it or deleting fresh work', async () => {
  const [pool, workers] = fixture();
  const jobs = createRoomBotJobs(pool);
  try {
    let room = 'first';
    const seen = [];
    const finish = (error, action) => { assert.ifError(error); seen.push(action); };
    jobs.start('same', 'mosaic', {}, () => room === 'first', finish);
    room = 'second';
    jobs.start('same', 'mosaic', {}, () => room === 'second', finish);
    workers[0].respond(0, 'stale');
    await new Promise(resolve => setImmediate(resolve));
    workers[1].respond(0, 'fresh');
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(seen, ['fresh']);
    assert.equal(jobs.hasCurrent('same'),false);
  } finally { jobs.close(); await pool.close(); }
});

test('real worker returns legal decisions for both migrated games', async () => {
  const pool = createBotWorkerPool({size: 1});
  try {
    const railGame = rail.setup(2, seededRandom(7));
    const decision = await pool.submit('rail', { game: rail.initialTicketView(railGame, 1), level:'normal' }).promise;
    assert.equal(decision.kind, 'keep');
    assert.notEqual(rail.resolveInitialTickets(railGame, 1, decision.ids), railGame);
    const mosaicGame = mosaic.setupGame(['A','B'], seededRandom(10));
    const tile = await pool.submit('mosaic', { game: mosaicGame, level:'normal' }).promise;
    assert.notEqual(mosaic.draftTiles(mosaicGame,tile),mosaicGame);
  } finally { await pool.close(); }
});

test('league deterministic with rotated seats; seeded global source restores after failure', () => {
  const seen = [];
  const config = { levels: ['A','B'], matches: 2, seedFor: index => index + 2,
    runMatch: ({seats,random}) => {
      seen.push(seats.join(''));
      const score = random();
      return { actions: 1, scores: [{player:0,score,rank:1},{player:1,score,rank:2}] };
    },
  };
  assert.deepEqual(runSeededLeague(config), runSeededLeague(config));
  assert.deepEqual(seen, ['AB','BA','AB','BA']);
  const original = Math.random;
  assert.throws(() => withLegacyRandom(seededRandom(5), () => { throw Error('fixture'); }), /fixture/);
  assert.equal(Math.random, original);
});
