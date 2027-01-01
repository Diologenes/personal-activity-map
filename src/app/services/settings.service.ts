import { translate, TranslocoService } from '@jsverse/transloco';
import { computed, inject, Injectable, signal } from '@angular/core';
import {
  defaultRemoteConfig,
  RoutePreferencesSchema,
  DrivePreferencesSchema,
  type AppTheme,
  type RoutePreferences,
  type DrivePreferences,
  type MapMarkers,
  type Hillshade,
  type Language,
  type MapTheme,
  type RoutingProvider,
  type RoutingSettings,
} from '../../shared/schemas/app-settings.schema';
import { toast } from '@spartan-ng/brain/sonner';
import type { Waypoint } from '../../shared/types/planning';
import { defaultMapDesign, type MapDesign } from '../map/map-design';
import { AppStore } from '../app.store';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly #transloco = inject(TranslocoService);
  readonly #language = signal<Language>('en');
  readonly language = this.#language.asReadonly();
  readonly #appStore = inject(AppStore);

  readonly #homePoint = signal<Waypoint | null>(null);
  readonly homePoint = this.#homePoint.asReadonly();
  readonly #routePreferences = signal(RoutePreferencesSchema.parse({}));
  readonly #drivePreferences = signal(DrivePreferencesSchema.parse({}));
  readonly routePreferences = this.#routePreferences.asReadonly();
  readonly drivePreferences = this.#drivePreferences.asReadonly();
  readonly savingRoutePreferences = signal(false);
  readonly savingDrivePreferences = signal(false);

  readonly savingPlanActivities = signal(false);
  readonly #showPlanActivities = signal(true);
  readonly #showUniqueSections = signal(false);
  readonly showPlanActivities = this.#showPlanActivities.asReadonly();
  readonly showUniqueSections = this.#showUniqueSections.asReadonly();

  readonly #appTheme = signal<AppTheme>('dark');
  readonly appTheme = this.#appTheme.asReadonly();

  readonly #mapMarkers = signal(defaultMapDesign.markers);
  readonly mapMarkers = this.#mapMarkers.asReadonly();
  readonly savingMapMarkers = signal(false);

  readonly #contours = signal(defaultMapDesign.contours);
  readonly contours = this.#contours.asReadonly();
  readonly savingContours = signal(false);

  readonly #hillshade = signal(defaultMapDesign.hillshade);
  readonly hillshade = this.#hillshade.asReadonly();
  readonly savingHillshade = signal(false);

  readonly #mapTheme = signal<MapTheme>(defaultMapDesign.theme);
  readonly mapTheme = this.#mapTheme.asReadonly();

  readonly #remoteConfig = signal(defaultRemoteConfig);
  readonly remoteConfig = this.#remoteConfig.asReadonly();

  readonly #routing = signal<RoutingSettings>({ provider: 'none', hasOverpassKey: false, hasTransitlandKey: false });
  readonly routing = this.#routing.asReadonly();
  readonly planningEnabled = computed(() => {
    const { provider, hasOverpassKey, hasTransitlandKey } = this.routing();
    switch (provider) {
      case 'none':
        return false;
      case 'demo':
        return this.remoteConfig().valhallaDemoServer;
      case 'overpass':
        return hasOverpassKey;
      case 'transitland':
        return hasTransitlandKey;
    }
  });

  async saveRouting(provider: RoutingProvider, apiKey?: string) {
    this.#routing.set(await window.desktopApi.settings.saveRouting(provider, apiKey));
  }

  #applyTheme(theme: AppTheme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  async loadSettings() {
    try {
      const settings = await window.desktopApi.settings.list();
      this.#homePoint.set(settings.homePoint);
      this.#routePreferences.set(settings.routePreferences);
      this.#drivePreferences.set(settings.drivePreferences);
      this.#applyLanguage(settings.language);
      this.#appTheme.set(settings.appTheme);
      this.#applyTheme(settings.appTheme);
      this.#mapTheme.set(settings.mapTheme);
      this.#mapMarkers.set(settings.mapMarkers);
      this.#contours.set(settings.contours);
      this.#hillshade.set(settings.hillshade);
      this.#showPlanActivities.set(settings.showPlanActivities);
      this.#showUniqueSections.set(settings.showUniqueSections);
      this.#remoteConfig.set(settings.remoteConfig);
      this.#routing.set(settings.routing);
      this.#appStore.setGarminKeyStatus(settings.hasGarminApiKey ? 'configured' : 'missing');
    } catch (error) {
      this.#appStore.setGarminKeyStatus('error');
      console.error('Could not load settings.', error);
    }
  }

  async saveRoutePreference(key: keyof RoutePreferences, enabled: boolean) {
    if (this.savingRoutePreferences()) return;
    const previous = this.routePreferences();
    const next = { ...previous, [key]: enabled };
    this.savingRoutePreferences.set(true);
    this.#routePreferences.set(next);
    try {
      await window.desktopApi.settings.saveRoutePreferences(next);
    } catch {
      this.#routePreferences.set(previous);
      toast.error(translate('settings.routeSaveFailed'));
    } finally {
      this.savingRoutePreferences.set(false);
    }
  }

  async saveDrivePreference(key: keyof DrivePreferences, enabled: boolean) {
    if (this.savingDrivePreferences()) return;
    const previous = this.drivePreferences();
    const next = { ...previous, [key]: enabled };
    this.savingDrivePreferences.set(true);
    this.#drivePreferences.set(next);
    try {
      await window.desktopApi.settings.saveDrivePreferences(next);
    } catch {
      this.#drivePreferences.set(previous);
      toast.error(translate('settings.driveSaveFailed'));
    } finally {
      this.savingDrivePreferences.set(false);
    }
  }

  mapDesign(routeWeight: number, theme = this.mapTheme()): MapDesign {
    return { theme, routeWeight, markers: this.mapMarkers(), contours: this.contours(), hillshade: this.hillshade() };
  }

  async saveMapMarker(key: keyof MapMarkers, enabled: boolean) {
    const markers = { ...this.mapMarkers(), [key]: enabled };
    this.savingMapMarkers.set(true);
    try {
      await window.desktopApi.settings.saveMapMarkers(markers);
      this.#mapMarkers.set(markers);
    } catch (error) {
      toast.error(translate('settings.themeSaveFailed'));
      console.error(error);
    } finally {
      this.savingMapMarkers.set(false);
    }
  }

  async saveContours(enabled: boolean) {
    this.savingContours.set(true);
    try {
      await window.desktopApi.settings.saveContours(enabled);
      this.#contours.set(enabled);
    } catch (error) {
      toast.error(translate('settings.themeSaveFailed'));
      console.error(error);
    } finally {
      this.savingContours.set(false);
    }
  }

  async saveHillshade(changes: Partial<Hillshade>) {
    let lastSaved = this.hillshade();
    this.#hillshade.set({ ...lastSaved, ...changes });
    if (this.savingHillshade()) return;
    this.savingHillshade.set(true);
    try {
      // The slider can move again while a write is pending. Save the latest position.
      while (lastSaved !== this.hillshade()) {
        const next = this.hillshade();
        await window.desktopApi.settings.saveHillshade(next);
        lastSaved = next;
      }
    } catch (error) {
      this.#hillshade.set(lastSaved);
      toast.error(translate('settings.themeSaveFailed'));
      console.error(error);
    } finally {
      this.savingHillshade.set(false);
    }
  }

  async saveHomePoint(point: Waypoint | null) {
    await window.desktopApi.settings.saveHomePoint(point);
    this.#homePoint.set(point);
  }

  async savePlanActivities(enabled: boolean) {
    if (this.savingPlanActivities()) return;
    const previous = this.showPlanActivities();
    this.savingPlanActivities.set(true);
    this.#showPlanActivities.set(enabled);
    try {
      await window.desktopApi.settings.savePlanActivities(enabled);
    } catch (error) {
      this.#showPlanActivities.set(previous);
      console.error('Could not save plan activities preference.', error);
      toast.error(translate('settings.planActivitiesSaveFailed'));
    } finally {
      this.savingPlanActivities.set(false);
    }
  }

  async saveUniqueSections(enabled: boolean) {
    this.#showUniqueSections.set(enabled);
    try {
      await window.desktopApi.settings.saveUniqueSections(enabled);
    } catch (error) {
      console.error('Could not save unique sections preference.', error);
      toast.error(translate('settings.uniqueSectionsSaveFailed'));
    }
  }

  #applyLanguage(language: Language) {
    this.#language.set(language);
    this.#transloco.setActiveLang(language);
    document.documentElement.lang = language;
  }

  async saveLanguage(language: Language) {
    await window.desktopApi.settings.saveLanguage(language);
    this.#applyLanguage(language);
  }

  async saveAppTheme(theme: AppTheme) {
    await window.desktopApi.settings.saveAppTheme(theme);
    this.#appTheme.set(theme);
    this.#applyTheme(theme);
  }

  async saveMapTheme(theme: MapTheme) {
    await window.desktopApi.settings.saveMapTheme(theme);
    this.#mapTheme.set(theme);
  }

  async saveGarminApiKey(apiKey: string) {
    const result = await window.desktopApi.settings.saveGarminApiKey(apiKey);
    if (result.ok) this.#appStore.setGarminKeyStatus('configured');
    return result;
  }

  deleteAllData() {
    return window.desktopApi.settings.deleteAllData();
  }

  openLicenses() {
    return window.desktopApi.settings.openLicenses();
  }

  openLocalDataDirectory() {
    return window.desktopApi.settings.openLocalDataDirectory();
  }
}
