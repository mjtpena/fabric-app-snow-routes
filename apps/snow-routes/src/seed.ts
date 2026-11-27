import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { RoadClass, Schema, StopExposure } from './model';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const sup = 'demo-superintendent';
  const ctrl = 'demo-controller';
  const base = ctx.now;
  const dayIso = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), 5, 0, 0, 0),
  ).toISOString();

  // Packed-snow day (8 cm, arterials treated)
  await store.repo('DayCondition').create({
    day: dayIso,
    surface: 'packed',
    snowCm: 8,
    tempC: -4.5,
    treatedClasses: 'arterial',
    createdBy: ctrl,
  });

  // 12 rural & hill routes (14-18 stops each):
  // - R-01, R-02, R-03: snow-route variants (steep 12% stops with nearby safe stop <= 400m)
  // - R-04: cancels (stranded > 10% on remote ridge)
  // - R-05: 60-minute delay (long route on packed snow)
  // - R-06..R-12: normal routes
  const routeSpecs = [
    { code: 'R-01', school: 'Cedar Ridge Elementary', startTime: '06:50', firstBell: '08:45', speed: 42, kind: 'snow-route' },
    { code: 'R-02', school: 'Pine Hollow High', startTime: '06:45', firstBell: '08:30', speed: 40, kind: 'snow-route' },
    { code: 'R-03', school: 'North Fork Middle', startTime: '06:55', firstBell: '08:45', speed: 40, kind: 'snow-route' },
    { code: 'R-04', school: 'Summit Crest Elementary', startTime: '06:40', firstBell: '08:30', speed: 38, kind: 'cancel' },
    { code: 'R-05', school: 'Valley View High', startTime: '07:20', firstBell: '08:15', speed: 34, kind: 'delay' },
    { code: 'R-06', school: 'Meadowbrook Elementary', startTime: '06:50', firstBell: '08:45', speed: 44, kind: 'normal' },
    { code: 'R-07', school: 'Riverbend Middle', startTime: '06:50', firstBell: '08:45', speed: 44, kind: 'normal' },
    { code: 'R-08', school: 'Alder Creek Elementary', startTime: '06:50', firstBell: '08:45', speed: 42, kind: 'normal' },
    { code: 'R-09', school: 'Silver Lake High', startTime: '06:45', firstBell: '08:40', speed: 44, kind: 'normal' },
    { code: 'R-10', school: 'Birchwood Elementary', startTime: '06:50', firstBell: '08:45', speed: 42, kind: 'normal' },
    { code: 'R-11', school: 'Westfield Middle', startTime: '06:50', firstBell: '08:45', speed: 44, kind: 'normal' },
    { code: 'R-12', school: 'Oak Ridge Elementary', startTime: '06:50', firstBell: '08:45', speed: 42, kind: 'normal' },
  ] as const;

  const createdRoutes = [];
  for (let ri = 0; ri < routeSpecs.length; ri++) {
    const spec = routeSpecs[ri];
    const rand = seededRand(1000 + ri * 77);
    const route = await store.repo('BusRoute').create({
      code: spec.code,
      school: spec.school,
      startTime: spec.startTime,
      firstBell: spec.firstBell,
      baseSpeedKmh: spec.speed,
      createdBy: ctrl,
    });
    createdRoutes.push(route);

    const stopCount = 14 + (ri % 5);
    const angleBase = (ri / routeSpecs.length) * Math.PI * 2;
    let prevElev = 240 + (ri % 3) * 20;

    for (let s = 1; s <= stopCount; s++) {
      const t = s / stopCount;
      const cx = 5 + Math.cos(angleBase + t * 0.55) * (1.2 + t * 3.4);
      const cy = 5 + Math.sin(angleBase + t * 0.55) * (1.2 + t * 3.4);

      let segM = s === 1 ? 0 : spec.kind === 'delay' ? 1850 : 750 + Math.round(rand() * 350);
      let elev = prevElev + Math.round((rand() - 0.35) * 32);
      let roadClass: RoadClass = s <= 3 ? 'arterial' : s <= 7 ? 'collector' : s <= 11 ? 'local' : 'rural';
      let exposure: StopExposure = s > stopCount - 3 ? 'open' : 'sheltered';
      let riders = 3 + Math.floor(rand() * 5);
      let x = Number(cx.toFixed(2));
      let y = Number(cy.toFixed(2));

      if (spec.kind === 'snow-route' && s === 9) {
        // Steep 12.5% stop, positioned 0.25 km from stop 8 so riders walk safely
        segM = 600;
        elev = prevElev + 75;
        roadClass = 'local';
        exposure = 'open';
        x = Number((cx - 0.15).toFixed(2));
        y = Number((cy - 0.15).toFixed(2));
      } else if (spec.kind === 'cancel' && (s === 10 || s === 11)) {
        // Steep 14% remote ridge stops > 1.2 km from safe stops -> > 10% stranded -> cancel
        segM = 700;
        elev = prevElev + 98;
        roadClass = 'rural';
        exposure = 'ridge';
        riders = 9;
        x = Number((cx + 1.4).toFixed(2));
        y = Number((cy + 1.4).toFixed(2));
      } else if (spec.kind === 'normal' || spec.kind === 'delay') {
        // Keep grades gently under 6%
        elev = prevElev + Math.round((rand() - 0.5) * 28);
      }

      prevElev = elev;
      await store.repo('BusStop').create({
        routeId: route.id,
        seq: s,
        name: `${spec.code} Stop ${s}`,
        elevationM: elev,
        segmentM: segM,
        roadClass,
        exposure,
        riders,
        x,
        y,
        createdBy: ctrl,
      });
    }
  }

  // Fresh driver road report on R-02
  await store.repo('RoadReport').create({
    routeId: createdRoutes[1].id,
    stopId: null,
    at: new Date(Date.parse(dayIso) + 12 * 60_000).toISOString(),
    surface: 'packed',
    note: 'Drifting across upper switchback; chains holding on lower collector.',
    createdBy: ctrl,
  });

  // One superintendent decision milder than model (delay instead of snow-route on R-03) with 40+ char reason
  await store.repo('RunPlan').create({
    routeId: createdRoutes[2].id,
    day: dayIso,
    mode: 'delay',
    delayMin: 60,
    modelMode: 'snow-route',
    skippedStops: 0,
    strandedRiders: 0,
    reason: 'County grader and sand truck confirmed on North Fork Hill by 06:30; 60-minute delay clears full route.',
    decidedBy: sup,
    decidedAt: new Date(Date.parse(dayIso) + 18 * 60_000).toISOString(),
  });
}
