export interface FaqItem {
  question: string;
  answer: string;
}

const WHAT_IS_AINOS: FaqItem = {
  question: 'What is AINOS?',
  answer:
    'AINOS — also written AINOSSUITE, at ainossuite.com — is an agentic business suite from Yurekh Solutions Private Limited. It connects GST billing and accounting, CRM, inventory, HR and payroll, marketing, projects, helpdesk and AI tools in one workspace, so teams stop moving the same data between disconnected apps and agents prepare the next step.',
};

const WHAT_IS_AGENTIC: FaqItem = {
  question: 'What does agentic mean in AINOS?',
  answer:
    'Agentic means the suite prepares the work instead of waiting for every click. It drafts invoices and quotations from records that already exist, drafts reminders for overdue payments, categorises expenses, assembles GSTR-ready summaries and suggests the next follow-up. A person approves what leaves the business.',
};

const WHICH_APPS: FaqItem = {
  question: 'Which apps are included in AINOS?',
  answer:
    'The suite includes AINOS Finance, Accounting, CRM, Inventory, People (HR and payroll), Campaigns (marketing), Desk, Projects and AI Studio. AINOS One includes the full app set in a single subscription.',
};

const INDIVIDUAL_APPS: FaqItem = {
  question: 'Can I choose individual apps instead of the full suite?',
  answer:
    'Yes. Workspaces such as CRM, Finance, Accounting, People, Marketing and Point of Sale can be subscribed to separately — ₹2,999 per seat per month in India, $15 to $45 elsewhere. AINOS One remains the complete option: every app and AI Studio in one subscription for ₹2,999 per month in India, priced in your local currency elsewhere.',
};

const TALLY_IMPORT: FaqItem = {
  question: 'Can I import data from Tally or Excel?',
  answer:
    'Yes. Customer, product and ledger data can be imported from Tally or Excel so history is not retyped. Finance plans also support exporting ledgers back to Tally-compatible formats.',
};

const GST_SUPPORT: FaqItem = {
  question: 'Does AINOS support GST compliance?',
  answer:
    'AINOS is GST-native: invoices carry automatic CGST, SGST and IGST splits, HSN or SAC codes and tax rates. GSTR-1 and GSTR-3B-ready summaries can be generated from the same invoice and purchase data for review by your accountant.',
};

const DATA_PROTECTION: FaqItem = {
  question: 'How is my business data protected?',
  answer:
    'Traffic between your browser and AINOS uses HTTPS, accounts are protected by sign-in controls, and company data is scoped to the people your team authorises. The Privacy Policy lists the managed infrastructure providers used for hosting, files and email.',
};

const GETTING_STARTED: FaqItem = {
  question: 'How do I get started?',
  answer:
    'Create your business account, add your company and GST details, choose the apps you need and invite your team. You can import existing customers, products and ledgers when you are ready.',
};

const MOBILE: FaqItem = {
  question: 'Does AINOS work on mobile?',
  answer:
    'Yes. The public pages and the signed-in workspace use responsive layouts, so core workflows such as invoices, contacts, tasks and approvals can be opened from a phone or tablet browser.',
};

const MULTI_COMPANY: FaqItem = {
  question: 'Can AINOS handle more than one branch or business?',
  answer:
    'Multi-branch workflows are available on higher finance plans, and the platform supports separate company workspaces. For a group structure, contact the team so the right plan and access model can be mapped before migration.',
};

const WHO_FOR: FaqItem = {
  question: 'Who is AINOS built for?',
  answer:
    'AINOS is built for small and mid-sized businesses that have outgrown spreadsheets or a collection of unrelated tools. It fits service businesses, agencies, retailers, distributors, manufacturers and growing startups.',
};

const GST_REPORTS: FaqItem = {
  question: 'Are GST reports ready to file?',
  answer:
    'AINOS prepares GSTR-1 and GSTR-3B-ready summaries with tax split by rate and B2B or B2C breakup. Your accountant should review the figures before filing on the government portal.',
};

const E_INVOICE: FaqItem = {
  question: 'Does AINOS create e-invoices?',
  answer:
    'AINOS generates GST-compliant invoices with the fields required for e-invoicing workflows. The applicable e-invoice process depends on your turnover and registration, so confirm the current requirement with your tax adviser.',
};

