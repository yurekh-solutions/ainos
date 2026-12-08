// One-shot inspection: which companies have workspace subscriptions, and what
// billing mode (aLaCarte) each is in — to explain what the dashboard shows.
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  const subs = await prisma.workspaceSubscription.findMany({
    orderBy: { updatedAt: 'desc' },
    take: 15,
    include: { company: { select: { id: true, name: true, aLaCarteEnabled: true, enabledVerticals: true } } },
  });
  console.log('=== WORKSPACE SUBSCRIPTIONS (recent 15) ===');
  for (const s of subs) {
    console.log(JSON.stringify({
      key: s.verticalKey, status: s.status, cycle: s.billingCycle,
      periodEnd: s.currentPeriodEnd, company: s.company?.name,
      aLaCarte: s.company?.aLaCarteEnabled, enabledVerticals: s.company?.enabledVerticals,
      updatedAt: s.updatedAt,
    }));
  }

  const companies = await prisma.company.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: {
      id: true, name: true, aLaCarteEnabled: true, enabledVerticals: true, createdAt: true,
      users: { select: { email: true, role: true }, take: 5 },
      _count: { select: { workspaceSubscriptions: true } },
    },
  });
  console.log('\n=== COMPANIES (recent 10) ===');
  for (const c of companies) {
    console.log(JSON.stringify({
      name: c.name, aLaCarte: c.aLaCarteEnabled, enabledVerticals: c.enabledVerticals,
      subs: c._count.workspaceSubscriptions,
      users: c.users.map((u) => `${u.email}(${u.role})`),
      createdAt: c.createdAt,
    }));
  }
  await prisma.$disconnect();
})();
