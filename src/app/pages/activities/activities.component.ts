import { Component, computed, inject } from '@angular/core';
import { AppStore } from '../../app.store';
import { PageTitleComponent } from '../../components/page-title/page-title.component';
import { ActivityActionsComponent } from './activity-actions/activity-actions.component';
import { ActivityStatisticsComponent } from './activity-statistics/activity-statistics.component';
import { LoadingStatusComponent, type ActivityLoadingState } from './loading-status/loading-status.component';
import { ResultCardListComponent } from './result-card-list/result-card-list.component';
import { StatusBoxComponent } from '../../components/status-box/status-box.component';

@Component({
  selector: 'app-activities',
  imports: [ActivityActionsComponent, ActivityStatisticsComponent, LoadingStatusComponent, PageTitleComponent, ResultCardListComponent, StatusBoxComponent],
  templateUrl: './activities.component.html',
})
export class ActivitiesComponent {
  private readonly _appStore = inject(AppStore);

  protected readonly activityStatus = this._appStore.activityStatus;
  protected readonly activities = this._appStore.activities;
  protected readonly visibleActivities = this._appStore.visibleActivities;

  protected readonly loadingState = computed<ActivityLoadingState | null>(() => {
    const operation = this._appStore.activityOperation();
    if (operation === 'garmin-import' || operation === 'fit-import') return 'importing';
    if (this.activityStatus() === 'loading') return 'loading';
    return operation === 'delete-all' ? 'deleting' : null;
  });
}
