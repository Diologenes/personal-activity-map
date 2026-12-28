import { Directive } from '@angular/core';
import { BrnNavigationMenuList } from '@spartan-ng/brain/navigation-menu';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: 'ul[hlmNavigationMenuList]',
  exportAs: 'hlmNavigationMenuList',
  hostDirectives: [
    {
      directive: BrnNavigationMenuList,
    },
  ],
  host: {
    'data-slot': 'navigation-menu-list',
  },
})
export class HlmNavigationMenuList {
  constructor() {
    classes(() => [
      'group flex flex-wrap list-none items-center gap-y-2 gap-x-2 [&>li>a]:uppercase [&>li>button]:uppercase',
      'max-md:[&_[data-nav-label]]:sr-only [&>li>a]:px-3 [&>li>button]:px-3 max-md:[&>li>*>ng-icon:first-child]:text-lg',
      'data-[orientation=vertical]:flex-col',
    ]);
  }
}
