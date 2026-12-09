import { Component, computed, input } from '@angular/core';
import { StatusBoxComponent } from '../../../components/status-box/status-box.component';

export type ActivityLoadingState = 'loading' | 'importing' | 'deleting';

@Component({
  selector: 'app-activity-loading-status',
  imports: [StatusBoxComponent],
  templateUrl: './loading-status.component.html',
})
export class LoadingStatusComponent {
  readonly state = input.required<ActivityLoadingState>();

  readonly title = computed(() => {
    switch (this.state()) {
      case 'loading':
        return 'Loading activities';
      case 'importing':
        return 'Importing Garmin activities';
      case 'deleting':
        return 'Deleting activity';
    }
  });

  readonly description = computed(() => (this.state() === 'importing' ? 'This may take a few minutes if you have a lot of activities.' : undefined));
}
