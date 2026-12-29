import { translate, TranslocoService } from '@jsverse/transloco';
import { inject, Injectable, signal } from '@angular/core';
import {
  defaultRemoteConfig,
  HillshadeSchema,
  type Hillshade,
  DrivePreferencesSchema,
  type AppTheme,
  type DrivePreferences,
  type Language,
  type MapTheme,
} from '../../shared/schemas/app-settings.schema';
import { toast } from '@spartan-ng/brain/sonner';
import type { Waypoint } from '../../shared/types/planning';
import { AppStore } from '../app.store';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly #transloco = inject(TranslocoService);
  readonly #language = signal<Language>('en');
  readonly language = this.#language.asReadonly();
  readonly #appStore = inject(AppStore);

  readonly #homePoint = signal<Waypoint | null>(null);
  readonly homePoint = this.#homePoint.asReadonly();
  readonly #drivePreferences = signal(DrivePreferencesSchema.parse({}));
  readonly drivePreferences = this.#drivePreferences.asReadonly();
  readonly savingDrivePreferences = signal(false);

  readonly savingPlanActivities = signal(false);
  readonly #showPlanActivities = signal(true);
  readonly #showUniqueSections = signal(false);
  readonly showPlanActivities = this.#showPlanActivities.asReadonly();
  readonly showUniqueSections = this.#showUniqueSections.asReadonly();

  readonly #appTheme = signal<AppTheme>('dark');
  readonly appTheme = this.#appTheme.asReadonly();

  readonly #contours = signal(false);
  readonly contours = this.#contours.asReadonly();
  readonly savingContours = signal(false);

  readonly #hillshade = signal(HillshadeSchema.parse({}));
  readonly hillshade = this.#hillshade.asReadonly();
  readonly savingHillshade = signal(false);

  readonly #theme = signal<MapTheme>('default');
  readonly mapTheme = this.#theme.asReadonly();

  readonly #remoteConfig = signal(defaultRemoteConfig);
  readonly remoteConfig = this.#remoteConfig.asReadonly();

  #applyTheme(theme: AppTheme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  async loadSettings() {
    try {
      const { appTheme, drivePreferences, hasGarminApiKey, homePoint, contours, hillshade, language, mapTheme, showPlanActivities, showUniqueSections, remoteConfig } =
        await window.desktopApi.settings.list();
      this.#homePoint.set(homePoint);
      this.#drivePreferences.set(drivePreferences);
      this.#applyLanguage(language);
      this.#appTheme.set(appTheme);
      this.#applyTheme(appTheme);
      this.#theme.set(mapTheme);
      this.#contours.set(contours);
      this.#hillshade.set(hillshade);
      this.#showPlanActivities.set(showPlanActivities);
      this.#showUniqueSections.set(showUniqueSections);
      this.#remoteConfig.set(remoteConfig);
      this.#appStore.setGarminKeyStatus(hasGarminApiKey ? 'configured' : 'missing');
    } catch (error) {
      this.#appStore.setGarminKeyStatus('error');
      console.error('Could not load settings.', error);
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
    let saved = this.hillshade();
    this.#hillshade.set({ ...saved, ...changes });
    if (this.savingHillshade()) return;
    this.savingHillshade.set(true);
    try {
      // The slider can move again while a write is pending. Save the latest position.
      while (saved !== this.hillshade()) {
        const next = this.hillshade();
        await window.desktopApi.settings.saveHillshade(next);
        saved = next;
      }
    } catch (error) {
      this.#hillshade.set(saved);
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
    this.#theme.set(theme);
  }

  async saveGarminApiKey(apiKey: string) {
    const result = await window.desktopApi.settings.saveGarminApiKey(apiKey);
    if (result.ok) this.#appStore.setGarminKeyStatus('configured');
    return result;
  }

  openLicenses() {
    return window.desktopApi.settings.openLicenses();
  }

  openLocalDataDirectory() {
    return window.desktopApi.settings.openLocalDataDirectory();
  }
}
