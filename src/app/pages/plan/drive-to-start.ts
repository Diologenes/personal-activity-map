import { computed, effect, inject, signal, type Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { LngLat } from 'maplibre-gl';
import { catchError, from, map, of, startWith, switchMap, timer } from 'rxjs';
import type { Drive, DriveParams, PlannedActivity, Waypoint } from '../../../shared/types/planning';
import { SettingsService } from '../../services/settings.service';

const MIN_DRIVE_DISTANCE_METERS = 5_000;
const DRIVE_DELAY_MS = 400;
type DriveState = Drive | 'unreachable' | 'loading' | 'error' | null;

function samePoint(a: Waypoint | undefined, b: Waypoint | undefined) {
  return a?.lat === b?.lat && a?.lon === b?.lon;
}

export function driveToStart(points: Signal<Waypoint[]>, saved: Signal<PlannedActivity | undefined>) {
  const settings = inject(SettingsService);
  const planning = window.desktopApi.planning;
  const start = computed(() => points()[0], { equal: samePoint });
  const request = computed<DriveParams | null>(() => {
    const home = settings.homePoint();
    const target = start();
    if (!home || !target) return null;
    const distance = new LngLat(home.lon, home.lat).distanceTo(new LngLat(target.lon, target.lat));
    if (distance < MIN_DRIVE_DISTANCE_METERS) return null;
    return { home, start: target, provider: settings.routing().provider, preferences: settings.drivePreferences() };
  });

  // Saving the tour and receiving the route can happen in either order.
  const pending = signal<{ params: DriveParams; drive: Drive } | null>(null);
  effect(() => {
    const entry = pending();
    if (!entry || entry.params !== request()) return;
    const activity = saved();
    if (!activity || !samePoint(activity.plan.points[0], entry.params.start)) return;
    pending.set(null);
    void planning.cacheDrive(activity.id, entry.params, entry.drive).catch((error) => console.error('Could not cache drive.', error));
  });

  function loadDrive(params: DriveParams) {
    const id = saved()?.id;
    const cached = id === undefined ? of(null) : from(planning.getCachedDrive(id, params)).pipe(catchError(() => of(null)));
    return cached.pipe(
      switchMap((drive) => {
        if (drive) return of(drive);
        // Debounce only network requests. A new start cancels the previous lookup.
        return timer(DRIVE_DELAY_MS).pipe(
          switchMap(() => planning.drive(params.home, params.start, params.preferences)),
          map((result): DriveState => {
            if (result === 'failed' || result === 'limited') return 'error';
            if (typeof result !== 'string') pending.set({ params, drive: result });
            return result;
          }),
        );
      }),
      startWith('loading' as const),
      catchError(() => of('error' as const)),
    );
  }

  return toSignal(toObservable(request).pipe(switchMap((params) => (params ? loadDrive(params) : of(null)))), { initialValue: null });
}
