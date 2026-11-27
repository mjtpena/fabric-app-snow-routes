import { Callout, PageHeader, Section, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import {
  GRADE_MARGIN,
  MAX_STRANDED_PCT,
  NOTICE_CUTOFF_HHMM,
  OVERRIDE_MIN_REASON_CHARS,
  SURFACE_MU,
  SURFACE_SPEED_FACTOR,
  TREATED_BONUS_MU,
  WALK_RADIUS_M,
} from '../domain/config';

export function AboutPage() {
  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <PageHeader title="About Snow Routes" meta="School-bus run-mode planning from road grade and traction" />

      <Section title="What it does">
        <p className="text-sm text-muted leading-relaxed">
          Snow Routes evaluates every rural and hill bus stop against the day&apos;s road surface, builds the
          snow-route bypass variant, checks run time against first bell, and records the superintendent&apos;s call with
          its reason. It rates road segments and stops — not drivers.
        </p>
      </Section>

      <Section title="Surface traction & speed model">
        <TableWrap>
          <Table>
            <thead>
              <Tr>
                <Th>Surface</Th>
                <Th numeric>Base traction μ</Th>
                <Th numeric>Max grade (untreated)</Th>
                <Th numeric>Speed factor</Th>
              </Tr>
            </thead>
            <tbody>
              {(['wet', 'slush', 'packed', 'ice'] as const).map((s) => (
                <Tr key={s}>
                  <Td className="font-medium capitalize">{s}</Td>
                  <Td numeric>{SURFACE_MU[s].toFixed(2)}</Td>
                  <Td numeric>{Math.max(0, (SURFACE_MU[s] - GRADE_MARGIN) * 100).toFixed(0)}%</Td>
                  <Td numeric>{SURFACE_SPEED_FACTOR[s].toFixed(2)}×</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      </Section>

      <Section title="Rules & thresholds">
        <ul className="list-disc pl-5 text-sm text-muted space-y-1.5">
          <li>Salted/treated road classes add +{TREATED_BONUS_MU.toFixed(2)} to μ; open exposure subtracts 0.02, ridge 0.03.</li>
          <li>Loaded bus holds a grade when μ ≥ grade/100 + {GRADE_MARGIN.toFixed(2)} (10% max on packed snow; 0% on ice).</li>
          <li>Skipped stop riders walk up to {WALK_RADIUS_M} m to the nearest safe stop; &gt;{MAX_STRANDED_PCT}% stranded recommends cancel.</li>
          <li>
            Decisions milder than the model require a {OVERRIDE_MIN_REASON_CHARS}+ character reason; plans lock at{' '}
            {NOTICE_CUTOFF_HHMM} (later changes append a revised row).
          </li>
        </ul>
      </Section>

      <Callout tone="info" title="Operational guidance">
        Snow Routes supports district transportation planning; it is not legal, engineering, or safety compliance advice.
      </Callout>
    </div>
  );
}
