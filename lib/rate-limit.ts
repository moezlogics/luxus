import type { NextRequest } from "next/server";

/**
 * In-memory limiter: `max` hits per key within `windowMs`. It is per process,
 * which matches the single PM2 instance this site runs as.
 */
const buckets = new Map<string, number[]>();

export function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return recent.length > max;
}

/** Visitor IP behind Cloudflare / the reverse proxy ("local" when there is none). */
export function clientIp(req: NextRequest): string {
  return (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
}
