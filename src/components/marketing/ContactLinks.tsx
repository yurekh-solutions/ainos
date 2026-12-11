'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, Phone, X } from 'lucide-react';
import { COMPANY } from '@/lib/site-content';
import { LEAD_EVENTS, trackEvent } from '@/lib/track';

/**
 * The two channels that capture a visitor who will not fill a form.
 *
 * Until now every contact path on this domain was a mailto or the enquiry form.
 * On a phone — where the majority of first visits from search arrive — a number
 * to tap and a WhatsApp thread are the two things a business owner actually
 * does; writing an email is a decision, tapping a call is a reflex.
 *
 * `place` travels with each click so the footer, the contact page and the mobile
 * bar can be compared against each other rather than landing as one anonymous
 * total.
 */
export function ContactLinkPair({
  place,
  size = 'md',
  className = '',
}: {
  place: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const pad = size === 'sm' ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-sm';

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <a
        href={COMPANY.phoneHref}
        onClick={() => trackEvent(LEAD_EVENTS.callStarted, { place })}
        className={`inline-flex items-center gap-2 rounded-full bg-[#5b21b6] font-semibold text-white shadow-sm transition-colors hover:bg-[#4c1d95] ${pad}`}
      >
        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {/* The digits are the label. "Call now" tells a search visitor nothing,
            and the number written on the page is the phone half of the Name,
            Address, Phone record Google reconciles a business against. */}
        {COMPANY.phone}
      </a>
      <a
        href={COMPANY.whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent(LEAD_EVENTS.whatsappOpened, { place })}
        className={`inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 font-semibold text-green-700 transition-colors hover:bg-green-100 ${pad}`}
      >
        <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        WhatsApp
      </a>
    </div>
  );
}

/**
 * A call and WhatsApp bar pinned to the bottom of phone viewports.
 *
 * It is rendered from SiteFooter rather than a layout: the footer is the one
 * component already present on every public surface — landing, (site) pages,
 * /features, /blog — and is guaranteed never to appear inside the signed-in
 * dashboard, where a visitor already has support channels.
 *
 * The bottom padding adds room for the iPhone home indicator, and the footer
 * reserves its own clearance so the bar never sits over the copyright line.
 */
export function MobileContactBar() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    // Read after mount: the server pass has no storage, and rendering the bar
    // on the server then removing it here is what keeps the markup hydrated.
    if (sessionStorage.getItem('ainos-contact-bar-dismissed') === '1') setHidden(true);
  }, []);

  if (hidden) return null;

  const dismiss = () => {
    sessionStorage.setItem('ainos-contact-bar-dismissed', '1');
    setHidden(true);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-purple-100 bg-white/95 shadow-[0_-8px_30px_-20px_rgba(76,29,149,0.5)] backdrop-blur sm:hidden">
      {/* Sized for a 360px viewport: 24 + 181 + 44 + 32 + gaps = 293px. The word
          "Call" is dropped because the handset glyph and the digits say it, and the
          digits are the copy a visitor reads before deciding to tap. WhatsApp is
          glyph-only for the same reason; its name is carried by the accessible
          label and the tooltip. */}
      <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        <a
          href={COMPANY.phoneHref}
          onClick={() => trackEvent(LEAD_EVENTS.callStarted, { place: 'mobile-bar' })}
          className="flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#5b21b6] px-3 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4c1d95]"
        >
          <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
          {COMPANY.phone}
        </a>
        <a
          href={COMPANY.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent(LEAD_EVENTS.whatsappOpened, { place: 'mobile-bar' })}
          aria-label="Chat with AINOS on WhatsApp"
          title="Chat with AINOS on WhatsApp"
          className="flex shrink-0 items-center justify-center rounded-full border border-green-200 bg-green-50 px-3 py-3 text-green-700 transition-colors hover:bg-green-100"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Hide the call bar"
          className="shrink-0 rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
