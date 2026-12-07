import crypto from 'crypto'

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || ''
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || ''
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || ''

export interface RazorpayOrder {
  id: string
  amount: number
  currency: string
  receipt: string
}

export async function createOrder(amountMinor: number, receipt: string, currency = 'INR'): Promise<RazorpayOrder> {
  // Razorpay declines orders below 100 paise — catch it before the API call.
  if (!Number.isFinite(amountMinor) || Math.round(amountMinor) < 100) {
    throw new Error('Razorpay order amount must be at least 100 paise')
  }
  // Razorpay caps receipts at 56 characters. UUID company ids push the builder
  // receipts past that, so clamp centrally — keep the leading label and the
  // trailing timestamp, which carry the reconciliation information.
  const safeReceipt = receipt.length <= 56 ? receipt : `${receipt.slice(0, 40)}${receipt.slice(-16)}`
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Basic ${Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64')}`
    },
    body: JSON.stringify({
      amount: Math.round(amountMinor),
      currency,
      receipt: safeReceipt,
      payment_capture: 1
    })
  })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Razorpay rejected the API keys — check RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET')
    }
    const error = await response.json().catch(() => ({ error: 'Failed to create order' }))
    throw new Error(error.error?.description || 'Failed to create Razorpay order')
  }

  return response.json()
}

export function verifyPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  // Fail closed: an empty key would let anyone forge a signature.
  if (!RAZORPAY_KEY_SECRET || !razorpaySignature) return false
  const body = `${razorpayOrderId}|${razorpayPaymentId}`
  const expectedSignature = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex')
  return timingSafeEqual(expectedSignature, razorpaySignature)
}

export function verifyWebhookSignature(body: string, signature: string): boolean {
  if (!RAZORPAY_WEBHOOK_SECRET || !signature) return false
  const expectedSignature = crypto
    .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
    .update(body)
    .digest('hex')
  return timingSafeEqual(expectedSignature, signature)
}

function timingSafeEqual(expected: string, received: string): boolean {
  const a = Buffer.from(expected)
  const b = Buffer.from(received)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

/** Both keys are required before a checkout can be created. */
export const isRazorpayConfigured = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET)

export const CREDIT_PACKS = [
  { credits: 100, price: 1.50, label: 'Mini Pack', currency: 'USD' },
  { credits: 500, price: 5.00, label: 'Starter Pack', currency: 'USD' },
  { credits: 2000, price: 15.00, label: 'Pro Pack', popular: true, currency: 'USD' },
  { credits: 5000, price: 35.00, label: 'Business Pack', currency: 'USD' },
  { credits: 10000, price: 60.00, label: 'Enterprise Pack', currency: 'USD' }
]

/**
 * The catalogue is priced in USD for display, but Razorpay is charged in INR.
 * Without this conversion a $1.50 pack is charged as Rs.1.50 (150 paise).
 */
export const USD_INR_RATE = Number(process.env.USD_INR_RATE || 88)

/** Amount actually charged for a pack, in paise, rounded to a whole rupee. */
export function packAmountMinor(pack: { price: number }): number {
  return Math.round(pack.price * USD_INR_RATE) * 100
}
