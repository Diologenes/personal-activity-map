import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { SectionHeaderComponent } from '../../../components/section-header/section-header.component';
import { SettingsService } from '../../../services/settings.service';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardContent, HlmCardDescription, HlmCardHeader, HlmCardTitle } from '@spartan-ng/helm/card';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFolderOpen } from '@ng-icons/lucide';

@Component({
  selector: 'app-local-files',
  imports: [TranslocoPipe, SectionHeaderComponent, HlmButton, HlmCard, HlmCardContent, HlmCardDescription, HlmCardHeader, HlmCardTitle, NgIcon],
  providers: [provideIcons({ lucideFolderOpen })],
  templateUrl: './local-files.component.html',
})
export class LocalFilesComponent {
  readonly #settingsService = inject(SettingsService);
  protected async openLocalDataDirectory() {
    try {
      await this.#settingsService.openLocalDataDirectory();
    } catch (error) {
      toast.error(translate('settings.dataFolderOpenFailed'));
      console.error(error);
    }
  }
}
