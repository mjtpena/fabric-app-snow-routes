import { useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadSnowSnapshot } from '../domain/routes';
import { evaluateRoute } from '../domain/rules';
import type { Schema } from '../model';

export function DispatchSheetPage() {
  const { store } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadSnowSnapshot(store), [store]);

  const evals = useMemo(() => {
    if (!data || data.conditions.length === 0) return null;
    const cond = data.conditions[0];
    const nowMs = Date.parse(cond.day) + 20 * 60_000;
    return data.routes.map((route) =>
      evaluateRoute({
        route,
        stops: data.stops,
        condition: cond,
        reports: data.reports,
        plans: data.plans,
        nowMs,
      }),
    );
  }, [data]);

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <PageHeader title="Dispatch sheet" meta="Model recommendation beside superintendent call" />

      <DataState state={{ data: evals ?? undefined, loading: loading && !data, error, reload }}>
        {(evs) => (
          <>
            <StatStrip>
              <Stat label="Routes" value={String(evs.length)} />
              <Stat label="Snow-route" value={String(evs.filter((e) => e.modelMode === 'snow-route').length)} />
              <Stat label="Cancel" value={String(evs.filter((e) => e.modelMode === 'cancel').length)} />
              <Stat label="Decided" value={String(evs.filter((e) => e.latestPlan).length)} />
            </StatStrip>

            <Section title="All routes">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Route</Th>
                      <Th>School</Th>
                      <Th>Model</Th>
                      <Th>Call</Th>
                      <Th numeric>Skipped</Th>
                      <Th numeric>Stranded</Th>
                      <Th numeric>Delay</Th>
                      <Th>Reason</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {evs.map((ev) => (
                      <Tr key={ev.route.id}>
                        <Td className="font-mono font-semibold">{ev.route.code}</Td>
                        <Td>{ev.route.school}</Td>
                        <Td>
                          <Badge tone={ev.modelMode === 'cancel' ? 'bad' : ev.modelMode === 'normal' ? 'ok' : 'warn'}>
                            {ev.modelMode}
                          </Badge>
                        </Td>
                        <Td>
                          {ev.latestPlan ? (
                            <Badge tone={ev.latestPlan.mode === 'cancel' ? 'bad' : 'info'}>
                              {ev.latestPlan.mode}
                            </Badge>
                          ) : (
                            <span className="text-muted text-xs">Pending</span>
                          )}
                        </Td>
                        <Td numeric>{ev.skippedStops}</Td>
                        <Td numeric>{ev.strandedRiders}</Td>
                        <Td numeric>{ev.neededDelayMin}m</Td>
                        <Td className="text-xs text-muted">{ev.latestPlan?.reason ?? ev.cancelReason ?? '—'}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>
          </>
        )}
      </DataState>
    </div>
  );
}
