import { date, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type RunMode = 'normal' | 'delay' | 'snow-route' | 'cancel';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.decidedBy) })
export class RunPlan {
  @uuid()
  id!: string;

  @uuid()
  routeId!: string;

  @date()
  day!: Date;

  @set('normal', 'delay', 'snow-route', 'cancel')
  mode!: RunMode;

  @int({ min: 0, max: 120 })
  delayMin!: number;

  @set('normal', 'delay', 'snow-route', 'cancel')
  modelMode!: RunMode;

  @int({ min: 0, max: 100 })
  skippedStops!: number;

  @int({ min: 0, max: 1000 })
  strandedRiders!: number;

  @text({ max: 400, optional: true })
  reason?: string;

  @text({ max: 120 })
  decidedBy!: string;

  @date()
  decidedAt!: Date;
}
