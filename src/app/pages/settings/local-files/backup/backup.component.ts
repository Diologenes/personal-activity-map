import { Component, computed, inject, resource, signal } from '@angular/core';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButton } from '@spartan-ng/helm/button';
import { AppStore } from '../../../../app.store';

@Component({
  selector: 'app-backup',
  imports: [HlmButton, NgIcon, TranslocoPipe],
  providers: [provideIcons({ lucideDownload })],
  templateUrl: './backup.component.html',
})
export class BackupComponent {
  protected readonly store = inject(AppStore);
  readonly counts = resource({ loader: () => window.desktopApi.backup.counts() });
  protected readonly completed = signal(true);
  protected readonly planned = signal(true);

  protected readonly selection = computed(() => {
    if (!this.counts.hasValue()) return null;
    const counts = this.counts.value();
    const completed = counts.completed > 0 && this.completed();
    const planned = counts.planned > 0 && this.planned();
    return completed || planned ? { completed, planned } : null;
  });

  protected async create() {
    const selection = this.selection();
    if (!selection || this.store.isBusy()) return;
    let started = false;
    try {
      const token = await window.desktopApi.backup.selectDestination(selection);
      if (!token || this.store.isBusy()) return;
      started = true;
      this.store.setActivityOperation('backup');
      await window.desktopApi.backup.create(token);
      toast.success(translate('backup.created'));
    } catch (error) {
      console.error('Could not create backup.', error);
      toast.error(translate('backup.failed'));
    } finally {
      if (started) this.store.setActivityOperation(null);
    }
  }
}
