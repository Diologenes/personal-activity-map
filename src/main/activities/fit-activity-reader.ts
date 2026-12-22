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
  let coordinates: Position[] = [];
  let timestamps: (number | null)[] = [];
  const finishSegment = () => {
    if (coordinates.length >= 2) {
      features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: { timestamps } });
    }
    coordinates = [];
    timestamps = [];
  };

  const { errors, messages } = decoder.read({
    mergeHeartRates: false,
    // The SDK's component expansion can overwrite an explicit enhancedAltitude with altitude.
    expandComponents: false,
    mesgListener: (messageNumber, message) => {
      if (messageNumber === Profile.MesgNum['RECORD']) {
        const record = message as RecordMesg;
        const position = toPosition(record);
        if (!position) return;

        const timestamp = record.timestamp instanceof Date ? record.timestamp.getTime() : NaN;
        coordinates.push(position);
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
  return { features, sessions: messages.sessionMesgs ?? [], firstRecordTime: messages.recordMesgs?.[0]?.timestamp };
};
