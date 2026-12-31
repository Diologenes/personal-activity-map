import { provideTransloco, TranslocoService } from '@jsverse/transloco';
import de from '../i18n/de.json';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import { isDevMode, inject, provideAppInitializer, type ApplicationConfig } from '@angular/core';
import { provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';
import { routes } from './app.routes';
import { CompletedActivityService } from './services/completed-activity.service';
import { SettingsService } from './services/settings.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withHashLocation(), withComponentInputBinding()),
    provideSpartanHlm(),
    provideTransloco({ config: { availableLangs: ['en', 'de', 'fr'], defaultLang: 'en', reRenderOnLangChange: true, prodMode: !isDevMode() } }),
    provideAppInitializer(() => {
      const transloco = inject(TranslocoService);
      transloco.setTranslation(en, 'en');
      transloco.setTranslation(de, 'de');
      transloco.setTranslation(fr, 'fr');
      void inject(CompletedActivityService).loadCompletedActivities();
      return inject(SettingsService).loadSettings();
    }),
  ],
};
