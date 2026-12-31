import { readFileSync } from 'node:fs';
import { distance as turfDistance } from '@turf/distance';
import type { NewCompletedActivity } from '../src/main/completed-activities/completed-activities.repository.mts';
import type { PlannedActivityPlan } from '../src/shared/types/planning';
import type { CompletedActivityRoute } from '../src/shared/types/completed-activity-route';

type Coordinate = [number, number];
type Track = { type: 'cycling' | 'walking'; legs: Coordinate[][] };
type Plan = { name: string; plan: PlannedActivityPlan };

function readRows<T>(name: string): T[] {
  return readFileSync('e2e-tests/' + name + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
}

function simulate({ type, legs }: Track, index: number): NewCompletedActivity {
  const cycling = type === 'cycling';
  const hour = [7, 17, 9, 18, 6][index % 5];
  const beginTimestamp = Date.UTC(2026, 0, 1 + Math.floor((index * 365) / tracks.length), hour, (index * 17) % 60);
  const pace = cycling ? 5.4 + (index % 8) * 0.27 : 1.28 + (index % 5) * 0.06;
  let distance = 0,
    duration = 0,
    elevationGain = 0;
  const features: CompletedActivityRoute['features'] = legs.map((leg) => {
    const timestamps: number[] = [],
      speeds: number[] = [],
      heartRates: number[] = [];
    const coordinates = leg.map((point, i) => {
      const step = i ? turfDistance(leg[i - 1], point, { units: 'meters' }) : 0;
      distance += step;
      const speed = pace * (1 + 0.12 * Math.sin(distance / 310) + 0.05 * Math.sin(distance / 45));
      duration += step / speed;
      timestamps.push(beginTimestamp + Math.round(duration * 1000));
      speeds.push(speed);
      heartRates.push(Math.round(85 + (cycling ? 52 : 24) * (1 - Math.exp(-duration / 300)) + 40 * (speed / pace - 1) + 4 * Math.sin(distance / 700)));
      return [...point, 65 + 12 * Math.sin(distance / 920 + index) + 3 * Math.sin(distance / 150)];
    });
    for (let i = 1; i < coordinates.length; i++) elevationGain += Math.max(0, coordinates[i][2] - coordinates[i - 1][2]);
    return { type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: { timestamps, speeds, heartRates } };
  });
  const pulse = features.flatMap((feature) => feature.properties.heartRates);
  const time = hour < 12 ? 'Morgen' : 'Abend';
  return {
    activityName: time + (cycling ? 'runde' : 'spaziergang'),
    locationName: '',
    activityType: type,
    importSource: 'fit-import',
    beginTimestamp,
    distance,
    duration,
    movingDuration: duration,
    averageSpeed: distance / duration,
    elevationGain,
    avgHeartRate: Math.round(pulse.reduce<number>((sum, value) => sum + (value ?? 0), 0) / pulse.length),
    maxHeartRate: Math.max(...pulse.map((value) => value ?? 0)),
    calories: Math.round(distance * (cycling ? 0.025 : 0.055)),
    route: { type: 'FeatureCollection', features },
  };
}

const tracks = readRows<Track>('routes');
export const completedActivities = tracks.map(simulate);

// Route sources and attribution are documented in the E2E README.
export const plans = readRows<Plan>('plans');
