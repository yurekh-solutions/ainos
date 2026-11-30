import Redis from 'ioredis';

/**
 * The small slice of Redis that this codebase uses. Both transports below
 * implement it, so callers keep writing `client.set(key, json, 'EX', ttl)`
 * exactly as before and do not care which one is active.
 */
export interface AinosRedis {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ...args: (string | number)[]): Promise<unknown>;
  setex(key: string, ttlSeconds: number, value: string): Promise<unknown>;
  del(...keys: string[]): Promise<number>;
  lpush(key: string, ...values: string[]): Promise<number>;
  rpoplpush(source: string, destination: string): Promise<string | null>;
  lset(key: string, index: number, value: string): Promise<unknown>;
  lrem(key: string, count: number, value: string): Promise<number>;
  lrange(key: string, start: number, stop: number): Promise<string[]>;
  llen(key: string): Promise<number>;
  ltrim(key: string, start: number, stop: number): Promise<unknown>;
  pexpire(key: string, ttlMs: number): Promise<number>;
  pipeline(): RedisPipeline;
  ping(): Promise<string>;
}

/** The two-command pipeline the rate limiter builds up, then executes at once. */
export interface RedisPipeline {
  incr(key: string): RedisPipeline;
  pttl(key: string): RedisPipeline;
  exec(): Promise<Array<[Error | null, unknown]> | null>;
}

let redis: AinosRedis | null = null;
let initialised = false;

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

/**
 * Upstash answers the same Redis commands over HTTPS. That matters for hosts
 * that only allow outbound traffic on 80/443 (GoDaddy's Node.js Hosting), where
 * the direct TCP port 6379 is blocked outright. The request body is a JSON
 * array of command arguments, e.g. ["SET","key","value","EX","300"].
 */
function createRestClient(restUrl: string, token: string): AinosRedis {
  const endpoint = restUrl.replace(/\/+$/, '');

  async function command(args: (string | number)[]): Promise<unknown> {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`redis_http_${response.status}`);
    }

    const payload = (await response.json()) as { result?: unknown; error?: string };
    if (payload.error) throw new Error(payload.error);
    return payload.result ?? null;
  }

  return {
    async get(key) {
      const value = await command(['GET', key]);
      return value == null ? null : String(value);
    },
    async set(key, value, ...args) {
      const commandArgs: (string | number)[] = ['SET', key, value];
      // Accept the ioredis form set(key, value, 'EX', seconds).
      if (args[0] === 'EX' && args[1] != null) {
        commandArgs.push('EX', String(args[1]));
      } else if (args[0] === 'PX' && args[1] != null) {
        commandArgs.push('PX', String(args[1]));
      }
      return command(commandArgs);
    },
    async setex(key, ttlSeconds, value) {
      return command(['SETEX', key, String(ttlSeconds), value]);
    },
    async del(...keys) {
      if (keys.length === 0) return 0;
      const removed = await command(['DEL', ...keys]);
      return Number(removed ?? 0);
    },
    async lpush(key, ...values) {
      const length = await command(['LPUSH', key, ...values]);
      return Number(length ?? 0);
    },
    async rpoplpush(source, destination) {
      const value = await command(['RPOPLPUSH', source, destination]);
      return value == null ? null : String(value);
    },
    async lset(key, index, value) {
      return command(['LSET', key, String(index), value]);
    },
    async lrem(key, count, value) {
      const removed = await command(['LREM', key, String(count), value]);
      return Number(removed ?? 0);
    },
    async lrange(key, start, stop) {
      const values = await command(['LRANGE', key, String(start), String(stop)]);
      return Array.isArray(values) ? values.map(String) : [];
    },
    async llen(key) {
      const length = await command(['LLEN', key]);
      return Number(length ?? 0);
    },
    async ltrim(key, start, stop) {
      return command(['LTRIM', key, String(start), String(stop)]);
    },
    async pexpire(key, ttlMs) {
      const changed = await command(['PEXPIRE', key, String(ttlMs)]);
      return Number(changed ?? 0);
    },
    pipeline() {
      // Upstash runs a batch of commands in one request at /pipeline and
      // answers with a matching array of { result } / { error } entries.
      const queued: (string | number)[][] = [];
      const chain: RedisPipeline = {
        incr(key) {
          queued.push(['INCR', key]);
          return chain;
        },
        pttl(key) {
          queued.push(['PTTL', key]);
          return chain;
        },
        async exec() {
          if (queued.length === 0) return [];
          const response = await fetch(`${endpoint}/pipeline`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(queued),
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
          });
          if (!response.ok) throw new Error(`redis_http_${response.status}`);
          const payload = (await response.json()) as Array<{ result?: unknown; error?: string }>;
          return payload.map((entry) =>
            entry.error ? [new Error(entry.error), null] : [null, entry.result ?? null]
          ) as Array<[Error | null, unknown]>;
        },
      };
      return chain;
    },
    async ping() {
      const reply = await command(['PING']);
      return String(reply ?? 'PONG');
    },
  };
}

function createTcpClient(hostname: string, token: string): AinosRedis {
  const connectionString = `rediss://default:${token}@${hostname}:6379`;

  // Only disable cert verification outside production.
  const isProduction = process.env.NODE_ENV === 'production';

  const client = new Redis(connectionString, {
    tls: isProduction ? {} : { rejectUnauthorized: false },
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 3) return null; // Stop retrying
      return Math.min(times * 200, 2000);
    },
    lazyConnect: true,
    enableAutoPipelining: true,
    maxLoadingRetryTime: 5000,
    connectTimeout: 10000,
    commandTimeout: 5000,
  });

  client.on('error', (err) => {
    console.error('Redis error:', err.message);
  });

  client.on('connect', () => {
    console.log('Redis connected');
  });

  return client as unknown as AinosRedis;
}

export function getRedis(): AinosRedis | null {
  if (initialised) return redis;
  initialised = true;

  const REDIS_URL = process.env.REDIS_URL;
  const REDIS_TOKEN = process.env.REDIS_TOKEN;

  if (!REDIS_URL || !REDIS_TOKEN) {
    console.warn('REDIS_URL or REDIS_TOKEN not set, caching disabled');
    return null;
  }

  // An https:// URL is Upstash's REST endpoint, which needs no TCP port at all.
  // Anything else (redis:// or rediss://) is a direct connection.
  if (isHttpUrl(REDIS_URL)) {
    redis = createRestClient(REDIS_URL, REDIS_TOKEN);
    return redis;
  }

  let hostname: string;
  try {
    hostname = new URL(REDIS_URL).hostname;
  } catch {
    hostname = REDIS_URL.replace(/^https?:\/\//i, '').replace(/^.*@/, '').split(':')[0];
  }

  redis = createTcpClient(hostname, REDIS_TOKEN);
  return redis;
}

// Cache helper with TTL
export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedis();
  if (!client) return null;

  try {
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
  const client = getRedis();
  if (!client) return;

  try {
    await client.setex(key, ttlSeconds, JSON.stringify(value));
  } catch {
    // Silently fail - cache is optional
  }
}

export async function cacheDelete(key: string): Promise<void> {
  const client = getRedis();
  if (!client) return;

  try {
    await client.del(key);
  } catch {
    // Silently fail
  }
}

// Cache pattern for API responses
export async function withCache<T>(
  cacheKey: string,
  fetcher: () => Promise<T>,
  ttlSeconds = 300
): Promise<T> {
  const cached = await cacheGet<T>(cacheKey);
  if (cached) return cached;

  const data = await fetcher();
  await cacheSet(cacheKey, data, ttlSeconds);
  return data;
}
