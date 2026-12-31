import { computed, DestroyRef, inject, signal } from '@angular/core';
import { translate } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import type { PlannedActivityPlan, Profile, Segment, Waypoint } from '../../../shared/types/planning';
import { splitSegment, type RouteHit } from './map/segment-split';
import { withinLimit, type PlanAction } from './map/waypoint-radius';

type RouteSnapshot = Pick<PlannedActivityPlan, 'points' | 'segments'>;

function sameSegment(a: Segment, b: Segment): boolean {
  if (a === b) return true;
  return (
    a.profile === b.profile &&
    a.ferryRanges?.length === b.ferryRanges?.length &&
    (a.ferryRanges ?? []).every(([from, to], i) => from === b.ferryRanges?.[i][0] && to === b.ferryRanges?.[i][1]) &&
    a.distance === b.distance &&
    a.geometry.coordinates.length === b.geometry.coordinates.length &&
    a.samples.length === b.samples.length &&
    a.geometry.coordinates.every(([lon, lat], i) => lon === b.geometry.coordinates[i][0] && lat === b.geometry.coordinates[i][1]) &&
    a.samples.every(({ distance, elevation }, i) => distance === b.samples[i].distance && elevation === b.samples[i].elevation)
  );
}

function samePoint(a: Waypoint | undefined, b: Waypoint) {
  return !!a && a.lat === b.lat && a.lon === b.lon;
}

function waypoint([lon, lat]: number[]): Waypoint {
  return { lon, lat };
}

export class RouteEditor {
  readonly #destroyRef = inject(DestroyRef);
  readonly #busy = signal(false);
  readonly busy = this.#busy.asReadonly();
  readonly profile = signal<Profile>('bicycle');

