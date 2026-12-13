import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brotliDecompressSync } from 'node:zlib';
import { encodeRoutes } from '../src/main/activities/encode-routes.mts';

function makeRoute(...segments) {
  return {
    type: 'FeatureCollection',
    features: segments.map((coordinates) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates },
      properties: { timestamps: coordinates.map((_, i) => i * 3000) },
    })),
  };
}

function decode(data) {
  return JSON.parse(brotliDecompressSync(data));
}

test('the overview keeps separate segments and the original keeps elevations and timestamps', () => {
  const route = makeRoute(
    [
      [10, 51, 100],
      [10.001, 51, 120],
      [10.002, 51, 90],
    ],
    [
      [11, 52, 200],
      [11.001, 52, 205],
    ],
  );
  const { routeGeoJson, routeGeoJsonSimplified } = encodeRoutes(route);
  assert.deepEqual(decode(routeGeoJson), route);
  assert.deepEqual(decode(routeGeoJsonSimplified), {
    type: 'MultiLineString',
    coordinates: [
      [
        [10, 51],
        [10.002, 51],
      ],
      [
        [11, 52],
        [11.001, 52],
      ],
    ],
  });
});

test('at 60° latitude an eastward deviation of 9 m disappears and one of 11 m remains', () => {
  const start = [0, 60];
  const finish = [0, 60.002];
  const below = [0.000162, 60.001];
  const above = [0.000198, 60.001];
  const route = makeRoute([start, below, finish], [start, above, finish]);
  const { routeGeoJsonSimplified } = encodeRoutes(route);
  assert.deepEqual(decode(routeGeoJsonSimplified).coordinates, [
    [start, finish],
    [start, above, finish],
  ]);
});

test('a loop with identical start and finish keeps its turns', () => {
  const loop = [
    [8, 50],
    [8.001, 50],
    [8.001, 50.001],
    [8, 50.001],
    [8, 50],
  ];
  const { routeGeoJsonSimplified } = encodeRoutes(makeRoute(loop));
  assert.deepEqual(decode(routeGeoJsonSimplified).coordinates, [loop]);
});

test('activities without GPS store neither route', () => {
  const empty = { routeGeoJson: null, routeGeoJsonSimplified: null };
  assert.deepEqual(encodeRoutes(null), empty);
  assert.deepEqual(encodeRoutes(makeRoute()), empty);
});
