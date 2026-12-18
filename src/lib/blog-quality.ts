// Shared checks for scheduled, manual, and regenerated articles.

// Removes everything a model can emit that is not publish-ready article prose:
// code fences, inline images, duplicated H1, kramdown {#anchor} fragments,
// model-written "Table of Contents" blocks with dead (##anchor) links, and
// non-breaking hyphens/spaces that break copy-paste and search matching.
export function tidyBlogContent(value: unknown): string {
  if (typeof value !== 'string') return '';
  let text = value
    .replace(/^\s*```(?:markdown|md)?\s*\n/i, '')
    .replace(/\n```\s*$/i, '')
    .replace(/!\[[^\]]*\]\([^)]+\)\n?/g, '')
    .replace(/<img[^>]*>\n?/gi, '')
    .replace(/^\s*#\s+[^\n]+\n+/, '');
  // Kramdown-style {#anchor} fragments leaked by some models are not valid in
  // our renderer — they showed up verbatim in headings and TOC links.
  text = text.replace(/[ \t]*\{#[^}\n]*\}/g, '');
  // Models sometimes write their own "Table of Contents" with dead anchor
  // links. The article page builds a real TOC from the H2s, so the duplicate
  // block is removed (up to the next H2, or to the end when it is last).
  text = text.replace(/^##\s+Table of Contents\b[^\n]*\n[\s\S]*?(?=^##\s)/im, '');
  text = text.replace(/^##\s+Table of Contents\b[^\n]*(?:\n[\s\S]*)?$/im, '');
  // Any remaining anchor-only links are flattened to their label.
  text = text.replace(/\[([^\]]+)\]\(#[^)]*\)/g, '$1');
  // Normalise typographic characters that break copy-paste and search.
  text = text.replace(/[\u2010\u2011]/g, '-').replace(/\u00a0/g, ' ');
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

export interface BlogQualityOptions {
  // Require a FAQ section holding at least this many real questions. Questions
  // are counted as their own line (an "### How...?" subheading or a standalone
  // question line), never by counting question-mark characters.
  requireFaq?: boolean;
  minFaqQuestions?: number;
  // Minimum average word count across substantive body sections (FAQ, TOC,
  // introduction, conclusion and key-takeaways are excluded).
  minSectionWords?: number;
  // Reject numbered filler headings ("Practical Scenario 1/2/3") and generic
  // headings repeated verbatim ("Pro Tip:", "Industry Insight").
  noFillerHeadings?: boolean;
}

// Heading a model may give the FAQ block. The writer prompt asks for
// "Frequently Asked Questions", but models regularly shorten it to "FAQ" or
// "Common Questions" — all of those are a real FAQ section.
const FAQ_HEADING = /^##\s+[^\n]*(?:frequently asked|\bfaq\b|common questions|your questions)[^\n]*$/im;

// Counts the questions inside a FAQ block. Structured articles put every
// question in its own "### ...?" heading, which is the signal we trust. When no
// headings are used, we fall back to standalone question lines and still count
// a line once, so padding one sentence with "????" cannot fake a section.
function countFaqQuestions(section: string): number {
  const headings = (section.match(/^#{3,4}\s+[^\n]*\?[^\n]*$/gm) || []).length;
  if (headings) return headings;
  return section
    .split('\n')
    .map(line => line.replace(/^\s*(?:[-*+]|\d+\.)\s+/, '').replace(/\*\*/g, '').trim())
    .filter(line => line.length > 8 && line.endsWith('?') && /[a-z]/i.test(line)).length;
}

export function blogQualityIssue(content: string, minWords = 700, minSections = 4, opts: BlogQualityOptions = {}): string | null {
  if (/^\s*[\[{]/.test(content)) return 'Article contains an unparsed response';
  if (/\{#[^}\n]*\}/.test(content)) return 'Article contains raw {#anchor} markup instead of clean headings';
  const words = content.replace(/<[^>]*>/g, '').replace(/[#*_`]/g, '').split(/\s+/).filter(Boolean).length;
  const sections = content.match(/^##\s+\S/gm)?.length || 0;
  if (words < minWords) return `Article needs at least ${minWords} words (received ${words})`;
  if (sections < minSections) return `Article needs at least ${minSections} substantive sections`;
  if (opts.requireFaq) {
    const faqHeading = content.match(FAQ_HEADING);
    let faqQuestions = 0;
    if (faqHeading && faqHeading.index !== undefined) {
      const after = content.slice(faqHeading.index + faqHeading[0].length);
      const nextH2 = after.search(/^##\s/m);
      const faqBody = nextH2 === -1 ? after : after.slice(0, nextH2);
      faqQuestions = countFaqQuestions(faqBody);
    }
    const need = opts.minFaqQuestions ?? 4;
    if (faqQuestions < need) {
      return `Article needs a Frequently Asked Questions section with at least ${need} questions`;
    }
  }
  if (opts.minSectionWords) {
    const parts = content.split(/^##\s+/m).slice(1);
    let bodyWords = 0;
    let bodySections = 0;
    for (const part of parts) {
      const heading = (part.split('\n', 1)[0] || '').trim();
      if (/table of contents|frequently asked|\bfaq\b|conclusion|key takeaways|^introduction\b/i.test(heading)) continue;
      bodyWords += part.split(/\s+/).filter(Boolean).length;
      bodySections++;
    }
    const avg = bodySections ? Math.round(bodyWords / bodySections) : 0;
    if (avg < opts.minSectionWords) {
      return `Article sections are too thin (average ${avg} words per section, need at least ${opts.minSectionWords})`;
    }
  }
  if (opts.noFillerHeadings) {
    const headings = (content.match(/^#{2,3}\s+.+$/gm) || [])
      .map(h => h.replace(/^#{2,3}\s+/, '').replace(/^\d+(?:\.\d+)?[.)]\s*/, '').trim().toLowerCase());
    const numbered = headings.filter(h => /\b(?:scenario|example)\s*\d+\b/.test(h)).length;
    if (numbered > 1) return 'Article repeats numbered filler headings (e.g. "Practical Scenario 1/2/3")';
    const seen = new Map<string, number>();
    for (const h of headings) {
      const count = (seen.get(h) || 0) + 1;
      seen.set(h, count);
      if (count >= 2 && /^(?:pro tip|industry insight|practical scenario|hypothetical scenario|real[- ]world example)\b/.test(h)) {
        return `Article repeats filler heading "${h}" — replace it with a specific subheading`;
      }
    }
  }
  if (/AI generation was temporarily unavailable|Add your conclusion here|\bPoint [123]\b/i.test(content)) {
    return 'Article contains unfinished placeholder text';
  }
  return null;
}

export function blogExcerpt(content: string): string {
  const paragraph = content.split(/\n{2,}/).map(p => p.trim())
    .find(p => p && !/^(#|-|\*|\d+\.|>|\|)/.test(p)) || content;
  const plain = paragraph.replace(/[#*_`>\[\]]/g, '').replace(/\(https?:[^)]+\)/g, '')
    .replace(/\s+/g, ' ').trim();
  return plain.length > 158 ? `${plain.slice(0, 155).replace(/\s+\S*$/, '')}...` : plain;
}

// Meta descriptions must fit a search snippet (~160 chars). Trims on a word
// boundary and strips wrapping quotes some models add around the excerpt.
export function clampMetaDescription(value: unknown, limit = 158): string {
  if (typeof value !== 'string') return '';
  const plain = value.replace(/\s+/g, ' ').trim().replace(/^["'\u201c\u201d]+|["'\u201c\u201d]+$/g, '');
  if (plain.length <= limit) return plain;
  const cut = plain.slice(0, limit - 3).replace(/\s+\S*$/, '').replace(/[,;:.\-\u2013\u2014]+$/, '');
  return `${cut}...`;
}

// Models trained on older data sometimes stamp a current-trend article with
// last year's date. Applied to titles only. A year is rewritten when it labels
// the edition of the content ("2025 Compliance Guide", "Top 10 Denim Trends in
// 2025", "Latest 2025 Tax Rules"). A year tied to a finished event ("Lessons
// from our 2025 launch") is a factual reference — rewriting it would make the
// title wrong rather than current, so it is left alone.
const EDITION_WORDS = /^(?:trends?|trend-report|guides?|updates?|standards?|requirements?|rules?|laws?|regulations?|changes?|predictions?|outlook|forecasts?|benchmarks?|statistics?|stats|ideas?|strategies?|tips?|workflows?|checklists?|playbooks?|roadmaps?|toolkits?|tools?|edition|report|landscape|market|compliance|inventory|pricing|hiring|stack|tax|seo|marketing|design|development)$/i;
const EDITION_LEADERS = /^(?:latest|updated|update|new|complete|ultimate|essential|definitive|annual|current|upcoming|preview)$/i;
// A past-tense or ownership marker next to the year means the title is about
// something that already happened.
const PAST_MARKERS = /^(?:launch|launches|launched|founding|founded|release|released|rollout|announce|announces|announced|announcement|acquisition|acquired|crash|collapse|pandemic|recession|election|won|win|wins|started|began|ended|lesson|lessons|history|story|retrospective|our|my|his|her|their|since|from|after|before)$/i;
const NEUTRAL_WORDS = /^(?:in|of|for|the|a|an|and|to|on|at|with|by|&|\d+(?:\.\d+)?(?:k|m)?)$/i;

// The meaningful words on one side of the year, ignoring joiners and punctuation.
function tokensBefore(text: string, count: number): string[] {
  return text.trimEnd().split(/[\s,;:./|\u2013\u2014-]+/).filter(Boolean).filter(w => !NEUTRAL_WORDS.test(w)).slice(-count);
}

function tokensAfter(text: string, count: number): string[] {
  return text.trimStart().split(/[\s,;:./|\u2013\u2014-]+/).filter(Boolean).slice(0, count);
}

export function refreshStaleYears(text: string, now = new Date()): string {
  const year = now.getFullYear();
  return text.replace(/\b(20\d{2})\b/g, (match, y: string, offset: number, full: string) => {
    const n = Number(y);
    if (!(n >= year - 2 && n < year)) return match;
    const before = tokensBefore(full.slice(0, offset), 3);
    const after = tokensAfter(full.slice(offset + match.length), 2);
    if (after.some(w => PAST_MARKERS.test(w)) || before.some(w => PAST_MARKERS.test(w))) return match;
    const isEditionLabel = after.some(w => EDITION_WORDS.test(w))
      || before.some(w => EDITION_WORDS.test(w) || EDITION_LEADERS.test(w));
    return isEditionLabel ? String(year) : match;
  });
}

export function cleanBlogTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.filter((v): v is string => typeof v === 'string')
    .map(v => v.replace(/^#/, '').trim())
    .filter(v => {
      if (!v || v.length > 40 || seen.has(v.toLowerCase())) return false;
      seen.add(v.toLowerCase());
      return true;
    }).slice(0, 7);
}
