import { z } from 'zod';
import type { Segment } from '../../shared/types/planning';
import { fetchValhalla } from './fetch-request';
import type { ValhallaProvider } from './provider';

export const ELEVATION_INTERVAL_METERS = 30;

const elevationSchema = z.object({
  results: z.array(z.object({ distance: z.number().nonnegative(), elevation: z.number().nullable() })).min(2),
});

function parseElevation(data: unknown, distance: number): Segment['samples'] {
  const { results } = elevationSchema.parse(data);
  // Overpass adjusts the spacing for long routes. Scale its measured distances to the routed leg.
  const length = results[results.length - 1].distance;
  if (!length) return [];
  return results.map((sample) => ({ distance: (sample.distance / length) * distance, elevation: sample.elevation }));
}

export async function fetchElevation(provider: ValhallaProvider, segment: Segment): Promise<Segment['samples']> {
  const path = segment.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
  const body = { path, interval: ELEVATION_INTERVAL_METERS };
  const samples = await fetchValhalla(provider, 'elevation/profile', body, (data) => parseElevation(data, segment.distance));
  return typeof samples === 'string' ? [] : samples;
}