const PAYMENT_REMINDERS: FaqItem = {
  question: 'Can AINOS track unpaid invoices and send reminders?',
  answer:
    'Yes. The finance workspace shows outstanding and overdue invoices, ageing information and reminder actions so receivables do not depend on a separate spreadsheet.',
};

const DATA_OWNERSHIP: FaqItem = {
  question: 'Who owns the data I put into AINOS?',
  answer:
    'You own your business data. AINOS processes it to provide the service, and export options are available so your records are not locked inside the platform. The Privacy Policy explains retention, deletion and vendor processing.',
};

const ACCESS_CONTROL: FaqItem = {
  question: 'Can I control what each team member sees?',
  answer:
    'Yes. Accounts use role-based access and company-scoped data, so owners, accounts, sales and operations can be given different levels of access instead of sharing one password.',
};

const AI_DATA: FaqItem = {
  question: 'How should AI output be used?',
  answer:
    'AI tools help draft content, extract document data and summarise information, but their output should be reviewed before it is sent, filed or used for a compliance decision. AI actions consume credits from your plan.',
};

const HOSTING: FaqItem = {
  question: 'Where is AINOS hosted?',
  answer:
    'AINOS runs on managed cloud infrastructure. The Privacy Policy names the current providers for database hosting, file storage, email delivery and AI processing, along with how each is used.',
};

export const TRIAL: FaqItem = {
  question: 'Is there a trial?',
  answer:
    'New companies can start a 14-day AINOS One trial after registration. The trial opens the full app set so the team can test connected workflows before choosing a subscription.',
};

export const PRICING: FaqItem = {
  question: 'How much does AINOS cost?',
  answer:
    'AINOS One includes every business app and AI Studio in one subscription, priced in your local currency. Single workspaces can also be subscribed to per seat, and the pricing page lists both.',
};

export const PER_TOOL: FaqItem = {
  question: 'Can I buy a single tool instead of the full suite?',
  answer:
    'Yes. Workspaces such as CRM, Finance, Accounting, People and Marketing are available individually — ₹2,999 per seat per month in India, $15 to $45 per seat per month elsewhere — with annual billing charging 10 months for the year. AI actions consume credits, and top-up packs start at $1.50 for 100 credits. AINOS One still includes every app and AI Studio in one subscription for ₹2,999 per month in India.',
};

export const CREDITS: FaqItem = {
  question: 'What are AI credits?',
  answer:
    'AI actions such as content generation, document extraction and audits consume credits. Each subscription includes an allowance, and the billing area shows the balance and usage for your workspace.',
};

export const CHANGE_PLAN: FaqItem = {
  question: 'Can I change or cancel my plan?',
  answer:
    'You can move to a different app selection as your team changes. For cancellation, billing adjustments or a custom plan, contact connect@ainossuite.com and the team will confirm the options under the Terms and Conditions.',
};

export const CUSTOM_PLAN: FaqItem = {
  question: 'Do you offer a custom or enterprise plan?',
  answer:
    'Yes. Multi-branch operations, custom integrations, API access and dedicated account management can be scoped for larger teams. Email connect@ainossuite.com with your requirements.',
};

const SUPPORT: FaqItem = {
  question: 'How do I get support?',
  answer:
    'Email connect@ainossuite.com with your company name, the screen involved and what you expected to happen. Include a screenshot where possible so the team can reproduce the issue faster.',
};

const IMPORT_TIME: FaqItem = {
  question: 'Can I bring existing customers and stock across?',
  answer:
    'Yes. AINOS supports importing customer, product and opening-stock data from spreadsheet or Tally formats. Start with a small sample, verify the mapping, then import the full file.',
};

const GST_RETURNS: FaqItem = {
  question: 'Does AINOS file GST returns for me?',
  answer:
    'AINOS prepares the data. Invoices carry the tax split, HSN codes and place of supply, and Accounting produces GST-ready summaries for the period. Filing on the GST portal stays with you or your accountant, and the forms depend on your registration, so confirm the current requirement with your adviser.',
};

