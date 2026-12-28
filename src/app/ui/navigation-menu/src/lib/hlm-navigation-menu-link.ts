import { navigationMenuItemClasses } from './navigation-menu-styles';
import { Directive } from '@angular/core';
import { BrnNavigationMenuLink } from '@spartan-ng/brain/navigation-menu';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: 'a[hlmNavigationMenuLink]',
  exportAs: 'hlmNavigationMenuLink',
  hostDirectives: [{ directive: BrnNavigationMenuLink, inputs: ['active'] }],
  host: {
    'data-slot': 'navigation-menu-link',
  },
})
export class HlmNavigationMenuLink {
  constructor() {
    classes(() => [
      navigationMenuItemClasses,
      'has-[small]:grid has-[small]:text-foreground has-[small]:h-auto has-[small]:content-center has-[small]:gap-2 has-[small]:rounded-xl has-[small]:p-4 has-[small]:whitespace-normal [&>span]:uppercase',
      '[&_small]:text-xs [&_small]:font-normal [&_small]:leading-relaxed [&_small]:text-muted-foreground',
      'sm:data-featured:row-span-2 data-featured:justify-items-center data-featured:text-center data-featured:not-hover:not-data-[active=true]:bg-foreground/5 data-featured:[&>ng-icon]:mb-2 data-featured:[&>ng-icon]:text-3xl',
    ]);
  }
}
