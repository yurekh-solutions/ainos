'use client';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Clock, ArrowLeft, BookOpen, Tag, Layers, ArrowRight, Share2, Linkedin, Twitter, Facebook, Copy, Check, List, X, Volume2, VolumeX, Rss, ListChecks } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import { topicFor } from '@/lib/blog-topics';
import { blogToolLinksMarkdown } from '@/lib/blog-tool-links';
import { SITE_URL } from '@/lib/seo';

interface BlogPost {
  id: string; title: string; slug: string; content: string; excerpt: string | null;
  featuredImage: string | null; category: string | null; author: string | null;
  authorName: string | null; authorBio: string | null; authorImage: string | null;
  publishedAt: string | null; updatedAt?: string | null; tags: string[] | null; createdAt: string;
}

// Pinned to IST so the server-rendered date and the hydrated one always agree.
const LONG_DATE = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
});

interface RelatedPost {
  id: string; title: string; slug: string; excerpt: string | null;
  featuredImage: string | null; category: string | null;
  publishedAt: string | null; tags: string[] | null;
}

// Enhanced markdown to HTML converter with images, blockquotes, HR, code blocks
function renderMarkdown(md: string): string {
  return md
    // Legacy rows can still carry {#anchor} fragments and model-written TOC
    // links; the page renders its own TOC, so strip them before headings.
    .replace(/[ \t]*\{#[^}\n]*\}/g, '')
    .replace(/^##\s+Table of Contents\b[^\n]*\n[\s\S]*?(?=^##\s)/im, '')
    .replace(/\[([^\]]+)\]\(#[^)]*\)/g, '$1')
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre class="bg-gray-900 text-gray-100 rounded-xl p-4 overflow-x-auto text-sm my-6"><code>$2</code></pre>')
    .replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" class="w-full rounded-xl my-6 shadow-md" loading="lazy" />')
    // Internal links stay in the tab. Opening the product pages in a new window made
    // every guide read like an exit, and the noreferrer hint added nothing to them.
    .replace(/\[(.*?)\]\((.*?)\)/g, (_m, label: string, href: string) => {
      const external = /^(https?:)?\/\//.test(href);
      const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${href}" class="text-purple-600 hover:text-purple-800 underline font-medium py-1"${attrs}>${label}</a>`;
    })
    .replace(/^> (.*$)/gm, '<blockquote class="border-l-4 border-purple-500 pl-4 py-2 my-4 bg-purple-50 rounded-r-lg text-gray-700 italic">$1</blockquote>')
    .replace(/^---$/gm, '<hr class="my-8 border-gray-200" />')
    .replace(/^### (.*$)/gm, '<h3 id="$1" class="text-lg font-bold mt-8 mb-3 text-gray-900">$1</h3>')
    .replace(/^## (.*$)/gm, '<h2 id="$1" class="text-xl font-bold mt-8 mb-4 text-gray-900 scroll-mt-20">$1</h2>')
    // The post title is the page's only <h1>; a top-level heading in the body becomes an <h2>.
    .replace(/^# (.*$)/gm, '<h2 class="text-2xl font-bold mt-8 mb-4 text-gray-900">$1</h2>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code class="px-1.5 py-0.5 bg-gray-100 rounded text-sm font-mono text-purple-700">$1</code>')
    .replace(/^- (.*$)/gm, '<li class="ml-5 mb-2 text-gray-700 list-disc">$1</li>')
    .replace(/^\d+\. (.*$)/gm, '<li class="ml-5 mb-2 text-gray-700 list-decimal">$1</li>')
    .replace(/\n\n/g, '</p><p class="mb-4 text-gray-700 leading-relaxed text-base">')
    .replace(/^(?!<[hluocbipr])(.*$)/gm, '<p class="mb-4 text-gray-700 leading-relaxed text-base">$1</p>')
    .replace(/<p class="mb-4[^"]*"><\/p>/g, '');
}

// Extract H2 headings for Table of Contents
function extractTOC(md: string): { id: string; text: string }[] {
  const matches = md.match(/^## (.+)$/gm);
  if (!matches) return [];
  return matches.map(m => {
    const text = m.replace(/^## /, '').replace(/\s*\{#[^}\n]*\}/g, '').trim();
    const id = text;
    return { id, text };
  }).filter(t => t.text.length > 0 && !/^(table of contents|faq|frequently asked)/i.test(t.text));
}

// Inject mid-content CTA after 3rd H2 heading
function injectCTAs(md: string): string {
  const cta = `\n\n> **Need help with this?** Let our AI handle it for you. [Get started with AINOS](/) and automate your content, SEO, and social media — all in one platform.\n\n`;
  return injectAfterH2(md, 3, cta);
}

// Splice a markdown block in after the body of the nth `## ` section, so it sits
// inside the article rather than at the foot of the page. Falls back to the end when
// the post is shorter than the requested depth, because dropping the links entirely
// is the one outcome worth avoiding.
function injectAfterH2(md: string, depth: number, block: string): string {
  const parts = md.split(/^(## .+)$/gm);
  let seen = 0;
  for (let i = 0; i < parts.length; i++) {
    if (!/^## /.test(parts[i])) continue;
    seen++;
    if (seen === depth) {
      parts.splice(i + 2, 0, block);
      return parts.join('');
    }
  }
  return `${md}\n${block}`;
}

// Generate social share URLs
function getShareUrls(title: string, url: string): Record<string, string> {
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title.substring(0, 120));
  return {
    twitter: `https://twitter.com/intent/tweet?text=${text}&url=${encoded}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
    whatsapp: `https://wa.me/?text=${text}%20${encoded}`,
  };
}

export default function BlogArticleClient({ post, relatedPosts }: { post: BlogPost; relatedPosts: RelatedPost[] }) {
  const wordCount = (post.content || '').split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showToc, setShowToc] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showNewsletter, setShowNewsletter] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const articleRef = useRef<HTMLDivElement>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const toc = useMemo(() => extractTOC(post.content || ''), [post.content]);
  // Many drafts open with "# Same as the title". The page already prints that as the
  // single h1, so drop the duplicate before it becomes a second heading.
  const bodyMarkdown = useMemo(() => {
    const content = post.content || '';
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
    const match = content.match(/^\s*#\s+(.+)\r?\n+/);
    return match && norm(match[1]) === norm(post.title) ? content.slice(match[0].length) : content;
  }, [post.content, post.title]);
  // Answer engines quote the first screen of a page, so the section headings
  // double as a plain-language takeaway list right under the intro.
  const takeaways = useMemo(() => toc.slice(0, 4).map(t => t.text), [toc]);
  const updatedLabel = useMemo(() => {
    const d = post.updatedAt || post.publishedAt;
    return d ? LONG_DATE.format(new Date(d)) : null;
  }, [post.updatedAt, post.publishedAt]);
  const contentWithCTAs = useMemo(() => {
    // Tool links go in first, after the second section; the CTA then follows the third.
    const block = blogToolLinksMarkdown(post.slug);
    return injectCTAs(block ? injectAfterH2(bodyMarkdown, 2, block) : bodyMarkdown);
  }, [bodyMarkdown, post.slug]);
  const shareUrls = useMemo(() => {
    // The canonical URL, not window.location: a browser-only value makes the server
    // and client markup disagree on the share links, which React reports as a hydration error.
    return getShareUrls(post.title, `${SITE_URL}/blog/${post.slug}`);
  }, [post.title, post.slug]);

  // Reading progress bar
  useEffect(() => {
    const handleScroll = () => {
      const el = document.documentElement;
      const scrollTop = el.scrollTop || document.body.scrollTop;
      const scrollHeight = el.scrollHeight - el.clientHeight;
      setScrollProgress(scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleCopyLink = useCallback(async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  // AI Audio Blog - Text-to-Speech using browser SpeechSynthesis
  const toggleAudio = useCallback(() => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }

    // Strip markdown for clean audio
    const plainText = post.content
      .replace(/#{1,6}\s/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/\[.*?\]\(.*?\)/g, '')
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/`{1,3}.*?`{1,3}/g, '')
      .replace(/\n{2,}/g, '. ')
      .substring(0, 5000); // Limit for performance

    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.lang = 'en-IN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Try to get a female voice
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(v => 
      v.lang.includes('en') && (v.name.includes('Female') || v.name.includes('Woman') || v.name.includes('Samantha'))
    );
    if (femaleVoice) utterance.voice = femaleVoice;

    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  }, [isPlaying, post.content]);

  return (
    <div className="min-h-screen bg-white">
      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-gray-200/50">
        <div
          className="h-full bg-gradient-to-r from-purple-600 to-indigo-500 transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Navigation */}
      <nav className="bg-white/95 backdrop-blur-md border-b border-gray-200 sticky top-1 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3 h-16">
            <Link href="/blog" className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-full bg-violet-50 ring-1 ring-violet-100 flex items-center justify-center shrink-0">
                <Image src="/ainos-alpha.png" alt="AINOS" width={20} height={19} className="w-5 h-auto" priority />
              </span>
              <span className="text-lg font-bold text-gray-900 whitespace-nowrap">AINOS Blog</span>
            </Link>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Audio Player */}
              <button
                onClick={toggleAudio}
                className={`text-sm transition-colors flex items-center gap-1 px-3 py-2 min-h-[36px] rounded-full ${
                  isPlaying 
                    ? 'bg-purple-100 text-purple-700' 
                    : 'text-gray-600 hover:text-purple-600 hover:bg-purple-50'
                }`}
                aria-label={isPlaying ? 'Stop audio' : 'Listen to article'}
              >
                {isPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span className="hidden sm:inline">{isPlaying ? 'Stop' : 'Listen'}</span>
              </button>
              {/* TOC Toggle */}
              {toc.length > 3 && (
                <button
                  onClick={() => setShowToc(!showToc)}
                  className="text-sm text-gray-600 hover:text-purple-600 transition-colors flex items-center gap-1 p-2 min-h-[36px]"
                  aria-label="Table of contents"
                >
                  <List className="w-4 h-4" /> <span className="hidden sm:inline">Contents</span>
                </button>
              )}
              <Link href="/blog" aria-label="All articles" className="text-sm text-gray-600 hover:text-gray-900 transition-colors flex items-center gap-1 p-2 whitespace-nowrap">
                <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">All Articles</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Table of Contents Dropdown */}
      {showToc && toc.length > 0 && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 w-full max-w-2xl mx-4">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-5 max-h-[60vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <List className="w-4 h-4 text-purple-600" /> Table of Contents
              </h3>
              <button onClick={() => setShowToc(false)} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
            </div>
            <ol className="space-y-1.5">
              {toc.map((item, i) => (
                <li key={i}>
                  <a
                    href={`#${item.id}`}
                    onClick={() => setShowToc(false)}
                    className="text-sm text-gray-600 hover:text-purple-600 transition-colors flex items-start gap-2 py-1"
                  >
                    <span className="text-purple-400 font-mono text-xs mt-0.5">{i + 1}.</span>
                    {item.text}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Hero Image */}
      {post.featuredImage && (
        <div className="relative w-full aspect-[21/9] max-h-[500px] overflow-hidden bg-gray-100">
          <img
            src={post.featuredImage}
            alt={post.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute bottom-8 left-0 right-0">
            <div className="max-w-3xl mx-auto px-4 sm:px-6">
              <div className="flex items-center gap-2 mb-3">
                {post.category && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-sm">
                    {topicFor(post.category)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Article Content */}
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {/* Title & Meta */}
        <header className="mb-8">
          <h1 className="text-[27px] sm:text-[31px] md:text-[34px] font-semibold text-gray-900 mb-5 leading-tight">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 pb-6 border-b border-gray-200">
            {post.publishedAt && (
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {LONG_DATE.format(new Date(post.publishedAt))}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {readTime} min read
            </span>
            {post.category && (
              <span className="flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                <Link href="/blog#topics" className="hover:text-purple-800">{topicFor(post.category)}</Link>
              </span>
            )}
          {/* Social Share Buttons */}
          <div className="flex items-center gap-2">
            <a href={shareUrls.linkedin} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors" aria-label="Share on LinkedIn"><Linkedin className="w-4 h-4" /></a>
            <a href={shareUrls.twitter} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors" aria-label="Share on Twitter"><Twitter className="w-4 h-4" /></a>
            <a href={shareUrls.facebook} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-blue-50 text-blue-800 hover:bg-blue-100 transition-colors" aria-label="Share on Facebook"><Facebook className="w-4 h-4" /></a>
            <a href={shareUrls.whatsapp} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 transition-colors" aria-label="Share on WhatsApp"><Share2 className="w-4 h-4" /></a>
            <button onClick={handleCopyLink} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors" aria-label="Copy link">
              {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          </div>
        </header>

        {/* Answer-first summary: one direct answer plus the article's key points. */}
        {(post.excerpt || takeaways.length > 0) && (
          <section id="aeo-answer" className="mb-8 rounded-2xl border border-violet-100 bg-violet-50/60 p-5 sm:p-6">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-700">
              <ListChecks className="h-3.5 w-3.5" /> In short
            </p>
            {post.excerpt && (
              <p className="mt-2 text-base leading-relaxed text-gray-800">{post.excerpt}</p>
            )}
            {takeaways.length > 0 && (
              <ul className="mt-4 space-y-1.5">
                {takeaways.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-gray-700">
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-violet-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-gray-500">
              Written by the AINOS editorial team{updatedLabel ? ` \u00b7 Updated ${updatedLabel}` : ''}
            </p>
          </section>
        )}

        {/* Body */}
        <div
          ref={articleRef}
          className="prose prose-lg max-w-none"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(contentWithCTAs) }}
        />

        {/* Tags */}
        {post.tags && Array.isArray(post.tags) && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-8 pt-8 border-t border-gray-200">
            <Tag className="w-4 h-4 text-gray-400 mt-1" />
            {post.tags.map((tag, i) => (
              <span key={i} className="px-3 py-1 rounded-full text-xs bg-gray-100 text-gray-600 font-medium">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Follow the blog */}
        {showNewsletter && (
          <div className="mt-8 bg-gradient-to-br from-purple-600 to-indigo-700 rounded-2xl p-6 sm:p-8 text-center relative">
            <button
              onClick={() => setShowNewsletter(false)}
              className="absolute top-2 right-2 p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
            <Rss className="w-8 h-8 text-white/80 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-2">Follow new AINOS guides</h3>
            <p className="text-sm text-white/70 mb-4 max-w-md mx-auto">
              Add the AINOS blog to your RSS reader to get every new guide as it is published.
            </p>
            <Link
              href="/api/blog-rss"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-purple-700 text-sm font-semibold hover:bg-gray-100 transition-colors"
            >
              <Rss className="w-4 h-4" /> Open RSS feed
            </Link>
          </div>
        )}

        {/* Author Bio */}
        {post.authorName ? (
          <div className="mt-8 bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-start gap-4">
              {post.authorImage ? (
                <img src={post.authorImage} alt={post.authorName} className="w-16 h-16 rounded-full object-cover flex-shrink-0" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl font-bold text-white">{post.authorName.charAt(0).toUpperCase()}</span>
                </div>
              )}
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 text-lg">{post.authorName}</h3>
                {post.authorBio && (
                  <p className="text-sm text-gray-600 mt-1 leading-relaxed">{post.authorBio}</p>
                )}
                <div className="flex items-center gap-4 mt-3">
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {post.publishedAt && new Date(post.publishedAt).toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {readTime} min read
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-violet-50 ring-1 ring-violet-100">
                <Image src="/ainos-alpha.png" alt="AINOS" width={28} height={27} className="h-7 w-auto" />
              </span>
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-gray-900">AINOS Editorial Team</h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-600">
                  Guides written and reviewed by the AINOS team at Yurekh Solutions Private Limited.
                  Every article is checked against current GST and DPDP guidance before it is published.
                </p>
                {updatedLabel && (
                  <p className="mt-3 text-xs text-gray-500">Last updated {updatedLabel}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* About AINOS / CTA */}
        <div className="mt-8 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-2xl p-5 sm:p-6 border border-purple-100">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <span className="w-12 h-12 rounded-full bg-white ring-1 ring-violet-200 flex items-center justify-center flex-shrink-0">
              <Image src="/ainos-alpha.png" alt="AINOS" width={28} height={27} className="w-7 h-auto" />
            </span>
            <div className="min-w-0">
              <h3 className="font-bold text-gray-900 mb-1">About AINOS</h3>
              <p className="text-sm text-gray-600 mb-3">
                AINOS is an AI-powered business suite for growing businesses, covering GST invoicing, accounting, CRM, marketing and HR in one place.
              </p>
              <Link
                href="/features"
                className="inline-flex items-center gap-1 py-2 min-h-[36px] text-sm font-semibold text-purple-600 hover:text-purple-700 transition-colors"
              >
                Explore AINOS <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </article>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 border-t border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Related Articles</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedPosts.map((rp) => (
              <a
                key={rp.id}
                href={`/blog/${rp.slug}`}
                className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300"
              >
                <div className="aspect-[16/9] overflow-hidden bg-gray-100">
                  {rp.featuredImage ? (
                    <img src={rp.featuredImage} alt={rp.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center min-h-[120px]">
                      <BookOpen className="w-8 h-8 text-gray-300" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  {rp.category && (
                    <span className="text-xs font-semibold text-purple-600 uppercase">{rp.category}</span>
                  )}
                  <h3 className="font-semibold text-sm text-gray-900 mt-1 line-clamp-2 group-hover:text-purple-600 transition-colors">
                    {rp.title}
                  </h3>
                  {rp.publishedAt && (
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(rp.publishedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
