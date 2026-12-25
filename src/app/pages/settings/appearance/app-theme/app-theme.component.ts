import { TranslocoPipe, translate, translateSignal } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { SettingsService } from '../../../../services/settings.service';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';
import type { AppTheme } from '../../../../../shared/schemas/app-settings.schema';

@Component({
  selector: 'app-app-theme',
  imports: [TranslocoPipe, HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue],
  templateUrl: './app-theme.component.html',
})
export class AppThemeComponent {
  readonly #settingsService = inject(SettingsService);
  protected readonly appTheme = this.#settingsService.appTheme;
  protected readonly lightLabel = translateSignal('settings.appThemeLight');
  protected readonly darkLabel = translateSignal('settings.appThemeDark');
  protected readonly themeLabel = computed(() => {
    const labels: Record<AppTheme, string> = { light: this.lightLabel(), dark: this.darkLabel() };
    return (theme: AppTheme) => labels[theme];
  });

  protected async saveTheme(theme: AppTheme | null | undefined) {
    if (!theme) return;
    try {
      await this.#settingsService.saveAppTheme(theme);
    } catch (error) {
      toast.error(translate('settings.appThemeSaveFailed'));
      console.error(error);
    }
  }
}
