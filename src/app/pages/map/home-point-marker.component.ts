import { Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMapPin } from '@ng-icons/lucide';

@Component({
  selector: 'app-home-point-marker',
  imports: [NgIcon],
  providers: [provideIcons({ lucideMapPin })],
  host: {
    class: 'pointer-events-none grid size-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm',
    'aria-label': 'HomePoint',
  },
  template: '<ng-icon name="lucideMapPin" size="19" aria-hidden="true" />',
})
export class HomePointMarkerComponent {}
