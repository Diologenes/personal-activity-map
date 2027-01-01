import { expect, test } from 'playwright/test';
import { trimDrive } from '../../src/main/valhalla/drive-access.ts';

// Five points along the equator. The matched shape has an extra point on the first road.
const route = { shape: '???C?A?A?A', kilometers: 4.1, seconds: 610 };
const shape = '???A?A?A?A?A';
const edges = [
  { use: 'road', begin_shape_index: 0, end_shape_index: 2, length: 1, end_node: { elapsed_time: 80 } },
  { use: 'service_road', begin_shape_index: 2, end_shape_index: 3, length: 0.3, end_node: { elapsed_time: 120 } },
  { use: 'track', begin_shape_index: 3, end_shape_index: 4, length: 2, end_node: { elapsed_time: 520 } },
  { use: 'road', begin_shape_index: 4, end_shape_index: 5, length: 0.8, end_node: { elapsed_time: 609 } },
];

test('should stop the drive at the first track even if a regular road follows', () => {
  expect(trimDrive(route, { shape, edges })).toEqual({
    coordinates: [
      [0, 0],
      [0.000001, 0],
      [0.000002, 0],
      [0.000003, 0],
    ],
    truncated: true,
    kilometers: 1.3,
    seconds: 120,
  });
});

test('should retain the original geometry and totals for a suitable drive', () => {
  const roads = edges.map((edge) => ({ ...edge, use: 'road' }));
  expect(trimDrive(route, { shape, edges: roads })).toEqual({
    coordinates: [
      [0, 0],
      [0.000002, 0],
      [0.000003, 0],
      [0.000004, 0],
      [0.000005, 0],
    ],
    truncated: false,
    kilometers: route.kilometers,
    seconds: route.seconds,
  });
});

test('should distinguish an unsuitable first edge from an incomplete trace', () => {
  expect(trimDrive(route, { shape, edges: [{ ...edges[0], use: 'track' }, ...edges.slice(1)] })).toBe('unreachable');
  expect(trimDrive(route, { shape, edges: edges.slice(0, 2) })).toBe('failed');
});
