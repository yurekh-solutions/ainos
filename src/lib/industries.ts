import {
  Building2,
  Car,
  Code2,
  Factory,
  GraduationCap,
  HardHat,
  Pill,
  Printer,
  Rocket,
  ShoppingBag,
  Sprout,
  Truck,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { FaqItem } from '@/lib/faqs';

/**
 * Industry pages sit under /industries and answer "does this fit my kind of
 * business?" without repeating the feature catalogue. Every claim here is
 * limited to what the product actually does in each app.
 */
export type Industry = {
  slug: string;
  name: string;
  shortName: string;
  icon: LucideIcon;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  eyebrow: string;
  headline: string;
  summary: string;
  intro: string;
  painPoints: { title: string; body: string }[];
  modules: { label: string; href: string; note: string }[];
  workflow: { title: string; body: string }[];
  faqs: FaqItem[];
};

export const INDUSTRIES: Industry[] = [
  {
    slug: 'retail-and-ecommerce',
    name: 'Retail and eCommerce',
    shortName: 'Retail and eCommerce',
    icon: ShoppingBag,
    metaTitle: 'AINOS for Retail — Billing, Stock, Orders',
    metaDescription:
      'Run counter billing, online orders, stock and GST invoices from one workspace. AINOS connects POS, eCommerce, inventory and finance for retailers.',
    keywords: ['retail billing software', 'ecommerce management India', 'POS and inventory software', 'GST billing for shops'],
    eyebrow: 'Industry',
    headline: 'One stock position for the counter and the website.',
    summary:
      'Sell at the counter, online or both, and keep the product list, stock and GST invoices in one place.',
    intro:
      'A second counter, a marketplace listing, a WhatsApp order: each new channel adds another stock figure. AINOS keeps the catalogue, the counter and the website on one quantity.',
    painPoints: [
      {
        title: 'Stock that disagrees with itself',
        body: 'Counter sales and online orders update different systems, so the reorder decision is based on a number nobody trusts.',
      },
      {
        title: 'Billing that stops at the counter',
        body: 'A POS bill and a GST invoice are often two documents, which means the tax record is rebuilt later from memory.',
      },
      {
        title: 'Customer history in pieces',
        body: 'Repeat buyers are remembered by the person at the counter, not by a record the business can use.',
      },
    ],
    modules: [
      { label: 'Point of Sale', href: '/features/point-of-sale', note: 'Counter billing, register sessions and daily sales reports.' },
      { label: 'eCommerce', href: '/features/ecommerce', note: 'Store, product catalogue, orders, coupons and reviews.' },
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Stock across locations, purchase orders and vendor records.' },
      { label: 'Finance', href: '/features/finance', note: 'GST invoices, quotations and payment follow-up.' },
    ],
    workflow: [
      {
        title: 'Keep one catalogue',
        body: 'Products, HSN codes, tax rates and prices live in one list that the counter, the store and purchase orders all read from.',
      },
      {
        title: 'Bill and sell from the same stock',
        body: 'A counter sale, an online order and a stock transfer each move the same inventory record, so the quantity stays explainable.',
      },
      {
        title: 'Close the day with tax-ready records',
        body: 'Daily sales, payment mode and tax split come from the same invoices the accountant receives.',
      },
    ],
    faqs: [
      {
        question: 'Can AINOS bill at the counter and online in the same account?',
        answer:
          'Yes. Point of Sale and eCommerce share the product catalogue, stock and customer records inside one company workspace, so counter sales and online orders update the same inventory.',
      },
      {
        question: 'Does retail billing include GST on each invoice?',
        answer:
          'GST invoices carry CGST, SGST or IGST splits, HSN codes and tax rates based on the place of supply, and the same data feeds the GST-ready reports in Accounting.',
      },
      {
        question: 'Do I need the full suite to start selling?',
        answer:
          'No. POS, eCommerce or Finance can each be subscribed separately. AINOS One is the option when the counter, the store and the books need to share records from day one.',
      },
    ],
  },
  {
    slug: 'wholesale-distribution',
    name: 'Wholesale and distribution',
    shortName: 'Wholesale',
    icon: Truck,
    metaTitle: 'AINOS for Wholesale — Orders and Stock',
    metaDescription:
      'Track purchase orders, warehouses, sales orders and outstanding balances across a growing dealer network. Built for wholesale and distribution teams.',
    keywords: ['distribution software India', 'wholesale billing software', 'purchase order software', 'dealer management'],
    eyebrow: 'Industry',
    headline: 'Margin lives in the details: rate, freight and outstanding.',
    summary:
      'Purchase, stock movement, sales orders and collections stay connected instead of living in separate registers.',
    intro:
      'Distribution is a credit business. Rates, challans and outstanding balances move faster than the paperwork, so AINOS records each one against the same buyer, order and invoice.',
    painPoints: [
      {
        title: 'Purchase and sales sheets apart',
        body: 'Buying and selling teams work from different spreadsheets, so landed cost and margin are calculated after the month ends.',
      },
      {
        title: 'Stock counted, not tracked',
        body: 'Warehouse quantities are verified physically because the system figure is only as current as the last manual update.',
      },
      {
        title: 'Receivables chased from memory',
        body: 'Outstanding balances are compiled from ledgers and reminders sit in individual follow-up lists.',
      },
    ],
    modules: [
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Purchase orders, sales orders, warehouses and vendor records.' },
      { label: 'Finance', href: '/features/finance', note: 'Invoices, delivery challans and pending payment reminders.' },
      { label: 'Accounting', href: '/features/accounting', note: 'Day book, ledgers and GST-ready reports.' },
      { label: 'CRM', href: '/features/crm', note: 'Dealer and buyer follow-ups with full order history.' },
    ],
    workflow: [
      {
        title: 'Quote and confirm',
        body: 'A quotation becomes a sales order with the rate, quantity and delivery terms already recorded against the buyer.',
      },
      {
        title: 'Dispatch with documents',
        body: 'Delivery challans and invoices are raised from the same order, so the goods movement and the tax document agree.',
      },
      {
        title: 'Collect on schedule',
        body: 'Outstanding balances sit beside the invoice they came from, so reminders go to the right buyer with the right amount.',
      },
    ],
    faqs: [
      {
        question: 'Can AINOS handle multiple warehouses?',
        answer:
          'Yes. Stock can be tracked per warehouse and moved between locations with transfers, while purchase and sales orders stay linked to the product catalogue.',
      },
      {
        question: 'Does it support credit sales and payment follow-up?',
        answer:
          'Invoices record the amount due and payment status, and Finance includes pending payment reminders so collections are worked from the invoice record rather than a separate sheet.',
      },
      {
        question: 'Can we import our existing ledger and product list?',
        answer:
          'Customer, product and ledger data can be imported from Tally or Excel formats, so opening balances and item master records do not have to be retyped.',
      },
    ],
  },
  {
    slug: 'manufacturing',
    name: 'Manufacturing',
    shortName: 'Manufacturing',
    icon: Factory,
    metaTitle: 'AINOS for Manufacturing — BOM and Orders',
    metaDescription:
      'Plan bills of materials, production orders and work centers, then bill the finished goods with GST. AINOS connects the shop floor to finance.',
    keywords: ['manufacturing software India', 'BOM software', 'production planning software', 'MRP for small manufacturers'],
    eyebrow: 'Industry',
    headline: 'Production, material and billing on the same plan.',
    summary:
      'Bills of materials, production orders and work centers stay connected to purchase, stock and invoices.',
    intro:
      'Production often runs on paper while accounting runs in a separate system. The gap surfaces as material shortages and jobs closing without a cost figure. AINOS ties the build order to the material issued and the invoice raised.',
    painPoints: [
      {
        title: 'Bill of materials in a file',
        body: 'Component quantities live in a spreadsheet, so a design or vendor change does not reach the shop floor.',
      },
      {
        title: 'Production status by asking around',
        body: 'Job progress is confirmed in person, which makes delivery promises and capacity planning guesswork.',
      },
      {
        title: 'Cost discovered after delivery',
        body: 'Material and labour are reconciled after the invoice, when the margin is already fixed.',
      },
    ],
    modules: [
      { label: 'Manufacturing', href: '/features/manufacturing', note: 'Bills of materials, manufacturing orders, work centers and quality checks.' },
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Raw material stock, purchase orders and vendor records.' },
      { label: 'Finance', href: '/features/finance', note: 'GST invoices, purchase records and payment tracking.' },
      { label: 'Operations', href: '/features/operations', note: 'Maintenance, quality and repair workflows around the plant.' },
    ],
    workflow: [
      {
        title: 'Define the build',
        body: 'A bill of materials lists the components and quantities behind each finished product, with the operations that consume them.',
      },
      {
        title: 'Run the order',
        body: 'A manufacturing order consumes material, moves through work centers and records quality checks as work progresses.',
      },
      {
        title: 'Bill from the finished record',
        body: 'Finished quantities and material consumption feed stock and invoices, so the delivery note and the tax document match.',
      },
    ],
    faqs: [
      {
        question: 'Does AINOS support bills of materials and production orders?',
        answer:
          'Yes. The Manufacturing app covers bills of materials, manufacturing orders, work centers, quality checks and scrap, with material consumption reflected in stock.',
      },
      {
        question: 'Can we track raw material and finished goods separately?',
        answer:
          'Stock is tracked by product and warehouse in Supply Chain, and manufacturing consumption moves raw material into finished goods so both positions stay visible.',
      },
      {
        question: 'Is manufacturing included in AINOS One?',
        answer:
          'AINOS One includes the full app set, including Manufacturing. The app can also be subscribed on its own when production is the first workflow you want to fix.',
      },
    ],
  },
  {
    slug: 'agencies-and-professional-services',
    name: 'Agencies and professional services',
    shortName: 'Professional services',
    icon: Building2,
    metaTitle: 'AINOS for Agencies and Professional Services',
    metaDescription:
      'Keep clients, proposals, project delivery and GST invoices in one workspace. AINOS for agencies, consultancies, CA firms and professional service teams.',
    keywords: ['agency software India', 'professional services billing', 'project and invoice software', 'consultancy CRM'],
    eyebrow: 'Industry',
    headline: 'The client record survives the handoff.',
    summary:
      'Proposals, delivery, time and invoices stay attached to the same client instead of living in separate tools.',
    intro:
      'Service firms lose margin in the seams: a proposal that never becomes a project, hours that never reach an invoice. AINOS carries one client record from scope through delivery to payment.',
    painPoints: [
      {
        title: 'Scope drift without a record',
        body: 'Change requests are agreed in email, so the invoice is prepared from memory and the extra work is argued afterwards.',
      },
      {
        title: 'Delivery and billing disconnected',
        body: 'Project boards and invoices live in different tools, which means the same engagement is described twice.',
      },
      {
        title: 'Follow-ups in personal inboxes',
        body: 'Pipeline and renewals depend on whoever remembers, not on a shared record of what was promised.',
      },
    ],
    modules: [
      { label: 'CRM', href: '/features/crm', note: 'Leads, deals, proposals and follow-up history per client.' },
      { label: 'Workspace', href: '/features/workspace', note: 'Projects, tasks, approvals and team collaboration.' },
      { label: 'Finance', href: '/features/finance', note: 'Quotations, GST invoices and payment reminders.' },
      { label: 'People', href: '/features/people', note: 'Timesheets, attendance and payroll for the delivery team.' },
    ],
    workflow: [
      {
        title: 'Win the engagement',
        body: 'A deal carries the client, contact history and agreed scope, then opens as a project with the same details.',
      },
      {
        title: 'Deliver with visible scope',
        body: 'Tasks and approvals sit against the project, so change requests are recorded where the invoice can use them.',
      },
      {
        title: 'Invoice what was delivered',
        body: 'Quotations become invoices from the same client record, and outstanding amounts stay linked to the engagement.',
      },
    ],
    faqs: [
      {
        question: 'Can AINOS track projects and bill from them?',
        answer:
          'Workspace holds projects, tasks and approvals, and Finance holds quotations and invoices for the same client, so billing is prepared from the delivery record rather than a separate sheet.',
      },
      {
        question: 'Does it work for a CA or legal practice?',
        answer:
          'Yes. CRM holds client relationships, Workspace holds recurring engagements and compliance documents, and Finance raises GST invoices and tracks outstanding fees.',
      },
      {
        question: 'Can different people see different clients?',
        answer:
          'Access is scoped to the company workspace with role-based permission, so team members work with the records their role needs.',
      },
    ],
  },
  {
    slug: 'startups-and-new-businesses',
    name: 'Startups and new businesses',
    shortName: 'Startups',
    icon: Rocket,
    metaTitle: 'AINOS for Startups — Invoicing and CRM',
    metaDescription:
      'Set up GST billing, a sales pipeline and team records before the stack becomes permanent. AINOS gives a new business one workspace from the first invoice.',
    keywords: ['startup software India', 'GST registration invoicing', 'small business CRM', 'business software for founders'],
    eyebrow: 'Industry',
    headline: 'Start with the records you will still use at fifty employees.',
    summary:
      'A new business needs billing, a pipeline and people records now — not a migration in year two.',
    intro:
      'New businesses collect tools as they solve problems one at a time. AINOS is built so the first invoice and the thousandth use the same workspace, and a new department does not mean starting over.',
    painPoints: [
      {
        title: 'Tools chosen one problem at a time',
        body: 'Each new hire brings another app, and the founder becomes the integration between them.',
      },
      {
        title: 'Billing without a paper trail',
        body: 'Invoices and payment reminders are managed manually, which works until there are more than a handful of customers.',
      },
      {
        title: 'Rebuilding history at every stage',
        body: 'Moving from one tool to the next means exporting, cleaning and re-entering the same customer and product data.',
      },
    ],
    modules: [
      { label: 'Finance', href: '/features/finance', note: 'GST invoices, quotes and payment follow-up from day one.' },
      { label: 'CRM', href: '/features/crm', note: 'One pipeline for leads, deals and follow-ups.' },
      { label: 'People', href: '/features/people', note: 'Joining records, attendance and payroll as the team grows.' },
      { label: 'AI Studio', href: '/features/ai-studio', note: 'Content, document extraction and analysis with credits under your plan.' },
    ],
    workflow: [
      {
        title: 'Register the company once',
        body: 'Tax, contact and document details are captured in the company profile and reused across every app.',
      },
      {
        title: 'Enable only what is in use',
        body: 'Start with Finance and CRM, then switch on People, Projects or Inventory when the work actually appears.',
      },
      {
        title: 'Grow without a migration',
        body: 'New modules read the same customers, products and employees, so nothing has to be exported and rebuilt.',
      },
    ],
    faqs: [
      {
        question: 'Is there a trial for a new company?',
        answer:
          'New companies can start a 14-day AINOS One trial after registration, which opens the full app set so the team can test connected workflows before choosing a subscription.',
      },
      {
        question: 'Do we have to buy the whole suite on day one?',
        answer:
          'No — and you do not need to. AINOS One at ₹3,999 per month includes every app and AI Studio, so departments work on one connected set of records from day one.',
      },
      {
        question: 'Can we start with one person and add the team later?',
        answer:
          'Yes. Team members are invited into the same company workspace with the access their role needs, so the account grows without moving data.',
      },
    ],
  },
  {
    slug: 'logistics-and-field-operations',
    name: 'Logistics and field operations',
    shortName: 'Field operations',
    icon: Wrench,
    metaTitle: 'AINOS for Logistics and Field Operations',
    metaDescription:
      'Dispatch field jobs, track maintenance, run a fleet and log quality or repair work, then bill from the same record. AINOS operations suite for service teams.',
    keywords: ['field service software India', 'fleet maintenance software', 'job dispatch software', 'equipment rental software'],
    eyebrow: 'Industry',
    headline: 'Every job, vehicle and site on one schedule.',
    summary:
      'Dispatch, maintenance, fleet logs and rental records stay connected to the customers and invoices behind them.',
    intro:
      'Operations are judged on response time and asset uptime. When dispatch, service history and billing sit in separate registers, the next job starts before the last one is closed. AINOS keeps job, asset and invoice together.',
    painPoints: [
      {
        title: 'Dispatch on phone calls',
        body: 'Job allocation depends on who answers first, so travel time and technician load are guessed rather than planned.',
      },
      {
        title: 'Maintenance history scattered',
        body: 'Service records sit with individual technicians, so repeated faults and warranty patterns stay invisible.',
      },
      {
        title: 'Billing after the fact',
        body: 'Site visits, parts used and rental periods are reconstructed at month end from notebooks and messages.',
      },
    ],
    modules: [
      { label: 'Operations', href: '/features/operations', note: 'Field service, maintenance, fleet, quality, repair and rental.' },
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Parts, spares and stock movement per location.' },
      { label: 'Finance', href: '/features/finance', note: 'Invoices for jobs, rentals and parts with GST applied.' },
      { label: 'People', href: '/features/people', note: 'Technician records, attendance and timesheets.' },
    ],
    workflow: [
      {
        title: 'Schedule the work',
        body: 'A job is created against the customer and site, with the asset and technician assigned before the visit.',
      },
      {
        title: 'Record what happened',
        body: 'Maintenance logs, parts used and quality checks are captured against the same job while the technician is on site.',
      },
      {
        title: 'Bill the same record',
        body: 'Invoices for labour, parts and rental periods are raised from the completed job instead of a separate estimate.',
      },
    ],
    faqs: [
      {
        question: 'Does AINOS cover field service and fleet in one app?',
        answer:
          'Yes. The Operations app includes field service dispatch, preventive maintenance, fleet records with odometer logs, quality checks, repair jobs and rentals.',
      },
      {
        question: 'Can rental periods be billed accurately?',
        answer:
          'Rental records hold the assigned asset, customer and period, and invoices are raised from that record, so the billed duration matches the booking.',
      },
      {
        question: 'Can technicians use it on a phone?',
        answer:
          'AINOS is a responsive web app, so job and maintenance screens work in a mobile browser without a separate install.',
      },
    ],
  },
  {
    slug: 'restaurants-and-cafes',
    name: 'Restaurants and cafés',
    shortName: 'Restaurants and cafés',
    icon: UtensilsCrossed,
    metaTitle: 'AINOS for Restaurants — Billing and Food Cost',
    metaDescription:
      'Counter billing, ingredient stock, supplier bills and GST invoices for restaurants and cafés. AINOS keeps the day sales and the food cost in one record.',
    keywords: ['restaurant billing software India', 'cafe POS and stock', 'food cost tracking software', 'GST billing for restaurants'],
    eyebrow: 'Industry',
    headline: 'Counter bills, ingredient stock and food cost in one record.',
    summary:
      'Bill at the counter, track what the kitchen consumes, and close the month with GST invoices that match the till.',
    intro:
      'A restaurant runs on a till, a store and a supplier file. When those live in three places, the daily sales figure and the stock figure disagree by the end of the week, and nobody can say which one is wrong.',
    painPoints: [
      {
        title: 'Sales that never meet the stock',
        body: 'The till knows what was sold and the store knows what was issued, so the two are reconciled from memory at month end.',
      },
      {
        title: 'Supplier bills filed late',
        body: 'Delivery challans and vendor invoices arrive separately, so the purchase cost for the week is estimated rather than recorded.',
      },
      {
        title: 'Slips instead of tax invoices',
        body: 'Counter slips are not GST invoices, so the accountant rebuilds the month from a pile of printed receipts.',
      },
    ],
    modules: [
      { label: 'Point of Sale', href: '/features/point-of-sale', note: 'Register sessions, counter bills and a daily summary by payment mode.' },
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Ingredient and packaging stock, purchase orders and vendor records.' },
      { label: 'Finance', href: '/features/finance', note: 'GST invoices, expenses and supplier payments.' },
      { label: 'People', href: '/features/people', note: 'Staff attendance, shift records and payroll.' },
    ],
    workflow: [
      {
        title: 'Put the menu and its components in one list',
        body: 'Each item carries its price and tax rate, and the components the kitchen draws from stock.',
      },
      {
        title: 'Bill and issue together',
        body: 'A counter sale writes the invoice and moves the stock in the same action, so the quantity has one explanation.',
      },
      {
        title: 'Close with the supplier file complete',
        body: 'Purchase orders, delivery challans and vendor bills land in the same workspace the sales did.',
      },
    ],
    faqs: [
      {
        question: 'Can two counters bill from the same stock?',
        answer:
          'Yes. Point of Sale runs a register session per counter and reads the same product and stock records, so a sale at either counter reduces one quantity.',
      },
      {
        question: 'Does AINOS issue GST invoices, not only counter slips?',
        answer:
          'Yes. Finance issues GST invoices with CGST, SGST or IGST splits and HSN codes, and the same documents feed the GST-ready reports in Accounting.',
      },
      {
        question: 'Can I see food cost without buying another tool?',
        answer:
          'Stock issues and purchase records sit beside the sales figures, so the cost of what the kitchen consumed is visible for the same period as the sales.',
      },
    ],
  },
  {
    slug: 'pharmacies-and-medical-stores',
    name: 'Pharmacies and medical stores',
    shortName: 'Pharmacies',
    icon: Pill,
    metaTitle: 'AINOS for Pharmacies — GST Billing and Stock',
    metaDescription:
      'GST billing, stock across counters, supplier records and returns for pharmacies and medical stores. One workspace for the till, the shelf and the books.',
    keywords: ['pharmacy billing software India', 'medical store GST billing', 'pharmacy stock management', 'medicine supplier records'],
    eyebrow: 'Industry',
    headline: 'One stock figure across every counter.',
    summary:
      'Bill from any counter, keep a single stock position, and send unsold stock back to the supplier with the paperwork attached.',
    intro:
      'A pharmacy sells in small quantities from several counters and returns stock to suppliers regularly. When each of those lives in a separate register, the shelf count and the system count stop agreeing.',
    painPoints: [
      {
        title: 'Stock counted twice, agreed never',
        body: 'Counter sales and back-room issues write to different lists, so the reorder decision rests on a physical count that is already out of date.',
      },
      {
        title: 'Returns without a trail',
        body: 'Stock sent back to a supplier moves without a credit note, so the purchase cost stays on the books.',
      },
      {
        title: 'Bills that are not tax invoices',
        body: 'Handwritten or slip-only billing leaves the accountant rebuilding GST output from the day book.',
      },
    ],
    modules: [
      { label: 'Point of Sale', href: '/features/point-of-sale', note: 'Fast counter billing with register sessions per till.' },
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Stock across stores, purchase orders and supplier records.' },
      { label: 'Finance', href: '/features/finance', note: 'GST invoices, credit and debit notes for returns.' },
      { label: 'Accounting', href: '/features/accounting', note: 'Credit notes, GST reports and the day book.' },
    ],
    workflow: [
      {
        title: 'One product list with tax rates',
        body: 'Each item carries its HSN code, tax rate and price, so every counter bills the same way.',
      },
      {
        title: 'Bill from any counter',
        body: 'Every till draws from the same stock records, so the quantity does not depend on which counter sold it.',
      },
      {
        title: 'Pair every return with a document',
        body: 'A return to the supplier is recorded against the original purchase, keeping cost and tax aligned.',
      },
    ],
    faqs: [
      {
        question: 'Can several counters share one stock list?',
        answer:
          'Yes. Each counter keeps its own register session while reading the same product and inventory records, so one sale reduces one shared quantity.',
      },
      {
        question: 'How are supplier returns handled?',
        answer:
          'Debit notes and credit notes are both available. A return to a supplier is recorded against the original purchase, so the cost and the input tax move together.',
      },
      {
        question: 'Does billing include GST splits?',
        answer:
          'Yes. Invoices carry CGST, SGST or IGST based on the place of supply, and the same data feeds the GST reports and the day book.',
      },
    ],
  },
  {
    slug: 'construction-and-contracting',
    name: 'Construction and contracting',
    shortName: 'Contracting',
    icon: HardHat,
    metaTitle: 'AINOS for Contractors — Projects and Billing',
    metaDescription:
      'Track site purchases, project costs, quotations and running bills in one workspace. AINOS connects projects, purchase orders and GST invoices.',
    keywords: ['contractor billing software', 'construction project costing India', 'site purchase orders', 'contractor GST invoices'],
    eyebrow: 'Industry',
    headline: 'Site purchases and client bills in the same record.',
    summary:
      'Every site carries purchases, labour and a bill at completion. AINOS keeps all three attached to the project they belong to.',
    intro:
      'A contracting business is a set of projects sharing one set of suppliers, one workforce and one bank account. When each site is tracked in its own file, the profit on a project is discovered after it closes.',
    painPoints: [
      {
        title: 'Cost per site known too late',
        body: 'Material and labour are collected in different places, so the margin on a project is reconstructed at the end instead of watched during it.',
      },
      {
        title: 'Purchases billed to the wrong project',
        body: 'A single supplier bill covers three sites, and the split is estimated when the accounts are closed.',
      },
      {
        title: 'Client bills rebuilt from measurements',
        body: 'Progress billing is assembled from site notes, which is both slow and hard to defend when a client queries a line.',
      },
    ],
    modules: [
      { label: 'Workspace', href: '/features/workspace', note: 'Projects, tasks and the team calendar in one place.' },
      { label: 'Finance', href: '/features/finance', note: 'Quotations, purchase orders, delivery challans and GST invoices.' },
      { label: 'Operations', href: '/features/operations', note: 'Field service jobs, maintenance schedules and fleet records.' },
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Material stock, vendor records and purchase orders.' },
    ],
    workflow: [
      {
        title: 'Open the project before the first purchase',
        body: 'A project record becomes the container that material, labour and client billing are filed against.',
      },
      {
        title: 'Raise purchase orders per site',
        body: 'Each order names the project it serves, so a supplier bill that spans sites can still be split correctly.',
      },
      {
        title: 'Bill from the same records',
        body: 'Quotations, challans and invoices are built from the documents already filed against the project.',
      },
    ],
    faqs: [
      {
        question: 'Can purchases be tracked per site?',
        answer:
          'Yes. Purchase orders and expenses are recorded against a project, so cost per site is visible while the work is running rather than after it closes.',
      },
      {
        question: 'Does it support delivery challans and running bills?',
        answer:
          'Finance includes quotations, purchase orders, delivery challans and invoices, each with GST applied per line based on the place of supply.',
      },
      {
        question: 'What about site staff and labour records?',
        answer:
          'People covers attendance, time off and payroll, while Workspace holds the team and the tasks allocated to the project.',
      },
    ],
  },
  {
    slug: 'education-and-coaching',
    name: 'Education and coaching',
    shortName: 'Coaching centres',
    icon: GraduationCap,
    metaTitle: 'AINOS for Coaching — Fees, Leads and Staff',
    metaDescription:
      'Fee invoices, payment follow-up, enquiry pipelines and staff payroll for coaching centres. One workspace for admissions and accounts.',
    keywords: ['coaching institute software India', 'fee management software', 'admission enquiry tracking', 'institute billing software'],
    eyebrow: 'Industry',
    headline: 'Admissions, fee follow-up and staff costs in one place.',
    summary:
      'Move enquiries to enrolment, bill fees on schedule, and keep staff costs beside the collections they support.',
    intro:
      'A coaching centre runs on two calendars: the batch calendar and the fee calendar. When enquiries, admissions and reminders live in a notebook, follow-up depends on who remembers rather than on a process.',
    painPoints: [
      {
        title: 'Enquiries that go cold',
        body: 'A parent asks about a batch, and the follow-up happens only if the same counsellor remembers to call back.',
      },
      {
        title: 'Fees chased from memory',
        body: 'Instalment dates are tracked in a diary, so reminders go out late and collections slip a month.',
      },
      {
        title: 'Staff costs separate from collections',
        body: 'Tutor pay and fee income are recorded in different files, so the cost of running a batch is not visible against its revenue.',
      },
    ],
    modules: [
      { label: 'CRM', href: '/features/crm', note: 'Enquiries, follow-ups and the pipeline from enquiry to admission.' },
      { label: 'Finance', href: '/features/finance', note: 'Fee invoices, quotations and payment reminders.' },
      { label: 'People', href: '/features/people', note: 'Staff attendance, time off and payroll.' },
      { label: 'Support', href: '/features/support', note: 'Helpdesk and knowledge base for parents and staff.' },
    ],
    workflow: [
      {
        title: 'Capture every enquiry',
        body: 'Each enquiry becomes a lead with a follow-up date, so no conversation depends on a personal reminder.',
      },
      {
        title: 'Bill fees on a schedule',
        body: 'Fee invoices and instalment reminders come from the same record, so collections are chased before they are late.',
      },
      {
        title: 'Track staff cost against the term',
        body: 'Payroll and attendance sit beside the fee records, so the term’s cost and income are reported together.',
      },
    ],
    faqs: [
      {
        question: 'Can AINOS follow up admission enquiries?',
        answer:
          'CRM records each lead with follow-up dates, and outstanding follow-ups appear as a list, so the next call does not depend on memory.',
      },
      {
        question: 'Does fee billing include GST?',
        answer:
          'Invoices apply the tax rates you set per line, which matters where a service is taxable. Education services that are exempt can be billed with a nil rate.',
      },
      {
        question: 'Can I see staff cost per batch?',
        answer:
          'Payroll and attendance are recorded per employee, and expenses can be tagged to a project or batch so staff cost can be compared with collections.',
      },
    ],
  },
  {
    slug: 'printing-and-packaging',
    name: 'Printing and packaging',
    shortName: 'Print units',
    icon: Printer,
    metaTitle: 'AINOS for Printers — Jobs, Material, Billing',
    metaDescription:
      'Job quotations, material stock, production orders and GST invoices for printing and packaging units. Each job stays linked to its material and its bill.',
    keywords: ['printing press software India', 'packaging unit billing software', 'job work GST invoice', 'print job costing'],
    eyebrow: 'Industry',
    headline: 'Each job linked to its material and its invoice.',
    summary:
      'Quote a job, draw the material it needs, and bill it once it ships, with the cost visible on the same record.',
    intro:
      'Print and packaging work is job work: a price agreed up front, material consumed in between, and a delivery date that decides whether the job made money.',
    painPoints: [
      {
        title: 'Price agreed before the material is costed',
        body: 'A quotation is given from experience, and the actual material drawn for the job is only compared with it at month end.',
      },
      {
        title: 'Wastage nobody records',
        body: 'Setup sheets, overruns and rejects leave stock without a matching sale, so the loss appears as a stock shortfall.',
      },
      {
        title: 'Job work paperwork in two places',
        body: 'Challans travel with the goods while the invoice is raised later, and the two are matched by hand.',
      },
    ],
    modules: [
      { label: 'Manufacturing', href: '/features/manufacturing', note: 'Bills of materials, production orders, work centres and scrap.' },
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Paper, board and consumable stock with purchase orders.' },
      { label: 'Finance', href: '/features/finance', note: 'Quotations, delivery challans and GST invoices per job.' },
      { label: 'Accounting', href: '/features/accounting', note: 'Day book, expense records and GST reports.' },
    ],
    workflow: [
      {
        title: 'Quote from the material list',
        body: 'The quotation is built from the same material records the production order will draw from.',
      },
      {
        title: 'Run the job against a production order',
        body: 'The order names the material and the work centre, so consumption and scrap are recorded where the job is.',
      },
      {
        title: 'Bill on despatch',
        body: 'The challan and the invoice come from the same job, so the paperwork matches the goods that left.',
      },
    ],
    faqs: [
      {
        question: 'Can a job be costed against its material?',
        answer:
          'Yes. A production order consumes stock through a bill of materials, so the material drawn for a job is recorded against it rather than inferred from the month total.',
      },
      {
        question: 'Does it handle delivery challans for job work?',
        answer:
          'Finance includes delivery challans alongside invoices, so goods can be despatched against a document and billed separately.',
      },
      {
        question: 'Are work centres and scrap tracked?',
        answer:
          'Manufacturing records work centres, manufacturing orders, quality checks and scrap, so wastage is a recorded figure rather than a stock difference.',
      },
    ],
  },
  {
    slug: 'automobile-service-and-repair',
    name: 'Automobile service and repair',
    shortName: 'Workshops',
    icon: Car,
    metaTitle: 'AINOS for Workshops — Repairs and Billing',
    metaDescription:
      'Repair jobs, parts consumption, service estimates and GST invoices for garages and service centres. AINOS connects the work, the stock and the bill.',
    keywords: ['garage management software India', 'workshop billing software', 'vehicle service invoicing', 'spare parts inventory software'],
    eyebrow: 'Industry',
    headline: 'One record from estimate to invoice.',
    summary:
      'Take the job in, record the parts used, and bill it from the same record that tracked the work.',
    intro:
      'A workshop fills its day with small jobs. When the estimate, the parts issued and the invoice each live on a separate slip, the margin on a job is decided by whichever slip survived.',
    painPoints: [
      {
        title: 'Parts issued without a job',
        body: 'A fitter draws a part from the store, and the charge is added to the invoice from memory at billing.',
      },
      {
        title: 'Estimates that do not become bills',
        body: 'The customer approves a figure verbally, and the final invoice differs without a record of what changed.',
      },
      {
        title: 'Service reminders nobody sends',
        body: 'Repeat business depends on the customer remembering their next service date rather than the workshop following up.',
      },
    ],
    modules: [
      { label: 'Operations', href: '/features/operations', note: 'Repair jobs, field service visits and maintenance schedules.' },
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Spare parts stock, purchase orders and vendor records.' },
      { label: 'Finance', href: '/features/finance', note: 'Estimates as quotations, parts billed on a GST invoice.' },
      { label: 'CRM', href: '/features/crm', note: 'Vehicle owner records and follow-up dates.' },
    ],
    workflow: [
      {
        title: 'Open the job with the estimate',
        body: 'The quotation records what was approved, so the final invoice can be compared with it rather than argued about.',
      },
      {
        title: 'Issue parts against the job',
        body: 'Stock moves out of the store against the repair record, so the material cost belongs to the job that used it.',
      },
      {
        title: 'Bill and set the next follow-up',
        body: 'The invoice closes the job and the customer record keeps the date for the next service.',
      },
    ],
    faqs: [
      {
        question: 'Can parts be charged to the right job?',
        answer:
          'Yes. Stock issued for a repair is recorded against that job, so the parts cost and the invoice reference the same work.',
      },
      {
        question: 'Do estimates convert into invoices?',
        answer:
          'Quotations can be raised first and billed later from the same lines, so the approved figure and the final invoice stay comparable.',
      },
      {
        question: 'Can field visits be handled as well as workshop jobs?',
        answer:
          'Operations includes field service jobs alongside repair records, so a breakdown visit and a workshop job are tracked in the same module.',
      },
    ],
  },
  {
    slug: 'agri-input-dealers',
    name: 'Agriculture and agri-input dealers',
    shortName: 'Agri dealers',
    icon: Sprout,
    metaTitle: 'AINOS for Agri Dealers — Stock and Credit',
    metaDescription:
      'Season stock, supplier purchase orders, credit sales and GST invoices for seed, fertiliser and agri-input dealers. One ledger for the season.',
    keywords: ['agri input dealer software', 'fertiliser dealer billing software', 'seed dealership inventory', 'season credit sales tracking'],
    eyebrow: 'Industry',
    headline: 'Season stock, credit sales and one ledger.',
    summary:
      'Buy before the season, sell on credit through it, and collect afterwards, with stock and receivables in the same record.',
    intro:
      'An agri-input dealer works to a season, not a month. Stock is bought ahead of demand, sold largely on credit, and collected over the weeks that follow. When the stock register and the credit ledger are separate, neither tells the whole story.',
    painPoints: [
      {
        title: 'Season stock bought blind',
        body: 'Reorder decisions come from the previous year’s memory rather than what is already on hand and what has been booked.',
      },
      {
        title: 'Credit sales without a ledger',
        body: 'Sales on account are written in a book, so outstanding balances are reconciled at the end of the season rather than tracked.',
      },
      {
        title: 'Rate and tax changes mid-season',
        body: 'A rate revision part-way through means earlier invoices have to be checked by hand before the return is filed.',
      },
    ],
    modules: [
      { label: 'Supply Chain', href: '/features/supply-chain', note: 'Stock by location, purchase orders and supplier records.' },
      { label: 'Finance', href: '/features/finance', note: 'GST invoices, quotations and payment reminders.' },
      { label: 'Accounting', href: '/features/accounting', note: 'Day book, GST reports and outstanding balances.' },
      { label: 'CRM', href: '/features/crm', note: 'Farmer and retailer records with follow-up dates.' },
    ],
    workflow: [
      {
        title: 'Take stock in before demand',
        body: 'Purchase orders and goods receipt put the season stock on record before the first sale.',
      },
      {
        title: 'Sell with the ledger open',
        body: 'Every credit sale writes an invoice and an outstanding balance, so the ledger is current rather than reconstructed.',
      },
      {
        title: 'Collect against named balances',
        body: 'Payment reminders follow the same invoices, so a follow-up call starts from a figure the customer can check.',
      },
    ],
    faqs: [
      {
        question: 'Can credit sales be tracked per customer?',
        answer:
          'Yes. Invoices record the customer and the amount outstanding, and payment reminders are raised against those same invoices.',
      },
      {
        question: 'Does stock work across more than one godown?',
        answer:
          'Supply Chain keeps stock per warehouse, so a second location is a separate quantity rather than a note in a book.',
      },
      {
        question: 'Are GST reports produced from the invoices?',
        answer:
          'Accounting builds the GST reports from the same invoices and credit notes, so a return is not assembled from a second set of records.',
      },
    ],
  },
  {
    slug: 'it-and-software-companies',
    name: 'IT and software companies',
    shortName: 'Software teams',
    icon: Code2,
    metaTitle: 'AINOS for IT Companies — Time and Billing',
    metaDescription:
      'Project time, client invoices and team payroll for software and IT services companies. AINOS connects timesheets, projects and GST invoices.',
    keywords: ['IT company billing software India', 'project timesheet invoicing', 'retainer invoice software', 'software agency GST billing'],
    eyebrow: 'Industry',
    headline: 'Billable time that becomes an invoice.',
    summary:
      'Record time against the project, bill it once it is approved, and keep the delivery team’s cost beside it.',
    intro:
      'A software company sells time and ships projects. When timesheets live in one tool and invoices in another, the billable hours are recovered at the end of the month by asking people what they did.',
    painPoints: [
      {
        title: 'Hours recorded after the fact',
        body: 'Timesheets are filled in at month end from memory, so the invoice reflects recollection rather than record.',
      },
      {
        title: 'Retainers billed from a spreadsheet',
        body: 'Recurring monthly work is tracked outside the billing system, so a missed renewal is discovered when the revenue does not arrive.',
      },
      {
        title: 'Delivery cost invisible against revenue',
        body: 'Team payroll and project revenue live in separate files, so the margin on an engagement is estimated.',
      },
    ],
    modules: [
      { label: 'Workspace', href: '/features/workspace', note: 'Projects, tasks, team calendar and approvals.' },
      { label: 'People', href: '/features/people', note: 'Timesheets, attendance and payroll.' },
      { label: 'Finance', href: '/features/finance', note: 'Invoices, recurring invoices and payment follow-up.' },
      { label: 'CRM', href: '/features/crm', note: 'Leads, deals and client follow-ups.' },
    ],
    workflow: [
      {
        title: 'Open the project and the hours',
        body: 'Each project carries its tasks and timesheets, so the record of what was built sits beside the record of who built it.',
      },
      {
        title: 'Approve before billing',
        body: 'Approvals record what the client or the lead signed off, so the invoice does not need a separate reconciliation.',
      },
      {
        title: 'Bill monthly work on schedule',
        body: 'Recurring invoices raise the retainer on the same day each month, and reminders chase the ones that go unpaid.',
      },
    ],
    faqs: [
      {
        question: 'Can timesheets drive the invoice?',
        answer:
          'Timesheets are recorded per employee against a project, so the billable hours for a period come from the same workspace the work was tracked in.',
      },
      {
        question: 'Does it handle monthly retainers?',
        answer:
          'Yes. Recurring invoices raise a client invoice on a fixed schedule, so a retainer is billed without a manual reminder.',
      },
      {
        question: 'Is client sign-off recorded anywhere?',
        answer:
          'Approvals hold the requests and the decisions taken on them, so what was agreed with a client is a record rather than an email thread.',
      },
    ],
  },
];

export const INDUSTRY_SLUGS = INDUSTRIES.map((industry) => industry.slug);

export function getIndustry(slug: string): Industry | undefined {
  return INDUSTRIES.find((industry) => industry.slug === slug);
}

/**
 * Each industry page shows its own photograph of the place the records are
 * kept, so no two pages repeat the same image. Alt text describes the picture,
 * not the product claim.
 */
export const INDUSTRY_ART: Record<string, { image: string; alt: string }> = {
  'retail-and-ecommerce': {
    image: '/art/ainos/industry-retail.webp',
    alt: 'A boutique counter with a point-of-sale tablet, a row of packed product boxes and a paper bag',
  },
  'wholesale-distribution': {
    image: '/art/ainos/industry-wholesale.webp',
    alt: 'A pallet of cartons in a warehouse aisle with a handheld scanner and a clipboard resting on the stack',
  },
  manufacturing: {
    image: '/art/ainos/industry-manufacturing.webp',
    alt: 'A workshop bench with machined parts, a folded drawing and a tablet showing a bill of materials',
  },
  'agencies-and-professional-services': {
    image: '/art/ainos/industry-agencies.webp',
    alt: 'A desk with a laptop on a project timeline, a closed contract folder, a coffee cup and a pen',
  },
  'startups-and-new-businesses': {
    image: '/art/ainos/industry-startups.webp',
    alt: 'Two laptops on a small table in front of a glass board marked with planning squares and a flow',
  },
  'logistics-and-field-operations': {
    image: '/art/ainos/industry-logistics.webp',
    alt: 'A driver at the open rear of a white van scanning parcels with a handheld device',
  },
  'restaurants-and-cafes': {
    image: '/art/ainos/industry-restaurants.webp',
    alt: 'A café pass with an order screen, a stack of plates, a cup and a clipped order-ticket strip',
  },
  'pharmacies-and-medical-stores': {
    image: '/art/ainos/industry-pharmacies.webp',
    alt: 'A pharmacy counter with a scanner, a tray of blister strips and an amber bottle, shelves behind',
  },
  'construction-and-contracting': {
    image: '/art/ainos/industry-construction.webp',
    alt: 'A hard hat, rolled plans and gloves on a site table beside a tablet showing a checklist',
  },
  'education-and-coaching': {
    image: '/art/ainos/industry-education.webp',
    alt: 'Empty classroom desks facing a wall display of an attendance grid, notebooks on the front desk',
  },
  'printing-and-packaging': {
    image: '/art/ainos/industry-printing.webp',
    alt: 'A fanned stack of blank colour swatch cards over unprinted kraft boxes on a press bench',
  },
  'automobile-service-and-repair': {
    image: '/art/ainos/industry-automobile.webp',
    alt: 'A car raised on a service lift with a tool trolley holding a wrench, a parts box and a job card',
  },
  'agri-input-dealers': {
    image: '/art/ainos/industry-agri.webp',
    alt: 'Seed sacks stacked on a wooden pallet beside a tray of grain and a tablet showing stock rows',
  },
  'it-and-software-companies': {
    image: '/art/ainos/industry-it.webp',
    alt: 'Two monitors on a quiet engineering desk, one on a code layout and one on a dashboard',
  },
};
