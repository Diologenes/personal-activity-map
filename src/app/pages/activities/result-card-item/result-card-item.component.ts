import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../../pipes/activity-duration.pipe';
import { PropertyValueComponent } from '../../../components/property-value/property-value.component';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, computed, inject, input } from '@angular/core';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardAction, HlmCardContent } from '@spartan-ng/helm/card';
import { HlmToggle } from '@spartan-ng/helm/toggle';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { UpperCasePipe } from '@angular/common';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import { lucideBox, lucideEye, lucideEyeOff, lucideTrash } from '@ng-icons/lucide';
import { ActivityService } from '../../../services/activity.service';
import { toast } from '@spartan-ng/brain/sonner';

@Component({
  selector: 'app-activities-result-card-item',
  imports: [
    ActivityDistancePipe,
    ActivityDurationPipe,
    PropertyValueComponent,
    RouterLink,
    TranslocoPipe,
    ActivityStartPipe,
    HlmButton,
    HlmCard,
    HlmCardAction,
    HlmCardContent,
    HlmToggle,
    NgIcon,
    UpperCasePipe,
  ],
  host: { class: 'flex flex-1' },
  providers: [provideIcons({ lucideBox, lucideTrash, lucideEyeOff, lucideEye })],
  templateUrl: './result-card-item.component.html',
})
export class ResultCardItemComponent {
  readonly #activityService = inject(ActivityService);

  readonly index = input.required<number>();
  readonly actionsDisabled = input.required<boolean>();
  readonly activity = input.required<ActivityListItem>();

  protected readonly speedFormat = new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  protected readonly round = Math.round;

  protected readonly device = computed(() => {
    const { deviceManufacturer, deviceName } = this.activity();
    const manufacturer = deviceManufacturer?.trim();
    const model = deviceName?.trim();
    if (!manufacturer || model?.toLowerCase().startsWith(manufacturer.toLowerCase())) return model || '—';
    const brand = manufacturer[0].toUpperCase() + manufacturer.slice(1);
    return model ? brand + ' ' + model : brand;
  });

  protected deleteActivity() {
    return this.#activityService.deleteActivities(this.activity().id);
  }

  protected async setActivityHidden(state: 'on' | 'off') {
    const { id, hideActivity } = this.activity();
    const hidden = state === 'on';
    if (hidden === hideActivity) return;

    await this.#activityService.setActivityHidden(id, hidden);
    toast.success(hidden ? translate('activities.hiddenFromStatisticsAndMap') : translate('activities.activityIsNowVisible'));
  }
}
