/**
 * backfill-monthly-credits-3000.cjs — one-time top-up after the flat 3,000-credit
 * monthly allowance took effect.
 *
 * Active subscriptions whose current billing period was already granted at the
 * old tier rate (500 / 1500 / 5000 / 8000 / 10000) keep the old PlanGrantLog
 * row, so the daily cron will not grant again until next period. This script
 * tops up the difference (3000 - already granted) for the current period and
 * updates the log row, so re-running it is a no-op.
 *
 * Usage (from the ainos folder, against the DB in .env):
 *   node scripts/backfill-monthly-credits-3000.cjs          # dry run
 *   node scripts/backfill-monthly-credits-3000.cjs --apply  # write changes
 */
const { PrismaClient } = require('../node_modules/@prisma/client');

const TARGET = 3000;
const APPLY = process.argv.includes('--apply');

// Mirrors periodFor() in src/lib/plans/catalog.ts — anchored on the
// subscription's start day (UTC), clamped to month length.
function periodKeyFor(anchor, now) {
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth();
  const anchoredDay = (y, m) => {
    const day = anchor.getUTCDate();
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day, daysInMonth)));
  };
  if (!anchor) return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  let start = anchoredDay(year, month);
  if (start.getTime() > now.getTime()) {
    month -= 1;
    if (month < 0) { month = 11; year -= 1; }
    start = anchoredDay(year, month);
  }
  return start.toISOString().slice(0, 10);
}

async function topUp(prisma, label, log, description) {
  const delta = TARGET - log.credits;
  if (delta <= 0) return false;
  if (!APPLY) {
    console.log(`  [dry-run] would add +${delta} credits to company ${log.companyId} (${description})`);
    return true;
  }
  return prisma.$transaction(async (tx) => {
    // Optimistic claim: only the run that flips credits 500 -> 3000 pays out.
    const claimed = await tx.planGrantLog.updateMany({
      where: { id: log.id, credits: log.credits },
      data: { credits: TARGET },
    });
    if (claimed.count === 0) return false;
    const wallet = await tx.creditBalance.upsert({
      where: { companyId: log.companyId },
      update: { balance: { increment: delta } },
      create: { companyId: log.companyId, balance: delta },
    });
    await tx.creditTransaction.create({
      data: {
        companyId: log.companyId,
        type: 'credit',
        amount: delta,
        balanceAfter: wallet.balance,
        description,
      },
    });
    console.log(`  [applied] +${delta} credits -> company ${log.companyId}, balance now ${wallet.balance}`);
    return true;
  });
}

(async () => {
  const prisma = new PrismaClient();
  const now = new Date();
  console.log(`Mode: ${APPLY ? 'APPLY' : 'DRY RUN'} | now=${now.toISOString()} | target=${TARGET}`);

  let changed = 0;
  const companyCache = new Map();
  const companyName = async (id) => {
    if (!companyCache.has(id)) {
      const c = await prisma.company.findUnique({ where: { id }, select: { name: true } });
      companyCache.set(id, c?.name || id);
    }
    return companyCache.get(id);
  };

  // 1) Live workspace subscriptions (active or cancelled-but-paid-up).
  console.log('\n== Workspace subscriptions ==');
  const wsSubs = await prisma.workspaceSubscription.findMany({
    where: { status: { in: ['active', 'cancelled'] }, currentPeriodEnd: { gt: now } },
    select: { companyId: true, verticalKey: true, label: true, edition: true, status: true, startedAt: true },
  });
  for (const sub of wsSubs) {
    const source = `workspace:${sub.verticalKey}`;
    const periodKey = periodKeyFor(sub.startedAt, now);
    const log = await prisma.planGrantLog.findUnique({
      where: { companyId_source_periodKey: { companyId: sub.companyId, source, periodKey } },
    });
    const name = await companyName(sub.companyId);
    if (!log) {
      console.log(`- ${name} / ${sub.verticalKey}: no grant row for ${periodKey} yet (cron will grant ${TARGET})`);
      continue;
    }
    if (log.credits >= TARGET) {
      console.log(`- ${name} / ${sub.verticalKey}: already ${log.credits} for ${periodKey} — skip`);
      continue;
    }
    console.log(`- ${name} / ${sub.verticalKey}: granted ${log.credits} for ${periodKey} — top up ${TARGET - log.credits}`);
    const label = sub.label || sub.verticalKey;
    if (await topUp(prisma, label, log, `${label} workspace: monthly allowance updated to 3,000 credits`)) changed++;
  }

  // 2) Paid AINOS One suite subscriptions.
  console.log('\n== AINOS One suite subscriptions ==');
  const suiteSubs = await prisma.subscription.findMany({
    where: { status: 'active', plan: 'one', companyId: { not: null }, currentPeriodEnd: { gt: now } },
    select: { companyId: true, startDate: true, planName: true },
  });
  for (const sub of suiteSubs) {
    const periodKey = periodKeyFor(sub.startDate, now);
    const log = await prisma.planGrantLog.findUnique({
      where: { companyId_source_periodKey: { companyId: sub.companyId, source: 'suite', periodKey } },
    });
    const name = await companyName(sub.companyId);
    if (!log) {
      console.log(`- ${name} (AINOS One): no grant row for ${periodKey} yet (cron will grant ${TARGET})`);
      continue;
    }
    if (log.credits >= TARGET) {
      console.log(`- ${name} (AINOS One): already ${log.credits} for ${periodKey} — skip`);
      continue;
    }
    console.log(`- ${name} (AINOS One): granted ${log.credits} for ${periodKey} — top up ${TARGET - log.credits}`);
    if (await topUp(prisma, 'AINOS One', log, 'AINOS One: monthly allowance updated to 3,000 credits')) changed++;
  }

  // 3) Legacy plan subscriptions refilled by /api/cron/refresh-credits.
  console.log('\n== Legacy plan subscriptions (monthlyCreditGrant column) ==');
  const legacy = await prisma.subscription.findMany({
    where: {
      status: 'active',
      companyId: { not: null },
      monthlyCreditGrant: { gt: 0, lt: TARGET },
    },
    select: { id: true, companyId: true, plan: true, planName: true, monthlyCreditGrant: true },
  });
  if (!legacy.length) console.log('- none');
  for (const sub of legacy) {
    const name = await companyName(sub.companyId);
    console.log(`- ${name} (${sub.planName || sub.plan}): monthlyCreditGrant ${sub.monthlyCreditGrant} -> ${TARGET} (next monthly refresh)`);
    if (APPLY) {
      await prisma.subscription.updateMany({
        where: { id: sub.id, monthlyCreditGrant: sub.monthlyCreditGrant },
        data: { monthlyCreditGrant: TARGET },
      });
      changed++;
    }
  }

  console.log(`\nDone. ${APPLY ? 'Rows changed: ' : 'Rows that would change: '}${changed}`);
  await prisma.$disconnect();
})().catch((e) => { console.error('BACKFILL FAILED:', e.message); process.exit(1); });
