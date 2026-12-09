import { Component, input } from '@angular/core';

@Component({
  selector: 'app-component-page-title',
  templateUrl: './page-title.component.html',
})
export class PageTitleComponent {
  readonly title = input.required<string>();
  readonly description = input<string>('');
}
