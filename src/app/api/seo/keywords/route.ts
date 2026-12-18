import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { generateAIText } from '@/lib/ai-provider';
import { prisma } from '@/lib/prisma';
import { assertToolCredits, chargeToolRun } from '@/lib/tool-charge';

// Live Google Autocomplete phrases — real queries people type into Google.
// Returns [] on any failure (network, timeout, blocked) so keyword research
// still works with AI-only ideas.
async function fetchGoogleSuggestions(seed: string): Promise<string[]> {
  const seeds = [seed, `${seed} `, `best ${seed}`, `${seed} how`, `${seed} near me`];
  const results = await Promise.all(
    seeds.map(async (q) => {
      try {
        const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=in&q=${encodeURIComponent(q)}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36' },
          signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) return [];
        const parsed = JSON.parse(await res.text());
        return Array.isArray(parsed) && Array.isArray(parsed[1])
          ? parsed[1].map((s: unknown) => String(s).trim()).filter(Boolean)
          : [];
      } catch {
        return [];
      }
    })
  );
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of results.flat()) {
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= 30) break;
  }
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { keyword, niche } = await req.json();
    if (!keyword || typeof keyword !== 'string' || !keyword.trim()) {
      return NextResponse.json({ error: 'Keyword is required' }, { status: 400 });
    }
    const seed = keyword.trim();

    const account = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { companyId: true },
    });
    const companyId = account?.companyId ?? null;
    const affordable = await assertToolCredits(companyId, 'seo-keyword-research');
    if (!affordable.ok) {
      return NextResponse.json(
        { error: affordable.error, creditsRequired: affordable.cost, balance: affordable.balance },
        { status: 402 }
      );
    }

    const googleSuggestions = await fetchGoogleSuggestions(seed);
    const liveBlock = googleSuggestions.length
      ? `LIVE GOOGLE AUTOCOMPLETE SUGGESTIONS (real phrases people type in Google right now — build keyword ideas around these where relevant):\n${googleSuggestions.map((s) => `- ${s}`).join('\n')}`
      : 'LIVE GOOGLE AUTOCOMPLETE: unavailable right now — generate strong keyword ideas from the seed keyword.';

    const systemPrompt = `You are an expert SEO keyword researcher. Generate high-value keyword suggestions based on a seed keyword and niche.

For each keyword provide:
- keyword: the exact keyword phrase
- difficulty: Low / Medium / High
- volume: rough monthly search demand as a short label (e.g. "Low", "Medium", "High" or a rough range)
- intent: Informational / Navigational / Transactional / Commercial
- cpc: rough cost-per-click band (e.g. "Low", "Medium", "High")
- trend: trending, stable, or seasonal

Be honest: volume, difficulty and CPC are rough estimates, not measured data. Do not invent precise numbers.

You must respond in this exact JSON format (no other text):
{
  "keywords": [
    { "keyword": "example keyword", "difficulty": "Low", "volume": "Medium", "intent": "Informational", "cpc": "Low", "trend": "stable" }
  ]
}`;

    const userPrompt = `Generate 20 keyword ideas for:
Seed keyword: "${seed}"
${niche ? `Niche/Industry: ${niche}` : ''}

${liveBlock}

Include a mix of:
- Short-tail keywords
- Long-tail keywords
- Question-based keywords
- Local/global variations
- High commercial intent keywords`;

    const text = await generateAIText(systemPrompt, userPrompt, { json: true });
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      const match = text.replace(/```(?:json)?/gi, '').match(/\{[\s\S]*\}/);
      if (match) data = JSON.parse(match[0]);
      else throw new Error('Could not parse keyword data');
    }

    const liveSet = new Set(googleSuggestions.map((s) => s.toLowerCase()));
    const rawKeywords: Array<Record<string, unknown>> = Array.isArray(data.keywords) ? data.keywords : [];
    const seen = new Set<string>();
    const keywords: Array<Record<string, unknown>> = [];

    // Real Google suggestions first so live data is always visible
    for (const suggestion of googleSuggestions.slice(0, 8)) {
      const key = suggestion.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      keywords.push({
        keyword: suggestion,
        difficulty: '—',
        volume: '—',
        intent: 'Informational',
        cpc: '—',
        trend: 'live',
        source: 'google-live',
      });
    }

    for (const k of rawKeywords) {
      const phrase = String(k.keyword ?? '').trim();
      if (!phrase) continue;
      const key = phrase.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      keywords.push({
        ...k,
        keyword: phrase,
        source: liveSet.has(key) ? 'google-live' : 'ai-estimate',
      });
      if (keywords.length >= 20) break;
    }

    // Nothing usable came back — no live suggestions and no AI keywords. Never
    // debit credits for an empty research run.
    if (!keywords.length) {
      return NextResponse.json(
        { error: 'Keyword research returned no usable phrases — please retry' },
        { status: 502 }
      );
    }

    const charge = await chargeToolRun(companyId, 'seo-keyword-research', 'SEO keyword research');
    return NextResponse.json({
      keywords,
      googleSuggestions: googleSuggestions.slice(0, 12),
      dataNote:
        'Keyword phrases marked "Live Google" are real autocomplete suggestions from Google. Volume, difficulty and CPC for AI ideas are rough estimates, not measured search-volume data.',
      creditsUsed: charge.cost,
      creditsBalance: charge.balance,
    });
  } catch (error) {
    console.error('Keyword research error:', error);
    const message = error instanceof Error ? error.message : 'Keyword research failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
