import { prisma } from '@/lib/prisma';
import { scrapePage } from '@/lib/website-scraper';
import { publishBlog } from '@/lib/blog-publisher';
import { generateAIText } from '@/lib/ai-provider';
import { generateStudioBlog } from '@/lib/content-studio';
import { getVerifiedBlogImage } from '@/lib/blog-images';
import { tidyBlogContent, blogQualityIssue, blogExcerpt, cleanBlogTags, clampMetaDescription, refreshStaleYears } from '@/lib/blog-quality';
import { sendEmail } from '@/lib/email';
import { assertToolCredits, chargeToolRun } from '@/lib/tool-charge';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 90);

// Platform-wide generation throttle. The per-company `runningCompanies` guard
// stops one tenant storming itself, but 100 tenants each running their own
// background loop would fire 100 concurrent AI + image calls on ONE shared key
// and instantly trip rate limits (mass 429 → everything stalls). This semaphore
// caps how many articles generate at the same time ACROSS all companies on the
// instance. Raise it (or move to a dedicated worker) when the AI quota grows.
// Applied only inside startBackgroundGeneration's bulk loop so user-initiated
// single "Generate Now" calls and the serial daily cron never queue behind it.
class Semaphore {
  private available: number;
  private readonly waiters: Array<() => void> = [];
  constructor(permits: number) { this.available = permits; }
  acquire(): Promise<void> {
    if (this.available > 0) { this.available--; return Promise.resolve(); }
    return new Promise<void>(resolve => this.waiters.push(resolve));
  }
  release(): void {
    const next = this.waiters.shift();
    if (next) next();
    else this.available++;
  }
}
const GENERATION_CONCURRENCY = Number(process.env.BLOG_GEN_CONCURRENCY) || 2;
const aiGate = new Semaphore(GENERATION_CONCURRENCY);

