import { Directive, inject } from '@angular/core';
import { BrnNavigationMenu } from '@spartan-ng/brain/navigation-menu';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: 'nav[hlmNavigationMenu]',
  exportAs: 'hlmNavigationMenu',
  hostDirectives: [
    {
      directive: BrnNavigationMenu,
      inputs: ['value', 'delayDuration', 'skipDelayDuration', 'orientation', 'openOn'],
      outputs: ['valueChange'],
    },
  ],
  host: {
    'data-slot': 'navigation-menu',
  },
})
export class HlmNavigationMenu {
  private readonly menu = inject(BrnNavigationMenu);

  close(): void {
    this.menu.value.set(undefined);
  }

  constructor() {
    classes(() => 'group/navigation-menu relative flex max-w-full items-center py-2 [-webkit-app-region:no-drag]');
  }
}
