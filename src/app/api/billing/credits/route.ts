import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getCreditBalance, getCreditHistory } from '@/lib/credits';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(req);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user?.companyId) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    const balance = await getCreditBalance(user.companyId);
    // The top-bar pill only needs the number; skip the ledger query for it.
    if (req.nextUrl.searchParams.get('balanceOnly') === '1') {
      return NextResponse.json({ balance });
    }
    const history = await getCreditHistory(user.companyId);

    return NextResponse.json({ balance, history });
  } catch (error) {
    console.error('Error fetching credits:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
