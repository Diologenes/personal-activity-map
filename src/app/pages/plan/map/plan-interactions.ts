import { inputBinding, type Signal, type ViewContainerRef } from '@angular/core';
import { translate } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import type { WaypointPopup } from '../../map/activity-map/waypoint-popup';
import type { Waypoint } from '../../../../shared/types/planning';
import { AddPointPopupComponent } from '../add-point-popup/add-point-popup.component';
import type { RouteEditor } from '../route-editor';
import { WaypointPopupComponent } from '../waypoint-popup/waypoint-popup.component';
import type { RouteHit } from './segment-split';
import { withinLimit } from './waypoint-radius';

export type PlanInteractions = ReturnType<typeof planInteractions>;

export function planInteractions(host: ViewContainerRef, editor: RouteEditor, speed: Signal<number>) {
  return {
    append: (point: Waypoint) => editor.append(point),
    async move(point: Waypoint, index: number) {
      await editor.move(point, index);
      return editor.points()[index];
    },
    onChoice(point: Waypoint, index: number, popup: WaypointPopup, hit?: RouteHit): HTMLElement | undefined {
      const points = editor.points();
      const canPrepend = !editor.roundTrip() && index === 0 && withinLimit([point, points[0]], 'prepend');
      const canExtend = !editor.roundTrip() && withinLimit([points[points.length - 1], point], 'add');
      const canInsert = !!hit || withinLimit([points[index], point, points[index + 1] ?? points[0]], 'insert');
      if (!canPrepend && !canExtend && !canInsert) {
        toast.warning(translate('plan.tooFar.choice'), { id: 'plan-distance' });
        return undefined;
      }
      const ref = host.createComponent(AddPointPopupComponent);
      ref.setInput('onRoute', !!hit);
      ref.setInput('canPrepend', canPrepend);
      ref.setInput('canExtend', canExtend);
      ref.setInput('canInsert', canInsert);
      ref.setInput('roundTrip', editor.roundTrip());
      ref.setInput('index', index);
      ref.setInput('last', editor.segments().length);
      ref.instance.choose.subscribe((choice) => {
        popup.remove();
        if (hit) editor.splitAt(hit, choice === 'start');
        else if (choice === 'prepend') void editor.insert(point, 0);
        else if (choice === 'insert') void editor.insert(point, index + 1);
        else void editor.append(point);
      });
      return popup.render(ref);
    },
    onSelect(index: number, popup: WaypointPopup): HTMLElement {
      const ref = host.createComponent(WaypointPopupComponent, {
        bindings: [inputBinding('speed', speed), inputBinding('roundTrip', editor.roundTrip), inputBinding('index', () => index), inputBinding('segments', editor.segments)],
      });
      ref.instance.remove.subscribe(() => {
        popup.remove();
        void editor.deletePoint(index);
      });
      return popup.render(ref);
    },
  };
}
