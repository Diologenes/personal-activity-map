import { type Routes } from '@angular/router';
import { ActivitiesComponent } from './pages/activities/activities.component';
import { SettingsComponent } from './pages/settings/settings.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./pages/map/map.component').then(({ MapComponent }) => MapComponent) },
  { path: 'activities', component: ActivitiesComponent },
  { path: 'settings', component: SettingsComponent },
  { path: '**', redirectTo: '' },
];
