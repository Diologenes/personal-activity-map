import { ActivityMetricsComponent } from '../../../components/activity-metrics/activity-metrics.component';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, computed, inject, input } from '@angular/core';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardAction, HlmCardContent } from '@spartan-ng/helm/card';
import { HlmToggle } from '@spartan-ng/helm/toggle';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { UpperCasePipe } from '@angular/common';
import type { CompletedActivityListItem } from '../../../../shared/types/completed-activity-list-item';
import { lucideBox, lucideEye, lucideEyeOff, lucideTrash } from '@ng-icons/lucide';
import { CompletedActivityService } from '../../../services/completed-activity.service';
import { toast } from '@spartan-ng/brain/sonner';

@Component({
  selector: 'app-completed-activities-result-card-item',
  imports: [ActivityMetricsComponent, RouterLink, TranslocoPipe, ActivityStartPipe, HlmButton, HlmCard, HlmCardAction, HlmCardContent, HlmToggle, NgIcon, UpperCasePipe],
  host: { class: 'flex flex-1' },
  providers: [provideIcons({ lucideBox, lucideTrash, lucideEyeOff, lucideEye })],
  templateUrl: './result-card-item.component.html',
})
export class ResultCardItemComponent {
  readonly #completedActivityService = inject(CompletedActivityService);

  readonly index = input.required<number>();
  readonly actionsDisabled = input.required<boolean>();
  readonly activity = input.required<CompletedActivityListItem>();

  protected readonly device = computed(() => {
    const { deviceManufacturer, deviceName } = this.activity();
    const manufacturer = deviceManufacturer?.trim();
    const model = deviceName?.trim();
    if (!manufacturer || model?.toLowerCase().startsWith(manufacturer.toLowerCase())) return model || '—';
    const brand = manufacturer[0].toUpperCase() + manufacturer.slice(1);
    return model ? brand + ' ' + model : brand;
  });

  protected deleteCompletedActivity() {
    return this.#completedActivityService.deleteActivities(this.activity().id);
  }

  protected async setCompletedActivityHidden(state: 'on' | 'off') {
    const { id, hideActivity } = this.activity();
    const hidden = state === 'on';
    if (hidden === hideActivity) return;

    await this.#completedActivityService.setCompletedActivityHidden(id, hidden);
    toast.success(hidden ? translate('activities.hiddenFromStatisticsAndMap') : translate('activities.activityIsNowVisible'));
  }
}
