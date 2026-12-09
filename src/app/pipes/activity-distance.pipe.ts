import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'activityDistance' })
export class ActivityDistancePipe implements PipeTransform {
  transform(distance: number | null): string {
    return distance === null ? '—' : `${(distance / 1000).toFixed(2)} km`;
  }
}
