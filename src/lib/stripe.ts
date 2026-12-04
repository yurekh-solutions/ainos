import crypto from 'crypto'

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || ''
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || ''
const STRIPE_API = 'https://api.stripe.com/v1'

export interface StripeCheckoutSession {
  id: string
  url: string | null
  mode: string
  status: string
  payment_status: string
  payment_intent: string | null
  subscription: string | null
  amount_total: number | null
  currency: string | null
  metadata: Record<string, string> | null
}

export interface StripeSubscription {
  id: string
  metadata: Record<string, string> | null
}

/**
 * Minimal fetch client for Stripe Checkout — the same no-SDK approach the
 * Razorpay lib uses. Stripe's REST API accepts form-encoded bodies only
 * (JSON is rejected), so params travel as URLSearchParams with bracket keys
 * like `line_items[0][price_data][currency]`.
 */
async function stripeRequest(path: string, params?: Record<string, string>): Promise<Record<string, unknown>> {
  const response = await fetch(`${STRIPE_API}${path}`, {
    method: params ? 'POST' : 'GET',
    headers: {
      'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
      ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: params ? new URLSearchParams(params).toString() : undefined,
  })

  const json = await response.json().catch(() => null) as
    | (Record<string, unknown> & { error?: { message?: string } })
    | null

  if (!response.ok) {
    throw new Error(json?.error?.message || 'Stripe request failed')
  }
  if (!json) {
    // A 2xx with an unparsable body is still a failure — fail loudly here so
    // callers can rely on a non-null session object.
    throw new Error('Stripe request failed')
  }
  return json
}

export async function createCheckoutSession(params: Record<string, string>): Promise<StripeCheckoutSession> {
  return stripeRequest('/checkout/sessions', params) as unknown as Promise<StripeCheckoutSession>
}

export async function retrieveCheckoutSession(id: string): Promise<StripeCheckoutSession> {
  return stripeRequest(`/checkout/sessions/${encodeURIComponent(id)}`) as unknown as Promise<StripeCheckoutSession>
}

export async function retrieveSubscription(id: string): Promise<StripeSubscription> {
  return stripeRequest(`/subscriptions/${encodeURIComponent(id)}`) as unknown as Promise<StripeSubscription>
}

/**
 * Verifies the `stripe-signature` header (v1 scheme): HMAC-SHA256 over
 * `${timestamp}.${payload}` with the webhook secret, compared in constant
 * time. Fail closed — an empty secret or missing header rejects everything.
 * A 10-minute timestamp tolerance keeps retries alive through minor host
 * clock skew.
 */
export function verifyWebhookSignature(payload: string, header: string): boolean {
  if (!STRIPE_WEBHOOK_SECRET || !header) return false

  const parts = header.split(',').map((piece) => piece.split('=', 2))
  const timestamp = parts.find(([key]) => key === 't')?.[1]
  const signatures = parts.filter(([key]) => key === 'v1').map(([, value]) => value)
  if (!timestamp || signatures.length === 0) return false
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 600) return false

  const expected = crypto
    .createHmac('sha256', STRIPE_WEBHOOK_SECRET)
    .update(`${timestamp}.${payload}`)
    .digest('hex')

  return signatures.some((signature) => {
    const a = Buffer.from(expected)
    const b = Buffer.from(signature)
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  })
}

/** The key alone is enough for Checkout Sessions — the browser verify call settles those. */
export const isStripeConfigured = Boolean(STRIPE_SECRET_KEY)

/** AINOS One card subscriptions settle only on invoice.paid, so the webhook secret is required too. */
export const isStripeWebhookConfigured = Boolean(STRIPE_SECRET_KEY && STRIPE_WEBHOOK_SECRET)
