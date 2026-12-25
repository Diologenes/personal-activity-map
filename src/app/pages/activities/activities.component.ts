import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { AppStore } from '../../app.store';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { PageTitleComponent } from '../../components/page-title/page-title.component';
import { ActivityActionsComponent } from './activity-actions/activity-actions.component';
import { ActivityStatisticsComponent } from './activity-statistics/activity-statistics.component';
import { LoadingStatusComponent, type ActivityLoadingState } from './loading-status/loading-status.component';
import { ResultCardListComponent } from './result-card-list/result-card-list.component';
import { StatusBoxComponent } from '../../components/status-box/status-box.component';

@Component({
  selector: 'app-activities',
  imports: [
    TranslocoPipe,
    ActivityActionsComponent,
    ActivityStatisticsComponent,
    LoadingStatusComponent,
    PageHeaderComponent,
    PageTitleComponent,
    ResultCardListComponent,
    StatusBoxComponent,
  ],
  templateUrl: './activities.component.html',
})
export class ActivitiesComponent {
  readonly #appStore = inject(AppStore);

  protected readonly activityStatus = this.#appStore.activityStatus;
  protected readonly activities = this.#appStore.activities;
  protected readonly visibleActivities = this.#appStore.visibleActivities;

  protected readonly loadingState = computed<ActivityLoadingState | null>(() => {
    if (this.#appStore.isImporting()) return 'importing';
    if (this.activityStatus() === 'loading') return 'loading';
    return this.#appStore.activityOperation() === 'delete-all' ? 'deleting' : null;
  });
}
