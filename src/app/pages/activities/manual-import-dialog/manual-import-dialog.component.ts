import { TranslocoPipe } from '@jsverse/transloco';
import { Component, inject, signal } from '@angular/core';
import { FormRoot, form, minLength } from '@angular/forms/signals';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialogClose, HlmDialogDescription, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@spartan-ng/helm/dialog';
import { HlmInput, HlmInputImports } from '@spartan-ng/helm/input';
import { ActivityService } from '../../../services/activity.service';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload } from '@ng-icons/lucide';

@Component({
  selector: 'app-manual-import-dialog',
  imports: [
    TranslocoPipe,
    FormRoot,
    HlmButton,
    HlmDialogClose,
    HlmDialogFooter,
    HlmDialogHeader,
    HlmDialogTitle,
    HlmInput,
    HlmDialogDescription,
    HlmInputImports,
    HlmFieldImports,
    NgIcon,
  ],
  providers: [provideIcons({ lucideDownload })],
  templateUrl: './manual-import-dialog.component.html',
  host: {
    class: 'flex flex-col gap-4',
  },
})
export class ManualImportDialogComponent {
  readonly #dialogRef = inject(BrnDialogRef);
  readonly #activityService = inject(ActivityService);

  readonly #importModel = signal<{ files: File[] }>({ files: [] });
  protected readonly importForm = form(this.#importModel, (path) => minLength(path.files, 1), {
    submission: {
      action: (field) => this.#importFiles(field().value().files),
    },
  });

  protected selectFiles(files: FileList | null) {
    this.importForm.files().value.set(Array.from(files ?? []));
  }

  async #importFiles(files: File[]) {
    this.#dialogRef.close();
    await this.#activityService.importFit(files);
  }
}
