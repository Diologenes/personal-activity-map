import { z } from 'zod';
import type { DrivePreferences } from '../../shared/schemas/app-settings.schema';
import type { DriveResult, Profile, RouteResult, Segment, Waypoint } from '../../shared/types/planning';
import { decodeShape } from './decode-shape';
import { driveAccessRequest, trimDrive } from './drive-access';
import { fetchValhalla } from './fetch-request';

const VALHALLA_URL = 'https://valhalla1.openstreetmap.de';
const ROUTE_ENDPOINT = `${VALHALLA_URL}/route`;
const TRACE_ENDPOINT = `${VALHALLA_URL}/trace_attributes`;
const bicycleOptions = {
  bicycle_type: 'mountain',
  avoid_bad_surfaces: 0,
  use_roads: 0.1,
  use_hills: 0.5,
};

export function getRoute(costing: Profile, locations: Waypoint[]): Promise<RouteResult> {
  const body = {
    locations,
    costing,
    costing_options: costing === 'bicycle' ? { bicycle: bicycleOptions } : undefined,
    format: 'json',
    units: 'kilometers',
    shape_format: 'polyline6',
    elevation_interval: 30,
  };
  return fetchValhalla(ROUTE_ENDPOINT, body, (data) => parseRoute(data, costing, locations.length - 1));
}

export async function getDrive(home: Waypoint, start: Waypoint, preferences: DrivePreferences): Promise<DriveResult> {
  const body = {
    locations: [home, start],
    costing: 'auto',
    costing_options: {
      auto: {
        use_highways: preferences.avoidHighways ? 0 : undefined,
        use_ferry: preferences.avoidFerries ? 0 : undefined,
        use_tolls: preferences.avoidTolls ? 0 : undefined,
      },
    },
    units: 'kilometers',
    shape_format: 'polyline6',
  };
  const route = await fetchValhalla(ROUTE_ENDPOINT, body, parseDrive);
  if (typeof route === 'string') return route;

  return fetchValhalla(TRACE_ENDPOINT, driveAccessRequest(route.shape), (data) => trimDrive(route, data));
}

const leg = z.object({
  summary: z.object({ length: z.number().nonnegative() }),
  shape: z.string(),
  elevation: z.array(z.number().nullable()).catch([]),
  elevation_interval: z.number().positive().optional().catch(undefined),
});

const driveSchema = z.object({
  trip: z.object({
    legs: z.tuple([leg]),
    summary: z.object({ time: z.number().nonnegative() }),
  }),
});

function parseDrive(data: unknown) {
  const { trip } = driveSchema.parse(data);
  const [drive] = trip.legs;
  return { shape: drive.shape, kilometers: drive.summary.length, seconds: trip.summary.time };
}

function parseRoute(data: unknown, profile: Profile, count: number): Segment[] {
  const { trip } = z.object({ trip: z.object({ legs: z.array(leg).length(count) }) }).parse(data);
  return trip.legs.map(({ summary, shape, elevation, elevation_interval }) => {
    const distance = summary.length * 1000;
    const interval = elevation_interval ?? distance / Math.max(1, elevation.length - 1);
    const samples = elevation.map((height, i) => ({
      distance: i > 0 && i === elevation.length - 1 ? distance : Math.min(distance, i * interval),
      elevation: height === -32768 ? null : height,
    }));
    return { profile, distance, samples, geometry: { type: 'LineString', coordinates: decodeShape(shape) } };
  });
}
