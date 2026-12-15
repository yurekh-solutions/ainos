// Client for the self-hosted Python Content Studio side service.
//
// Mirrors the GST scraper / template extractor pattern: the Next.js app calls
// a loopback Python process (CONTENT_STUDIO_URL, default http://127.0.0.1:5005).
// The service writes captions and full blog articles without any paid API and
// renders editorial cover images locally with Pillow.

const BASE_URL = (process.env.CONTENT_STUDIO_URL || 'http://127.0.0.1:5005').replace(/\/$/, '');

// Shared secret for the loopback studio service (server-only, never NEXT_PUBLIC).
function studioHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = (process.env.CONTENT_STUDIO_TOKEN || '').trim();
  return token ? { ...extra, 'X-Studio-Token': token } : extra;
}

let healthCache: { ok: boolean; at: number } | null = null;

/** Quick cached liveness probe so callers can skip the studio when it is down. */
export async function studioReady(): Promise<boolean> {
  const now = Date.now();
  if (healthCache && now - healthCache.at < 60_000) return healthCache.ok;
  try {
    const res = await fetch(`${BASE_URL}/api/v1/health`, {
      headers: studioHeaders(),
      signal: AbortSignal.timeout(1_500),
    });
    healthCache = { ok: res.ok, at: now };
    return res.ok;
  } catch {
    healthCache = { ok: false, at: now };
    return false;
  }
}

export interface StudioCaptionInput {
  topic?: string;
  videoDescription?: string;
  tone?: string;
  language?: string;
  platforms?: string[];
}

export interface StudioCaptionResult {
  platforms: Array<{
    platform: string;
    caption: string;
    hooks: string[];
    hashtags: string[];
  }>;
  generalTips?: string[];
  source?: string;
}

export interface StudioBlogInput {
  topic: string;
  keywords?: string;
  tone?: string;
  length?: string;
  industry?: string;
  language?: string;
}

export interface StudioBlogResult {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tags: string[];
  category: string;
  source?: string;
}

export async function generateStudioCaptions(input: StudioCaptionInput): Promise<StudioCaptionResult | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/v1/captions`, {
      method: 'POST',
      headers: studioHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) {
      console.warn(`[content-studio] captions answered HTTP ${res.status}`);
      return null;
    }
    const data = await res.json() as StudioCaptionResult;
    if (!data || !Array.isArray(data.platforms) || data.platforms.length === 0) return null;
    return data;
  } catch (e) {
    console.warn('[content-studio] captions unavailable:', e instanceof Error ? e.message : e);
    return null;
  }
}

export async function generateStudioBlog(input: StudioBlogInput): Promise<StudioBlogResult | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/v1/blog`, {
      method: 'POST',
      headers: studioHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(input),
      // Local models can take a couple of minutes; the offline composer answers in ms.
      signal: AbortSignal.timeout(190_000),
    });
    if (!res.ok) {
      console.warn(`[content-studio] blog answered HTTP ${res.status}`);
      return null;
    }
    const data = await res.json() as StudioBlogResult;
    if (!data || typeof data.content !== 'string' || data.content.trim().length < 200) return null;
    return data;
  } catch (e) {
    console.warn('[content-studio] blog unavailable:', e instanceof Error ? e.message : e);
    return null;
  }
}

export async function fetchStudioImage(
  prompt: string,
  seed: number,
  width = 1200,
  height = 630
): Promise<ArrayBuffer | null> {
  try {
    const params = new URLSearchParams({
      prompt: prompt.slice(0, 200),
      seed: String(seed),
      w: String(width),
      h: String(height),
    });
    const res = await fetch(`${BASE_URL}/api/v1/image?${params.toString()}`, {
      headers: studioHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.warn(`[content-studio] image answered HTTP ${res.status}`);
      return null;
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return null;
    const buf = await res.arrayBuffer();
    return buf.byteLength > 4_000 && buf.byteLength <= 2_000_000 ? buf : null;
  } catch (e) {
    console.warn('[content-studio] image unavailable:', e instanceof Error ? e.message : e);
    return null;
  }
}

/** Same-origin URL for a locally rendered cover. Absolute when the public app URL is known. */
export function studioImageUrl(topic: string, seed: number): string {
  const params = new URLSearchParams({
    topic: topic.slice(0, 140),
    seed: String(seed),
    w: '1200',
    h: '630',
  });
  const base = (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  return `${base}/api/content-image?${params.toString()}`;
}
