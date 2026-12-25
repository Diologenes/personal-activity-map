import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { isActive, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMap, lucidePersonEllipse, lucideSettings } from '@ng-icons/lucide';
import { HlmToaster } from '@spartan-ng/helm/sonner';
import { AppStore } from './app.store';
import { ImportScannerComponent } from './components/import-scanner/import-scanner.component';
import { SettingsService } from './services/settings.service';

@Component({
  selector: 'app-root',
  imports: [TranslocoPipe, RouterLink, RouterLinkActive, RouterOutlet, NgIcon, HlmToaster, ImportScannerComponent],
  providers: [provideIcons({ lucideMap, lucideSettings, lucidePersonEllipse })],
  template: `
    <div class="flex min-h-screen flex-col bg-background bg-app-glow bg-fixed">
      <header class="sticky top-0 z-10 border-b border-border bg-muted/95 backdrop-blur-lg">
        <div class="flex flex-wrap justify-between gap-x-6 px-4 md:px-8">
          <a routerLink="/" class="flex shrink-0 items-center gap-3 py-4 whitespace-nowrap no-underline">
            <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-card text-primary">
              <ng-icon name="lucideMap" size="21px" aria-hidden="true" />
            </div>
            <div class="leading-tight">
              <div class="block text-[13px] font-semibold tracking-[.01em] text-foreground uppercase">{{ 'common.personalActivityMap' | transloco }}</div>
              <div class="mt-1 block text-[10px] font-medium tracking-[40%] text-muted-foreground uppercase">{{ 'common.forGarminConnect' | transloco }}</div>
            </div>
          </a>
          <nav class="-mb-px flex shrink-0 gap-1">
            @for (link of navigationLinks; track link.path) {
              <a
                [routerLink]="link.path"
                routerLinkActive
                [routerLinkActiveOptions]="{ paths: link.exact ? 'exact' : 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' }"
                ariaCurrentWhenActive="page"
                class="flex min-h-10 items-center gap-2 border-b-3 border-transparent px-4 text-[12px] font-semibold tracking-wider text-muted-foreground uppercase no-underline hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:text-primary max-[600px]:px-3">
                <ng-icon [name]="link.icon" size="14" />
                {{ link.label | transloco }}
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
    <hlm-toaster [theme]="toasterTheme()" />
  `,
})
export class AppComponent {
  readonly #router = inject(Router);
  readonly #settings = inject(SettingsService);
  protected readonly isImporting = inject(AppStore).isImporting;

  protected readonly toasterTheme = computed(() => (this.#settings.appTheme() === 'dark' ? 'dark' : 'light'));

  protected readonly navigationLinks = [
    { path: '/', label: 'common.map', exact: true, icon: 'lucideMap' },
    { path: '/activities', label: 'common.activities', exact: true, icon: 'lucidePersonEllipse' },
    { path: '/settings', label: 'common.settings', exact: false, icon: 'lucideSettings' },
  ];
  protected readonly isHomeActive = isActive('/', this.#router, { paths: 'exact', queryParams: 'ignored' });
}
