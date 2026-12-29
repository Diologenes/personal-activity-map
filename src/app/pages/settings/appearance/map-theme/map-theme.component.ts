import { HlmSlider } from '@spartan-ng/helm/slider';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { TranslocoPipe, translate, translateSignal } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { SettingsService } from '../../../../services/settings.service';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';
import type { MapTheme } from '../../../../../shared/schemas/app-settings.schema';

@Component({
  selector: 'app-map-theme',
  imports: [HlmSlider, HlmSwitch, TranslocoPipe, HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue],
  templateUrl: './map-theme.component.html',
})
export class MapThemeComponent {
  protected readonly settingsService = inject(SettingsService);
  protected readonly mapTheme = this.settingsService.mapTheme;
  protected readonly defaultLabel = translateSignal('settings.mapThemeLight');
  protected readonly darkLabel = translateSignal('settings.mapThemeDark');
  protected readonly themeLabel = computed(() => {
    const labels: Record<MapTheme, string> = { default: this.defaultLabel(), dark: this.darkLabel() };
    return (theme: MapTheme) => labels[theme];
  });

  protected async saveTheme(theme: MapTheme | null | undefined) {
    if (!theme) return;
    try {
      await this.settingsService.saveMapTheme(theme);
    } catch (error) {
      toast.error(translate('settings.themeSaveFailed'));
      console.error(error);
    }
  }
}
