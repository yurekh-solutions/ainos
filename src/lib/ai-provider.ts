// Unified AI provider layer for AINOS tools.
//
// Fallback chain (text):   Groq → Gemini → Mistral → OpenRouter → Cloudflare → HuggingFace → Pollinations
// Fallback chain (vision): Groq → Gemini → Cloudflare → HuggingFace → Pollinations
//
// All providers are 100% free tiers (no credit card). Code auto-activates
// each provider when its tokens are present in .env — order is honoured, so
// missing providers are simply skipped.
//
// Why multiple providers?
// - Groq free keys are fast but get rate-limited (30 req/min) and Groq
//   periodically decommissions free models. Gemini has been unreliable on
//   free keys. Pollinations returns 402/502 often. Cloudflare (10K
//   neurons/day) and HuggingFace (1K req/day) give us two more safety nets
//   for the demo.

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
const GROQ_API_KEY = (process.env.GROQ_API_KEY || '').trim();
// Both models use GPT-OSS family — Groq decommissioned all Llama-3.x and Llama-4
// variants on the free tier. openai/gpt-oss-20b is the only text model that
// works reliably on free keys; qwen/qwen3.8-27b is the only vision model that
// still returns 200 OK (qwen3.6-27b was decommissioned and now 404s).
const GROQ_TEXT_MODEL = process.env.GROQ_TEXT_MODEL || 'openai/gpt-oss-20b';
// Free tier limits are per model: when the primary text model's bucket is
// spent, groqText retries this second model before parking the keys.
const GROQ_TEXT_FALLBACK_MODEL = process.env.GROQ_TEXT_FALLBACK_MODEL || 'openai/gpt-oss-120b';
const GROQ_VISION_MODEL = process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b';

// Cloudflare Workers AI — 10K neurons/day free (no card)
const CLOUDFLARE_API_KEY = (process.env.CLOUDFLARE_API_KEY || '').trim();
const CLOUDFLARE_ACCOUNT_ID = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
const CLOUDFLARE_ACCOUNT_EMAIL = (process.env.CLOUDFLARE_ACCOUNT_EMAIL || '').trim();
const CLOUDFLARE_TEXT_MODEL = process.env.CLOUDFLARE_TEXT_MODEL || '@cf/meta/llama-3.1-8b-instruct';
const CLOUDFLARE_VISION_MODEL = process.env.CLOUDFLARE_VISION_MODEL || '@cf/meta/llama-3.2-11b-vision-instruct';

// HuggingFace Inference API — 1K req/day free (no card)
const HUGGINGFACE_API_KEY = (process.env.HUGGINGFACE_API_KEY || '').trim();
const HUGGINGFACE_TEXT_MODEL = process.env.HUGGINGFACE_TEXT_MODEL || 'meta-llama/Llama-3.2-3B-Instruct';
const HUGGINGFACE_VISION_MODEL = process.env.HUGGINGFACE_VISION_MODEL || 'Salesforce/blip-image-captioning-large';

// Mistral La Plateforme — Free mode (no card); some models/volumes may answer
// 402 "No payment method on account" — the chain just falls through then.
const MISTRAL_API_KEY = (process.env.MISTRAL_API_KEY || '').trim();
const MISTRAL_TEXT_MODEL = process.env.MISTRAL_MODEL || 'mistral-small-latest';

// OpenRouter — free models (:free suffix), ~50 req/day per key without buying
// credits. The free model list rotates monthly, so when OPENROUTER_MODEL is not
// set the provider discovers a current free text model from /api/v1/models.
const OPENROUTER_API_KEY = (process.env.OPENROUTER_API_KEY || '').trim();
const OPENROUTER_MODEL_OVERRIDE = (process.env.OPENROUTER_MODEL || '').trim();

// ─── Key rotation helpers ───────────────────────────────────────────────────

// Supports multiple keys so rate limits rotate: GROQ_API_KEYS="key1,key2" and/or GROQ_API_KEY
function groqKeys(): string[] {
  const list = (process.env.GROQ_API_KEYS || '').split(',').map(s => s.trim()).filter(Boolean);
  const single = (process.env.GROQ_API_KEY || '').trim();
  if (single && !list.includes(single)) list.push(single);
  return list;
}

// Supports multiple keys so quota rotates: GEMINI_API_KEYS="key1,key2" and/or GEMINI_API_KEY
function geminiKeys(): string[] {
  const list = (process.env.GEMINI_API_KEYS || '').split(',').map(s => s.trim()).filter(Boolean);
  const single = (process.env.GEMINI_API_KEY || '').trim();
  if (single && !list.includes(single)) list.push(single);
  return list;
}

function geminiKey(): string | undefined {
  return geminiKeys()[0];
}

