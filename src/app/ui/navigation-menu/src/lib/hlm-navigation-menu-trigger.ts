import { Directive } from '@angular/core';
import { BrnNavigationMenuTrigger } from '@spartan-ng/brain/navigation-menu';
import { classes } from '@spartan-ng/helm/utils';
import { navigationMenuItemClasses } from './navigation-menu-styles';

@Directive({
  selector: 'button[hlmNavigationMenuTrigger]',
  exportAs: 'hlmNavigationMenuTrigger',
  hostDirectives: [{ directive: BrnNavigationMenuTrigger, inputs: ['align'] }],
  host: { 'data-slot': 'navigation-menu-trigger' },
})
export class HlmNavigationMenuTrigger {
  constructor() {
    classes(() => [navigationMenuItemClasses, 'disabled:pointer-events-none disabled:opacity-50']);
  }
}
