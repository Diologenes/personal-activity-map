import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { AppStore } from '../../app.store';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { PageTitleComponent } from '../../components/page-title/page-title.component';
import { ActivityActionsComponent } from './activity-actions/activity-actions.component';
import { ActivityStatisticsComponent } from './activity-statistics/activity-statistics.component';
import { LoadingStatusComponent, type CompletedActivityLoadingState } from './loading-status/loading-status.component';
import { ResultCardListComponent } from './result-card-list/result-card-list.component';
import { StatusBoxComponent } from '../../components/status-box/status-box.component';

@Component({
  selector: 'app-completed-activities',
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
  templateUrl: './completed-activities.component.html',
})
export class CompletedActivitiesComponent {
  readonly #appStore = inject(AppStore);

  protected readonly activityStatus = this.#appStore.activityStatus;
  protected readonly completedActivities = this.#appStore.completedActivities;
  protected readonly visibleCompletedActivities = this.#appStore.visibleCompletedActivities;

  protected readonly loadingState = computed<CompletedActivityLoadingState | null>(() => {
    if (this.#appStore.isImporting()) return 'importing';
    if (this.activityStatus() === 'loading') return 'loading';
    return this.#appStore.activityOperation() === 'delete-all' ? 'deleting' : null;
  });
}
