import { type Routes } from '@angular/router';
import { ActivitiesComponent } from './pages/activities/activities.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { GeneralComponent } from './pages/settings/general/general.component';
import { LocalFilesComponent } from './pages/settings/local-files/local-files.component';
import { AppearanceComponent } from './pages/settings/appearance/appearance.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./pages/map/map.component').then(({ MapComponent }) => MapComponent) },
  { path: 'activities', component: ActivitiesComponent },
  {
    path: 'settings',
    component: SettingsComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'general' },
      { path: 'general', component: GeneralComponent },
      { path: 'local-files', component: LocalFilesComponent },
      { path: 'appearance', component: AppearanceComponent },
    ],
  },
  { path: '**', redirectTo: '' },
];
