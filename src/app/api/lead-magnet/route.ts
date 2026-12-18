import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateAIText } from '@/lib/ai-provider';
import { isAdmin } from '@/lib/admin';
import { assertToolCredits, chargeToolRun } from '@/lib/tool-charge';

// AI Lead Magnet Generator - converts blog into checklist/cheatsheet/template

/** Accepts a bare JSON payload or one wrapped in a markdown fence. */
function parseStructured(raw: string): unknown | null {
  const candidates = [raw, raw.replace(/```(?:json)?/gi, '')];
  const braced = raw.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (braced) candidates.push(braced[0]);

  for (const candidate of candidates) {
    try {
      const value = JSON.parse(candidate.trim());
      if (value && typeof value === 'object') return value;
    } catch {
      // try the next shape
    }
  }
  return null;
}

/**
 * A parsed object is only usable when it actually carries the magnet. Providers
 * answer with `{}` or `{ "items": [] }` when they run out of steam, and that is
 * a failed generation — not something to store or bill.
 */
function hasUsableContent(type: string, value: unknown): boolean {
  const text = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
  if (Array.isArray(value)) {
    return value.some(v => text(v) || (v && typeof v === 'object'));
  }
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  if (type === 'cheatsheet') {
    const sections = Array.isArray(record.sections) ? record.sections : [];
    return sections.some(s => {
      if (!s || typeof s !== 'object') return false;
      const row = s as Record<string, unknown>;
      return text(row.heading) || (Array.isArray(row.items) && row.items.some(text));
    });
  }
  if (type === 'template') {
    const fields = Array.isArray(record.fields) ? record.fields : [];
    return fields.some(f => f && typeof f === 'object' && text((f as Record<string, unknown>).label));
  }
  // Checklist (default): a list of steps under any common key, or any content.
  const list = [record.items, record.checklist, record.steps, record.data]
    .find(Array.isArray) as unknown[] | undefined;
  if (list) return list.some(v => text(v) || (v && typeof v === 'object'));
  return Object.values(record).some(v => text(v) || (Array.isArray(v) && v.length > 0));
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { blogId, type } = await req.json();
    if (!blogId) return NextResponse.json({ error: 'Blog ID required' }, { status: 400 });

    const post = await prisma.blogPost.findUnique({ where: { id: blogId } });
    if (!post) return NextResponse.json({ error: 'Blog not found' }, { status: 404 });

    const account = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { companyId: true },
    });
    const companyId = account?.companyId ?? null;
    if (!isAdmin(session.user.email) && post.companyId !== companyId) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }
    const affordable = await assertToolCredits(companyId, 'lead-magnet');
    if (!affordable.ok) {
      return NextResponse.json(
        { error: affordable.error, creditsRequired: affordable.cost, balance: affordable.balance },
        { status: 402 }
      );
    }

    const magnetType = type || 'checklist';
    const content = post.content || '';

    let systemPrompt = '';
    let userPrompt = '';

    switch (magnetType) {
      case 'checklist':
        systemPrompt = 'You are a content strategist. Extract actionable steps from blog content as a checklist.';
        userPrompt = `Convert this blog into a step-by-step checklist (10-15 items). Each item should be actionable and concise.
        
Blog Title: ${post.title}
Content: ${content.substring(0, 3000)}

Return as JSON array of strings: ["Step 1: ...", "Step 2: ..."]`;
        break;

      case 'cheatsheet':
        systemPrompt = 'You are a content strategist. Create a quick-reference cheatsheet from blog content.';
        userPrompt = `Create a cheatsheet with key takeaways, tips, and formulas from this blog.
        
Blog Title: ${post.title}
Content: ${content.substring(0, 3000)}

Return as JSON: { "title": "...", "sections": [{ "heading": "...", "items": ["...", "..."] }] }`;
        break;

      case 'template':
        systemPrompt = 'You are a content strategist. Create a reusable template from blog content.';
        userPrompt = `Create a fill-in-the-blank template based on this blog's framework.
        
Blog Title: ${post.title}
Content: ${content.substring(0, 3000)}

Return as JSON: { "title": "...", "description": "...", "fields": [{ "label": "...", "placeholder": "...", "type": "text|textarea|select" }] }`;
        break;

      default:
        return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    const result = await generateAIText(systemPrompt, userPrompt, { json: true });

    // The prompts ask for JSON, but the provider sometimes answers with prose or
    // a fenced block. Check before billing: handing raw text to a caller that
    // expects structured data is a broken contract, and it must not cost 20 credits.
    const parsed = parseStructured(result);
    if (parsed === null || !hasUsableContent(magnetType, parsed)) {
      return NextResponse.json(
        { error: 'The model did not return usable structured output. Nothing was charged - please try again.' },
        { status: 502 }
      );
    }

    const charge = await chargeToolRun(companyId, 'lead-magnet', `Lead magnet (${magnetType})`);
    return NextResponse.json({
      type: magnetType,
      blogTitle: post.title,
      content: result,
      data: parsed,
      creditsUsed: charge.cost,
      creditsBalance: charge.balance
    });
  } catch (error) {
    console.error('Lead magnet error:', error);
    return NextResponse.json({ error: 'Failed to generate lead magnet' }, { status: 500 });
  }
}
