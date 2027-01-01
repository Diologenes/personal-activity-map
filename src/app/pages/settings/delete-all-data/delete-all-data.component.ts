import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, inject, signal } from '@angular/core';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { AppStore } from '../../../app.store';
import { toast } from '@spartan-ng/brain/sonner';
import { SectionHeaderComponent } from '../../../components/section-header/section-header.component';
import { SettingsService } from '../../../services/settings.service';
import { HlmButton } from '@spartan-ng/helm/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTrash2 } from '@ng-icons/lucide';

@Component({
  selector: 'app-delete-all-data',
  imports: [TranslocoPipe, SectionHeaderComponent, HlmButton, NgIcon, ...HlmAlertDialogImports],
  providers: [provideIcons({ lucideTrash2 })],
  templateUrl: './delete-all-data.component.html',
})
export class DeleteAllDataComponent {
  readonly #settingsService = inject(SettingsService);
  protected readonly isImporting = inject(AppStore).isImporting;
  protected readonly deleting = signal(false);

  protected async deleteAllData() {
    this.deleting.set(true);
    try {
      await this.#settingsService.deleteAllData();
    } catch (error) {
      this.deleting.set(false);
      toast.error(translate('settings.deleteAllFailed'));
      console.error(error);
    }
  }
}
