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
