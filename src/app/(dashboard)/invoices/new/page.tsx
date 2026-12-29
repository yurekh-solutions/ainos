'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft, Plus, Trash2, Save, FileText, Building2, Loader2, ScanLine, Upload,
  CheckCircle2, IndianRupee, User, Palette, LayoutGrid, ListChecks,
} from 'lucide-react';
import { computeGstSplit, GST_STATE_CODES } from '@/lib/finance/gst';
import { decideSupply, type SupplyChoice } from '@/lib/finance/supply';
import { useToast } from '@/lib/toast';

// Keep this in sync with the installed pdfjs-dist version (see package.json).
const PDFJS_VERSION = '6.4.299';
const GST_RATES = [0, 3, 5, 12, 18, 28];
const STATE_OPTIONS = Object.entries(GST_STATE_CODES).filter(([, label]) => !/\(old\)/i.test(label));

interface Company {
  name: string;
  gstNumber?: string;
  state?: string;
}

interface InvoiceItem {
  id: string;
  productName: string;
  hsnCode: string;
  quantity: string;
  price: string;
  /** Row total printed on the raw bill's Amount column, when it differs from qty × rate. Empty = compute. */
  amount?: string;
  gstRate: string;
}

interface ExtractedTemplate {
  name: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  layout: string;
  terms: string;
  tableColumns: Array<{ label: string; key: string; width: string }>;
  footerText?: string;
}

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

const emptyItem = (id: string): InvoiceItem => ({
  id, productName: '', hsnCode: '', quantity: '1', price: '', gstRate: '18',
});