// Supports multiple keys for Cloudflare and HuggingFace too
function cloudflareKeys(): string[] {
  const list = (process.env.CLOUDFLARE_API_KEYS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (CLOUDFLARE_API_KEY && !list.includes(CLOUDFLARE_API_KEY)) list.push(CLOUDFLARE_API_KEY);
  return list;
}

function huggingfaceKeys(): string[] {
  const list = (process.env.HUGGINGFACE_API_KEYS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (HUGGINGFACE_API_KEY && !list.includes(HUGGINGFACE_API_KEY)) list.push(HUGGINGFACE_API_KEY);
  return list;
}

function mistralKeys(): string[] {
  const list = (process.env.MISTRAL_API_KEYS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (MISTRAL_API_KEY && !list.includes(MISTRAL_API_KEY)) list.push(MISTRAL_API_KEY);
  return list;
}

function openrouterKeys(): string[] {
  const list = (process.env.OPENROUTER_API_KEYS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (OPENROUTER_API_KEY && !list.includes(OPENROUTER_API_KEY)) list.push(OPENROUTER_API_KEY);
  return list;
}

// ─── Rate-limit cooldown memory ─────────────────────────────────────────────
//
// Free tiers answer 429/402 once a key's minute or day bucket is spent. Retrying
// that same key on the next request just adds latency and burns timeouts, so a
// spent key is parked for a cooldown (honouring Retry-After when present).
// Cooldowns live in process memory: every request in this Next.js server shares
// them and they expire on their own.

const cooldownUntil = new Map<string, number>();

function cooldownId(provider: string, key: string): string {
  // Never keep raw keys in the map — derive a short stable id instead.
  let h = 0;
  for (let i = 0; i < key.length; i++) h = ((h << 5) - h + key.charCodeAt(i)) | 0;
  return `${provider}:${Math.abs(h).toString(36)}`;
}

function isCooling(id: string): boolean {
  const until = cooldownUntil.get(id);
  if (until === undefined) return false;
  if (until <= Date.now()) {
    cooldownUntil.delete(id);
    return false;
  }
  return true;
}

function markCooling(id: string, ms: number): void {
  const until = Date.now() + ms;
  if (until > (cooldownUntil.get(id) ?? 0)) cooldownUntil.set(id, until);
}

// How long to park a spent key. Retry-After wins; responses that mention a
// daily quota rest much longer (15 minutes) than per-minute rate limits (1 minute).
function quotaBodyMs(res: Response, errText: string, fallbackMs: number): number {
  const ra = res.headers.get('retry-after');
  if (ra) {
    const seconds = Number(ra);
    if (Number.isFinite(seconds) && seconds > 0) return Math.min(6 * 60 * 60 * 1000, seconds * 1000);
    const at = Date.parse(ra);
    if (Number.isFinite(at)) return Math.min(6 * 60 * 60 * 1000, Math.max(1000, at - Date.now()));
  }
  const lower = errText.toLowerCase();
  if (/perday|per day|daily|requests per day|quota exceeded|exceeded your current quota|insufficient_quota/.test(lower)) {
    return 15 * 60 * 1000;
  }
  return fallbackMs;
}

async function fetchWithTimeout(url: string, init: RequestInit, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Sleep helper used between retries
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── Groq helpers (primary — free, fast, no billing) ────────────────────────

async function callGroq(
  messages: Array<{ role: string; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }>,
  options: { json?: boolean; timeoutMs?: number; model?: string; maxTokens?: number } = {}
): Promise<string> {
  const keys = groqKeys();
  if (!keys.length) throw new Error('No Groq API key');

  // Vision requests must name the vision model: the text model rejects image
  // content outright, which silently killed every vision call before.
  const model = options.model ?? GROQ_TEXT_MODEL;

  // gpt-oss is a reasoning model — its hidden reasoning tokens count against
  // max_tokens. With strict JSON mode the visible JSON can then get cut off
  // and Groq answers 400 json_validate_failed. Keep reasoning minimal.
  const isReasoningModel = /gpt-oss/i.test(model);

  const buildBody = (jsonMode: boolean): Record<string, unknown> => {
    const body: Record<string, unknown> = {
      model,
      messages,
      // openai/gpt-oss-20b has an 8k TPM limit — keep max_tokens small enough
      // that a single request stays under it, otherwise Groq returns 413.
      max_tokens: options.maxTokens ?? 4096,
    };
    if (isReasoningModel) body.reasoning_effort = 'low';
    if (jsonMode) body.response_format = { type: 'json_object' };
    return body;
  };

  const doFetch = (key: string, jsonMode: boolean) =>
    fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify(buildBody(jsonMode)),
    }, options.timeoutMs ?? 30_000);

  // Rotate keys on rate limit (429) so multiple keys pool their limits
  let lastErr = '';
  for (let attempt = 0; attempt < keys.length; attempt++) {
    const key = keys[attempt % keys.length];
    const cid = cooldownId(`groq:${model}`, key);
    if (isCooling(cid)) continue;
    try {
      let res = await doFetch(key, Boolean(options.json));
      let errText = res.ok ? '' : await res.text().catch(() => '');

      // 400 json_validate_failed = output overflowed max_tokens inside strict
      // JSON mode. Retry this key once WITHOUT response_format — the loose
      // parsers downstream still extract the JSON payload.
      if (!res.ok && res.status === 400 && options.json && errText.includes('json_validate_failed')) {
        console.warn('[groq] json_validate_failed — retrying without strict JSON mode');
        res = await doFetch(key, false);
        errText = res.ok ? '' : await res.text().catch(() => '');
      }

      if (res.ok) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content;
        if (!text) throw new Error('Groq returned empty response');
        return text;
      }

      lastErr = `Groq error ${res.status}: ${errText.slice(0, 200)}`;

      // 429 = rate limit — park this key briefly and try the next one
      if (res.status === 429) {
        markCooling(cid, quotaBodyMs(res, errText, 60_000));
        console.warn(`[groq] key ${key.slice(0, 12)}... rate limited — parked for cooldown`);
        continue;
      }
      // Other errors — throw immediately
      throw new Error(lastErr);
    } catch (e) {
      if (e instanceof Error && e.message.startsWith('Groq error') && !e.message.includes('429')) {
        throw e;
      }
      lastErr = e instanceof Error ? e.message : 'Groq network error';
    }
  }
  throw new Error(lastErr || 'Groq rate limit exceeded on all keys');
}

async function groqText(systemPrompt: string, userPrompt: string, options: { json?: boolean } = {}): Promise<string> {
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
  // Groq free limits are per model, so a second model has its own bucket.
  const models = [GROQ_TEXT_MODEL, GROQ_TEXT_FALLBACK_MODEL].filter((m, i, arr) => arr.indexOf(m) === i);
  let lastErr = '';
  for (const model of models) {
    try {
      return await callGroq(messages, { json: options.json, model });
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error(lastErr || 'Groq text failed');
}

async function groqVision(imageBase64: string, instruction: string): Promise<string> {
  // Groq needs a full data URL, and the vision model has a tighter per-request
  // token cap than the text model, so raw base64 is wrapped and output kept short.
  const imageUrl = imageBase64.startsWith('data:')
    ? imageBase64
    : `data:image/jpeg;base64,${imageBase64}`;
  return callGroq([
    {
      role: 'user',
      content: [
        { type: 'text', text: instruction },
        { type: 'image_url', image_url: { url: imageUrl } },
      ],
    },
  ], { model: GROQ_VISION_MODEL, maxTokens: 1024, timeoutMs: 45_000 });
}

// ─── Gemini helpers ─────────────────────────────────────────────────────────

function splitDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;,]+);base64,([\s\S]+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2].replace(/\s/g, '') };
}

