import { useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  FloatingPanel,
  Legend,
  LensBar,
  SegmentedControl,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  type LegendItem,
  type TodayItem,
} from '@x10/shared/ui';

import { ContourMap, type MapLens } from '../components/ContourMap';
import { SURFACES } from '../domain/config';
import { loadSnowSnapshot } from '../domain/routes';
import { evaluateRoute } from '../domain/rules';
import type { Schema, SurfaceKind } from '../model';

const LENSES: { value: MapLens; label: string; swatch: string }[] = [
  { value: 'grade', label: 'Grade', swatch: 'var(--accent-9)' },
  { value: 'serviceable', label: 'Serviceable', swatch: 'var(--info-solid)' },
  { value: 'riders', label: 'Riders', swatch: 'var(--warn-solid)' },
  { value: 'runtime', label: 'Run time', swatch: 'var(--accent-11)' },
  { value: 'decision', label: 'Decision', swatch: 'var(--bad-solid)' },
];

const LEGEND_ITEMS: LegendItem[] = [
  { label: 'Serviceable segment', color: 'var(--accent-9)', shape: 'line' },
  { label: 'Steep / unsafe (dashed)', color: 'var(--info-solid)', shape: 'line' },
  { label: 'Skipped stop pin', color: 'var(--muted)', shape: 'dot' },
  { label: 'Cancel / >10% stranded', color: 'var(--bad-solid)', shape: 'dot' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<MapLens>('serviceable');
  const [roleView, setRoleView] = useState<'controller' | 'superintendent'>(
    me.isAdmin ? 'superintendent' : 'controller',
  );
  const [surfaceOverride, setSurfaceOverride] = useState<SurfaceKind | null>(null);
  const [focusRouteId, setFocusRouteId] = useState<string | null>(null);

  const { data, loading, error, reload } = useAsync(() => loadSnowSnapshot(store), [store]);
  usePolling(reload, 5000);

  const activeSurface: SurfaceKind = surfaceOverride ?? data?.conditions[0]?.surface ?? 'packed';

  const evaluations = useMemo(() => {
    if (!data || data.conditions.length === 0) return null;
    const cond = data.conditions[0];
    const nowMs = Date.parse(cond.day) + 20 * 60_000;
    return data.routes.map((route) =>
      evaluateRoute({
        route,
        stops: data.stops,
        condition: cond,
        surfaceOverride: surfaceOverride ?? undefined,
        reports: data.reports,
        plans: data.plans,
        nowMs,
      }),
    );
  }, [data, surfaceOverride]);

  const todayItems = useMemo<TodayItem[]>(() => {
    if (!evaluations) return [];
    const items: TodayItem[] = [];
    for (const ev of evaluations) {
      if (ev.modelMode === 'cancel') {
        items.push({
          id: ev.route.id,
          title: `${ev.route.code} model recommends cancel`,
          meta: ev.cancelReason ?? `${ev.strandedRiders} stranded`,
          severity: 'bad',
        });
      }
    }
    for (const ev of evaluations) {
      if (ev.modelMode === 'snow-route' && !ev.latestPlan) {
        items.push({
          id: ev.route.id,
          title: `${ev.route.code} snow-route awaiting call`,
          meta: `${ev.skippedStops} skipped · ${ev.reassignedRiders} walked`,
          severity: 'warn',
        });
      }
    }
    for (const ev of evaluations) {
      if (ev.modelMode === 'delay' && !ev.latestPlan) {
        items.push({
          id: ev.route.id,
          title: `${ev.route.code} needs ${ev.neededDelayMin}m delay`,
          meta: `Run ${ev.normalRunMin}m vs bell`,
          severity: 'warn',
        });
      }
    }
    return items.slice(0, 6);
  }, [evaluations]);

  const focusedEv = evaluations?.find((e) => e.route.id === focusRouteId) ?? null;

  const totalSkipped = evaluations?.reduce((acc, e) => acc + e.skippedStops, 0) ?? 0;
  const totalStranded = evaluations?.reduce((acc, e) => acc + e.strandedRiders, 0) ?? 0;
  const metaLine = evaluations
    ? `${activeSurface} surface · ${evaluations.length} routes · ${totalSkipped} skipped stops · ${totalStranded} stranded riders`
    : 'Loading survey contour map…';

  return (
    <DataState state={{ data: evaluations ?? undefined, loading: loading && !data, error, reload }}>
      {(evs) => (
        <StagePage
          label="Snow Routes contour map"
          view={view}
          title="District contour map"
          meta={metaLine}
          breadcrumb={[{ label: 'Snow Routes', onClick: () => setFocusRouteId(null) }]}
          topRight={
            <div className="flex items-center gap-2">
              <div data-testid="surface-dial">
                <SegmentedControl
                  label="Road surface"
                  value={activeSurface}
                  onChange={(v) => setSurfaceOverride(v as SurfaceKind)}
                  options={SURFACES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
                />
              </div>
              <ViewToggle value={view} onChange={setView} stageLabel="Map" glass={view === 'stage'} />
            </div>
          }
          lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
          legend={<Legend title="Key" items={LEGEND_ITEMS} collapsible />}
          bottomRight={
            <ViewAsSwitch
              options={[
                { value: 'controller', label: 'Controller' },
                { value: 'superintendent', label: 'Superintendent' },
              ]}
              value={roleView}
              onChange={(v) => setRoleView(v)}
            />
          }
          side={
            <TodayPanel
              bare
              items={todayItems}
              activeId={focusRouteId}
              onSelect={(item) => setFocusRouteId((prev) => (prev === item.id ? null : item.id))}
            />
          }
          sideCount={todayItems.length}
          stage={
            <div className="relative h-full w-[calc(100%-var(--side-w,0px))]">
              <ContourMap
                evaluations={evs}
                allStops={data?.stops ?? []}
                surface={activeSurface}
                lens={lens}
                focusRouteId={focusRouteId}
                onSelectRoute={(id) => setFocusRouteId((prev) => (prev === id ? null : id))}
              />
              {focusedEv && (
                <div className="absolute bottom-14 left-4 z-10 max-w-sm">
                  <FloatingPanel>
                    <div className="space-y-1 text-xs">
                      <div className="font-semibold text-fg flex items-center justify-between gap-3">
                        <span>{focusedEv.route.code} · {focusedEv.route.school}</span>
                        <Badge
                          tone={
                            focusedEv.modelMode === 'cancel'
                              ? 'bad'
                              : focusedEv.modelMode === 'normal'
                                ? 'ok'
                                : 'warn'
                          }
                        >
                          {focusedEv.modelMode}
                        </Badge>
                      </div>
                      <div className="text-muted font-mono">
                        {focusedEv.skippedStops} skipped · {focusedEv.reassignedRiders} walked · {focusedEv.strandedRiders} stranded ({focusedEv.strandedPct}%)
                      </div>
                      <div className="text-muted font-mono">
                        Run {focusedEv.snowRouteRunMin}m (normal {focusedEv.normalRunMin}m) · Delay {focusedEv.neededDelayMin}m
                      </div>
                      {focusedEv.latestPlan && (
                        <div className="text-muted">
                          Superintendent call: <strong className="text-fg">{focusedEv.latestPlan.mode}</strong>
                        </div>
                      )}
                    </div>
                  </FloatingPanel>
                </div>
              )}
            </div>
          }
          list={
            <div className="p-4 sm:p-6 max-w-6xl mx-auto">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Route</Th>
                      <Th>School</Th>
                      <Th>Model mode</Th>
                      <Th>Call</Th>
                      <Th numeric>Skipped</Th>
                      <Th numeric>Stranded</Th>
                      <Th numeric>Delay</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {evs.map((ev) => (
                      <Tr key={ev.route.id} data-testid={`list-row-${ev.route.code}`}>
                        <Td className="font-mono font-semibold">{ev.route.code}</Td>
                        <Td>{ev.route.school}</Td>
                        <Td>
                          <Badge
                            tone={
                              ev.modelMode === 'cancel' ? 'bad' : ev.modelMode === 'normal' ? 'ok' : 'warn'
                            }
                          >
                            {ev.modelMode}
                          </Badge>
                        </Td>
                        <Td>{ev.latestPlan ? ev.latestPlan.mode : 'Pending'}</Td>
                        <Td numeric>{ev.skippedStops}</Td>
                        <Td numeric>{ev.strandedRiders}</Td>
                        <Td numeric>{ev.neededDelayMin}m</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </div>
          }
        />
      )}
    </DataState>
  );
}
