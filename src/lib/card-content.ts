import type { FaqItem } from '@/lib/faqs';

/**
 * Copy for the /card section — the prepaid corporate card and expense suite.
 *
 * Everything here describes a programme that is being prepared with an
 * RBI-licensed PPI issuer, not an issued card. The wording keeps the four
 * statutory figures (balance cap, ATM caps, ATM fees) and never claims the
 * card is live, so the pages cannot drift into a promise the issuer has not
 * confirmed.
 */

export type CardPage = {
  href: string;
  label: string;
  short: string;
  note: string;
};

export const CARD_PAGES: readonly CardPage[] = [
  {
    href: '/card/corporate-expense-card',
    label: 'Corporate expense card',
    short: 'Expense card',
    note: 'RuPay physical and virtual cards, the balance cap, ATM rules and the reconciliation trail.',
  },
  {
    href: '/card/spend-controls',
    label: 'Spend controls',
    short: 'Spend controls',
    note: 'Velocity limits, merchant-category locks and channel switches applied before money moves.',
  },
  {
    href: '/card/limits-and-fees',
    label: 'Limits and fees',
    short: 'Limits',
    note: 'The statutory balance cap, ATM ceilings, charges and the parts the issuer still sets.',
  },
  {
    href: '/card/gift-cards',
    label: 'Gift and reward cards',
    short: 'Gift cards',
    note: 'Single-load cards for incentives, festive bonuses and client gifting from the same wallet.',
  },
  {
    href: '/card/integrations',
    label: 'Inside the suite',
    short: 'In the suite',
    note: 'Travel, fleet, cloud, payroll, bills and bookkeeping settling through one wallet.',
  },
  {
    href: '/card/security',
    label: 'Security and disputes',
    short: 'Security',
    note: 'Freezing, blocking and replacing a card, plus who is allowed to load, approve and freeze.',
  },
  {
    href: '/card/compare',
    label: 'Compare',
    short: 'Compare',
    note: 'Where a prepaid company card differs from a bank credit card and a standalone expense tool.',
  },
  {
    href: '/card/onboarding',
    label: 'Onboarding and rollout',
    short: 'Onboarding',
    note: 'Company verification, wallet funding, employee KYC and a thirty-day department rollout.',
  },
];

export const PROGRAMME_STATUS =
  'AINOS is preparing a prepaid corporate card programme on top of the suite. Cards are issued through an RBI-licensed prepaid payment instrument (PPI) issuer and programme manager. The programme is in finalisation: no card is issued today, and the limits, fees and controls on these pages are the planned specification.';

export const PROGRAMME_STATUS_SHORT =
  'Programme blueprint. Cards will be issued through an RBI-licensed prepaid payment instrument issuer; nothing here is an issued card today.';

export const ATTRIBUTION =
  'AINOS Private Limited is Agentic Business Suite powered by Yurekh Solutions Private Limited.';

export const HUB_PILLARS = [
  {
    title: 'Prepaid, so the money is already the company’s',
    body: 'The wallet is funded from the company account before a card is used. There is no credit line to underwrite, no interest to accrue and no deposit to lock up, which is the part younger businesses find hardest to get from a bank.',
  },
  {
    title: 'Policy decided before the swipe',
    body: 'Limits, merchant categories and channels are set on the card. A driver card that reaches a fuel pump works; the same card at an electronics store does not, and the admin sees the attempt instead of finding it in a statement three weeks later.',
  },
  {
    title: 'One wallet behind the whole team',
    body: 'Travel, fleet, software subscriptions, branch petty cash and rewards draw from the same company balance, so finance answers “how much is out there” in one screen instead of four vendor portals.',
  },
];

export type LimitRow = {
  label: string;
  value: string;
  note: string;
};

