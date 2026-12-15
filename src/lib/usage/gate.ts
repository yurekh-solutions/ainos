import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getPlanWindow, type PlanWindow } from '@/lib/billing';
import { getEffectiveVerticals } from '@/lib/entitlements';
import { findUserByEmail } from '@/lib/identity';
import { isDeveloperEmail } from '@/lib/dev-access';
import { ALL_VERTICAL_KEYS, type Vertical } from '@/lib/verticals';
import { assertToolCredits, chargeToolRun } from '@/lib/tool-charge';
import { getCreditBalance } from '@/lib/credits';
import {
  METRICS,
  getAction,
  getMetric,
  periodFor,
  tierFromEdition,
  type MeterKind,
  type MetricDef,
  type QuotaTier,
  type VerticalKey,
} from '@/lib/plans/catalog';

/**
 * USAGE GATEWAY — the one place every suite action asks for permission.
 *
 * beginAction(email, actionKey, { units }) runs, in order:
 *   1. Who is this? (session email → user → company)
 *   2. Door: is this workspace unlocked for the company? (entitlements)
 *   3. Tier: trial / basic / standard / premium / suite / legacy
 *   4. Meter: the single meter declared for the action
 *        quota     → reserve `units` in UsageCounter for the current period
 *        state     → compare live row count against the tier cap
 *        credits   → afford-check the wallet; charge on commit
 *        unlimited → always allow
 *
 * Routes call commit() only after the work succeeded, and rollback() on any
 * failure path — so failed generations/sends are never billed.
 */

export interface GateFail {
  ok: false;
  status: number;
  code: string;
  error: string;
  metric?: string;
  used?: number;
  limit?: number | null;
  resetsAt?: string | null;
  upgradeUrl?: string;
  extra?: Record<string, unknown>;
}

export interface GateUsage {
  metric: string | null;
  label: string;
  unit: string;
  meter: MeterKind;
  used: number | null;
  limit: number | null;
  resetsAt: string | null;
  creditsUsed?: number;
  creditsBalance?: number | null;
}

export interface GateOk {
  ok: true;
  action: string;
  vertical: VerticalKey;
  tier: QuotaTier;
  meter: MeterKind;
  units: number;
  companyId: string;
  metric: string | null;
  label: string;
  used: number | null;
  limit: number | null;
  resetsAt: string | null;
  periodKey: string | null;
  creditsUsed: number;
  creditsBalance: number | null;
  usage: GateUsage;
  commit: () => Promise<void>;
  rollback: () => Promise<void>;
}

export type GateResult = GateOk | GateFail;

export function gateFailResponse(gate: GateFail): NextResponse {
  const { ok: _ok, status, extra, ...payload } = gate;
  return NextResponse.json({ ...payload, ...(extra || {}) }, { status });
}

function fail(status: number, code: string, error: string, extra: Partial<GateFail> = {}): GateFail {
  return { ok: false, status, code, error, ...extra };
}

function normalizeUnits(value: number | undefined): number {
  if (value === undefined || value === null || !Number.isFinite(value)) return 1;
  return Math.max(1, Math.floor(value));
}

/** Read Company.quotaOverrides[metric]: number = custom cap, null = unlimited, undefined = no override. */
function readOverride(overrides: unknown, metric: string): number | null | undefined {
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) return undefined;
  const obj = overrides as Record<string, unknown>;
  if (!Object.prototype.hasOwnProperty.call(obj, metric)) return undefined;
  const value = obj[metric];
  if (value === null) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  return undefined;
}

function resolveLimit(def: MetricDef, tier: QuotaTier, overrides: unknown): number | null {
  const override = readOverride(overrides, def.metric);
  if (override !== undefined) return override;
  return def.limits[tier] ?? null;
}

async function countState(metric: string, companyId: string): Promise<number> {
  switch (metric) {
    case 'marketing.websites':
      return prisma.connectedWebsite.count({ where: { companyId, isActive: true } });
    case 'people.employees':
      return prisma.employee.count({ where: { companyId } });
    case 'workspace.projects':
      return prisma.project.count({ where: { companyId } });
    case 'ecommerce.stores':
      return prisma.onlineStore.count({ where: { companyId } });
    default:
      return 0;
  }
}

interface WorkspaceSubRow {
  status: string;
  edition: number;
  startedAt: Date | null;
  createdAt: Date;
  currentPeriodEnd: Date | null;
}

