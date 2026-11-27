import type { DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import type {
  BusRoute,
  BusStop,
  DayCondition,
  ReportSurface,
  RoadReport,
  RunMode,
  RunPlan,
  Schema,
} from '../model';
import { validateRunDecision } from './rules';

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export interface SnowSnapshot {
  routes: BusRoute[];
  stops: BusStop[];
  conditions: DayCondition[];
  reports: RoadReport[];
  plans: RunPlan[];
}

export async function loadSnowSnapshot(store: DataStore<Schema>): Promise<SnowSnapshot> {
  const [routes, stops, conditions, reports, plans] = await Promise.all([
    store.repo('BusRoute').list(),
    store.repo('BusStop').list(),
    store.repo('DayCondition').list(),
    store.repo('RoadReport').list(),
    store.repo('RunPlan').list(),
  ]);
  return {
    routes: routes.sort((a, b) => a.code.localeCompare(b.code)),
    stops: stops.sort((a, b) => a.seq - b.seq),
    conditions: conditions.sort((a, b) => Date.parse(b.day) - Date.parse(a.day)),
    reports: reports.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
    plans: plans.sort((a, b) => Date.parse(b.decidedAt) - Date.parse(a.decidedAt)),
  };
}

export async function createRoadReport(
  store: DataStore<Schema>,
  actor: Pick<Person, 'sub'>,
  input: { routeId: string; stopId?: string | null; surface: ReportSurface; note?: string; at: string },
): Promise<RoadReport> {
  return store.repo('RoadReport').create({
    routeId: input.routeId,
    stopId: input.stopId || null,
    surface: input.surface,
    note: input.note?.trim() || null,
    at: input.at,
    createdBy: actor.sub,
  });
}

export async function recordRunDecision(
  store: DataStore<Schema>,
  actor: Pick<Person, 'sub' | 'isAdmin'>,
  input: {
    routeId: string;
    day: string;
    mode: RunMode;
    delayMin: number;
    modelMode: RunMode;
    skippedStops: number;
    strandedRiders: number;
    reason?: string;
    isAfterCutoff?: boolean;
  },
): Promise<RunPlan> {
  const check = validateRunDecision({
    mode: input.mode,
    modelMode: input.modelMode,
    reason: input.reason,
    isAdmin: Boolean(actor.isAdmin),
    isAfterCutoff: Boolean(input.isAfterCutoff),
  });
  if (!check.ok) throw new DomainError(check.error);

  return store.repo('RunPlan').create({
    routeId: input.routeId,
    day: input.day,
    mode: input.mode,
    delayMin: input.delayMin,
    modelMode: input.modelMode,
    skippedStops: input.skippedStops,
    strandedRiders: input.strandedRiders,
    reason: check.finalReason,
    decidedBy: actor.sub,
    decidedAt: new Date().toISOString(),
  });
}