export const CARD_LIMITS: readonly LimitRow[] = [
  {
    label: 'Network and format',
    value: 'RuPay EMV chip, plus an instant virtual card',
    note: 'Accepted at Indian card terminals, e-commerce gateways and ATMs that take the RuPay network.',
  },
  {
    label: 'Maximum card balance',
    value: '₹2,00,000 per card',
    note: 'The statutory cap for a Full-KYC prepaid payment instrument on the amount loaded and outstanding at any point.',
  },
  {
    label: 'Who can load funds',
    value: 'Company admin or finance controller',
    note: 'An employee cannot top up their own card. Money moves from the verified company wallet to the card.',
  },
  {
    label: 'ATM cash withdrawal',
    value: '₹2,000 per transaction · ₹10,000 per month',
    note: 'Switched off by default. An admin turns it on for a card and the monthly cap applies across the programme.',
  },
  {
    label: 'ATM cash fee',
    value: '₹25 plus GST per withdrawal',
    note: 'Debited at the time of the withdrawal, so the cost of cash access stays visible to the person using it.',
  },
  {
    label: 'ATM non-financial fee',
    value: '₹10 plus GST per request',
    note: 'Applies to balance enquiries, PIN changes and mini statements at an ATM.',
  },
  {
    label: 'Funding routes',
    value: 'NEFT, RTGS, IMPS or UPI',
    note: 'The company funds one wallet, then allocates to a card, a person, a project or a department.',
  },
  {
    label: 'Unspent balance',
    value: 'Swept back to the company wallet',
    note: 'A freeze or a closed card returns the remainder immediately instead of leaving it stranded on the card.',
  },
];

export type Control = {
  title: string;
  tag: string;
  body: string;
  detail: string;
};

export const SPEND_CONTROLS: readonly Control[] = [
  {
    title: 'Amount and velocity caps',
    tag: 'Per card',
    body: 'Set a ceiling per transaction, per day, per week or per billing cycle, then repeat it at department level so one card cannot carry the whole team’s budget.',
    detail: 'A field sales card at ₹50,000 a month splits into a ₹6,000 a night hotel cap and a ₹2,500 a day dining cap.',
  },
  {
    title: 'Merchant category locks',
    tag: 'MCC',
    body: 'Restrict a card to the business categories it is meant for. The authorisation is refused at the terminal when the category does not match.',
    detail: 'Driver cards on fuel and toll plazas. Sales cards on airlines, hotels and restaurants. Site cards on hardware and transport.',
  },
  {
    title: 'Channel switches',
    tag: 'POS · online · ATM',
    body: 'Independent switches decide whether a card can be tapped at a terminal, used online, or used for cash. Turning online payments off on a fuel card closes a common misuse path.',
    detail: 'One control panel per card, applied immediately, with the change written to the audit trail.',
  },
  {
    title: 'Single-vendor virtual cards',
    tag: 'Subscriptions',
    body: 'Give each software vendor or ad account its own virtual card with a fixed monthly ceiling, so an unexpected renewal fails at the vendor instead of arriving as a surprise on the statement.',
    detail: 'Cancelling a tool becomes closing one card, not hunting the saved card number across the team.',
  },
  {
    title: 'Instant lifecycle actions',
    tag: 'Admin',
    body: 'Issue a virtual card in seconds, freeze a misplaced card without cancelling it, block an offboarded employee permanently and sweep the balance back to the wallet.',
    detail: 'Offboarding removes card access at the same time the person loses workspace access.',
  },
  {
    title: 'Receipt capture at the moment of spend',
    tag: 'Evidence',
    body: 'The employee gets a prompt after the payment to photograph the bill against that line item, while the paper is still in hand. Finance stops chasing a month later.',
    detail: 'Attached bills travel with the transaction into the export, ready for GST input credit review.',
  },
];

export type ModuleRow = {
  module: string;
  workflow: string;
  card: string;
};

export const MODULE_ROWS: readonly ModuleRow[] = [
  {
    module: 'Travel and eSIM',
    workflow: 'Flights, hotels, cabs and roaming eSIMs booked for a trip.',
    card: 'A travel card opens for the trip budget and closes when the trip ends, so the spend is contained by the itinerary.',
  },
  {
    module: 'Fleet and logistics',
    workflow: 'Vehicles, driver compliance, fuel logs and FASTag recharges.',
    card: 'A driver card locked to fuel and toll with a daily ceiling, and optional emergency cash inside the ATM cap.',
  },
  {
    module: 'Software and cloud',
    workflow: 'Recurring subscriptions, hosting and advertising spend.',
    card: 'One virtual card per vendor with a recurring ceiling, so renewals cannot run past the approved amount.',
  },
  {
    module: 'People and payroll',
    workflow: 'Onboarding, attendance, salary and rewards.',
    card: 'A new joiner is issued the right cards during onboarding; offboarding blocks them in the same action.',
  },
  {
    module: 'Bills and collections',
    workflow: 'Utility bills, vendor payouts and receivables.',
    card: 'Card spend, bank transfers and bill payments appear in one cash-flow view rather than three.',
  },
  {
    module: 'Finance and accounting',
    workflow: 'Invoices, expenses, GST treatment and books.',
    card: 'Approved spend lands against the company ledger with its bill attached, ready for the Tally export.',
  },
];

