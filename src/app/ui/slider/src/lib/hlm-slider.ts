import { Component, input } from '@angular/core';
import { BrnSlider, BrnSliderImports, injectBrnSlider } from '@spartan-ng/brain/slider';
import { classes } from '@spartan-ng/helm/utils';

@Component({
  selector: 'hlm-slider, brn-slider [hlm]',
  exportAs: 'hlmSlider',
  imports: [BrnSliderImports],
  hostDirectives: [
    {
      directive: BrnSlider,
      inputs: [
        'id',
        'value',
        'disabled',
        'min',
        'max',
        'step',
        'minStepsBetweenThumbs',
        'maxStepsBetweenThumbs',
        'preventStepOverThumb',
        'inverted',
        'orientation',
        'showTicks',
        'maxTicks',
        'tickLabelInterval',
        'formatTick',
        'draggableRange',
        'draggableRangeOnly',
        'aria-label',
        'aria-labelledby',
      ],
      outputs: ['valueChange'],
    },
  ],
  template: `
    <div class="relative flex w-full items-center group-data-vertical:w-auto group-data-vertical:flex-col">
      <div brnSliderTrack class="relative grow overflow-hidden rounded-4xl bg-muted data-horizontal:h-3 data-horizontal:w-full data-vertical:h-full data-vertical:w-3">
        <div class="absolute bg-primary select-none data-draggable-range:cursor-move data-horizontal:h-full data-vertical:w-full" brnSliderRange></div>
      </div>

      @for (i of _slider.thumbIndexes(); track i) {
        <span
          class="absolute block size-4 shrink-0 rounded-4xl border border-primary bg-white shadow-sm ring-ring/50 transition-colors select-none after:absolute after:-inset-2 hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden"
          [attr.aria-valuetext]="valueText()"
          brnSliderThumb></span>
      }
    </div>

    @if (_slider.showTicks()) {
      <div
        class="mt-3 flex w-full items-start justify-between gap-1 px-2 text-xs font-medium text-muted-foreground group-data-horizontal:group-data-inverted:flex-row-reverse group-data-vertical:ms-3 group-data-vertical:mt-0 group-data-vertical:w-auto group-data-vertical:flex-col-reverse group-data-vertical:px-0 group-data-vertical:py-2 group-data-vertical:group-data-inverted:flex-col">
        <div
          *brnSliderTick="let tick; let formattedTick = formattedTick"
          class="group flex w-0 flex-col items-center justify-center gap-2 group-data-vertical:h-0 group-data-vertical:w-auto group-data-vertical:flex-row">
          <div
            class="h-1 w-px bg-muted-foreground/70 group-data-horizontal:group-data-[skip]:h-0.5 group-data-vertical:h-px group-data-vertical:w-1 group-data-vertical:group-data-[skip]:w-0.5"></div>
          <div class="text-center group-data-[skip]:opacity-0">{{ formattedTick }}</div>
        </div>
      </div>
    }
  `,
})
export class HlmSlider {
  readonly valueText = input<string>();
  protected readonly _slider = injectBrnSlider();

  constructor() {
    classes(() => [
      'group flex w-full touch-none flex-col select-none data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-row data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
    ]);
  }
}
