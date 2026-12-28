import { Component, input } from '@angular/core';

@Component({
  selector: 'app-statistic-card',
  host: { class: 'block min-w-0' },
  template: `
    <div class="h-full rounded-lg bg-muted/50 px-3 py-3 lg:px-4">
      <div class="mb-1 text-xs text-subtle-foreground">{{ label() }}</div>
      <div class="truncate text-sm leading-5 font-semibold tabular-nums sm:text-base lg:text-lg" [title]="value()">{{ value() }}</div>
    </div>
  `,
})
export class StatisticCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
}
