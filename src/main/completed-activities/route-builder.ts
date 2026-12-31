import type { Position } from 'geojson';
import type { CompletedActivityRoute, RouteMeasurements } from '../../shared/types/completed-activity-route';

export function validCoordinates(longitude: number, latitude: number) {
  return Math.abs(latitude) <= 90 && longitude >= -180 && longitude < 180;
}

export function toPosition(longitude: number, latitude: number, elevation?: number): Position | null {
  if (!validCoordinates(longitude, latitude)) return null;
  return typeof elevation === 'number' && Number.isFinite(elevation) ? [longitude, latitude, elevation] : [longitude, latitude];
}

// Keep every measurement aligned with its coordinate, including missing readings.
export class RouteBuilder {
  readonly features: CompletedActivityRoute['features'] = [];
  #coordinates: Position[] = [];
  #measurements: RouteMeasurements = { timestamps: [], speeds: [], heartRates: [] };

  addPoint(position: Position, timestamp: number | null, speed: number | null = null, heartRate: number | null = null) {
    this.#coordinates.push(position);
    this.#measurements.timestamps.push(timestamp);
    this.#measurements.speeds.push(speed);
    this.#measurements.heartRates.push(heartRate);
  }

  finishSegment() {
    if (this.#coordinates.length >= 2) {
      this.features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: this.#coordinates }, properties: this.#measurements });
    }
    this.#coordinates = [];
    this.#measurements = { timestamps: [], speeds: [], heartRates: [] };
  }
}
