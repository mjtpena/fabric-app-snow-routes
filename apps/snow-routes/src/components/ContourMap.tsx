import { useMemo } from 'react';

import { useThemeColors } from '@x10/shared/ui';

import type { RouteEvaluation } from '../domain/rules';
import type { BusStop, SurfaceKind } from '../model';

export type MapLens = 'grade' | 'serviceable' | 'riders' | 'runtime' | 'decision';

interface ContourMapProps {
  evaluations: readonly RouteEvaluation[];
  allStops: readonly BusStop[];
  surface: SurfaceKind;
  lens: MapLens;
  focusRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
}

const W = 1040;
const H = 620;
const PAD = 56;

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  level: number;
}

/**
 * Compute IDW elevation grid + marching-squares contour segments from stop elevations.
 */
function buildContours(
  stops: readonly BusStop[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
): { segments: Segment[]; snowCells: Array<{ x: number; y: number; w: number; h: number }> } {
  const cols = 34;
  const rows = 22;
  const grid: number[][] = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(260));
  const dx = (bounds.maxX - bounds.minX) / cols;
  const dy = (bounds.maxY - bounds.minY) / rows;

  for (let r = 0; r <= rows; r++) {
    const gy = bounds.minY + r * dy;
    for (let c = 0; c <= cols; c++) {
      const gx = bounds.minX + c * dx;
      let num = 0;
      let den = 0;
      for (const s of stops) {
        const d2 = (s.x - gx) ** 2 + (s.y - gy) ** 2 + 0.08;
        const w = 1 / d2;
        num += w * s.elevationM;
        den += w;
      }
      grid[r][c] = den > 0 ? num / den : 260;
    }
  }

  const toSx = (c: number) => PAD + (c / cols) * (W - PAD * 2);
  const toSy = (r: number) => PAD + (r / rows) * (H - PAD * 2);
  const cellW = (W - PAD * 2) / cols;
  const cellH = (H - PAD * 2) / rows;

  const snowCells: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const avg = (grid[r][c] + grid[r][c + 1] + grid[r + 1][c] + grid[r + 1][c + 1]) / 4;
      if (avg >= 315) {
        snowCells.push({ x: toSx(c), y: toSy(r), w: cellW + 0.6, h: cellH + 0.6 });
      }
    }
  }

  const levels = [225, 250, 275, 300, 325, 350, 375, 400];
  const segments: Segment[] = [];

  for (const lvl of levels) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v00 = grid[r][c];
        const v10 = grid[r][c + 1];
        const v11 = grid[r + 1][c + 1];
        const v01 = grid[r + 1][c];

        const pts: Array<[number, number]> = [];
        const interp = (a: number, b: number) => (lvl - a) / (b - a || 1e-6);

        if ((v00 < lvl) !== (v10 < lvl)) pts.push([toSx(c + interp(v00, v10)), toSy(r)]);
        if ((v10 < lvl) !== (v11 < lvl)) pts.push([toSx(c + 1), toSy(r + interp(v10, v11))]);
        if ((v01 < lvl) !== (v11 < lvl)) pts.push([toSx(c + interp(v01, v11)), toSy(r + 1)]);
        if ((v00 < lvl) !== (v01 < lvl)) pts.push([toSx(c), toSy(r + interp(v00, v01))]);

        if (pts.length >= 2) {
          segments.push({ x1: pts[0][0], y1: pts[0][1], x2: pts[1][0], y2: pts[1][1], level: lvl });
        }
      }
    }
  }

  return { segments, snowCells };
}

