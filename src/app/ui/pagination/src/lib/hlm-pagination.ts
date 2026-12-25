import { translate } from '@jsverse/transloco';
import { Directive, input } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: '[hlmPagination],hlm-pagination',
  exportAs: 'hlmPagination',
  host: {
    'data-slot': 'pagination',
    role: 'navigation',
    '[attr.aria-label]': 'ariaLabel()',
  },
})
export class HlmPagination {
  /** The aria-label for the pagination component. */
  public readonly ariaLabel = input<string>(translate('ui.pagination'), { alias: 'aria-label' });

  constructor() {
    classes(() => 'mx-auto flex w-full justify-center');
  }
}
