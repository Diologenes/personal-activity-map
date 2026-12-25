import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { HlmNumberedPagination } from '@spartan-ng/helm/pagination';
import { AppStore } from '../../../app.store';
import { ResultCardItemComponent } from '../result-card-item/result-card-item.component';

@Component({
  selector: 'app-activities-result-card-list',
  imports: [TranslocoPipe, HlmNumberedPagination, ResultCardItemComponent],
  templateUrl: './result-card-list.component.html',
})
export class ResultCardListComponent {
  readonly #appStore = inject(AppStore);

  protected readonly itemsPerPage = 100;
  protected readonly actionsDisabled = this.#appStore.activityActionsDisabled;
  protected readonly activities = this.#appStore.activities;

  protected readonly pageOffset = computed(() => (this.currentPage() - 1) * this.itemsPerPage);

  protected readonly visibleActivities = computed(() => {
    const start = this.pageOffset();
    return this.activities().slice(start, start + this.itemsPerPage);
  });

  protected currentPage = linkedSignal<{ totalItems: number; completedImports: number }, number>({
    source: () => ({ totalItems: this.activities().length, completedImports: this.#appStore.completedActivityImports() }),
    computation: ({ totalItems, completedImports }, previous) => {
      if (!previous || previous.source.completedImports !== completedImports) return 1;
      const lastPage = Math.max(1, Math.ceil(totalItems / this.itemsPerPage));
      return Math.min(previous.value, lastPage);
    },
  });
}
