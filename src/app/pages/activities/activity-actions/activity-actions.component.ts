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
import { ActivityService } from '../../../services/activity.service';

@Component({
  selector: 'app-activity-actions',
  imports: [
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
  private readonly _hlmDialogService = inject(HlmDialogService);
  private readonly _activityService = inject(ActivityService);
  private readonly _appStore = inject(AppStore);

  protected readonly actionsDisabled = this._appStore.activityActionsDisabled;
  protected readonly garminDisabled = computed(() => this._appStore.garminKeyStatus() !== 'configured');

  protected importGarmin() {
    return this._activityService.importGarmin();
  }

  protected openManualImportDialog() {
    this._hlmDialogService.open(ManualImportDialogComponent, {
      showCloseButton: false,
      closeOnOutsidePointerEvents: false,
    });
  }

  protected deleteAllActivities(deleteGarminDownloads: boolean) {
    return this._activityService.deleteActivities({ deleteGarminDownloads });
  }
}
