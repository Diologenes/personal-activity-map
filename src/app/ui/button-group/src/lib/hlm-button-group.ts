import { Directive, input } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';
import { cva } from 'class-variance-authority';

const buttonGroupVariants = cva(
  "flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-4xl [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: { horizontal: '', vertical: 'flex-col' },
      variant: {
        default: '',
        toggle:
          'gap-1 rounded-xl bg-muted p-1 *:grid *:h-9 *:w-12 *:place-items-center *:rounded-lg *:text-muted-foreground *:transition-colors *:hover:bg-card *:focus-visible:ring-2 *:focus-visible:ring-ring *:disabled:opacity-50 *:aria-pressed:bg-primary *:aria-pressed:text-primary-foreground *:aria-pressed:hover:bg-primary',
      },
    },
    compoundVariants: [
      {
        variant: 'default',
        orientation: 'horizontal',
        class:
          '[&>*:not(:first-child)]:rounded-s-none [&>*:not(:first-child)]:border-s-0 [&>*:not(:last-child)]:rounded-e-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-e-4xl',
      },
      {
        variant: 'default',
        orientation: 'vertical',
        class:
          '[&>*:not(:first-child)]:rounded-t-none [&>*:not(:first-child)]:border-t-0 [&>*:not(:last-child)]:rounded-b-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-b-4xl',
      },
    ],
    defaultVariants: {
      orientation: 'horizontal',
      variant: 'default',
    },
  },
);

@Directive({
  selector: '[hlmButtonGroup],hlm-button-group',
  exportAs: 'hlmButtonGroup',
  host: {
    'data-slot': 'button-group',
    role: 'group',
    '[attr.data-orientation]': 'orientation()',
  },
})
export class HlmButtonGroup {
  constructor() {
    classes(() => buttonGroupVariants({ orientation: this.orientation(), variant: this.variant() }));
  }

  public readonly variant = input<'default' | 'toggle'>('default');
  public readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
}
