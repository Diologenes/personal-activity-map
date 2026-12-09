import { Component, inject, signal } from '@angular/core';
import { FormRoot, form, minLength } from '@angular/forms/signals';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialogClose, HlmDialogDescription, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@spartan-ng/helm/dialog';
import { HlmInput, HlmInputImports } from '@spartan-ng/helm/input';
import { ActivityService } from '../../../services/activity.service';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';

@Component({
  selector: 'app-manual-import-dialog',
  imports: [FormRoot, HlmButton, HlmDialogClose, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle, HlmInput, HlmDialogDescription, HlmInputImports, HlmFieldImports],
  templateUrl: './manual-import-dialog.component.html',
  host: {
    class: 'flex flex-col gap-4',
  },
})
export class ManualImportDialogComponent {
  private readonly _dialogRef = inject(BrnDialogRef);
  private readonly _activityService = inject(ActivityService);

  private readonly importModel = signal<{ files: File[] }>({ files: [] });
  protected readonly importForm = form(this.importModel, (path) => minLength(path.files, 1), {
    submission: {
      action: (field) => this.importFiles(field().value().files),
    },
  });
  protected readonly error = signal(false);

  protected selectFiles(files: FileList | null) {
    this.importForm.files().value.set(Array.from(files ?? []));
    this.error.set(false);
  }

  private async importFiles(files: File[]) {
    this.error.set(false);
    try {
      await this._activityService.importFit(files);
      this._dialogRef.close();
    } catch (error) {
      console.error('Manual FIT import failed.', error);
      this.error.set(true);
    }
  }
}
