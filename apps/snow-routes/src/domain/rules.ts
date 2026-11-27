import type {
  BusRoute,
  BusStop,
  DayCondition,
  ReportSurface,
  RoadReport,
  RunMode,
  RunPlan,
  SurfaceKind,
} from '../model';
import {
  EXPOSURE_PENALTY_MU,
  GRADE_MARGIN,
  MAX_STRANDED_PCT,
  MODE_SEVERITY,
  OVERRIDE_MIN_REASON_CHARS,
  REPORT_MAX_AGE_MS,
  STOP_DWELL_SEC,
  SURFACE_MU,
  SURFACE_SPEED_FACTOR,
  TREATED_BONUS_MU,
  WALK_RADIUS_M,
} from './config';

export function parseHHMM(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function parseTreatedSet(treatedClasses: string): Set<string> {
  return new Set(
    treatedClasses
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Rule 1: Effective traction μ for a stop's incoming segment.
 */
export function segmentTraction(params: {
  surface: ReportSurface;
  roadClass: BusStop['roadClass'];
  exposure: BusStop['exposure'];
  treatedSet: ReadonlySet<string>;
}): number {
  let mu = SURFACE_MU[params.surface];
  if (params.treatedSet.has(params.roadClass)) mu += TREATED_BONUS_MU;
  mu -= EXPOSURE_PENALTY_MU[params.exposure];
  return Number(Math.max(0, mu).toFixed(4));
}

/**
 * Rule 2: Grade (%) of segment into a stop and whether a loaded bus holds it.
 */
export function segmentGradePct(prevElevationM: number, elevationM: number, segmentM: number): number {
  if (segmentM <= 0) return 0;
  return (Math.abs(elevationM - prevElevationM) / segmentM) * 100;
}

export function maxServiceableGradePct(mu: number): number {
  return Math.max(0, Number(((mu - GRADE_MARGIN) * 100).toFixed(2)));
}

export function isSegmentServiceable(mu: number, gradePct: number): boolean {
  return mu + 1e-9 >= gradePct / 100 + GRADE_MARGIN;
}

export interface EvaluatedStop {
  stop: BusStop;
  surface: ReportSurface;
  mu: number;
  gradePct: number;
  maxGradePct: number;
  serviceable: boolean;
  reassignedToStopId: string | null;
  strandedRiders: number;
}

export interface RouteEvaluation {
  route: BusRoute;
  stops: EvaluatedStop[];
  totalRiders: number;
  skippedStops: number;
  reassignedRiders: number;
  strandedRiders: number;
  strandedPct: number;
  normalRunMin: number;
  snowRouteRunMin: number;
  neededDelayMin: number;
  modelMode: RunMode;
  cancelReason: string | null;
  latestPlan: RunPlan | null;
}

/**
 * Rules 1–4: Evaluate a route under a given surface & road reports.
 */
export function evaluateRoute(params: {
  route: BusRoute;
  stops: readonly BusStop[];
  condition: DayCondition;
  surfaceOverride?: SurfaceKind;
  reports: readonly RoadReport[];
  plans: readonly RunPlan[];
  nowMs: number;
}): RouteEvaluation {
  const { route, condition, reports, plans, nowMs } = params;
  const baseSurface: SurfaceKind = params.surfaceOverride ?? condition.surface;
  const treatedSet = parseTreatedSet(condition.treatedClasses);
  const ordered = [...stopsForRoute(params.stops, route.id)].sort((a, b) => a.seq - b.seq);

  // Recent driver reports (within 3 hours)
  const freshReports = reports
    .filter((r) => r.routeId === route.id && nowMs - Date.parse(r.at) <= REPORT_MAX_AGE_MS && Date.parse(r.at) <= nowMs)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  const evaluated: EvaluatedStop[] = ordered.map((stop, idx) => {
    const prevElev = idx === 0 ? stop.elevationM : ordered[idx - 1].elevationM;
    const report = freshReports.find((r) => r.stopId === stop.id) ?? freshReports.find((r) => !r.stopId);
    const effSurface: ReportSurface = params.surfaceOverride ? baseSurface : (report?.surface ?? baseSurface);
    const mu = segmentTraction({
      surface: effSurface,
      roadClass: stop.roadClass,
      exposure: stop.exposure,
      treatedSet,
    });
    const gradePct = idx === 0 ? 0 : segmentGradePct(prevElev, stop.elevationM, stop.segmentM);
    const maxGradePct = maxServiceableGradePct(mu);
    // On ice (mu < 0.15), nothing is serviceable
    const serviceable = mu >= GRADE_MARGIN - 1e-9 && isSegmentServiceable(mu, gradePct);

    return {
      stop,
      surface: effSurface,
      mu,
      gradePct: Number(gradePct.toFixed(1)),
      maxGradePct,
      serviceable,
      reassignedToStopId: null,
      strandedRiders: 0,
    };
  });

  // Rule 3: Snow-route variant — move skipped riders to nearest safe stop within 400 m
  const safeStops = evaluated.filter((e) => e.serviceable);
  let reassignedRiders = 0;
  let strandedRiders = 0;

  for (const e of evaluated) {
    if (e.serviceable || e.stop.riders === 0) continue;
    let bestStop: EvaluatedStop | null = null;
    let bestDistM = Infinity;
    for (const s of safeStops) {
      const distM = Math.hypot(s.stop.x - e.stop.x, s.stop.y - e.stop.y) * 1000;
      if (distM <= WALK_RADIUS_M && distM < bestDistM) {
        bestDistM = distM;
        bestStop = s;
      }
    }
    if (bestStop) {
      e.reassignedToStopId = bestStop.stop.id;
      reassignedRiders += e.stop.riders;
    } else {
      e.strandedRiders = e.stop.riders;
      strandedRiders += e.stop.riders;
    }
  }

  const totalRiders = ordered.reduce((acc, s) => acc + s.riders, 0);
  const skippedStops = evaluated.filter((e) => !e.serviceable).length;
  const strandedPct = totalRiders > 0 ? (strandedRiders / totalRiders) * 100 : 0;

  // Rule 4: Run time
  const calcRunMin = (list: EvaluatedStop[]) => {
    let min = 0;
    for (const e of list) {
      const speedKmh = route.baseSpeedKmh * SURFACE_SPEED_FACTOR[e.surface];
      min += ((e.stop.segmentM / 1000) / Math.max(1, speedKmh)) * 60;
      min += STOP_DWELL_SEC / 60;
    }
    return Math.round(min);
  };

  const normalRunMin = calcRunMin(evaluated);
  const snowRouteRunMin = calcRunMin(safeStops);
  const activeRunMin = skippedStops > 0 ? snowRouteRunMin : normalRunMin;

  const windowMin = Math.max(1, parseHHMM(route.firstBell) - parseHHMM(route.startTime));
  const rawDelay = Math.max(0, activeRunMin - windowMin);
  const neededDelayMin = rawDelay === 0 ? 0 : rawDelay <= 60 ? 60 : rawDelay <= 120 ? 120 : 180;

  const arterialBlocked = evaluated.some((e) => e.stop.roadClass === 'arterial' && e.mu < GRADE_MARGIN);

  let modelMode: RunMode = 'normal';
  let cancelReason: string | null = null;

  if (arterialBlocked) {
    modelMode = 'cancel';
    cancelReason = 'Arterial segment traction μ < 0.15';
  } else if (strandedPct > MAX_STRANDED_PCT) {
    modelMode = 'cancel';
    cancelReason = `Stranded riders ${strandedPct.toFixed(1)}% > ${MAX_STRANDED_PCT}% limit`;
  } else if (neededDelayMin > 120) {
    modelMode = 'cancel';
    cancelReason = 'Required delay exceeds 120 minutes';
  } else if (skippedStops > 0) {
    modelMode = 'snow-route';
  } else if (neededDelayMin > 0) {
    modelMode = 'delay';
  }

  const routePlans = plans
    .filter((p) => p.routeId === route.id)
    .sort((a, b) => Date.parse(b.decidedAt) - Date.parse(a.decidedAt));

  return {
    route,
    stops: evaluated,
    totalRiders,
    skippedStops,
    reassignedRiders,
    strandedRiders,
    strandedPct: Number(strandedPct.toFixed(1)),
    normalRunMin,
    snowRouteRunMin,
    neededDelayMin: Math.min(120, neededDelayMin),
    modelMode,
    cancelReason,
    latestPlan: routePlans[0] ?? null,
  };
}

function stopsForRoute(stops: readonly BusStop[], routeId: string): BusStop[] {
  return stops.filter((s) => s.routeId === routeId);
}

/**
 * Rule 5: Validate superintendent run-mode decision.
 */
export function validateRunDecision(params: {
  mode: RunMode;
  modelMode: RunMode;
  reason: string | null | undefined;
  isAdmin: boolean;
  isAfterCutoff: boolean;
}): { ok: true; finalReason: string | null } | { ok: false; error: string } {
  if (!params.isAdmin) {
    return { ok: false, error: 'Only the Superintendent (admin) can record a run-mode decision.' };
  }
  const milder = MODE_SEVERITY[params.mode] < MODE_SEVERITY[params.modelMode];
  const trimmed = (params.reason ?? '').trim();
  if (milder && trimmed.length < OVERRIDE_MIN_REASON_CHARS) {
    return {
      ok: false,
      error: `Choosing ${params.mode} when model recommends ${params.modelMode} requires a reason of at least ${OVERRIDE_MIN_REASON_CHARS} characters (${trimmed.length}/${OVERRIDE_MIN_REASON_CHARS}).`,
    };
  }
  const finalReason = params.isAfterCutoff
    ? trimmed.toLowerCase().includes('revised')
      ? trimmed
      : `[revised after 05:30] ${trimmed}`.trim()
    : trimmed || null;
  return { ok: true, finalReason };
}
