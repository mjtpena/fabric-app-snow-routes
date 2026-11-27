import { date, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type SurfaceKind = 'wet' | 'slush' | 'packed' | 'ice';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class DayCondition {
  @uuid()
  id!: string;

  @date()
  day!: Date;

  @set('wet', 'slush', 'packed', 'ice')
  surface!: SurfaceKind;

  @decimal()
  snowCm!: number;

  @decimal()
  tempC!: number;

  @text({ max: 60 })
  treatedClasses!: string;

  @text({ max: 120 })
  createdBy!: string;
}
