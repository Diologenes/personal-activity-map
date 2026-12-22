import { inject, Injectable, signal } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import type { ActivityListItem, ActivityWithRouteJson } from '../../shared/types/activity-list-item';
import type { ActivityRoute } from '../../shared/types/activity-route';
import type { ActivityImportErrorCode, ActivityImportResult } from '../../shared/types/desktop-api';
import { AppStore } from '../app.store';

const importErrorMessages: Record<ActivityImportErrorCode, string> = {
  'missing-api-key': 'Add your Garmin API key in Settings before importing activities.',
  'invalid-api-key': 'Your Garmin API key is invalid. Check or replace it in Settings.',
  'import-failed': 'Could not import activities from Garmin. Please try again.',
};

const parseActivity = ({ simplifiedRoute, ...activity }: ActivityWithRouteJson): ActivityListItem => {
  try {
    return { ...activity, simplifiedRoute: simplifiedRoute === null ? null : (JSON.parse(simplifiedRoute) as ActivityListItem['simplifiedRoute']) };
  } catch (error) {
    console.error(`Could not read route for activity ${activity.id}.`, error);
    return { ...activity, simplifiedRoute: null };
  }
};

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly _appStore = inject(AppStore);
  private readonly _importStatus = signal<string | undefined>(undefined);
  readonly importStatus = this._importStatus.asReadonly();

  async loadActivities() {
    try {
      const activities = await window.desktopApi.activities.list();
      this._appStore.setActivities(activities.map(parseActivity));
    } catch (error) {
      this._appStore.markActivityLoadFailed();
      console.error('Could not load activities.', error);
    } finally {
      if (this._appStore.activityOperation() === 'initialize-activity-list') this._appStore.setActivityOperation(null);
    }
  }

  async getRoute(id: number): Promise<ActivityRoute | null> {
    try {
      const route = await window.desktopApi.activities.getRoute(id);
      return route === null ? null : JSON.parse(route);
    } catch (error) {
      console.error(`Could not load route for activity ${id}.`, error);
      toast.error('Could not load the original route.');
      return null;
    }
  }

  async importGarmin() {
    if (this._appStore.activityActionsDisabled() || this._appStore.garminKeyStatus() !== 'configured') return false;
    this._appStore.setActivityOperation('garmin-import');
    try {
      let result: ActivityImportResult;
      try {
        result = await window.desktopApi.activities.importGarmin((status) => this._importStatus.set(status));
      } catch (error) {
        console.error('Garmin import failed.', error);
        result = { ok: false, code: 'import-failed' };
      }

      if (result.ok) {
        if (result.importedCount > 0) await this.refreshActivitiesAfterImport();
        this._appStore.recordCompletedActivityImport();
        toast.success(result.importedCount === 0 ? 'No new Garmin activities.' : `Saved ${result.importedCount} new Garmin activities.`);
      } else {
        if (result.code === 'missing-api-key') this._appStore.setGarminKeyStatus('missing');
        toast.error(importErrorMessages[result.code]);
      }
      return result.ok;
    } finally {
      this._importStatus.set(undefined);
      this._appStore.setActivityOperation(null);
    }
  }

  async importFit(files: readonly File[]) {
    if (this._appStore.activityActionsDisabled()) throw new Error('Wait for the current activity operation to finish.');
    this._appStore.setActivityOperation('fit-import');
    try {
      const result = await window.desktopApi.activities.importFit(files, (status) => this._importStatus.set(status));
      if (result.importedCount > 0) {
        await this.refreshActivitiesAfterImport();
        this._appStore.recordCompletedActivityImport();
      }
      const summary = `Imported ${result.importedCount} · Skipped ${result.skippedCount} · Failed ${result.failures.length}`;
      if (result.failures.length > 0) {
        toast.warning(summary, {
          description: result.failures.map(({ name, message }) => `${name} — ${message}`).join('\n'),
          classes: { description: '' },
          closeButton: true,
          duration: 20_000,
        });
      } else {
        toast.success(summary);
      }
      return result;
    } finally {
      this._importStatus.set(undefined);
      this._appStore.setActivityOperation(null);
    }
  }

  async deleteActivities(target: number | { deleteGarminDownloads: boolean }) {
    if (this._appStore.activityActionsDisabled()) return false;
    this._appStore.setActivityOperation(typeof target !== 'number' ? 'delete-all' : 'delete-one');
    try {
      if (typeof target !== 'number') {
        await window.desktopApi.activities.deleteAll(target.deleteGarminDownloads);
        this._appStore.setActivities([]);
        toast.success('All activities deleted.');
      } else {
        await window.desktopApi.activities.delete(target);
        this._appStore.removeActivity(target);
        toast.success('Activity deleted.');
      }
      return true;
    } catch (error) {
      if (typeof target !== 'number') {
        await this.loadActivities();
        toast.error('Could not complete deletion.');
        console.error(error);
      } else {
        toast.error(error instanceof Error ? error.message : 'Could not delete activity.');
      }
      return false;
    } finally {
      this._appStore.setActivityOperation(null);
    }
  }

  async setActivityHidden(id: number, hideActivity: boolean) {
    if (this._appStore.activityActionsDisabled()) return false;
    this._appStore.setActivityOperation('set-hidden');
    try {
      await window.desktopApi.activities.setHidden(id, hideActivity);
      this._appStore.setActivityHidden(id, hideActivity);
      return true;
    } catch (error) {
      console.error('Could not update activity visibility.', error);
      toast.error('Could not update activity visibility.');
      return false;
    } finally {
      this._appStore.setActivityOperation(null);
    }
  }

  private async refreshActivitiesAfterImport() {
    await this.loadActivities();
    if (this._appStore.activityLoadFailed()) toast.error('Activities were saved, but the list could not be refreshed.');
  }
}
