import type { Polygon } from 'geojson';
import { LngLat } from 'maplibre-gl';
import type { Waypoint } from '../../../../shared/types/planning';

const MAX_WAYPOINT_METERS = 80_000;
const EARTH_RADIUS_M = 6371008.8;
const radians = Math.PI / 180;

export function canMove(point: LngLat, neighbors: LngLat[]) {
  const meters = neighbors.reduce((sum, neighbor) => sum + point.distanceTo(neighbor), 0);
  return meters <= neighbors.length * MAX_WAYPOINT_METERS;
}

// Sample a circle around one neighbor or a spherical ellipse around two.
export function waypointRadius(first: LngLat, second = first): Polygon | undefined {
  const major = MAX_WAYPOINT_METERS / EARTH_RADIUS_M;
  const focal = first.distanceTo(second) / (2 * EARTH_RADIUS_M);
  if (focal >= major) return undefined;

  const lat1 = first.lat * radians;
  const lat2 = second.lat * radians;
  const delta = (second.lng - first.lng) * radians;
  const x = Math.cos(lat1) + Math.cos(lat2) * Math.cos(delta);
  const y = Math.cos(lat2) * Math.sin(delta);
  const lat = Math.atan2(Math.sin(lat1) + Math.sin(lat2), Math.hypot(x, y));
  const lng = first.lng * radians + Math.atan2(y, x);
  const d = second.lng * radians - lng;
  const axis = Math.atan2(Math.sin(d) * Math.cos(lat2), Math.cos(lat) * Math.sin(lat2) - Math.sin(lat) * Math.cos(lat2) * Math.cos(d));

  // In the tangent plane at the spherical midpoint the axes are tan(a), tan(b).
  // The right triangle at the minor vertex gives cos(a) = cos(b) cos(c).
  const minor = Math.acos(Math.cos(major) / Math.cos(focal));
  const ring = Array.from({ length: 256 }, (_, i) => {
    const t = (-2 * Math.PI * i) / 256;
    const along = Math.tan(major) * Math.cos(t);
    const across = Math.tan(minor) * Math.sin(t);
    const bearing = axis + Math.atan2(across, along);
    const angle = Math.atan(Math.hypot(along, across));
    const latitude = Math.asin(Math.sin(lat) * Math.cos(angle) + Math.cos(lat) * Math.sin(angle) * Math.cos(bearing));
    const longitude = lng + Math.atan2(Math.sin(bearing) * Math.sin(angle) * Math.cos(lat), Math.cos(angle) - Math.sin(lat) * Math.sin(latitude));
    return [longitude / radians, latitude / radians];
  });
  ring.push(ring[0]);
  return { type: 'Polygon', coordinates: [ring] };
}

export type PlanAction = 'close' | 'prepend' | 'add' | 'move' | 'delete' | 'insert';

export function withinLimit(locations: Waypoint[], action: PlanAction): boolean {
  const coords = locations.map(({ lon, lat }) => new LngLat(lon, lat));
  if (action === 'move' && coords.length === 3) return canMove(coords[1], [coords[0], coords[2]]);
  const limit = action === 'delete' || action === 'close' ? 2 * MAX_WAYPOINT_METERS : MAX_WAYPOINT_METERS;
  return coords.slice(1).every((point, i) => point.distanceTo(coords[i]) <= limit);
}
