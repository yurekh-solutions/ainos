import crypto from 'crypto';
import { SITE_URL } from './seo';

/**
 * PayU India — the international/backup rail.
 *
 * Razorpay stays the India rail and Stripe serves international once invited;
 * PayU rides between them as the card option that accepts Indian-registered
 * businesses without an invite wall. Everything here is dormant until
 * PAYU_MERCHANT_KEY and PAYU_MERCHANT_SALT exist, and GET /api/billing reports
 * the dormant state in `gateways.payu` so the UI never offers a dead rail.
 *
 * PayU is a redirect gateway, not a modal: the browser form-POSTs the intent
 * fields to the _payment endpoint, PayU collects the money, then POSTs the
 * result back to surl/furl. Integrity comes from SHA-512 hashes over the
 * field sequences documented at docs.payu.in ("Generate Hash" and
 * "Handling the redirect URLs") — both formulas live here and fail closed.
 */

const PAYU_MERCHANT_KEY = process.env.PAYU_MERCHANT_KEY || '';
const PAYU_MERCHANT_SALT = process.env.PAYU_MERCHANT_SALT || '';

export const isPayuConfigured = Boolean(PAYU_MERCHANT_KEY && PAYU_MERCHANT_SALT);

/** Test sandbox collects money on test.payu.in; anything else goes live. */
export const PAYU_ACTION_URL =
  process.env.PAYU_MODE === 'live'
    ? 'https://secure.payu.in/_payment'
    : 'https://test.payu.in/_payment';

/** PayU posts the outcome here from its own servers, then bounces the buyer. */
export const PAYU_CALLBACK_URL = `${SITE_URL}/api/billing/payu/callback`;

/** The one-off families PayU can charge. AINOS One stays bank-transfer/Stripe. */
export type PayuKind = 'credits' | 'tools' | 'workspaces';

export function sha512Hex(value: string): string {
  return crypto.createHash('sha512').update(value).digest('hex');
}

/** Merchant-side transaction id — 40 chars of alphanumerics, PayU-safe. */
export function newPayuTxnId(): string {
  return `py${Date.now().toString(36)}${crypto.randomBytes(5).toString('hex')}`;
}

/** Constant-time hex comparison; never short-circuits on the first byte. */
export function payuHashesMatch(expected: string, received: string): boolean {
  if (!expected || !received || expected.length !== received.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(received, 'utf8'));
}

export interface PayuRequestFields {
  txnid: string;
  /** Rupees with exactly two decimals, e.g. "1299.00" — PayU rejects bare ints. */
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone?: string;
  /** udf1 carries the checkout kind so the callback knows what to settle. */
  udf1?: string;
}

/**
 * Request hash — docs.payu.in "Generate Hash": exactly 5 UDF positions between
 * email and the 6 fixed empty positions, then the salt:
 *   sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
 */
export function payuRequestHash(fields: PayuRequestFields): string {
  const base = [
    PAYU_MERCHANT_KEY,
    fields.txnid,
    fields.amount,
    fields.productinfo,
    fields.firstname,
    fields.email,
    fields.udf1 || '',
    '',
    '',
    '',
    '',
  ].join('|');
  return sha512Hex(`${base}||||||${PAYU_MERCHANT_SALT}`);
}

/**
 * Response ("reverse") hash — docs.payu.in "Handling the redirect URLs": the
 * sequence reverses, UDF order flips, and splitInfo plus five reserved fields
 * stay empty because no split payments or extra charges are used:
 *   sha512(SALT|status|splitInfo||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
 */
export function payuResponseHash(input: {
  status: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
  email?: string;
  firstname?: string;
  productinfo?: string;
  amount?: string;
  txnid: string;
}): string {
  const parts = [
    PAYU_MERCHANT_SALT,
    input.status,
    '',
    '',
    '',
    '',
    '',
    input.udf5 || '',
    input.udf4 || '',
    input.udf3 || '',
    input.udf2 || '',
    input.udf1 || '',
    input.email || '',
    input.firstname || '',
    input.productinfo || '',
    input.amount || '',
    input.txnid,
    PAYU_MERCHANT_KEY,
  ];
  return sha512Hex(parts.join('|'));
}

/** The exact hidden fields the browser form-POSTs to PAYU_ACTION_URL. */
export interface PayuIntent {
  action: string;
  fields: Record<string, string>;
}

export function buildPayuIntent(
  fields: PayuRequestFields & { udf1: string }
): PayuIntent {
  const posted: Record<string, string> = {
    key: PAYU_MERCHANT_KEY,
    txnid: fields.txnid,
    amount: fields.amount,
    productinfo: fields.productinfo,
    firstname: fields.firstname,
    email: fields.email,
    surl: PAYU_CALLBACK_URL,
    furl: PAYU_CALLBACK_URL,
    udf1: fields.udf1,
  };
  if (fields.phone) posted.phone = fields.phone;
  posted.hash = payuRequestHash(fields);
  return { action: PAYU_ACTION_URL, fields: posted };
}
