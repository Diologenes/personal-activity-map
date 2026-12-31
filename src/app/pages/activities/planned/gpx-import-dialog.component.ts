import { TranslocoPipe } from '@jsverse/transloco';
import { Component, inject, signal } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialogClose, HlmDialogDescription, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@spartan-ng/helm/dialog';
import { HlmInput } from '@spartan-ng/helm/input';

import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { HlmField } from '@spartan-ng/helm/field';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload } from '@ng-icons/lucide';

@Component({
  selector: 'app-gpx-import-dialog',
  imports: [TranslocoPipe, HlmButton, HlmDialogClose, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle, HlmInput, HlmDialogDescription, HlmField, NgIcon],
  providers: [provideIcons({ lucideDownload })],
  templateUrl: './gpx-import-dialog.component.html',
  host: {
    class: 'flex flex-col gap-4',
  },
})
export class GpxImportDialogComponent {
  protected readonly dialogRef = inject(BrnDialogRef<File>);
  protected readonly file = signal<File | undefined>(undefined);
}
