import { decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type RoadClass = 'arterial' | 'collector' | 'local' | 'rural';
export type StopExposure = 'sheltered' | 'open' | 'ridge';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class BusStop {
  @uuid()
  id!: string;

  @uuid()
  routeId!: string;

  @int({ min: 1, max: 100 })
  seq!: number;

  @text({ min: 3, max: 80 })
  name!: string;

  @decimal()
  elevationM!: number;

  @int({ min: 0, max: 20000 })
  segmentM!: number;

  @set('arterial', 'collector', 'local', 'rural')
  roadClass!: RoadClass;

  @set('sheltered', 'open', 'ridge')
  exposure!: StopExposure;

  @int({ min: 0, max: 100 })
  riders!: number;

  @decimal()
  x!: number;

  @decimal()
  y!: number;

  @text({ max: 120 })
  createdBy!: string;
}
