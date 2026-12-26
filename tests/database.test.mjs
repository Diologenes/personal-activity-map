import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { openDatabase } from '../src/main/db/open-database.mts';
import * as activities from '../src/main/activities/activities.repository.mts';

function leg(coordinates) {
  return {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates },
    properties: {
      timestamps: coordinates.map((_, i) => 1700000000000 + i * 1000),
      speeds: coordinates.map((_, i) => (i ? 2.5 : null)),
      heartRates: coordinates.map((_, i) => (i ? null : 120)),
    },
  };
}

const activity = { activityName: 'Test', activityType: 'running', importSource: 'garmin', locationName: '', route: null };
const emptySections = { geometry: { type: 'MultiLineString', coordinates: [] }, percentage: null };
const track = (...legs) => ({ ...activity, route: { type: 'FeatureCollection', features: legs.map(leg) } });

const route = {
  type: 'FeatureCollection',
  features: [
    leg([
      [9, 52, 0],
      [9.001, 52],
      [9.002, 52, -4.5],
    ]),
    leg([
      [179.99, 60],
      [-179.999, 60],
      [-179.98, 60],
    ]),
  ],
};

test('PGlite stores tracks, previews and measurements across restarts', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'activity-map-'));
  const migrations = fileURLToPath(new URL('../drizzle', import.meta.url));
  let db = await openDatabase(directory, migrations);
  t.after(async () => {
    await db.$client.close();
    await rm(directory, { recursive: true, force: true });
  });

  const outdoor = { ...activity, garminActivityId: 12000000001, beginTimestamp: 1700000000000, route };
  const indoor = { ...activity, importSource: 'fit-import', fitSha256: 'abc' };
  assert.equal(await activities.insertNewActivities(db, [indoor, outdoor, outdoor, indoor]), 2);
  await db.$client.close();
  db = await openDatabase(directory, migrations);

  const [first, second] = await activities.getActivityList(db);
  assert.equal(first.beginTimestamp, outdoor.beginTimestamp);
  assert.deepEqual(await activities.getExistingGarminActivityIds(db), new Set([outdoor.garminActivityId]));
  assert.equal(await activities.getGarminActivityId(db, first.id), outdoor.garminActivityId);
  assert.deepEqual(await activities.getActivityRoute(db, first.id), route);
  assert.deepEqual(JSON.parse(first.simplifiedRoute), {
    type: 'MultiLineString',
    coordinates: [
      [
        [9, 52],
        [9.002, 52],
      ],
      [
        [179.99, 60],
        [-179.98, 60],
      ],
    ],
  });
  assert.equal(second.simplifiedRoute, null);
  assert.equal(await activities.getActivityRoute(db, second.id), null);

  await t.test('compares full tracks including hidden activities and keeps recording legs separate', async () => {
    const all = await db.transaction(async (tx) => {
      assert.deepEqual(await activities.getUniqueSections(tx, second.id), emptySections);
      return activities.getUniqueSections(tx, first.id);
    });
    assert.equal(all.percentage, 100);
    assert.equal(all.geometry.type, 'MultiLineString');
    assert.equal(all.geometry.coordinates.length, 2);
    // The second leg crosses the date line and should take the short path.
    assert.ok(all.geometry.coordinates[1].every(([lon]) => Math.abs(lon) > 179));

    const reverse = track([
      [9.002, 52.0002],
      [9, 52.0002],
    ]);
    await activities.insertNewActivities(db, [reverse]);
    const other = (await activities.getActivityList(db)).at(-1);
    await activities.setActivityHidden(db, other.id, true);
    assert.equal((await activities.getActivityList(db)).at(-1).hideActivity, true);
    const partial = await activities.getUniqueSections(db, first.id);
    assert.deepEqual(partial.geometry.coordinates, [all.geometry.coordinates[1]]);
    assert.equal(partial.percentage, 92);
    await activities.deleteActivity(db, other.id);
    assert.deepEqual(await activities.getUniqueSections(db, first.id), all);
  });

  await t.test('an interrupted import rolls back and the database remains usable', async () => {
    async function* interrupted() {
      yield { ...activity, garminActivityId: 999 };
      throw new Error('archive unreadable');
    }
    await assert.rejects(activities.insertNewActivities(db, interrupted()), /archive unreadable/);
    assert.deepEqual(await activities.getExistingGarminActivityIds(db), new Set([outdoor.garminActivityId]));
    await activities.deleteActivity(db, first.id);
    assert.equal(await activities.getActivityRoute(db, first.id), null);
    await activities.deleteAllActivities(db);
    assert.deepEqual(await activities.getActivityList(db), []);
  });

  // Equatorial fixtures in metres, away from the rounding boundaries of GPS coordinates.
  const point = (x, y = 0) => [x / 111195.08, y / 111195.08];
  const straight = [point(0), point(198)];
  async function compare(target, ...others) {
    await activities.deleteAllActivities(db);
    await activities.insertNewActivities(db, [target, ...others]);
    const [selected] = await activities.getActivityList(db);
    return activities.getUniqueSections(db, selected.id);
  }

  await t.test('matches either direction within 25 m and excludes tracks farther away', async () => {
    const target = track(straight);
    const shared = { ...emptySections, percentage: 0 };
    assert.deepEqual(await compare(target, track(straight)), shared);
    assert.deepEqual(await compare(target, track([point(198, 24), point(0, 24)])), shared);
    const unrelated = track([point(0, 26), point(198, 26)]);
    assert.equal((await compare(target, unrelated)).percentage, 100);
    assert.deepEqual(await compare(track([point(0), point(0)])), emptySections);
  });

  await t.test('counts the stretch within 25 m of a perpendicular crossing as shared', async () => {
    const crossing = track([point(99, -50), point(99, 50)]);
    const result = await compare(track(straight), crossing);
    assert.equal(result.geometry.coordinates.length, 2);
    const [left, right] = result.geometry.coordinates;
    // The crossing covers x = 74 to 124, within half a sample at each end.
    assert.ok(Math.abs(left.at(-1)[0] * 111195.08 - 74) <= 5);
    assert.ok(Math.abs(right[0][0] * 111195.08 - 124) <= 5);
    assert.ok(result.percentage >= 70 && result.percentage <= 80);
  });

  await t.test('combines overlapping matches from different activities without counting them twice', async () => {
    const first = track([point(0), point(100)]);
    const second = track([point(198), point(90)]);
    assert.deepEqual(await compare(track(straight), first, second), { ...emptySections, percentage: 0 });
  });

  await t.test('indexes the edge after a 64-edge batch without connecting separate legs', async () => {
    const approach = Array.from({ length: 65 }, (_, i) => point(i - 164));
    const target = track(straight);
    const end = point(300);
    // Only the 65th edge spans the target. A recording pause must leave it uncovered.
    assert.deepEqual(await compare(target, track([...approach, end])), { ...emptySections, percentage: 0 });
    assert.equal((await compare(target, track(approach, [end, point(310)]))).percentage, 100);
  });

  await t.test('splits a long GPS gap at midpoint matches and preserves drawing order', async () => {
    const partial = await compare(track(straight), track([point(85), point(115)]));
    assert.equal(partial.geometry.coordinates.length, 2);
    const [left, right] = partial.geometry.coordinates;
    assert.deepEqual(left[0], straight[0]);
    assert.ok(Math.abs(right.at(-1)[0] - straight[1][0]) < 1e-12);

    // The 25 m tolerance covers x = 60 to 140. Midpoint sampling can move
    // each boundary by half a piece (at most 5 m).
    const gapStart = left.at(-1)[0] * 111195.08;
    const gapEnd = right[0][0] * 111195.08;
    assert.ok(Math.abs(gapStart - 60) <= 5);
    assert.ok(Math.abs(gapEnd - 140) <= 5);
    assert.equal(partial.percentage, Math.round(((gapStart + 198 - gapEnd) / 198) * 100));
  });

  await t.test('excludes short remnants from both results but keeps an entirely unique short leg', async () => {
    const short = [point(500), point(513)];
    const result = await compare(track(straight, short), track([point(0), point(155)]));
    assert.equal(result.percentage, 6);
    assert.equal(result.geometry.coordinates.length, 1);
    assert.ok(Math.abs(result.geometry.coordinates[0][0][0] - short[0][0]) < 1e-12);
  });
});
