import { inject } from '@angular/core';
import { type CanActivateFn, type CanDeactivateFn, RedirectCommand, type ResolveFn, Router, type Routes } from '@angular/router';
import { translate } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import type { PlannedActivity } from '../shared/types/planning';
import { CompletedActivitiesComponent } from './pages/activities/completed-activities.component';
import type { PlanComponent } from './pages/plan/plan.component';
import { AppearanceComponent } from './pages/settings/appearance/appearance.component';
import { DeleteAllDataComponent } from './pages/settings/delete-all-data/delete-all-data.component';
import { GeneralComponent } from './pages/settings/general/general.component';
import { LocalFilesComponent } from './pages/settings/local-files/local-files.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { SettingsService } from './services/settings.service';

const planningGuard: CanActivateFn = () => inject(SettingsService).planningEnabled() || inject(Router).parseUrl('/activities');
const leaveGuard: CanDeactivateFn<PlanComponent> = (component) => component.canLeave();

const loadPlanner = () => import('./pages/plan/plan.component').then(({ PlanComponent }) => PlanComponent);
const loadPlannedActivity: ResolveFn<PlannedActivity> = async (route) => {
  const router = inject(Router);
  const id = Number(route.paramMap.get('id'));
  const plannedActivity = await window.desktopApi.planning.get(id).catch(() => null);
  if (plannedActivity) return plannedActivity;
  toast.error(translate('plan.loadFailed'));
  return new RedirectCommand(router.parseUrl('/activities/planned'));
};

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./pages/map/map.component').then(({ MapComponent }) => MapComponent) },
  { path: 'plan', canActivate: [planningGuard], canDeactivate: [leaveGuard], loadComponent: loadPlanner },
  { path: 'plan/:id', canActivate: [planningGuard], canDeactivate: [leaveGuard], resolve: { plannedActivity: loadPlannedActivity }, loadComponent: loadPlanner },
  {
    path: 'activities/planned',
    loadComponent: () => import('./pages/activities/planned/planned-activities.component').then(({ PlannedActivitiesComponent }) => PlannedActivitiesComponent),
  },
  { path: 'activities', component: CompletedActivitiesComponent },
  {
    path: 'settings',
    component: SettingsComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'general' },
      { path: 'general', component: GeneralComponent },
      {
        path: 'routing',
        loadComponent: () => import('./pages/settings/routing/routing-settings.component').then(({ RoutingSettingsComponent }) => RoutingSettingsComponent),
      },
      {
        path: 'home-point',
        loadComponent: () => import('./pages/settings/home-point/home-point.component').then(({ HomePointComponent }) => HomePointComponent),
      },
      { path: 'local-files', component: LocalFilesComponent },
      { path: 'appearance', component: AppearanceComponent },
      { path: 'delete-all-data', component: DeleteAllDataComponent },
    ],
  },
  { path: '**', redirectTo: '' },
];