  // Edits replace arrays, so snapshots share unchanged segments and geometry.
  readonly #history: RouteSnapshot[] = [];
  readonly #position = signal(0);
  readonly #current = computed(() => this.#history[this.#position()]);
  readonly points = computed(() => this.#current().points);
  readonly segments = computed(() => this.#current().segments);
  readonly canUndo = computed(() => this.#position() > 0);
  readonly canRedo = computed(() => this.#position() < this.#history.length - 1);

  // The closing leg points back to the first marker without duplicating it.
  readonly roundTrip = computed(() => this.points().length >= 2 && this.segments().length === this.points().length);
  readonly returnLeg = computed(() => {
    const points = this.points();
    if (points.length < 2 || this.roundTrip()) return null;
    const back = [points[points.length - 1], points[0]];
    return withinLimit(back, 'close') ? back : null;
  });

  constructor(plan?: PlannedActivityPlan, start?: Waypoint) {
    this.#history.push(plan ?? { points: [], segments: [] });
    if (plan) this.profile.set(plan.profile);
    else if (start) this.#commit([start], []);
  }

  hasChanges(plan?: PlannedActivityPlan): boolean {
    const { points, segments } = this.#current();
    if (!plan) return points.length > 0;
    if (plan.profile !== this.profile()) return true;
    if (plan.points === points && plan.segments === segments) return false;
    return (
      plan.points.length !== points.length ||
      plan.segments.length !== segments.length ||
      points.some((point, i) => !samePoint(point, plan.points[i])) ||
      segments.some((segment, i) => !sameSegment(segment, plan.segments[i]))
    );
  }

  #validateDistance(locations: Waypoint[], action: PlanAction): boolean {
    if (withinLimit(locations, action)) return true;
    toast.warning(translate('plan.tooFar.' + action), { id: 'plan-distance' });
    return false;
  }

  async toggleRoundTrip(enabled: boolean) {
    if (this.busy() || enabled === this.roundTrip()) return;
    if (!enabled) {
      this.#commit(this.points(), this.segments().slice(0, -1));
      return;
    }
    const back = this.returnLeg();
    if (!back) return;
    const result = await this.#route(back);
    if (result) this.#commit(this.points(), [...this.segments(), result[0]]);
  }

  append(point: Waypoint) {
    return this.#editPoint(point, this.points().length, 'add');
  }

  insert(point: Waypoint, index: number) {
    return this.#editPoint(point, index, index === 0 ? 'prepend' : 'insert');
  }

  move(point: Waypoint, index: number) {
    return this.#editPoint(point, index, 'move');
  }

  async #editPoint(point: Waypoint, index: number, action: 'add' | 'prepend' | 'insert' | 'move') {
    if (this.busy()) return;
    const points = [...this.points()];
    if (action === 'move') {
      if (samePoint(points[index], point)) return;
      points[index] = point;
    } else {
      points.splice(index, 0, point);
    }
    if (points.length === 1) {
      this.#commit(points, []);
      return;
    }

    // Only the two legs adjacent to the edit can change. A loop wraps at the start.
    const closed = this.roundTrip();
    const previous = points[index - 1] ?? (closed ? points.at(-1) : undefined);
    const next = points[index + 1] ?? (closed ? points[0] : undefined);
    if (samePoint(previous, point) || samePoint(next, point)) return;
    const locations = [previous, point, next].filter((p): p is Waypoint => !!p);
    if (!this.#validateDistance(locations, action)) return;
    const result = await this.#route(locations);
    if (!result) return;

    // Snap the edited waypoint and, on the very first leg, the provisional start.
    const coordinates = result[0].geometry.coordinates;
    if (!this.segments().length && previous) {
      points[0] = waypoint(coordinates[0]);
      locations[0] = points[0];
    }
    points[index] = waypoint(coordinates[previous ? coordinates.length - 1 : 0]);
    locations[previous ? 1 : 0] = points[index];
    if (locations.some((location, i) => samePoint(locations[i - 1], location))) {
      toast.warning(translate('plan.failed'));
      return;
    }
    if (!this.#validateDistance(locations, action)) return;

    const segments = [...this.segments()];
    if (closed && index === 0) {
      segments[segments.length - 1] = result[0];
      segments[0] = result[1];
    } else {
      const replaced = action === 'move' ? result.length : action === 'insert' ? 1 : 0;
      segments.splice(Math.max(0, index - 1), replaced, ...result);
    }
    this.#commit(points, segments);
  }

  #startHere(index: number, points: Waypoint[], segments: Segment[]) {
    if (!this.roundTrip()) {
      this.#commit(points.slice(index), segments.slice(index));
      return;
    }
    // Each leg starts at the waypoint with the same index, including the return leg.
    this.#commit([...points.slice(index), ...points.slice(0, index)], [...segments.slice(index), ...segments.slice(0, index)]);
  }

  splitAt(hit: RouteHit, startHere = false) {
    if (this.busy()) return;
    const points = [...this.points()];
    const segments = [...this.segments()];
    const { index } = hit;
    const split = splitSegment(segments[index], hit);
    if (!split) return;
    if (!startHere && !this.#validateDistance([points[index], split.point, points[index + 1] ?? points[0]], 'insert')) return;
    points.splice(index + 1, 0, split.point);
    segments.splice(index, 1, split.first, split.second);
    if (startHere) this.#startHere(index + 1, points, segments);
    else this.#commit(points, segments);
  }

  async deletePoint(index: number) {
    if (this.busy()) return;
    const points = [...this.points()];
    const segments = [...this.segments()];
    points.splice(index, 1);
    if (points.length < 2) return this.#commit(points, []);
    if (!this.roundTrip() && (index === 0 || index === points.length)) {
      segments.splice(index === 0 ? 0 : index - 1, 1);
    } else {
      const previous = (index + points.length - 1) % points.length;
      const neighbors = [points[previous], points[index % points.length]];
      if (!this.#validateDistance(neighbors, 'delete')) return;
      const result = await this.#route(neighbors);
      if (!result) return;
      segments.splice(index, 1);
      segments[previous] = result[0];
    }
    this.#commit(points, segments);
  }

  reverseRoute(): void {
    if (this.busy() || !this.segments().length) return;
    const points = this.points();
    // Keeping the start of a two-point loop would leave the waypoint order unchanged.
    const swapLoopStart = this.roundTrip() && points.length === 2;
    const reversed = this.roundTrip() && !swapLoopStart ? [points[0], ...points.slice(1).reverse()] : points.slice().reverse();
    const legs = swapLoopStart ? this.segments() : this.segments().slice().reverse();
    const segments = legs.map((segment): Segment => ({
      ...segment,
      samples: segment.samples
        .slice()
        .reverse()
        .map((sample) => ({ ...sample, distance: segment.distance - sample.distance })),
      ferryRanges: segment.ferryRanges?.map(([from, to]) => [segment.geometry.coordinates.length - 1 - to, segment.geometry.coordinates.length - 1 - from]),
      geometry: { ...segment.geometry, coordinates: segment.geometry.coordinates.slice().reverse() },
    }));
    this.#commit(reversed, segments);
    toast.info(translate('plan.reversed'), { id: 'plan-reversed', duration: 8000 });
  }

  async #route(locations: Waypoint[]): Promise<Segment[] | undefined> {
    this.#busy.set(true);
    try {
      const result = await window.desktopApi.planning.route(this.profile(), locations);
      if (this.#destroyRef.destroyed) return;
      if (typeof result === 'string') {
        if (result === 'limited') toast.warning(translate('plan.limited'));
        else toast.error(translate('plan.' + result));
        return;
      }
      return result;
    } catch {
      if (!this.#destroyRef.destroyed) toast.error(translate('plan.failed'));
      return undefined;
    } finally {
      this.#busy.set(false);
    }
  }

  clearRoute(): void {
    if (!this.busy() && this.points().length) this.#commit([], []);
  }

  selectProfile(profile: Profile | Profile[] | null | undefined): void {
    if (this.busy() || !profile || Array.isArray(profile)) return;
    this.profile.set(profile);
  }

  #commit(points: Waypoint[], segments: Segment[]): void {
    const next = this.#position() + 1;
    this.#history.length = next;
    this.#history.push({ points, segments });
    this.#position.set(next);
  }

  step(direction: -1 | 1): void {
    if (this.busy()) return;
    const next = this.#position() + direction;
    if (this.#history[next]) this.#position.set(next);
  }
}
