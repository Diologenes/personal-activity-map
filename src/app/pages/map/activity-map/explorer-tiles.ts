import type { FeatureCollection, Polygon } from 'geojson';
import type { CompletedActivityListItem } from '../../../../shared/types/completed-activity-list-item';

// Fixed Web Mercator grid, independent of the current map zoom.
const zoomLevel = 14;
const size = 2 ** zoomLevel;
const maxLatitude = 85.051128;

const xFor = (lng: number) => ((lng + 180) / 360) * size;
const yFor = (lat: number) => {
  const clampedLatitude = Math.max(-maxLatitude, Math.min(maxLatitude, lat));
  const radians = (clampedLatitude * Math.PI) / 180;

  return ((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * size;
};
const longitude = (x: number) => (x / size) * 360 - 180;
const latitude = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI;

// Walk grid crossings in order, including cells between sparse GPS samples.
function visit(tiles: Set<number>, x0: number, y0: number, x1: number, y1: number): void {
  if (Math.abs(x1 - x0) > size / 2) x1 += x1 < x0 ? size : -size;
  let x = Math.floor(x0);
  let y = Math.floor(y0);
  const endX = Math.floor(x1);
  const endY = Math.floor(y1);
  const dx = Math.sign(x1 - x0);
  const dy = Math.sign(y1 - y0);
  while (true) {
    tiles.add(y * size + ((x + size) % size));
    if (x === endX && y === endY) return;
    const tx = x === endX ? Infinity : (x + (dx > 0 ? 1 : 0) - x0) / (x1 - x0);
    const ty = y === endY ? Infinity : (y + (dy > 0 ? 1 : 0) - y0) / (y1 - y0);
    if (tx <= ty) x += dx;
    if (ty <= tx) y += dy;
  }
}

export function explorerTiles(completedActivities: readonly Pick<CompletedActivityListItem, 'simplifiedRoute'>[]): FeatureCollection<Polygon> {
  const tiles = new Set<number>();
  for (const { simplifiedRoute } of completedActivities) {
    for (const leg of simplifiedRoute?.coordinates ?? []) {
      let x = NaN;
      let y = NaN;
      for (const [lng, lat] of leg) {
        const nextX = xFor(lng);
        const nextY = yFor(lat);
        if (Number.isFinite(x + y + nextX + nextY)) visit(tiles, x, y, nextX, nextY);
        x = nextX;
        y = nextY;
      }
    }
  }
  return {
    type: 'FeatureCollection',
    features: Array.from(tiles, (id) => {
      const x = id % size;
      const y = Math.floor(id / size);
      const west = longitude(x),
        east = longitude(x + 1),
        north = latitude(y),
        south = latitude(y + 1);
      return {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [west, north],
              [west, south],
              [east, south],
              [east, north],
              [west, north],
            ],
          ],
        },
      };
    }),
  };
}
