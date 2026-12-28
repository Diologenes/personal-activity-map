import { z } from 'zod';
import type { DrivePreferences } from '../../shared/schemas/app-settings.schema';
import type { Profile, RouteResult, Segment, Waypoint } from '../../shared/types/planning';
import { fetchValhalla } from './fetch-request';

const ROUTE_ENDPOINT = 'https://valhalla1.openstreetmap.de/route';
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

export function getDrive(home: Waypoint, start: Waypoint, preferences: DrivePreferences) {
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
  return fetchValhalla(ROUTE_ENDPOINT, body, (data) => {
    const { trip } = z.object({ trip: z.object({ legs: z.tuple([leg]), summary: z.object({ time: z.number().nonnegative() }) }) }).parse(data);
    return { coordinates: decodeShape(trip.legs[0].shape), kilometers: trip.legs[0].summary.length, seconds: trip.summary.time };
  });
}

const leg = z.object({
  summary: z.object({ length: z.number().nonnegative() }),
  shape: z.string(),
  elevation: z.array(z.number().nullable()).catch([]),
  elevation_interval: z.number().positive().optional().catch(undefined),
});

// Native Valhalla JSON encodes latitude first, as signed deltas in millionths of a degree.
function decodeShape(shape: string): [number, number][] {
  let index = 0;
  function delta() {
    let value = 0;
    for (let shift = 0; shift <= 30 && index < shape.length; shift += 5) {
      const chunk = shape.charCodeAt(index++) - 63;
      if (chunk < 0 || chunk > 63) break;
      value += (chunk & 31) * 2 ** shift;
      if (chunk < 32) return value % 2 ? -(value + 1) / 2 : value / 2;
    }
    throw new Error('Invalid polyline');
  }
  let lat = 0;
  let lon = 0;
  const coordinates: [number, number][] = [];
  while (index < shape.length) {
    lat += delta();
    lon += delta();
    if (Math.abs(lat) > 90e6 || Math.abs(lon) > 180e6) throw new Error('Invalid route coordinate');
    coordinates.push([lon / 1e6, lat / 1e6]);
  }
  if (coordinates.length < 2) throw new Error('Empty route leg');
  return coordinates;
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
