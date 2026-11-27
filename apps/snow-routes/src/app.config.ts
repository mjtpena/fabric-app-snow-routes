/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-superintendent', name: 'Claire Halvorsen', email: 'claire@example.com', isAdmin: true, role: 'Superintendent' },
  { sub: 'demo-controller', name: 'Owen Patel', email: 'owen@example.com', isAdmin: false, role: 'Depot controller' },
];

export const config: AppConfig<Schema> = {
  appId: 'snow-routes',
  title: 'Snow Routes',
  tagline: 'School-Bus Run Mode',
  accent: 'blue',
  logoPaths: [
    'M3 17c2-4 5-8 9-8s7 4 9 8',
    'M6 19c1.5-2.5 3.5-5 6-5s4.5 2.5 6 5',
    'M12 3v4M9 5l3 2 3-2',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Map', end: true },
    { to: '/desk', label: 'Contour desk' },
    { to: '/sheet', label: 'Dispatch sheet' },
    { to: '/notes', label: 'Driver notes' },
    { to: '/board', label: 'Chalk board' },
    { to: '/notice', label: 'Parent notice' },
    { to: '/about', label: 'About' },
  ],
};
