import { Component, inject, output, signal } from '@angular/core';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideUpload, lucideInfo, lucideTriangleAlert } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlert, HlmAlertDescription, HlmAlertTitle } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import type { RestoreResult } from '../../../../../shared/types/backup';
import { AppStore } from '../../../../app.store';
import { CompletedActivityService } from '../../../../services/completed-activity.service';

@Component({
  selector: 'app-restore',
  imports: [HlmButton, NgIcon, TranslocoPipe, HlmAlert, HlmAlertDescription, HlmAlertTitle],
  providers: [provideIcons({ lucideUpload, lucideInfo, lucideTriangleAlert })],
  templateUrl: './restore.component.html',
})
export class RestoreComponent {
  readonly restored = output<void>();
  readonly #activities = inject(CompletedActivityService);
  protected readonly store = inject(AppStore);
  protected readonly notice = signal<Exclude<RestoreResult, { status: 'restored' }> | null>(null);

  protected async restore(confirmation?: string) {
    if (this.store.isBusy()) return;
    this.notice.set(null);
    let started = false;
    try {
      const token = confirmation ?? (await window.desktopApi.backup.selectSource());
      if (!token || this.store.isBusy()) return;
      started = true;
      this.store.setActivityOperation('restore');
      const result = await window.desktopApi.backup.restore(token);
      if (result.status !== 'restored') {
        this.notice.set(result);
        return;
      }
      if (result.restored) {
        await this.#activities.loadCompletedActivities();
        this.store.recordCompletedActivityImport();
        this.restored.emit();
      }
      toast.success(translate('restore.success', { restored: result.restored, skipped: result.skipped }));
    } catch (error) {
      console.error('Could not restore backup.', error);
      toast.error(translate('restore.failed'));
    } finally {
      if (started) this.store.setActivityOperation(null);
    }
  }
}
