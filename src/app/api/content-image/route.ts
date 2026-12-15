import { NextRequest, NextResponse } from 'next/server';
import { fetchStudioImage } from '@/lib/content-studio';

// Public proxy for locally generated editorial cover images.
// The Python Content Studio draws the PNG with Pillow; this route keeps the
// browser on the same origin (no public Python port) and caches the bytes in
// memory for a small working set so repeat renders are instant.
// Hardening: strict input clamps, per-IP + global rate limits, bounded
// in-flight renders and fixed security headers. Only rendered PNG bytes leave
// this route — the internal studio token never reaches the browser.

const IMAGE_CACHE = new Map<string, Buffer>();
const MAX_CACHE_ENTRIES = 40;
const MAX_INFLIGHT = 8;

const RATE_WINDOW_MS = 60_000;
const PER_IP_LIMIT = 120;
const GLOBAL_LIMIT = 600;
const MAX_TRACKED_IPS = 5_000;

interface Bucket {
  count: number;
  resetAt: number;
}

const ipHits = new Map<string, Bucket>();
const globalHits: Bucket = { count: 0, resetAt: 0 };
const inflight = new Map<string, Promise<Buffer | null>>();
let inflightCount = 0;

const SAFE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'cross-origin',
};

function clientIp(req: NextRequest): string {
  const real = req.headers.get('x-real-ip')?.trim();
  if (real) return real;
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim() || 'unknown';
  return 'local';
}

function overRateLimit(ip: string): boolean {
  const now = Date.now();
  if (globalHits.resetAt <= now) {
    globalHits.count = 1;
    globalHits.resetAt = now + RATE_WINDOW_MS;
  } else {
    globalHits.count += 1;
  }
  if (globalHits.count > GLOBAL_LIMIT) return true;

  const bucket = ipHits.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    if (ipHits.size >= MAX_TRACKED_IPS) {
      for (const [key, value] of ipHits) {
        if (value.resetAt <= now) ipHits.delete(key);
      }
      if (ipHits.size >= MAX_TRACKED_IPS) ipHits.clear();
    }
    ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > PER_IP_LIMIT;
}

function pngResponse(buf: Buffer): NextResponse {
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(buf.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
      ...SAFE_HEADERS,
    },
  });
}

function errorResponse(message: string, status: number, extra: Record<string, string> = {}): NextResponse {
  return NextResponse.json(
    { error: message },
    { status, headers: { 'Cache-Control': 'no-store', ...SAFE_HEADERS, ...extra } }
  );
}

export async function GET(req: NextRequest) {
  if (overRateLimit(clientIp(req))) {
    return errorResponse('Too many cover requests, please slow down', 429, { 'Retry-After': '60' });
  }

  const sp = req.nextUrl.searchParams;
  const topic = (sp.get('topic') || sp.get('prompt') || '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
  if (!topic) return errorResponse('Missing topic', 400);

  const rawSeed = Number(sp.get('seed') || 0);
  const boundedSeed = Number.isFinite(rawSeed) ? Math.trunc(rawSeed) : 0;
  const seed = Math.max(-1_000_000_000, Math.min(1_000_000_000, boundedSeed));
  const rawW = Number(sp.get('w') || 1200);
  const rawH = Number(sp.get('h') || 630);
  const width = Math.min(1920, Math.max(600, Number.isFinite(rawW) ? Math.trunc(rawW) : 1200));
  const height = Math.min(1080, Math.max(320, Number.isFinite(rawH) ? Math.trunc(rawH) : 630));

  const key = `${topic}|${seed}|${width}|${height}`;
  const cached = IMAGE_CACHE.get(key);
  if (cached) return pngResponse(cached);

  let pending = inflight.get(key);
  if (!pending) {
    if (inflightCount >= MAX_INFLIGHT) {
      return errorResponse('Cover studio is busy, please try again shortly', 429, { 'Retry-After': '10' });
    }
    inflightCount += 1;
    pending = fetchStudioImage(topic, seed, width, height)
      .then((bytes) => (bytes ? Buffer.from(bytes) : null))
      .finally(() => {
        inflight.delete(key);
        inflightCount -= 1;
      });
    inflight.set(key, pending);
  }

  const buf = await pending;
  if (!buf) return errorResponse('Cover studio is unavailable right now', 503);

  if (!IMAGE_CACHE.has(key)) {
    if (IMAGE_CACHE.size >= MAX_CACHE_ENTRIES) {
      const oldest = IMAGE_CACHE.keys().next().value;
      if (oldest) IMAGE_CACHE.delete(oldest);
    }
    IMAGE_CACHE.set(key, buf);
  }
  return pngResponse(buf);
}
