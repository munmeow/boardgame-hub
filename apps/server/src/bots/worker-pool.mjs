import { Worker } from 'node:worker_threads';

export class BotJobError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'BotJobError';
    this.code = code;
  }
}

const stale = () => new BotJobError('stale', 'Bot turn is no longer current');
const closed = () => new BotJobError('closed', 'Bot worker pool is closed');
const current = (job) => {
  try { return job.isCurrent(); } catch { return false; }
};

/**
 * Reusable workers, one decision per worker. The queue is FIFO and bounded.
 * Games retain ownership of timers, legality, fallback policy and commit.
 */
export function createBotWorkerPool({
  size = 2,
  maxQueued = 32,
  createWorker = () => new Worker(new URL('./decision-worker.mjs', import.meta.url)),
} = {}) {
  if (!Number.isSafeInteger(size) || size < 1 || !Number.isSafeInteger(maxQueued) || maxQueued < 1) {
    throw new TypeError('Bot worker limits must be positive integers');
  }
  const slots = new Set();
  const queue = [];
  let active = true, sequence = 0;

  function settle(job, error, value) {
    clearTimeout(job.timer);
    if (job.settled) return;
    job.settled = true;
    if (error) job.reject(error); else job.resolve(value);
  }

  function retire(slot) {
    if (slot.retiring) return;
    slot.retiring = true;
    // Hold the slot until termination completes: hung jobs must not cause
    // transient oversubscription while their replacement is starting.
    const termination = slot.worker.terminate();
    slot.termination = Promise.resolve(termination).catch(() => {}).then(() => {
      slots.delete(slot);
      pump();
    });
  }

  function complete(slot, error, value, discard = false) {
    const job = slot.job;
    if (!job) return;
    slot.job = null;
    if (discard) retire(slot);
    else slot.worker.unref();
    settle(job, error ?? (current(job) ? null : stale()), value);
    pump();
  }

  function spawn() {
    const worker = createWorker();
    const slot = { worker, job: null, retiring: false, termination: null };
    slots.add(slot);
    worker.on('message', (msg) => {
      if (msg?.kind !== 'bot-pool:result' || msg.id !== slot.job?.id) return;
      complete(slot, msg.ok ? null : new BotJobError('decision', msg.error || 'Bot decision failed'), msg.value);
    });
    worker.on('error', (error) => {
      if (slot.job) complete(slot, error, undefined, true);
      else retire(slot);
    });
    worker.on('exit', (code) => {
      if (slot.retiring) return;
      slots.delete(slot);
      complete(slot, new BotJobError('worker-exit', 'Bot worker exited before returning a decision: ' + code));
      pump();
    });
    return slot;
  }

  function pump() {
    if (!active) return;
    while (queue.length) {
      let slot = [...slots].find((candidate) => !candidate.job && !candidate.retiring);
      if (!slot && slots.size >= size) return;
      const job = queue.shift();
      if (!current(job)) { settle(job, stale()); continue; }
      if (!slot) {
        try { slot = spawn(); } catch (error) { settle(job, error); continue; }
      }
      clearTimeout(job.timer);
      slot.job = job;
      job.slot = slot;
      slot.worker.ref();
      job.timer = setTimeout(() => complete(
        slot, new BotJobError('timeout', 'Bot decision exceeded ' + job.timeoutMs + ' ms'), undefined, true,
      ), job.timeoutMs);
      try { slot.worker.postMessage({ kind: 'bot-pool:run', id: job.id, game: job.game, payload: job.payload }); }
      catch (error) { complete(slot, error); }
    }
  }

  function cancel(job, reason = stale()) {
    if (job.settled) return;
    const index = queue.indexOf(job);
    if (index >= 0) { queue.splice(index, 1); settle(job, reason); pump(); }
    else if (job.slot?.job === job) complete(job.slot, reason, undefined, true);
  }

  function submit(game, payload, { isCurrent = () => true, timeoutMs = 15_000, queueTimeoutMs = 20_000 } = {}) {
    if (!active) throw closed();
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || !Number.isSafeInteger(queueTimeoutMs) || queueTimeoutMs < 1) {
      throw new TypeError('Bot deadlines must be positive integers');
    }
    if (queue.length >= maxQueued) throw new BotJobError('queue-full', 'Bot worker queue is full');
    const job = { id: ++sequence, game, payload, timeoutMs, isCurrent, settled: false, slot: null, timer: null };
    const promise = new Promise((resolve, reject) => Object.assign(job, { resolve, reject }));
    job.timer = setTimeout(() => cancel(job, new BotJobError('queue-timeout', 'Bot decision waited too long for a worker')), queueTimeoutMs);
    queue.push(job);
    pump();
    return { promise, cancel: () => cancel(job) };
  }

  async function close() {
    if (!active) return;
    active = false;
    for (const job of queue.splice(0)) settle(job, closed());
    const waits = Array.from(slots, (slot) => {
      if (slot.job) complete(slot, closed(), undefined, true);
      else retire(slot);
      return slot.termination;
    });
    await Promise.all(waits);
  }

  return { submit, close };
}

// One process-wide budget across migrated games; idle workers do not hold the process open.
export const gameBotWorkers = createBotWorkerPool();
