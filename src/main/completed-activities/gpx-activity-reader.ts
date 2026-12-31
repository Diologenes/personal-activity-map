import { gpxGen } from '@tmcw/togeojson';
import type { LineString, MultiLineString } from 'geojson';
import { z } from 'zod';
import type { NewCompletedActivity } from './completed-activities.repository.mts';
import { ActivityFileError } from './activity-file-error.ts';
import { parseGpxDocument } from './gpx-document.ts';
import { RouteBuilder } from './route-builder.ts';
import { deriveRouteMetrics } from './route-metrics.ts';

const timestampFormat = z.iso.datetime({ offset: true });
const activityTypes = new Map([
  ['hike', 'hiking'],
  ['walk', 'walking'],
  ['run', 'running'],
  ['bike', 'cycling'],
  ['ride', 'cycling'],
]);

function readTimestamp(value: unknown) {
  if (typeof value !== 'string') return null;
  const time = value.trim();
  return timestampFormat.safeParse(time).success ? Date.parse(time) : null;
}

function addTrack(route: RouteBuilder, geometry: LineString | MultiLineString, readings: Record<string, unknown[]> = {}) {
  // toGeoJSON nests both coordinates and measurements for multi-segment tracks.
  const multi = geometry.type === 'MultiLineString';
  const segments = multi ? geometry.coordinates : [geometry.coordinates];
  for (const [segment, coordinates] of segments.entries()) {
    const values = (key: string): unknown[] => {
      const series = multi ? readings[key]?.[segment] : readings[key];
      return Array.isArray(series) ? series : [];
    };
    const times = values('times');
    const speeds = values('speeds');
    const heart = values('heart');
    for (const [index, position] of coordinates.entries()) {
      const speed = speeds[index];
      const pulse = heart[index];
      const pointSpeed = typeof speed === 'number' && Number.isFinite(speed) && speed >= 0 ? speed : null;
      const heartRate = typeof pulse === 'number' && Number.isFinite(pulse) && pulse > 0 ? pulse : null;
      route.addPoint(position, readTimestamp(times[index]), pointSpeed, heartRate);
    }
    route.finishSegment();
  }
}

export function readGpxFile(data: Buffer, fileName: string): NewCompletedActivity {
  const { document, name: metadataName } = parseGpxDocument(data);
  const route = new RouteBuilder();
  let name: string | undefined;
  let type: string | undefined;

  for (const { geometry, properties } of gpxGen(document)) {
    if (properties?.['_gpxType'] !== 'trk' || (geometry.type !== 'LineString' && geometry.type !== 'MultiLineString')) continue;
    name ??= properties['name']?.trim();
    type ??= properties['type']?.trim().toLowerCase();

    addTrack(route, geometry, properties['coordinateProperties']);
  }

  if (!route.features.length) throw new ActivityFileError('missing-track');
  const metrics = deriveRouteMetrics(route.features);
  if (metrics.beginTimestamp === null) throw new ActivityFileError('missing-track-time');

  return {
    ...metrics,
    importSource: 'gpx-import',
    activityName: name || metadataName || fileName,
    activityType: type ? (activityTypes.get(type) ?? type) : 'unknown',
    locationName: '',
    route: { type: 'FeatureCollection', features: route.features },
  };
}