interface GeminiPart {
  text?: string;
  inline_data?: { mime_type: string; data: string };
}

async function callGemini(
  parts: GeminiPart[],
  options: { systemPrompt?: string; json?: boolean; timeoutMs?: number } = {}
): Promise<string> {
  const keys = geminiKeys();
  if (!keys.length) throw new Error('No Gemini key');

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts }],
    // Long-form blog JSON needs a high output cap, otherwise the response is
    // truncated mid-JSON and parsing fails
    generationConfig: { maxOutputTokens: 65536 },
  };
  if (options.systemPrompt) {
    body.systemInstruction = { parts: [{ text: options.systemPrompt }] };
  }
  if (options.json) {
    body.generationConfig = { responseMimeType: 'application/json', maxOutputTokens: 65536 };
  }

  // Rotate keys on quota errors (429/403) so multiple free keys pool their limits
  let lastErr = '';
  for (const key of keys) {
    const cid = cooldownId('gemini', key);
    if (isCooling(cid)) continue;
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      options.timeoutMs ?? 60_000
    );

    if (res.ok) {
      const data = await res.json();
      const text = (data.candidates?.[0]?.content?.parts ?? [])
        .map((p: { text?: string }) => p.text ?? '')
        .join('');
      if (!text) throw new Error('Gemini returned empty response');
      return text;
    }

    const errText = await res.text().catch(() => '');
    lastErr = `Gemini error ${res.status}: ${errText.slice(0, 200)}`;
    // 429=quota, 403=banned, 401=invalid key, 503=unavailable — all should try next key
    if (res.status !== 429 && res.status !== 403 && res.status !== 401 && res.status !== 503) throw new Error(lastErr);
    markCooling(cid, quotaBodyMs(res, errText, 60_000));
    console.warn(`[gemini] key ${key.slice(0, 8)}... status ${res.status} — parked for cooldown`);
  }
  throw new Error(lastErr || 'Gemini quota exceeded on all keys');
}

