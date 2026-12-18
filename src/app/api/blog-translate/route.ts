import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateAIText } from '@/lib/ai-provider';
import { isAdmin } from '@/lib/admin';
import { assertToolCredits, chargeToolRun } from '@/lib/tool-charge';

// Multi-Language Blog Translation - translates blogs to Hindi, Marathi, Spanish, etc.
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { blogId, targetLang } = await req.json();
    if (!blogId || !targetLang) {
      return NextResponse.json({ error: 'Blog ID and target language required' }, { status: 400 });
    }

    const account = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { companyId: true },
    });
    const companyId = account?.companyId ?? null;

    // Tenant isolation: the post is picked by an id straight from the request,
    // so it has to be confined to the caller's company. Platform admins keep
    // the platform-wide view. Without this, any signed-in account could read
    // and overwrite another company's unpublished article.
    const scope = isAdmin(session.user.email) ? {} : { companyId: companyId ?? '__none__' };
    const post = await prisma.blogPost.findFirst({ where: { id: blogId, ...scope } });
    if (!post) return NextResponse.json({ error: 'Blog not found' }, { status: 404 });

    const affordable = await assertToolCredits(companyId, 'ai-blog-translate');
    if (!affordable.ok) {
      return NextResponse.json(
        { error: affordable.error, creditsRequired: affordable.cost, balance: affordable.balance },
        { status: 402 }
      );
    }

    const langMap: Record<string, string> = {
      'hi': 'Hindi',
      'mr': 'Marathi',
      'es': 'Spanish',
      'fr': 'French',
      'de': 'German',
      'ar': 'Arabic',
      'pt': 'Portuguese',
      'ja': 'Japanese'
    };

    const langName = langMap[targetLang];
    if (!langName) {
      return NextResponse.json({ error: 'Unsupported language' }, { status: 400 });
    }

    const content = post.content || '';

    const systemPrompt = `You are a professional translator. Translate content to ${langName} while preserving markdown format.`;
    const userPrompt = `Translate this blog post to ${langName}.

Rules:
- Keep the same markdown format (headings, lists, bold, italic)
- Keep URLs and code blocks unchanged
- Translate only the text content
- Maintain the same tone and style
- Keep FAQ section format intact

Blog Title: ${post.title}
Content:
${content}`;

    const translated = await generateAIText(systemPrompt, userPrompt);

    // Nothing was actually translated: an empty reply, or the provider echoing
    // the source back. Storing that would publish an English post labelled as
    // the target language, and billing it would charge for a failed run.
    const copy = typeof translated === 'string' ? translated.trim() : '';
    if (!copy || copy === (content || '').trim()) {
      return NextResponse.json(
        { error: `The translator returned no ${langName} copy. Nothing was charged - please try again.` },
        { status: 502 }
      );
    }

    // Check if translation already exists
    const existingSlug = `${post.slug}-${targetLang}`;
    const existing = await prisma.blogPost.findFirst({ where: { slug: existingSlug, ...scope } });

    // Charge only once the copy is actually stored. A model that answers but a
    // write that fails must not cost the company 15 credits for nothing.
    let updated = false;

    if (existing) {
      // Update existing translation
      await prisma.blogPost.update({
        where: { id: existing.id },
        data: { content: copy, language: targetLang, publishedAt: new Date() },
      });
      updated = true;
    } else {
      // Create new translation, tagged with the language it was translated into
      await prisma.blogPost.create({
        data: {
          title: post.title,
          slug: existingSlug,
          content: copy,
          excerpt: post.excerpt,
          category: post.category,
          tags: post.tags ?? undefined,
          language: targetLang,
          status: 'published',
          companyId: post.companyId,
          featuredImage: post.featuredImage,
        },
      });
    }

    const charge = await chargeToolRun(companyId, 'ai-blog-translate', 'Blog translation');
    return NextResponse.json({
      success: true,
      slug: existingSlug,
      language: targetLang,
      updated,
      creditsUsed: charge.cost,
      creditsBalance: charge.balance,
    });
  } catch (error) {
    console.error('Translation error:', error);
    return NextResponse.json({ error: 'Failed to translate blog' }, { status: 500 });
  }
}
