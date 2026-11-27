import { entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class BusRoute {
  @uuid()
  id!: string;

  @text({ min: 1, max: 12 })
  code!: string;

  @text({ min: 3, max: 80 })
  school!: string;

  @text({ min: 5, max: 5 })
  startTime!: string;

  @text({ min: 5, max: 5 })
  firstBell!: string;

  @int({ min: 15, max: 90 })
  baseSpeedKmh!: number;

  @text({ max: 120 })
  createdBy!: string;
}
