import { Component, inject } from '@angular/core';
import { isActive, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMap, lucidePersonEllipse, lucideSettings } from '@ng-icons/lucide';
import { HlmToaster } from '@spartan-ng/helm/sonner';
import { AppStore } from './app.store';
import { ImportScannerComponent } from './components/import-scanner/import-scanner.component';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NgIcon, HlmToaster, ImportScannerComponent],
  providers: [provideIcons({ lucideMap, lucideSettings, lucidePersonEllipse })],
  template: `
    <div class="flex min-h-screen flex-col bg-app-glow bg-fixed">
      <header class="sticky top-0 z-10 border-b border-border bg-background/25 backdrop-blur-lg">
        <div class="flex flex-wrap justify-between gap-x-6 px-4 md:px-8">
          <a routerLink="/" class="flex shrink-0 items-center gap-3 py-4 whitespace-nowrap no-underline">
            <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand ring-1 ring-primary/25 ring-inset">
              <ng-icon name="lucideMap" size="21px" class="text-foreground" aria-hidden="true" />
            </div>
            <div class="leading-tight">
              <div
                class="block bg-linear-to-r from-orchid-400 via-orchid-300 to-orange-300 bg-clip-text text-[13px] font-semibold tracking-[.01em] text-transparent uppercase text-shadow-[0_0_10px_var(--tw-text-shadow-color)] text-shadow-orchid-400/20">
                Personal Activity Map
              </div>
              <div class="mt-1 block text-[10px] font-medium tracking-[40%] text-muted-foreground uppercase">FOR GARMIN CONNECT</div>
            </div>
          </a>
          <nav class="main-nav -mb-px flex shrink-0 gap-1">
            @for (link of navigationLinks; track link.path) {
              <a
                [routerLink]="link.path"
                routerLinkActive
                [routerLinkActiveOptions]="{ exact: link.exact }"
                ariaCurrentWhenActive="page"
                class="flex min-h-10 items-center gap-2 border-b-3 border-transparent px-4 text-[12px] font-semibold tracking-wider text-muted-foreground uppercase no-underline hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:text-primary max-[600px]:px-3">
                <ng-icon [name]="link.icon" size="14" />
                {{ link.label }}
              </a>
            }
          </nav>
        </div>
        @if (isImporting()) {
          <app-import-scanner />
        }
      </header>
      <main class="w-full" [class]="isHomeActive() ? 'flex flex-1 flex-col' : 'mx-auto px-4 pt-10 pb-16 md:px-8 md:pt-12'">
        <router-outlet />
      </main>
    </div>
    <hlm-toaster theme="dark" />
  `,
})
export class AppComponent {
  private readonly _router = inject(Router);
  protected readonly isImporting = inject(AppStore).isImporting;

  protected readonly navigationLinks = [
    { path: '/', label: 'Map', exact: true, icon: 'lucideMap' },
    { path: '/activities', label: 'Activities', exact: true, icon: 'lucidePersonEllipse' },
    { path: '/settings', label: 'Settings', exact: true, icon: 'lucideSettings' },
  ];
  protected readonly isHomeActive = isActive('/', this._router, { paths: 'exact' });
}