// ─── Cloudflare Workers AI helpers ──────────────────────────────────────────
//
// Free tier: 10,000 neurons/day, no card. Endpoint requires Account ID + API
// token. Text and vision both available. Vision is via LLaVA-1.5 which is
// small but stable. Auth: Authorization: Bearer <API_TOKEN>.

function cloudflareConfigured(): boolean {
  return Boolean(CLOUDFLARE_API_KEY && CLOUDFLARE_ACCOUNT_ID);
}

async function callCloudflare(
  path: string,
  payload: unknown,
  options: { timeoutMs?: number } = {}
): Promise<string> {
  const keys = cloudflareKeys();
  if (!keys.length || !CLOUDFLARE_ACCOUNT_ID) throw new Error('No Cloudflare credentials');

  const url = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/run/${path}`;

  // Cloudflare's free tier rarely rate-limits, but rotate if we see 429
  let lastErr = '';
  for (const key of keys) {
    const cid = cooldownId('cloudflare', key);
    if (isCooling(cid)) continue;
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify(payload),
    }, options.timeoutMs ?? 30_000);

    if (res.ok) {
      const data = await res.json();
      // Cloudflare returns { result: { response: "..." } } for text and
      // { result: { description: "..." } } for vision/image-to-text.
      const result = data.result;
      if (typeof result === 'string') return result;
      if (result && typeof result === 'object') {
        if (typeof (result as { response?: string }).response === 'string') {
          return (result as { response: string }).response;
        }
        if (typeof (result as { description?: string }).description === 'string') {
          return (result as { description: string }).description;
        }
        if (Array.isArray((result as { data?: unknown[] }).data)) {
          const data = (result as { data: Array<{ text?: string }> }).data;
          const joined = data.map((d) => d.text ?? '').join('');
          if (joined) return joined;
        }
        // Fallback: serialise the result so we never return empty
        return JSON.stringify(result);
      }
      throw new Error('Cloudflare returned empty response');
    }

    const errText = await res.text().catch(() => '');
    lastErr = `Cloudflare error ${res.status}: ${errText.slice(0, 200)}`;
    if (res.status === 429) {
      markCooling(cid, quotaBodyMs(res, errText, 60_000));
      console.warn(`[cloudflare] rate limited — parked for cooldown`);
      continue;
    }
    throw new Error(lastErr);
  }
  throw new Error(lastErr || 'Cloudflare failed on all keys');
}

async function cloudflareText(systemPrompt: string, userPrompt: string, options: { json?: boolean } = {}): Promise<string> {
  // Cloudflare's llama-3.1 chat-style endpoint. JSON is enforced by instructing
  // the model in the system prompt since Cloudflare doesn't expose a JSON mode.
  const sys = options.json
    ? `${systemPrompt}\n\nIMPORTANT: Return ONLY valid JSON. No prose, no markdown.`
    : systemPrompt;
  return callCloudflare(CLOUDFLARE_TEXT_MODEL, {
    messages: [
      { role: 'system', content: sys },
      { role: 'user', content: userPrompt },
    ],
    // Without an explicit cap long JSON replies get truncated mid-object and
    // fail to parse downstream — give the model room for the full payload.
    max_tokens: 4096,
  });
}

async function cloudflareVision(imageBase64: string, instruction: string): Promise<string> {
  // LLaVA-1.5 uses a single text prompt with the image embedded as a data URI
  return callCloudflare(CLOUDFLARE_VISION_MODEL, {
    image: imageBase64,
    prompt: instruction,
    max_tokens: 512,
  });
}

// ─── HuggingFace Inference API helpers ──────────────────────────────────────
//
// Free tier: ~1,000 requests/day, no card. Auth: Authorization: Bearer
// <HF_TOKEN>. Endpoint accepts raw JSON or base64 image bytes depending on the
// model. We default to small chat + image-to-text models that work reliably
// on the free inference tier.

function huggingfaceConfigured(): boolean {
  return Boolean(HUGGINGFACE_API_KEY);
}

async function callHuggingface(
  model: string,
  payload: unknown,
  options: { timeoutMs?: number; isBinary?: boolean } = {}
): Promise<string> {
  const keys = huggingfaceKeys();
  if (!keys.length) throw new Error('No HuggingFace key');

  const url = `https://router.huggingface.co/v1/chat/completions`;

  let lastErr = '';
  for (const key of keys) {
    const cid = cooldownId('huggingface', key);
    if (isCooling(cid)) continue;
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify(payload),
    }, options.timeoutMs ?? 30_000);

    if (res.ok) {
      const raw = await res.text();
      // The HuggingFace router returns OpenAI-compatible chat-completions
      // shape: { choices: [{ message: { content: "..." } }] }
      try {
        const data = JSON.parse(raw);
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content) return content;
        // Some endpoints (legacy) return array of { generated_text }
        if (Array.isArray(data) && data.length > 0) {
          if (typeof data[0] === 'string') return data.join('\n');
          if (typeof data[0]?.generated_text === 'string') return data[0].generated_text;
        }
        if (data && typeof data === 'object' && typeof (data as { generated_text?: string }).generated_text === 'string') {
          return (data as { generated_text: string }).generated_text;
        }
        // Fallback: return raw if we cannot parse
        return raw;
      } catch {
        // Not JSON — return raw
        return raw;
      }
    }

    const errText = await res.text().catch(() => '');
    lastErr = `HuggingFace error ${res.status}: ${errText.slice(0, 200)}`;
    // 503 = model loading, 429 = rate limit — both should retry/rotate
    if (res.status === 429 || res.status === 503) {
      markCooling(cid, quotaBodyMs(res, errText, 60_000));
      console.warn(`[huggingface] model ${model} status ${res.status} — parked for cooldown`);
      continue;
    }
    throw new Error(lastErr);
  }
  throw new Error(lastErr || 'HuggingFace failed on all keys');
}