type TierResolution = { tier: QuotaTier; anchor: Date | null } | { locked: true };

function tierForVertical(input: {
  plan: PlanWindow;
  aLaCarteEnabled: boolean | null | undefined;
  sub: WorkspaceSubRow | null | undefined;
  now: Date;
}): TierResolution {
  const { plan, aLaCarteEnabled, sub, now } = input;
  // Paid full-suite always outranks an individual workspace subscription.
  if (plan.live && plan.fullSuite && plan.state !== 'trial') return { tier: 'suite', anchor: null };
  // A live workspace subscription outranks the trial tier so buying a workspace
  // during a trial never downgrades it to lower trial limits.
  if (sub) {
    const live =
      (sub.status === 'active' || sub.status === 'cancelled') &&
      !!sub.currentPeriodEnd &&
      sub.currentPeriodEnd.getTime() > now.getTime();
    if (!live) return { locked: true };
    return { tier: tierFromEdition(sub.edition), anchor: sub.startedAt ?? sub.createdAt };
  }
  if (plan.live && plan.state === 'trial') return { tier: 'trial', anchor: null };
  if (aLaCarteEnabled === false) return { tier: 'legacy', anchor: null };
  return { tier: 'basic', anchor: null };
}

interface QuotaContext {
  companyId: string;
  tier: QuotaTier;
  anchor: Date | null;
  overrides: unknown;
  developer: boolean;
}

type ContextResult = { ok: true; context: QuotaContext } | GateFail;

