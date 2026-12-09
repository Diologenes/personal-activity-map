import { Decoder, Profile, Stream, type EventMesg, type RecordMesg } from '@garmin/fitsdk';
import type { Feature, LineString, Position } from 'geojson';

const DEGREES_PER_SEMICIRCLE = 180 / 2 ** 31;

const toPosition = ({ positionLat, positionLong }: RecordMesg): Position | null => {
  if (typeof positionLat !== 'number' || typeof positionLong !== 'number') return null;

  const latitude = positionLat * DEGREES_PER_SEMICIRCLE;
  const longitude = positionLong * DEGREES_PER_SEMICIRCLE;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || longitude < -180 || longitude >= 180) return null;

  return [longitude, latitude];
};

export const readFitActivity = (data: Buffer) => {
  const decoder = new Decoder(Stream.fromBuffer(data));
  if (!decoder.isFIT()) throw new Error('Invalid FIT file.');

  const features: Feature<LineString>[] = [];
  let coordinates: Position[] = [];
  const finishSegment = () => {
    if (coordinates.length >= 2) {
      features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: {} });
    }
    coordinates = [];
  };

  const { errors, messages } = decoder.read({
    mergeHeartRates: false,
    mesgListener: (messageNumber, message) => {
      if (messageNumber === Profile.MesgNum['RECORD']) {
        const position = toPosition(message as RecordMesg);
        if (position) coordinates.push(position);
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