async function huggingfaceText(systemPrompt: string, userPrompt: string, options: { json?: boolean } = {}): Promise<string> {
  // The HF router uses the OpenAI-compatible chat-completions shape, so the
  // model name goes in the body. JSON mode is enforced via the system prompt
  // because the router doesn't expose a response_format field for all models.
  const sys = options.json
    ? `${systemPrompt}\n\nIMPORTANT: Return ONLY valid JSON. No prose, no markdown.`
    : systemPrompt;
  return callHuggingface(HUGGINGFACE_TEXT_MODEL, {
    model: HUGGINGFACE_TEXT_MODEL,
    messages: [
      { role: 'system', content: sys },
      { role: 'user', content: userPrompt },
    ],
    max_tokens: 1024,
    temperature: 0.7,
  });
}

async function huggingfaceVision(imageBase64: string, instruction: string): Promise<string> {
  // The HF router accepts OpenAI-style messages with image_url content parts.
  // For vision we use a dedicated vision-capable chat model — Salesforce/blip
  // still works on the legacy endpoint, so fall back to the legacy call for
  // vision only (text is routed through the modern chat-completions endpoint).
  const part = splitDataUrl(imageBase64);
  const b64 = part ? part.data : imageBase64;
  return callHuggingfaceLegacyVision(HUGGINGFACE_VISION_MODEL, b64, instruction);
}

async function callHuggingfaceLegacyVision(
  model: string,
  b64: string,
  instruction: string
): Promise<string> {
  // The legacy vision endpoint at api-inference.huggingface.co/models/<model>
  // accepts raw base64 image bytes in the inputs field. Used only as the
  // HuggingFace vision fallback. If the legacy endpoint is not reachable
  // (e.g. ENOTFOUND on the user's network), we throw so the chain can move
  // on to the next provider.
  const keys = huggingfaceKeys();
  if (!keys.length) throw new Error('No HuggingFace key');
  const url = `https://api-inference.huggingface.co/models/${model}`;
  let lastErr = '';
  for (const key of keys) {
    const cid = cooldownId('huggingface-vision', key);
    if (isCooling(cid)) continue;
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({
        inputs: b64,
        parameters: { prompt: instruction, max_new_tokens: 200 },
      }),
    }, 30_000);
    if (res.ok) {
      const raw = await res.text();
      try {
        const data = JSON.parse(raw);
        if (Array.isArray(data) && typeof data[0]?.generated_text === 'string') {
          return data[0].generated_text;
        }
        if (data && typeof (data as { generated_text?: string }).generated_text === 'string') {
          return (data as { generated_text: string }).generated_text;
        }
        return raw;
      } catch {
        return raw;
      }
    }
    const errText = await res.text().catch(() => '');
    lastErr = `HF vision error ${res.status}: ${errText.slice(0, 200)}`;
    if (res.status === 429 || res.status === 503) {
      markCooling(cid, quotaBodyMs(res, errText, 60_000));
      continue;
    }
    throw new Error(lastErr);
  }
  throw new Error(lastErr || 'HF vision failed');
}

// ─── Pollinations helpers (last-resort fallback) ────────────────────────────

