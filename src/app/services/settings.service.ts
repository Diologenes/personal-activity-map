import { computed, inject, Injectable, signal } from '@angular/core';
import { defaultRemoteConfig, type MapTheme } from '../../shared/schemas/app-settings.schema';
import { AppStore } from '../app.store';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly #appStore = inject(AppStore);

  readonly #theme = signal<MapTheme>('default');
  readonly mapTheme = this.#theme.asReadonly();

  readonly #remoteConfig = signal(defaultRemoteConfig);
  readonly remoteConfig = this.#remoteConfig.asReadonly();
  readonly valhallaEnabled = computed(() => this.remoteConfig().enabled && this.remoteConfig().valhallaEnabled);

  async loadSettings() {
    try {
      const { hasGarminApiKey, mapTheme, remoteConfig } = await window.desktopApi.settings.list();
      this.#theme.set(mapTheme);
      this.#remoteConfig.set(remoteConfig);
      this.#appStore.setGarminKeyStatus(hasGarminApiKey ? 'configured' : 'missing');
    } catch (error) {
      this.#appStore.setGarminKeyStatus('error');
      console.error('Could not load settings.', error);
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
