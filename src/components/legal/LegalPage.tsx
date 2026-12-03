import Link from 'next/link';
import type { ReactNode } from 'react';

export const LEGAL_CONTACT_EMAIL = 'info.ainosio@gmail.com';
export const LEGAL_EFFECTIVE_DATE = '20 November 2026';

export interface LegalSection {
  id: string;
  title: string;
  content: ReactNode;
}

/**
 * Shared body for the public legal pages. Rendered inside the standard marketing
 * layout, so the site header and footer come from the (site) route group and this
 * component only draws the document: title, contents list, numbered sections.
 */
export function LegalPage({
  title,
  intro,
  sections,
  related,
}: {
  title: string;
  intro: ReactNode;
  sections: LegalSection[];
  related: { href: string; label: string };
}) {
  return (
    <section className="bg-[#f8f7fc] py-12 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-6 sm:mb-8">
            <h1 className="text-[27px] font-semibold tracking-tight text-gray-900 sm:text-[31px]">{title}</h1>
            <p className="mt-2 text-sm text-gray-500">Effective date and last updated: {LEGAL_EFFECTIVE_DATE}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm p-5 sm:p-10">
            <div className="text-sm leading-7 text-gray-700 break-words space-y-3 sm:text-[15px]">{intro}</div>

            <nav aria-label="Contents" className="mt-8 rounded-xl bg-violet-50/60 p-4 ring-1 ring-violet-100 sm:p-5">
              <p className="mb-3 text-sm font-semibold text-gray-900">Contents</p>
              <ol className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                {sections.map((s, i) => (
                  <li key={s.id} className="min-w-0">
                    <a href={`#${s.id}`} className="flex gap-2 py-0.5 text-violet-800 hover:underline">
                      <span className="shrink-0 tabular-nums">{i + 1}.</span>
                      <span>{s.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="mt-8 space-y-8">
              {sections.map((s, i) => (
                <section key={s.id} id={s.id} className="scroll-mt-24">
                  <h2 className="mb-3 text-lg font-bold text-gray-900 sm:text-xl">
                    {i + 1}. {s.title}
                  </h2>
                  <div className="text-sm leading-7 text-gray-700 break-words space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ul]:marker:text-violet-500 [&_strong]:text-gray-900 [&_a]:text-violet-700 [&_a]:underline sm:text-[15px]">
                    {s.content}
                  </div>
                </section>
              ))}
            </div>
          </div>

          <p className="mt-8 text-sm text-gray-600">
            Read also:{' '}
            <Link href={related.href} className="font-semibold text-violet-700 hover:underline">
              {related.label}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
