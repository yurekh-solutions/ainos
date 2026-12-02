import {
  BookOpen,
  Boxes,
  Calculator,
  Cloud,
  Smartphone,
  Table2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { FaqItem } from '@/lib/faqs';

/**
 * Comparison pages answer one question: "should this replace what I already
 * use?" They are written to be fair. Each page names the cases where the other
 * tool is the better choice, because a page that claims to win every comparison
 * is not worth reading.
 *
 * Claims about another product are kept at the level of what that category of
 * tool is built around, not specific feature or price detail, which changes.
 * Every page carries a disclaimer to that effect.
 */
export type Comparison = {
  slug: string;
  name: string;
  fullName: string;
  category: string;
  icon: LucideIcon;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  eyebrow: string;
  headline: string;
  summary: string;
  intro: string;
  builtAround: { title: string; body: string }[];
  oursBetter: { title: string; body: string }[];
  theirsBetter: { title: string; body: string }[];
  table: { area: string; ours: string; theirs: string }[];
  moveNotes: { title: string; body: string }[];
  faqs: FaqItem[];
};

export const COMPARISONS: Comparison[] = [
  {
    slug: 'tally',
    name: 'Tally',
    fullName: 'TallyPrime',
    category: 'Desktop accounting, inventory and GST filing',
    icon: Calculator,
    metaTitle: 'AINOS vs Tally — Which Fits Your Business?',
    metaDescription:
      'An honest comparison of AINOS and TallyPrime: where Tally is stronger, where an agentic suite fits better, and how the two can run side by side while your accountant files GST.',
    keywords: ['AINOS vs Tally', 'Tally alternative India', 'cloud alternative to Tally', 'GST billing and Tally accounting'],
    eyebrow: 'Comparison',
    headline: 'Tally keeps the books. AINOS keeps the business.',
    summary:
      'Tally starts from the voucher. AINOS starts from the bill, the order or the job, and the books follow.',
    intro:
      'Most Indian businesses do not have an accounting problem. They have a problem that ends up in accounting: a bill raised at the counter, an order taken on the phone, stock that moved without anyone recording it. This page sets out where Tally is the right answer and where it is not.',
    builtAround: [
      {
        title: 'Double-entry first',
        body: 'Tally is built so that every event becomes a voucher in the books. Reporting is the centre of the product, and the work is entered to produce reports.',
      },
      {
        title: 'Desktop and local data',
        body: 'The company data files live on a machine, shared on a local network or reached over a remote-access service, which is why the accountant\'s copy is usually authoritative.',
      },
      {
        title: 'Settled statutory formats',
        body: 'GST summaries, audit trail expectations and voucher conventions are familiar to Indian accountants, and that familiarity has real value at filing time.',
      },
    ],
    oursBetter: [
      {
        title: 'When the bill is raised away from the books',
        body: 'Counter billing, website orders and field jobs are where the day actually happens. AINOS starts there, and the invoice, stock movement and tax record come out of the same document.',
      },
      {
        title: 'When several people need different views',
        body: 'A counter operator, a warehouse clerk and an accountant should not see the same screen. Each person gets a role-scoped view of one shared record instead of a copy of a file.',
      },
      {
        title: 'When the customer record has to work',
        body: 'Quotations, follow-ups and payment reminders sit beside the invoices they produced, rather than being tracked somewhere else and reconciled later.',
      },
    ],
    theirsBetter: [
      {
        title: 'Your accountant already files from it',
        body: 'If the person who files your GST returns works in Tally and expects the books there, moving the books is a decision about your accountant, not about tooling.',
      },
      {
        title: 'You want the books in one file you own',
        body: 'A single data file on your own machine, with no hosted dependency, is a legitimate requirement in some businesses and Tally answers it directly.',
      },
      {
        title: 'The work genuinely is only accounting',
        body: 'A business with no counter, no stock and no field team gets little from an operations suite. The quieter tool is the better tool there.',
      },
    ],
    table: [
      {
        area: 'Where the work begins',
        ours: 'The bill, order or job that starts the work; the books read from it.',
        theirs: 'A voucher entered into the books.',
      },
      {
        area: 'Where the data lives',
        ours: 'A hosted workspace, reached from any browser.',
        theirs: 'Company data files on your machine or local network.',
      },
      {
        area: 'Stock and billing',
        ours: 'One stock figure shared by counter, store, purchase orders and dispatch.',
        theirs: 'Inventory maintained inside the books, from vouchers.',
      },
      {
        area: 'Who can see what',
        ours: 'Role-scoped access per module for counter, warehouse, accounts and field teams.',
        theirs: 'Users and security groups over the shared data file.',
      },
      {
        area: 'GST invoicing',
        ours: 'Included, with HSN, tax split and e-invoice fields on the invoice itself.',
        theirs: 'Handled through the GST features licensed in your edition.',
      },
      {
        area: 'Working with each other',
        ours: 'Exports in Tally format so the accountant is not re-keying anything.',
        theirs: 'Imports the Tally-format file that AINOS produces.',
      },
    ],
    moveNotes: [
      {
        title: 'You do not have to pick one',
        body: 'The common arrangement is billing, stock and collection in AINOS with a Tally-format export for the accountant. Both records agree because one was derived from the other.',
      },
      {
        title: 'Start with the month, not the decade',
        body: 'Run the current month\'s invoices in AINOS while the closed years stay where they are. History is rarely worth migrating; the next invoice is.',
      },
      {
        title: 'Keep the numbers you are asked for',
        body: 'Day book, ledgers and GST summaries are produced from AINOS so an auditor\'s question does not send anyone back to a second system.',
      },
    ],
    faqs: [
      {
        question: 'Can I use AINOS and Tally at the same time?',
        answer:
          'Yes, and most businesses do. Billing, stock and customer records run in AINOS, and a Tally-format export carries the accounting entries across so the person filing GST works from their usual file.',
      },
      {
        question: 'Does AINOS replace my accountant?',
        answer:
          'No. It changes what the accountant receives. Instead of asking for missing bills and rebuilding a month from memory, they get a record that was written as the work happened.',
      },
      {
        question: 'What happens to my old Tally data?',
        answer:
          'It can stay in Tally. Closed periods rarely need to move. AINOS can import opening balances and masters so the new records start from a correct position rather than an empty one.',
      },
    ],
  },
  {
    slug: 'zoho-books',
    name: 'Zoho Books',
    fullName: 'Zoho Books',
    category: 'Cloud accounting inside the Zoho app family',
    icon: Cloud,
    metaTitle: 'AINOS vs Zoho Books — Suite or Accounting App?',
    metaDescription:
      'How AINOS compares with Zoho Books: where a cloud accounting app is enough, where running billing, stock, payroll and CRM in one workspace changes the outcome.',
    keywords: ['AINOS vs Zoho Books', 'Zoho Books alternative India', 'business suite vs accounting app', 'Zoho One alternative'],
    eyebrow: 'Comparison',
    headline: 'One accounting app, or one record behind every app?',
    summary:
      'Zoho Books is accounting done well. The question is whether your business stops at accounting.',
    intro:
      'Choosing an accounting app is easy to justify: it does the books. The harder question is what happens to the stock, the payroll and the customer conversation, which are usually in separate tools with separate logins and separate versions of the truth.',
    builtAround: [
      {
        title: 'Accounting as the product',
        body: 'Invoices, expenses, bank feeds and reports are the core, with the rest of the family available as separate apps that you enable individually.',
      },
      {
        title: 'A large app family',
        body: 'The advantage of Zoho is breadth across a catalogue of apps, which is useful when you already live inside that catalogue.',
      },
      {
        title: 'Cloud from the start',
        body: 'Browser-based access with no desktop install, so a distributed team can reach the books without remote-access tools.',
      },
    ],
    oursBetter: [
      {
        title: 'When operations and accounts must agree',
        body: 'A counter sale, a website order and a stock transfer all move the same inventory record that the invoice reads from. Nobody reconciles two systems at month end.',
      },
      {
        title: 'When Indian statutory work is routine',
        body: 'GST splits with HSN, EPF and ESI on payroll, and Tally-format export are part of the product rather than an add-on to configure.',
      },
      {
        title: 'When one login should be enough',
        body: 'Finance, stock, people, customers and projects sit in one workspace with one access model, instead of being separate subscriptions that each need their own setup.',
      },
    ],
    theirsBetter: [
      {
        title: 'You already run the Zoho catalogue',
        body: 'If your mail, CRM and support already sit in that family, adding accounting there keeps everything in one vendor relationship and one admin console.',
      },
      {
        title: 'You want a pure accounting tool',
        body: 'A team that only needs books, with operations handled elsewhere and working well, gains little from moving.',
      },
      {
        title: 'You operate outside India',
        body: 'A business with multi-country entities and reporting obligations should weigh the international accounting depth of an established global product.',
      },
    ],
    table: [
      {
        area: 'Scope',
        ours: 'Billing, stock, dispatch, people, customers, projects and content in one workspace.',
        theirs: 'Accounting at the centre, with other functions in sibling apps.',
      },
      {
        area: 'Shared records',
        ours: 'One customer, item and stock record read by every module.',
        theirs: 'Shared across apps you enable and connect.',
      },
      {
        area: 'Indian compliance detail',
        ours: 'GST, HSN, e-invoice fields, EPF, ESI and professional tax built in.',
        theirs: 'GST handled within the India edition of the accounting app.',
      },
      {
        area: 'Access model',
        ours: 'Roles scoped per module inside one company workspace.',
        theirs: 'Per-app users and roles.',
      },
      {
        area: 'Billing to collection',
        ours: 'Quotation, invoice, payment link and reminder on the same record.',
        theirs: 'Invoice, payment and reminder inside the books.',
      },
      {
        area: 'Counting the cost',
        ours: 'One subscription for the apps you switch on.',
        theirs: 'Priced app by app as you add them.',
      },
    ],
    moveNotes: [
      {
        title: 'Compare the whole stack',
        body: 'The useful comparison is not one app against one suite. Add up every tool currently doing a job, then compare that total with a single workspace.',
      },
      {
        title: 'Bring a real month across',
        body: 'Run one month of invoices and one stock cycle before deciding. Feature lists agree with everyone; a month of real work does not.',
      },
      {
        title: 'Keep the integrations that matter',
        body: 'Payment links, GST lookups and email should keep working through the switch, so check those specifically rather than assuming parity.',
      },
    ],
    faqs: [
      {
        question: 'Is AINOS only an accounting product?',
        answer:
          'No. Accounting is one app inside a workspace that also covers counter billing, eCommerce, inventory, manufacturing, people and payroll, CRM, projects and AI Studio. Finance is where most businesses start, not where the suite ends.',
      },
      {
        question: 'Can I move my data from Zoho Books?',
        answer:
          'Customer and item masters plus opening balances can be imported so the first invoice in AINOS starts from a correct position. Historical transactions are usually left where they are.',
      },
      {
        question: 'Do I need every module?',
        answer:
          'No. You switch on the apps you use and pay for those. A business that only needs billing, stock and GST runs those three and ignores the rest.',
      },
    ],
  },
  {
    slug: 'vyapar',
    name: 'Vyapar',
    fullName: 'Vyapar',
    category: 'Mobile-first GST billing for small traders',
    icon: Smartphone,
    metaTitle: 'AINOS vs Vyapar — When Billing Is Not Enough',
    metaDescription:
      'A fair comparison of AINOS and Vyapar for Indian small businesses: where a phone billing app is the right size, and when stock, payroll and teams need one shared workspace.',
    keywords: ['AINOS vs Vyapar', 'Vyapar alternative', 'GST billing app comparison India', 'billing software for small business India'],
    eyebrow: 'Comparison',
    headline: 'A billing app on a phone, or the business behind it?',
    summary:
      'Vyapar is quick to bill on. The comparison only matters once more than one person touches the same work.',
    intro:
      'For a single owner billing a few invoices a day, a phone app is hard to beat. The trade-off shows up later: the second person at the counter, the warehouse that counts differently, the salary sheet in another file.',
    builtAround: [
      {
        title: 'Speed on a phone',
        body: 'The flow is designed for a shop owner raising a bill quickly, with the phone as the primary device.',
      },
      {
        title: 'Billing plus a ledger',
        body: 'Invoicing, party balances and reminders cover the day-to-day of a trading business without asking the user to learn accounting.',
      },
      {
        title: 'Low setup effort',
        body: 'Little configuration before the first bill, which is the main reason these tools spread by word of mouth.',
      },
    ],
    oursBetter: [
      {
        title: 'When a second person needs access',
        body: 'A counter operator, an accountant and an owner need different screens over the same records. Roles and access are part of the workspace, not an afterthought.',
      },
      {
        title: 'When stock lives in more than one place',
        body: 'Stock per location, transfers and purchase orders keep one quantity that the counter, the store and dispatch all read.',
      },
      {
        title: 'When payroll and people arrive',
        body: 'Attendance, leave, EPF and ESI run in the same workspace as the invoices, so the salary sheet is not rebuilt in a separate file each month.',
      },
    ],
    theirsBetter: [
      {
        title: 'You bill alone, from your phone',
        body: 'One person, a handful of invoices a day and no team to coordinate is exactly the case a mobile billing app handles well, with very little to learn.',
      },
      {
        title: 'You want the smallest possible surface',
        body: 'A suite is a decision. If the need is genuinely a bill and a balance, adding modules you will not open is friction, not progress.',
      },
      {
        title: 'You bill on the move most of the day',
        body: 'A phone-first flow built around a single user stays faster for that pattern than a workspace designed for a team.',
      },
    ],
    table: [
      {
        area: 'Primary device',
        ours: 'Browser workspace for desktop, tablet and phone.',
        theirs: 'Phone-first, built around one user.',
      },
      {
        area: 'Number of people',
        ours: 'Role-scoped users across counter, store, accounts and field.',
        theirs: 'Aimed at the owner; sharing is more limited.',
      },
      {
        area: 'Stock locations',
        ours: 'Multiple locations with transfers and reorder levels.',
        theirs: 'Stock maintained against the item list.',
      },
      {
        area: 'Payroll',
        ours: 'Attendance, leave, EPF, ESI and payslips in the same workspace.',
        theirs: 'Outside the billing flow.',
      },
      {
        area: 'Customer follow-up',
        ours: 'Leads, deals, quotations and reminders beside the invoices.',
        theirs: 'Party balances and payment reminders.',
      },
      {
        area: 'Tax records',
        ours: 'GST invoices, HSN, tax split and GST-ready reports.',
        theirs: 'GST invoices with the reports the app provides.',
      },
    ],
    moveNotes: [
      {
        title: 'Start at the second counter',
        body: 'The natural moment to move is when a second person starts billing. Run the counter in AINOS and keep the phone app only if a specific flow still needs it.',
      },
      {
        title: 'Import masters, not history',
        body: 'Items, customers and opening balances are enough to start. Old bills rarely need to travel.',
      },
      {
        title: 'Decide by headcount, not by habit',
        body: 'If everyone doing the work could share one login today without a problem, the smaller tool is fine. If not, the workspace is the point.',
      },
    ],
    faqs: [
      {
        question: 'Is AINOS more complicated than a billing app?',
        answer:
          'It has more in it, so the first screen asks for a little more. The way to keep it simple is to switch on only billing and stock, and add other apps when the work arrives rather than before.',
      },
      {
        question: 'Can I still bill from my phone?',
        answer:
          'Yes. The workspace is browser-based and works on a phone, so billing does not require sitting at a desk. The difference is that the same record is available to everyone else at the same time.',
      },
      {
        question: 'What if I am a single owner with no staff?',
        answer:
          'Then the honest answer is that a billing app covers your day. AINOS earns its place when stock, payroll, customers or a second person enter the picture.',
      },
    ],
  },
  {
    slug: 'busy',
    name: 'Busy',
    fullName: 'Busy Accounting Software',
    category: 'Indian accounting and inventory software for distribution and manufacturing',
    icon: BookOpen,
    metaTitle: 'AINOS vs Busy — Accounting Depth or Business Coverage?',
    metaDescription:
      'Comparing AINOS and Busy for Indian distribution and manufacturing businesses: where voucher-based accounting fits, and where operations, people and billing need one workspace.',
    keywords: ['AINOS vs Busy', 'Busy accounting alternative', 'distribution billing software India', 'manufacturing accounting software'],
    eyebrow: 'Comparison',
    headline: 'Busy is built for the books and the godown. AINOS is built for the whole day.',
    summary:
      'Both handle stock and GST. The difference is where the record starts and how many teams write to it.',
    intro:
      'Distribution and manufacturing businesses carry the heaviest records in any Indian company: item masters, batches, godowns, orders, challans and tax. This page is about which tool carries them with fewer people re-typing them.',
    builtAround: [
      {
        title: 'Voucher-driven accounting',
        body: 'Transactions are entered as documents and the reports are produced from them, with inventory and tax close beside the books.',
      },
      {
        title: 'Established in distribution',
        body: 'The product has a long history with traders, distributors and small manufacturers, which is why its conventions are widely understood.',
      },
      {
        title: 'Installed and operated locally',
        body: 'It runs on a machine in your office, with the data you maintain on it.',
      },
    ],
    oursBetter: [
      {
        title: 'When the order, the stock and the bill are one chain',
        body: 'A purchase order, a sales order, a challan and an invoice read the same item and the same quantity, so the dispatch and the bill cannot disagree.',
      },
      {
        title: 'When the field team writes to the same record',
        body: 'Field jobs, fleet logs and service visits sit in the same workspace as the customer and the invoice they belong to.',
      },
      {
        title: 'When people data is part of the same business',
        body: 'Attendance, leave, EPF and ESI come from the same employees the rest of the workspace refers to, rather than a payroll file maintained separately.',
      },
    ],
    theirsBetter: [
      {
        title: 'You want a local installation',
        body: 'Some businesses want the software and the data on their own machine in their own office. Busy answers that directly and a hosted workspace does not.',
      },
      {
        title: 'Your team already knows it',
        body: 'Retraining is a real cost. Where the existing team is fluent and the process is stable, familiarity can outweigh a broader product.',
      },
      {
        title: 'The need is accounting plus inventory only',
        body: 'If there is no counter, no field team and no payroll in scope, the extra surface of a suite is not earning anything for you.',
      },
    ],
    table: [
      {
        area: 'Document chain',
        ours: 'Order to challan to invoice to payment on the same record.',
        theirs: 'Documents entered into the books, with reports drawn from them.',
      },
      {
        area: 'Installation',
        ours: 'Hosted workspace, no server in your office.',
        theirs: 'Installed locally on your machine.',
      },
      {
        area: 'Warehouses',
        ours: 'Stock per location with transfers between them.',
        theirs: 'Godown and stock maintained inside the product.',
      },
      {
        area: 'Field and service work',
        ours: 'Jobs, fleet logs and visits in the same workspace.',
        theirs: 'Outside the accounting flow.',
      },
      {
        area: 'Payroll',
        ours: 'Attendance, leave, EPF, ESI and payslips included.',
        theirs: 'Handled separately.',
      },
      {
        area: 'Working with your accountant',
        ours: 'Tally-format export and GST-ready reports.',
        theirs: 'Reports and formats your accountant may already use.',
      },
    ],
    moveNotes: [
      {
        title: 'Pick the busiest chain',
        body: 'Choose the document flow that involves the most people, usually order to dispatch to invoice, and move that first. Everything else follows the records it creates.',
      },
      {
        title: 'Open on masters',
        body: 'Items, parties, HSN codes and opening stock are what a correct first invoice depends on. Load those before the first bill, not after.',
      },
      {
        title: 'Give the accountant a familiar file',
        body: 'A Tally-format export keeps the statutory side in the shape the filing person expects, which removes the main objection to switching.',
      },
    ],
    faqs: [
      {
        question: 'Does AINOS handle godown and batch-level stock?',
        answer:
          'Stock is tracked per location with transfers and reorder levels, and manufacturing covers bills of material, work orders and work centres. Batch and expiry handling depends on the item setup you configure, so confirm the specific pattern with the team.',
      },
      {
        question: 'Can AINOS run without a server in my office?',
        answer:
          'Yes. It is a hosted workspace reached from a browser, so there is no machine to maintain and no remote-access setup for staff working from elsewhere.',
      },
      {
        question: 'Is it painful to leave an installed accounting product?',
        answer:
          'The records that hurt to rebuild are usually the open ones: pending orders, unpaid invoices and current stock. Closed history can stay where it is, which makes the move smaller than it looks.',
      },
    ],
  },
  {
    slug: 'erpnext',
    name: 'ERPNext',
    fullName: 'ERPNext',
    category: 'Open-source, self-hosted ERP',
    icon: Boxes,
    metaTitle: 'AINOS vs ERPNext — Managed Suite or Self-Hosted ERP',
    metaDescription:
      'ERPNext gives you an open-source ERP you host yourself. AINOS gives you a managed workspace tuned for Indian GST, payroll and billing. How to choose between them.',
    keywords: ['AINOS vs ERPNext', 'ERPNext alternative hosted', 'self-hosted ERP India', 'open source ERP comparison'],
    eyebrow: 'Comparison',
    headline: 'Owning the source, or owning the outcome?',
    summary:
      'ERPNext is a capable ERP you run. AINOS is a managed suite you use.',
    intro:
      'These two products differ less in features than in who carries the work. ERPNext asks you for a server, an administrator and a willingness to configure. This page is about whether that trade is right for you.',
    builtAround: [
      {
        title: 'Open source and yours to change',
        body: 'You receive the source, so customisation is limited by your team rather than by a vendor roadmap.',
      },
      {
        title: 'Self-hosted by design',
        body: 'Running it means a server, upgrades, backups and an administrator who understands the stack.',
      },
      {
        title: 'Broad ERP coverage',
        body: 'A wide module set covers accounting, stock, manufacturing, projects, HR and support in one application.',
      },
    ],
    oursBetter: [
      {
        title: 'You would rather not run a server',
        body: 'There is no install, no upgrade window and no backup job to own. The workspace is managed, and the only thing you operate is the business.',
      },
      {
        title: 'Indian statutory work is the baseline',
        body: 'GST splits with HSN, e-invoice fields, EPF and ESI payroll, and Tally-format export are the shape of the product, not a configuration project.',
      },
      {
        title: 'You want to start this week',
        body: 'An agentic suite that prepares the next step, with a person approving it, is usable on the first day rather than after an implementation phase.',
      },
    ],
    theirsBetter: [
      {
        title: 'You need to change the source',
        body: 'If your process genuinely departs from standard practice and you have developers to support it, owning the code is a real advantage.',
      },
      {
        title: 'You have in-house infrastructure',
        body: 'A team that already runs servers, monitors backups and patches systems absorbs the operating cost without noticing it.',
      },
      {
        title: 'You need a module AINOS does not cover',
        body: 'If a specific capability sits outside this suite, an open-source ERP can be extended to reach it where a managed product cannot.',
      },
    ],
    table: [
      {
        area: 'Who runs it',
        ours: 'Managed. No server, patch or backup job on your side.',
        theirs: 'You do, on infrastructure you provide.',
      },
      {
        area: 'Getting started',
        ours: 'Create a company, add GST details, raise the first invoice.',
        theirs: 'Provision, install, configure and then implement.',
      },
      {
        area: 'Customisation',
        ours: 'Configuration inside the product.',
        theirs: 'Code-level changes are possible because you hold the source.',
      },
      {
        area: 'Indian compliance',
        ours: 'GST, HSN, e-invoice fields, EPF, ESI and professional tax built in.',
        theirs: 'Available through the regional setup and localisation work.',
      },
      {
        area: 'Upgrades',
        ours: 'Handled by the provider.',
        theirs: 'Planned and tested by your team.',
      },
      {
        area: 'Cost shape',
        ours: 'A subscription per workspace and the apps switched on.',
        theirs: 'No licence fee, with hosting and staff time as the real cost.',
      },
    ],
    moveNotes: [
      {
        title: 'Price the people, not the licence',
        body: 'A self-hosted ERP with no licence fee still needs an administrator. The fair comparison includes that salary or the hours it takes from someone who already has a job.',
      },
      {
        title: 'Write down the customisations you actually need',
        body: 'Most requested changes are configuration, not code. If the list is short and procedural, a managed suite usually covers it.',
      },
      {
        title: 'Judge the first month',
        body: 'The useful test is how quickly a real invoice, a real payslip and a real dispatch go through. Implementation length is the cost that rarely appears in a feature table.',
      },
    ],
    faqs: [
      {
        question: 'Is AINOS open source?',
        answer:
          'No. It is a managed commercial product, which is what removes the server, upgrade and backup work. The trade is configuration instead of code-level control.',
      },
      {
        question: 'Can I export my data if I leave?',
        answer:
          'Records are exportable, including GST-ready reports and a Tally-format file for accounting. Your data is not held hostage by the choice of tool.',
      },
      {
        question: 'What if my process is unusual?',
        answer:
          'Describe it before deciding. If it can be expressed as configuration inside the suite, it fits. If it needs new code, an open-source ERP is the more honest answer and this page says so.',
      },
    ],
  },
  {
    slug: 'spreadsheets-and-whatsapp',
    name: 'Spreadsheets and WhatsApp',
    fullName: 'Excel, Google Sheets and WhatsApp groups',
    category: 'Files, chat threads and a separate billing app',
    icon: Table2,
    metaTitle: 'AINOS vs Spreadsheets and WhatsApp Groups',
    metaDescription:
      'Spreadsheets and WhatsApp cost nothing to start and stop scaling quickly. Here is where they genuinely work, and the point at which one shared record saves more than it costs.',
    keywords: ['spreadsheet vs business suite', 'replace excel with business software', 'WhatsApp order management', 'small business record keeping India'],
    eyebrow: 'Comparison',
    headline: 'The spreadsheet is not the problem. Three copies of it are.',
    summary:
      'Sheets and chat groups are how most Indian businesses actually run. This page is about when that stops being enough.',
    intro:
      'Every business starts here, and there is nothing wrong with it. A sheet is flexible, everyone can open it, and it asks for no commitment. The failure is never the format. It is that a second copy appears, and then a third, and nobody knows which one is true.',
    builtAround: [
      {
        title: 'Total flexibility',
        body: 'Any column can be added and any process can be written down. Nothing has to be explained to a vendor.',
      },
      {
        title: 'No subscription',
        body: 'The tools are already on the laptop, so the cost of trying them is time rather than money.',
      },
      {
        title: 'Orders arrive where conversations happen',
        body: 'A WhatsApp order is a real order. It arrives with the customer, the photo and the delivery instruction in one place.',
      },
    ],
    oursBetter: [
      {
        title: 'When there is more than one copy',
        body: 'One invoice, one stock figure and one customer record, written once and read by everyone. No version question at the end of the month.',
      },
      {
        title: 'When a tax document has to be correct',
        body: 'A GST invoice with HSN and a tax split is generated by the system, and the same numbers feed the GST-ready reports instead of being rebuilt from a sheet.',
      },
      {
        title: 'When someone leaves',
        body: 'Knowledge in a chat thread leaves with the phone that held it. Knowledge in a workspace stays, with who changed what and when.',
      },
    ],
    theirsBetter: [
      {
        title: 'The volume really is small',
        body: 'A handful of invoices a month does not justify a system. A sheet is faster to change and nobody has to be trained.',
      },
      {
        title: 'The process is genuinely unusual',
        body: 'If the business runs on a workflow no standard product models, forcing it into one costs more than the sheet does.',
      },
      {
        title: 'You are still deciding what the process is',
        body: 'Writing it in a sheet first is sensible. A suite is worth adopting once the process has settled, not while it is being invented.',
      },
    ],
    table: [
      {
        area: 'One record',
        ours: 'Invoices, stock, customers and payments share one source.',
        theirs: 'Each file is its own copy, reconciled by hand.',
      },
      {
        area: 'Tax documents',
        ours: 'GST invoices generated with HSN and tax split; reports follow.',
        theirs: 'Built per file, reviewed by eye.',
      },
      {
        area: 'Who changed what',
        ours: 'Edits sit against the record and the person who made them.',
        theirs: 'A cell changes quietly; the conversation scrolls away.',
      },
      {
        area: 'Orders from chat',
        ours: 'Captured as orders against the customer and the stock.',
        theirs: 'Read, retyped, and often lost in the thread.',
      },
      {
        area: 'When someone is away',
        ours: 'The workspace has the answer.',
        theirs: 'The answer was on their phone.',
      },
      {
        area: 'Cost to start',
        ours: 'A subscription and a little setup.',
        theirs: 'Nothing beyond the tools already in use.',
      },
    ],
    moveNotes: [
      {
        title: 'Keep the sheet that works',
        body: 'Plenty of good analysis belongs in a sheet. The move is about the shared record, not about deleting spreadsheets from your business.',
      },
      {
        title: 'Move one document flow first',
        body: 'Start with the invoice, because it touches stock, tax and the customer at once. Once that record is right, the rest have something to join.',
      },
      {
        title: 'Do not migrate the history',
        body: 'Import items, customers and opening balances. Old files close where they are, which keeps the change small enough to finish.',
      },
    ],
    faqs: [
      {
        question: 'Can I still download my data as a sheet?',
        answer:
          'Yes. Reports and records export to spreadsheet formats, so an accountant or an owner who prefers to analyse in a sheet keeps that option.',
      },
      {
        question: 'Will this slow my team down at first?',
        answer:
          'The first invoices take longer than a familiar sheet. That cost is real and worth expecting. The gain comes when nobody reconciles two copies at month end.',
      },
      {
        question: 'What should I do with WhatsApp orders?',
        answer:
          'Keep taking them. The change is that the order is written into the workspace against the customer and the stock, so the conversation is no longer the only record of it.',
      },
    ],
  },
];

export const COMPARISON_SLUGS = COMPARISONS.map((comparison) => comparison.slug);

export function getComparison(slug: string): Comparison | undefined {
  return COMPARISONS.find((comparison) => comparison.slug === slug);
}
