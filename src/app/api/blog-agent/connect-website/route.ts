import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ensureCompany } from '@/lib/prisma-helpers';
import { connectAndAnalyzeWebsite } from '@/lib/website-scraper';
import { startBackgroundGeneration } from '@/lib/schedule-generator';
import { getBlogImage } from '@/lib/blog-images';
import { beginAction, gateFailResponse } from '@/lib/usage/gate';

// POST /api/blog-agent/connect-website
// Connect a website, scrape it, analyze with AI, create subscription + initial schedules
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const company = await ensureCompany(session.user.email, session.user.name || 'User');
    if (!company) {
      return NextResponse.json({ error: 'Failed to setup company' }, { status: 500 });
    }

    const {
      url,
      publishMethod = 'ainos',
      webhookUrl,
      webhookSecret,
      wordpressUrl,
      wordpressUsername,
      wordpressAppPassword,
      deliveryEmail,
    } = await req.json();

    if (!url) {
      return NextResponse.json({ error: 'Website URL is required' }, { status: 400 });
    }

    // Check if already connected BY THIS COMPANY (same URL can be connected by different companies)
    const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
    const existing = await prisma.connectedWebsite.findFirst({
      where: { url: normalizedUrl, companyId: company.id },
    });
    if (existing?.isActive) {
      return NextResponse.json({ error: 'This website is already connected to your account' }, { status: 409 });
    }
    // Fresh start: a previously disconnected row for this URL is cleaned up so
    // reconnecting creates a brand-new site, subscription and 30 topics.
    if (existing) {
      await prisma.blogSchedule.deleteMany({ where: { connectedWebsiteId: existing.id } });
      await prisma.blogSubscription.deleteMany({ where: { connectedWebsiteId: existing.id } });
      await prisma.connectedWebsite.delete({ where: { id: existing.id } });
    }

    // State gate: connected websites are capped per plan tier (basic = 1,
    // standard = 3, premium = 10, suite = 25; admin overrides via quotaOverrides).
    const gate = await beginAction(session.user.email, 'marketing.website_connect');
    if (!gate.ok) return gateFailResponse(gate);

    // Scrape and analyze the website
    let analysis;
    try {
      const result = await connectAndAnalyzeWebsite(normalizedUrl);
      analysis = result;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to analyze website';
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { scrapedData, analysis: aiAnalysis } = analysis;

    // Create ConnectedWebsite
    const website = await prisma.connectedWebsite.create({
      data: {
        url: normalizedUrl,
        name: scrapedData.name,
        description: scrapedData.description,
        techStack: scrapedData.techStack,
        niche: aiAnalysis.niche,
        topics: aiAnalysis.topics,
        brandVoice: aiAnalysis.brandVoice,
        competitors: aiAnalysis.competitors,
        pageLinks: scrapedData.pageLinks,
        publishMethod,
        webhookUrl: webhookUrl || null,
        webhookSecret: webhookSecret || null,
        wordpressUrl: wordpressUrl || null,
        wordpressUsername: wordpressUsername || null,
        wordpressAppPassword: wordpressAppPassword || null,
        deliveryEmail: deliveryEmail || null,
        companyId: company.id,
      },
    });

    // Auto-create BlogSubscription (30 blogs/month)
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    const subscription = await prisma.blogSubscription.create({
      data: {
        plan: 'standard',
        blogsPerMonth: 30,
        blogsUsed: 0,
        blogsRemaining: 30,
        startDate: now,
        currentPeriodEnd: periodEnd,
        autoSchedule: true,
        schedulePattern: 'daily',
        connectedWebsiteId: website.id,
        companyId: company.id,
      },
    });

    // Generate all 30 blog schedules for the month
    const topics = aiAnalysis.topics.slice(0, 30);
    const schedules = [];
    const usedImages: string[] = [];
    for (let i = 0; i < topics.length; i++) {
      // First 3 publish immediately (dated just now), then one per day going forward.
      const scheduledDate = new Date(now);
      if (i < 3) {
        scheduledDate.setTime(now.getTime() - (3 - i) * 1000);
      } else {
        scheduledDate.setDate(scheduledDate.getDate() + (i - 2));
        scheduledDate.setHours(9, 0, 0, 0);
      }

      // Generate diverse SEO keywords from topic
      const stopWords = new Set(['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our', 'out', 'how', 'what', 'which', 'their', 'this', 'that', 'with', 'from', 'have', 'been', 'will', 'each', 'make', 'like', 'long', 'look', 'many', 'some', 'them', 'then', 'than', 'into', 'more', 'also', 'just', 'over', 'such', 'take', 'year', 'very', 'when', 'come', 'could', 'other', 'after', 'most', 'about', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'of', 'in', 'to', 'is', 'it', 'as', 'at', 'by', 'on', 'or', 'an', 'be', 'we', 'he', 'do', 'go', 'no', 'my', 'me', 'us']);
      const topicWords = topics[i]
        .split(/\s+/)
        .map(w => w.replace(/[^a-zA-Z0-9]/g, ''))
        .filter(w => w.length > 3 && !stopWords.has(w.toLowerCase()))
        .slice(0, 6);
      const keywords = [aiAnalysis.niche, ...topicWords].filter(Boolean).join(', ');

      // Only the blogs publishing now are given a photo at creation time. The
      // rest are imaged by the daily cron on their own day, so connecting a site
      // can never spend a month of stock-photo quota in one second, and a card
      // that is still waiting shows the branded tile rather than a placeholder.
      const dueSoon = scheduledDate.getTime() <= now.getTime() + 24 * 60 * 60 * 1000;

      // Skip photos already used by sibling blogs so cards never repeat
      const previewImage = dueSoon
        ? await getBlogImage(topics[i], aiAnalysis.niche || undefined, usedImages, keywords)
        : null;
      if (previewImage) usedImages.push(previewImage);

      const schedule = await prisma.blogSchedule.create({
        data: {
          topic: topics[i],
          keywords,
          tone: 'Professional',
          targetWordCount: 3000,
          scheduledDate,
          status: 'pending',
          previewImage,
          publishTargets: publishMethod === 'ainos' ? ['ainos'] : ['ainos', publishMethod],
          subscriptionId: subscription.id,
          connectedWebsiteId: website.id,
          companyId: company.id,
        },
      });
      schedules.push(schedule);
    }

    await gate.commit();

    // Start writing the queued blogs right away in the background —
    // the user sees published, image-rich articles within minutes of connecting
    startBackgroundGeneration(company.id);

    return NextResponse.json({
      website: {
        id: website.id,
        url: website.url,
        name: website.name,
        techStack: website.techStack,
        niche: website.niche,
      },
      subscription: {
        id: subscription.id,
        blogsPerMonth: subscription.blogsPerMonth,
        blogsRemaining: subscription.blogsRemaining,
        currentPeriodEnd: subscription.currentPeriodEnd,
      },
      initialSchedules: schedules.length,
      topics: aiAnalysis.topics,
      brandVoice: aiAnalysis.brandVoice,
      competitors: aiAnalysis.competitors,
      usage: gate.usage,
    });
  } catch (error) {
    console.error('Connect website error:', error);
    return NextResponse.json({ error: 'Failed to connect website' }, { status: 500 });
  }
}
