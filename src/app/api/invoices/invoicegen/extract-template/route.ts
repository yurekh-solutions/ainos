import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { analyzeMedia } from '@/lib/ai-provider';
import { extractJson } from '@/lib/finance/ai';

// InvoiceGen template input: the customer's sample invoice (PDF or image) is
// read for its DESIGN — colours, font, table columns, terms — and returned in
// the same shape the Template Designer saves, so it can be stored as the
// company's InvoiceTemplate and drive the generated invoice PDF.
//
// Order of attempts:
//   1. The self-hosted Python extractor (template-extractor/) for PDFs — exact
//      text/colour/font analysis, no AI quota used.
//   2. AI vision fallback (works for images and for PDFs when the side service
//      is down) so the feature keeps working without the side service.

const TEMPLATE_EXTRACTOR_URL = process.env.TEMPLATE_EXTRACTOR_URL || 'http://localhost:5003';
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const FONT_OPTIONS = ['Helvetica', 'Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Trebuchet MS'];

interface TemplateColumn {
  label: string;
  key: string;
  width: string;
}

// The seller letterhead printed on the sample (company name, tagline, branch
// addresses, contacts). The page saves these into the Company profile and the
// template headerText so the generated PDF carries the same letterhead.
interface Letterhead {
  companyName: string;
  tagline: string;
  addressLines: string[];
  phone: string;
  email: string;
  website: string;
  gstNumber: string;
  panNumber: string;
  state: string;
}

interface NormalizedTemplate {
  name: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  fontSize: string;
  layout: string;
  showLogo: boolean;
  logoSize: string;
  logoPosition: string;
  showQrCode: boolean;
  showBankDetails: boolean;
  showTerms: boolean;
  terms: string;
  notes: string;
  headerText: string;
  footerText: string;
  accentWidth: string;
  borderRadius: string;
  tableColumns: TemplateColumn[];
  formFields: Array<{ label: string; key: string; type: string; required: boolean; placeholder?: string; options?: string[] }>;
  headerLayout: string;
  showDocInfoTable: boolean;
  paymentTermsLayout: string;
  termsNumbering: string;
  showValidityDate: boolean;
  signatureStyle: string;
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

function hexOr(value: unknown, fallback: string): string {
  const raw = str(value);
  return HEX_COLOR.test(raw) ? raw : fallback;
}

function pickFont(value: unknown): string {
  const raw = str(value).toLowerCase();
  if (!raw) return 'Helvetica';
  if (raw.includes('times')) return 'Times New Roman';
  if (raw.includes('georgia')) return 'Georgia';
  if (raw.includes('courier') || raw.includes('mono')) return 'Courier New';
  if (raw.includes('verdana')) return 'Verdana';
  if (raw.includes('trebuchet')) return 'Trebuchet MS';
  if (raw.includes('arial')) return 'Arial';
  if (raw.includes('helvetica')) return 'Helvetica';
  if (raw.includes('serif')) return 'Times New Roman';
  return FONT_OPTIONS.includes(str(value)) ? str(value) : 'Helvetica';
}

// The PDF generator knows a fixed set of column keys (srno, description, hsn,
// qty, rate, amount); anything else prints as "-". Map printed headings onto
// those keys so an extracted table stays readable. Quantity-style headings
// like "Days / No." or "Nos" count as qty, which is how rental invoices print it.
function normalizeColumnKey(raw: string): string {
  const k = raw.toLowerCase().replace(/[^a-z]/g, '');
  if (/^(sr|sl|serial)/.test(k) || k === 'sn' || k === 'sno') return 'srNo';
  if (/desc|particular|item|product|service/.test(k)) return 'description';
  if (/hsn|sac/.test(k)) return 'hsn';
  if (/qty|quantity|days?|nos?|numbers?|units?|hours?|hrs?/.test(k)) return 'qty';
  if (/rate|price/.test(k)) return 'rate';
  if (/amount|total|value/.test(k)) return 'amount';
  return k || 'description';
}

function normalizeColumns(input: unknown): TemplateColumn[] {
  const fallback: TemplateColumn[] = [
    { label: 'Description', key: 'description', width: '40%' },
    { label: 'Qty', key: 'qty', width: '15%' },
    { label: 'Rate', key: 'rate', width: '20%' },
    { label: 'Amount', key: 'amount', width: '25%' },
  ];
  const list = Array.isArray(input) ? input : [];
  const parsed = list
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const col = entry as Record<string, unknown>;
      const label = str(col.label) || str(col.name);
      const rawKey = str(col.key);
      if (!label && !rawKey) return null;
      const key = normalizeColumnKey(rawKey || label);
      let widthNum = 0;
      if (typeof col.width === 'number') widthNum = col.width;
      else if (typeof col.width === 'string') widthNum = parseFloat(col.width.replace('%', ''));
      return { label: label || key, key, widthNum: Number.isFinite(widthNum) && widthNum > 0 ? widthNum : 0 };
    })
    .filter(Boolean) as Array<{ label: string; key: string; widthNum: number }>;

  if (!parsed.length) return fallback;

  const capped = parsed.slice(0, 8);
  const known = capped.filter((c) => c.widthNum > 0);
  const avgWidth = known.length ? known.reduce((s, c) => s + c.widthNum, 0) / known.length : 100 / capped.length;
  const weighted = capped.map((c) => ({ ...c, widthNum: c.widthNum > 0 ? c.widthNum : avgWidth }));
  const totalWidth = weighted.reduce((s, c) => s + c.widthNum, 0);

  return weighted.map((c) => ({
    label: c.label,
    key: c.key,
    width: `${Math.round((c.widthNum / totalWidth) * 1000) / 10}%`,
  }));
}

