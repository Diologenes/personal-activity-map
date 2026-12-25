import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, validateStandardSchema } from '@angular/forms/signals';
import { HlmAlert, HlmAlertTitle, HlmAlertDescription } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck, lucideCircleAlert } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { AppStore } from '../../../app.store';
import { SectionHeaderComponent } from '../../../components/section-header/section-header.component';
import { SettingsService } from '../../../services/settings.service';
import { z } from 'zod';

const settingsFormSchema = z.object({
  garminApiKey: z.string().min(20),
});

@Component({
  selector: 'app-general',
  imports: [TranslocoPipe, SectionHeaderComponent, FormField, FormRoot, HlmButton, HlmInput, NgIcon, HlmAlert, HlmAlertTitle, HlmAlertDescription],
  providers: [provideIcons({ lucideCircleAlert, lucideCircleCheck })],
  templateUrl: './general.component.html',
})
export class GeneralComponent {
  readonly #appStore = inject(AppStore);
  readonly #settingsService = inject(SettingsService);
  readonly #settingsModel = signal({ garminApiKey: '' });
  protected readonly garminKeyStatus = this.#appStore.garminKeyStatus;

  protected readonly settingsForm = form(
    this.#settingsModel,
    (schemaPath) => {
      validateStandardSchema(schemaPath, settingsFormSchema);
    },
    {
      submission: {
        action: async () => {
          try {
            const result = await this.#settingsService.saveGarminApiKey(this.#settingsModel().garminApiKey);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            this.settingsForm().reset({ garminApiKey: '' });
            toast.success(translate('settings.settingsSaved'));
          } catch (error) {
            toast.error(translate('settings.couldNotSaveSettings'));
            console.error(error);
          }
        },
      },
    },
  );
}
