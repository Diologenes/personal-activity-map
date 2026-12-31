import { distance } from '@turf/distance';
import type { Segment } from '../../../../shared/types/planning';
import { WaypointSchema } from '../../../../shared/schemas/planning.schema';

function children(parent: Element, tag: string) {
  return Array.from(parent.children).filter((child) => child.localName === tag && child.namespaceURI === parent.namespaceURI);
}

function title(parent: Element) {
  return children(parent, 'name')[0]?.textContent?.trim();
}

export async function readGpxPlan(file: File): Promise<{ name?: string; creator: string; track: Segment }> {
  const match = /\.gpx(\.gz)?$/i.exec(file.name);
  if (!match) throw new Error('Expected GPX file');
  const xml = match[1] ? await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).text() : await file.text();

  if (xml.includes('<!DOCTYPE')) throw new Error('Invalid GPX');
  const root = new DOMParser().parseFromString(xml, 'application/xml').documentElement;
  if (root.localName !== 'gpx') throw new Error('Invalid GPX');

  const tracks = children(root, 'trk');
  const routes = children(root, 'rte');
  const trackPoints = tracks.flatMap((track) => children(track, 'trkseg').flatMap((segment) => children(segment, 'trkpt')));
  const points = trackPoints.length ? trackPoints : routes.flatMap((route) => children(route, 'rtept'));
  if (points.length < 2) throw new Error('Missing GPX path');

  const metadata = children(root, 'metadata')[0];
  const name = title(metadata ?? root) || (trackPoints.length ? tracks : routes).map(title).find(Boolean);
  const coordinates: Segment['geometry']['coordinates'] = [];
  const samples: Segment['samples'] = [];
  let meters = 0;
  for (const point of points) {
    const { lon, lat } = WaypointSchema.parse({
      lon: Number(point.getAttribute('lon')?.trim() || NaN),
      lat: Number(point.getAttribute('lat')?.trim() || NaN),
    });
    const previous = coordinates.at(-1);
    if (previous) meters += distance(previous, [lon, lat], { units: 'meters' });
    coordinates.push([lon, lat]);
    const elevation = Number(children(point, 'ele')[0]?.textContent?.trim() || NaN);
    samples.push({ distance: meters, elevation: Number.isFinite(elevation) ? elevation : null });
  }
  return {
    name,
    creator: root.getAttribute('creator')?.trim() || 'GPX',
    track: { profile: 'bicycle', distance: meters, geometry: { type: 'LineString', coordinates }, samples },
  };
}