const GSTIN_RE = /^[0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][Z][A-Z0-9]{5}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

function normalizeLetterhead(raw: Record<string, unknown>): Letterhead {
  const lh = raw.letterhead && typeof raw.letterhead === 'object' ? (raw.letterhead as Record<string, unknown>) : raw;
  const addressLinesRaw = lh.addressLines;
  let addressLines: string[] = [];
  if (Array.isArray(addressLinesRaw)) {
    addressLines = addressLinesRaw.map((l) => str(l)).filter(Boolean);
  } else {
    const block = str(lh.addressBlock) || str(lh.address);
    if (block) addressLines = block.split(/\s*\|\s*|\r?\n+/).map((l) => l.trim()).filter(Boolean);
  }
  const gstRaw = (str(lh.gstNumber) || str(lh.gst) || str(raw.gstNumber) || str(raw.gst)).toUpperCase();
  const panRaw = (str(lh.panNumber) || str(lh.pan) || str(raw.panNumber) || str(raw.pan)).toUpperCase();
  return {
    companyName: str(lh.companyName) || str(raw.companyName),
    tagline: str(lh.tagline),
    addressLines: addressLines.slice(0, 6),
    phone: str(lh.phone) || str(raw.phone),
    email: str(lh.email) || str(raw.email),
    website: str(lh.website) || str(raw.website),
    gstNumber: GSTIN_RE.test(gstRaw) ? gstRaw : '',
    panNumber: PAN_RE.test(panRaw) ? panRaw : '',
    state: str(lh.state),
  };
}

// Extra letterhead lines printed under the company name on the invoice PDF:
// tagline, address lines and one contact line.
function letterheadBlock(lh: Letterhead): string {
  const contact = [
    lh.phone ? `Ph: ${lh.phone}` : '',
    lh.email,
    lh.website,
  ].filter(Boolean).join('  |  ');
  return [lh.tagline, ...lh.addressLines, contact].filter(Boolean).join('\n');
}

function normalizeTemplate(raw: Record<string, unknown>, letterhead?: Letterhead): NormalizedTemplate {
  const sections = raw.sections && typeof raw.sections === 'object' ? (raw.sections as Record<string, unknown>) : {};
  const companyName = str(raw.companyName);
  const termsText = str(raw.termsText) || str(raw.terms);
  const hasSignature = !!str(raw.signatureText) || sections.hasSignature === true;

  const formFields = Array.isArray(raw.formFields)
    ? (raw.formFields as unknown[])
        .map((entry, idx) => {
          if (!entry || typeof entry !== 'object') return null;
          const f = entry as Record<string, unknown>;
          const label = str(f.label);
          if (!label) return null;
          const type = ['text', 'date', 'select', 'number'].includes(str(f.type)) ? str(f.type) : 'text';
          const options = Array.isArray(f.options)
            ? (f.options as unknown[]).map((o) => str(o)).filter(Boolean)
            : undefined;
          return {
            label,
            key: str(f.key) || `field_${idx}`,
            type,
            required: !!f.required,
            placeholder: str(f.placeholder),
            ...(options && options.length ? { options } : {}),
          };
        })
        .filter(Boolean)
    : [];

  return {
    name: str(raw.name) || (companyName ? `${companyName} Template` : 'Customer Template'),
    primaryColor: hexOr(raw.primaryColor, '#6D28D9'),
    secondaryColor: hexOr(raw.secondaryColor, '#8B5CF6'),
    backgroundColor: hexOr(raw.backgroundColor, '#FFFFFF'),
    textColor: hexOr(raw.textColor, '#1F2937'),
    fontFamily: pickFont(raw.fontFamily),
    fontSize: 'medium',
    layout: str(raw.layout).toLowerCase().includes('modern') ? 'modern' : 'standard',
    showLogo: true,
    logoSize: 'medium',
    logoPosition: 'left',
    showQrCode: sections.hasQRCode === true,
    showBankDetails: sections.hasBankDetails !== false,
    showTerms: true,
    terms: termsText || 'Payment due within 30 days.',
    notes: '',
    // Letterhead lines from the sample (tagline, branch addresses, contacts).
    // The generated PDF prints these under the company name.
    headerText: letterhead ? letterheadBlock(letterhead) : '',
    footerText: str(raw.footerText) || 'Thank you for your business!',
    accentWidth: raw.hasAccentBar === false ? 'thin' : 'medium',
    borderRadius: 'medium',
    tableColumns: normalizeColumns(raw.tableColumns),
    formFields: formFields as NormalizedTemplate['formFields'],
    headerLayout: /side/i.test(str(raw.headerLayout)) ? 'side-by-side' : 'stacked',
    showDocInfoTable: false,
    paymentTermsLayout: 'text',
    termsNumbering: 'numbered',
    showValidityDate: false,
    signatureStyle: hasSignature ? 'detailed' : 'simple',
  };
}

