import { redirect } from 'next/navigation';

// InvoiceGen now lives on /invoices/new — keep this old path working.
export default function InvoiceGenRedirectPage() {
  redirect('/invoices/new');
}
