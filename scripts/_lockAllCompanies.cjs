/**
 * _lockAllCompanies.cjs — end the legacy "everything open" grandfathering.
 *
 * Run once after the locking deploy, against the DB ainos/.env points at:
 *   1. Expire free dev-stub workspace rows (paymentId 'dev_stub' = never paid).
 *   2. Flip every company to aLaCarteEnabled = true (payment required model).
 *   3. Rewrite enabledVerticals from the real ledger: a PAID 'one' bundle opens
 *      everything, otherwise only active/cancelled-in-period workspace rows
 *      grant their key. Everyone else ends with [] = all workspaces locked.
 *
 * Idempotent: re-running produces the same state. The developer allow-list
 * (soniajaiswal2222@gmail.com) bypasses gating in the app regardless of rows.
 */
const { PrismaClient } = require('../node_modules/@prisma/client');

// Keep in sync with ALL_VERTICAL_KEYS in src/lib/verticals.ts (VERTICALS keys).
const ALL_VERTICAL_KEYS = [
  'crm', 'supply', 'people', 'support', 'workspace', 'finance',
  'billing', 'marketing', 'ecommerce', 'pos', 'manufacturing', 'operations',
];

(async () => {
  const prisma = new PrismaClient();
  const now = new Date();

  const stubs = await prisma.workspaceSubscription.updateMany({
    where: { status: 'active', paymentId: 'dev_stub' },
    data: { status: 'expired', currentPeriodEnd: now },
  });
  console.log('expired dev-stub rows:', stubs.count);

  const companies = await prisma.company.findMany({
    select: {
      id: true, name: true, aLaCarteEnabled: true, enabledVerticals: true,
      users: { select: { email: true } },
      subscriptions: { select: { plan: true, status: true, currentPeriodEnd: true } },
      workspaceSubscriptions: { select: { verticalKey: true, status: true, currentPeriodEnd: true } },
    },
  });
  await prisma.company.updateMany({ data: { aLaCarteEnabled: true } });
  console.log('companies flipped to aLaCarte:', companies.length);

  for (const c of companies) {
    const paidOne = c.subscriptions.some(
      (s) => s.plan === 'one' && s.status === 'active' &&
        (!s.currentPeriodEnd || s.currentPeriodEnd.getTime() > now.getTime()),
    );
    const granted = paidOne
      ? [...ALL_VERTICAL_KEYS]
      : c.workspaceSubscriptions
          .filter((w) => (w.status === 'active' || w.status === 'cancelled') &&
            w.currentPeriodEnd && w.currentPeriodEnd.getTime() > now.getTime())
          .map((w) => w.verticalKey);
    await prisma.company.update({ where: { id: c.id }, data: { enabledVerticals: granted } });
    console.log(JSON.stringify({
      company: c.name,
      users: c.users.map((u) => u.email),
      before: { aLaCarte: c.aLaCarteEnabled, verts: c.enabledVerticals },
      after: { aLaCarte: true, verts: granted },
    }));
  }
  await prisma.$disconnect();
  console.log('MIGRATION DONE — everyone without a paid workspace is now locked.');
})().catch((e) => { console.error('MIGRATION FAILED:', e.message); process.exit(1); });
