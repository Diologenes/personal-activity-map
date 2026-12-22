import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import type { ActivityListItem } from '../shared/types/activity-list-item';

type AppState = {
  activities: readonly ActivityListItem[];
  activityLoadFailed: boolean;
  garminKeyStatus: 'loading' | 'missing' | 'configured' | 'error';
  activityOperation: 'initialize-activity-list' | 'garmin-import' | 'fit-import' | 'delete-one' | 'delete-all' | 'set-hidden' | null;
  completedActivityImports: number;
};

const initialState: AppState = {
  activities: [],
  activityLoadFailed: false,
  garminKeyStatus: 'loading',
  activityOperation: 'initialize-activity-list',
  completedActivityImports: 0,
};

export const AppStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ activities, activityLoadFailed, activityOperation }) => ({
    visibleActivities: () => activities().filter(({ hideActivity }) => !hideActivity),
    activityStatus: (): 'loading' | 'ready' | 'error' => {
      if (activityOperation() === 'initialize-activity-list') return 'loading';
      return activityLoadFailed() ? 'error' : 'ready';
    },
    activityActionsDisabled: () => activityOperation() !== null,
    isImporting: () => activityOperation() === 'garmin-import' || activityOperation() === 'fit-import',
  })),
  withMethods((store) => ({
    setActivities(activities: readonly ActivityListItem[]) {
      patchState(store, { activities, activityLoadFailed: false });
    },
    markActivityLoadFailed() {
      patchState(store, { activityLoadFailed: true });
    },
    removeActivity(id: number) {
      patchState(store, ({ activities }) => ({ activities: activities.filter((activity) => activity.id !== id) }));
    },
    setActivityHidden(id: number, hideActivity: boolean) {
      patchState(store, ({ activities }) => ({ activities: activities.map((activity) => (activity.id === id ? { ...activity, hideActivity } : activity)) }));
    },
    setGarminKeyStatus(garminKeyStatus: AppState['garminKeyStatus']) {
      patchState(store, { garminKeyStatus });
    },
    setActivityOperation(activityOperation: AppState['activityOperation']) {
      patchState(store, { activityOperation });
    },
    recordCompletedActivityImport() {
      patchState(store, ({ completedActivityImports }) => ({ completedActivityImports: completedActivityImports + 1 }));
    },
  })),
);
