import { useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import { Badge, Button, DataState, PageHeader, Section } from '@x10/shared/ui';

import { loadSnowSnapshot } from '../domain/routes';
import { evaluateRoute } from '../domain/rules';
import type { Schema } from '../model';

export function ParentNoticePage() {
  const { store } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadSnowSnapshot(store), [store]);

  const affected = useMemo(() => {
    if (!data || data.conditions.length === 0) return null;
    const cond = data.conditions[0];
    const nowMs = Date.parse(cond.day) + 20 * 60_000;
    return data.routes
      .map((route) =>
        evaluateRoute({
          route,
          stops: data.stops,
          condition: cond,
          reports: data.reports,
          plans: data.plans,
          nowMs,
        }),
      )
      .filter((e) => (e.latestPlan?.mode ?? e.modelMode) !== 'normal');
  }, [data]);

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Parent notice"
        meta="Printable 05:30 district snow-route bulletin"
        actions={<Button onClick={() => window.print()}>Print notice</Button>}
      />

      <DataState state={{ data: affected ?? undefined, loading: loading && !data, error, reload }}>
        {(list) => (
          <Section title={`Affected routes (${list.length})`}>
            <div className="space-y-4">
              {list.map((ev) => {
                const effMode = ev.latestPlan?.mode ?? ev.modelMode;
                const skipped = ev.stops.filter((s) => !s.serviceable);
                return (
                  <div key={ev.route.id} className="p-4 rounded-lg border border-border bg-surface space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">
                        {ev.route.code} — {ev.route.school}
                      </span>
                      <Badge tone={effMode === 'cancel' ? 'bad' : 'warn'}>{effMode}</Badge>
                    </div>
                    {skipped.length > 0 && (
                      <p className="text-xs text-muted">
                        Skipped stops: {skipped.map((s) => s.stop.name).join(', ')}. Riders within 400 m board at the
                        nearest safe stop.
                      </p>
                    )}
                    {ev.latestPlan?.reason && <p className="text-xs text-muted">Note: {ev.latestPlan.reason}</p>}
                  </div>
                );
              })}
            </div>
          </Section>
        )}
      </DataState>
    </div>
  );
}