async function pollinationsText(systemPrompt: string, userPrompt: string): Promise<string> {
  const cid = 'pollinations:global';
  // Anonymous tier is ~1 request / 45s per IP — once throttled, skip the
  // network entirely for a while instead of stalling every request.
  if (isCooling(cid)) throw new Error('AI service is busy right now — please try again in a moment');
  const body = JSON.stringify({
    model: 'openai',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetchWithTimeout('https://text.pollinations.ai/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      }, 90_000);
      if (res.ok) return await res.text();
      if (res.status === 402 || res.status === 429 || res.status === 503) {
        const txt = await res.text().catch(() => '');
        markCooling(cid, quotaBodyMs(res, txt, 45_000));
        throw new Error('AI service is busy right now — please try again in a moment');
      }
    } catch (e) {
      // cooldown short-circuit should propagate, network errors may retry
      if (isCooling(cid)) throw e instanceof Error ? e : new Error('AI service is busy right now — please try again in a moment');
    }
    if (attempt < 2) await new Promise((r) => setTimeout(r, 1200));
  }

  // Last resort: GET endpoint (separate rate-limit bucket)
  const qs = new URLSearchParams({ model: 'openai', system: systemPrompt });
  const res = await fetchWithTimeout(
    `https://text.pollinations.ai/${encodeURIComponent(userPrompt)}?${qs.toString()}`,
    { method: 'GET' },
    90_000
  );
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    markCooling(cid, quotaBodyMs(res, txt, 45_000));
    throw new Error('AI service is busy right now — please try again in a moment');
  }
  return await res.text();
}

async function pollinationsVision(imageBase64: string, instruction: string): Promise<string> {
  const cid = 'pollinations:global';
  if (isCooling(cid)) throw new Error('AI service is busy right now — please try again in a moment');
  const res = await fetchWithTimeout('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: instruction },
            { type: 'image_url', image_url: { url: imageBase64 } },
          ],
        },
      ],
    }),
  }, 30_000);

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    markCooling(cid, quotaBodyMs(res, txt, 45_000));
    throw new Error(`Pollinations vision ${res.status}`);
  }
  const raw = await res.text();
  try {
    const parsed = JSON.parse(raw);
    const content = parsed.choices?.[0]?.message?.content;
    if (typeof content === 'string' && content) return content;
  } catch {
    /* raw text reply */
  }
  return raw;
}

// ─── OpenAI-compatible free providers (Mistral, OpenRouter) ─────────────────
//
// Both expose the same /chat/completions shape, so one helper handles
// key rotation, JSON-mode retry and rate-limit cooldowns for them.

interface OpenAICompatProvider {
  name: string;
  url: string;
  keys: string[];
  model: string;
  extraHeaders?: Record<string, string>;
}