export type MatrixRow = {
  dimension: string;
  bank: string;
  saas: string;
  card: string;
};

export const MATRIX_ROWS: readonly MatrixRow[] = [
  {
    dimension: 'Eligibility',
    bank: 'Credit score, business vintage or a fixed deposit as collateral.',
    saas: 'Depends on the underlying bank or card sponsor in each market.',
    card: 'Company verification through KYB, with no credit underwriting because the money is prepaid.',
  },
  {
    dimension: 'When spend is stopped',
    bank: 'After the statement, with the spend already settled.',
    saas: 'Strong card rules, but usually separate from the rest of the business records.',
    card: 'At authorisation, through category locks, channel switches and per-card limits.',
  },
  {
    dimension: 'Platform scope',
    bank: 'The card and a banking portal.',
    saas: 'Expense capture and card management as a standalone tool.',
    card: 'The card inside the suite: travel, fleet, bills, payroll, expenses and books on one login.',
  },
  {
    dimension: 'Replacing petty cash',
    bank: 'Cash advances with limited control over where the cash goes.',
    saas: 'Cash controls depend on the card sponsor and are often unavailable.',
    card: 'Branch and site cards with an ATM ceiling and a record of every withdrawal.',
  },
  {
    dimension: 'Best fit',
    bank: 'Established companies using the card as working-capital credit.',
    saas: 'Teams that already run an ERP and only need expense capture.',
    card: 'Startups, SMBs and field teams that want one wallet and control before the spend.',
  },
];

export const USE_CASES = [
  {
    title: 'Field sales',
    body: 'A card capped monthly and pointed at travel, lodging and client dining, with a bill photograph required after each swipe.',
  },
  {
    title: 'Delivery and fleet drivers',
    body: 'A fuel and toll card with online payments switched off, and an ATM allowance for a roadside repair.',
  },
  {
    title: 'Branch and site offices',
    body: 'A manager card replacing the petty cash box, visible to head office on the same day instead of at month end.',
  },
  {
    title: 'IT and marketing',
    body: 'A virtual card per vendor or ad account, with the ceiling set at the approved amount for the month.',
  },
];

export const RECONCILIATION = [
  {
    step: '01',
    title: 'The payment clears',
    body: 'The transaction appears on the finance console with the employee, department, merchant, category and timestamp already attached.',
  },
  {
    step: '02',
    title: 'The bill is attached',
    body: 'The employee photographs the GST invoice against that line. Unbilled transactions stay visible as a to-do instead of a surprise.',
  },
  {
    step: '03',
    title: 'The head is decided',
    body: 'Approved spend maps to an expense head, so the books carry the right account without a second data entry pass.',
  },
  {
    step: '04',
    title: 'The books take it',
    body: 'The month exports in a Tally-compatible format for GST input credit review, and the balance sheet keeps the trail from payment to bill.',
  },
];

export const ONBOARDING_STEPS = [
  {
    step: '1',
    title: 'Company verification',
    body: 'Certificate of incorporation or partnership deed, company PAN, GST registration and beneficial-owner or signatory KYC are submitted once for the business.',
  },
  {
    step: '2',
    title: 'Wallet funding',
    body: 'Once verified, the finance controller loads the company wallet over NEFT, RTGS, IMPS or UPI. Balances are allocated to cards from there.',
  },
  {
    step: '3',
    title: 'Employee KYC and issuance',
    body: 'Each employee completes Aadhaar or PAN based Full-KYC, which unlocks the ₹2,00,000 statutory ceiling. Virtual cards activate at once and physical cards ship to the office address.',
  },
  {
    step: '4',
    title: 'Policy templates and books',
    body: 'Admin assigns department templates — sales, fleet, IT, admin — and connects the expense heads so approved spend reaches the ledger already categorised.',
  },
];

