import { useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  Field,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadSnowSnapshot } from '../domain/routes';
import { evaluateRoute } from '../domain/rules';
import type { Schema } from '../model';

export function ContourDeskPage() {
  const { store } = useApp<Schema>();
  const { data, loading, error, reload } = useAsync(() => loadSnowSnapshot(store), [store]);
  const [routeId, setRouteId] = useState('');

  const evalRoute = useMemo(() => {
    if (!data || data.routes.length === 0 || data.conditions.length === 0) return null;
    const route = data.routes.find((r) => r.id === routeId) ?? data.routes[0];
    const cond = data.conditions[0];
    return evaluateRoute({
      route,
      stops: data.stops,
      condition: cond,
      reports: data.reports,
      plans: data.plans,
      nowMs: Date.parse(cond.day) + 20 * 60_000,
    });
  }, [data, routeId]);

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <PageHeader title="Contour desk" meta="Route stops, elevations, grades, and traction limits" />

      <DataState state={{ data: evalRoute ?? undefined, loading: loading && !data, error, reload }}>
        {(ev) => (
          <>
            <div className="max-w-sm">
              <Field label="Select route" htmlFor="desk-route">
                <Select
                  id="desk-route"
                  value={routeId || ev.route.id}
                  onChange={(e) => setRouteId(e.target.value)}
                >
                  {(data?.routes ?? []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.school}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Section title={`${ev.route.code} · ${ev.route.school} (${ev.stops.length} stops)`}>
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th numeric>#</Th>
                      <Th>Stop</Th>
                      <Th>Class</Th>
                      <Th>Exposure</Th>
                      <Th numeric>Elev</Th>
                      <Th numeric>Grade</Th>
                      <Th numeric>Max grade</Th>
                      <Th numeric>Riders</Th>
                      <Th>Status</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {ev.stops.map((st) => (
                      <Tr key={st.stop.id}>
                        <Td numeric>{st.stop.seq}</Td>
                        <Td className="font-medium">{st.stop.name}</Td>
                        <Td>{st.stop.roadClass}</Td>
                        <Td>{st.stop.exposure}</Td>
                        <Td numeric>{st.stop.elevationM} m</Td>
                        <Td numeric>{st.gradePct.toFixed(1)}%</Td>
                        <Td numeric>{st.maxGradePct.toFixed(1)}%</Td>
                        <Td numeric>{st.stop.riders}</Td>
                        <Td>
                          <Badge tone={st.serviceable ? 'ok' : st.strandedRiders > 0 ? 'bad' : 'warn'}>
                            {st.serviceable ? 'Serviceable' : st.strandedRiders > 0 ? 'Stranded' : 'Walk ≤400m'}
                          </Badge>
                        </Td>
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
