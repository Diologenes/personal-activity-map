import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, computed, effect, inject, input, model, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { HlmSlider } from '@spartan-ng/helm/slider';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import { AppStore } from '../../../app.store';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { SettingsService } from '../../../services/settings.service';
import { defaultMapDesign } from '../../../map/map-design';
import { mapThemes } from '../../../map/themes/map-themes';

@Component({
  selector: 'app-filter',
  imports: [TranslocoPipe, HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue, HlmSlider, HlmSwitch],
  host: { class: 'map-sidebar-card' },
  templateUrl: './filter.component.html',
})
export class FilterComponent {
  readonly #mapTheme = inject(SettingsService).mapTheme;
  protected readonly tileColor = computed(() => `var(${mapThemes[this.#mapTheme()].explorerTileColorVariable})`);
  protected readonly tileOpacity = computed(() => `var(${mapThemes[this.#mapTheme()].explorerTileOpacityVariable})`);
  readonly planningEnabled = input.required<boolean>();
  readonly showPlanned = model(false);
  readonly showTiles = model(false);
  readonly tileCount = input(0);
  readonly filteredActivitiesChange = output<readonly ActivityListItem[]>();
  protected readonly routeWeights: readonly number[] = [0.5, 1, 2, 3, 4, 6];

  readonly #router = inject(Router);
  readonly #appStore = inject(AppStore);
  protected readonly loadingState = this.#appStore.activityStatus;

  protected readonly routeWeightLabel = (index: number) => String(this.routeWeights[index]);
  protected readonly routeWeightPosition = signal([this.routeWeights.indexOf(defaultMapDesign.routeWeight)]);
  readonly routeWeight = computed(() => this.routeWeights[this.routeWeightPosition()[0]]);

  protected readonly year = signal('');
  readonly activityId = input.required<string>();
  readonly #activityStart = new ActivityStartPipe();

  readonly #activityOptions = computed(() =>
    this.#appStore.visibleActivities().map((activity) => {
      const { beginTimestamp, locationName, activityName } = activity;
      const year = beginTimestamp === null ? null : new Date(beginTimestamp).getFullYear();
      const hasDate = year !== null && !Number.isNaN(year);
      return {
        activity,
        value: String(activity.id),
        year: hasDate ? year : null,
        label: `${this.#activityStart.transform(hasDate ? beginTimestamp : null, false)} ${locationName.trim() || activityName}`.trimEnd(),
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

  protected readonly activityPlaceholder = computed(() =>
    this.loadingState() === 'ready' && this.availableVisibleActivities().length === 0 ? translate('map.noActivities') : translate('map.selectActivity'),
  );
  protected readonly yearLabel = (year: string) => year || translate('map.all');
  protected readonly activityLabel = (activityId: string) => this.availableVisibleActivities().find(({ value }) => value === activityId)?.label ?? this.activityPlaceholder();

  constructor() {
    effect(() => this.filteredActivitiesChange.emit(this.availableVisibleActivities().map(({ activity }) => activity)));
  }

  protected openActivity(activity: string | null | undefined): void {
    if (!activity) return;

    void this.#router.navigate(['/'], { queryParams: { activity } });
  }
}
