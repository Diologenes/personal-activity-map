import { Component, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { translate, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmNumberedPagination } from '@spartan-ng/helm/pagination';
import { plannedActivitiesPerPage } from '../../../../shared/types/planning';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import { PageTitleComponent } from '../../../components/page-title/page-title.component';
import { StatusBoxComponent } from '../../../components/status-box/status-box.component';
import { PlannedActivityCardComponent } from './planned-activity-card.component';

@Component({
  selector: 'app-planned-activities',
  providers: [provideIcons({ lucidePlus })],
  imports: [HlmButton, RouterLink, NgIcon, TranslocoPipe, PageHeaderComponent, PageTitleComponent, StatusBoxComponent, PlannedActivityCardComponent, HlmNumberedPagination],
  templateUrl: './planned-activities.component.html',
})
export class PlannedActivitiesComponent {
  protected readonly deleting = signal(false);
  protected readonly itemsPerPage = plannedActivitiesPerPage;
  protected readonly currentPage = signal(1);
  protected readonly plans = resource({
    params: () => this.currentPage(),
    loader: ({ params }) => window.desktopApi.planning.list(params),
  });

  protected async deleteAdventure(id: number) {
    if (this.deleting() || !this.plans.hasValue()) return;
    const page = this.currentPage();
    const lastOnPage = this.plans.value().items.length === 1 && page > 1;
    this.deleting.set(true);
    try {
      await window.desktopApi.planning.delete(id);
      if (lastOnPage && this.currentPage() === page) this.currentPage.set(page - 1);
      else this.plans.reload();
      toast.success(translate('activities.activityDeleted'));
    } catch {
      toast.error(translate('activities.couldNotDeleteActivity'));
    } finally {
      this.deleting.set(false);
    }
  }
}