const PAYROLL_STATUTORY: FaqItem = {
  question: 'Can payroll calculate PF, ESI and professional tax?',
  answer:
    'Yes. Payroll settings store the provident fund rate and wage ceiling, the ESI rate and ceiling, and the professional tax for your state. Each payslip is computed from that configuration, so the deductions can be checked before the run is released.',
};

const EWAY_BILL: FaqItem = {
  question: 'Do invoices carry e-way bill details?',
  answer:
    'Invoices and delivery challans include fields for the e-way bill number and transport details, and templates can print the terms your business uses. The e-way bill itself is generated on the government portal; AINOS keeps the reference beside the dispatch record.',
};

const COMPLIANCE_CALENDAR: FaqItem = {
  question: 'How are compliance due dates tracked?',
  answer:
    'The compliance calendar holds tasks with a category, due date and owner, and the documents attached to them stay in the workspace vault. It is a reminder and record system for your team, not a filing or legal service.',
};

const PAYMENT_LINK: FaqItem = {
  question: 'Do payment links work with UPI?',
  answer:
    'A payment link carries the invoice amount, and the payer records the UPI reference after transferring. The reference and status stay attached to that invoice, so reconciliation does not depend on a screenshot.',
};

// A brand-disambiguation FAQ used to sit here, asking and answering whether this
// product is the same company as a US robotics business. It is deliberately gone.
// No customer ever typed that question, and because these arrays feed FAQPage
// markup, Google could render the other company's name and stock ticker as an
// expanded answer underneath our own search result - advertising an unrelated
// firm to a buyer at the exact moment of decision, and implying we were the
// imitator. The distinction is still published, but only where machines read it:
// disambiguatingDescription in src/app/layout.tsx and the llms.txt documents.
// Do not move it back into a list a person can see.

/**
 * The one-word brand token, defined in its own answer. People type "ainossuite"
 * because it is the domain, and Google reads a token it has almost no corpus for
 * as a misspelling — so the exact string has to open an indexed sentence, not
 * only appear inside the URL.
 */
const WHAT_IS_AINOSSUITE: FaqItem = {
  question: 'What is AINOSSUITE?',
  answer:
    'AINOSSUITE is the one-word brand name of AINOS, the agentic business suite sold from ainossuite.com. The two spellings describe the same product and the same login: GST invoicing and accounting, CRM, inventory, HR and payroll, point of sale, marketing and AI agents in one workspace, built by Yurekh Solutions Private Limited in Mumbai.',
};

const WHY_AINOSSUITE_DOMAIN: FaqItem = {
  question: 'Why is AINOS at ainossuite.com instead of ainos.com?',
  answer:
    'AINOS is sold and supported from ainossuite.com, and "AINOSSUITE" is the single-word brand form used for it. The ainos.com domain is not ours and has never been - it belongs to an unrelated business in a different industry, so the domain that matches the product name is the one we operate from. Every AINOS login, invoice, support thread and legal page lives on ainossuite.com.',
};

const WHO_BUILDS_AINOS: FaqItem = {
  question: 'Who builds and operates AINOS?',
  answer:
    'AINOS Private Limited is the brand holder; the platform is built and operated by Yurekh Solutions Private Limited in Mumbai, which has been delivering software since 2018. Invoices, support and the Terms of Service are issued under the Yurekh Solutions entity, and enquiries reach connect@ainossuite.com.',
};

/**
 * Side-by-side facts about the name collision. Nothing renders this any more - the
 * customer-facing tables were taken down, because putting another company's name
 * and ticker in our own sales copy advertised them and planted doubt. It survives
 * for /llms-full.txt only, where an answer engine that merges the two is the whole
 * problem. Every entry stays a verifiable public fact, because a model quoting the
 * file is still quoting us.
 */
