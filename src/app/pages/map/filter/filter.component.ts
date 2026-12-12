import { Component, computed, effect, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { disabled, FormField, form } from '@angular/forms/signals';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';
import { HlmSlider } from '@spartan-ng/helm/slider';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import { AppStore } from '../../../app.store';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { defaultMapDesign, mapThemes, type MapDesign, type MapTheme } from '../themes/map-themes';

@Component({
  selector: 'app-filter',
  imports: [FormField, HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue, HlmSlider],
  host: { class: 'border-border bg-background/95 flex shrink-0 flex-col rounded-3xl border p-5 shadow-lg backdrop-blur-md' },
  templateUrl: './filter.component.html',
})
export class FilterComponent {
  readonly filteredActivitiesChange = output<readonly ActivityListItem[]>();
  readonly selectedActivityChange = output<ActivityListItem | null>();
  readonly mapDesignChange = output<MapDesign>();
  protected readonly routeWeights: readonly number[] = [0.5, 1, 2, 3, 4, 6];

  private readonly _appStore = inject(AppStore);
  protected readonly loadingState = this._appStore.activityStatus;

  protected readonly routeWeightLabel = (index: number) => String(this.routeWeights[index]);
  private readonly mapDesign = signal({ theme: defaultMapDesign.theme, routeWeightPosition: [this.routeWeights.indexOf(defaultMapDesign.routeWeight)] });
  protected readonly mapDesignForm = form(this.mapDesign);

  private readonly filterModel = signal({ year: '', activityId: '' });
  private readonly activityField = viewChild.required<ElementRef<HTMLElement>>('activityField');
  private readonly activityStart = new ActivityStartPipe();

  private readonly activityOptions = computed(() =>
    this._appStore.visibleActivities().map((activity) => {
      const { beginTimestamp, locationName } = activity;
      const year = beginTimestamp === null ? null : new Date(beginTimestamp).getFullYear();
      const hasDate = year !== null && !Number.isNaN(year);
      return {
        activity,
        value: String(activity.id),
        year: hasDate ? year : null,
        label: `${this.activityStart.transform(hasDate ? beginTimestamp : null, false)} ${locationName}`,
      };
    }),
  );

  protected readonly availableYears = computed(() => {
    const years = this.activityOptions()
      .map(({ year }) => year)
      .filter((year) => year !== null);
    return [...new Set(years)].sort((a, b) => b - a);
  });

  protected readonly availableVisibleActivities = computed(() => {
    const { year } = this.filterModel();
    const activityOptions = this.activityOptions();
    return year === '' ? activityOptions : activityOptions.filter((activity) => String(activity.year) === year);
  });

  protected readonly selectedActivity = computed(() => {
    const { activityId } = this.filterModel();
    return this.availableVisibleActivities().find(({ value }) => value === activityId);
  });

  private readonly filteredActivities = computed(() => {
    const selectedActivity = this.selectedActivity();
    return selectedActivity ? [selectedActivity.activity] : this.availableVisibleActivities().map(({ activity }) => activity);
  });

  protected readonly activityPlaceholder = computed(() =>
    this.loadingState() === 'ready' && this.availableVisibleActivities().length === 0 ? 'No activities' : 'Select activity',
  );
  protected readonly yearLabel = (year: string) => year || 'All';
  protected readonly activityLabel = (activityId: string) => this.availableVisibleActivities().find(({ value }) => value === activityId)?.label ?? this.activityPlaceholder();
  protected readonly mapThemeOptions = Object.entries(mapThemes).map(([value, { label }]) => ({ value, label }));
  protected readonly mapThemeLabel = (theme: MapTheme) => mapThemes[theme].label;

  protected readonly filterForm = form(this.filterModel, (path) => {
    disabled(path.year, { when: () => this.availableYears().length === 0 });
    disabled(path.activityId, { when: () => this.availableVisibleActivities().length === 0 });
  });

  constructor() {
    effect(() => {
      if (this.filterModel().activityId !== '' && !this.selectedActivity()) {
        this.selectActivity(null);
      }
    });

    effect(() => this.filteredActivitiesChange.emit(this.filteredActivities()));
    effect(() => this.selectedActivityChange.emit(this.selectedActivity()?.activity ?? null));
    effect(() => {
      const { theme, routeWeightPosition } = this.mapDesign();
      this.mapDesignChange.emit({ theme, routeWeight: this.routeWeights[routeWeightPosition[0]] });
    });
  }

  selectActivity(activityId: number | null): void {
    this.filterForm.activityId().value.set(activityId === null ? '' : String(activityId));
  }

  clearActivity(): void {
    this.selectActivity(null);
    this.activityField().nativeElement.querySelector('button')?.focus({ preventScroll: true });
  }
}
