import { Decoder, Profile, Stream, type EventMesg, type RecordMesg } from '@garmin/fitsdk';
import type { Position } from 'geojson';
import type { ActivityRoute } from '../../shared/types/activity-route';

const DEGREES_PER_SEMICIRCLE = 180 / 2 ** 31;

export const sumFitValues = (values: (number | undefined)[]): number | null => {
  if (!values.length) return null;
  let total = 0;
  for (const value of values) {
    if (value === undefined) return null;
    total += value;
  }
  return total;
};

const toPosition = ({ positionLat, positionLong, enhancedAltitude, altitude }: RecordMesg): Position | null => {
  if (typeof positionLat !== 'number' || typeof positionLong !== 'number') return null;

  const latitude = positionLat * DEGREES_PER_SEMICIRCLE;
  const longitude = positionLong * DEGREES_PER_SEMICIRCLE;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || longitude < -180 || longitude >= 180) return null;

  const elevation = Number.isFinite(enhancedAltitude) ? enhancedAltitude : altitude;
  return typeof elevation === 'number' && Number.isFinite(elevation) ? [longitude, latitude, elevation] : [longitude, latitude];
};

export const readFitActivity = (data: Buffer) => {
  const decoder = new Decoder(Stream.fromBuffer(data));
  if (!decoder.isFIT()) throw new Error('Invalid FIT file.');

  const features: ActivityRoute['features'] = [];
  let firstRecordTimestamp: number | null = null;
  let coordinates: Position[] = [];
  let timestamps: (number | null)[] = [];
  let speeds: (number | null)[] = [];
  let heartRates: (number | null)[] = [];
  const finishSegment = () => {
    if (coordinates.length >= 2) {
      features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: { timestamps, speeds, heartRates } });
    }
    coordinates = [];
    timestamps = [];
    speeds = [];
    heartRates = [];
  };

  const { errors, messages } = decoder.read({
    mergeHeartRates: false,
    // The SDK's component expansion can overwrite an explicit enhancedAltitude with altitude.
    expandComponents: false,
    mesgListener: (messageNumber, message) => {
      if (messageNumber === Profile.MesgNum['RECORD']) {
        const record = message as RecordMesg;
        const timestamp = record.timestamp instanceof Date ? record.timestamp.getTime() : NaN;
        if (Number.isFinite(timestamp)) firstRecordTimestamp ??= timestamp;

        const position = toPosition(record);
        if (!position) return;

        coordinates.push(position);
        speeds.push(record.enhancedSpeed ?? record.speed ?? null);
        heartRates.push(record.heartRate ?? null);
        timestamps.push(Number.isFinite(timestamp) ? timestamp : null);
      }

      if (messageNumber === Profile.MesgNum['EVENT']) {
        const { event, eventType } = message as EventMesg;
        if (event === 'timer' && eventType === 'start') finishSegment();
      }
    },
  });

  if (errors.length > 0) throw errors[0];
  finishSegment();
  const file = messages.fileIdMesgs?.[0];
  const creator = messages.deviceInfoMesgs?.find(({ deviceIndex }) => deviceIndex === 'creator');
  const manufacturer = file?.manufacturer ?? creator?.manufacturer;
  const model = file?.productName || creator?.productName || file?.garminProduct || creator?.garminProduct;
  const device = {
    deviceManufacturer: manufacturer == null ? null : String(manufacturer),
    deviceName: model ? String(model) : null,
  };
  return { features, device, sessions: messages.sessionMesgs ?? [], firstRecordTimestamp };
};

export const getFitMetrics = (files: ReturnType<typeof readFitActivity>[]) => {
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
    maxSpeed: speeds.length ? Math.max(...speeds) : null,
    maxHeartRate: pulses.length ? Math.max(...pulses) : null,
    avgHeartRate: sessions.length === 1 ? (sessions[0].avgHeartRate ?? null) : seconds ? Math.round(beats / seconds) : null,
  };
};
