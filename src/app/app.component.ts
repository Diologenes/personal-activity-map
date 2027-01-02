import { AsyncPipe } from '@angular/common';
import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { isActive, Router, RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucideMap, lucidePlus, lucidePersonEllipse, lucideSettings } from '@ng-icons/lucide';
import { HlmNavigationMenuImports } from '@spartan-ng/helm/navigation-menu';
import { HlmToaster } from '@spartan-ng/helm/sonner';
import { AppStore } from './app.store';
import { LoadingIndicatorComponent } from './components/loading-indicator/loading-indicator.component';
import { SettingsService } from './services/settings.service';

@Component({
  selector: 'app-root',
  imports: [AsyncPipe, TranslocoPipe, RouterLink, RouterOutlet, NgIcon, ...HlmNavigationMenuImports, HlmToaster, LoadingIndicatorComponent],
  providers: [provideIcons({ lucideBell, lucideMap, lucidePlus, lucideSettings, lucidePersonEllipse })],
  styleUrl: './app.component.css',
  template: `
    <div class="flex h-dvh flex-col overflow-hidden bg-background bg-app-glow">
      <header [class.mac-titlebar]="isMac" [class]="isMac ? 'bg-card dark:bg-muted/95' : 'bg-muted/95'" class="relative shrink-0 border-b border-border">
        <div class="flex flex-wrap justify-between gap-x-6 px-4 md:px-8" [class.mac-toolbar]="isMac">
          <a routerLink="/" class="flex min-h-[68px] shrink-0 items-center py-4 whitespace-nowrap no-underline">
            <div class="leading-tight">
              <div class="block text-[13px] font-semibold tracking-[.01em] text-foreground uppercase">{{ 'branding.title' | transloco }}</div>
              <div class="mt-1 block text-[10px] font-medium tracking-[.05em] text-muted-foreground uppercase">{{ 'branding.subline' | transloco }}</div>
            </div>
          </a>
          <nav hlmNavigationMenu openOn="click" #menu="hlmNavigationMenu" [attr.aria-label]="'nav.main' | transloco">
            <ul hlmNavigationMenuList>
              <li hlmNavigationMenuItem>
                <a hlmNavigationMenuLink routerLink="/" [active]="isHomeActive()" (click)="menu.close()">
                  <ng-icon name="lucideMap" size="20" aria-hidden="true" />
                  <span data-nav-label>{{ 'common.map' | transloco }}</span>
                </a>
              </li>
              <li hlmNavigationMenuItem>
                <button hlmNavigationMenuTrigger type="button" align="center" [attr.data-active]="completedActive() || plannedActive() || planActive()">
                  <ng-icon name="lucidePersonEllipse" size="20" aria-hidden="true" />
                  <span data-nav-label>{{ 'common.activities' | transloco }}</span>
                </button>
                <hlm-navigation-menu-content *hlmNavigationMenuPortal>
                  @if (planningEnabled()) {
                    <a
                      hlmNavigationMenuLink
                      data-featured
                      class="bg-mauve-400/50! bg-[url(./app/new-adventure.jpg)] bg-cover bg-bottom-right text-white! bg-blend-multiply shadow-lg text-shadow-black/20 text-shadow-md [&_small]:text-inherit!"
                      routerLink="/plan"
                      [active]="planActive()"
                      (click)="menu.close()">
                      <ng-icon name="lucidePlus" size="30" aria-hidden="true" />
                      <span>{{ 'plan.new' | transloco }}</span>
                      <small>{{ 'nav.newDescription' | transloco }}</small>
                    </a>
                  }
                  <a hlmNavigationMenuLink routerLink="/activities" [active]="completedActive()" (click)="menu.close()">
                    <span>{{ 'nav.completed' | transloco }}</span>
                    <small>{{ 'nav.completedDescription' | transloco }}</small>
                  </a>
                  <a hlmNavigationMenuLink routerLink="/activities/planned" [active]="plannedActive()" (click)="menu.close()">
                    <span>{{ 'nav.planned' | transloco }}</span>
                    <small>{{ 'nav.plannedDescription' | transloco }}</small>
                  </a>
                </hlm-navigation-menu-content>
              </li>
              <li hlmNavigationMenuItem>
                <a hlmNavigationMenuLink routerLink="/settings" [active]="settingsActive()" (click)="menu.close()">
                  <ng-icon name="lucideSettings" size="20" aria-hidden="true" />
                  <span data-nav-label>{{ 'common.settings' | transloco }}</span>
                </a>
              </li>
              @if (availableVersion | async; as version) {
                <li hlmNavigationMenuItem>
                  <button hlmNavigationMenuTrigger type="button" align="end" [attr.aria-label]="'update.available' | transloco: { version }">
                    <span class="relative flex" aria-hidden="true">
                      <ng-icon name="lucideBell" size="20" />
                      <span class="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-destructive"></span>
                    </span>
                  </button>
                  <hlm-navigation-menu-content *hlmNavigationMenuPortal class="text-sm sm:w-88 sm:grid-cols-1">
                    <p class="font-semibold">{{ 'update.available' | transloco: { version } }}</p>
                    <p class="text-xs leading-relaxed"><strong>{{ 'update.important' | transloco }}</strong> {{ 'update.warning' | transloco }}</p>
                    <a
                      hlmNavigationMenuLink
                      routerLink="/settings/delete-all-data"
                      class="h-auto rounded-none px-0 text-xs whitespace-normal text-primary underline underline-offset-4 hover:bg-transparent"
                      (click)="menu.close()">
                      {{ 'common.settings' | transloco }} → {{ 'settings.deleteAll' | transloco }}
                    </a>
                    <a
                      hlmNavigationMenuLink
                      href="https://github.com/cappuccino-ape/waypoints/releases"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="justify-center bg-muted text-foreground"
                      (click)="menu.close()">
                      {{ 'update.releases' | transloco }}
                    </a>
                  </hlm-navigation-menu-content>
                </li>
              }
            </ul>
          </nav>
        </div>
        @if (isBusy()) {
          <app-loading-indicator />
        }
      </header>
      <main #content class="relative min-h-0 flex-1 overflow-auto" [class]="isMapPage() ? 'flex flex-col' : 'px-4 pt-10 pb-16 md:px-8 md:pt-12'">
        <router-outlet (activate)="content.scrollTo(0, 0)" />
      </main>
    </div>
    <hlm-toaster [theme]="toasterTheme()" />
  `,
})
export class AppComponent {
  readonly #router = inject(Router);
  readonly #settings = inject(SettingsService);
  protected readonly availableVersion = window.desktopApi.settings.availableVersion();
  protected readonly isMac = window.desktopApi.isMac;
  protected readonly isBusy = inject(AppStore).isBusy;

  protected readonly planningEnabled = this.#settings.planningEnabled;
  protected readonly toasterTheme = computed(() => (this.#settings.appTheme() === 'dark' ? 'dark' : 'light'));

  protected readonly completedActive = isActive('/activities', this.#router, { paths: 'exact', queryParams: 'ignored' });
  readonly #planner = isActive('/plan', this.#router, { paths: 'subset', queryParams: 'ignored' });
  readonly #plannedList = isActive('/activities/planned', this.#router, { paths: 'exact', queryParams: 'ignored' });
  protected readonly settingsActive = isActive('/settings', this.#router, { paths: 'subset', queryParams: 'ignored' });
  protected readonly planActive = isActive('/plan', this.#router, { paths: 'exact', queryParams: 'ignored' });
  protected readonly plannedActive = computed(() => this.#plannedList() || (this.#planner() && !this.planActive()));
  protected readonly isMapPage = computed(() => this.isHomeActive() || this.#planner());
  protected readonly isHomeActive = isActive('/', this.#router, { paths: 'exact', queryParams: 'ignored' });
}
