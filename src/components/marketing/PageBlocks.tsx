import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/**
 * Landing-style section primitives shared by every public page, so subpages get
 * the same varied compositions as the homepage instead of repeating one card grid.
 */

export function SplitShowcase({
  eyebrow,
  title,
  children,
  image,
  imageAlt,
  caption,
  href,
  linkLabel,
  reverse = false,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  image: string;
  imageAlt: string;
  caption?: string;
  href?: string;
  linkLabel?: string;
  reverse?: boolean;
}) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <div className={`min-w-0 lg:col-span-7 ${reverse ? 'lg:order-2' : ''}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5b21b6]">{eyebrow}</p>
        <h3 className="mt-3 text-balance text-[22px] font-semibold leading-[1.25] tracking-tight text-gray-950 sm:text-[26px]">
          {title}
        </h3>
        <div className="mt-4 space-y-4 text-base leading-relaxed text-gray-600">{children}</div>
        {href && linkLabel && (
          <Link
            href={href}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5b21b6] transition-colors hover:text-[#4c1d95]"
          >
            {linkLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      <figure className={`min-w-0 lg:col-span-5 ${reverse ? 'lg:order-1' : ''}`}>
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[1.75rem] ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
          <Image
            src={image}
            alt={imageAlt}
            fill
            sizes="(min-width: 1024px) 460px, 100vw"
            className="object-cover"
          />
        </div>
        {caption && <figcaption className="mt-4 text-xs leading-relaxed text-gray-500">{caption}</figcaption>}
      </figure>
    </div>
  );
}

export function StepsTimeline({ items }: { items: { step: string; title: string; body: string }[] }) {
  return (
    <div className="relative grid gap-8 sm:grid-cols-3">
      <div
        aria-hidden="true"
        className="absolute left-5 right-5 top-5 hidden h-px bg-gradient-to-r from-purple-200 via-purple-300 to-purple-200 sm:block"
      />
      {items.map((item) => (
        <div key={item.step} className="relative min-w-0">
          <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xs font-bold text-[#4c1d95] ring-1 ring-purple-200 shadow-sm">
            {item.step}
          </span>
          <h3 className="mt-4 text-base font-semibold tracking-tight text-gray-900">{item.title}</h3>
          <p className="mt-2.5 text-sm leading-relaxed text-gray-600">{item.body}</p>
        </div>
      ))}
    </div>
  );
}

export function ListRows({
  items,
}: {
  items: { title: string; description?: string; href?: string; icon?: LucideIcon }[];
}) {
  return (
    <div className="grid gap-x-12 sm:grid-cols-2">
      {items.map((item) => {
        const inner = (
          <>
            {item.icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 ring-1 ring-purple-100">
                <item.icon className="h-5 w-5 text-[#5b21b6]" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-gray-900">{item.title}</span>
              {item.description && (
                <span className="mt-0.5 block text-sm leading-relaxed text-gray-600">{item.description}</span>
              )}
            </span>
            {item.href && (
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-purple-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#5b21b6]"
              />
            )}
          </>
        );
        const className =
          'group flex min-w-0 items-center gap-4 border-b border-purple-100/80 py-3.5 transition-colors hover:border-purple-200';
        return item.href ? (
          <Link key={item.title} href={item.href} className={className}>
            {inner}
          </Link>
        ) : (
          <div key={item.title} className={className}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

export function FlowCards({ items }: { items: { title: string; body: string }[] }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {items.map((item, index) => (
        <div key={item.title} className="relative min-w-0 rounded-2xl bg-white p-6 ring-1 ring-purple-100">
          {index < items.length - 1 && (
            <ArrowRight
              aria-hidden="true"
              className="absolute -right-[21px] top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-purple-300 md:block"
            />
          )}
          <h3 className="text-base font-semibold text-gray-900">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.body}</p>
        </div>
      ))}
    </div>
  );
}

export function ImageBand({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <figure>
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[2rem] ring-1 ring-purple-100 shadow-[0_24px_60px_-30px_rgba(76,29,149,0.35)]">
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(min-width: 1280px) 1280px, 100vw"
          className="object-cover"
        />
      </div>
      {caption && <figcaption className="mt-4 text-center text-xs leading-relaxed text-gray-500">{caption}</figcaption>}
    </figure>
  );
}