export const ROLLOUT = [
  {
    step: '01',
    title: 'Days 1 to 7',
    body: 'Verify the company, fund the wallet and issue cards to the finance team first, so the people approving spend are the first to test it.',
  },
  {
    step: '02',
    title: 'Days 8 to 15',
    body: 'Move field sales onto cards with travel and dining categories, monthly ceilings and mandatory bill capture.',
  },
  {
    step: '03',
    title: 'Days 16 to 23',
    body: 'Replace petty cash at branches and sites, setting the ATM allowance where a site genuinely needs cash.',
  },
  {
    step: '04',
    title: 'Days 24 to 30',
    body: 'Issue single-vendor virtual cards for subscriptions and review the first reconciliation with the accountant before scaling to every team.',
  },
];

export const GIFT_USE_CASES = [
  {
    title: 'Performance and milestones',
    body: 'A single-load card for a closed deal, a delivery milestone or an anniversary, issued by the manager who owns the recognition.',
  },
  {
    title: 'Festive gifting',
    body: 'Diwali and annual bonus cards issued in bulk to the whole team from one wallet, with the recipient list kept in the dashboard.',
  },
  {
    title: 'Sales contests and channel partners',
    body: 'Payouts to a distributor or partner network without raising a separate purchase order for every winner.',
  },
  {
    title: 'Client appreciation',
    body: 'A co-branded card for a customer relationship, recorded against the account instead of a personal reimbursement.',
  },
];

export const ROLES = [
  {
    role: 'Finance controller',
    body: 'Funds the wallet once, sets the ceiling per department and reconciles the month from a single ledger instead of a stack of claims.',
  },
  {
    role: 'Admin and HR',
    body: 'Issues, freezes and blocks cards, and runs reward batches without raising a purchase order for every recipient.',
  },
  {
    role: 'People manager',
    body: 'Requests a card for a trip or a site inside a template finance already approved, so the policy is not renegotiated each time.',
  },
  {
    role: 'Employee',
    body: 'Pays with the card, photographs the bill on the spot and closes the loop — no claim form and no waiting for a reimbursement.',
  },
];

export const GLOSSARY = [
  {
    term: 'Prepaid payment instrument',
    meaning:
      'A card or wallet holding money loaded in advance. The balance belongs to the company, so spending stops at what was loaded instead of creating a debt to repay.',
  },
  {
    term: 'Full-KYC',
    meaning:
      'Identity verification of the cardholder against Aadhaar or PAN. A Full-KYC prepaid instrument can hold up to the statutory balance ceiling.',
  },
  {
    term: 'Merchant category code',
    meaning:
      'The category a payment terminal sends with each transaction. A category lock refuses the payment at the terminal when the code is outside what the card allows.',
  },
  {
    term: 'Authorisation',
    meaning:
      'The instant a terminal asks the issuer to approve or decline. Rules applied here stop money before it moves; rules applied afterwards only report it.',
  },
  {
    term: 'Velocity limit',
    meaning:
      'A cap counted over a period — per day, per week or per billing cycle — rather than a single-transaction ceiling.',
  },
  {
    term: 'Sweep',
    meaning:
      'Returning the unspent balance from a card to the company wallet, which is what happens when a card is frozen or closed.',
  },
];

export const SECURITY_STEPS = [
  {
    step: '01',
    title: 'Report',
    body: 'The employee reports a lost, stolen or misused card from the phone. Nothing else is needed to start the process.',
  },
  {
    step: '02',
    title: 'Freeze',
    body: 'An admin freezes the card at once. A frozen card keeps its balance and can be unfrozen if the card turns up.',
  },
  {
    step: '03',
    title: 'Block and replace',
    body: 'A card that will not come back is blocked permanently, and a replacement — physical or virtual — is issued to the same holder.',
  },
  {
    step: '04',
    title: 'Sweep',
    body: 'Whatever is left returns to the company wallet, so cash is not stranded on a card nobody is holding.',
  },
];

