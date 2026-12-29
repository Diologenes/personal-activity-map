import { z } from 'zod';
import type { Drive } from '../../shared/types/planning';
import { decodeShape } from './decode-shape.ts';

const unsuitableUses = new Set(['track', 'cycleway', 'mountain_bike', 'footway', 'sidewalk', 'pedestrian', 'path', 'steps', 'bridleway']);

const edgeSchema = z.object({
  use: z.string().min(1),
  begin_shape_index: z.number().int().nonnegative(),
  end_shape_index: z.number().int().nonnegative(),
  length: z.number().nonnegative(),
  end_node: z.object({ elapsed_time: z.number().nonnegative() }),
});

const traceSchema = z.object({
  shape: z.string(),
  edges: z.array(edgeSchema).min(1),
});

export function driveAccessRequest(shape: string) {
  return {
    encoded_polyline: shape,
    shape_match: 'edge_walk',
    costing: 'auto',
    units: 'kilometers',
    filters: {
      action: 'include',
      attributes: ['shape', 'edge.use', 'edge.begin_shape_index', 'edge.end_shape_index', 'edge.length', 'node.elapsed_time'],
    },
  };
}

export function trimDrive(route: { shape: string; kilometers: number; seconds: number }, data: unknown): Drive | 'unreachable' | 'failed' {
  const { shape, edges } = traceSchema.parse(data);
  // Edge indices refer to the matched geometry, which can differ from the original route.
  const coordinates = decodeShape(shape);
  let lastIndex = 0;
  let kilometers = 0;
  let seconds = 0;
  for (const edge of edges) {
    const { begin_shape_index: start, end_shape_index: end } = edge;
    if (start !== lastIndex || end < start || end >= coordinates.length) return 'failed';
    if (unsuitableUses.has(edge.use)) {
      if (start === 0) return 'unreachable';
      return { truncated: true, coordinates: coordinates.slice(0, start + 1), kilometers, seconds };
    }
    lastIndex = end;
    kilometers += edge.length;
    seconds = edge.end_node.elapsed_time;
  }

  if (lastIndex !== coordinates.length - 1) return 'failed';
  return { truncated: false, coordinates: decodeShape(route.shape), kilometers: route.kilometers, seconds: route.seconds };
}