export const NOT_AINOS_INC_FACTS: { label: string; ainos: string; other: string }[] = [
  { label: 'Product', ainos: 'Agentic business suite: GST billing, accounting, CRM, inventory, HR, payroll, POS, AI agents.', other: 'Autonomous ground robots and drone-in-a-box systems for infrastructure inspection.' },
  { label: 'Company', ainos: 'AINOS Private Limited, operated by Yurekh Solutions Private Limited.', other: 'Ainos Inc., a publicly listed corporation (Nasdaq: AIMD), formerly Amarillo Biosciences.' },
  { label: 'Founded', ainos: 'Yurekh Solutions has been building software since 2018.', other: 'Previously named Amarillo Biosciences.' },
  { label: 'Headquarters', ainos: 'Mumbai, India.', other: 'United States.' },
  { label: 'Customers', ainos: 'Small and mid-sized businesses, CAs, retailers, distributors and service teams.', other: 'Enterprise and government infrastructure operators.' },
  { label: 'Website', ainos: 'ainossuite.com', other: 'ainos.com' },
];

/**
 * Brand-intent questions, reused on /ainos — the page that answers the bare
 * query "ainos" and its one-word form "ainossuite". Kept to the entity questions
 * so the same FAQPage block is not published twice with different contents
 * elsewhere on the site.
 */
export const BRAND_FAQS: FaqItem[] = [WHAT_IS_AINOS, WHAT_IS_AINOSSUITE, WHY_AINOSSUITE_DOMAIN, WHO_BUILDS_AINOS];

export const HOME_FAQS: FaqItem[] = [
  WHAT_IS_AINOS,
  WHAT_IS_AINOSSUITE,
  WHAT_IS_AGENTIC,
  WHICH_APPS,
  TALLY_IMPORT,
  GST_SUPPORT,
  DATA_PROTECTION,
  INDIVIDUAL_APPS,
];

export const FAQ_CATEGORIES: { id: string; title: string; intro: string; items: FaqItem[] }[] = [
  {
    id: 'product',
    title: 'Product and platform',
    intro: 'What AINOS is, who it fits and how the apps work together.',
    items: [WHAT_IS_AINOS, WHAT_IS_AINOSSUITE, WHY_AINOSSUITE_DOMAIN, WHO_BUILDS_AINOS, WHAT_IS_AGENTIC, WHICH_APPS, INDIVIDUAL_APPS, WHO_FOR, MOBILE, MULTI_COMPANY],
  },
  {
    id: 'brand',
    title: 'The AINOS name',
    intro: 'Which AINOS is which, and who stands behind the product.',
    items: [WHAT_IS_AINOS, WHAT_IS_AINOSSUITE, WHY_AINOSSUITE_DOMAIN, WHO_BUILDS_AINOS],
  },
  {
    id: 'finance',
    title: 'Finance, GST and inventory',
    intro: 'Billing, tax reports, imports and day-to-day operations.',
    items: [GST_SUPPORT, GST_REPORTS, E_INVOICE, TALLY_IMPORT, PAYMENT_REMINDERS, IMPORT_TIME],
  },
  {
    id: 'compliance',
    title: 'Compliance, payroll and logistics',
    intro: 'Returns, statutory payroll, dispatch documents and due dates.',
    items: [GST_RETURNS, PAYROLL_STATUTORY, EWAY_BILL, COMPLIANCE_CALENDAR, PAYMENT_LINK],
  },
  {
    id: 'data',
    title: 'Data and security',
    intro: 'Ownership, access, hosting and responsible use of AI.',
    items: [DATA_PROTECTION, DATA_OWNERSHIP, ACCESS_CONTROL, HOSTING, AI_DATA],
  },
  {
    id: 'plans',
    title: 'Plans and billing',
    intro: 'Trial, pricing, credits and changing your subscription.',
    items: [TRIAL, PRICING, PER_TOOL, CREDITS, CHANGE_PLAN, CUSTOM_PLAN],
  },
  {
    id: 'getting-started',
    title: 'Getting started',
    intro: 'From the first account to a working team workspace.',
    items: [GETTING_STARTED, SUPPORT],
  },
];

/**
 * Flattened for the FAQPage structured data on /faq. A question deliberately
 * appears in more than one category, so duplicates are collapsed here — the same
 * Question twice inside one FAQPage is what a rich-result report flags.
 */
export const ALL_FAQS: FaqItem[] = Array.from(
  new Map(FAQ_CATEGORIES.flatMap((category) => category.items).map((item) => [item.question, item])).values(),
);