async function openaiCompatText(
  provider: OpenAICompatProvider,
  systemPrompt: string,
  userPrompt: string,
  options: { json?: boolean; timeoutMs?: number } = {}
): Promise<string> {
  const { name, url, keys, model, extraHeaders = {} } = provider;
  if (!keys.length) throw new Error(`No ${name} API key`);

  // JSON mode is enforced with an explicit instruction as well: Mistral wants
  // the word JSON in the prompt, and some OpenRouter free models ignore the
  // response_format field entirely.
  const sys = options.json
    ? `${systemPrompt}\n\nIMPORTANT: Return ONLY valid JSON. No prose, no markdown.`
    : systemPrompt;

  const buildBody = (jsonMode: boolean): Record<string, unknown> => {
    const body: Record<string, unknown> = {
      model,
      messages: [
        { role: 'system', content: sys },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 4096,
      temperature: 0.7,
    };
    if (jsonMode) body.response_format = { type: 'json_object' };
    return body;
  };

  const doFetch = (key: string, jsonMode: boolean) =>
    fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`,
          ...extraHeaders,
        },
        body: JSON.stringify(buildBody(jsonMode)),
      },
      options.timeoutMs ?? 45_000
    );

  const tag = name.toLowerCase();
  let lastErr = '';
  for (const key of keys) {
    // Cooldown is per model too: one OpenRouter free model being rate-limited
    // upstream must not park the key for the other free models.
    const cid = cooldownId(`${tag}:${model}`, key);
    if (isCooling(cid)) continue;
    try {
      let res = await doFetch(key, Boolean(options.json));
      let errText = res.ok ? '' : await res.text().catch(() => '');

      // Some models reject strict response_format — retry once without it.
      if (!res.ok && (res.status === 400 || res.status === 422) && options.json) {
        res = await doFetch(key, false);
        errText = res.ok ? '' : await res.text().catch(() => '');
      }

      if (res.ok) {
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content;
        const text = typeof raw === 'string'
          ? raw
          : Array.isArray(raw)
            ? raw.map((p: { text?: string } | string) => (typeof p === 'string' ? p : p?.text ?? '')).join('')
            : '';
        if (text.trim()) return text;
        lastErr = `${name} returned empty response`;
        continue;
      }

      lastErr = `${name} error ${res.status}: ${errText.slice(0, 200)}`;
      if (res.status === 429 || res.status === 402 || res.status === 403 || res.status === 503) {
        markCooling(cid, quotaBodyMs(res, errText, 60_000));
        console.warn(`[${tag}] status ${res.status} — parked key for cooldown`);
        continue;
      }
      throw new Error(lastErr);
    } catch (e) {
      if (e instanceof Error && e.message.startsWith(`${name} error`)) {
        // Non-retryable HTTP error — surface immediately.
        throw e;
      }
      lastErr = e instanceof Error ? e.message : `${name} network error`;
    }
  }
  throw new Error(lastErr || `${name} limit reached on all keys`);
}

async function mistralText(systemPrompt: string, userPrompt: string, options: { json?: boolean; timeoutMs?: number } = {}): Promise<string> {
  return openaiCompatText(
    { name: 'Mistral', url: 'https://api.mistral.ai/v1/chat/completions', keys: mistralKeys(), model: MISTRAL_TEXT_MODEL },
    systemPrompt,
    userPrompt,
    options
  );
}

// Preferred free text models, in order. OpenRouter's :free catalogue rotates
// monthly and individual free models get upstream rate-limited now and then,
// so openrouterText walks a list of free models instead of trusting one id.
const OPENROUTER_PREFERRED_FREE = [
  'meta/muse-ember-1.1:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'recursive/flint-v1.1:free',
  'liquid/lfm-3-1.7b:free',
  'google/gemma-4-31b-it:free',
];
const OPENROUTER_MAX_MODELS = 6;

let openrouterModelsCache: { ids: string[]; at: number } | null = null;

async function openrouterModels(): Promise<string[]> {
  if (OPENROUTER_MODEL_OVERRIDE) return [OPENROUTER_MODEL_OVERRIDE];
  if (openrouterModelsCache && Date.now() - openrouterModelsCache.at < 60 * 60 * 1000) {
    return openrouterModelsCache.ids;
  }
  try {
    const res = await fetchWithTimeout('https://openrouter.ai/api/v1/models', { method: 'GET' }, 5_000);
    if (res.ok) {
      const json = await res.json() as { data?: Array<{ id?: string }> };
      const free = (json.data ?? [])
        .map((m) => m.id)
        .filter((id): id is string => typeof id === 'string' && id.endsWith(':free'));
      const isText = (id: string) => !/vision|-vl|vl-|image|embed|rerank|guard|whisper|tts/i.test(id);
      const ordered: string[] = [];
      const push = (id: string) => { if (!ordered.includes(id)) ordered.push(id); };
      for (const id of OPENROUTER_PREFERRED_FREE) {
        if (free.includes(id) && isText(id)) push(id);
      }
      for (const id of free) {
        if (isText(id)) push(id);
      }
      const ids = ordered.slice(0, OPENROUTER_MAX_MODELS);
      if (ids.length) {
        openrouterModelsCache = { ids, at: Date.now() };
        return ids;
      }
    }
  } catch {
    // Discovery failed — try the static preference list.
  }
  return OPENROUTER_PREFERRED_FREE;
}

async function openrouterText(systemPrompt: string, userPrompt: string, options: { json?: boolean; timeoutMs?: number } = {}): Promise<string> {
  const models = await openrouterModels();
  let lastErr = '';
  for (const model of models) {
    try {
      return await openaiCompatText(
        {
          name: 'OpenRouter',
          url: 'https://openrouter.ai/api/v1/chat/completions',
          keys: openrouterKeys(),
          model,
          extraHeaders: {
            'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://ainossuite.com',
            'X-Title': 'AINOS',
          },
        },
        systemPrompt,
        userPrompt,
        options
      );
    } catch (e) {
      // This free model failed (usually an upstream 429) — try the next one.
      lastErr = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error(lastErr || 'OpenRouter failed on all free models');
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Generate text (optionally strict JSON).
 *
 * Fallback chain: Groq → Gemini → Mistral → OpenRouter → Cloudflare → HuggingFace → Pollinations.
 * Each step is only attempted if the provider is configured (keys present in
 * .env) — otherwise we skip directly to the next one.
 *
 * longForm: a full multi-section article in one JSON reply runs past Groq's
 * 4096-token cap and gets cut off mid-JSON, so Gemini (65k output budget) is
 * tried first and Groq becomes the fallback.
 */
export async function generateAIText(
  systemPrompt: string,
  userPrompt: string,
  options: { json?: boolean; timeoutMs?: number; longForm?: boolean } = {}
): Promise<string> {
  if (options.longForm && geminiKey()) {
    try {
      return await callGemini([{ text: userPrompt }], { systemPrompt, json: options.json, timeoutMs: options.timeoutMs });
    } catch (e) {
      console.warn('Gemini long-form failed, trying Groq:', e instanceof Error ? e.message : e);
    }
  }

  // 1️⃣ Groq — fastest, free, but rate-limited
  if (groqKeys().length) {
    try {
      return await groqText(systemPrompt, userPrompt, { json: options.json });
    } catch (e) {
      console.warn('Groq text failed, trying Gemini:', e instanceof Error ? e.message : e);
    }
  }

  // 2️⃣ Gemini — accurate but free tier is gated
  if (geminiKey()) {
    try {
      return await callGemini([{ text: userPrompt }], { systemPrompt, json: options.json, timeoutMs: options.timeoutMs });
    } catch (e) {
      console.warn('Gemini text failed, trying Mistral:', e instanceof Error ? e.message : e);
    }
  }

  // 3️⃣ Mistral — Free mode (no card; 402 on some models just falls through)
  if (mistralKeys().length) {
    try {
      return await mistralText(systemPrompt, userPrompt, { json: options.json, timeoutMs: options.timeoutMs });
    } catch (e) {
      console.warn('Mistral text failed, trying OpenRouter:', e instanceof Error ? e.message : e);
    }
  }

  // 4️⃣ OpenRouter — free :free models on each key
  if (openrouterKeys().length) {
    try {
      return await openrouterText(systemPrompt, userPrompt, { json: options.json, timeoutMs: options.timeoutMs });
    } catch (e) {
      console.warn('OpenRouter text failed, trying Cloudflare:', e instanceof Error ? e.message : e);
    }
  }

  // 5️⃣ Cloudflare Workers AI — 10K neurons/day, no card, stable
  if (cloudflareConfigured()) {
    try {
      return await cloudflareText(systemPrompt, userPrompt, { json: options.json });
    } catch (e) {
      console.warn('Cloudflare text failed, trying HuggingFace:', e instanceof Error ? e.message : e);
    }
  }

  // 6️⃣ HuggingFace Inference API — 1K req/day, no card
  if (huggingfaceConfigured()) {
    try {
      return await huggingfaceText(systemPrompt, userPrompt, { json: options.json });
    } catch (e) {
      console.warn('HuggingFace text failed, trying Pollinations:', e instanceof Error ? e.message : e);
    }
  }

  // 7️⃣ Pollinations — anonymous, best-effort only
  return pollinationsText(systemPrompt, userPrompt);
}

/**
 * Analyze an image / video frame with AI vision.
 *
 * Fallback chain: Groq → Gemini → Cloudflare → HuggingFace → Pollinations.
 * Returns null when no vision backend is reachable.
 */
export async function analyzeMedia(imageBase64: string, instruction: string): Promise<string | null> {
  // 1️⃣ Groq vision — fast, but the qwen vision model has a per-request
  //    token cap that large phone photos exceed
  if (groqKeys().length) {
    try {
      return await groqVision(imageBase64, instruction);
    } catch (e) {
      console.warn('Groq vision failed, trying Gemini:', e instanceof Error ? e.message : e);
    }
  }

  // 2️⃣ Gemini vision — accurate but free keys have been flaky
  if (geminiKey()) {
    const part = splitDataUrl(imageBase64);
    if (part) {
      try {
        return await callGemini([
          { text: instruction },
          { inline_data: { mime_type: part.mimeType, data: part.data } },
        ]);
      } catch (e) {
        console.warn('Gemini vision failed, trying Cloudflare:', e instanceof Error ? e.message : e);
      }
    }
  }

  // 3️⃣ Cloudflare vision (LLaVA-1.5) — stable, free
  if (cloudflareConfigured()) {
    try {
      return await cloudflareVision(imageBase64, instruction);
    } catch (e) {
      console.warn('Cloudflare vision failed, trying HuggingFace:', e instanceof Error ? e.message : e);
    }
  }

  // 4️⃣ HuggingFace vision (BLIP) — caption-style, free
  if (huggingfaceConfigured()) {
    try {
      return await huggingfaceVision(imageBase64, instruction);
    } catch (e) {
      console.warn('HuggingFace vision failed, trying Pollinations:', e instanceof Error ? e.message : e);
    }
  }

  // 5️⃣ Pollinations vision (best-effort — currently 402-gated)
  try {
    return await pollinationsVision(imageBase64, instruction);
  } catch (e) {
    console.warn('Vision analysis unavailable:', e instanceof Error ? e.message : e);
    return null;
  }
}
