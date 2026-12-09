import { Component, inject } from '@angular/core';
import { isActive, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMap, lucidePersonEllipse, lucideSettings } from '@ng-icons/lucide';
import { HlmToaster } from '@spartan-ng/helm/sonner';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NgIcon, HlmToaster],
  providers: [provideIcons({ lucideMap, lucideSettings, lucidePersonEllipse })],
  template: `
    <div class="bg-app-glow flex min-h-screen flex-col bg-fixed">
      <header class="border-border bg-background/25 sticky top-0 z-10 border-b backdrop-blur-lg">
        <div class="flex flex-wrap justify-between gap-x-6 px-4 md:px-8">
          <a routerLink="/" class="flex shrink-0 items-center gap-3 py-4 whitespace-nowrap no-underline">
            <div class="bg-brand ring-primary/25 flex h-9 w-9 items-center justify-center rounded-xl ring-1 ring-inset">
              <ng-icon name="lucideMap" size="21px" class="text-foreground" aria-hidden="true" />
            </div>
            <div class="leading-tight">
              <div class="block text-[13px] font-semibold tracking-[.01em] text-orchid-300 text-shadow-orchid-400/20 text-shadow-[0_0_10px_var(--tw-text-shadow-color)]">Personal Activity Map</div>
              <div class="text-muted-foreground mt-1 block text-[10px] font-medium uppercase tracking-[40%]">FOR GARMIN CONNECT</div>
            </div>
          </a>
          <nav class="main-nav -mb-px flex shrink-0 gap-1">
            @for (link of navigationLinks; track link.path) {
              <a
                [routerLink]="link.path"
                routerLinkActive
                [routerLinkActiveOptions]="{ exact: link.exact }"
                ariaCurrentWhenActive="page"
                class="text-muted-foreground uppercase hover:text-foreground focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:text-primary flex min-h-10 gap-2 items-center border-b-3 border-transparent px-4 text-[12px] tracking-wider font-semibold no-underline transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 max-[600px]:px-3"
              >
                <ng-icon [name]="link.icon" size="14" />
                {{ link.label }}
              </a>
            }
          </nav>
        </div>
      </header>
      <main class="w-full" [class]="isHomeActive() ? 'flex flex-1 flex-col' : 'mx-auto px-4 pb-16 pt-10 md:px-8 md:pt-12'">
        <router-outlet />
      </main>
    </div>
    <hlm-toaster theme="dark" />
  `,
})
export class AppComponent {
  private readonly _router = inject(Router);

  protected readonly navigationLinks = [
    { path: '/', label: 'Map', exact: true, icon: 'lucideMap' },
    { path: '/activities', label: 'Activities', exact: true, icon: 'lucidePersonEllipse' },
    { path: '/settings', label: 'Settings', exact: true, icon: 'lucideSettings' },
  ];
  protected readonly isHomeActive = isActive('/', this._router, { paths: 'exact' });
}
