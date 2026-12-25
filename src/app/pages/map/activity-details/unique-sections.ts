import { translate } from '@jsverse/transloco';
import { bearing } from '@turf/bearing';
import { destination } from '@turf/destination';
import { distance } from '@turf/distance';
import { geojsonRbush } from '@turf/geojson-rbush';
import { segmentEach } from '@turf/meta';
import { pointToLineDistance } from '@turf/point-to-line-distance';
import type { BBox, Feature, MultiLineString, Point, Position } from 'geojson';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import type { ActivityRoute } from '../../../../shared/types/activity-route';

const meters = { units: 'meters' } as const;
const gpsToleranceInMeter = 25;
const sampleLength = 10;
const minSection = 30;
const maxAngle = 35;

type Sample = Feature<Point, { start: Position; end: Position; length: number; heading: number; shared: boolean }>;

// The simplified preview can deviate by another 10 m. Use a square large enough
// for both tolerances. The diagonal from its centre to a corner is √2 times the radius.
function searchBounds(point: Point): BBox {
  const diagonal = (gpsToleranceInMeter + 10) * Math.SQRT2;
  const [west, south] = destination(point, diagonal, -135, meters).geometry.coordinates;
  const [east, north] = destination(point, diagonal, 45, meters).geometry.coordinates;
  // At ±180° a single longitude interval cannot cover both sides of the date line.
  // Let Turf check the exact distance for all candidates in this narrow latitude band.
  if (west < -180 || east > 180) return [-180, south, 180, north];
  return [west, south, east, north];
}

// Split long gaps between GPS readings so a partial overlap doesn't colour the entire edge.
function sampleTrack(route: MultiLineString) {
  const lines = route.coordinates.map((): Sample[] => []);
  segmentEach(route, (edge, _, lineIndex) => {
    if (!edge) return;
    const [from, to] = edge.geometry.coordinates;
    const length = distance(from, to, meters);
    if (!length) return;
    const heading = bearing(from, to);
    const count = Math.ceil(length / sampleLength);
    const step = length / count;
    let start = from;
    for (let i = 1; i <= count; i++) {
      const end = i === count ? to : destination(from, i * step, heading, meters).geometry.coordinates;
      // Test the midpoint, but keep both endpoints to draw the highlighted line.
      const sample = destination(from, (i - 0.5) * step, heading, {
        ...meters,
        properties: { start, end, length: step, heading, shared: false },
      });
      sample.bbox = searchBounds(sample.geometry);
      lines[lineIndex ?? 0].push(sample);
      start = end;
    }
  });
  return lines;
}

// Opposite travel counts as the same path (180°). A crossing near 90° does not.
function directionsMatch(a: number, b: number) {
  const angle = Math.abs(a - b) % 180;
  return Math.min(angle, 180 - angle) <= maxAngle;
}

// Join adjacent unmatched samples within one recording leg. Ignore short GPS
// outliers, but keep a completely unique leg even when it is shorter than 30 m.
function collectSections(line: Sample[]) {
  const sections: { points: Position[]; length: number }[] = [];
  let points: Position[] = [];
  let length = 0;
  function finish() {
    if (length >= minSection || points.length === line.length + 1) sections.push({ points, length });
    points = [];
    length = 0;
  }
  for (const { properties: sample } of line) {
    if (sample.shared) {
      if (points.length) finish();
      continue;
    }
    if (!points.length) points.push(sample.start);
    points.push(sample.end);
    length += sample.length;
  }
  finish();
  return sections;
}

export async function uniqueSections(
  id: number,
  route: MultiLineString,
  activities: readonly ActivityListItem[],
  load: (id: number) => Promise<ActivityRoute | null>,
  signal: AbortSignal,
): Promise<{ geometry: MultiLineString; percentage: number | null }> {
  const lines = sampleTrack(route);
  const samples = lines.flat();
  const index = geojsonRbush<Point, Sample['properties']>().load(samples);
  let remaining = samples.length;

  // Use the previews already in memory to avoid loading unrelated original tracks.
  function mayOverlap(preview: MultiLineString) {
    let found = false;
    segmentEach(preview, (edge) => {
      if (edge && index.collides(edge)) found = true;
      return !found; // Turf stops iteration on false.
    });
    return found;
  }

  function compare(original: ActivityRoute) {
    segmentEach(original, (edge) => {
      if (!edge) return true;
      const candidates = index.search(edge).features;
      if (!candidates.length) return true;
      const [from, to] = edge.geometry.coordinates;
      if (from[0] === to[0] && from[1] === to[1]) return true;
      const heading = bearing(from, to);
      for (const sample of candidates) {
        if (!directionsMatch(sample.properties.heading, heading)) continue;
        if (pointToLineDistance(sample, edge, meters) > gpsToleranceInMeter) continue;
        // A single match in another activity is enough, regardless of its date.
        sample.properties.shared = true;
        index.remove(sample);
        remaining--;
      }
      return remaining > 0;
    });
  }

  let lastYield = performance.now();
  for (const other of activities) {
    if (!remaining) break;
    if (other.id === id || !other.simplifiedRoute) continue;
    // Keep the detail map interactive and allow switching off mid-comparison.
    if (performance.now() - lastYield > 16) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      lastYield = performance.now();
    }
    signal.throwIfAborted();
    if (!mayOverlap(other.simplifiedRoute)) continue;
    const original = await load(other.id);
    signal.throwIfAborted();
    if (!original) throw new Error(translate('map.couldNotCompareGpsTracks'));
    compare(original);
  }
  // Count only the sections that survived the noise filter and appear on the map.
  const sections = lines.flatMap(collectSections);
  const totalDistance = samples.reduce((sum, sample) => sum + sample.properties.length, 0);
  const uniqueDistance = sections.reduce((sum, section) => sum + section.length, 0);
  return {
    geometry: { type: 'MultiLineString', coordinates: sections.map((section) => section.points) },
    percentage: totalDistance > 0 ? Math.round((100 * uniqueDistance) / totalDistance) : null,
  };
}
