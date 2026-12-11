'use client';

import Script from 'next/script';

/**
 * Visitor measurement, entirely environment-gated.
 *
 * GA4 and Microsoft Clarity are the two tags that answer the question the
 * marketing pages raise: which search query brought the visitor here, and what
 * they did once they arrived. Neither tag is emitted unless its id is set, which
 * keeps a development or preview environment clean of third-party requests.
 *
 * Lead attribution itself does not depend on either tag: `src/lib/lead-context.ts`
 * captures the source of every enquiry first-party, inside the form payload, so
 * a lead still arrives with its referrer and campaign if analytics is switched
 * off or blocked.
 */

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || '';

export function Analytics() {
  if (!GA_ID && !CLARITY_ID) return null;

  return (
    <>
      {GA_ID ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ainos-ga4" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){ dataLayer.push(arguments); }
              window.gtag = gtag;
              gtag('js', new Date());
              // The marketing pages are prerendered, so the page view is sent
              // here rather than by the router. Ads personalisation and the
              // user-data lock are off: nothing is sold against advertising.
              gtag('config', '${GA_ID}', {
                send_page_view: true,
                anonymize_ip: true,
                ads_storage: 'denied',
                ad_personalization_storage: 'denied',
              });
            `}
          </Script>
        </>
      ) : null}

      {CLARITY_ID ? (
        <Script id="ainos-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${CLARITY_ID}");
          `}
        </Script>
      ) : null}
    </>
  );
}
