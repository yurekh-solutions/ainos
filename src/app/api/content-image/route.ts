import { NextRequest, NextResponse } from 'next/server';
import { fetchStudioImage } from '@/lib/content-studio';

// Public proxy for locally generated editorial cover images.
// The Python Content Studio draws the PNG with Pillow; this route keeps the
// browser on the same origin (no public Python port) and caches the bytes in
// memory for a small working set so repeat renders are instant.

const IMAGE_CACHE = new Map<string, Buffer>();
const MAX_CACHE_ENTRIES = 40;

function pngResponse(buf: Buffer): NextResponse {
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(buf.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const topic = (sp.get('topic') || sp.get('prompt') || '').trim().slice(0, 160);
  if (!topic) {
    return NextResponse.json({ error: 'Missing topic' }, { status: 400 });
  }
  const rawSeed = Number(sp.get('seed') || 0);
  const seed = Number.isFinite(rawSeed) ? Math.trunc(rawSeed) : 0;
  const rawW = Number(sp.get('w') || 1200);
  const rawH = Number(sp.get('h') || 630);
  const width = Math.min(1920, Math.max(600, Number.isFinite(rawW) ? Math.trunc(rawW) : 1200));
  const height = Math.min(1080, Math.max(320, Number.isFinite(rawH) ? Math.trunc(rawH) : 630));

  const key = `${topic}|${seed}|${width}|${height}`;
  const cached = IMAGE_CACHE.get(key);
  if (cached) return pngResponse(cached);

  const bytes = await fetchStudioImage(topic, seed, width, height);
  if (!bytes) {
    return NextResponse.json(
      { error: 'Cover studio is unavailable right now' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  const buf = Buffer.from(bytes);
  if (IMAGE_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldest = IMAGE_CACHE.keys().next().value;
    if (oldest) IMAGE_CACHE.delete(oldest);
  }
  IMAGE_CACHE.set(key, buf);
  return pngResponse(buf);
}
