import type { MultiLineString, Position } from 'geojson';
import { Marker, type Map } from 'maplibre-gl';

function findRouteEndpoints(route: MultiLineString) {
  let start: Position | undefined;
  let finish: Position | undefined;

  for (const coordinates of route.coordinates) {
    if (coordinates.length === 0) continue;

    start ??= coordinates[0];
    finish = coordinates.at(-1);
  }

  return start && finish ? { start, finish } : null;
}

function endpointLabel(map: Map, [lng, lat]: Position, content: string, left: boolean): Marker {
  const element = document.createElement('div');
  element.className = 'route-endpoint-label';
  element.textContent = content;
  return new Marker({ element, offset: [left ? -20 : 20, 0] }).setLngLat([lng, lat]).addTo(map);
}

export function addRouteEndpointLabels(map: Map, route: MultiLineString): Marker[] {
  const endpoints = findRouteEndpoints(route);
  if (!endpoints) return [];

  // Outward-facing labels stay readable when the start and finish are close together.
  const { start, finish } = endpoints;
  const startOnLeft = start[0] <= finish[0];
  return [endpointLabel(map, start, 'A', startOnLeft), endpointLabel(map, finish, 'B', !startOnLeft)];
}
