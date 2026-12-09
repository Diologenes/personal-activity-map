import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import type { ActivityListItem } from '../shared/types/activity-list-item';
import type { ActivityImportResult } from '../shared/types/garmin-map-api';

type AppState = {
  activities: readonly ActivityListItem[];
  activityStatus: 'loading' | 'ready' | 'error';
  garminKeyStatus: 'loading' | 'missing' | 'configured' | 'error';
  garminImport: 'idle' | 'importing' | ActivityImportResult;
  activityOperation: 'fit-import' | 'delete-one' | 'delete-all' | 'set-hidden' | null;
  completedActivityImports: number;
};

const initialState: AppState = {
  activities: [],
  activityStatus: 'loading',
  garminKeyStatus: 'loading',
  garminImport: 'idle',
  activityOperation: null,
  completedActivityImports: 0,
};

export const AppStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ activities, activityStatus, garminImport, activityOperation }) => ({
    visibleActivities: () => activities().filter(({ hideActivity }) => !hideActivity),
    isImportingGarmin: () => garminImport() === 'importing',
    activityActionsDisabled: () => activityStatus() === 'loading' || garminImport() === 'importing' || activityOperation() !== null,
  })),
  withMethods((store) => ({
    setActivities(activities: readonly ActivityListItem[]) {
      patchState(store, { activities, activityStatus: 'ready' });
    },
    setActivityStatus(activityStatus: AppState['activityStatus']) {
      patchState(store, { activityStatus });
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
    setGarminImport(garminImport: AppState['garminImport']) {
      patchState(store, { garminImport });
    },
    setActivityOperation(activityOperation: AppState['activityOperation']) {
      patchState(store, { activityOperation });
    },
    recordCompletedActivityImport() {
      patchState(store, ({ completedActivityImports }) => ({ completedActivityImports: completedActivityImports + 1 }));
    },
  })),
);
