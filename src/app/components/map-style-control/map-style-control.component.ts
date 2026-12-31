import { Overlay, OVERLAY_DEFAULT_CONFIG } from '@angular/cdk/overlay';
import { Component, inject, input } from '@angular/core';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideExternalLink, lucideLayers, lucideMountain, lucideEye, lucideCircleParking } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSlider } from '@spartan-ng/helm/slider';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { hillshadeStrength, type MapTheme } from '../../../shared/schemas/app-settings.schema';
import type { RouteMap } from '../../map/route-map';
import { SettingsService } from '../../services/settings.service';
import defaultPreview from './default.png';
import darkPreview from './dark.png';
import satellitePreview from './satellite.png';

@Component({
  selector: 'app-map-style-control',
  host: { class: 'absolute right-4 bottom-10 z-10 flex gap-2' },
  providers: [
    // Tooltips must share the native map menu's top layer.
    Overlay,
    { provide: OVERLAY_DEFAULT_CONFIG, useValue: { usePopover: true } },
    provideIcons({ lucideCheck, lucideExternalLink, lucideLayers, lucideMountain, lucideEye, lucideCircleParking }),
  ],
  imports: [HlmButton, HlmSlider, HlmSwitch, HlmTooltip, NgIcon, TranslocoPipe],
  templateUrl: './map-style-control.component.html',
  styleUrl: './map-style-control.component.css',
})
export class MapStyleControlComponent {
  readonly map = input.required<RouteMap | null>();
  protected readonly settings = inject(SettingsService);
  protected readonly markers = [
    { key: 'peaks', icon: 'lucideMountain' },
    { key: 'pois', icon: 'lucideEye' },
    { key: 'parking', icon: 'lucideCircleParking' },
  ] as const;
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
