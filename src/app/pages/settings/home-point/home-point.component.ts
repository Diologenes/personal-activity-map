import { Component, ElementRef, afterRenderEffect, inject, untracked, signal, viewChild } from '@angular/core';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideCircleCheck, lucideTrash } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlert, HlmAlertDescription, HlmAlertTitle } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import type { Waypoint } from '../../../../shared/types/planning';
import { SectionHeaderComponent } from '../../../components/section-header/section-header.component';
import { SettingsService } from '../../../services/settings.service';
import { HomePointMarkerComponent } from '../../map/home-point-marker/home-point-marker.component';
import { HomeMap } from './home-map';

@Component({
  selector: 'app-home-point',
  providers: [provideIcons({ lucideCircleAlert, lucideCircleCheck, lucideTrash })],
  imports: [NgIcon, HomePointMarkerComponent, SectionHeaderComponent, TranslocoPipe, HlmButton, HlmSwitch, HlmAlert, HlmAlertTitle, HlmAlertDescription],
  templateUrl: './home-point.component.html',
})
export class HomePointComponent {
  protected readonly settings = inject(SettingsService);
  protected readonly driveOptions = ['avoidHighways', 'avoidFerries', 'avoidTolls'] as const;
  protected readonly saving = signal(false);
  private readonly homeMarker = viewChild.required(HomePointMarkerComponent, { read: ElementRef<HTMLElement> });
  private readonly mapContainer = viewChild.required<ElementRef<HTMLElement>>('mapContainer');
  private map?: HomeMap;

  constructor() {
    afterRenderEffect((cleanup) => {
      const map = new HomeMap(this.mapContainer().nativeElement, this.homeMarker().nativeElement, (point) => void this.save(point));
      this.map = map;
      map.setDesign({ contours: this.settings.contours(), hillshade: this.settings.hillshade(), theme: this.settings.mapTheme(), routeWeight: 4 });
      map.show(untracked(this.settings.homePoint), true);
      cleanup(() => {
        this.map = undefined;
        map.destroy();
      });
    });
  }

  protected async save(point: Waypoint | null) {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      await this.settings.saveHomePoint(point);
      this.map?.show(point, false);
    } catch {
      toast.error(translate('settings.homeError'));
    } finally {
      this.saving.set(false);
    }
  }
}
