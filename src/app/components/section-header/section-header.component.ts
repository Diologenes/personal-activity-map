import { Component, input } from '@angular/core';

@Component({
  selector: 'app-component-section-header',
  templateUrl: './section-header.component.html',
})
export class SectionHeaderComponent {
  readonly title = input.required<string>();
}
