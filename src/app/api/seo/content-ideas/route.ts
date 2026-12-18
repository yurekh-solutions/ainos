import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { generateAIText } from '@/lib/ai-provider';
import { prisma } from '@/lib/prisma';
import { assertToolCredits, chargeToolRun } from '@/lib/tool-charge';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { niche, keyword } = await req.json();
    if (!niche) return NextResponse.json({ error: 'Niche is required' }, { status: 400 });

    const account = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { companyId: true },
    });
    const companyId = account?.companyId ?? null;
    const affordable = await assertToolCredits(companyId, 'seo-content-ideas');
    if (!affordable.ok) {
      return NextResponse.json(
        { error: affordable.error, creditsRequired: affordable.cost, balance: affordable.balance },
        { status: 402 }
      );
    }

    const systemPrompt = `You are an expert content strategist. Generate high-quality SEO/AEO content ideas for a niche.

For each idea provide:
- title: compelling blog/video title
- type: Blog Post / Video / Infographic / How-To / Listicle / Case Study
- keywords: 3-5 target keywords
- outline: 4-6 bullet points covering the content structure
- searchIntent: Informational / Transactional / Commercial
- estimatedReadTime: e.g. "5 min", "12 min"

You must respond in this exact JSON format (no other text):
{
  "ideas": [
    { "title": "Example Title", "type": "Blog Post", "keywords": ["kw1", "kw2"], "outline": ["Intro", "Point 1", "Point 2", "Conclusion"], "searchIntent": "Informational", "estimatedReadTime": "7 min" }
  ]
}`;

    const userPrompt = `Generate 10 content ideas for this niche:
Niche: ${niche}
${keyword ? `Target keyword to focus on: ${keyword}` : ''}

Make ideas:
- SEO-optimized with clear search intent
- AEO-friendly (answer engine optimized)
- Trending and valuable for 2026
- Suitable for blog posts and social media repurposing
- Include actionable takeaways for readers`;

    const text = await generateAIText(systemPrompt, userPrompt, { json: true });
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      const match = text.replace(/```(?:json)?/gi, '').match(/\{[\s\S]*\}/);
      if (match) data = JSON.parse(match[0]);
      else throw new Error('Could not parse content ideas');
    }

    const ideas = Array.isArray(data?.ideas)
      ? data.ideas.filter((i: { title?: unknown }) => typeof i?.title === 'string' && i.title.trim()).slice(0, 10)
      : [];
    // An empty idea list is a failed generation — do not bill for it.
    if (!ideas.length) {
      return NextResponse.json(
        { error: 'Content ideas came back empty — please retry' },
        { status: 502 }
      );
    }
    const charge = await chargeToolRun(companyId, 'seo-content-ideas', 'SEO content ideas');
    return NextResponse.json({ ideas, creditsUsed: charge.cost, creditsBalance: charge.balance });
  } catch (error) {
    console.error('Content ideas error:', error);
    const message = error instanceof Error ? error.message : 'Content ideas failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
