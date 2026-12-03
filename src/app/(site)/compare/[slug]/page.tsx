import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Check, Info, Scale } from 'lucide-react';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CtaBand, FaqList, PageHero, SectionHeading } from '@/components/marketing/PageHero';
import { COMPARISONS, COMPARISON_SLUGS, getComparison } from '@/lib/comparisons';

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return COMPARISON_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const comparison = getComparison(slug);
  if (!comparison) return { title: 'Comparison not found' };

  return pageMetadata({
    title: comparison.metaTitle,
    description: comparison.metaDescription,
    path: `/compare/${comparison.slug}`,
    keywords: comparison.keywords,
  });
}

export default async function ComparisonPage({ params }: Props) {
  const { slug } = await params;
  const comparison = getComparison(slug);
  if (!comparison) notFound();

  const path = `/compare/${comparison.slug}`;
  const related = COMPARISONS.filter((item) => item.slug !== comparison.slug).slice(0, 3);

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': `${absoluteUrl(path)}#webpage`,
          url: absoluteUrl(path),
          name: comparison.metaTitle,
          description: comparison.metaDescription,
          inLanguage: 'en-IN',
          isPartOf: { '@id': `${absoluteUrl('/')}#website` },
          about: {
            '@type': 'SoftwareApplication',
            name: 'AINOS Business Suite',
            applicationCategory: 'BusinessApplication',
            url: absoluteUrl('/'),
          },
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          '@id': `${absoluteUrl(path)}#faq`,
          mainEntity: comparison.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', url: absoluteUrl('/') },
          { name: 'Compare', url: absoluteUrl('/compare') },
          { name: comparison.name, url: absoluteUrl(path) },
        ])}
      />

      <PageHero
        image="/marketing/compare-docs.png"
        imageAlt="Two documents laid side by side with a pen for comparison"
        eyebrow={comparison.eyebrow}
        title={comparison.headline}
        description={comparison.intro}
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Compare', href: '/compare' },
          { name: comparison.name, href: path },
        ]}
        actions={[
          { label: 'Start 14-day trial', href: '/auth/register' },
          { label: 'Book a walkthrough', href: '/demo', variant: 'secondary' },
        ]}
        aside={
          <div className="rounded-[1.75rem] border border-purple-100 bg-white p-6 shadow-xl shadow-purple-950/5 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-purple-700">What {comparison.name} is built around</p>
            <ul className="mt-5 space-y-4">
              {comparison.builtAround.map((item) => (
                <li key={item.title} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-500">{item.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-5 rounded-xl bg-[#fbfaff] px-4 py-3 text-xs leading-relaxed text-purple-900">
              None of this makes {comparison.name} a lesser tool. It makes it a different one.
            </p>
          </div>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <SectionHeading
          eyebrow="At a glance"
          title={`How the two differ, line by line.`}
          description={`What you would compare if you put AINOS and ${comparison.fullName} side by side today.`}
        />
        <div className="mt-8 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-[#fbfaff]">
                  <th scope="col" className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">
                    What matters
                  </th>
                  <th scope="col" className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#5b21b6]">
                    AINOS
                  </th>
                  <th scope="col" className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">
                    {comparison.fullName}
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.table.map((row) => (
                  <tr key={row.area} className="border-b border-gray-50 last:border-0 align-top">
                    <th scope="row" className="px-5 py-4 text-sm font-semibold text-gray-950">
                      {row.area}
                    </th>
                    <td className="px-5 py-4 text-sm leading-relaxed text-gray-700">{row.ours}</td>
                    <td className="px-5 py-4 text-sm leading-relaxed text-gray-600">{row.theirs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-gray-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Product names are the property of their owners. Details about {comparison.fullName} describe the category of
            tool it is and can change between releases, so confirm current features and pricing on their own site before
            deciding.
          </span>
        </p>
      </section>

      <section className="border-y border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="The honest split"
            title="Which one is the right answer?"
            description="Both lists are true. Read the one that sounds like your week."
          />
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-purple-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-50 ring-1 ring-purple-100">
                  <Check className="h-5 w-5 text-[#5b21b6]" />
                </span>
                <h3 className="text-base font-semibold text-gray-950">Choose AINOS if</h3>
              </div>
              <ul className="mt-6 space-y-5">
                {comparison.oursBetter.map((item) => (
                  <li key={item.title}>
                    <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">{item.body}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gray-50 ring-1 ring-gray-200">
                  <Scale className="h-5 w-5 text-gray-500" />
                </span>
                <h3 className="text-base font-semibold text-gray-950">Choose {comparison.name} if</h3>
              </div>
              <ul className="mt-6 space-y-5">
                {comparison.theirsBetter.map((item) => (
                  <li key={item.title}>
                    <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">{item.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow="If you switch"
              title="Three things that make the move smaller."
              description="The part nobody puts in a comparison table."
            />
          </div>
          <div className="lg:col-span-8">
            <ol className="space-y-3">
              {comparison.moveNotes.map((note, index) => (
                <li key={note.title} className="flex gap-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4c1d95] to-[#6d28d9] text-xs font-bold text-white">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-gray-950">{note.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{note.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="border-t border-purple-100/70 bg-[#fbfaff] py-12 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-12 lg:gap-12 px-4 sm:px-6 lg:px-8">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow="Questions"
              title={`${comparison.name} questions, answered.`}
              description="The ones that come up before a trial starts."
            />
            <Link
              href="/faq"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] transition-colors hover:text-[#4c1d95]"
            >
              Read all questions <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="lg:col-span-8">
            <FaqList items={comparison.faqs} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex flex-col gap-6 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-purple-700">Other comparisons</p>
            <h2 className="mt-3 text-[19px] font-semibold tracking-tight text-gray-950 sm:text-[22px]">
              Weighing a different tool?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              Each page states plainly where the other product is the better choice.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:justify-end">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/compare/${item.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-800 transition-colors hover:border-purple-200 hover:bg-purple-50 hover:text-[#4c1d95]"
              >
                <item.icon className="h-4 w-4 text-[#5b21b6]" />
                vs {item.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Decide with your own data"
        title={comparison.summary}
        description="Bring one month of real invoices and stock movements into a trial. The comparison stops being theoretical at that point."
        actions={[
          { label: 'Start 14-day trial', href: '/auth/register' },
          { label: 'Talk to the team', href: '/contact', variant: 'secondary' },
        ]}
      />
    </>
  );
}
