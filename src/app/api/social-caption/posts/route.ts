import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ensureCompany } from '@/lib/prisma-helpers';

// Saved and scheduled social caption packs for the Social Media tool.
// All queries are scoped to the signed-in user's company.

const VALID_STATUSES = new Set(['saved', 'scheduled', 'posted']);

async function getCompany(req: NextRequest) {
  const session = await getServerSession(req);
  if (!session?.user?.email) return null;
  const company = await ensureCompany(session.user.email, session.user.name || 'User');
  if (!company) return null;
  return { companyId: company.id, email: session.user.email };
}

// GET /api/social-caption/posts - List saved & scheduled posts
export async function GET(req: NextRequest) {
  try {
    const ctx = await getCompany(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const posts = await prisma.socialPost.findMany({
      where: { companyId: ctx.companyId },
      orderBy: [{ createdAt: 'desc' }],
      take: 100,
    });

    return NextResponse.json({ posts });
  } catch (error) {
    console.error('List social posts error:', error);
    return NextResponse.json({ error: 'Failed to load saved posts' }, { status: 500 });
  }
}

// POST /api/social-caption/posts - Save a generated caption pack
export async function POST(req: NextRequest) {
  try {
    const ctx = await getCompany(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const platforms = Array.isArray(body.platforms) ? body.platforms : [];
    if (!topic) return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
    if (!platforms.length) return NextResponse.json({ error: 'At least one platform caption is required' }, { status: 400 });

    const status = VALID_STATUSES.has(body.status) ? body.status : 'saved';
    let scheduledAt: Date | null = null;
    if (status === 'scheduled') {
      const parsed = body.scheduledAt ? new Date(body.scheduledAt) : null;
      if (!parsed || Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: 'A valid schedule date is required' }, { status: 400 });
      }
      scheduledAt = parsed;
    }

    const post = await prisma.socialPost.create({
      data: {
        topic,
        tone: typeof body.tone === 'string' ? body.tone : null,
        language: typeof body.language === 'string' ? body.language : 'english',
        platforms,
        generalTips: Array.isArray(body.generalTips) ? body.generalTips : undefined,
        imageAnalysis: typeof body.imageAnalysis === 'string' ? body.imageAnalysis : null,
        status,
        scheduledAt,
        postedAt: status === 'posted' ? new Date() : null,
        companyId: ctx.companyId,
        createdBy: ctx.email,
      },
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error('Create social post error:', error);
    return NextResponse.json({ error: 'Failed to save post' }, { status: 500 });
  }
}

// PUT /api/social-caption/posts?id=xxx - Update status / schedule
export async function PUT(req: NextRequest) {
  try {
    const ctx = await getCompany(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Post ID is required' }, { status: 400 });

    const existing = await prisma.socialPost.findFirst({ where: { id, companyId: ctx.companyId } });
    if (!existing) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (typeof body.status === 'string') {
      if (!VALID_STATUSES.has(body.status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
      }
      data.status = body.status;
      if (body.status === 'scheduled') {
        const parsed = body.scheduledAt ? new Date(body.scheduledAt) : existing.scheduledAt;
        if (!parsed || Number.isNaN(parsed.getTime())) {
          return NextResponse.json({ error: 'A valid schedule date is required' }, { status: 400 });
        }
        data.scheduledAt = parsed;
        data.postedAt = null;
      } else if (body.status === 'posted') {
        data.postedAt = new Date();
      } else {
        data.scheduledAt = null;
        data.postedAt = null;
      }
    } else if (body.scheduledAt) {
      const parsed = new Date(body.scheduledAt);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: 'A valid schedule date is required' }, { status: 400 });
      }
      data.scheduledAt = parsed;
      if (existing.status === 'saved') data.status = 'scheduled';
    }
    if (typeof body.topic === 'string' && body.topic.trim()) data.topic = body.topic.trim();
    if (Array.isArray(body.platforms)) data.platforms = body.platforms;

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }

    const post = await prisma.socialPost.update({ where: { id }, data });
    return NextResponse.json({ post });
  } catch (error) {
    console.error('Update social post error:', error);
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 });
  }
}

// DELETE /api/social-caption/posts?id=xxx - Remove a saved post
export async function DELETE(req: NextRequest) {
  try {
    const ctx = await getCompany(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Post ID is required' }, { status: 400 });

    const existing = await prisma.socialPost.findFirst({ where: { id, companyId: ctx.companyId } });
    if (!existing) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    await prisma.socialPost.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete social post error:', error);
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}
