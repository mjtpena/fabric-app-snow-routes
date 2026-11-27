# Snow Routes (School-Bus Run Mode)

For each rural school-bus route and the day's road surface, Snow Routes calculates which stops are too steep to serve, builds the snow-route bypass variant and its run time against first bell, recommends a run mode, and records the superintendent's call with its reason.

![Screenshot](apps/snow-routes/docs/screenshot.png)


## This repository

```text
apps/snow-routes/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & model

Rural school routes climb hills that a loaded bus cannot hold on packed snow. Districts choose between normal run, a 60- or 120-minute delay, a snow route that skips steep stops, or cancelling — usually at 05:00 from a driver's phone call. Snow Routes makes the grade and traction arithmetic explicit: a loaded bus holds a grade when `μ ≥ grade/100 + 0.15` (10% max on packed snow; 0% on ice), skipped riders walk up to 400 m to the nearest safe stop, and >10% stranded recommends `cancel` (operational planning aid; not legal or safety compliance advice).

## What it looks like

- **Centrepiece (District contour map):** A printed-style survey map on warm paper by lamplight (SVG). Stop elevations are interpolated by inverse-distance weighting and drawn as marching-squares contour lines with a soft snowline tint. Bus routes are stitched threads: solid where serviceable, dashed ice-blue where too steep, with a brighter snow-route bypass thread and grey pins for skipped stops. A live surface dial (`Wet`, `Slush`, `Packed`, `Ice`) re-colours the threads and updates the list view together.
- **Lenses (1–5):** Grade, Serviceable, Riders, Run time, Decision.
- **Tools:** **Contour desk** (stops, elevations, grades), **Dispatch sheet** (model beside call), **Driver notes** (road reports), **Chalk board** (superintendent decisions with 40-char override reason), **Parent notice** (printable 05:30 bulletin).
- **Fallbacks:** Pure SVG renderer, full accessible List view via `ViewToggle`, reduced-motion support, designed light and dark themes.

## Prerequisites

- Microsoft Fabric workspace with Fabric Apps enabled and Edit permission
- Node.js 20+

## Run locally

```bash
npm install
cd apps/snow-routes
npm run dev          # demo mode with deterministic seed & persona switcher (port 5326)
npm run dev:fabric   # connected to Fabric via Rayfin local dev
```

## Deploy

```bash
cd apps/snow-routes
npx rayfin up --workspace-id <id>
```

## Seed

```bash
cd apps/snow-routes
npm run seed:fabric -- --admin-email you@org.com
```

## How it works

| Entity | Purpose | Row-level security |
| --- | --- | --- |
| `BusRoute` | Code, school, start time, first bell, base speed | Authenticated read; create/update/delete `createdBy == claims.sub` |
| `BusStop` | Route stop, elevation, segment length, road class, exposure, riders, coordinates | Authenticated read; create/update/delete `createdBy == claims.sub` |
| `DayCondition` | Day surface, snow depth, temp, treated road classes | Authenticated read; create/update/delete `createdBy == claims.sub` |
| `RoadReport` | Driver field report (overrides day surface for 3 hours) | Authenticated read; create/update/delete `createdBy == claims.sub` |
| `RunPlan` | Append-only superintendent decision & override reason | Authenticated read; create `decidedBy == claims.sub` (no update/delete) |

Superintendent-only decision enforcement and the 40-character override reason for milder calls are enforced in `src/domain/rules.ts` and `src/domain/routes.ts`.

## Known limits

- Admin-only `RunPlan` creation is enforced in the domain layer in addition to `decidedBy == claims.sub` row security.
- Walk-to-safe-stop distance uses Euclidean map coordinates rather than footpath routing.

## Later

- Automated SMS/email parent notice export from the 05:30 lock.
- Live road-weather sensor feed into `DayCondition`.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 10.4 – Snow Routes  
**Blurb:** Rural school-bus routes climb hills that a loaded bus cannot hold on packed snow. Snow Routes interpolates stop elevations into a printed-style survey contour map, stitches every route's serviceable and steep segments live as you turn the surface dial, builds snow-route bypass variants, and records the superintendent's 05:30 call with mandatory reasons for milder overrides. Built for AI at Work on Microsoft Fabric Apps.  
**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
