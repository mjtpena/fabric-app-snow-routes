import { AppMarker } from './AppMarker.js';
import { BusRoute } from './BusRoute.js';
import { BusStop } from './BusStop.js';
import { DayCondition } from './DayCondition.js';
import { Person } from './Person.js';
import { RoadReport } from './RoadReport.js';
import { RunPlan } from './RunPlan.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  BusRoute: BusRoute;
  BusStop: BusStop;
  DayCondition: DayCondition;
  RoadReport: RoadReport;
  RunPlan: RunPlan;
};

export const schema = [Person, AppMarker, BusRoute, BusStop, DayCondition, RoadReport, RunPlan];
