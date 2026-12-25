import { translate, TranslocoService } from '@jsverse/transloco';
import { computed, inject, Injectable, signal } from '@angular/core';
import { defaultRemoteConfig, type Language, type MapTheme } from '../../shared/schemas/app-settings.schema';
import { toast } from '@spartan-ng/brain/sonner';
import { AppStore } from '../app.store';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly #transloco = inject(TranslocoService);
  readonly #language = signal<Language>('en');
  readonly language = this.#language.asReadonly();
  readonly #appStore = inject(AppStore);

  readonly #showUniqueSections = signal(false);
  readonly showUniqueSections = this.#showUniqueSections.asReadonly();

  readonly #theme = signal<MapTheme>('default');
  readonly mapTheme = this.#theme.asReadonly();

  readonly #remoteConfig = signal(defaultRemoteConfig);
  readonly remoteConfig = this.#remoteConfig.asReadonly();
  readonly valhallaEnabled = computed(() => this.remoteConfig().enabled && this.remoteConfig().valhallaEnabled);

  async loadSettings() {
    try {
      const { hasGarminApiKey, language, mapTheme, showUniqueSections, remoteConfig } = await window.desktopApi.settings.list();
      this.#applyLanguage(language);
      this.#theme.set(mapTheme);
      this.#showUniqueSections.set(showUniqueSections);
      this.#remoteConfig.set(remoteConfig);
      this.#appStore.setGarminKeyStatus(hasGarminApiKey ? 'configured' : 'missing');
    } catch (error) {
      this.#appStore.setGarminKeyStatus('error');
      console.error('Could not load settings.', error);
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
