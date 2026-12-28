import { interpolateElevation, vertexDistances, type Coordinate } from '../../shared/segment-geometry';
import type { SavedAdventure, Segment } from '../../shared/types/planning';

export function gpxFilename(name: string) {
  const base = name
    .replace(/[<>:"/\\|?*\p{Cc}]/gu, '_')
    .trim()
    .replace(/\.gpx$/i, '')
    .replace(/[. ]+$/, '');
  return (base || 'Tour') + '.gpx';
}

// Valhalla samples elevations at fixed distances, independently of the track vertices.
function vertexElevations(segment: Segment) {
  const { samples } = segment;
  if (!samples.length) return [];
  let end = 0;
  return vertexDistances(segment).map((target) => {
    while (end < samples.length && samples[end].distance < target) end++;
    const right = samples[end];
    if (!right || right.distance === target) return right?.elevation;
    const left = samples[end - 1];
    return left ? interpolateElevation(left, right, target) : null;
  });
}

export function planGpx({ name, plan }: SavedAdventure) {
  const title = name
    .replace(/\p{Cc}/gu, ' ')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Personal Activity Map" xmlns="http://www.topografix.com/GPX/1/1">',
    `  <metadata><name>${title}</name></metadata>`,
    `  <trk><name>${title}</name><trkseg>`,
  ];
  let previous: Coordinate | undefined;
  for (const segment of plan.segments) {
    const heights = vertexElevations(segment);
    segment.geometry.coordinates.forEach(([lon, lat], index) => {
      if (index === 0 && previous?.[0] === lon && previous[1] === lat) return;
      const height = heights[index];
      const elevation = height == null ? '' : `<ele>${height.toFixed(2)}</ele>`;
      lines.push(`    <trkpt lat="${lat.toFixed(8)}" lon="${lon.toFixed(8)}">${elevation}</trkpt>`);
    });
    previous = segment.geometry.coordinates.at(-1);
  }
  lines.push('  </trkseg></trk>', '</gpx>', '');
  return lines.join('\n');
}
