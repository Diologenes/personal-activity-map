import { CdkMenu } from '@angular/cdk/menu';
import { Component, output, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { HlmDropdownMenu, HlmDropdownMenuGroup, HlmDropdownMenuItem, HlmDropdownMenuSeparator } from '@spartan-ng/helm/dropdown-menu';

@Component({
  selector: 'app-start-adventure-popup',
  imports: [TranslocoPipe, HlmDropdownMenu, HlmDropdownMenuGroup, HlmDropdownMenuItem, HlmDropdownMenuSeparator],
  host: { class: 'block', tabindex: '-1', '(focus)': 'focusMenu()', '(keydown.escape)': 'dismiss.emit()' },
  template: `
    <div hlmDropdownMenu [sideOffset]="0">
      <hlm-dropdown-menu-group>
        <button hlmDropdownMenuItem type="button" class="justify-between" (triggered)="start.emit()">
          {{ 'map.startAdventureHere' | transloco }}
        </button>
      </hlm-dropdown-menu-group>
      <hlm-dropdown-menu-separator role="separator" />
      <button hlmDropdownMenuItem type="button" class="justify-center" (triggered)="dismiss.emit()">
        {{ 'common.cancel' | transloco }}
      </button>
    </div>
  `,
})
export class StartAdventurePopupComponent {
  private readonly menu = viewChild.required(HlmDropdownMenu, { read: CdkMenu });

  protected focusMenu(): void {
    this.menu().focusFirstItem();
  }

  readonly start = output<void>();
  readonly dismiss = output<void>();
}
