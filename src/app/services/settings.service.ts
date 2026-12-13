import { inject, Injectable } from '@angular/core';
import { AppStore } from '../app.store';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly _appStore = inject(AppStore);

  async loadGarminKeyStatus() {
    try {
      const configured = await window.desktopApi.settings.hasGarminApiKey();
      if (this._appStore.garminKeyStatus() === 'loading') {
        this._appStore.setGarminKeyStatus(configured ? 'configured' : 'missing');
      }
    } catch (error) {
      if (this._appStore.garminKeyStatus() === 'loading') this._appStore.setGarminKeyStatus('error');
      console.error('Could not load Garmin API key status.', error);
    }
  }

  async saveGarminApiKey(apiKey: string) {
    const result = await window.desktopApi.settings.saveGarminApiKey(apiKey);
    if (result.ok) this._appStore.setGarminKeyStatus('configured');
    return result;
  }

  openLicenses() {
    return window.desktopApi.settings.openLicenses();
  }

  openLocalDataDirectory() {
    return window.desktopApi.settings.openLocalDataDirectory();
  }
}
