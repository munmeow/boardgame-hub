// Bound unauthenticated traffic without trusting client-supplied forwarding headers.
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const hex = (value, length) => typeof value === 'string' && value.length === length && /^[0-9a-f]+$/i.test(value);
const integer = value => Number.isSafeInteger(value) && value >= 0;
const name = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 24 && !/[\x00-\x1f\x7f]/.test(value);
export function validRequest(event, d) {
  if (!object(d)) return false;
  switch (event) {
    case 'spl:create': return name(d.name) && (d.visibility===undefined || ['private','public'].includes(d.visibility)) && (d.turnSeconds===undefined||[0,30,45,60,90,120].includes(d.turnSeconds));
    case 'spl:join': return name(d.name) && hex(d.code, 8);
    case 'spl:resume': return hex(d.code, 8) && hex(d.token, 64);
    case 'spl:settings': return ['public','private'].includes(d.visibility)&&typeof d.name==='string'&&d.name.length<=40&&!/[\x00-\x1f\x7f]/.test(d.name);
    case 'spl:ready': return typeof d.ready === 'boolean';
    case 'spl:bot': return ['easy','normal','hard','expert'].includes(d.level);
    case 'spl:remove': return hex(d.id, 24);
    case 'spl:challenge:begin': return integer(d.matchId) && integer(d.version);
    case 'spl:act': {
      if (!integer(d.matchId) || !integer(d.version) || !object(d.action)) return false;
      const a = d.action;
      if (a.type === 'DRAW' || a.type === 'ALLOW') return true;
      if (a.type === 'CHALLENGE') return ['number','flavor'].includes(a.aspect);
      return a.type === 'PLAY' && typeof a.cardId === 'string' && /^(?:(?:salt|pepper|lime)-(?:[1-9]|10)-[1-3]|any-(?:number|flavor)-[1-5])$/.test(a.cardId) && object(a.claim) && Number.isInteger(a.claim.number) && a.claim.number >= 1 && a.claim.number <= 10 && ['salt','pepper','lime'].includes(a.claim.flavor);
    }
    case 'spl:list': case 'spl:sync': case 'spl:start': case 'spl:leave': case 'spl:rematch': return true;
    default: return false;
  }
}
export class RequestLimits {
  buckets = new Map();
  allow(key, limit, windowMs, now = Date.now()) {
    let bucket = this.buckets.get(key);
    if (!bucket || now >= bucket.until) {
      if (!bucket && this.buckets.size >= 10000) { this.sweep(now); if (this.buckets.size >= 10000) return false; }
      bucket = {count:0, until:now+windowMs}; this.buckets.set(key,bucket);
    }
    if (bucket.count >= limit) return false;
    bucket.count++; return true;
  }
  sweep(now = Date.now()) { for (const [key,b] of this.buckets) if (now >= b.until) this.buckets.delete(key); }
}
const expected = new Set(['Room limit reached','Room not found','Room is full or started','Enter a name (1–24 characters)','Not a room member','Match started','Unknown player','Match not finished','Not your challenge','Invalid session','Session ended','Host only','Invalid visibility','Invalid room name','Cannot add bot','Waiting for ready players','Wait for current state','Invalid action','Choose challenge type first','Already in room','Old match','Turn expired or old match','Not your action.','Card not in your hand.','Play or draw during your turn.','No challenge pending.','Choose a challenge or allow.']);
export function publicError(error) { return error instanceof Error && expected.has(error.message) ? error.message : 'Request failed'; }


