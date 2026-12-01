import { PrismaClient, Prisma } from '@prisma/client'
import { PrismaNeon } from '@prisma/adapter-neon'
import { Pool, neonConfig } from '@neondatabase/serverless'
import ws from 'ws'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Aiven's smaller Postgres plans cap max_connections low. Prisma's default pool
// size is (physical CPU cores × 2 + 1), which on a shared Render container can
// open more connections than the database allows — exhausting the slots and
// silently failing writes such as blog generation. Cap the pool and let queries
// wait for a free connection instead of erroring. Skip if the URL already sets it.
function withPoolLimit(url: string | undefined): string | undefined {
  if (!url) return url
  if (/connection_limit=/i.test(url)) return url
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}connection_limit=5&pool_timeout=30`
}

/**
 * Prisma's own proxy. The client talks HTTPS on 443 to Prisma's network, and
 * Prisma reaches the database on the port the host blocks. This is the one way
 * to keep a database on a non-443 port while the app sits behind a host that
 * only allows 80/443. Activated purely by the connection string scheme.
 */
function isAccelerateUrl(url: string | undefined): boolean {
  return Boolean(url) && /^prisma(\+postgres)?:\/\//i.test(url as string)
}

/**
 * Neon can be reached two ways: the normal Postgres port (5432) or its own
 * driver over port 443. Locked-down hosts — GoDaddy's Node.js Hosting allows
 * outbound traffic only on 80/443 — cannot open 5432 at all, so those hosts
 * must use the 443 transport. Anything else (local dev, a VPS, Render) keeps
 * the ordinary direct connection.
 *
 * Override with DB_DRIVER: "neon" forces the 443 transport, "direct" forces the
 * ordinary one. Otherwise it is detected from the hostname.
 */
function usesNeonTransport(url: string | undefined): boolean {
  if (!url) return false
  if (process.env.DB_DRIVER === 'neon') return true
  if (process.env.DB_DRIVER === 'direct') return false
  try {
    return /(^|\.)neon\.(tech|build)$/i.test(new URL(url).hostname)
  } catch {
    return false
  }
}

/**
 * The Neon driver handles TLS itself, and libpq-only options such as
 * channel_binding mean nothing to it. Keep the connection string to what the
 * driver understands so a URL copied from the Neon console works verbatim.
 */
function forNeonDriver(url: string): string {
  try {
    const parsed = new URL(url)
    for (const key of ['sslmode', 'channel_binding', 'connection_limit', 'pool_timeout']) {
      parsed.searchParams.delete(key)
    }
    parsed.search = parsed.searchParams.toString()
    return parsed.toString()
  } catch {
    return url
  }
}

function createClient(): PrismaClient {
  const url = process.env.DATABASE_URL

  if (url && isAccelerateUrl(url)) {
    // Pass the prisma:// string through untouched: appending pool parameters
    // would corrupt it, and the proxy does its own connection pooling.
    return new PrismaClient({ datasources: { db: { url } } })
  }

  if (url && usesNeonTransport(url)) {
    neonConfig.webSocketConstructor = ws
    // A session-based pool is required, not Neon's HTTP driver: the app takes
    // interactive transactions and pg_advisory_xact_lock, and both need a
    // connection that stays open for the whole transaction.
    //
    // PrismaNeon's constructor is version-specific: 6.0.0 takes a Pool instance,
    // and only later 6.x releases take a PoolConfig object. The adapter is pinned
    // to an exact version in package.json for this reason — changing it without
    // changing this call breaks the build on whichever side is not upgraded.
    const pool = new Pool({ connectionString: forNeonDriver(url), max: 5 })
    return new PrismaClient({ adapter: new PrismaNeon(pool) })
  }

  const dbUrl = withPoolLimit(url)
  const options: Prisma.PrismaClientOptions = dbUrl
    ? { datasources: { db: { url: dbUrl } } }
    : {}

  return new PrismaClient(options)
}

export const prisma =
  globalForPrisma.prisma ??
  createClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
