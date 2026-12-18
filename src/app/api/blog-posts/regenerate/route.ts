import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateAIText } from '@/lib/ai-provider';
import { generateStudioBlog } from '@/lib/content-studio';
import { getVerifiedBlogImage } from '@/lib/blog-images';
import { generateScheduleNow } from '@/lib/schedule-generator';
import { isAdmin } from '@/lib/admin';
import { tidyBlogContent, blogQualityIssue, blogExcerpt, cleanBlogTags, clampMetaDescription } from '@/lib/blog-quality';
import { assertToolCredits, chargeToolRun } from '@/lib/tool-charge';

// POST /api/blog-posts/regenerate?id=xxx
// Regenerates content + featured image for an existing blog post (fresh angle,
// same title/slug so published URLs stay stable)
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email }, select: { companyId: true } });
    if (!user?.companyId) return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    const scope = isAdmin(session.user.email) ? {} : { companyId: user.companyId };

    const { searchParams } = new URL(req.url);
    let bodyId: string | undefined;
    try { bodyId = ((await req.json()) as { id?: string }).id; } catch { /* id may come from query */ }
    const postId = searchParams.get('id') || bodyId;
    if (!postId) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const affordable = await assertToolCredits(user.companyId, 'ai-blog-generate');
    if (!affordable.ok) {
      return NextResponse.json(
        { error: affordable.error, creditsRequired: affordable.cost, balance: affordable.balance },
        { status: 402 }
      );
    }

    const post = await prisma.blogPost.findFirst({ where: { id: postId, ...scope } });
    if (!post) {
      // Queued blogs are BlogSchedule rows — write the full article right now
      const schedule = await prisma.blogSchedule.findFirst({ where: { id: postId, ...scope } });
      if (!schedule) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      // This route asserts and charges the run itself, so the generator must not bill twice.
      const result = await generateScheduleNow(schedule.id, { force: true, skipCreditCharge: true });
      if (result.status !== 'published') {
        return NextResponse.json({ error: 'The AI is busy right now — please try again in a moment.' }, { status: 502 });
      }
      const charge = await chargeToolRun(user.companyId, 'ai-blog-generate', 'AI blog regeneration');
      return NextResponse.json({
        ok: true,
        status: result.status,
        liveAt: result.liveAt,
        creditsUsed: charge.cost,
        creditsBalance: charge.balance,
      });
    }

    const currentYear = new Date().getFullYear();
    const systemPrompt = `You are an expert SEO content writer. Completely rewrite the given blog post with a fresh angle, concrete examples and better structure. Keep the same title. Write at least 1500 words with at least 7 substantive H2 sections (180-280 words each), H3 subsections named after specific subtopics, an engaging intro, a 5-question FAQ and a useful CTA. Do not write a Table of Contents (the site renders its own), do not use {#anchor} syntax, and never use generic headings like "Practical Scenario 1/2/3", "Pro Tip" or "Industry Insight" — put tips inside paragraphs and include at most one clearly-labelled example. Use ${currentYear} for any present-day or trend reference. Write in markdown; no duplicate H1 or inline images. Never invent citations, statistics, testimonials, company facts or case studies; label hypothetical scenarios clearly.

The "imageQuery" field is a photo search phrase for a stock library, written the way a photographer would describe ONE photograph that directly illustrates this exact article (e.g. "shop owner checking phone at billing counter"). Describe what is visible, never the topic label; no brand names, no logos, no abstract words like guide, tips or success. For clothing articles, describe a person wearing the garment in a real setting (e.g. "woman in tailored trousers walking through office lobby") — never a measuring tape, a body-part close-up or a plain folded stack.

Respond in this exact JSON format (no other text):
{
  "excerpt": "140-155 char meta description",
  "content": "Full blog post in markdown",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "imageQuery": "4-8 word stock-photo search phrase for the featured image — the concrete scene, object or people a real photo should show (no brand names, no abstract words)"
}`;

    const userPrompt = `Blog title: "${post.title}"
Category: ${post.category || 'General'}
Existing tags: ${Array.isArray(post.tags) ? (post.tags as string[]).join(', ') : ''}

Write a completely new, publish-ready version of this post.`;

    let data: { excerpt?: string; content?: string; tags?: string[]; imageQuery?: string } | null = null;
    try {
      const aiRaw = await generateAIText(systemPrompt, userPrompt, { json: true, timeoutMs: 180_000, longForm: true });
      try {
        data = JSON.parse(aiRaw);
      } catch {
        const match = aiRaw.replace(/```(?:json)?/gi, '').match(/\{[\s\S]*\}/);
        if (match) data = JSON.parse(match[0]);
      }
    } catch {
      data = null;
    }

    const qualityOpts = {
      requireFaq: true,
      minFaqQuestions: 4,
      minSectionWords: 100,
      noFillerHeadings: true,
    };
    let content = data && typeof data.content === 'string' ? tidyBlogContent(data.content) : '';
    let issue = data ? blogQualityIssue(content, 1400, 7, qualityOpts) : '';
    if (!data || issue) {
      // Self-hosted Content Studio fallback (local model when configured,
      // offline editorial composer otherwise). No paid API.
      const studio = await generateStudioBlog({
        topic: post.title,
        keywords: Array.isArray(post.tags) ? (post.tags as string[]).join(', ') : '',
        tone: 'professional',
        length: 'long',
        industry: post.category || '',
      });
      if (studio) {
        const studioContent = tidyBlogContent(studio.content);
        if (!blogQualityIssue(studioContent, 1400, 7, qualityOpts)) {
          data = { excerpt: studio.excerpt, content: studioContent, tags: studio.tags };
          content = studioContent;
          issue = '';
        }
      }
    }

    if (!data) return NextResponse.json({ error: 'Regeneration failed — please try again' }, { status: 502 });
    if (issue) return NextResponse.json({ error: `Regenerated article did not pass quality checks: ${issue}. The existing post is unchanged.` }, { status: 502 });

    // Fresh high-quality featured image (Pexels → Unsplash), skipping photos
    // already used by this company's other articles. Empty when neither library
    // has something relevant — the article then keeps no image at all.
    const [usedPosts, usedSchedules, website] = await Promise.all([
      prisma.blogPost.findMany({ where: { companyId: post.companyId }, select: { featuredImage: true }, take: 100 }),
      prisma.blogSchedule.findMany({ where: { companyId: post.companyId }, select: { previewImage: true }, take: 100 }),
      prisma.connectedWebsite.findFirst({ where: { companyId: post.companyId }, select: { niche: true } }),
    ]);
    const usedImages = [...usedPosts.map(p => p.featuredImage), ...usedSchedules.map(s => s.previewImage)]
      .filter((u): u is string => Boolean(u));
    const imageContext = [typeof data.excerpt === 'string' ? data.excerpt : '', content.slice(0, 800)].filter(Boolean).join(' ');
    const imageQuery = typeof data.imageQuery === 'string' ? data.imageQuery : undefined;
    const featuredImage = await getVerifiedBlogImage(post.title, website?.niche || post.category || undefined, usedImages, imageContext, { imageQuery });

    const updated = await prisma.blogPost.update({
      where: { id: postId },
      data: {
        excerpt: clampMetaDescription(
          typeof data.excerpt === 'string' && data.excerpt.trim().length >= 40
            ? data.excerpt.trim()
            : blogExcerpt(content)
        ),
        content,
        tags: cleanBlogTags(data.tags?.length ? data.tags : post.tags),
        featuredImage: featuredImage || null,
      },
    });

    const charge = await chargeToolRun(user.companyId, 'ai-blog-generate', 'AI blog regeneration');
    return NextResponse.json({ ...updated, creditsUsed: charge.cost, creditsBalance: charge.balance });
  } catch (error) {
    console.error('Error regenerating blog post:', error);
    return NextResponse.json({ error: 'The AI is busy right now — please try again in a moment.' }, { status: 502 });
  }
}
