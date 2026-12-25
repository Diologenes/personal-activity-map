import { SettingsService } from '../../../services/settings.service';
import type { Language } from '../../../../shared/schemas/app-settings.schema';
import { toast } from '@spartan-ng/brain/sonner';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { Component, inject, signal } from '@angular/core';
import { HlmCardTitle } from '@spartan-ng/helm/card';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';

@Component({
  selector: 'app-language',
  imports: [TranslocoPipe, HlmCardTitle, HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue],
  templateUrl: './language.component.html',
})
export class LanguageComponent {
  readonly #settings = inject(SettingsService);
  protected readonly language = signal(this.#settings.language());
  protected readonly saving = signal(false);
  protected readonly languageLabel = (language: Language) => translate('languages.' + language);

  protected async selectLanguage(language: Language | null | undefined) {
    if (!language || this.saving() || language === this.language()) return;
    this.language.set(language);
    this.saving.set(true);
    try {
      await this.#settings.saveLanguage(language);
    } catch (error) {
      this.language.set(this.#settings.language());
      toast.error(translate('settings.languageSaveFailed'));
      console.error(error);
    } finally {
      this.saving.set(false);
    }
  }
}