const TEMPLATE_INSTRUCTION = `You are analysing a sample invoice to capture its TEMPLATE DESIGN and the seller's LETTERHEAD (not the bill data).
Return ONLY minified JSON, no markdown, in this exact shape:
{
  "name": "short template name, e.g. company name + Template",
  "letterhead": {
    "companyName": "seller company name printed at the top letterhead",
    "tagline": "tagline printed under the company name, or empty",
    "addressLines": ["each letterhead address line printed at the top, in order"],
    "phone": "phone numbers printed in the letterhead, or empty",
    "email": "email printed in the letterhead, or empty",
    "website": "website printed in the letterhead, or empty",
    "gstNumber": "seller GSTIN only if printed as the seller's own, else empty",
    "panNumber": "seller PAN only if printed as the seller's own, else empty",
    "state": "seller Indian state name such as Maharashtra or Gujarat (a state, not a city) if clearly inferable from the letterhead, else empty"
  },
  "primaryColor": "#RRGGBB main brand/heading colour, else #6D28D9",
  "secondaryColor": "#RRGGBB secondary accent colour, else #8B5CF6",
  "backgroundColor": "#RRGGBB page background, else #FFFFFF",
  "textColor": "#RRGGBB body text colour, else #1F2937",
  "fontFamily": "one of Helvetica, Arial, Georgia, Times New Roman, Courier New, Verdana, Trebuchet MS",
  "layout": "standard or modern",
  "tableColumns": [
    { "label": "column heading as printed", "key": "one of srNo, description, hsn, qty, rate, amount", "width": "width as percent of the table, number or % string" }
  ],
  "terms": "terms and conditions printed on the invoice, or empty",
  "footerText": "footer line printed at the bottom, or empty"
}
Rules: colours must be 6-digit hex; capture ONLY the seller letterhead at the top — never the buyer/consignee block's GSTIN, PAN or address; map quantity-style columns (Qty, Days, Nos, Hours) to key qty and rate-style columns (Rate, Rate Per Day, Price) to key rate; include every item-table column in left-to-right order; widths should add up to about 100; use sensible defaults when a value is not visible.`;

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'Upload the customer invoice template first' }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: 'File is too large — the limit is 10 MB' }, { status: 413 });
    }

    const fileName = (file.name || '').toLowerCase();
    const isPdf = file.type === 'application/pdf' || fileName.endsWith('.pdf');
    const isImage = (file.type || '').startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(fileName);
    if (!isPdf && !isImage) {
      return NextResponse.json({ error: 'Upload the sample invoice as a PDF or image' }, { status: 400 });
    }

    // 1) Self-hosted PDF extractor (exact layout analysis, no AI quota).
    if (isPdf) {
      try {
        const forward = new FormData();
        forward.append('file', file, file.name || 'template.pdf');
        const res = await fetch(`${TEMPLATE_EXTRACTOR_URL}/api/v1/extract`, {
          method: 'POST',
          body: forward,
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.template && typeof data.template === 'object') {
            const rawTemplate = data.template as Record<string, unknown>;
            const letterhead = normalizeLetterhead(rawTemplate);
            return NextResponse.json({
              success: true,
              template: normalizeTemplate(rawTemplate, letterhead),
              letterhead,
              source: 'pdf-extractor',
            });
          }
        }
      } catch (err) {
        console.warn('Template extractor service unavailable, falling back to AI vision:', err instanceof Error ? err.message : err);
      }
    }

    // 2) AI vision fallback (image, or PDF read natively by the vision model).
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = isPdf ? 'application/pdf' : (file.type || 'image/jpeg');
    const dataUrl = `data:${mime};base64,${bytes.toString('base64')}`;

    const analysis = await analyzeMedia(dataUrl, TEMPLATE_INSTRUCTION);
    if (!analysis) {
      return NextResponse.json({ error: 'Template reading is unavailable right now — please try again' }, { status: 503 });
    }

    const parsed = extractJson<Record<string, unknown>>(analysis);
    if (!parsed) {
      return NextResponse.json({ error: 'Could not read the template — try a clearer PDF or photo' }, { status: 422 });
    }

    const letterhead = normalizeLetterhead(parsed);
    return NextResponse.json({
      success: true,
      template: normalizeTemplate(parsed, letterhead),
      letterhead,
      source: 'ai',
    });
  } catch (error) {
    console.error('InvoiceGen template extraction error:', error);
    const message = error instanceof Error ? error.message : 'Failed to read the template';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
