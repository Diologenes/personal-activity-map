import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, computed, effect, inject, linkedSignal, output, signal } from '@angular/core';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';
import { HlmSlider } from '@spartan-ng/helm/slider';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import { AppStore } from '../../../app.store';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { defaultMapDesign } from '../themes/map-themes';

@Component({
  selector: 'app-filter',
  imports: [TranslocoPipe, HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue, HlmSlider],
  host: { class: 'border-border bg-background/95 flex shrink-0 flex-col rounded-3xl border p-5 shadow-lg backdrop-blur-md' },
  templateUrl: './filter.component.html',
})
export class FilterComponent {
  readonly filteredActivitiesChange = output<readonly ActivityListItem[]>();
  protected readonly routeWeights: readonly number[] = [0.5, 1, 2, 3, 4, 6];

  readonly #appStore = inject(AppStore);
  protected readonly loadingState = this.#appStore.activityStatus;

  protected readonly routeWeightLabel = (index: number) => String(this.routeWeights[index]);
  protected readonly routeWeightPosition = signal([this.routeWeights.indexOf(defaultMapDesign.routeWeight)]);
  readonly routeWeight = computed(() => this.routeWeights[this.routeWeightPosition()[0]]);

  protected readonly year = signal('');
  protected readonly activityId = linkedSignal({ source: () => this.availableVisibleActivities(), computation: () => '' });
  readonly #activityStart = new ActivityStartPipe();

  readonly #activityOptions = computed(() =>
    this.#appStore.visibleActivities().map((activity) => {
      const { beginTimestamp, locationName } = activity;
      const year = beginTimestamp === null ? null : new Date(beginTimestamp).getFullYear();
      const hasDate = year !== null && !Number.isNaN(year);
      return {
        activity,
        value: String(activity.id),
        year: hasDate ? year : null,
        label: `${this.#activityStart.transform(hasDate ? beginTimestamp : null, false)} ${locationName}`,
      };
    }),
  );

  protected readonly availableYears = computed(() => {
    const years = this.#activityOptions()
      .map(({ year }) => year)
      .filter((year) => year !== null);
    return [...new Set(years)].sort((a, b) => b - a);
  });

  protected readonly availableVisibleActivities = computed(() => {
    const year = this.year();
    const activityOptions = this.#activityOptions();
    return year === '' ? activityOptions : activityOptions.filter((activity) => String(activity.year) === year);
  });

  readonly selectedActivity = computed(() => {
    const id = this.activityId();
    return id ? this.availableVisibleActivities().find(({ value }) => value === id) : undefined;
  });

  protected readonly activityPlaceholder = computed(() =>
    this.loadingState() === 'ready' && this.availableVisibleActivities().length === 0 ? translate('map.noActivities') : translate('map.selectActivity'),
  );
  protected readonly yearLabel = (year: string) => year || translate('map.all');
  protected readonly activityLabel = (activityId: string) => this.availableVisibleActivities().find(({ value }) => value === activityId)?.label ?? this.activityPlaceholder();

  constructor() {
    effect(() => this.filteredActivitiesChange.emit(this.availableVisibleActivities().map(({ activity }) => activity)));
  }

  selectActivity(activityId: number | null): void {
    this.activityId.set(activityId === null ? '' : String(activityId));
  }
}