// Generates ONE scheduled blog immediately: AI writes SEO/AEO content,
// a verified featured image is attached (Pexels -> Unsplash),
// the BlogPost is created and schedule + quota are updated.
// The post goes live on client sites on its scheduled date (publishedAt is
// the go-live time). Writing ahead never changes that date.
// Shared by the daily cron (auto-generate) and the on-demand "Generate Now" endpoint.
// Every article costs the same 25 credits in the company wallet, whether it is
// written by the calendar, "Generate Now" or a manual generate. Callers that
// already assert and charge the run themselves (the regenerate route) pass
// skipCreditCharge so the run is billed once.
export async function generateScheduleNow(scheduleId: string, opts?: { force?: boolean; skipCreditCharge?: boolean }): Promise<{ status: string; blogPostId?: string; reason?: string; already?: boolean; liveAt?: string; creditsUsed?: number; creditsBalance?: number | null; insufficientCredits?: boolean }> {
  const schedule = await prisma.blogSchedule.findUnique({
    where: { id: scheduleId },
    include: {
      subscription: {
        include: {
          connectedWebsite: true,
        },
      },
    },
  });

  if (!schedule) return { status: 'failed', reason: 'Schedule not found' };
  if (schedule.blogPostId) {
    return { status: 'published', blogPostId: schedule.blogPostId, already: true };
  }
  if (!['pending', 'failed'].includes(schedule.status)) {
    return { status: schedule.status, reason: 'Schedule is not ready for generation' };
  }
  // Respect the publishing calendar. A future-dated schedule waits until its time;
  // only an explicit on-demand action or the daily cron (force) writes ahead of it.
  const targets = Array.isArray(schedule.publishTargets) ? schedule.publishTargets : ['ainos'];
  const future = schedule.scheduledDate > new Date();
  if (future && !opts?.force) {
    return { status: 'pending', reason: 'Not yet due — scheduled for a later date' };
  }
  if (future && opts?.force && targets.some(t => t !== 'ainos')) {
    return { status: 'pending', reason: 'External publishing waits until the scheduled time' };
  }

  // Affordability check before any AI work starts, so an empty wallet never
  // burns a provider call or marks the row as generating.
  if (!opts?.skipCreditCharge && schedule.companyId) {
    const affordable = await assertToolCredits(schedule.companyId, 'ai-blog-generate');
    if (!affordable.ok) {
      return {
        status: 'pending',
        insufficientCredits: true,
        reason: `Not enough credits — a blog costs ${affordable.cost} credits and your balance is ${affordable.balance}. Top up or wait for next month's credit grant.`,
      };
    }
  }

  try {
    // Atomic claim: cron and dashboard requests must not write the same article.
    const claimed = await prisma.blogSchedule.updateMany({
      where: { id: schedule.id, status: { in: ['pending', 'failed'] }, blogPostId: null },
      data: { status: 'generating' },
    });
    if (!claimed.count) return { status: 'generating', reason: 'This article is already being written' };

    const website = schedule.subscription?.connectedWebsite;
    if (!website) {
      await prisma.blogSchedule.update({
        where: { id: schedule.id },
        data: { status: 'failed' },
      });
      return { status: 'failed', reason: 'No connected website' };
    }

    // Sites without the embed code get a 2 hour setup window before writing
    // starts. After that blogs are still written (they show in the dashboard
    // and go live as soon as the code is added) but the connection status is
    // never faked — only a real widget sighting or page check marks it connected.
    const siteLive = website.connectionStatus === 'connected';
    if (!website.isActive) {
      await prisma.blogSchedule.update({ where: { id: schedule.id }, data: { status: 'cancelled' } });
      return { status: 'cancelled', reason: 'Website or subscription is inactive' };
    }
    // Preview allowance: even before the embed is detected we write the first 3
    // blogs so a brand-new user's dashboard shows real value immediately (never an
    // empty "nothing happening" screen). Beyond 3, generation waits until the site
    // is actually connected — this saves AI credits on sites that add a URL but
    // never paste the tag, and turns "connect to unlock the rest" into a hook.
    if (!siteLive) {
      // Allowance is per website: the 3 previews belong to this site's own
      // calendar, so a second site connected in the same company still gets
      // its first 3 articles written even if the first site already used them.
      const written = await prisma.blogSchedule.count({
        where: {
          status: 'published',
          ...(schedule.connectedWebsiteId
            ? { connectedWebsiteId: schedule.connectedWebsiteId }
            : { companyId: schedule.companyId }),
        },
      });
      if (written >= 3) {
        await prisma.blogSchedule.update({ where: { id: schedule.id }, data: { status: 'pending' } });
        return { status: 'pending', reason: 'Preview limit reached — connect your website to generate the rest' };
      }
    }

    // Topic relevance check disabled — user-requested blogs should generate regardless
    // The niche is used for context below, but we don't reject topics anymore

    // Build website context for AI
    let websiteContext = '';
    if (website.description) {
      websiteContext += `Website: ${website.name || website.url}\nDescription: ${website.description}\n`;
    }
    if (website.niche) {
      websiteContext += `Niche: ${website.niche}\n`;
    }
    if (website.brandVoice) {
      websiteContext += `Brand Voice: ${website.brandVoice}\n`;
    }
    if (website.topics) {
      const topics = website.topics as string[];
      websiteContext += `Available Topics: ${topics.slice(0, 10).join(', ')}\n`;
    }

    // Scrape 1-2 pages for fresh context
    let freshContext = '';
    try {
      const pageData = await scrapePage(website.url);
      if (pageData) {
        freshContext = `Current page headings: ${pageData.headings.slice(0, 5).join(', ')}\n`;
        freshContext += `Page content excerpt: ${pageData.rawText.substring(0, 1000)}\n`;
      }
    } catch { /* skip if scrape fails */ }

    // Generate blog content via unified AI provider (Gemini first for long-form, then the rest)
    // Cloud models cannot reliably deliver the 3,000-word schedule target in one
    // JSON reply, so the prompt asks for the longest band that actually comes
    // back complete and the quality gate enforces it: no thin 700-word drafts,
    // no model-written TOC, no leftover {#anchor} markup, no filler headings.
    const currentYear = new Date().getFullYear();
    const targetWords = schedule.targetWordCount || 1800;
    const [minTarget, maxTarget] = targetWords >= 2400 ? [1800, 2200]
      : targetWords >= 1200 ? [1300, 1600] : [800, 1000];
    const minWords = Math.max(700, Math.round(minTarget * 0.8));
    const minSections = targetWords >= 2400 ? 8 : targetWords >= 1200 ? 6 : 4;
    const qualityOpts = {
      requireFaq: targetWords >= 1200,
      minFaqQuestions: 4,
      minSectionWords: targetWords >= 2400 ? 100 : 80,
      noFillerHeadings: true,
    };
    const cleanTopic = refreshStaleYears(schedule.topic);

    const systemPrompt = `You are a senior SEO content strategist and expert writer with 15+ years of experience. You write premium, publication-quality long-form blog posts that rank on Google page 1 AND get cited by ChatGPT/Perplexity/Google AI Overviews.

ABSOLUTE QUALITY RULES (MUST follow — articles failing these are rejected):
- Write ${minTarget}-${maxTarget} words in the "content" field. Under ${minWords} words is a failure.
- Write ${minSections} to ${minSections + 2} H2 sections (## Heading). Each H2 body must be 180-280 words of real substance — no thin sections.
- Use 1-2 H3 subsections (### Heading) per H2 where they genuinely help. H3 titles must name specific subtopics. NEVER use generic labels like "Practical Scenario", "Hypothetical Scenario", "Pro Tip" or "Industry Insight" as headings — put tips inside paragraphs as **Pro Tip:** lead-ins, and include at most one clearly-labelled example in the whole article.
- Do NOT write a "Table of Contents" section. The website builds its own TOC from your H2 headings.
- Do NOT use {#anchor} syntax, HTML tags, or code fences. Plain markdown only: ##, ###, **bold**, - bullets, 1. numbered lists.
- CRITICAL: Do NOT include any image URLs or ![markdown images] in the content. Images are handled separately by the publishing system.
- "imageQuery" is a photo search phrase for a stock library, written the way a photographer would describe ONE photograph that directly illustrates this exact article (e.g. "shop owner checking phone at billing counter"). Describe what is visible, never the topic label; no brand names, no logos, no abstract words like guide, tips or success. For clothing articles, describe a person wearing the garment in a real setting (e.g. "woman in tailored trousers walking through office lobby") — never a measuring tape, a body-part close-up or a plain folded stack.
- Include a "Frequently Asked Questions" section with exactly 5 questions as ### headings, each with a direct 2-3 sentence answer.
- End with a Conclusion section with a clear call to action. NEVER skip the CTA.
- Include AT LEAST 5 tags in the "tags" array. NO empty tags.
- Write ${currentYear} whenever you refer to the current year or a trend year. Do not use an older year unless it is a real historical fact.

WRITING VOICE:
- Conversational yet authoritative. Sound like a human expert, NOT a generic AI.
- Every section must teach the reader something specific: a decision rule, a checklist step, a number they can compute, or a mistake to avoid. Cut generic filler like "planning is important" or "communication is key".
- Never invent statistics, citations, testimonials, prices, or company case studies. Only state business facts supported by the supplied website context; label illustrative examples clearly as hypothetical.
- Reference the company's actual services, products, and target market where relevant.
- Write for the reader who needs to make a buying decision — not for search engines.

SEO & AEO STRUCTURE:
- Title (50-60 chars), keyword-rich, compelling. Add ${currentYear} only when the topic is time-sensitive.
- Excerpt: 140-155 chars meta description with a hook (hard limit 155 characters).
- Start with a DIRECT ANSWER paragraph (40-60 words answering the main query — for AI citation).
- FAQ answers must be self-contained and citable (each starts with a clear answer sentence).
- Tags: 5-7 keywords mixing primary, secondary, long-tail, and intent terms.

JSON FORMAT (no other text, no markdown code fences):
{
  "title": "...",
  "slug": "url-friendly-slug",
  "excerpt": "...",
  "content": "Full markdown with ${minSections}-${minSections + 2} H2 sections, 180-280 words each, FAQ, CTA. No Table of Contents, no {#anchor}, no image URLs.",
  "tags": ["tag1","tag2","tag3","tag4","tag5"],
  "category": "Most relevant category",
  "imageQuery": "4-8 word stock-photo search phrase for the featured image — the concrete scene, object or people a real photo should show (no brand names, no abstract words)",
  "seoScore": 92,
  "seoTips": ["tip 1","tip 2","tip 3"]
}`;

    const userPrompt = `Write a premium, ${minTarget}-${maxTarget} word SEO and AEO optimized blog post about:

"${cleanTopic}"

WEBSITE CONTEXT:
${websiteContext}

FRESH WEBSITE DATA (from live scrape):
${freshContext}

${schedule.keywords ? `PRIMARY KEYWORDS: ${schedule.keywords}` : ''}

WRITING INSTRUCTIONS:
- Tone: ${schedule.tone}
- Target audience: visitors to this specific website
- The blog must feel like it was written BY this company FOR their customers
- Reference the company's actual services, products, and location where relevant
- Each H2 must be 180-280 words; total body ${minTarget}-${maxTarget} words (anything under ${minWords} is rejected)
- Every section must be specific to "${cleanTopic}" — no advice that would fit any business
- NO fluff, NO repetitive content, NO generic advice
- Use ${currentYear} for any present-day or trend reference; do not use an older year unless it is a real historical fact
- Write for humans first, search engines second
- The reader should finish feeling they got genuine expert value
- NO Table of Contents section, NO {#anchor} syntax, NO image URLs or ![image] syntax`;

    // Self-hosted Content Studio fallback: local open-source model when
    // configured, offline editorial composer otherwise. No paid API.
    const studioLength = (schedule.targetWordCount || 0) >= 2400 ? 'extra-long'
      : (schedule.targetWordCount || 0) >= 1200 ? 'long' : 'medium';
    const studioFallback = () => generateStudioBlog({
      topic: schedule.topic,
      keywords: schedule.keywords || '',
      tone: schedule.tone || 'professional',
      length: studioLength,
      industry: website.niche || '',
    });

    let aiRaw = '';
    try {
      aiRaw = await generateAIText(systemPrompt, userPrompt, { json: true, timeoutMs: 180_000, longForm: true });
    } catch (cloudErr) {
      console.warn(`[blog-gen] cloud generation failed (${cloudErr instanceof Error ? cloudErr.message : cloudErr}) — trying Content Studio`);
    }
    if (!aiRaw) {
      const studio = await studioFallback();
      if (studio) aiRaw = JSON.stringify(studio);
    }
    if (!aiRaw) throw new Error('Blog generation is unavailable right now. Please try again.');

    let blogData;
    // Strip markdown code fences and any leading explanation text before parsing
    const cleanRaw = aiRaw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    try {
      blogData = JSON.parse(cleanRaw);
    } catch {
      // Try a more careful extraction: find first { and last balanced }
      const firstBrace = cleanRaw.indexOf('{');
      if (firstBrace !== -1) {
        // Find matching closing brace by counting depth
        let depth = 0;
        let end = -1;
        let inStr = false;
        let esc = false;
        for (let i = firstBrace; i < cleanRaw.length; i++) {
          const c = cleanRaw[i];
          if (esc) { esc = false; continue; }
          if (c === '\\') { esc = true; continue; }
          if (c === '"') { inStr = !inStr; continue; }
          if (inStr) continue;
          if (c === '{') depth++;
          else if (c === '}') { depth--; if (depth === 0) { end = i; break; } }
        }
        if (end !== -1) {
          const candidate = cleanRaw.slice(firstBrace, end + 1);
          try { blogData = JSON.parse(candidate); } catch { blogData = null; }
        }
      }
      if (!blogData && aiRaw.length > 800) {
        // Salvage: try to extract the markdown content field by regex
        const contentMatch = cleanRaw.match(/"content"\s*:\s*"([\s\S]*?)(?<!\\)"\s*[,}]/);
        const titleMatch = cleanRaw.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
        const tagsMatch = cleanRaw.match(/"tags"\s*:\s*\[([\s\S]*?)\]/);
        const excerptMatch = cleanRaw.match(/"excerpt"\s*:\s*"((?:[^"\\]|\\.)*)"/);
        const slugMatch = cleanRaw.match(/"slug"\s*:\s*"((?:[^"\\]|\\.)*)"/);

        if (contentMatch) {
          // Unescape the captured markdown
          const rawContent = contentMatch[1]
            .replace(/\\n/g, '\n')
            .replace(/\\"/g, '"')
            .replace(/\\\\/g, '\\')
            .replace(/\\t/g, '\t');
          blogData = {
            title: titleMatch ? titleMatch[1] : schedule.topic,
            slug: slugMatch ? slugMatch[1] : schedule.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
            excerpt: excerptMatch ? excerptMatch[1].slice(0, 160) : rawContent.replace(/[#*`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160),
            content: rawContent,
            tags: tagsMatch ? tagsMatch[1].match(/"((?:[^"\\]|\\.)*)"/g)?.map(s => s.replace(/^"|"$/g, '').replace(/\\"/g, '"')) || [] : [],
            category: website.niche || 'General',
          };
        } else {
          // Last resort: AI returned raw markdown — publish it
          blogData = {
            title: schedule.topic,
            slug: schedule.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
            excerpt: aiRaw.replace(/[#*`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160),
            content: cleanRaw,
            tags: [],
            category: website.niche || 'General',
          };
        }
      }
      if (!blogData) throw new Error('Could not parse AI response');
    }

    // CONTENT QUALITY VALIDATION
    // 1. If content starts with {, it's a JSON wrapper — extract real content
    let rawContent = blogData.content || '';
    if (rawContent.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(rawContent.trim());
        if (parsed.content && typeof parsed.content === 'string') {
          rawContent = parsed.content;
        } else if (parsed.title) {
          rawContent = `# ${parsed.title}\n\n${parsed.excerpt || ''}\n\n${parsed.content || ''}`;
        }
      } catch {
        // Not valid JSON — strip JSON-like prefix lines
        const lines = rawContent.split('\n');
        let startIdx = 0;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].trim().startsWith('# ') || lines[i].trim().startsWith('## ')) { startIdx = i; break; }
          if (lines[i].includes('"') && (lines[i].includes('title') || lines[i].includes('slug'))) { startIdx = i + 1; }
        }
        rawContent = lines.slice(startIdx).join('\n').trim();
      }
      blogData.content = rawContent;
    }

    // 2. Check minimum content quality. Thin articles are retried (failed rows
    // go back to pending up to MAX_RETRIES) instead of being published.
    rawContent = tidyBlogContent(rawContent);
    blogData.content = rawContent;
    let qualityIssue = blogQualityIssue(rawContent, minWords, minSections, qualityOpts);
    if (qualityIssue) {
      // Cloud draft failed our quality gate — try the self-hosted studio before retrying later.
      const studio = await studioFallback();
      if (studio) {
        const studioContent = tidyBlogContent(studio.content);
        if (!blogQualityIssue(studioContent, minWords, minSections, qualityOpts)) {
          blogData = {
            ...blogData,
            title: studio.title || blogData.title,
            slug: studio.slug || blogData.slug,
            excerpt: studio.excerpt || blogData.excerpt,
            content: studioContent,
            tags: studio.tags,
            category: studio.category || blogData.category,
          };
          rawContent = studioContent;
          blogData.content = rawContent;
          qualityIssue = null;
        }
      }
    }
    if (qualityIssue) {
      console.warn(`[Content Rejection] "${schedule.topic}": ${qualityIssue}`);
      await prisma.blogSchedule.update({ where: { id: schedule.id }, data: { status: 'failed', retryCount: (schedule.retryCount || 0) + 1 } });
      return { status: 'failed', reason: qualityIssue };
    }

    // Titles only: a trend article carrying last year's date loses clicks.
    blogData.title = refreshStaleYears(String(blogData.title || schedule.topic).trim()) || schedule.topic;

    // Featured image: always a fresh topic-relevant photo, checked to actually
    // load before it is attached (Pexels -> Unsplash). Empty when neither library
    // has something relevant — the post then publishes without an image rather
    // than with an unrelated one. Skip photos already used by this company.
    const usedImages = schedule.companyId
      ? (await prisma.blogPost.findMany({ where: { companyId: schedule.companyId }, select: { featuredImage: true }, take: 100 }))
          .map(p => p.featuredImage)
          .filter((u): u is string => Boolean(u))
      : [];
    // The article's own keywords, excerpt and opening paragraphs steer the photo,
    // so a "wide-leg linen trousers" post never gets a generic skinny-jeans flat lay.
    const imageContext = [schedule.keywords, blogData.excerpt, rawContent.slice(0, 800)].filter(Boolean).join(' ');
    const imageQuery = typeof blogData.imageQuery === 'string' ? blogData.imageQuery : undefined;
    const imageUrl = await getVerifiedBlogImage(blogData.title || schedule.topic, website.niche || undefined, usedImages, imageContext, { imageQuery });

    const finalContent = rawContent;

    // Create BlogPost — handle slug conflicts by appending unique suffix
    let slug = slugify(blogData.slug || blogData.title || schedule.topic) || slugify(schedule.topic);
    const existingSlug = await prisma.blogPost.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const now = new Date();
    const goLive = schedule.scheduledDate > now ? schedule.scheduledDate : now;
    const liveLater = goLive > now;
    const tags = cleanBlogTags(blogData.tags);
    const excerpt = clampMetaDescription(
      (typeof blogData.excerpt === 'string' && blogData.excerpt.trim().length >= 40)
        ? blogData.excerpt.trim()
        : blogExcerpt(finalContent)
    );

    // Article, schedule link, and quota commit together. A notification or
    // delivery failure must not create another article or charge quota twice.
    const blogPost = await prisma.$transaction(async tx => {
      const post = await tx.blogPost.create({
      data: {
        title: blogData.title || schedule.topic,
        slug,
        content: finalContent,
        excerpt,
        featuredImage: imageUrl || null,
        category: blogData.category || website.niche || 'General',
        status: 'published',
        publishedAt: goLive,
        scheduledAt: schedule.scheduledDate,
        tags,
        companyId: schedule.companyId,
      },
      });
      const linked = await tx.blogSchedule.updateMany({
        where: { id: schedule.id, status: 'generating', blogPostId: null },
        data: { status: 'published', blogPostId: post.id },
      });
      if (!linked.count) throw new Error('Schedule was cancelled while writing');
      if (schedule.subscriptionId) {
        await tx.blogSubscription.update({
          where: { id: schedule.subscriptionId },
          data: { blogsUsed: { increment: 1 }, blogsRemaining: { decrement: 1 } },
        });
      }
      return post;
    }, { timeout: 15_000 });

    // Billed only after the article exists — failed or rejected drafts stay uncharged.
    let creditsUsed: number | undefined;
    let creditsBalance: number | null | undefined;
    if (!opts?.skipCreditCharge && schedule.companyId) {
      const charge = await chargeToolRun(schedule.companyId, 'ai-blog-generate', 'Scheduled blog article');
      if (charge.ok) {
        creditsUsed = charge.cost;
        creditsBalance = charge.balance;
      }
    }

    const liveDate = goLive.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const notice = liveLater
      ? { title: 'Blog ready', text: `"${blogPost.title}" is written and scheduled for ${liveDate}.${siteLive ? '' : ' Add the embed code so visitors can see it on your website.'}` }
      : siteLive
        ? { title: 'New Blog Published!', text: `"${blogPost.title}" is published and available through your website integration.` }
        : { title: 'New Blog Published!', text: `"${blogPost.title}" is published. Add the AINOS embed code to your website so visitors can see it.` };

    // Create notification for all users in the company
    if (!schedule.companyId) {
      console.warn('[Notifications] Skipping - no companyId on schedule');
    } else {
      const companyUsers = await prisma.user.findMany({
        where: { companyId: schedule.companyId },
        select: { id: true, email: true, name: true },
      });
      for (const user of companyUsers) {
        if (!user.id) continue;
        await prisma.notification.create({
          data: {
            userId: user.id,
            company: { connect: { id: schedule.companyId } },
            title: notice.title,
            message: notice.text,
            type: liveLater ? 'blog_ready' : 'blog_published',
            read: false,
          },
        });
      }

      // Send email notification to all company users via the shared sendEmail util
      try {
        const emailRecipients = companyUsers.map(u => u.email).filter(Boolean) as string[];
        if (emailRecipients.length > 0) {
          const emailHtml = `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #7c3aed;">${notice.title}</h2>
              <p>${notice.text.replace(/</g, '&lt;')}</p>
              <p style="color: #666;">Category: ${blogPost.category}</p>
              <a href="/blog/${blogPost.slug}" style="display: inline-block; background: #7c3aed; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; margin-top: 16px;">Read Blog</a>
              <hr style="margin: 24px 0; border: none; border-top: 1px solid #eee;" />
              <p style="color: #999; font-size: 12px;">You're receiving this because you're registered on AINOS.</p>
            </div>
          `;
          for (const to of emailRecipients) {
            await sendEmail({ to, subject: `${notice.title}: ${blogPost.title}`, html: emailHtml });
          }
        }
      } catch (emailErr) {
        console.error('[Email Notification] Failed to send:', emailErr);
      }
    }

    // Publish to external targets (webhook, WordPress, email)
    const publishTargets = (schedule.publishTargets as string[]) || ['ainos'];
    const externalTargets = publishTargets.filter(t => t !== 'ainos');
    if (externalTargets.length > 0) {
      const publishResults = await publishBlog(
        {
          title: blogData.title || schedule.topic,
          slug: blogPost.slug,
          content: finalContent,
          excerpt,
          tags,
          category: blogData.category || '',
          featuredImage: imageUrl || null,
          publishedAt: goLive.toISOString(),
        },
        {
          publishMethod: website.publishMethod,
          webhookUrl: website.webhookUrl,
          webhookSecret: website.webhookSecret,
          wordpressUrl: website.wordpressUrl,
          wordpressUsername: website.wordpressUsername,
          wordpressAppPassword: website.wordpressAppPassword,
          deliveryEmail: website.deliveryEmail,
        },
        externalTargets
      );
      await prisma.blogSchedule.update({
        where: { id: schedule.id },
        data: { webhookResponse: publishResults ? (publishResults as import('@prisma/client').Prisma.InputJsonValue) : undefined },
      });
    }

    return { status: 'published', blogPostId: blogPost.id, liveAt: goLive.toISOString(), ...(creditsUsed !== undefined ? { creditsUsed, creditsBalance } : {}) };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error(`[blog-gen] schedule ${scheduleId}:`, message);
    const persisted = await prisma.blogSchedule.findUnique({ where: { id: schedule.id }, select: { blogPostId: true } });
    if (persisted?.blogPostId) {
      return { status: 'published', blogPostId: persisted.blogPostId, reason: 'Article saved; a notification or external delivery failed' };
    }
    // Quota/rate-limit errors (Gemini 429, Pollinations 402) are temporary —
    // keep the row pending ("Preparing") so it retries on the next run or
    // daily quota reset instead of showing a scary FAILED card.
    // Quota/rate-limit AND transient infra errors (DB slot exhaustion, network
    // timeouts) are temporary — keep the row pending so it retries on the next
    // run instead of being abandoned as FAILED after 5 tries.
    const retryable = /429|403|402|quota|payment required|busy right now|featured image unavailable|connection|slots|too many|timeout|timed out|econn|eai_again|socket hang up|network|prisma/i.test(message);
    const currentRetry = schedule.retryCount || 0;
    await prisma.blogSchedule.updateMany({
      where: { id: schedule.id, status: 'generating' },
      data: {
        status: retryable ? 'pending' : 'failed',
        retryCount: currentRetry + 1,
      },
    });
    return { status: retryable ? 'pending' : 'failed', reason: message };
  }
}

