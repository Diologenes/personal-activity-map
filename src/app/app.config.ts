import { inject, provideAppInitializer, type ApplicationConfig } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';
import { routes } from './app.routes';
import { ActivityService } from './services/activity.service';
import { SettingsService } from './services/settings.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withHashLocation()),
    provideSpartanHlm(),
    provideAppInitializer(() => {
      void inject(ActivityService).loadActivities();
      void inject(SettingsService).loadGarminKeyStatus();
    }),
  ],
};
