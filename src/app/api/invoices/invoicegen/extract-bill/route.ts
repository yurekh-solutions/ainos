import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { analyzeMedia } from '@/lib/ai-provider';
import { extractJson, nearestGstRate } from '@/lib/finance/ai';

// InvoiceGen raw-bill input: a photo or PDF page of a rough bill is read by
// the vision provider and returned as customer details + draft line items,
// which the page shows as editable fields before generating the invoice.
// The client always sends an image data URL (PDFs are rendered to an image in
// the browser), so every vision provider in the chain can read it.

const RAW_BILL_INSTRUCTION = `You are reading a raw or rough bill so it can be turned into a clean GST tax invoice.
Return ONLY minified JSON in exactly this shape (no markdown):
{
  "customerName": "the party to be billed (buyer/customer) name, or empty if not shown",
  "customerGst": "buyer GSTIN if visible, else empty",
  "customerPhone": "buyer phone if visible, else empty",
  "customerEmail": "buyer email if visible, else empty",
  "customerAddress": "buyer address if visible, else empty",
  "customerState": "buyer state name if visible, else empty",
  "invoiceDate": "YYYY-MM-DD if a date is visible, else empty",
  "notes": "any remark, payment term or note visible, else empty",
  "items": [
    { "productName": "main item name on the first line", "description": "the smaller second line under the item (dates, sub-notes), or empty", "hsnCode": "HSN/SAC if visible else empty", "quantity": 1, "price": 0, "amount": 0, "gstRate": 0 }
  ]
}
Rules: price is the per-unit taxable rate as a number (no currency symbol, strip labels like 5000/-); quantity is the number printed in the qty / days / nos column; amount is the row total printed in the Amount column as a number (strip labels like 10000/-), or 0 if the bill has no Amount column; the printed Amount is the truth for each row — when it differs from quantity × price (for example 2 days × 2 units = 4 unit-days), still return quantity and price exactly as printed and put the printed row total in amount; dates printed as DD.MM.YYYY are day-month-year; gstRate must be one of 0, 3, 5, 12, 18, 28 — use the rate printed on the bill when a GST/tax column or breakup exists, and use 0 for every item when the bill has no tax column (total is just the sum of amounts); if the bill only lists items with no buyer details, leave the customer fields empty.`;

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user?.companyId) {
      return NextResponse.json({ error: 'No company' }, { status: 401 });
    }

    const { imageBase64 } = await req.json();
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json({ error: 'Upload a photo or PDF of the raw bill' }, { status: 400 });
    }

    const analysis = await analyzeMedia(imageBase64, RAW_BILL_INSTRUCTION);
    if (!analysis) {
      return NextResponse.json({ error: 'AI bill reading is unavailable right now — please enter the details manually' }, { status: 503 });
    }

    const parsed = extractJson<Record<string, unknown>>(analysis);
    if (!parsed) {
      return NextResponse.json({ error: 'Could not read the bill — try a clearer photo' }, { status: 422 });
    }

    interface BillItem {
      productName: string;
      description: string;
      hsnCode: string;
      quantity: number;
      price: number;
      amount: number;
      gstRate: number;
    }
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    const items = rawItems
      .map((entry: unknown): BillItem | null => {
        if (!entry || typeof entry !== 'object') return null;
        const it = entry as Record<string, unknown>;
        const productName = str(it.productName) || str(it.description);
        const price = Number(it.price);
        const amount = Number(it.amount);
        return {
          productName,
          description: str(it.description),
          hsnCode: str(it.hsnCode),
          quantity: Number(it.quantity) > 0 ? Number(it.quantity) : 1,
          price: Number.isFinite(price) && price > 0 ? price : 0,
          // Printed row total from the bill's Amount column (0 when absent).
          amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
          gstRate: nearestGstRate(it.gstRate),
        };
      })
      .filter((it): it is BillItem => !!it && (it.price > 0 || !!it.productName));

    const invoiceDate = str(parsed.invoiceDate);
    return NextResponse.json({
      customerName: str(parsed.customerName),
      customerGst: str(parsed.customerGst).toUpperCase(),
      customerPhone: str(parsed.customerPhone),
      customerEmail: str(parsed.customerEmail),
      customerAddress: str(parsed.customerAddress),
      customerState: str(parsed.customerState),
      invoiceDate: /^\d{4}-\d{2}-\d{2}$/.test(invoiceDate) ? invoiceDate : '',
      notes: str(parsed.notes),
      items,
    });
  } catch (error) {
    console.error('InvoiceGen raw-bill reading error:', error);
    const message = error instanceof Error ? error.message : 'Failed to read the bill';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
