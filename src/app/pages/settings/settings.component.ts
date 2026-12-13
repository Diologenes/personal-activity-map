import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, validateStandardSchema } from '@angular/forms/signals';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardContent, HlmCardDescription, HlmCardHeader, HlmCardTitle } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { PageTitleComponent } from '../../components/page-title/page-title.component';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck, lucideFolderOpen, lucideSave } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { AppStore } from '../../app.store';
import { SettingsService } from '../../services/settings.service';
import { z } from 'zod';
import { HlmAlert, HlmAlertDescription, HlmAlertTitle } from '@spartan-ng/helm/alert';

import { version } from '../../../../package.json';

const settingsFormSchema = z.object({
  garminApiKey: z.string().min(20),
});

@Component({
  selector: 'app-settings',
  imports: [
    FormField,
    FormRoot,
    HlmButton,
    HlmCard,
    HlmCardContent,
    HlmCardDescription,
    HlmCardHeader,
    HlmCardTitle,
    HlmInput,
    PageTitleComponent,
    NgIcon,
    HlmAlert,
    HlmAlertTitle,
    HlmAlertDescription,
  ],
  providers: [provideIcons({ lucideSave, lucideCircleCheck, lucideFolderOpen })],
  templateUrl: './settings.component.html',
})
export class SettingsComponent {
  private readonly _appStore = inject(AppStore);
  private readonly _settingsService = inject(SettingsService);
  private readonly settingsModel = signal({ garminApiKey: '' });
  protected readonly version = version;
  protected readonly garminKeyStatus = this._appStore.garminKeyStatus;

  protected readonly settingsForm = form(
    this.settingsModel,
    (schemaPath) => {
      validateStandardSchema(schemaPath, settingsFormSchema);
    },
    {
      submission: {
        action: async () => {
          try {
            const result = await this._settingsService.saveGarminApiKey(this.settingsModel().garminApiKey);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            this.settingsForm().reset({ garminApiKey: '' });
            toast.success('Settings saved. You can now go to activities to import/update your Garmin activities.');
          } catch (error) {
            toast.error('Could not save settings.');
            console.error(error);
          }
        },
      },
    },
  );

  protected async openLicenses() {
    try {
      await this._settingsService.openLicenses();
    } catch (error) {
      toast.error('Could not open the license file.');
      console.error(error);
    }
  }

  protected async openLocalDataDirectory() {
    try {
      await this._settingsService.openLocalDataDirectory();
    } catch (error) {
      toast.error('Could not open the local data folder.');
      console.error(error);
    }
  }
}
