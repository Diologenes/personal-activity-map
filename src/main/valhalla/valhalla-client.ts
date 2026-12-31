import { z } from 'zod';
import type { DrivePreferences, RemoteConfig } from '../../shared/schemas/app-settings.schema';
import type { DriveResult, Profile, RouteResult, Segment, Waypoint } from '../../shared/types/planning';
import { decodeShape } from './decode-shape';
import { driveAccessRequest, trimDrive } from './drive-access';
import { ELEVATION_INTERVAL_METERS, fetchElevation } from './elevation';
import { fetchValhalla } from './fetch-request';
import { getValhallaProvider } from './provider';

const bicycleOptions = {
  asphalt: { bicycle_type: 'road', avoid_bad_surfaces: 1, use_roads: 0.3 },
  cycleway: { bicycle_type: 'hybrid', avoid_bad_surfaces: 0.6, use_roads: 0.1 },
  bicycle: { bicycle_type: 'mountain', avoid_bad_surfaces: 0, use_roads: 0.1 },
};

export async function getRoute(config: RemoteConfig, profile: Profile, locations: Waypoint[]): Promise<RouteResult> {
  const provider = await getValhallaProvider(config);
  if (!provider) return 'failed';
  const { avoidFerries, avoidSteps } = provider.routePreferences;
  const use_ferry = avoidFerries ? 0 : undefined;
  const costing = profile === 'pedestrian' ? 'pedestrian' : 'bicycle';
  const separateElevation = Boolean(provider.elevationUrl);
  const body = {
    locations,
    costing,
    costing_options:
      profile === 'pedestrian'
        ? { pedestrian: { use_ferry, step_penalty: avoidSteps ? 600 : 0 } }
        : { bicycle: { ...bicycleOptions[profile], use_hills: 0.5, use_ferry, steps_factor: avoidSteps ? 50 : 0.25 } },
    format: 'json',
    units: 'kilometers',
    shape_format: 'polyline6',
    elevation_interval: separateElevation ? undefined : ELEVATION_INTERVAL_METERS,
  };
  const segments = await fetchValhalla(provider, 'route', body, (data) => parseRoute(data, profile, locations.length - 1));
  if (!separateElevation || typeof segments === 'string') return segments;

  for (const segment of segments) {
    segment.samples = await fetchElevation(provider, segment);
  }
  return segments;
}

export async function getDrive(config: RemoteConfig, home: Waypoint, start: Waypoint, preferences: DrivePreferences): Promise<DriveResult> {
  const provider = await getValhallaProvider(config);
  if (!provider) return 'failed';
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
  const route = await fetchValhalla(provider, 'route', body, parseDrive);
  if (typeof route === 'string') return route;

  return fetchValhalla(provider, 'trace_attributes', driveAccessRequest(route.shape), (data) => trimDrive(route, data));
}

const leg = z.object({
  summary: z.object({ length: z.number().nonnegative(), has_ferry: z.boolean().optional() }),
  maneuvers: z.array(z.object({ ferry: z.boolean().optional(), begin_shape_index: z.int().nonnegative(), end_shape_index: z.int().nonnegative() })).catch([]),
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
  return trip.legs.map(({ summary, shape, elevation, elevation_interval, maneuvers }) => {
    const distance = summary.length * 1000;
    const interval = elevation_interval ?? distance / Math.max(1, elevation.length - 1);
    const samples = elevation.map((height, i) => ({
      distance: i > 0 && i === elevation.length - 1 ? distance : Math.min(distance, i * interval),
      elevation: height === -32768 ? null : height,
    }));
    const coordinates = decodeShape(shape);
    const ferryRanges = maneuvers.filter((m) => m.ferry).map((m): [number, number] => [m.begin_shape_index, m.end_shape_index]);
    if (summary.has_ferry && !ferryRanges.length) ferryRanges.push([0, coordinates.length - 1]);
    return { profile, distance, samples, ferryRanges: ferryRanges.length ? ferryRanges : undefined, geometry: { type: 'LineString', coordinates } };
  });
}
