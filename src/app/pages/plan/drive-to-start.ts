import { computed, inject, type Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { LngLat } from 'maplibre-gl';
import { catchError, map, of, startWith, switchMap, timer } from 'rxjs';
import type { Drive, Waypoint } from '../../../shared/types/planning';
import { SettingsService } from '../../services/settings.service';

const MIN_DRIVE_DISTANCE_METERS = 5_000;
const DRIVE_DELAY_MS = 400;
type DriveState = Drive | 'unreachable' | 'loading' | 'error' | null;

export function driveToStart(points: Signal<Waypoint[]>) {
  const settings = inject(SettingsService);
  const start = computed(() => points()[0], { equal: (a, b) => a?.lat === b?.lat && a?.lon === b?.lon });
  const request = computed(() => {
    const home = settings.homePoint();
    const target = start();
    if (!home || !target) return null;
    const distance = new LngLat(home.lon, home.lat).distanceTo(new LngLat(target.lon, target.lat));
    if (distance < MIN_DRIVE_DISTANCE_METERS) return null;
    return { home, target, preferences: settings.drivePreferences() };
  });

  // A new start cancels the debounce and ignores any previous IPC response.
  return toSignal(
    toObservable(request).pipe(
      switchMap((params) => {
        if (!params) return of(null);
        const { home, target, preferences } = params;
        return timer(DRIVE_DELAY_MS).pipe(
          switchMap(() => window.desktopApi.planning.drive(home, target, preferences)),
          map((result): DriveState => (result === 'failed' || result === 'limited' ? 'error' : result)),
          startWith('loading' as const),
          catchError(() => of('error' as const)),
        );
      }),
    ),
    { initialValue: null },
  );
}
