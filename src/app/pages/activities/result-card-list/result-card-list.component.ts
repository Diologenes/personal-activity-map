import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { HlmNumberedPagination } from '@spartan-ng/helm/pagination';
import { AppStore } from '../../../app.store';
import { ResultCardItemComponent } from '../result-card-item/result-card-item.component';

@Component({
  selector: 'app-completed-activities-result-card-list',
  imports: [TranslocoPipe, HlmNumberedPagination, ResultCardItemComponent],
  templateUrl: './result-card-list.component.html',
})
export class ResultCardListComponent {
  readonly #appStore = inject(AppStore);

  protected readonly itemsPerPage = 60;
  protected readonly actionsDisabled = this.#appStore.activityActionsDisabled;
  protected readonly completedActivities = this.#appStore.completedActivities;

  protected readonly pageOffset = computed(() => (this.currentPage() - 1) * this.itemsPerPage);

  protected readonly visibleCompletedActivities = computed(() => {
    const start = this.pageOffset();
    return this.completedActivities().slice(start, start + this.itemsPerPage);
  });

  protected currentPage = linkedSignal<{ totalItems: number; completedImports: number }, number>({
    source: () => ({ totalItems: this.completedActivities().length, completedImports: this.#appStore.completedActivityImports() }),
    computation: ({ totalItems, completedImports }, previous) => {
      if (!previous || previous.source.completedImports !== completedImports) return 1;
      const lastPage = Math.max(1, Math.ceil(totalItems / this.itemsPerPage));
      return Math.min(previous.value, lastPage);
    },
  });
}
