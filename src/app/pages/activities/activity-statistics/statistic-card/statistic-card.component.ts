import { Component, input } from '@angular/core';

@Component({
  selector: 'app-statistic-card',
  host: { class: 'block h-full rounded-lg bg-background/45 px-3 py-3 lg:px-4' },
  template: `
    <div class="mb-1 text-xs text-subtle-foreground">{{ label() }}</div>
    <div class="truncate text-sm leading-5 font-semibold tabular-nums sm:text-base lg:text-lg" [title]="value()">{{ value() }}</div>
  `,
})
export class StatisticCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
}
