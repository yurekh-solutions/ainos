import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { LegalPage, LEGAL_CONTACT_EMAIL, type LegalSection } from '@/components/legal/LegalPage';

export const metadata: Metadata = pageMetadata({
  title: 'Cancellation Policy',
  description: 'How to cancel an AINOS subscription, what happens to your access, your Credits and your records afterwards.',
  path: '/cancellation-policy',
});

const mail = <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>;

/**
 * Mirrors the implemented behaviour rather than an idealised one. Cancelling in the
 * dashboard calls cancelWorkspaceSubscription / cancelToolSubscription, which set the
 * row to 'cancelled' with a cancelledAt timestamp and leave currentPeriodEnd untouched,
 * so the entitlement engine keeps the workspace unlocked until that date. A daily cron
 * then moves it to 'expired'. Every clause below describes exactly that, because a
 * cancellation page that promises immediate deletion or pro-rated money back would be
 * contradicted by the software.
 */
const sections: LegalSection[] = [
  {
    id: 'scope',
    title: 'Who we are and what this policy covers',
    content: (
      <>
        <p>
          This Cancellation Policy explains how to end a subscription to the AINOS Business Suite and what happens to your access, your
          Credits and your records when you do. It covers AINOS One, individual workspace and tool subscriptions, and the trial period.
        </p>
        <p>
          The Service is owned and operated by <strong>Yurekh Solutions Private Limited</strong>, headquartered in Mumbai, India
          (&ldquo;Yurekh&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or &ldquo;our&rdquo;). AINOS Private Limited is Agentic Business
          Suite powered by Yurekh Solutions Private Limited.
        </p>
        <p>
          It is read together with our <a href="/terms">Terms and Conditions</a> and our <a href="/refund-policy">Refund Policy</a>.
          Cancelling a subscription and asking for a refund are two different things, and this policy deals with the first.
        </p>
      </>
    ),
  },
  {
    id: 'how-to-cancel',
    title: 'How to cancel',
    content: (
      <>
        <p>You can cancel at any time, without speaking to anyone and without giving a reason:</p>
        <ul>
          <li>
            <strong>From your dashboard.</strong> Open <a href="/billing">Billing</a>, choose the workspace or tool, and turn off its
            renewal. You will see the date your access actually ends.
          </li>
          <li>
            <strong>By email.</strong> Write to {mail} from the registered account email and ask us to cancel a named subscription. We
            will confirm in writing once it is done.
          </li>
          <li>
            <strong>Through your payment partner.</strong> If your renewal runs under a mandate held by your card network or payment
            provider, cancelling there stops that mandate; still tell us as well, so your AINOS record matches.
          </li>
        </ul>
        <p>
          There is no cancellation fee, no notice period and no minimum term. You do not need our permission to cancel and we will not
          route you through a retention call to do it.
        </p>
      </>
    ),
  },
  {
    id: 'what-happens',
    title: 'What happens the moment you cancel',
    content: (
      <>
        <p>
          Cancelling stops the <strong>next</strong> charge. It does not switch your business off today. Nothing is deleted and nothing
          is locked at the moment you cancel:
        </p>
        <ul>
          <li>
            Your subscription is marked cancelled and <strong>will not renew</strong> at the end of the period you have already paid for.
          </li>
          <li>
            You keep full access to everything inside that subscription <strong>until the end of the paid period</strong>. If you paid
            for a year in March and cancel in April, the workspace stays open until the following March.
          </li>
          <li>
            We do not wipe your records when a period ends. Your data stays in place so that you can export it or come back to it, and it
            is then dealt with as described in section 8 and in our <a href="/privacy">Privacy Policy</a>.
          </li>
        </ul>
        <p>
          This is deliberate. A business running its invoicing, stock and payroll on AINOS cannot be stopped mid-month without damaging
          its own records, so cancellation is scheduled to the billing date instead of taking effect instantly.
        </p>
      </>
    ),
  },
  {
    id: 'billing-after',
    title: 'Billing after cancellation',
    content: (
      <>
        <ul>
          <li>
            No further subscription fees are charged once a subscription is cancelled. The amount already paid covers the period through
            to its end date.
          </li>
          <li>
            <strong>Cancelling does not by itself refund the current period.</strong> Because access continues to the end of that period,
            the fee for it stands, as set out in our <a href="/refund-policy">Refund Policy</a>. The exception is a charge taken for a
            period that had already been cancelled before its billing date, which is refunded in full.
          </li>
          <li>
            To avoid the next renewal entirely, cancel <strong>before</strong> the renewal date shown in your billing screen. A
            cancellation received after a charge has already been taken applies to the following period.
          </li>
          <li>
            Amounts already owed for a past period, or for a one-time service already delivered, remain payable after cancellation.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'renewals',
    title: 'Automatic renewals',
    content: (
      <p>
        Where you chose a recurring plan, renewal repeats automatically at the end of each period so that a business does not lose access
        to its invoicing or payroll mid-cycle. Cancelling switches that repetition off. We will not raise a renewal quietly at a higher
        price: if the price of your plan changes, we tell you before the renewal that the new price applies, and you may cancel that
        renewal instead. Any statutory deduction at source or tax that applies to your invoice is shown on the invoice itself.
      </p>
    ),
  },
  {
    id: 'trial',
    title: 'The trial period',
    content: (
      <>
        <p>
          A new account starts on a trial of the full suite for fourteen days. During the trial you are not charged, and you may stop
          using the Service at any point without telling us &mdash; the trial simply ends on its own date and access closes unless you
          subscribe.
        </p>
        <ul>
          <li>There is no charge to cancel a trial, because no payment has been taken.</li>
          <li>If you subscribe before the trial ends, your paid period begins on the date you subscribe.</li>
          <li>Records you created while trialling are not deleted when the trial ends, so a business can subscribe later and continue.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'credits',
    title: 'Credits after cancellation',
    content: (
      <>
        <ul>
          <li>
            Your plan grants a refreshed allowance of Credits during each active period. The allowance is <strong>set to the plan amount
            at each monthly refresh and does not accumulate</strong>, so Credits left unused at a refresh are replaced rather than added
            to a balance.
          </li>
          <li>
            Credits bought separately are added to that same balance and are consumed by AI and automated actions in the order they are
            used.
          </li>
          <li>
            Once your subscription ends, actions that consume Credits stop running, because the features that use them are no longer
            unlocked. A remaining balance is not converted into cash.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'data',
    title: 'Your records after cancellation',
    content: (
      <>
        <p>
          Your records stay yours, and they stay put for a reasonable time so that leaving is not punished:
        </p>
        <ul>
          <li>
            You can export your data while you still have access. Finance records export in spreadsheet and Tally-compatible formats, so
            an accountant can pick them up without rekeying them.
          </li>
          <li>
            After your access ends you may request an export of your business records for <strong>30 days</strong> by writing to {mail}.
            This matches the window in our Terms and Conditions.
          </li>
          <li>
            After that window, records are deleted or anonymised as described in our <a href="/privacy">Privacy Policy</a>, unless we are
            required by law to keep a particular record such as an invoice we have issued.
          </li>
          <li>
            Please take your export before you stop paying. Deletion after the retention window is the point at which recovery stops
            being possible, and we cannot make an exception to it for a closed account.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'switching',
    title: 'Downgrading, switching and coming back',
    content: (
      <>
        <ul>
          <li>
            Cancelling one workspace does not cancel the others. Each subscription stands on its own, so a business can keep Finance and
            CRM and let Marketing lapse.
          </li>
          <li>
            You can move to a different plan or edition at your next renewal. A change made mid-period takes effect from the start of the
            next period rather than part-way through one you have already paid for.
          </li>
          <li>
            Subscribing again later reopens the same company account and its records, provided they have not passed the retention window
            in section 8. Current prices at the time of the new subscription apply.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    content: (
      <p>
        We may update this policy when our billing practices or the law change. The version published at this address is the one that
        applies to a cancellation made while it is live. For material changes, we will notify you by email or through the Service before
        they take effect.
      </p>
    ),
  },
  {
    id: 'law',
    title: 'Governing law',
    content: (
      <p>
        This policy is governed by the laws of India. Any question arising under it follows the same route as a dispute under our Terms
        and Conditions: the parties first attempt to resolve it in good faith within 30 days of written notice, and failing that it is
        subject to the exclusive jurisdiction of the competent courts in India.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'Contact and grievances',
    content: (
      <ul>
        <li>Grievance Officer, AINOS Business Suite</li>
        <li>Operator: Yurekh Solutions Private Limited, Mumbai, India</li>
        <li>Email: {mail}</li>
        <li>Website: <a href="https://ainossuite.com">ainossuite.com</a></li>
        <li>Written requests: <a href="/contact">ainossuite.com/contact</a></li>
      </ul>
    ),
  },
];

export default function CancellationPolicy() {
  return (
    <LegalPage
      title="Cancellation Policy"
      related={[
        { href: '/refund-policy', label: 'Refund Policy' },
        { href: '/terms', label: 'Terms and Conditions' },
        { href: '/privacy', label: 'Privacy Policy' },
      ]}
      sections={sections}
      intro={
        <>
          <p>
            You can cancel an AINOS subscription whenever you want, on your own, without a fee, a notice period or a conversation with
            anyone. This policy explains what that does and does not do &mdash; in particular the difference between stopping the next
            charge and ending access today.
          </p>
          <p>
            <strong>In one line:</strong> cancelling stops the next renewal immediately, your access continues until the end of the period
            you already paid for, and your records remain available for export for 30 days after that.
          </p>
        </>
      }
    />
  );
}