async function resolveContext(
  email: string | null | undefined,
  vertical: VerticalKey,
  now: Date,
): Promise<ContextResult> {
  if (!email) return fail(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  if (isDeveloperEmail(email)) {
    const devUser = await findUserByEmail(email).catch(() => null);
    return {
      ok: true,
      context: {
        companyId: devUser?.companyId ?? '',
        tier: 'suite',
        anchor: null,
        overrides: null,
        developer: true,
      },
    };
  }

  const user = await findUserByEmail(email);
  if (!user) return fail(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  if (!user.companyId) return fail(403, 'NO_COMPANY', 'Company not found for this account.');
  const companyId = user.companyId;

  const [company, plan, sub] = await Promise.all([
    prisma.company.findUnique({
      where: { id: companyId },
      select: { enabledVerticals: true, aLaCarteEnabled: true, quotaOverrides: true },
    }),
    getPlanWindow(companyId, now),
    prisma.workspaceSubscription.findUnique({
      where: { companyId_verticalKey: { companyId, verticalKey: vertical } },
      select: { status: true, edition: true, startedAt: true, createdAt: true, currentPeriodEnd: true },
    }),
  ]);

  const planLive = plan.live && plan.fullSuite;
  const verticals = getEffectiveVerticals(user, company, email, planLive);
  if (!verticals.includes(vertical)) {
    return fail(
      403,
      'WORKSPACE_LOCKED',
      `Your ${vertical} workspace is locked. Subscribe to this suite to unlock it.`,
      { upgradeUrl: '/billing' },
    );
  }

  const resolved = tierForVertical({ plan, aLaCarteEnabled: company?.aLaCarteEnabled, sub, now });
  if ('locked' in resolved) {
    return fail(
      403,
      'WORKSPACE_EXPIRED',
      `Your ${vertical} workspace subscription has expired. Renew it to continue.`,
      { upgradeUrl: '/billing' },
    );
  }

  return {
    ok: true,
    context: {
      companyId,
      tier: resolved.tier,
      anchor: resolved.anchor,
      overrides: company?.quotaOverrides ?? null,
      developer: false,
    },
  };
}

function unlimitedGate(input: {
  actionKey: string;
  vertical: VerticalKey;
  tier: QuotaTier;
  companyId: string;
  metric: string | null;
  label: string;
  units: number;
}): GateOk {
  const usage: GateUsage = {
    metric: input.metric,
    label: input.label,
    unit: '',
    meter: 'unlimited',
    used: null,
    limit: null,
    resetsAt: null,
  };
  return {
    ok: true,
    action: input.actionKey,
    vertical: input.vertical,
    tier: input.tier,
    meter: 'unlimited',
    units: input.units,
    companyId: input.companyId,
    metric: input.metric,
    label: input.label,
    used: null,
    limit: null,
    resetsAt: null,
    periodKey: null,
    creditsUsed: 0,
    creditsBalance: null,
    usage,
    commit: async () => {},
    rollback: async () => {},
  };
}

export async function beginAction(
  email: string | null | undefined,
  actionKey: string,
  opts: { units?: number } = {},
): Promise<GateResult> {
  const action = getAction(actionKey);
  if (!action) return fail(500, 'UNKNOWN_ACTION', `Unknown usage action: ${actionKey}`);

  const now = new Date();
  const ctxRes = await resolveContext(email, action.vertical, now);
  if (!ctxRes.ok) return ctxRes;
  const { context } = ctxRes;
  const units = normalizeUnits(opts.units);

  // Internal / developer allow-list: bypass every meter.
  if (context.developer) {
    return unlimitedGate({
      actionKey,
      vertical: action.vertical,
      tier: 'suite',
      companyId: context.companyId,
      metric: action.metric ?? null,
      label: action.label,
      units,
    });
  }

  // ── Unlimited ────────────────────────────────────────────
  if (action.meter === 'unlimited') {
    return unlimitedGate({
      actionKey,
      vertical: action.vertical,
      tier: context.tier,
      companyId: context.companyId,
      metric: action.metric ?? null,
      label: action.label,
      units,
    });
  }

  // ── Quota (monthly counter) ─────────────────────────────
  if (action.meter === 'quota') {
    const def = action.metric ? getMetric(action.metric) : null;
    if (!def) return fail(500, 'UNKNOWN_METRIC', `Action ${actionKey} points at an unknown metric`);
    const limit = resolveLimit(def, context.tier, context.overrides);
    const period = periodFor(context.anchor, now);
    const rowWhere = {
      companyId_metric_periodKey: { companyId: context.companyId, metric: def.metric, periodKey: period.key },
    };

    await prisma.usageCounter.upsert({
      where: rowWhere,
      update: {},
      create: { companyId: context.companyId, metric: def.metric, periodKey: period.key, used: 0 },
    });

    // Atomic reserve: only increments when the row still has room for `units`.
    const reserved = await prisma.usageCounter.updateMany({
      where: {
        companyId: context.companyId,
        metric: def.metric,
        periodKey: period.key,
        ...(limit !== null ? { used: { lte: limit - units } } : {}),
      },
      data: { used: { increment: units } },
    });

    if (reserved.count === 0) {
      const row = await prisma.usageCounter.findUnique({ where: rowWhere, select: { used: true } });
      const used = row?.used ?? 0;
      const capText = limit === null ? '' : ` (${limit} ${def.unit}${limit === 1 ? '' : 's'} per month)`;
      return fail(
        429,
        'QUOTA_EXCEEDED',
        `Monthly limit reached for ${def.label.toLowerCase()}${capText}. Upgrade your plan or wait for the allowance to reset.`,
        {
          metric: def.metric,
          used,
          limit,
          resetsAt: period.resetsAt.toISOString(),
          upgradeUrl: '/billing',
        },
      );
    }

    const row = await prisma.usageCounter.findUnique({ where: rowWhere, select: { used: true } });
    const used = row?.used ?? units;
    let settled = false;
    const resetsAt = period.resetsAt.toISOString();

    const usage: GateUsage = {
      metric: def.metric,
      label: def.label,
      unit: def.unit,
      meter: 'quota',
      used,
      limit,
      resetsAt,
    };

    return {
      ok: true,
      action: actionKey,
      vertical: action.vertical,
      tier: context.tier,
      meter: 'quota',
      units,
      companyId: context.companyId,
      metric: def.metric,
      label: def.label,
      used,
      limit,
      resetsAt,
      periodKey: period.key,
      creditsUsed: 0,
      creditsBalance: null,
      usage,
      commit: async () => {
        settled = true;
      },
      rollback: async () => {
        if (settled) return;
        settled = true;
        await prisma.usageCounter.updateMany({
          where: { companyId: context.companyId, metric: def.metric, periodKey: period.key, used: { gte: units } },
          data: { used: { decrement: units } },
        });
      },
    };
  }

  // ── State (live row count cap) ───────────────────────────
  if (action.meter === 'state') {
    const def = action.metric ? getMetric(action.metric) : null;
    if (!def) return fail(500, 'UNKNOWN_METRIC', `Action ${actionKey} points at an unknown metric`);
    const limit = resolveLimit(def, context.tier, context.overrides);
    const used = await countState(def.metric, context.companyId);

    if (limit !== null && used >= limit) {
      return fail(
        429,
        'QUOTA_EXCEEDED',
        `You have reached the ${def.label.toLowerCase()} limit of ${limit}${limit === 1 ? '' : 's'} on your plan. Upgrade to add more.`,
        {
          metric: def.metric,
          used,
          limit,
          resetsAt: null,
          upgradeUrl: '/billing',
        },
      );
    }

    const usage: GateUsage = {
      metric: def.metric,
      label: def.label,
      unit: def.unit,
      meter: 'state',
      used,
      limit,
      resetsAt: null,
    };

    return {
      ok: true,
      action: actionKey,
      vertical: action.vertical,
      tier: context.tier,
      meter: 'state',
      units,
      companyId: context.companyId,
      metric: def.metric,
      label: def.label,
      used,
      limit,
      resetsAt: null,
      periodKey: null,
      creditsUsed: 0,
      creditsBalance: null,
      usage,
      commit: async () => {},
      rollback: async () => {},
    };
  }

  // ── Credits ──────────────────────────────────────────────
  if (action.meter === 'credits') {
    const creditKey = action.creditKey;
    if (!creditKey) return fail(500, 'UNKNOWN_CREDIT_KEY', `Action ${actionKey} has no credit key`);
    const check = await assertToolCredits(context.companyId, creditKey);
    if (!check.ok) {
      return fail(402, 'INSUFFICIENT_CREDITS', check.error || 'Insufficient credits', {
        upgradeUrl: '/billing',
        extra: { creditsRequired: check.cost, balance: check.balance },
      });
    }
    let settled = false;
    const usage: GateUsage = {
      metric: null,
      label: action.label,
      unit: 'credit',
      meter: 'credits',
      used: null,
      limit: null,
      resetsAt: null,
      creditsUsed: check.cost,
      creditsBalance: check.balance,
    };
    const gate: GateOk = {
      ok: true,
      action: actionKey,
      vertical: action.vertical,
      tier: context.tier,
      meter: 'credits',
      units,
      companyId: context.companyId,
      metric: null,
      label: action.label,
      used: null,
      limit: null,
      resetsAt: null,
      periodKey: null,
      creditsUsed: check.cost,
      creditsBalance: check.balance,
      usage,
      commit: async () => {
        if (settled) return;
        settled = true;
        const charge = await chargeToolRun(context.companyId, creditKey, action.label);
        if (charge.ok) {
          gate.creditsUsed = charge.cost;
          gate.creditsBalance = charge.balance;
          usage.creditsUsed = charge.cost;
          usage.creditsBalance = charge.balance;
        }
      },
      rollback: async () => {
        settled = true;
      },
    };
    return gate;
  }

  return fail(500, 'UNKNOWN_METER', `Unsupported meter for action ${actionKey}`);
}

// ── Usage snapshot (GET /api/usage) ──────────────────────────

export interface UsageMeterView {
  metric: string;
  vertical: VerticalKey;
  label: string;
  unit: string;
  meter: 'quota' | 'state';
  used: number;
  limit: number | null;
  resetsAt: string | null;
}

export interface UsageSnapshot {
  tier: QuotaTier;
  developer: boolean;
  credits: number;
  verticals: string[];
  meters: UsageMeterView[];
}

export type SnapshotResult = { ok: true; snapshot: UsageSnapshot } | GateFail;

export async function getUsageSnapshot(email: string | null | undefined): Promise<SnapshotResult> {
  if (!email) return fail(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  const now = new Date();

  if (isDeveloperEmail(email)) {
    const devUser = await findUserByEmail(email).catch(() => null);
    const credits = devUser?.companyId ? await getCreditBalance(devUser.companyId).catch(() => 0) : 0;
    return {
      ok: true,
      snapshot: {
        tier: 'suite',
        developer: true,
        credits,
        verticals: [...ALL_VERTICAL_KEYS],
        meters: Object.values(METRICS).map((def) => ({
          metric: def.metric,
          vertical: def.vertical,
          label: def.label,
          unit: def.unit,
          meter: def.meter,
          used: 0,
          limit: null,
          resetsAt: null,
        })),
      },
    };
  }

  const user = await findUserByEmail(email);
  if (!user) return fail(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  if (!user.companyId) return fail(403, 'NO_COMPANY', 'Company not found for this account.');
  const companyId = user.companyId;

  const [company, plan, subs, credits] = await Promise.all([
    prisma.company.findUnique({
      where: { id: companyId },
      select: { enabledVerticals: true, aLaCarteEnabled: true, quotaOverrides: true },
    }),
    getPlanWindow(companyId, now),
    prisma.workspaceSubscription.findMany({
      where: { companyId },
      select: { verticalKey: true, status: true, edition: true, startedAt: true, createdAt: true, currentPeriodEnd: true },
    }),
    getCreditBalance(companyId),
  ]);

  const planLive = plan.live && plan.fullSuite;
  const verticals = getEffectiveVerticals(user, company, email, planLive);
  const subByKey = new Map(subs.map((s) => [s.verticalKey, s]));

  const resolvedTiers = new Map<string, { tier: QuotaTier; anchor: Date | null }>();
  let primaryTier: QuotaTier = plan.live && plan.fullSuite ? 'suite' : company?.aLaCarteEnabled === false ? 'legacy' : 'basic';
  for (const key of ALL_VERTICAL_KEYS) {
    const vertical = key as VerticalKey;
    const r = tierForVertical({
      plan,
      aLaCarteEnabled: company?.aLaCarteEnabled,
      sub: subByKey.get(vertical),
      now,
    });
    if ('locked' in r) continue;
    resolvedTiers.set(vertical, { tier: r.tier, anchor: r.anchor });
    // Prefer the highest live workspace tier for the headline when there's no suite/trial.
    if (primaryTier === 'basic' && r.tier !== 'legacy') primaryTier = r.tier;
  }

  // Batch reads: one query for every quota counter plus one parallel round for
  // state counts, instead of a sequential query per metric.
  const quotaTargets: { def: MetricDef; limit: number | null; period: ReturnType<typeof periodFor> }[] = [];
  const stateTargets: { def: MetricDef; limit: number | null }[] = [];
  for (const def of Object.values(METRICS)) {
    if (!verticals.includes(def.vertical)) continue;
    const res = resolvedTiers.get(def.vertical);
    if (!res) continue;
    const limit = resolveLimit(def, res.tier, company?.quotaOverrides ?? null);
    if (def.meter === 'quota') {
      quotaTargets.push({ def, limit, period: periodFor(res.anchor, now) });
    } else {
      stateTargets.push({ def, limit });
    }
  }

  const periodKeys = Array.from(new Set(quotaTargets.map((t) => t.period.key)));
  const [counterRows, stateCounts] = await Promise.all([
    quotaTargets.length > 0
      ? prisma.usageCounter.findMany({
          where: {
            companyId,
            metric: { in: quotaTargets.map((t) => t.def.metric) },
            periodKey: { in: periodKeys },
          },
          select: { metric: true, periodKey: true, used: true },
        })
      : Promise.resolve([] as { metric: string; periodKey: string; used: number }[]),
    Promise.all(stateTargets.map((t) => countState(t.def.metric, companyId))),
  ]);
  const usedByKey = new Map(counterRows.map((r) => [`${r.metric}:${r.periodKey}`, r.used]));
  const stateUsedByMetric = new Map(stateTargets.map((t, i) => [t.def.metric, stateCounts[i]]));

  const viewByMetric = new Map<string, UsageMeterView>();
  for (const t of quotaTargets) {
    viewByMetric.set(t.def.metric, {
      metric: t.def.metric,
      vertical: t.def.vertical,
      label: t.def.label,
      unit: t.def.unit,
      meter: 'quota',
      used: usedByKey.get(`${t.def.metric}:${t.period.key}`) ?? 0,
      limit: t.limit,
      resetsAt: t.period.resetsAt.toISOString(),
    });
  }
  for (const t of stateTargets) {
    viewByMetric.set(t.def.metric, {
      metric: t.def.metric,
      vertical: t.def.vertical,
      label: t.def.label,
      unit: t.def.unit,
      meter: 'state',
      used: stateUsedByMetric.get(t.def.metric) ?? 0,
      limit: t.limit,
      resetsAt: null,
    });
  }

  const meters: UsageMeterView[] = [];
  for (const def of Object.values(METRICS)) {
    const view = viewByMetric.get(def.metric);
    if (view) meters.push(view);
  }

  return {
    ok: true,
    snapshot: {
      tier: primaryTier,
      developer: false,
      credits,
      verticals,
      meters,
    },
  };
}
