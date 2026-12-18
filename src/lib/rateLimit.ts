interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_TRACKED_KEYS = 20_000;

function evictExpired(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Fixed-window counter in memory. Returns false once `limit` hits occur inside `windowMs`.
 * When the table is full of live windows it refuses new keys rather than forgetting old ones,
 * so flooding it can't reset someone else's counter.
 */
export function allowRequest(key: string, limit: number, windowMs: number, now: number = Date.now()): boolean {
  const bucket = buckets.get(key);
  if (bucket && bucket.resetAt > now) {
    bucket.count++;
    return bucket.count <= limit;
  }
  if (!bucket && buckets.size >= MAX_TRACKED_KEYS) {
    evictExpired(now);
    if (buckets.size >= MAX_TRACKED_KEYS) return false;
  }
  buckets.set(key, { count: 1, resetAt: now + windowMs });
  return true;
}

/** nginx sets X-Real-IP from the socket address, overwriting anything the client sent. */
export function clientIp(request: Request): string {
  return request.headers.get("x-real-ip") || "local";
}
