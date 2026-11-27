import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ReportSurface = 'clear' | 'wet' | 'slush' | 'packed' | 'ice';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class RoadReport {
  @uuid()
  id!: string;

  @uuid()
  routeId!: string;

  @uuid({ optional: true })
  stopId?: string;

  @date()
  at!: Date;

  @set('clear', 'wet', 'slush', 'packed', 'ice')
  surface!: ReportSurface;

  @text({ max: 200, optional: true })
  note?: string;

  @text({ max: 120 })
  createdBy!: string;
}