export const SAFETY_CONTROLS = [
  {
    title: 'Only an admin can load a card',
    body: 'An employee cannot top up their own card, so spend is always funded from the verified company wallet.',
  },
  {
    title: 'A ceiling on every card',
    body: 'Per-transaction and period limits are checked at authorisation, not after the statement is issued.',
  },
  {
    title: 'Category locks on the card',
    body: 'A fuel card declines at an electronics store because the merchant category does not match the card.',
  },
  {
    title: 'Channels are switched, not assumed',
    body: 'Online and ATM access stay off unless an admin turns them on for that role.',
  },
  {
    title: 'A bill against every payment',
    body: 'The receipt prompt fires while the paper is still in hand, so the evidence exists before reconciliation starts.',
  },
  {
    title: 'A history of every setting',
    body: 'Each limit change, freeze and block is written to the card history with who made it and when.',
  },
];

export const FEE_ROWS: readonly LimitRow[] = [
  {
    label: 'Maximum balance per card',
    value: '₹2,00,000',
    note: 'The RBI ceiling for a Full-KYC prepaid payment instrument, counted on what is loaded and outstanding.',
  },
  {
    label: 'ATM withdrawal per transaction',
    value: '₹2,000',
    note: 'Applies only on cards where an administrator has switched cash access on.',
  },
  {
    label: 'ATM withdrawal per month',
    value: '₹10,000',
    note: 'Counted per card across the month rather than per withdrawal.',
  },
  {
    label: 'ATM withdrawal fee',
    value: '₹25 plus GST',
    note: 'Charged per withdrawal and debited from the card balance at the time of the transaction.',
  },
  {
    label: 'ATM non-financial request',
    value: '₹10 plus GST',
    note: 'A balance enquiry, PIN change or mini statement at an ATM.',
  },
  {
    label: 'Funding the wallet',
    value: 'NEFT, RTGS, IMPS or UPI',
    note: 'The company funds one wallet; allocation to cards happens inside the AINOS workspace.',
  },
];

export const ISSUER_FEE_ROWS: readonly LimitRow[] = [
  {
    label: 'Card issuance charge',
    value: 'Set by the issuer',
    note: 'Published in the issuer’s schedule of charges before a company is onboarded.',
  },
  {
    label: 'Replacement card charge',
    value: 'Set by the issuer',
    note: 'Applies only when a physical card is reissued after a block.',
  },
  {
    label: 'International use and forex markup',
    value: 'Set by the issuer',
    note: 'Stated up front if overseas use is enabled on a card.',
  },
  {
    label: 'Dispute and chargeback timeline',
    value: 'Set by the network rules',
    note: 'Follows the card network’s dispute process and the issuer’s published turnaround.',
  },
];

export const FEE_EXAMPLES = [
  { scenario: 'One cash withdrawal', cost: '₹25 plus GST, inside the ₹2,000 per-transaction cap' },
  { scenario: 'Four withdrawals in a month', cost: '₹100 plus GST, inside the ₹10,000 monthly cap' },
  { scenario: 'Balance enquiry and a PIN change', cost: '₹10 plus GST each request' },
  { scenario: 'A card payment at a merchant', cost: 'No per-transaction ATM charge applies' },
];

