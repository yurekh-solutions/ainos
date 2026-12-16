import { describe, it, expect } from 'vitest';
import {
  ACTIONS,
  METRICS,
  getMetric,
  periodFor,
  creditsForWorkspaceTier,
  tierFromEdition,
} from '@/lib/plans/catalog';

describe('usage catalog', () => {
  it('every action has a valid definition', () => {
    for (const action of Object.values(ACTIONS)) {
      expect(['quota', 'state', 'credits', 'unlimited']).toContain(action.meter);
      if (action.meter === 'quota' || action.meter === 'state') {
        const metric = getMetric(action.metric || '');
        expect(metric, `${action.key} metric`).toBeTruthy();
        expect(metric!.meter).toBe(action.meter);
      }
    }
  });

  it('every metric has limits for all six tiers and covers all 12 suites', () => {
    const tiers = ['trial', 'basic', 'standard', 'premium', 'suite', 'legacy'] as const;
    const verticals = new Set<string>();
    for (const metric of Object.values(METRICS)) {
      verticals.add(metric.vertical);
      for (const tier of tiers) {
        expect(metric.limits[tier] === null || typeof metric.limits[tier] === 'number').toBe(true);
      }
      // Paid tiers never offer less than basic (null = unlimited counts as more).
      const basic = metric.limits.basic;
      if (basic !== null) {
        const standard = metric.limits.standard;
        expect(standard === null || standard >= basic).toBe(true);
      }
    }
    expect(verticals.size).toBe(12);
  });

  it('anchored billing periods clamp to month length and roll over', () => {
    const anchor = new Date(Date.UTC(2026, 0, 31));
    // On Feb 10 we are still inside the period that started Jan 31; the next
    // period is clamped to Feb 28.
    const feb = periodFor(anchor, new Date(Date.UTC(2026, 1, 10)));
    expect(feb.key).toBe('2026-01-31');
    expect(feb.resetsAt.toISOString().slice(0, 10)).toBe('2026-02-28');
    const febStart = periodFor(anchor, new Date(Date.UTC(2026, 1, 28)));
    expect(febStart.key).toBe('2026-02-28');
    expect(febStart.resetsAt.toISOString().slice(0, 10)).toBe('2026-03-31');
    const mar = periodFor(anchor, new Date(Date.UTC(2026, 2, 31)));
    expect(mar.key).toBe('2026-03-31');
    expect(mar.resetsAt.toISOString().slice(0, 10)).toBe('2026-04-30');
    const calendar = periodFor(null, new Date(Date.UTC(2026, 11, 15)));
    expect(calendar.key).toBe('2026-12-01');
    expect(calendar.resetsAt.toISOString().slice(0, 10)).toBe('2027-01-01');
  });

  it('edition tiers map to credit grants', () => {
    expect(tierFromEdition(1)).toBe('basic');
    expect(tierFromEdition(2)).toBe('standard');
    expect(tierFromEdition(3)).toBe('premium');
    expect(creditsForWorkspaceTier('basic')).toBe(3000);
    expect(creditsForWorkspaceTier('standard')).toBe(3000);
    expect(creditsForWorkspaceTier('premium')).toBe(3000);
    expect(creditsForWorkspaceTier('suite')).toBe(3000);
  });
});
