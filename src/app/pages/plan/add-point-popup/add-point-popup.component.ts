import { CdkMenu } from '@angular/cdk/menu';
import { Component, input, output, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { HlmDropdownMenu, HlmDropdownMenuGroup, HlmDropdownMenuItem, HlmDropdownMenuSeparator } from '@spartan-ng/helm/dropdown-menu';
import { WaypointBadgeComponent } from '../waypoint-badge/waypoint-badge.component';

@Component({
  selector: 'app-add-point-popup',
  imports: [TranslocoPipe, HlmDropdownMenu, HlmDropdownMenuGroup, HlmDropdownMenuItem, HlmDropdownMenuSeparator, WaypointBadgeComponent],
  host: { class: 'block', tabindex: '-1', '(focus)': 'focusMenu()', '(keydown.escape)': 'dismiss.emit()' },
  templateUrl: './add-point-popup.component.html',
})
export class AddPointPopupComponent {
  private readonly menu = viewChild.required(HlmDropdownMenu, { read: CdkMenu });

  protected focusMenu(): void {
    this.menu().focusFirstItem();
  }

  readonly onRoute = input.required<boolean>();
  readonly roundTrip = input.required<boolean>();
  readonly index = input.required<number>();
  readonly last = input.required<number>();
  readonly canPrepend = input.required<boolean>();
  readonly canExtend = input.required<boolean>();
  readonly canInsert = input.required<boolean>();
  readonly choose = output<'start' | 'prepend' | 'extend' | 'insert'>();
  readonly dismiss = output<void>();
}
