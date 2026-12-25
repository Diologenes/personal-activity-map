import { translate } from '@jsverse/transloco';
import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'activityDistance' })
export class ActivityDistancePipe implements PipeTransform {
  transform(distance: number | null): string {
    return distance === null ? '—' : translate('units.km', { value: (distance / 1000).toFixed(2) });
  }
}
