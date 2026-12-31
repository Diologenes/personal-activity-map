import { Decoder, Profile, Stream, type EventMesg, type RecordMesg } from '@garmin/fitsdk';
import type { NewCompletedActivity } from './completed-activities.repository.mts';
import { ActivityFileError } from './activity-file-error.ts';
import { RouteBuilder, toPosition } from './route-builder.ts';

const DEGREES_PER_SEMICIRCLE = 180 / 2 ** 31;

const sumFitValues = (values: (number | undefined)[]): number | null => {
  if (!values.length) return null;
  let total = 0;
  for (const value of values) {
    if (value === undefined) return null;
    total += value;
  }
  return total;
};

export const readFitActivity = (data: Buffer) => {
  const decoder = new Decoder(Stream.fromBuffer(data));
  if (!decoder.isFIT()) throw new Error('Invalid FIT file.');

  const route = new RouteBuilder();
  let firstRecordTimestamp: number | null = null;

  const { errors, messages } = decoder.read({
    mergeHeartRates: false,
    // The SDK's component expansion can overwrite an explicit enhancedAltitude with altitude.
    expandComponents: false,
    mesgListener: (messageNumber, message) => {
      if (messageNumber === Profile.MesgNum['RECORD']) {
        const record = message as RecordMesg;
        const time = record.timestamp instanceof Date ? record.timestamp.getTime() : NaN;
        const timestamp = Number.isFinite(time) ? time : null;
        firstRecordTimestamp ??= timestamp;

        const { positionLong, positionLat, enhancedAltitude, altitude } = record;
        if (typeof positionLong !== 'number' || typeof positionLat !== 'number') return;
        const elevation = Number.isFinite(enhancedAltitude) ? enhancedAltitude : altitude;
        const position = toPosition(positionLong * DEGREES_PER_SEMICIRCLE, positionLat * DEGREES_PER_SEMICIRCLE, elevation);
        if (position) route.addPoint(position, timestamp, record.enhancedSpeed ?? record.speed, record.heartRate);
      }

      if (messageNumber === Profile.MesgNum['EVENT']) {
        const { event, eventType } = message as EventMesg;
        if (event === 'timer' && eventType === 'start') route.finishSegment();
      }
    },
  });

  if (errors.length > 0) throw errors[0];
  route.finishSegment();
  const file = messages.fileIdMesgs?.[0];
  const creator = messages.deviceInfoMesgs?.find(({ deviceIndex }) => deviceIndex === 'creator');
  const manufacturer = file?.manufacturer ?? creator?.manufacturer;
  const model = file?.productName || creator?.productName || file?.garminProduct || creator?.garminProduct;
  const device = {
    deviceManufacturer: manufacturer == null ? null : String(manufacturer),
    deviceName: model ? String(model) : null,
  };
  return { features: route.features, device, sessions: messages.sessionMesgs ?? [], firstRecordTimestamp };
};

// A Garmin archive can contain several FIT files for a single activity.
export function summarizeFitFiles(files: ReturnType<typeof readFitActivity>[]) {
  const features = files.flatMap((file) => file.features);
  const route: NewCompletedActivity['route'] = features.length ? { type: 'FeatureCollection', features } : null;
  const sessions = files.flatMap((file) => file.sessions);
  const speeds = sessions.map((s) => s.enhancedMaxSpeed ?? s.maxSpeed).filter((v) => v !== undefined);
  const pulses = sessions.map((s) => s.maxHeartRate).filter((v) => v !== undefined);
  let beats = 0;
  let seconds = 0;
  for (const session of sessions) {
    const duration = session.totalTimerTime ?? session.totalElapsedTime;
    if (session.avgHeartRate !== undefined && duration && duration > 0) {
      beats += session.avgHeartRate * duration;
      seconds += duration;
    }
  }
  return {
    ...files[0]?.device,
    route,
    elevationGain: sumFitValues(sessions.map(({ totalAscent }) => totalAscent)),
    maxSpeed: speeds.length ? Math.max(...speeds) : null,
    maxHeartRate: pulses.length ? Math.max(...pulses) : null,
    avgHeartRate: sessions.length === 1 ? (sessions[0].avgHeartRate ?? null) : seconds ? Math.round(beats / seconds) : null,
  };
}

export const readFitFile = (data: Buffer): NewCompletedActivity => {
  let fit: ReturnType<typeof readFitActivity>;
  try {
    fit = readFitActivity(data);
  } catch {
    throw new ActivityFileError('invalid-fit');
  }
  const { sessions, firstRecordTimestamp } = fit;
  if (sessions.length === 0) throw new ActivityFileError('missing-session');

  const startTimes = sessions.flatMap(({ startTime }) => (startTime instanceof Date && Number.isFinite(startTime.getTime()) ? [startTime.getTime()] : []));
  const beginTimestamp = startTimes.length > 0 ? Math.min(...startTimes) : firstRecordTimestamp;
  const sport: unknown = sessions[0].sport;
  const activityType = sessions.length > 1 ? 'multisport' : typeof sport === 'string' ? sport : 'unknown';
  const sportLabel = activityType.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^[a-z]/, (letter) => letter.toUpperCase());

  return {
    ...summarizeFitFiles([fit]),
    importSource: 'fit-import',
    activityName: `Fit Import (${sportLabel})`,
    activityType,
    locationName: '',
    beginTimestamp,
    distance: sumFitValues(sessions.map(({ totalDistance }) => totalDistance)),
    duration: sumFitValues(sessions.map(({ totalElapsedTime, totalTimerTime }) => totalElapsedTime ?? totalTimerTime)),
    movingDuration: sumFitValues(sessions.map(({ totalMovingTime }) => totalMovingTime)),
    calories: sumFitValues(sessions.map(({ totalCalories }) => totalCalories)),
    averageSpeed: sessions.length === 1 ? (sessions[0].enhancedAvgSpeed ?? sessions[0].avgSpeed) : null,
    avgElevation: sessions.length === 1 ? (sessions[0].enhancedAvgAltitude ?? sessions[0].avgAltitude) : null,
  };
};
