import { translate } from '@jsverse/transloco';
import { inject, Injectable, signal } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import type { CompletedActivityListItem, CompletedActivityWithRouteJson } from '../../shared/types/completed-activity-list-item';
import type { CompletedActivityRoute } from '../../shared/types/completed-activity-route';
import type { FileImportErrorCode, GarminImportErrorCode } from '../../shared/types/completed-activity-import';
import { AppStore } from '../app.store';

const garminImportErrorMessages: Record<GarminImportErrorCode, string> = {
  'missing-api-key': 'activities.missingApiKey',
  'invalid-api-key': 'activities.invalidApiKey',
  'import-failed': 'activities.garminImportFailed',
};

const fileImportErrorMessages: Record<FileImportErrorCode, string> = {
  'unsupported-file': 'activities.unsupportedFile',
  'invalid-fit': 'activities.invalidFit',
  'missing-session': 'activities.missingSession',
  'invalid-gzip': 'activities.invalidGzip',
  'invalid-gpx': 'activities.invalidGpx',
  'missing-track': 'activities.missingTrack',
  'missing-track-time': 'activities.missingTrackTime',
  'read-failed': 'activities.readFailed',
};

const parseCompletedActivity = ({ simplifiedRoute, ...activity }: CompletedActivityWithRouteJson): CompletedActivityListItem => {
  try {
    return { ...activity, simplifiedRoute: simplifiedRoute === null ? null : (JSON.parse(simplifiedRoute) as CompletedActivityListItem['simplifiedRoute']) };
  } catch (error) {
    console.error(`Could not read route for activity ${activity.id}.`, error);
    return { ...activity, simplifiedRoute: null };
  }
};

@Injectable({ providedIn: 'root' })
export class CompletedActivityService {
  readonly #appStore = inject(AppStore);
  readonly #importStatus = signal<string | undefined>(undefined);
  readonly importStatus = this.#importStatus.asReadonly();

  async loadCompletedActivities() {
    try {
      const completedActivities = await window.desktopApi.completedActivities.list();
      this.#appStore.setCompletedActivities(completedActivities.map(parseCompletedActivity));
    } catch (error) {
      this.#appStore.markActivityLoadFailed();
      console.error('Could not load activities.', error);
    } finally {
      if (this.#appStore.activityOperation() === 'initialize-activity-list') this.#appStore.setActivityOperation(null);
    }
  }

  async getRoute(id: string): Promise<CompletedActivityRoute | null> {
    try {
      return await window.desktopApi.completedActivities.getRoute(id);
    } catch (error) {
      console.error(`Could not load route for activity ${id}.`, error);
      toast.error(translate('activities.originalRouteLoadFailed'));
      return null;
    }
  }

  getUniqueSections(id: string) {
    return window.desktopApi.completedActivities.getUniqueSections(id);
  }

  async importGarmin() {
    if (this.#appStore.garminKeyStatus() !== 'configured') return false;
    return this.#runImport('activities.garminImportFailed', async () => {
      const result = await window.desktopApi.completedActivities.importGarmin((status) => this.#importStatus.set(status));
      if (!result.ok) {
        if (result.code === 'missing-api-key') this.#appStore.setGarminKeyStatus('missing');
        toast.error(translate(garminImportErrorMessages[result.code]));
        return false;
      }

      if (result.importedCount > 0) await this.#refreshActivitiesAfterImport();
      this.#appStore.recordCompletedActivityImport();
      toast.success(result.importedCount === 0 ? translate('activities.noNewGarminActivities') : translate('activities.saved', { count: result.importedCount }));
      return true;
    });
  }

  importFiles(files: readonly File[]) {
    return this.#runImport('activities.fileImportFailed', async () => {
      const result = await window.desktopApi.completedActivities.importFiles(files, (fileName) => this.#importStatus.set(translate('activities.processingFile', { fileName })));
      if (result.importedCount > 0) {
        await this.#refreshActivitiesAfterImport();
        this.#appStore.recordCompletedActivityImport();
      }
      const summary = translate('activities.summary', { imported: result.importedCount, skipped: result.skippedCount, failed: result.failures.length });
      if (result.failures.length > 0) {
        toast.warning(summary, {
          description: result.failures.map(({ name, code }) => `${name} — ${translate(fileImportErrorMessages[code])}`).join('\n'),
          classes: { description: '' },
          closeButton: true,
          duration: 20_000,
        });
      } else {
        toast.success(summary);
      }
      return result;
    });
  }

  async #runImport<T>(errorKey: string, operation: () => Promise<T>) {
    if (this.#appStore.activityActionsDisabled()) {
      toast.error(translate('activities.operationInProgress'));
      return false;
    }
    this.#appStore.setActivityOperation('import');
    try {
      return await operation();
    } catch (error) {
      console.error('Activity import failed.', error);
      toast.error(translate(errorKey));
      return false;
    } finally {
      this.#importStatus.set(undefined);
      this.#appStore.setActivityOperation(null);
    }
  }

  async deleteActivities(target: string | { deleteGarminDownloads: boolean }) {
    if (this.#appStore.activityActionsDisabled()) return false;
    this.#appStore.setActivityOperation(typeof target !== 'string' ? 'delete-all' : 'delete-one');
    try {
      if (typeof target !== 'string') {
        await window.desktopApi.completedActivities.deleteAll(target.deleteGarminDownloads);
        this.#appStore.setCompletedActivities([]);
        toast.success(translate('activities.allActivitiesDeleted'));
      } else {
        await window.desktopApi.completedActivities.delete(target);
        this.#appStore.removeCompletedActivity(target);
        toast.success(translate('activities.activityDeleted'));
      }
      return true;
    } catch (error) {
      if (typeof target !== 'string') {
        await this.loadCompletedActivities();
        toast.error(translate('activities.couldNotCompleteDeletion'));
        console.error(error);
      } else {
        toast.error(error instanceof Error ? error.message : translate('activities.couldNotDeleteActivity'));
      }
      return false;
    } finally {
      this.#appStore.setActivityOperation(null);
    }
  }

  async setCompletedActivityHidden(id: string, hideActivity: boolean) {
    if (this.#appStore.activityActionsDisabled()) return false;
    this.#appStore.setActivityOperation('set-hidden');
    try {
      await window.desktopApi.completedActivities.setHidden(id, hideActivity);
      this.#appStore.setCompletedActivityHidden(id, hideActivity);
      return true;
    } catch (error) {
      console.error('Could not update activity visibility.', error);
      toast.error(translate('activities.couldNotUpdateActivityVisibility'));
      return false;
    } finally {
      this.#appStore.setActivityOperation(null);
    }
  }

  async #refreshActivitiesAfterImport() {
    await this.loadCompletedActivities();
    if (this.#appStore.activityLoadFailed()) toast.error(translate('activities.refreshFailed'));
  }
}
