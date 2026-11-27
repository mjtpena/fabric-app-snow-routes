import { useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadSnowSnapshot, recordRunDecision } from '../domain/routes';
import { evaluateRoute } from '../domain/rules';
import type { RunMode, Schema } from '../model';

export function ChalkBoardPage() {
  const { store, me } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadSnowSnapshot(store), [store]);

  const [routeId, setRouteId] = useState('');
  const [mode, setMode] = useState<RunMode>('normal');
  const [delayMin, setDelayMin] = useState('0');
  const [reason, setReason] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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

  async function onDecide(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !evals || data.conditions.length === 0) return;
    setFormErr(null);
    setSaving(true);
    try {
      const targetEv = evals.find((x) => x.route.id === routeId) ?? evals[0];
      await recordRunDecision(store, me, {
        routeId: targetEv.route.id,
        day: data.conditions[0].day,
        mode,
        delayMin: Number(delayMin),
        modelMode: targetEv.modelMode,
        skippedStops: mode === 'snow-route' ? targetEv.skippedStops : 0,
        strandedRiders: mode === 'snow-route' ? targetEv.strandedRiders : 0,
        reason,
      });
      setReason('');
      await reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Decision refused.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <PageHeader title="Chalk board" meta="Superintendent run-mode decisions and override reasons" />

      <DataState state={{ data: evals ?? undefined, loading: loading && !data, error, reload }}>
        {(evs) => {
          const selected = evs.find((x) => x.route.id === routeId) ?? evs[0];
          return (
            <>
              <Section title="Record run-mode call">
                <form onSubmit={onDecide} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Field label="Route" htmlFor="cb-route">
                      <Select
                        id="cb-route"
                        value={routeId || selected?.route.id || ''}
                        onChange={(e) => setRouteId(e.target.value)}
                      >
                        {evs.map((ev) => (
                          <option key={ev.route.id} value={ev.route.id}>
                            {ev.route.code} — {ev.route.school} (model: {ev.modelMode})
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Decision mode" htmlFor="cb-mode">
                      <Select id="cb-mode" value={mode} onChange={(e) => setMode(e.target.value as RunMode)}>
                        <option value="normal">Normal</option>
                        <option value="delay">Delay</option>
                        <option value="snow-route">Snow route</option>
                        <option value="cancel">Cancel</option>
                      </Select>
                    </Field>
                    <Field label="Delay (min)" htmlFor="cb-delay">
                      <Select id="cb-delay" value={delayMin} onChange={(e) => setDelayMin(e.target.value)}>
                        <option value="0">0 min</option>
                        <option value="60">60 min</option>
                        <option value="120">120 min</option>
                      </Select>
                    </Field>
                  </div>
                  <Field label="Reason (40+ characters required if milder than model)" htmlFor="cb-reason">
                    <TextArea
                      id="cb-reason"
                      rows={2}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Document road sanding confirmation, plow timing, or local inspection…"
                    />
                  </Field>
                  <InlineError error={formErr} />
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Recording…' : 'Record decision'}
                  </Button>
                </form>
              </Section>

              <Section title="Recorded decisions">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Route</Th>
                        <Th>Call</Th>
                        <Th>Model</Th>
                        <Th numeric>Delay</Th>
                        <Th>Reason</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {(data?.plans ?? []).map((pl) => {
                        const r = data?.routes.find((x) => x.id === pl.routeId);
                        return (
                          <Tr key={pl.id}>
                            <Td className="font-mono font-semibold">{r?.code ?? '—'}</Td>
                            <Td>
                              <Badge tone={pl.mode === 'cancel' ? 'bad' : 'info'}>{pl.mode}</Badge>
                            </Td>
                            <Td>{pl.modelMode}</Td>
                            <Td numeric>{pl.delayMin}m</Td>
                            <Td className="text-xs text-muted">{pl.reason ?? '—'}</Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </>
          );
        }}
      </DataState>
    </div>
  );
}
