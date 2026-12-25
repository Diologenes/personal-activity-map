import { TranslocoPipe, translate, translateSignal } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { LanguageComponent } from '../language/language.component';
import { SectionHeaderComponent } from '../../../components/section-header/section-header.component';
import { SettingsService } from '../../../services/settings.service';
import { HlmCard, HlmCardContent, HlmCardTitle } from '@spartan-ng/helm/card';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';
import type { MapTheme } from '../../../../shared/schemas/app-settings.schema';

@Component({
  selector: 'app-appearance',
  imports: [
    TranslocoPipe,
    SectionHeaderComponent,
    LanguageComponent,
    HlmCard,
    HlmCardContent,
    HlmCardTitle,
    HlmSelect,
    HlmSelectContent,
    HlmSelectItem,
    HlmSelectPortal,
    HlmSelectTrigger,
    HlmSelectValue,
  ],
  templateUrl: './appearance.component.html',
})
export class AppearanceComponent {
  readonly #settingsService = inject(SettingsService);
  protected readonly mapTheme = this.#settingsService.mapTheme;
  protected readonly defaultLabel = translateSignal('settings.defaultLight');
  protected readonly darkLabel = translateSignal('settings.dark');
  protected readonly themeLabel = computed(() => {
    const labels: Record<MapTheme, string> = { default: this.defaultLabel(), dark: this.darkLabel() };
    return (theme: MapTheme) => labels[theme];
  });

  protected async saveTheme(theme: MapTheme | null | undefined) {
    if (!theme) return;
    try {
      await this.#settingsService.saveMapTheme(theme);
    } catch (error) {
      toast.error(translate('settings.themeSaveFailed'));
      console.error(error);
    }
  }
}