const SHARED_FAQS: Record<string, FaqItem> = {
  issued: {
    question: 'Is the AINOS corporate card issued today?',
    answer:
      'Not yet. AINOS is preparing the programme with an RBI-licensed prepaid payment instrument issuer, and the pages here describe the planned specification. When the programme opens, companies will be able to register interest and complete verification before any card is issued.',
  },
  prepaid: {
    question: 'Why is the card prepaid instead of a credit card?',
    answer:
      'Prepaid means the company funds the wallet first, so no credit assessment is needed to get a card and no interest accrues on employee spending. A business that cannot get an unsecured corporate credit card, or does not want to lock a fixed deposit, can still issue controlled cards.',
  },
  cap: {
    question: 'What is the maximum balance a card can hold?',
    answer:
      '₹2,00,000 per card. That is the RBI limit for a Full-KYC prepaid payment instrument, and it applies to the amount loaded and outstanding at any point. A company can hold more across many cards and top them up as budgets are released.',
  },
  atm: {
    question: 'Can employees withdraw cash at an ATM?',
    answer:
      'Only if an administrator turns cash access on for that card. The planned limits are ₹2,000 per transaction and ₹10,000 per month, with a ₹25 plus GST fee per withdrawal and ₹10 plus GST for a balance enquiry or PIN change.',
  },
  kyb: {
    question: 'What does a company need to submit?',
    answer:
      'Certificate of incorporation or partnership deed, company PAN, GST registration certificate and KYC for the beneficial owner or authorised signatory. Employees complete their own Aadhaar or PAN based KYC before a card is activated for them.',
  },
  accounting: {
    question: 'How does card spend reach the books?',
    answer:
      'Each transaction carries the employee, department, merchant and category, and the bill is attached from the phone at the time of payment. Approved spend maps to an expense head and the month exports in a Tally-compatible format for GST input credit review.',
  },
  control: {
    question: 'What stops an employee spending outside policy?',
    answer:
      'The authorisation layer. Per-transaction and monthly ceilings, merchant category locks and channel switches decide whether a payment is allowed before it settles. The admin also sees declined attempts, which is the signal that a limit or category needs changing.',
  },
  gift: {
    question: 'Can gift cards be used for employee rewards?',
    answer:
      'Yes. Gift and reward cards are single-load instruments issued by HR or operations from the same company wallet, with the recipient list and issuance log kept for tax and audit review.',
  },
  rollout: {
    question: 'How long does a rollout take?',
    answer:
      'The plan is a thirty-day rollout: verification and wallet funding in the first week, field sales next, branch petty cash after that, then single-vendor cards for subscriptions. The first reconciliation is reviewed with the accountant before every team is added.',
  },
  fees: {
    question: 'What does it cost to use the card at an ATM?',
    answer:
      'The planned charge is ₹25 plus GST per cash withdrawal, on top of the ₹2,000 per-transaction and ₹10,000 per-month ceilings. A balance enquiry, PIN change or mini statement at an ATM is ₹10 plus GST per request. Neither applies to an ordinary card payment at a merchant.',
  },
  feesconf: {
    question: 'Which charges are still open?',
    answer:
      'The statutory limits and ATM charges are fixed by the prepaid instrument rules. Issuance, replacement, international use and dispute timelines are set by the issuer and will be published in its schedule of charges before a company is onboarded. Nothing is charged while the programme is in finalisation.',
  },
  lost: {
    question: 'What happens when a card is lost?',
    answer:
      'An administrator freezes the card immediately, which stops further payments while keeping the balance intact. If the card does not turn up it is blocked permanently and a replacement is issued to the same holder. Any unspent balance returns to the company wallet.',
  },
  visibility: {
    question: 'Who can see what an employee spends?',
    answer:
      'Finance and workspace administrators see transaction details — employee, department, merchant, category, amount and time — inside the company workspace. An employee sees their own card and receipts. The issuer sees transactions because it processes them, under its own data policy.',
  },
};

export const FAQS: Record<string, FaqItem[]> = {
  hub: [
    SHARED_FAQS.issued,
    SHARED_FAQS.prepaid,
    SHARED_FAQS.cap,
    SHARED_FAQS.control,
    SHARED_FAQS.fees,
    SHARED_FAQS.accounting,
    SHARED_FAQS.kyb,
    SHARED_FAQS.lost,
  ],
  expense: [SHARED_FAQS.cap, SHARED_FAQS.atm, SHARED_FAQS.kyb, SHARED_FAQS.accounting, SHARED_FAQS.issued],
  controls: [SHARED_FAQS.control, SHARED_FAQS.prepaid, SHARED_FAQS.cap, SHARED_FAQS.accounting, SHARED_FAQS.visibility],
  fees: [SHARED_FAQS.fees, SHARED_FAQS.feesconf, SHARED_FAQS.cap, SHARED_FAQS.atm, SHARED_FAQS.issued],
  gift: [SHARED_FAQS.gift, SHARED_FAQS.issued, SHARED_FAQS.kyb],
  integrations: [SHARED_FAQS.accounting, SHARED_FAQS.control, SHARED_FAQS.cap],
  security: [SHARED_FAQS.lost, SHARED_FAQS.visibility, SHARED_FAQS.control, SHARED_FAQS.issued],
  compare: [SHARED_FAQS.prepaid, SHARED_FAQS.issued, SHARED_FAQS.control, SHARED_FAQS.rollout],
  onboarding: [SHARED_FAQS.kyb, SHARED_FAQS.rollout, SHARED_FAQS.atm, SHARED_FAQS.issued],
};
