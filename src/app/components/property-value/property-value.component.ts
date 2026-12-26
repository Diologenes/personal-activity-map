import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'div[appPropertyValue]',
  imports: [TranslocoPipe],
  template: `
    <dt class="text-xs text-muted-foreground">{{ label() | transloco }}</dt>
    <dd class="font-semibold">{{ value() ?? '—' }}</dd>
  `,
})
export class PropertyValueComponent {
  readonly label = input.required<string>({ alias: 'appPropertyValue' });
  readonly value = input.required<string | number | null>();
}
