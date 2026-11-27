import { describe, expect, it } from 'vitest';

import type { BusRoute, BusStop, DayCondition } from '../model';
import {
  evaluateRoute,
  isSegmentServiceable,
  maxServiceableGradePct,
  segmentGradePct,
  segmentTraction,
  validateRunDecision,
} from './rules';

const baseRoute: BusRoute = {
  id: 'r1',
  code: 'R-01',
  school: 'Ridgeview Elementary',
  startTime: '06:50',
  firstBell: '08:45',
  baseSpeedKmh: 40,
  createdBy: 'u1',
};

const packedDay: DayCondition = {
  id: 'd1',
  day: '2026-01-15T05:00:00.000Z',
  surface: 'packed',
  snowCm: 8,
  tempC: -4,
  treatedClasses: 'arterial',
  createdBy: 'u1',
};

describe('Snow Routes domain rules', () => {
  it('AC1: on packed snow steepest serviceable grade is 10% and a 12% stop is skipped; on ice nothing is', () => {
    const muPacked = segmentTraction({
      surface: 'packed',
      roadClass: 'local',
      exposure: 'sheltered',
      treatedSet: new Set(['arterial']),
    });
    expect(muPacked).toBe(0.25);
    expect(maxServiceableGradePct(muPacked)).toBe(10);
    expect(isSegmentServiceable(muPacked, 10)).toBe(true);
    expect(isSegmentServiceable(muPacked, 12)).toBe(false);

    const muIce = segmentTraction({
      surface: 'ice',
      roadClass: 'local',
      exposure: 'sheltered',
      treatedSet: new Set(['arterial']),
    });
    expect(muIce).toBe(0.1);
    expect(maxServiceableGradePct(muIce)).toBe(0);
    expect(isSegmentServiceable(muIce, 0)).toBe(false);
  });

  it('AC2: skipping a stop moves riders to nearest safe stop within 400 m and reduces run time; stranded riders counted', () => {
    const stops: BusStop[] = [
      { id: 's1', routeId: 'r1', seq: 1, name: 'Depot Flat', elevationM: 200, segmentM: 0, roadClass: 'collector', exposure: 'sheltered', riders: 10, x: 0, y: 0, createdBy: 'u1' },
      // 12% grade (120m rise over 1000m) -> skipped; 300m away from s1 -> riders moved
      { id: 's2', routeId: 'r1', seq: 2, name: 'Steep Hill Near', elevationM: 320, segmentM: 1000, roadClass: 'local', exposure: 'sheltered', riders: 6, x: 0.3, y: 0, createdBy: 'u1' },
      // 12% grade (120m rise over 1000m) -> skipped; 1.2 km from s1 -> stranded
      { id: 's3', routeId: 'r1', seq: 3, name: 'Far Ridge', elevationM: 440, segmentM: 1000, roadClass: 'rural', exposure: 'sheltered', riders: 2, x: 1.5, y: 0, createdBy: 'u1' },
    ];
    expect(segmentGradePct(200, 320, 1000)).toBeCloseTo(12, 1);

    const ev = evaluateRoute({
      route: baseRoute,
      stops,
      condition: packedDay,
      reports: [],
      plans: [],
      nowMs: Date.parse('2026-01-15T05:15:00.000Z'),
    });

    expect(ev.skippedStops).toBe(2);
    expect(ev.reassignedRiders).toBe(6);
    expect(ev.strandedRiders).toBe(2);
    expect(ev.snowRouteRunMin).toBeLessThan(ev.normalRunMin);
  });

  it('AC3: stranded riders above 10% make the model recommend cancel', () => {
    const stops: BusStop[] = [
      { id: 's1', routeId: 'r1', seq: 1, name: 'Valley Base', elevationM: 200, segmentM: 0, roadClass: 'collector', exposure: 'sheltered', riders: 20, x: 0, y: 0, createdBy: 'u1' },
      // 14% grade, 2 km away -> 5 riders stranded = 20% > 10%
      { id: 's2', routeId: 'r1', seq: 2, name: 'High Peak', elevationM: 340, segmentM: 1000, roadClass: 'rural', exposure: 'sheltered', riders: 5, x: 2.0, y: 0, createdBy: 'u1' },
    ];
    const ev = evaluateRoute({
      route: baseRoute,
      stops,
      condition: packedDay,
      reports: [],
      plans: [],
      nowMs: Date.parse('2026-01-15T05:15:00.000Z'),
    });
    expect(ev.strandedPct).toBe(20);
    expect(ev.modelMode).toBe('cancel');
  });

  it('AC4: normal decision when model says snow-route is refused without 40-char reason', () => {
    const shortRes = validateRunDecision({
      mode: 'normal',
      modelMode: 'snow-route',
      reason: 'Plows are out',
      isAdmin: true,
      isAfterCutoff: false,
    });
    expect(shortRes.ok).toBe(false);

    const nonAdmin = validateRunDecision({
      mode: 'normal',
      modelMode: 'snow-route',
      reason: 'County salt truck cleared and sanded Hill Rd at 04:45 per supervisor inspection.',
      isAdmin: false,
      isAfterCutoff: false,
    });
    expect(nonAdmin.ok).toBe(false);

    const okRes = validateRunDecision({
      mode: 'normal',
      modelMode: 'snow-route',
      reason: 'County salt truck cleared and sanded Hill Rd at 04:45 per supervisor inspection.',
      isAdmin: true,
      isAfterCutoff: true,
    });
    expect(okRes.ok).toBe(true);
    if (okRes.ok) expect(okRes.finalReason).toContain('revised');
  });
});
