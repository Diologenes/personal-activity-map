import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { PageTitleComponent } from '../../components/page-title/page-title.component';
import { SettingsService } from '../../services/settings.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { version } from '../../../../package.json';

@Component({
  selector: 'app-settings',
  imports: [TranslocoPipe, RouterLink, RouterLinkActive, RouterOutlet, PageHeaderComponent, PageTitleComponent],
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
