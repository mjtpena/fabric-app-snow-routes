import type { ReportSurface, RunMode, StopExposure, SurfaceKind } from '../model';

export const SURFACE_MU: Record<ReportSurface, number> = {
  clear: 0.70,
  wet: 0.50,
  slush: 0.30,
  packed: 0.25,
  ice: 0.10,
};

export const SURFACE_SPEED_FACTOR: Record<ReportSurface, number> = {
  clear: 1.0,
  wet: 0.9,
  slush: 0.75,
  packed: 0.6,
  ice: 0.4,
};

export const TREATED_BONUS_MU = 0.05;

export const EXPOSURE_PENALTY_MU: Record<StopExposure, number> = {
  sheltered: 0,
  open: 0.02,
  ridge: 0.03,
};

export const GRADE_MARGIN = 0.15;
export const WALK_RADIUS_M = 400;
export const MAX_STRANDED_PCT = 10;
export const STOP_DWELL_SEC = 20;
export const REPORT_MAX_AGE_MS = 3 * 3600_000;
export const OVERRIDE_MIN_REASON_CHARS = 40;
export const NOTICE_CUTOFF_HHMM = '05:30';

export const MODE_SEVERITY: Record<RunMode, number> = {
  normal: 0,
  delay: 1,
  'snow-route': 2,
  cancel: 3,
};

export const SURFACES: readonly SurfaceKind[] = ['wet', 'slush', 'packed', 'ice'] as const;
