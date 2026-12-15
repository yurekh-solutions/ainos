import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { gateFailResponse, getUsageSnapshot } from '@/lib/usage/gate';

// GET /api/usage — the company's current plan tier, credit balance and every
// monthly/state allowance inside the workspaces it can open.
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const result = await getUsageSnapshot(session.user.email);
    if (!result.ok) return gateFailResponse(result);
    return NextResponse.json(result.snapshot);
  } catch (error) {
    console.error('Error loading usage snapshot:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