// Reads a photo or the first page of a PDF into a JPEG data URL the AI vision
// endpoint can read. Images are scaled down so a large phone photo still fits.
async function fileToBillImage(file: File): Promise<string> {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (isPdf) {
    const pdfjs = await import('pdfjs-dist');
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
    }
    const data = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data }).promise;
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(2.2, 2000 / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not read the PDF');
    await page.render({ canvas, viewport }).promise;
    page.cleanup();
    return canvas.toDataURL('image/jpeg', 0.85);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the file'));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load the image'));
    image.src = dataUrl;
  });
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) return dataUrl;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export default function InvoiceGenPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [company, setCompany] = useState<Company | null>(null);
  const [companyLoaded, setCompanyLoaded] = useState(false);

  // Step 1 — sample invoice (template + letterhead)
  const templateInputRef = useRef<HTMLInputElement>(null);
  const [templateBusy, setTemplateBusy] = useState(false);
  const [templateError, setTemplateError] = useState('');
  const [templateFileName, setTemplateFileName] = useState('');
  const [savedTemplate, setSavedTemplate] = useState<ExtractedTemplate | null>(null);
  const [savedLetterhead, setSavedLetterhead] = useState<Letterhead | null>(null);
  const [skipTemplate, setSkipTemplate] = useState(false);
  const [templateUploadOpen, setTemplateUploadOpen] = useState(true);

  // Step 2 — raw bill + invoice details
  const billInputRef = useRef<HTMLInputElement>(null);
  const [billBusy, setBillBusy] = useState(false);
  const [billError, setBillError] = useState('');
  const [billFileName, setBillFileName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerGst, setCustomerGst] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerState, setCustomerState] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([emptyItem('1')]);

  // Step 3 — GST / supply options
  const [billingType, setBillingType] = useState<'gst' | 'non-gst' | 'mrp'>('gst');
  const [placeOfSupply, setPlaceOfSupply] = useState('');
  const [supplyOverride, setSupplyOverride] = useState<SupplyChoice | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    fetch('/api/company')
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => { if (c) setCompany(c); })
      .catch(() => {})
      .finally(() => setCompanyLoaded(true));
  }, []);

  // If a design is already saved on the profile, reuse it right away so repeat
  // users skip Step 1 and go straight to the bill.
  useEffect(() => {
    fetch('/api/invoice-templates')
      .then((r) => (r.ok ? r.json() : []))
      .then((list: Array<Record<string, unknown>>) => {
        const arr = Array.isArray(list) ? list : [];
        const def = arr.find((t) => t.isDefault) || arr[0];
        if (!def) { setTemplateUploadOpen(true); return; }
        const cols = Array.isArray(def.tableColumns)
          ? (def.tableColumns as Array<Record<string, unknown>>)
              .filter((c) => c && typeof c === 'object' && c.label)
              .map((c) => ({ label: String(c.label), key: String(c.key || ''), width: String(c.width || '') }))
          : [];
        setSavedTemplate({
          name: String(def.name || 'Saved design'),
          primaryColor: String(def.primaryColor || '#6D28D9'),
          secondaryColor: String(def.secondaryColor || '#8B5CF6'),
          backgroundColor: String(def.backgroundColor || '#FFFFFF'),
          textColor: String(def.textColor || '#1F2937'),
          fontFamily: String(def.fontFamily || 'Helvetica'),
          layout: String(def.layout || 'standard'),
          terms: String(def.terms || ''),
          tableColumns: cols,
          footerText: def.footerText ? String(def.footerText) : undefined,
        });
        setTemplateUploadOpen(false);
      })
      .catch(() => setTemplateUploadOpen(true));
  }, []);

  // Prefill when opened from CRM contacts ("?client=Name") or from a quote
  // conversion ("?quoteId=...&client=...&amount=...").
  useEffect(() => {
    const quoteId = searchParams.get('quoteId');
    const clientName = searchParams.get('client');
    if (quoteId) {
      fetch('/api/quotes')
        .then((r) => r.json())
        .then((quotes: Array<{ id: string; clientName: string; items?: Array<{ description?: string; quantity?: number; rate?: number }>; notes?: string }>) => {
          const quote = Array.isArray(quotes) ? quotes.find((q) => q.id === quoteId) : undefined;
          if (!quote) { if (clientName) setCustomerName(clientName); return; }
          setCustomerName(quote.clientName || clientName || '');
          if (quote.notes) setNotes(quote.notes);
          const quoteItems: InvoiceItem[] = (quote.items || []).map((it, idx) => ({
            id: `quote-${Date.now()}-${idx}`,
            productName: String(it.description || ''),
            hsnCode: '',
            quantity: String(it.quantity ?? 1),
            price: String(it.rate ?? ''),
            gstRate: '18',
          }));
          if (quoteItems.length) setItems(quoteItems);
        })
        .catch(() => { if (clientName) setCustomerName(clientName); });
    } else if (clientName) {
      setCustomerName(clientName);
    }
  }, [searchParams]);

  const inputStyle = {
    background: 'hsl(var(--card-bg))',
    border: '1px solid hsl(var(--border) / 0.5)',
    color: 'hsl(var(--foreground))',
  };

  // Copies the letterhead read from the sample (company name, tagline, branch
  // addresses, contacts) into the Company profile so the invoice PDF carries
  // it. Only filled, valid fields are sent; a failure here does not undo the
  // template save.
  const saveLetterheadToCompany = async (lh: Letterhead): Promise<boolean> => {
    const payload: Record<string, string> = {};
    if (lh.companyName) payload.name = lh.companyName;
    if (lh.addressLines.length) payload.address = lh.addressLines.join(', ').slice(0, 400);
    if (lh.phone) payload.phone = lh.phone;
    if (lh.email) payload.email = lh.email;
    if (lh.website) payload.website = lh.website;
    if (lh.state) payload.state = lh.state;
    if (lh.gstNumber) payload.gstNumber = lh.gstNumber;
    if (lh.panNumber) payload.panNumber = lh.panNumber;
    if (!Object.keys(payload).length) return false;
    try {
      const res = await fetch('/api/company', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return false;
      const updated = await res.json();
      if (updated?.name) setCompany(updated);
      return true;
    } catch {
      return false;
    }
  };

  const handleTemplateFile = async (file: File) => {
    setTemplateError('');
    if (file.size > 10 * 1024 * 1024) {
      setTemplateError('File is too large — the limit is 10 MB');
      return;
    }
    setTemplateFileName(file.name);
    setTemplateBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/invoices/invoicegen/extract-template', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.template) throw new Error(data.error || 'Could not read the invoice template');
      const template = data.template as ExtractedTemplate;
      // Persist as the default template so the generated invoice PDF follows
      // the uploaded design (the PDF generator reads the default template).
      const saveRes = await fetch('/api/invoice-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...template, isDefault: true }),
      });
      if (!saveRes.ok) {
        const saveData = await saveRes.json().catch(() => ({}));
        throw new Error(saveData.error || 'The template was read but could not be saved');
      }
      setSavedTemplate(template);
      setTemplateUploadOpen(false);
      const lh = (data.letterhead as Letterhead | undefined) || null;
      setSavedLetterhead(lh);
      const letterheadSaved = lh ? await saveLetterheadToCompany(lh) : false;
      toast.success(
        letterheadSaved
          ? `Template "${template.name}" and letterhead saved`
          : `Template "${template.name}" saved and set as default`,
      );
    } catch (err) {
      setTemplateError(err instanceof Error ? err.message : 'Could not read the invoice template');
    } finally {
      setTemplateBusy(false);
      if (templateInputRef.current) templateInputRef.current.value = '';
    }
  };

  const handleBillFile = async (file: File) => {
    setBillError('');
    if (file.size > 15 * 1024 * 1024) {
      setBillError('File is too large — the limit is 15 MB');
      return;
    }
    setBillFileName(file.name);
    setBillBusy(true);
    try {
      const imageBase64 = await fileToBillImage(file);
      const res = await fetch('/api/invoices/invoicegen/extract-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not read the bill');

      if (data.customerName) setCustomerName(data.customerName);
      if (data.customerGst) setCustomerGst(data.customerGst);
      if (data.customerPhone) setCustomerPhone(data.customerPhone);
      if (data.customerEmail) setCustomerEmail(data.customerEmail);
      if (data.customerAddress) setCustomerAddress(data.customerAddress);
      if (data.customerState) setCustomerState(data.customerState);
      if (data.invoiceDate) setInvoiceDate(data.invoiceDate);
      if (data.notes) setNotes(data.notes);

      const readItems: InvoiceItem[] = (data.items || []).map(
        (it: { productName?: string; description?: string; hsnCode?: string; quantity?: number; price?: number; amount?: number; gstRate?: number }, idx: number) => ({
          id: `bill-${Date.now()}-${idx}`,
          // Keep the second line printed under the item (dates, sub-notes)
          // together with its name so the generated invoice shows it too.
          productName: [String(it.productName || ''), String(it.description || '')].map((s) => s.trim()).filter(Boolean).join(' '),
          hsnCode: String(it.hsnCode || ''),
          quantity: String(it.quantity ?? 1),
          price: it.price ? String(it.price) : '',
          // Keep the printed row total so the invoice total matches the bill
          // even when the bill's qty × rate does not equal its Amount column.
          amount: Number(it.amount) > 0 ? String(it.amount) : '',
          gstRate: String(it.gstRate ?? 0),
        }),
      );
      if (readItems.length) {
        setItems(readItems);
        // A bill with no tax column is a plain (non-GST) bill — keep its total
        // as printed instead of adding tax.
        const hasTax = readItems.some((i) => parseFloat(i.gstRate) > 0);
        setBillingType(hasTax ? 'gst' : 'non-gst');
      }
      setSupplyOverride(null);
      toast.success('Raw bill read — check the details below');
    } catch (err) {
      setBillError(err instanceof Error ? err.message : 'Could not read the bill');
    } finally {
      setBillBusy(false);
      if (billInputRef.current) billInputRef.current.value = '';
    }
  };

  const addItem = () => setItems((prev) => [...prev, emptyItem(`item-${Date.now()}`)]);
  const updateItem = (id: string, field: keyof InvoiceItem, value: string) =>
    setItems((prev) => prev.map((i) => {
      if (i.id !== id) return i;
      // Editing qty or rate means the user wants the usual qty × rate amount,
      // so any printed-bill amount override is dropped.
      if (field === 'quantity' || field === 'price') return { ...i, [field]: value, amount: '' };
      return { ...i, [field]: value };
    }));
  const removeItem = (id: string) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev));

  // Taxable value of one line: the printed bill amount when present, else qty × rate.
  const lineBase = (item: InvoiceItem) => {
    const printed = parseFloat(item.amount || '') || 0;
    if (printed > 0) return printed;
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.price) || 0;
    return qty * price;
  };

  // Totals — same rules the invoice API stores (tax on each line's taxable value).
  const subtotal = items.reduce((sum, item) => sum + lineBase(item), 0);

  const taxTotal = items.reduce((sum, item) => {
    if (billingType === 'non-gst') return sum;
    const rate = parseFloat(item.gstRate) || 0;
    return sum + (lineBase(item) * rate) / 100;
  }, 0);

  const totalAmount = subtotal + taxTotal;

  // The split is decided by the GST numbers on the page; a manual change is
  // shown as such and can be reset to the GSTIN-based decision.
  const supply = useMemo(() => decideSupply({
    companyGst: company?.gstNumber,
    companyState: company?.state,
    customerGst,
    customerState,
    placeOfSupply,
  }), [company, customerGst, customerState, placeOfSupply]);

  const supplyType: SupplyChoice = supplyOverride ?? supply.supplyType;
  const utIntra = supplyType === 'intra' && supply.sellerIsUt;
  const split = computeGstSplit(taxTotal, 100, { supplyType, sellerStateCode: supply.sellerCode });
  const { cgst, sgst, utgst, igst } = split;
  const isGst = billingType === 'gst';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const cleanItems = items
      .map((item) => ({
        productName: item.productName.trim(),
        hsnCode: item.hsnCode.trim(),
        quantity: parseFloat(item.quantity) || 0,
        price: parseFloat(item.price) || 0,
        amount: parseFloat(item.amount || '') || 0,
        gstRate: parseFloat(item.gstRate) || 0,
      }))
      .filter((item) => item.productName || item.price > 0);

    if (!customerName.trim()) { setSubmitError('Add the customer name'); return; }
    if (!cleanItems.length) { setSubmitError('Add at least one item to the invoice'); return; }
    if (!company?.name) { setSubmitError('Set up your Company Profile first'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          customerAddress: customerAddress.trim(),
          customerGst: customerGst.trim(),
          customerState: customerState.trim(),
          items: cleanItems.map((item) => ({
            ...item,
            description: item.productName,
            costPrice: 0,
          })),
          supplyType,
          placeOfSupply: supply.posCode || undefined,
          billingType,
          invoiceDate: invoiceDate || undefined,
          notes: notes.trim() || undefined,
          status: 'draft',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not generate the invoice');
      toast.success(`Invoice ${data.invoiceNumber || ''} generated`.replace(/\s+/g, ' ').trim());
      router.push('/invoices');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not generate the invoice');
    } finally {
      setSubmitting(false);
    }
  };

  // Show one step at a time: the bill step appears once a template is saved
  // (or skipped), and the total step appears once a bill is uploaded or the
  // customer name is typed by hand.
  const step2Unlocked = skipTemplate || !!savedTemplate;
  const step3Unlocked = step2Unlocked && (!!billFileName || !!customerName.trim());

  const stepBadge = (n: number) => (
    <span className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0" style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}>{n}</span>
  );

  const savedContact = savedLetterhead
    ? [savedLetterhead.phone, savedLetterhead.email, savedLetterhead.website].filter(Boolean).join(' · ')
    : '';

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 lg:p-8" style={{ background: 'var(--page-gradient)' }}>
      <div className="max-w-3xl mx-auto">
        <Link href="/invoices" className="inline-flex items-center gap-2 text-sm mb-4 hover:opacity-80" style={{ color: 'hsl(var(--muted-foreground))' }}>
          <ArrowLeft className="w-4 h-4" /> Back to Invoices
        </Link>

        {/* Header card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-5 sm:p-6 mb-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}>
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold" style={{ color: 'hsl(var(--foreground))' }}>New Invoice</h1>
              <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Turn a rough bill into a finished invoice — in 3 simple steps.
              </p>
            </div>
          </div>
        </motion.div>

        {companyLoaded && !company?.name && (
          <div className="rounded-xl px-4 py-3 mb-5 text-sm flex flex-wrap items-center gap-2" style={{ background: 'hsl(38 92% 50% / 0.1)', color: '#b45309' }}>
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Set up your Company Profile so the invoice carries your business details.</span>
            <Link href="/company" className="font-semibold underline">Open Company Profile</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Step 1: sample invoice */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-start gap-3">
              {stepBadge(1)}
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Choose the invoice design</h2>
                <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>We use your saved design, or upload a sample invoice to copy its letterhead, colour and columns.</p>
              </div>
            </div>

            <input
              ref={templateInputRef}
              type="file"
              accept=".pdf,image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleTemplateFile(f); }}
            />
            {(!savedTemplate || templateUploadOpen) && (
            <button
              type="button"
              onClick={() => templateInputRef.current?.click()}
              disabled={templateBusy}
              className="mt-4 w-full rounded-xl border-2 border-dashed p-4 sm:p-5 text-center transition-all hover:opacity-80 disabled:opacity-60"
              style={{ borderColor: 'hsl(var(--primary) / 0.35)', background: 'hsl(var(--primary) / 0.04)' }}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ background: 'hsl(var(--primary) / 0.12)' }}>
                {templateBusy
                  ? <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'hsl(var(--primary))' }} />
                  : <Upload className="w-5 h-5" style={{ color: 'hsl(var(--primary))' }} />}
              </div>
              <p className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
                {templateBusy ? 'Reading…' : 'Upload sample invoice'}
              </p>
              <p className="text-xs mt-1 break-all" style={{ color: 'hsl(var(--muted-foreground))' }}>
                {templateBusy ? 'Copying the letterhead and design' : templateFileName || 'PDF or photo'}
              </p>
            </button>
            )}

            {savedTemplate && templateUploadOpen && !templateBusy && (
              <button
                type="button"
                onClick={() => setTemplateUploadOpen(false)}
                className="mt-3 w-full text-center text-xs font-medium hover:underline"
                style={{ color: 'hsl(var(--muted-foreground))' }}
              >
                Keep the current design
              </button>
            )}

            {templateError && (
              <p className="mt-3 text-xs rounded-lg px-3 py-2" style={{ background: 'hsl(0 84% 60% / 0.08)', color: 'hsl(0 84% 45%)' }}>{templateError}</p>
            )}

            {!savedTemplate && !templateBusy && (
              <button
                type="button"
                onClick={() => setSkipTemplate(true)}
                className="mt-3 w-full text-center text-xs font-medium hover:underline"
                style={{ color: 'hsl(var(--muted-foreground))' }}
              >
                Already have a template saved? Skip this step
              </button>
            )}

            {savedTemplate && (
              <div className="mt-4 rounded-xl p-4 text-xs space-y-2" style={{ background: 'hsl(var(--muted))' }}>
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'hsl(142 76% 36%)' }} />
                  <span className="text-sm font-semibold break-words" style={{ color: 'hsl(var(--foreground))' }}>{savedTemplate.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'hsl(142 76% 36% / 0.12)', color: 'hsl(142 76% 36%)' }}>Ready to use</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 min-w-0" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  <Palette className="w-3.5 h-3.5 shrink-0" style={{ color: 'hsl(var(--primary))' }} />
                  <span className="flex items-center gap-1">
                    {[savedTemplate.primaryColor, savedTemplate.secondaryColor, savedTemplate.backgroundColor].map((c, i) => (
                      <span key={`${c}-${i}`} className="w-3.5 h-3.5 rounded-full border" style={{ background: c, borderColor: 'hsl(var(--border))' }} title={c} />
                    ))}
                  </span>
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0 ml-1" style={{ color: 'hsl(var(--primary))' }} />
                  <span className="truncate">{savedTemplate.fontFamily} · {savedTemplate.layout}</span>
                </div>
                {savedTemplate.tableColumns?.length > 0 && (
                  <div className="flex items-start gap-2 min-w-0" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    <ListChecks className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'hsl(var(--primary))' }} />
                    <div className="flex flex-wrap gap-1.5 min-w-0">
                      {savedTemplate.tableColumns.map((col, idx) => (
                        <span key={`${col.key}-${idx}`} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'hsl(var(--primary) / 0.08)', color: 'hsl(var(--primary))' }}>{col.label}</span>
                      ))}
                    </div>
                  </div>
                )}
                {savedLetterhead && (savedLetterhead.companyName || savedLetterhead.tagline || savedLetterhead.addressLines.length > 0 || savedContact) && (
                  <div className="pt-2 border-t space-y-1 min-w-0" style={{ borderColor: 'hsl(var(--border) / 0.5)', color: 'hsl(var(--muted-foreground))' }}>
                    <div className="flex flex-wrap items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'hsl(var(--primary))' }} />
                      <span className="font-semibold break-words" style={{ color: 'hsl(var(--foreground))' }}>{savedLetterhead.companyName || 'Letterhead'}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'hsl(142 76% 36% / 0.12)', color: 'hsl(142 76% 36%)' }}>Letterhead saved to profile</span>
                    </div>
                    {savedLetterhead.tagline && <p className="break-words">{savedLetterhead.tagline}</p>}
                    {savedLetterhead.addressLines.length > 0 && <p className="break-words">{savedLetterhead.addressLines.join(' · ')}</p>}
                    {savedContact && <p className="break-words">{savedContact}</p>}
                  </div>
                )}
              </div>
            )}

            {savedTemplate && !templateUploadOpen && !templateBusy && (
              <button
                type="button"
                onClick={() => setTemplateUploadOpen(true)}
                className="mt-3 w-full text-center text-xs font-medium hover:underline"
                style={{ color: 'hsl(var(--muted-foreground))' }}
              >
                Use a different design — upload a sample invoice
              </button>
            )}
          </motion.div>

          {/* Step 2: raw bill + invoice details */}
          {step2Unlocked && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-start gap-3">
              {stepBadge(2)}
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Upload the raw bill</h2>
                <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>We read the customer and items. You can edit anything below.</p>
              </div>
            </div>

            <input
              ref={billInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleBillFile(f); }}
            />
            <button
              type="button"
              onClick={() => billInputRef.current?.click()}
              disabled={billBusy}
              className="mt-4 w-full rounded-xl border-2 border-dashed p-4 sm:p-5 text-center transition-all hover:opacity-80 disabled:opacity-60"
              style={{ borderColor: 'hsl(var(--primary) / 0.35)', background: 'hsl(var(--primary) / 0.04)' }}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ background: 'hsl(var(--primary) / 0.12)' }}>
                {billBusy
                  ? <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'hsl(var(--primary))' }} />
                  : <ScanLine className="w-5 h-5" style={{ color: 'hsl(var(--primary))' }} />}
              </div>
              <p className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>
                {billBusy ? 'Reading…' : billFileName ? 'Read a different bill' : 'Upload raw bill'}
              </p>
              <p className="text-xs mt-1 break-all" style={{ color: 'hsl(var(--muted-foreground))' }}>
                {billBusy ? 'Finding the customer and items' : billFileName || 'Photo or PDF'}
              </p>
            </button>
            <p className="mt-2 text-center text-[11px]" style={{ color: 'hsl(var(--muted-foreground))' }}>
              No bill photo? You can also type the customer and items below.
            </p>

            {billError && (
              <p className="mt-3 text-xs rounded-lg px-3 py-2" style={{ background: 'hsl(0 84% 60% / 0.08)', color: 'hsl(0 84% 45%)' }}>{billError}</p>
            )}

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Customer Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'hsl(var(--muted-foreground))' }} />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20"
                    style={inputStyle}
                    placeholder="Customer or business name"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Invoice Date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20"
                  style={inputStyle}
                />
              </div>
            </div>

            <details className="mt-4 rounded-xl p-3 sm:p-4" style={{ background: 'hsl(var(--muted))' }}>
              <summary className="cursor-pointer text-xs font-medium select-none" style={{ color: 'hsl(var(--muted-foreground))' }}>
                More customer details (optional)
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>GSTIN</label>
                  <input
                    type="text"
                    value={customerGst}
                    onChange={(e) => setCustomerGst(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                    style={inputStyle}
                    placeholder="22AAAAA0000A1Z5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Phone</label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                    style={inputStyle}
                    placeholder="+91 XXXXX XXXXX"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Email</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                    style={inputStyle}
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>State</label>
                  <input
                    type="text"
                    value={customerState}
                    onChange={(e) => setCustomerState(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                    style={inputStyle}
                    placeholder="Maharashtra"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Address</label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                    style={inputStyle}
                    placeholder="Full address with PIN code"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                    style={inputStyle}
                    placeholder="Payment terms, remarks…"
                  />
                </div>
              </div>
            </details>

            {/* Items */}
            <div className="mt-6 pt-6 border-t" style={{ borderColor: 'hsl(var(--border) / 0.5)' }}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'hsl(var(--primary) / 0.1)' }}>
                    <IndianRupee className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Items</h3>
                    <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>Edit the items read from the bill</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addItem}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white shrink-0"
                  style={{ background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))' }}
                >
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              </div>

              <div className={`hidden lg:grid ${isGst ? 'lg:grid-cols-12' : 'lg:grid-cols-10'} gap-2 px-3 py-2 text-xs font-medium mt-4 mb-2`} style={{ color: 'hsl(var(--muted-foreground))' }}>
                <div className={isGst ? 'col-span-5' : 'col-span-6'}>Product / Service</div>
                <div className={isGst ? 'col-span-1' : 'col-span-2'}>Qty</div>
                <div className="col-span-2">Rate (₹)</div>
                {isGst && <div className="col-span-1">GST%</div>}
                <div className="col-span-2 text-right">Amount</div>
              </div>

              <div className="space-y-3">
                {items.map((item) => {
                  const rate = parseFloat(item.gstRate) || 0;
                  const printed = parseFloat(item.amount || '') || 0;
                  const itemSub = lineBase(item);
                  const itemTax = billingType === 'non-gst' ? 0 : (itemSub * rate) / 100;
                  const itemTotal = itemSub + itemTax;

                  return (
                    <div key={item.id} className={`grid grid-cols-2 ${isGst ? 'lg:grid-cols-12' : 'lg:grid-cols-10'} gap-2 p-3 rounded-xl`} style={{ background: 'hsl(var(--muted))' }}>
                      <div className={`col-span-2 ${isGst ? 'lg:col-span-5' : 'lg:col-span-6'}`}>
                        <label className="block text-[10px] font-medium mb-1 lg:hidden" style={{ color: 'hsl(var(--muted-foreground))' }}>Product / Service</label>
                        <input
                          type="text"
                          value={item.productName}
                          onChange={(e) => updateItem(item.id, 'productName', e.target.value)}
                          className="w-full px-2 py-2 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[hsl(var(--primary))]/20"
                          style={inputStyle}
                          placeholder="Product or service"
                        />
                      </div>
                      <div className={isGst ? 'lg:col-span-1' : 'lg:col-span-2'}>
                        <label className="block text-[10px] font-medium mb-1 lg:hidden" style={{ color: 'hsl(var(--muted-foreground))' }}>Qty</label>
                        <input
                          type="number"
                          min="0"
                          value={item.quantity}
                          onChange={(e) => updateItem(item.id, 'quantity', e.target.value)}
                          className="w-full px-2 py-2 rounded-lg text-xs focus:outline-none"
                          style={inputStyle}
                          placeholder="Qty"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="block text-[10px] font-medium mb-1 lg:hidden" style={{ color: 'hsl(var(--muted-foreground))' }}>Rate (₹)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.price}
                          onChange={(e) => updateItem(item.id, 'price', e.target.value)}
                          className="w-full px-2 py-2 rounded-lg text-xs focus:outline-none"
                          style={inputStyle}
                          placeholder="Rate"
                        />
                      </div>
                      {isGst && (
                        <div className="lg:col-span-1">
                          <label className="block text-[10px] font-medium mb-1 lg:hidden" style={{ color: 'hsl(var(--muted-foreground))' }}>GST%</label>
                          <select
                            value={item.gstRate}
                            onChange={(e) => updateItem(item.id, 'gstRate', e.target.value)}
                            className="w-full px-1 py-2 rounded-lg text-xs focus:outline-none"
                            style={inputStyle}
                          >
                            {GST_RATES.map((r) => <option key={r} value={String(r)}>{r}%</option>)}
                          </select>
                        </div>
                      )}
                      <div className="col-span-2 lg:col-span-2 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium mb-1 lg:hidden" style={{ color: 'hsl(var(--muted-foreground))' }}>Amount</p>
                          <p className="text-xs font-semibold truncate text-right w-full" style={{ color: 'hsl(var(--primary))' }} title={printed > 0 ? 'Amount as printed on the bill' : undefined}>₹{itemTotal.toFixed(2)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={items.length === 1}
                          className="p-1.5 rounded-lg hover:bg-red-500/20 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" style={{ color: items.length === 1 ? 'hsl(var(--muted-foreground))' : '#ef4444' }} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          )}

          {/* Step 3: GST choice + total */}
          {step3Unlocked && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-start gap-3">
              {stepBadge(3)}
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Check the total and create</h2>
                <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>Pick GST only if the bill has tax. Most cash bills are No GST.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
              <button
                type="button"
                onClick={() => setBillingType('non-gst')}
                aria-pressed={!isGst}
                className="text-left rounded-xl p-4 transition-all"
                style={{
                  background: !isGst ? 'hsl(var(--primary) / 0.08)' : 'hsl(var(--muted))',
                  border: `2px solid ${!isGst ? 'hsl(var(--primary))' : 'transparent'}`,
                }}
              >
                <p className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>No GST</p>
                <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Total stays as printed on the bill.</p>
              </button>
              <button
                type="button"
                onClick={() => setBillingType('gst')}
                aria-pressed={isGst}
                className="text-left rounded-xl p-4 transition-all"
                style={{
                  background: isGst ? 'hsl(var(--primary) / 0.08)' : 'hsl(var(--muted))',
                  border: `2px solid ${isGst ? 'hsl(var(--primary))' : 'transparent'}`,
                }}
              >
                <p className="text-sm font-semibold" style={{ color: 'hsl(var(--foreground))' }}>Add GST</p>
                <p className="text-xs mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Tax is added and split automatically.</p>
              </button>
            </div>

            {isGst && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Invoice Type</label>
                  <select
                    value={supplyType}
                    onChange={(e) => setSupplyOverride(e.target.value as SupplyChoice)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                    style={inputStyle}
                  >
                    <option value="intra">{utIntra ? 'Same state (CGST + UTGST)' : 'Same state (CGST + SGST)'}</option>
                    <option value="inter">Other state (IGST)</option>
                  </select>
                  <p className="mt-1.5 text-[11px] leading-snug" style={{ color: supplyOverride ? '#b45309' : 'hsl(var(--muted-foreground))' }}>
                    {supplyOverride
                      ? (supply.decided
                        ? `You set this by hand. The GSTINs say ${supply.supplyType === 'inter' ? 'inter-state' : 'intra-state'}.`
                        : 'You set this by hand. Add the customer GSTIN or state and it can be decided for you.')
                      : supply.note}
                  </p>
                  {supplyOverride && (
                    <button
                      type="button"
                      onClick={() => setSupplyOverride(null)}
                      className="mt-1 text-[11px] font-semibold hover:underline"
                      style={{ color: 'hsl(var(--primary))' }}
                    >
                      Use the GSTINs
                    </button>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'hsl(var(--muted-foreground))' }}>Place of Supply</label>
                  <select
                    value={placeOfSupply}
                    onChange={(e) => { setPlaceOfSupply(e.target.value); }}
                    className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                    style={inputStyle}
                  >
                    <option value="">Auto ({supply.posStateName || 'from customer details'})</option>
                    {STATE_OPTIONS.map(([code, label]) => (
                      <option key={code} value={code}>{code} — {label}</option>
                    ))}
                  </select>
                  {!company?.gstNumber && companyLoaded && (
                    <p className="mt-1.5 text-[11px] leading-snug" style={{ color: '#b45309' }}>
                      Add your GSTIN in <Link href="/company" className="font-semibold underline">Company Profile</Link> so the tax split is decided automatically.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-6 rounded-xl p-4 space-y-2" style={{ background: 'hsl(var(--muted))' }}>
              <div className="flex justify-between gap-3 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                <span>Items total</span><span>₹{subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
              </div>
              {isGst && supplyType === 'intra' && (
                <div className="flex justify-between gap-3 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  <span>CGST</span><span>₹{cgst.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                </div>
              )}
              {isGst && supplyType === 'intra' && sgst > 0 && (
                <div className="flex justify-between gap-3 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  <span>SGST</span><span>₹{sgst.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                </div>
              )}
              {isGst && supplyType === 'intra' && utgst > 0 && (
                <div className="flex justify-between gap-3 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  <span>UTGST</span><span>₹{utgst.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                </div>
              )}
              {isGst && supplyType === 'inter' && (
                <div className="flex justify-between gap-3 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  <span>IGST</span><span>₹{igst.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                </div>
              )}
              {!isGst && (
                <div className="flex justify-between gap-3 text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  <span>Tax</span><span>Not added</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between items-center gap-3" style={{ borderColor: 'hsl(var(--border))' }}>
                <span className="text-lg font-bold" style={{ color: 'hsl(var(--foreground))' }}>Total</span>
                <span className="text-2xl font-bold break-all" style={{ color: 'hsl(var(--primary))' }}>₹{totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
              </div>
              {savedTemplate && (
                <p className="text-xs text-right" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  PDF will use the “{savedTemplate.name}” template
                </p>
              )}
            </div>
          </motion.div>

          )}

          {submitError && (
            <div className="rounded-xl px-4 py-3 text-sm" style={{ background: 'hsl(0 84% 60% / 0.08)', color: 'hsl(0 84% 45%)' }}>
              {submitError}
            </div>
          )}

          {/* Actions */}
          {step3Unlocked && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/invoices"
              className="flex-1 sm:flex-none px-6 py-3 rounded-xl text-center text-sm font-medium transition-colors"
              style={{ background: 'hsl(var(--muted))', color: 'hsl(var(--foreground))' }}
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || !company?.name}
              className="flex-1 sm:flex-auto px-6 py-3 rounded-xl text-white text-sm font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))',
                boxShadow: '0 10px 30px -10px hsl(var(--primary) / 0.4)',
              }}
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {submitting ? 'Creating…' : 'Create Invoice'}
            </button>
          </motion.div>
          )}
        </form>
      </div>
    </div>
  );
}
