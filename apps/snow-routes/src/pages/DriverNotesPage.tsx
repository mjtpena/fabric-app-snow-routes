import { useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { createRoadReport, loadSnowSnapshot } from '../domain/routes';
import type { ReportSurface, Schema } from '../model';

export function DriverNotesPage() {
  const { store, me } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadSnowSnapshot(store), [store]);

  const [routeId, setRouteId] = useState('');
  const [surface, setSurface] = useState<ReportSurface>('packed');
  const [note, setNote] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!data || data.routes.length === 0) return;
    setFormErr(null);
    setSaving(true);
    try {
      const condDay = data.conditions[0]?.day ?? new Date().toISOString();
      await createRoadReport(store, me, {
        routeId: routeId || data.routes[0].id,
        surface,
        note,
        at: new Date(Date.parse(condDay) + 15 * 60_000).toISOString(),
      });
      setNote('');
      await reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Failed to log road report.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <PageHeader title="Driver notes" meta="Field road reports (override day surface for 3 hours)" />

      <DataState state={{ data, loading: loading && !data, error, reload }}>
        {(snap) => (
          <>
            <Section title="Log driver road report">
              <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <Field label="Route" htmlFor="rep-route">
                  <Select
                    id="rep-route"
                    value={routeId || snap.routes[0]?.id || ''}
                    onChange={(e) => setRouteId(e.target.value)}
                  >
                    {snap.routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} — {r.school}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Observed surface" htmlFor="rep-surf">
                  <Select
                    id="rep-surf"
                    value={surface}
                    onChange={(e) => setSurface(e.target.value as ReportSurface)}
                  >
                    <option value="clear">Clear</option>
                    <option value="wet">Wet</option>
                    <option value="slush">Slush</option>
                    <option value="packed">Packed snow</option>
                    <option value="ice">Ice</option>
                  </Select>
                </Field>
                <Field label="Driver note" htmlFor="rep-note">
                  <Input
                    id="rep-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Black ice on upper switchback"
                    required
                  />
                </Field>
                <div className="flex items-end">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Logging…' : 'Log report'}
                  </Button>
                </div>
              </form>
              <InlineError error={formErr} />
            </Section>

            <Section title="Recent road reports">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Route</Th>
                      <Th>Surface</Th>
                      <Th>Note</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {snap.reports.map((rep) => {
                      const r = snap.routes.find((x) => x.id === rep.routeId);
                      return (
                        <Tr key={rep.id}>
                          <Td className="font-mono font-semibold">{r?.code ?? '—'}</Td>
                          <Td>
                            <Badge tone={rep.surface === 'ice' ? 'bad' : rep.surface === 'packed' ? 'warn' : 'ok'}>
                              {rep.surface}
                            </Badge>
                          </Td>
                          <Td className="text-muted">{rep.note ?? '—'}</Td>
                        </Tr>
                      );
                    })}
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
