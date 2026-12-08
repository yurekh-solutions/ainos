/**
 * _accessAudit.cjs — read-only audit of who has what access on the DB that
 * ainos/.env points at (production). Lists companies, flags, owner emails,
 * subscription rows, workspace subscriptions and credit balances.
 */
const { PrismaClient } = require('../node_modules/@prisma/client');

(async () => {
  const prisma = new PrismaClient();
  const companies = await prisma.company.findMany({
    select: {
      id: true,
      name: true,
      aLaCarteEnabled: true,
      enabledVerticals: true,
      subscriptionStatus: true,
      creditBalance: true,
      createdAt: true,
      users: { select: { email: true, role: true } },
      subscriptions: { select: { plan: true, status: true, currentPeriodEnd: true, trialEndsAt: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });
  const ids = companies.map((c) => c.id);
  const ws = await prisma.workspaceSubscription.findMany({
    where: { companyId: { in: ids } },
    select: { companyId: true, verticalKey: true, status: true, currentPeriodEnd: true },
  });
  const wsByCompany = {};
  for (const w of ws) (wsByCompany[w.companyId] ||= []).push(w);
  for (const c of companies) {
    console.log(JSON.stringify({
      name: c.name,
      aLaCarte: c.aLaCarteEnabled,
      verts: c.enabledVerticals,
      subStatus: c.subscriptionStatus,
      credits: c.creditBalance,
      users: c.users.map((u) => u.email + '(' + u.role + ')'),
      bundle: c.subscriptions.map((s) => `${s.plan}:${s.status}@${s.currentPeriodEnd ? s.currentPeriodEnd.toISOString().slice(0, 10) : 'null'}`),
      ws: (wsByCompany[c.id] || []).map((w) => `${w.verticalKey}:${w.status}@${w.currentPeriodEnd ? w.currentPeriodEnd.toISOString().slice(0, 10) : 'null'}`),
      created: c.createdAt.toISOString().slice(0, 10),
    }));
  }
  await prisma.$disconnect();
})().catch((e) => { console.error('AUDIT FAILED:', e.message); process.exit(1); });
