import type { MultiLineString, Position } from 'geojson';
import { Marker, type Map } from 'maplibre-gl';

export type EndpointElements = { start: HTMLElement; finish: HTMLElement };

function endpointLabel(map: Map, [lng, lat]: Position, element: HTMLElement, left: boolean): Marker {
  return new Marker({ element, offset: [left ? -20 : 20, 0] }).setLngLat([lng, lat]).addTo(map);
}

export function addRouteEndpointLabels(map: Map, route: MultiLineString, elements: EndpointElements): Marker[] {
  let start: Position | undefined;
  let finish: Position | undefined;
  for (const segment of route.coordinates) {
    if (!segment.length) continue;
    start ??= segment[0];
    finish = segment.at(-1);
  }
  if (!start || !finish) return [];

  // Outward-facing labels stay readable when the start and finish are close together.
  const startOnLeft = start[0] <= finish[0];
  return [endpointLabel(map, start, elements.start, startOnLeft), endpointLabel(map, finish, elements.finish, !startOnLeft)];
}
