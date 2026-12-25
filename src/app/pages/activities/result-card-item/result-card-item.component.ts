import { RouterLink } from '@angular/router';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, inject, input } from '@angular/core';
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../../pipes/activity-duration.pipe';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardAction, HlmCardContent, HlmCardHeader, HlmCardTitle } from '@spartan-ng/helm/card';
import { HlmToggle } from '@spartan-ng/helm/toggle';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { UpperCasePipe } from '@angular/common';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import { lucideBox, lucideEye, lucideEyeOff, lucideRotateCwClock, lucideRouteArrowRight, lucideTrash } from '@ng-icons/lucide';
import { ActivityService } from '../../../services/activity.service';
import { toast } from '@spartan-ng/brain/sonner';

@Component({
  selector: 'app-activities-result-card-item',
  imports: [
    RouterLink,
    TranslocoPipe,
    ActivityDistancePipe,
    ActivityDurationPipe,
    ActivityStartPipe,
    HlmButton,
    HlmCard,
    HlmCardAction,
    HlmCardContent,
    HlmCardHeader,
    HlmCardTitle,
    HlmToggle,
    NgIcon,
    UpperCasePipe,
  ],
  host: { class: '' },
  providers: [provideIcons({ lucideRouteArrowRight, lucideRotateCwClock, lucideBox, lucideTrash, lucideEyeOff, lucideEye })],
  templateUrl: './result-card-item.component.html',
})
export class ResultCardItemComponent {
  readonly #activityService = inject(ActivityService);

  readonly index = input.required<number>();
  readonly actionsDisabled = input.required<boolean>();
  readonly activity = input.required<ActivityListItem>();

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
