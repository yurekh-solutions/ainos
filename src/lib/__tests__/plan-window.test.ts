import { describe, expect, it } from 'vitest';
import { paidPeriodBase, planWindow } from '@/lib/billing';
import { decideAccess } from '@/lib/entitlements';
import { capabilityForKey } from '@/lib/capabilities';

const NOW = new Date('2026-12-09T10:00:00.000Z').getTime();
const NOW_DATE = new Date(NOW);
const DAY = 24 * 60 * 60 * 1000;
const at = (days: number) => new Date(NOW + days * DAY);

const sub = (overrides: Record<string, unknown>) => ({
  status: 'trialing',
  plan: 'one',
  trialEndsAt: at(14),
  currentPeriodEnd: null,
  ...overrides,
}) as { status: string; plan?: string | null; trialEndsAt: Date | null; currentPeriodEnd: Date | null };

describe('planWindow — the trial is 14 days of the whole suite', () => {
  it('reads a fresh trial as live, whole-suite and 14 days left', () => {
    const plan = planWindow(sub({}), NOW_DATE);
    expect(plan.state).toBe('trial');
    expect(plan.live).toBe(true);
    expect(plan.fullSuite).toBe(true);
    expect(plan.trialEnded).toBe(false);
    expect(plan.daysLeft).toBe(14);
  });

  it('counts down as the days pass', () => {
    const plan = planWindow(sub({ trialEndsAt: at(3) }), NOW_DATE);
    expect(plan.daysLeft).toBe(3);
    expect(plan.live).toBe(true);
  });

  it('is over the moment the trial date passes, and says so', () => {
    const plan = planWindow(sub({ trialEndsAt: at(-1) }), NOW_DATE);
    expect(plan.state).toBe('expired');
    expect(plan.live).toBe(false);
    expect(plan.fullSuite).toBe(false);
    expect(plan.trialEnded).toBe(true);
    expect(plan.daysLeft).toBe(0);
  });

  it('treats a trial with no end date as over rather than endless', () => {
    const plan = planWindow(sub({ trialEndsAt: null }), NOW_DATE);
    expect(plan.live).toBe(false);
    expect(plan.trialEnded).toBe(true);
  });

  it('reads a live AINOS One period as the whole suite', () => {
    const plan = planWindow(
      sub({ status: 'active', plan: 'one', trialEndsAt: null, currentPeriodEnd: at(20) }),
      NOW_DATE,
    );
    expect(plan.state).toBe('active');
    expect(plan.live).toBe(true);
    expect(plan.fullSuite).toBe(true);
    expect(plan.daysLeft).toBe(20);
  });

  it('does not give a single-app subscription the whole suite', () => {
    const plan = planWindow(
      sub({ status: 'active', plan: null, trialEndsAt: null, currentPeriodEnd: at(20) }),
      NOW_DATE,
    );
    expect(plan.live).toBe(true);
    expect(plan.fullSuite).toBe(false);
  });

  it('does not flag a lapsed paid period as an ended trial', () => {
    // Existing paying customers must not be newly locked by the trial rules.
    const plan = planWindow(
      sub({ status: 'active', plan: 'one', trialEndsAt: null, currentPeriodEnd: at(-2) }),
      NOW_DATE,
    );
    expect(plan.state).toBe('expired');
    expect(plan.trialEnded).toBe(false);
  });

  it('reports pending and missing subscriptions as not live', () => {
    expect(planWindow(sub({ status: 'pending' }), NOW_DATE)).toMatchObject({ state: 'pending', live: false });
    expect(planWindow(null, NOW_DATE)).toMatchObject({ state: 'none', live: false, trialEnded: false });
  });
});

describe('decideAccess — a live trial outranks both lock layers', () => {
  const capability = capabilityForKey('/invoices');
  // A self-serve company starts with no verticals and a locked grant.
  const lockedCompany = {
    enabledVerticals: [] as string[],
    aLaCarteEnabled: true,
    capabilityAccess: { '/invoices': { level: 0 } },
  };
  const owner = { role: 'owner', isAdmin: false, allowedVerticals: null };

  it('opens a locked capability while the trial runs', () => {
    expect(capability).toBeTruthy();
    const decision = decideAccess({ user: owner, company: lockedCompany, capability, planLive: true, now: NOW });
    expect(decision.allowed).toBe(true);
    expect(decision.level).toBe(3);
  });

  it('locks the same capability once the trial is over', () => {
    const decision = decideAccess({ user: owner, company: lockedCompany, capability, planLive: false, now: NOW });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe('vertical');
  });
});

describe('paidPeriodBase — paying early keeps the days already earned', () => {
  it('starts the paid month where the trial ends', () => {
    const base = paidPeriodBase(sub({ trialEndsAt: at(11) }), NOW_DATE);
    expect(base.getTime()).toBe(at(11).getTime());
    // A one-month purchase then runs 11 trial days + 30 paid days from today.
    const paidEnd = new Date(base.getTime() + 30 * DAY);
    expect(Math.round((paidEnd.getTime() - NOW) / DAY)).toBe(41);
  });

  it('extends an active period instead of restarting it', () => {
    const base = paidPeriodBase(
      { status: 'active', trialEndsAt: null, currentPeriodEnd: at(7) },
      NOW_DATE,
    );
    expect(base.getTime()).toBe(at(7).getTime());
  });

  it('restarts from now when nothing is running', () => {
    expect(paidPeriodBase(null, NOW_DATE).getTime()).toBe(NOW);
    expect(
      paidPeriodBase({ status: 'trialing', trialEndsAt: at(-4), currentPeriodEnd: null }, NOW_DATE).getTime(),
    ).toBe(NOW);
  });
});
