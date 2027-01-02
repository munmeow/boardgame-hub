import {createRoomTimers} from '../room-timers.mjs';

// A small store-owned layer keeps room cancellation separate from the global pool.
export function createRoomBotJobs(pool) {
  const pending = new Map();
  const timers=createRoomTimers();
  let closed=false;
  function cancel(key) {
    const entry = pending.get(key);
    if (!entry) return;
    pending.delete(key);
    entry.ticket.cancel();
  }
  function hasCurrent(key) {
    const entry = pending.get(key);
    if (!entry) return false;
    if (entry.isCurrent()) return true;
    cancel(key);
    return false;
  }
  function start(key, game, payload, isCurrent, finish, options = {}) {
    if (closed || hasCurrent(key)) return false;
    const ticket = pool.submit(game, payload, { ...options, isCurrent });
    const entry = { ticket, isCurrent };
    pending.set(key, entry);
    function settle(error, action) {
      if (pending.get(key) !== entry) return;
      pending.delete(key);
      if (isCurrent()) finish(error, action);
    }
    void ticket.promise.then((action) => settle(null, action), (error) => settle(error))
      .catch((error) => console.error('Bot completion callback failed', error));
    return true;
  }
  function cancelRoom(key){timers.cancel(key);cancel(key);}
  function prune(isLive){timers.prune(isLive);for(const key of pending.keys())if(!isLive(key))cancel(key);}
  function close() { closed=true;timers.close();for (const key of pending.keys()) cancel(key); }
  return { cancel, cancelRoom, hasCurrent, start, prune, timers, close };
}
