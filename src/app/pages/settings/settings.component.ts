import { Component, inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { SettingsService } from '../../services/settings.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PageTitleComponent } from '../../components/page-title/page-title.component';
import { version } from '../../../../package.json';

@Component({
  selector: 'app-settings',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, PageTitleComponent],
  templateUrl: './settings.component.html',
})
export class SettingsComponent {
  readonly #settingsService = inject(SettingsService);
  protected readonly version = version;
  protected readonly pages = [
    { path: 'general', label: 'General' },
    { path: 'appearance', label: 'Appearance' },
    { path: 'local-files', label: 'Local files' },
  ];
  protected async openLicenses() {
    try {
      await this.#settingsService.openLicenses();
    } catch (error) {
      toast.error('Could not open the license file.');
      console.error(error);
    }
  }
}
