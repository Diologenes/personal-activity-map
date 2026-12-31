import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload, lucideEllipsisVertical, lucideTrash } from '@ng-icons/lucide';
import {
  HlmAlertDialog,
  HlmAlertDialogAction,
  HlmAlertDialogCancel,
  HlmAlertDialogContent,
  HlmAlertDialogDescription,
  HlmAlertDialogFooter,
  HlmAlertDialogHeader,
  HlmAlertDialogPortal,
  HlmAlertDialogTitle,
} from '@spartan-ng/helm/alert-dialog';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmButtonGroup } from '@spartan-ng/helm/button-group';
import { HlmDropdownMenu, HlmDropdownMenuGroup, HlmDropdownMenuItem, HlmDropdownMenuSeparator, HlmDropdownMenuTrigger } from '@spartan-ng/helm/dropdown-menu';
import { ManualImportDialogComponent } from '../manual-import-dialog/manual-import-dialog.component';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { AppStore } from '../../../app.store';
import { CompletedActivityService } from '../../../services/completed-activity.service';

@Component({
  selector: 'app-activity-actions',
  imports: [
    TranslocoPipe,
    HlmAlertDialog,
    HlmAlertDialogAction,
    HlmAlertDialogCancel,
    HlmAlertDialogContent,
    HlmAlertDialogDescription,
    HlmAlertDialogFooter,
    HlmAlertDialogHeader,
    HlmAlertDialogPortal,
    HlmAlertDialogTitle,
    HlmButton,
    HlmButtonGroup,
    HlmDropdownMenu,
    HlmDropdownMenuGroup,
    HlmDropdownMenuItem,
    HlmDropdownMenuSeparator,
    HlmDropdownMenuTrigger,
    HlmSwitch,
    NgIcon,
  ],
  providers: [provideIcons({ lucideTrash, lucideDownload, lucideEllipsisVertical })],
  templateUrl: './activity-actions.component.html',
})
export class ActivityActionsComponent {
  readonly #hlmDialogService = inject(HlmDialogService);
  readonly #completedActivityService = inject(CompletedActivityService);
  readonly #appStore = inject(AppStore);

  protected readonly actionsDisabled = this.#appStore.activityActionsDisabled;
  protected readonly garminDisabled = computed(() => this.#appStore.garminKeyStatus() !== 'configured');

  protected importGarmin() {
    return this.#completedActivityService.importGarmin();
  }

  protected openManualImportDialog() {
    this.#hlmDialogService.open(ManualImportDialogComponent, {
      showCloseButton: false,
      closeOnOutsidePointerEvents: false,
    });
  }

  protected deleteAllCompletedActivities(deleteGarminDownloads: boolean) {
    return this.#completedActivityService.deleteActivities({ deleteGarminDownloads });
  }
}