export function ContourMap({
  evaluations,
  allStops,
  surface,
  lens,
  focusRouteId,
  onSelectRoute,
}: ContourMapProps) {
  const colors = useThemeColors();
  const isDark = colors.dark;

  const paperBg = isDark ? '#141923' : '#f7f1e3';
  const gridStroke = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(120,104,82,0.16)';
  const contourStroke = isDark ? 'rgba(148,163,184,0.28)' : 'rgba(130,108,80,0.34)';
  const snowTint = isDark ? 'rgba(186,230,253,0.08)' : 'rgba(224,242,254,0.55)';
  const ink = isDark ? '#e2e8f0' : '#1e293b';
  const mutedInk = isDark ? '#94a3b8' : '#64748b';
  const iceBlue = isDark ? '#38bdf8' : '#0284c7';
  const routeBlue = isDark ? '#60a5fa' : '#1d4ed8';
  const snowBypass = isDark ? '#93c5fd' : '#2563eb';
  const amber = isDark ? '#fbbf24' : '#b45309';
  const cancelTone = isDark ? '#f87171' : '#b91c1c';
  const greyPin = isDark ? '#94a3b8' : '#64748b';

  const bounds = useMemo(() => {
    if (allStops.length === 0) return { minX: 0, maxX: 10, minY: 0, maxY: 10 };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const s of allStops) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }
    return {
      minX: minX - 0.6,
      maxX: maxX + 0.6,
      minY: minY - 0.6,
      maxY: maxY + 0.6,
    };
  }, [allStops]);

  const toPx = (x: number, y: number): [number, number] => {
    const px = PAD + ((x - bounds.minX) / Math.max(0.1, bounds.maxX - bounds.minX)) * (W - PAD * 2);
    const py = PAD + ((y - bounds.minY) / Math.max(0.1, bounds.maxY - bounds.minY)) * (H - PAD * 2);
    return [px, py];
  };

  const { segments, snowCells } = useMemo(() => buildContours(allStops, bounds), [allStops, bounds]);

  function routeColor(ev: RouteEvaluation): string {
    if (lens === 'decision') {
      const m = ev.latestPlan?.mode ?? ev.modelMode;
      return m === 'cancel' ? cancelTone : m === 'snow-route' ? iceBlue : m === 'delay' ? amber : routeBlue;
    }
    if (lens === 'riders') {
      return ev.strandedRiders > 0 ? cancelTone : ev.reassignedRiders > 0 ? amber : routeBlue;
    }
    if (lens === 'runtime') {
      return ev.neededDelayMin > 0 ? amber : routeBlue;
    }
    return ev.modelMode === 'cancel' ? cancelTone : routeBlue;
  }

  return (
    <div className="w-full h-full flex items-center justify-center px-3 pt-16 pb-14 sm:px-5 select-none">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full max-w-[1160px] max-h-[680px] drop-shadow-sm"
        role="img"
        aria-label={`Snow Routes survey contour map for ${surface} surface`}
        data-testid="contour-map"
        data-surface={surface}
      >
        <defs>
          <radialGradient id="lamplight" cx="18%" cy="14%" r="72%">
            <stop offset="0%" stopColor={isDark ? '#1e3a5f' : '#fffbeb'} stopOpacity={isDark ? 0.3 : 0.75} />
            <stop offset="100%" stopColor={paperBg} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm survey paper */}
        <rect x="0" y="0" width={W} height={H} rx="14" fill={paperBg} />
        <rect x="0" y="0" width={W} height={H} rx="14" fill="url(#lamplight)" />

        {/* Survey grid lines */}
        {Array.from({ length: 10 }).map((_, i) => {
          const x = PAD + (i / 9) * (W - PAD * 2);
          return <line key={`gx-${i}`} x1={x} y1={PAD} x2={x} y2={H - PAD} stroke={gridStroke} strokeWidth="1" />;
        })}
        {Array.from({ length: 7 }).map((_, i) => {
          const y = PAD + (i / 6) * (H - PAD * 2);
          return <line key={`gy-${i}`} x1={PAD} y1={y} x2={W - PAD} y2={y} stroke={gridStroke} strokeWidth="1" />;
        })}

        {/* Soft snowline tint */}
        <g>
          {snowCells.map((cell, i) => (
            <rect key={i} x={cell.x} y={cell.y} width={cell.w} height={cell.h} fill={snowTint} />
          ))}
        </g>

        {/* Marching-squares contour lines */}
        <g stroke={contourStroke} fill="none">
          {segments.map((s, i) => (
            <line
              key={i}
              x1={s.x1}
              y1={s.y1}
              x2={s.x2}
              y2={s.y2}
              strokeWidth={s.level % 50 === 0 ? 1.3 : 0.7}
            />
          ))}
        </g>

        {/* Map border & scale */}
        <rect
          x={PAD - 12}
          y={PAD - 12}
          width={W - (PAD - 12) * 2}
          height={H - (PAD - 12) * 2}
          rx="4"
          fill="none"
          stroke={contourStroke}
          strokeWidth="1.2"
        />
        <text x={PAD} y={PAD - 20} fill={mutedInk} fontSize="10" fontFamily="monospace">
          DISTRICT TOPOGRAPHIC SURVEY · CONTOUR 25m · SURFACE: {surface.toUpperCase()}
        </text>

        {/* Bus Route Threads */}
        {evaluations.map((ev) => {
          const isFocused = focusRouteId === ev.route.id;
          const dim = focusRouteId !== null && !isFocused;
          const baseCol = routeColor(ev);
          const safePts = ev.stops
            .filter((s) => s.serviceable)
            .map((s) => toPx(s.stop.x, s.stop.y));

          return (
            <g
              key={ev.route.id}
              opacity={dim ? 0.25 : 1}
              className="cursor-pointer"
              onClick={() => onSelectRoute(ev.route.id)}
              data-testid={`route-thread-${ev.route.code}`}
              data-skipped={ev.skippedStops}
            >
              {/* Snow-route bypass thread when stops are skipped */}
              {ev.skippedStops > 0 && safePts.length >= 2 && (
                <polyline
                  points={safePts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
                  fill="none"
                  stroke={snowBypass}
                  strokeWidth={isFocused ? 4.2 : 2.6}
                  strokeOpacity="0.65"
                />
              )}

              {/* Segment-by-segment stitches */}
              {ev.stops.map((st, idx) => {
                if (idx === 0) return null;
                const prev = ev.stops[idx - 1];
                const [x1, y1] = toPx(prev.stop.x, prev.stop.y);
                const [x2, y2] = toPx(st.stop.x, st.stop.y);
                const unsafe = !st.serviceable;
                return (
                  <line
                    key={st.stop.id}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={unsafe ? iceBlue : baseCol}
                    strokeWidth={isFocused ? 3.2 : unsafe ? 2.4 : 1.9}
                    strokeDasharray={unsafe ? '6 4' : undefined}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Stop pins (grey for skipped) */}
              {ev.stops.map((st) => {
                const [px, py] = toPx(st.stop.x, st.stop.y);
                const unsafe = !st.serviceable;
                return (
                  <circle
                    key={`pin-${st.stop.id}`}
                    cx={px}
                    cy={py}
                    r={unsafe ? 3.8 : isFocused ? 3 : 2}
                    fill={unsafe ? greyPin : baseCol}
                    stroke={paperBg}
                    strokeWidth="0.9"
                  />
                );
              })}

              {/* Route code label at terminal stop */}
              {ev.stops.length > 0 && (() => {
                const last = ev.stops[ev.stops.length - 1];
                const [lx, ly] = toPx(last.stop.x, last.stop.y);
                return (
                  <g transform={`translate(${lx + 6}, ${ly + 3})`}>
                    <rect
                      x="-3"
                      y="-10"
                      width="34"
                      height="13"
                      rx="3"
                      fill={paperBg}
                      fillOpacity="0.86"
                      stroke={isFocused ? iceBlue : contourStroke}
                      strokeWidth="0.8"
                    />
                    <text x="14" y="0" textAnchor="middle" fill={ink} fontSize="8.5" fontWeight="700" fontFamily="monospace">
                      {ev.route.code}
                    </text>
                  </g>
                );
              })()}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
