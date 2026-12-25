import { provideTransloco, TranslocoService } from '@jsverse/transloco';
import de from '../i18n/de.json';
import en from '../i18n/en.json';
import { isDevMode, inject, provideAppInitializer, type ApplicationConfig } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';
import { routes } from './app.routes';
import { ActivityService } from './services/activity.service';
import { SettingsService } from './services/settings.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withHashLocation()),
    provideSpartanHlm(),
    provideTransloco({ config: { availableLangs: ['en', 'de'], defaultLang: 'en', reRenderOnLangChange: true, prodMode: !isDevMode() } }),
    provideAppInitializer(() => {
      const transloco = inject(TranslocoService);
      transloco.setTranslation(en, 'en');
      transloco.setTranslation(de, 'de');
      void inject(ActivityService).loadActivities();
      return inject(SettingsService).loadSettings();
    }),
  ],
};
