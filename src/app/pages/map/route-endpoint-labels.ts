import type { FeatureCollection, LineString, Position } from 'geojson';
import { tooltip, type LayerGroup } from 'leaflet';

function findRouteEndpoints(route: FeatureCollection<LineString>) {
  let start: Position | undefined;
  let finish: Position | undefined;

  for (const segment of route.features) {
    const coordinates = segment.geometry.coordinates;
    if (coordinates.length === 0) continue;

    start ??= coordinates[0];
    finish = coordinates.at(-1);
  }

  return start && finish ? { start, finish } : null;
}

function addEndpointLabel(layer: LayerGroup, [longitude, latitude]: Position, content: string, direction: 'left' | 'right'): void {
  const label = tooltip([latitude, longitude], {
    className: 'route-endpoint-label',
    permanent: true,
    opacity: 1,
    direction,
  });

  label.setContent(content);
  label.addTo(layer);
}

export function addRouteEndpointLabels(layer: LayerGroup, route: FeatureCollection<LineString>): void {
  const endpoints = findRouteEndpoints(route);
  if (!endpoints) return;

  // Outward-facing labels stay readable when the start and finish are close together.
  const { start, finish } = endpoints;
  const placeStartLabelOnLeft = start[0] <= finish[0];
  const startLabelDirection = placeStartLabelOnLeft ? 'left' : 'right';
  const finishLabelDirection = placeStartLabelOnLeft ? 'right' : 'left';

  addEndpointLabel(layer, start, 'A', startLabelDirection);
  addEndpointLabel(layer, finish, 'B', finishLabelDirection);
}
