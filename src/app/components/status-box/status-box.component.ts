import { Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePersonEllipse } from '@ng-icons/lucide';
import { HlmSpinner } from '@spartan-ng/helm/spinner';

@Component({
  selector: 'app-component-status-box',
  imports: [NgIcon, HlmSpinner],
  providers: [provideIcons({ lucidePersonEllipse })],

  templateUrl: './status-box.component.html',
})
export class StatusBoxComponent {
  readonly title = input.required<string>();
  readonly description = input<string | undefined>('');
  readonly icon = input.required<'spinner' | 'lucidePersonEllipse'>();
}
