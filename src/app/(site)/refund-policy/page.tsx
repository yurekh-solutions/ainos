import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { LegalPage, LEGAL_CONTACT_EMAIL, type LegalSection } from '@/components/legal/LegalPage';

export const metadata: Metadata = pageMetadata({
  title: 'Refund Policy',
  description: 'Which AINOS charges are refundable, the time limit for asking, and how an approved refund reaches your account.',
  path: '/refund-policy',
});

const mail = <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>;

/**
 * This document is written against how billing actually works in this codebase, not
 * against a generic template. Every position here is matched to an existing clause in
 * /terms so the two cannot contradict each other: used or activated fees are
 * non-refundable (terms › payments), a 30-day reporting window applies to a wrong
 * charge (terms › payments), and refunds go back to the original payment method.
 * A refund policy that promises more than the Terms allow is the single most common
 * way a SaaS company creates a dispute it cannot win.
 */
const sections: LegalSection[] = [
  {
    id: 'scope',
    title: 'Who we are and what this policy covers',
    content: (
      <>
        <p>
          This Refund Policy explains when and how amounts you have paid for the AINOS Business Suite are returned to you. It applies to
          subscriptions to AINOS One and to individual workspaces and tools, to monthly Credit top-ups, and to any other charge made
          through <a href="https://ainossuite.com">ainossuite.com</a> (together, the &ldquo;Service&rdquo;).
        </p>
        <p>
          The Service is owned and operated by <strong>Yurekh Solutions Private Limited</strong>, a company headquartered in Mumbai,
          India (&ldquo;Yurekh&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or &ldquo;our&rdquo;). AINOS Private Limited is Agentic Business
          Suite powered by Yurekh Solutions Private Limited.
        </p>
        <p>
          This policy forms part of our <a href="/terms">Terms and Conditions</a>. Read them together. Where this policy and the Terms
          differ on a payment matter, this policy governs the question of refunds.
        </p>
      </>
    ),
  },
  {
    id: 'what-you-buy',
    title: 'What you are paying for',
    content: (
      <>
        <p>AINOS charges in three ways, and the refund treatment differs for each because the value is delivered differently:</p>
        <ul>
          <li>
            <strong>Subscriptions.</strong> AINOS One and each individual workspace or tool is licensed for a billing period you select
            (monthly or yearly). Access is granted for the whole period as soon as payment is confirmed.
          </li>
          <li>
            <strong>Credits.</strong> A prepaid allowance that powers AI and automated actions. Your plan grants a refreshed allowance
            during each active period, and you may buy additional Credits. Credits are deducted each time such an action runs.
          </li>
          <li>
            <strong>One-time services.</strong> Any project, deliverable or service agreed separately with us, governed by the quote or
            order you accepted.
          </li>
        </ul>
        <p>
          Card, UPI and bank details are collected on our payment partner&rsquo;s page and are not stored by AINOS. We therefore refund
          against the partner&rsquo;s own transaction record, never to different account details.
        </p>
      </>
    ),
  },
  {
    id: 'not-refundable',
    title: 'Charges that are not refundable',
    content: (
      <>
        <p>The following are not refundable, except where a court or statute requires otherwise or where we agree in writing:</p>
        <ul>
          <li>
            <strong>The current billing period of a subscription.</strong> Once a period has been activated, the licence is available to
            you for that whole period. Choosing not to use it, or finding that it does not suit your business, does not make it
            refundable. This is the same rule stated in our Terms.
          </li>
          <li>
            <strong>Credits already consumed.</strong> Each Credit funds an action that has already been performed and whose output you
            have received.
          </li>
          <li>
            <strong>Credits already granted to your account.</strong> A top-up is delivered to your balance immediately on payment, so it
            is treated the same way as a subscription period once activated.
          </li>
          <li>
            <strong>Work already performed on a one-time service.</strong> Where a deliverable has been produced or partly produced, the
            effort is not recoverable. Any refund on such an order is limited to the part not yet started.
          </li>
          <li>
            <strong>Taxes already collected.</strong> GST charged on a supply is dealt with under the tax rules that apply to that
            supply, and any correction follows the invoice and not this policy.
          </li>
        </ul>
        <p>
          Because AINOS is delivered as a digital service that begins immediately on payment, it falls within the category of digital
          content and services supplied on a subscription basis, for which the right to withdraw does not apply once delivery has begun
          with your agreement.
        </p>
      </>
    ),
  },
  {
    id: 'refundable',
    title: 'Charges that are refundable',
    content: (
      <>
        <p>We will refund you where any of these apply:</p>
        <ul>
          <li>
            <strong>You were charged twice for the same payment.</strong> The duplicate amount is returned in full.
          </li>
          <li>
            <strong>Your account was debited but the transaction failed or was not completed.</strong> The amount is returned in full.
          </li>
          <li>
            <strong>You were charged an amount that does not match the price shown when you paid.</strong> The difference is returned.
          </li>
          <li>
            <strong>You were charged for a period you had already cancelled before its billing date.</strong> That period is returned.
          </li>
          <li>
            <strong>A feature you paid for was unavailable to you and we could not restore it.</strong> We will credit the affected
            period proportionate to the time the Service was materially unavailable, once you have given us a fair chance to fix it.
          </li>
          <li>
            <strong>We cancel your access for a reason that is not your fault.</strong> The unused portion of the current period is
            returned.
          </li>
        </ul>
        <p>
          Every refund above is subject to verification against our own billing records and the payment partner&rsquo;s records. We do
          not refund on the basis of a screenshot alone.
        </p>
      </>
    ),
  },
  {
    id: 'window',
    title: 'Time limit for raising a request',
    content: (
      <p>
        A request under this policy must reach us within <strong>30 days</strong> of the charge in question. That matches the reporting
        window already set out in our Terms and Conditions. After 30 days we will not treat the charge as disputed, because the
        transaction has by then been settled and reported in our accounts, and the records needed to check it are no longer practical to
        reconstruct. Where a payment partner applies a shorter dispute window of its own, that shorter window applies to a chargeback
        instead.
      </p>
    ),
  },
  {
    id: 'how-to-ask',
    title: 'How to request a refund',
    content: (
      <>
        <p>
          Email {mail} from the email address registered on your AINOS account. Please include all of the following so we can verify the
          charge without a second round of correspondence:
        </p>
        <ul>
          <li>Your company name and the registered account email.</li>
          <li>The invoice, order or transaction reference, and the date of the charge.</li>
          <li>The amount paid and the payment method used.</li>
          <li>A short description of what went wrong, and any supporting record.</li>
        </ul>
        <p>
          We acknowledge every request and give you a decision with the reason for it. We may ask you to confirm a fact or to let us
          check the account before deciding.
        </p>
      </>
    ),
  },
  {
    id: 'how-paid',
    title: 'How an approved refund is paid',
    content: (
      <>
        <ul>
          <li>
            An approved refund is sent <strong>only to the original payment method</strong> used for the charge. We will not transfer a
            refund to a different bank account, card or wallet, and we do not pay refunds in cash.
          </li>
          <li>
            We initiate the refund with our payment partner once it is approved. The time it then takes to appear in your account depends
            on your bank or card network and is outside our control; you will normally see it within five to ten business days.
          </li>
          <li>
            Where the original payment method is no longer open, we will contact you to agree how to proceed. This may take longer than
            a standard refund.
          </li>
          <li>
            If the charge was applied against Credits or a subscription period, that entitlement is withdrawn or closed once the refund
            is issued.
          </li>
          <li>
            A corrected tax invoice or credit note is issued where the refund changes a supply we have already invoiced, so your accounting
            and our GST records continue to agree.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'disputes',
    title: 'Disputes and chargebacks',
    content: (
      <p>
        If you raise a dispute or chargeback with your bank instead of contacting us, you should still tell us at {mail} so that we can
        respond with the right records. Raising a dispute does not by itself establish that a refund is due. Where a dispute is filed
        without good reason or is repeatedly refiled, we may suspend the paid features it concerns until it is resolved, as set out in
        our Terms.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    content: (
      <p>
        We may update this policy when our billing practices or the law change. The version published at this address is the one that
        applies to a request made while it is live. For material changes, we will notify you by email or through the Service before they
        take effect. A request is judged against the policy in force when the original charge was made.
      </p>
    ),
  },
  {
    id: 'law',
    title: 'Governing law',
    content: (
      <p>
        This policy is governed by the laws of India. Any question arising under it is handled in the same way as a dispute under our
        Terms and Conditions: the parties first attempt to resolve it in good faith within 30 days of written notice, and failing that it
        is subject to the exclusive jurisdiction of the competent courts in India.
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

export default function RefundPolicy() {
  return (
    <LegalPage
      title="Refund Policy"
      related={[
        { href: '/cancellation-policy', label: 'Cancellation Policy' },
        { href: '/terms', label: 'Terms and Conditions' },
        { href: '/privacy', label: 'Privacy Policy' },
      ]}
      sections={sections}
      intro={
        <>
          <p>
            AINOS is a subscription service that starts working the moment you pay. That means most charges are not refundable once a
            period has been activated &mdash; and it also means there are clear, limited cases where a refund is owed to you and we pay
            it. This policy sets out both, in plain terms, with no conditions buried in a footnote.
          </p>
          <p>
            <strong>In one line:</strong> fees for a period already activated and Credits already used are not refundable; a duplicate
            charge, a failed transaction, a wrong amount or a charge for a period you had already cancelled are refunded in full, provided
            you tell us within 30 days.
          </p>
        </>
      }
    />
  );
}