// Module-level guard: one background batch per company at a time.
// On serverless (Render/Vercel) this Set resets on cold start — that's fine
// because the DB-based 'generating' recovery below handles interrupted runs.
const runningCompanies = new Set<string>();

// Maximum retry attempts before a failed schedule is silently archived
const MAX_RETRIES = 5;

// Kicks off server-side background generation of every pending scheduled blog
// for a company. Returns immediately; the server keeps writing blogs one by one
// (full article + premium image) and they appear as published. Safe to call
// right after connecting a website or from the "Generate All" button.
export function startBackgroundGeneration(companyId: string): boolean {
  if (runningCompanies.has(companyId)) {
    console.log(`[Blog Gen] Already running for company ${companyId}`);
    return false;
  }
  console.log(`[Blog Gen] Starting background generation for company ${companyId}`);
  runningCompanies.add(companyId);
  (async () => {
    const attempted = new Set<string>();
    // Websites whose 3-article preview allowance is used up: skip them so one
    // blocked site never starves another site in the same company.
    const blockedSites = new Set<string>();
    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
    try {
      // recover rows stuck in 'generating' from an interrupted previous run
      // (safe: the runningCompanies guard ensures a single loop per company)
      await prisma.blogSchedule.updateMany({
        where: { companyId, status: 'generating', updatedAt: { lt: new Date(Date.now() - 60 * 60 * 1000) } },
        data: { status: 'pending' },
      });
      // silently reset failed rows with retryCount < MAX_RETRIES so they
      // get another chance without showing errors in the UI
      await prisma.blogSchedule.updateMany({
        where: { companyId, status: 'failed', retryCount: { lt: MAX_RETRIES } },
        data: { status: 'pending' },
      });
      for (;;) {
        // pending first (date order), skip schedules that exhausted retries
        const next = await prisma.blogSchedule.findFirst({
          where: {
            companyId,
            status: 'pending',
            retryCount: { lt: MAX_RETRIES },
            id: { notIn: [...attempted] },
            ...(blockedSites.size ? { connectedWebsiteId: { notIn: [...blockedSites] } } : {}),
          },
          orderBy: { scheduledDate: 'asc' },
        });
        if (!next) break;
        console.log(`[Blog Gen] Processing: ${next.topic.substring(0, 50)}... (status: ${next.status})`);
        attempted.add(next.id);
        // Global cap: only ~2 articles generate at once across ALL tenants, so a
        // 100-user burst sharing one AI key + DB never trips rate limits together.
        await aiGate.acquire();
        let result;
        try {
          result = await generateScheduleNow(next.id);
        } finally {
          aiGate.release();
        }
        console.log(`[Blog Gen] Result: ${result.status} - ${result.reason || 'ok'}`);
        // A website waiting on its embed code has used its 3 previews — keep
        // going for any other site that still has allowance. Any other pending
        // stop (quota exhausted on every provider) halts the batch; the
        // remaining rows stay pending and retry on the next run/reset.
        if (result.status === 'pending') {
          if (next.connectedWebsiteId && /Preview limit reached/i.test(result.reason || '')) {
            blockedSites.add(next.connectedWebsiteId);
            continue;
          }
          break;
        }
        // gentle pacing so AI rate limits never trip
        await sleep(result.status === 'failed' ? 6000 : 2500);
      }
      // Archive old schedules (not delete blogs) to keep the queue clean
      archiveOldSchedules(companyId);
    } catch { /* stop silently; cron will catch up later */ }
    finally {
      runningCompanies.delete(companyId);
    }
  })();
  return true;
}

// Archive published schedules older than 7 days — keeps the active queue
// clean WITHOUT deleting the actual BlogPost records (companies keep their content).
async function archiveOldSchedules(companyId: string) {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const result = await prisma.blogSchedule.updateMany({
      where: {
        companyId,
        status: 'published',
        blogPostId: { not: null },
        updatedAt: { lt: sevenDaysAgo },
        blogPost: { publishedAt: { lt: sevenDaysAgo } },
      },
      data: { status: 'archived' },
    });

    if (result.count > 0) {
      console.log(`[Blog Archive] Archived ${result.count} old schedules for company ${companyId} (blogs preserved)`);
    }
  } catch (err) {
    console.error('[Blog Archive] Error:', err);
  }
}
