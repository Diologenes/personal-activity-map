import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { translate, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideDownload } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmButtonGroup } from '@spartan-ng/helm/button-group';
import { HlmNumberedPagination } from '@spartan-ng/helm/pagination';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { plannedActivitiesPerPage } from '../../../../shared/types/planning';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import { PageTitleComponent } from '../../../components/page-title/page-title.component';
import { StatusBoxComponent } from '../../../components/status-box/status-box.component';
import { AppStore } from '../../../app.store';
import { SettingsService } from '../../../services/settings.service';
import { PlannedActivityCardComponent } from './planned-activity-card.component';

import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { GpxImportDialogComponent } from './gpx-import-dialog.component';
import { readGpxPlan } from './gpx-plan';

@Component({
  selector: 'app-planned-activities',
  providers: [provideIcons({ lucidePlus, lucideDownload })],
  imports: [
    HlmButton,
    HlmButtonGroup,
    HlmTooltip,
    RouterLink,
    NgIcon,
    TranslocoPipe,
    PageHeaderComponent,
    PageTitleComponent,
    StatusBoxComponent,
    PlannedActivityCardComponent,
    HlmNumberedPagination,
  ],
  templateUrl: './planned-activities.component.html',
})
export class PlannedActivitiesComponent {
  protected readonly isBusy = inject(AppStore).isBusy;
  protected readonly planningEnabled = inject(SettingsService).planningEnabled;
  protected readonly canPlan = computed(() => this.planningEnabled() && !this.isBusy());
  readonly #deleting = signal(false);
  protected readonly actionsDisabled = computed(() => this.isBusy() || this.#deleting());
  protected readonly itemsPerPage = plannedActivitiesPerPage;
  protected readonly currentPage = signal(1);
  protected readonly plans = resource({
    params: () => this.currentPage(),
    loader: ({ params }) => window.desktopApi.planning.list(params),
  });

  readonly #dialogs = inject(HlmDialogService);
  protected readonly importing = signal(false);

  protected openImportDialog() {
    this.#dialogs.open(GpxImportDialogComponent, { showCloseButton: false, closeOnOutsidePointerEvents: false }).closed$.subscribe((file) => {
      if (!this.isBusy() && file instanceof File) void this.importPlan(file);
    });
  }

  private async importPlan(file: File) {
    this.importing.set(true);
    try {
      const { name, creator, track } = await readGpxPlan(file);
      const date = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
      await window.desktopApi.planning.importGpx(name || translate('plan.importName', { date }), track, creator);
      if (this.currentPage() === 1) this.plans.reload();
      else this.currentPage.set(1);
      toast.success(translate('plan.saved'));
    } catch {
      toast.error(translate('plan.importFailed'));
    } finally {
      this.importing.set(false);
    }
  }

  protected async deletePlannedActivity(id: string) {
    if (this.actionsDisabled() || !this.plans.hasValue()) return;
    const page = this.currentPage();
    const lastOnPage = this.plans.value().items.length === 1 && page > 1;
    this.#deleting.set(true);
    try {
      await window.desktopApi.planning.delete(id);
      if (lastOnPage && this.currentPage() === page) this.currentPage.set(page - 1);
      else this.plans.reload();
      toast.success(translate('activities.activityDeleted'));
    } catch {
      toast.error(translate('activities.couldNotDeleteActivity'));
    } finally {
      this.#deleting.set(false);
    }
  }
}
