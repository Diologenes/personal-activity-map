import { computed, inject, Injectable, signal } from '@angular/core';
import { defaultRemoteConfig, type MapTheme } from '../../shared/schemas/app-settings.schema';
import { toast } from '@spartan-ng/brain/sonner';
import { AppStore } from '../app.store';

@Injectable({ providedIn: 'root' })
export class SettingsService {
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
      const { hasGarminApiKey, mapTheme, showUniqueSections, remoteConfig } = await window.desktopApi.settings.list();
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
      toast.error('Could not save the Unique sections setting.');
    }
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
