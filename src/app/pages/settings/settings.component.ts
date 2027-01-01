import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideCircleCheck } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { AppStore } from '../../app.store';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { PageTitleComponent } from '../../components/page-title/page-title.component';
import { SettingsService } from '../../services/settings.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { version } from '../../../../package.json';

@Component({
  selector: 'app-settings',
  imports: [TranslocoPipe, RouterLink, RouterLinkActive, RouterOutlet, PageHeaderComponent, PageTitleComponent, NgIcon, HlmTooltip],
  providers: [provideIcons({ lucideCircleAlert, lucideCircleCheck })],
  templateUrl: './settings.component.html',
})
export class SettingsComponent {
  readonly #settingsService = inject(SettingsService);
  readonly #garminKeyStatus = inject(AppStore).garminKeyStatus;
  protected readonly version = version;
  protected readonly pages = computed(() => {
    const keyStatus = this.#garminKeyStatus();
    const hasKey = keyStatus === 'configured';
    const hasHome = this.#settingsService.homePoint() !== null;
    const loaded = keyStatus !== 'loading' && keyStatus !== 'error';
    return [
      {
        path: 'general',
        label: 'settings.general',
        status: loaded ? { ok: hasKey, hint: 'settings.garminKeyHint' } : null,
      },
      {
        path: 'routing',
        label: 'settings.routing.title',
        status: loaded ? { ok: this.#settingsService.planningEnabled(), hint: 'settings.routing.hint' } : null,
      },
      {
        path: 'home-point',
        label: 'settings.homePoint',
        status: loaded ? { ok: hasHome, hint: 'settings.homeHint' } : null,
      },
      { path: 'appearance', label: 'settings.appearance' },
      { path: 'local-files', label: 'settings.localFiles' },
      { path: 'delete-all-data', label: 'settings.deleteAll' },
    ];
  });

  protected async openLicenses() {
    try {
      await this.#settingsService.openLicenses();
    } catch (error) {
      toast.error(translate('settings.licenseOpenFailed'));
      console.error(error);
    }
  }
}
