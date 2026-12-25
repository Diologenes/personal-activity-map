import { translateSignal } from '@jsverse/transloco';
import { Component } from '@angular/core';

@Component({
  selector: 'app-import-scanner',
  host: {
    class: 'pointer-events-none absolute inset-x-0 top-0 h-[4px] overflow-hidden drop-shadow-[0_0_4px_var(--primary)] z-10',
    role: 'progressbar',
    '[attr.aria-label]': 'label()',
  },
  template: `
    <div class="relative h-full">
      @for (offset of ['left-0', '-left-full']; track offset) {
        <span
          [class]="offset"
          class="absolute h-full w-full bg-[linear-gradient(90deg,transparent,var(--color-cyan-300)_12%,var(--color-violet-400),var(--color-fuchsia-400),var(--color-orchid-400),var(--color-orange-300),var(--color-yellow-300)_88%,transparent)]"></span>
      }
    </div>
  `,
  styleUrl: './import-scanner.component.css',
})
export class ImportScannerComponent {
  protected readonly label = translateSignal('common.importingActivities');
}
