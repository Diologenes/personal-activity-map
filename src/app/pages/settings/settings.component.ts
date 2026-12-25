import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { SettingsService } from '../../services/settings.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PageTitleComponent } from '../../components/page-title/page-title.component';
import { version } from '../../../../package.json';

@Component({
  selector: 'app-settings',
  imports: [TranslocoPipe, RouterLink, RouterLinkActive, RouterOutlet, PageTitleComponent],
  templateUrl: './settings.component.html',
})
export class SettingsComponent {
  readonly #settingsService = inject(SettingsService);
  protected readonly version = version;
  protected readonly pages = [
    { path: 'general', label: 'settings.general' },
    { path: 'appearance', label: 'settings.appearance' },
    { path: 'local-files', label: 'settings.localFiles' },
  ];
  protected async openLicenses() {
    try {
      await this.#settingsService.openLicenses();
    } catch (error) {
      toast.error(translate('settings.licenseOpenFailed'));
      console.error(error);
    }
  }
}
