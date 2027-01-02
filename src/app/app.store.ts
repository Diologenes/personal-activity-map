import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import type { CompletedActivityListItem } from '../shared/types/completed-activity-list-item';

type AppState = {
  completedActivities: readonly CompletedActivityListItem[];
  activityLoadFailed: boolean;
  garminKeyStatus: 'loading' | 'missing' | 'configured' | 'error';
  activityOperation: 'initialize-activity-list' | 'backup' | 'restore' | 'import' | 'delete-one' | 'delete-all' | 'set-hidden' | null;
  completedActivityImports: number;
};

const initialState: AppState = {
  completedActivities: [],
  activityLoadFailed: false,
  garminKeyStatus: 'loading',
  activityOperation: 'initialize-activity-list',
  completedActivityImports: 0,
};

export const AppStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ completedActivities, activityLoadFailed, activityOperation }) => ({
    visibleCompletedActivities: () => completedActivities().filter(({ hideActivity }) => !hideActivity),
    activityStatus: (): 'loading' | 'ready' | 'error' => {
      if (activityOperation() === 'initialize-activity-list') return 'loading';
      return activityLoadFailed() ? 'error' : 'ready';
    },
    isBusy: () => activityOperation() !== null,
    isImporting: () => activityOperation() === 'import',
  })),
  withMethods((store) => ({
    setCompletedActivities(completedActivities: readonly CompletedActivityListItem[]) {
      patchState(store, { completedActivities, activityLoadFailed: false });
    },
    markActivityLoadFailed() {
      patchState(store, { activityLoadFailed: true });
    },
    removeCompletedActivity(id: string) {
      patchState(store, ({ completedActivities }) => ({ completedActivities: completedActivities.filter((activity) => activity.id !== id) }));
    },
    setCompletedActivityHidden(id: string, hideActivity: boolean) {
      patchState(store, ({ completedActivities }) => ({
        completedActivities: completedActivities.map((activity) => (activity.id === id ? { ...activity, hideActivity } : activity)),
      }));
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
