import { Component } from '@angular/core';

@Component({
  selector: 'app-component-page-header',
  host: {
    class: 'mb-10 flex flex-col items-start justify-between gap-5 border-b border-white/10 pb-6 sm:flex-row sm:items-end',
  },
  template: '<ng-content />',
})
export class PageHeaderComponent {}
