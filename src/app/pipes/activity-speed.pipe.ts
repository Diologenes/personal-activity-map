import { Pipe, type PipeTransform } from '@angular/core';

const speedFormat = new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

@Pipe({ name: 'activitySpeed' })
export class ActivitySpeedPipe implements PipeTransform {
  transform(speed: number | null): string | null {
    return speed === null ? null : speedFormat.format(speed * 3.6) + ' km/h';
  }
}
