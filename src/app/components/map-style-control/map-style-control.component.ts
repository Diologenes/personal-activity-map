import { Component, inject } from '@angular/core';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideLayers } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSlider } from '@spartan-ng/helm/slider';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { hillshadeStrength, type MapTheme } from '../../../shared/schemas/app-settings.schema';
import { SettingsService } from '../../services/settings.service';
import defaultPreview from './default.png';
import darkPreview from './dark.png';
import satellitePreview from './satellite.png';

@Component({
  selector: 'app-map-style-control',
  host: { class: 'absolute right-4 bottom-10 z-10' },
  providers: [provideIcons({ lucideCheck, lucideLayers })],
  imports: [HlmButton, HlmSlider, HlmSwitch, NgIcon, TranslocoPipe],
  templateUrl: './map-style-control.component.html',
  styleUrl: './map-style-control.component.css',
})
export class MapStyleControlComponent {
  protected readonly settings = inject(SettingsService);
  protected readonly strength = hillshadeStrength;
  protected readonly themes = [
    { value: 'default', label: 'settings.mapThemeLight', preview: defaultPreview },
    { value: 'dark', label: 'settings.mapThemeDark', preview: darkPreview },
    { value: 'satellite', label: 'settings.mapThemeSatellite', preview: satellitePreview },
  ] as const;

  protected async saveTheme(theme: MapTheme) {
    try {
      await this.settings.saveMapTheme(theme);
    } catch (error) {
      toast.error(translate('settings.themeSaveFailed'));
      console.error(error);
    }
  }
}
