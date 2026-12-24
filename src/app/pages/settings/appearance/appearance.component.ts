import { Component, inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { SectionHeaderComponent } from '../../../components/section-header/section-header.component';
import { SettingsService } from '../../../services/settings.service';
import { HlmCard, HlmCardContent, HlmCardHeader, HlmCardTitle } from '@spartan-ng/helm/card';
import { HlmSelect, HlmSelectContent, HlmSelectItem, HlmSelectPortal, HlmSelectTrigger, HlmSelectValue } from '@spartan-ng/helm/select';
import type { MapTheme } from '../../../../shared/schemas/app-settings.schema';

@Component({
  selector: 'app-appearance',
  imports: [
    SectionHeaderComponent,
    HlmCard,
    HlmCardContent,
    HlmCardHeader,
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
  protected readonly labels: Record<MapTheme, string> = { default: 'Default (Light)', dark: 'Dark' };
  protected readonly themeLabel = (theme: MapTheme) => this.labels[theme];

  protected async saveTheme(theme: MapTheme | null | undefined) {
    if (!theme) return;
    try {
      await this.#settingsService.saveMapTheme(theme);
    } catch (error) {
      toast.error('Could not save the map theme.');
      console.error(error);
    }
  }
}
