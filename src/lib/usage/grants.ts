import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { addCredits } from '@/lib/credits';
import { verticalByKey } from '@/lib/verticals';
import {
  SUITE_MONTHLY_CREDITS,
  creditsForWorkspaceTier,
  periodFor,
  tierFromEdition,
} from '@/lib/plans/catalog';

/**
 * MONTHLY PLAN CREDIT GRANTS — fuel for the credit-metered tools that live in
 * suites whose main allowance is a quota/state meter.
 *
 * Idempotency lives in PlanGrantLog's unique (companyId, source, periodKey):
 * a retried settlement, webhook or cron run can never double-credit a wallet
 * inside the same billing period.
 */

export async function grantWorkspaceMonthlyCredits(
  companyId: string,
  verticalKey: string,
  edition: number | null | undefined,
  startedAt?: Date | null,
  now: Date = new Date(),
): Promise<number> {
  const tier = tierFromEdition(edition);
  const credits = creditsForWorkspaceTier(tier);
  if (credits <= 0) return 0;

  const source = `workspace:${verticalKey}`;
  const period = periodFor(startedAt ?? null, now);
  try {
    await prisma.planGrantLog.create({
      data: { companyId, source, periodKey: period.key, credits },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return 0;
    throw error;
  }

  const label = verticalByKey(verticalKey)?.shortTitle || verticalKey;
  await addCredits(companyId, credits, `${label} workspace (${tier}): monthly credit grant`);
  return credits;
}

export async function grantSuiteMonthlyCredits(
  companyId: string,
  startedAt?: Date | null,
  now: Date = new Date(),
): Promise<number> {
  const source = 'suite';
  const period = periodFor(startedAt ?? null, now);
  try {
    await prisma.planGrantLog.create({
      data: { companyId, source, periodKey: period.key, credits: SUITE_MONTHLY_CREDITS },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return 0;
    throw error;
  }

  await addCredits(companyId, SUITE_MONTHLY_CREDITS, 'AINOS One: monthly credit grant');
  return SUITE_MONTHLY_CREDITS;
}

/** Run a task per item with bounded parallelism so large subscriber lists never
 * time out the cron or open unbounded DB connections. */
async function runBatched<T>(items: T[], batchSize: number, task: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    await Promise.all(batch.map(task));
  }
}

/** Cron helper: grant the current-period credits to every live workspace subscription. */
export async function grantDueWorkspaceCredits(now: Date = new Date()): Promise<number> {
  const subs = await prisma.workspaceSubscription.findMany({
    where: { status: { in: ['active', 'cancelled'] }, currentPeriodEnd: { gt: now } },
    select: { companyId: true, verticalKey: true, edition: true, startedAt: true },
  });

  let granted = 0;
  await runBatched(subs, 8, async (sub) => {
    try {
      const credits = await grantWorkspaceMonthlyCredits(
        sub.companyId,
        sub.verticalKey,
        sub.edition,
        sub.startedAt,
        now,
      );
      if (credits > 0) granted++;
    } catch (error) {
      console.error('[usage] workspace credit grant failed:', sub.companyId, sub.verticalKey, error);
    }
  });
  return granted;
}

/** Cron helper: grant the current-period credits to every live paid AINOS One suite. */
export async function grantDueSuiteCredits(now: Date = new Date()): Promise<number> {
  const subs = await prisma.subscription.findMany({
    where: {
      status: 'active',
      plan: 'one',
      companyId: { not: null },
      currentPeriodEnd: { gt: now },
    },
    select: { companyId: true, startDate: true },
  });

  let granted = 0;
  await runBatched(subs, 8, async (sub) => {
    if (!sub.companyId) return;
    try {
      const credits = await grantSuiteMonthlyCredits(sub.companyId, sub.startDate, now);
      if (credits > 0) granted++;
    } catch (error) {
      console.error('[usage] suite credit grant failed:', sub.companyId, error);
    }
  });
  return granted;
}
