import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type RoadClass = 'arterial' | 'collector' | 'local' | 'rural';
export type StopExposure = 'sheltered' | 'open' | 'ridge';
export type SurfaceKind = 'wet' | 'slush' | 'packed' | 'ice';
export type ReportSurface = 'clear' | 'wet' | 'slush' | 'packed' | 'ice';
export type RunMode = 'normal' | 'delay' | 'snow-route' | 'cancel';

export const limits = {
  codeMax: 12,
  schoolMin: 3,
  schoolMax: 80,
  stopNameMin: 3,
  stopNameMax: 80,
  treatedMax: 60,
  noteMax: 200,
  reasonMin: 40,
  reasonMax: 400,
} as const;

export interface BusRoute {
  id: string;
  code: string;
  school: string;
  startTime: string;
  firstBell: string;
  baseSpeedKmh: number;
  createdBy: string;
}

export interface BusStop {
  id: string;
  routeId: string;
  seq: number;
  name: string;
  elevationM: number;
  segmentM: number;
  roadClass: RoadClass;
  exposure: StopExposure;
  riders: number;
  x: number;
  y: number;
  createdBy: string;
}

export interface DayCondition {
  id: string;
  day: string;
  surface: SurfaceKind;
  snowCm: number;
  tempC: number;
  treatedClasses: string;
  createdBy: string;
}

export interface RoadReport {
  id: string;
  routeId: string;
  stopId: string | null;
  at: string;
  surface: ReportSurface;
  note: string | null;
  createdBy: string;
}

export interface RunPlan {
  id: string;
  routeId: string;
  day: string;
  mode: RunMode;
  delayMin: number;
  modelMode: RunMode;
  skippedStops: number;
  strandedRiders: number;
  reason: string | null;
  decidedBy: string;
  decidedAt: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  BusRoute: BusRoute;
  BusStop: BusStop;
  DayCondition: DayCondition;
  RoadReport: RoadReport;
  RunPlan: RunPlan;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  BusRoute: {
    name: 'BusRoute',
    fields: {
      id: 'uuid',
      code: 'text',
      school: 'text',
      startTime: 'text',
      firstBell: 'text',
      baseSpeedKmh: 'int',
      createdBy: 'text',
    },
  },
  BusStop: {
    name: 'BusStop',
    fields: {
      id: 'uuid',
      routeId: 'uuid',
      seq: 'int',
      name: 'text',
      elevationM: 'decimal',
      segmentM: 'int',
      roadClass: 'set',
      exposure: 'set',
      riders: 'int',
      x: 'decimal',
      y: 'decimal',
      createdBy: 'text',
    },
  },
  DayCondition: {
    name: 'DayCondition',
    fields: {
      id: 'uuid',
      day: 'date',
      surface: 'set',
      snowCm: 'decimal',
      tempC: 'decimal',
      treatedClasses: 'text',
      createdBy: 'text',
    },
  },
  RoadReport: {
    name: 'RoadReport',
    fields: {
      id: 'uuid',
      routeId: 'uuid',
      stopId: 'uuid',
      at: 'date',
      surface: 'set',
      note: 'text',
      createdBy: 'text',
    },
  },
  RunPlan: {
    name: 'RunPlan',
    fields: {
      id: 'uuid',
      routeId: 'uuid',
      day: 'date',
      mode: 'set',
      delayMin: 'int',
      modelMode: 'set',
      skippedStops: 'int',
      strandedRiders: 'int',
      reason: 'text',
      decidedBy: 'text',
      decidedAt: 'date',
    },
  },
};
