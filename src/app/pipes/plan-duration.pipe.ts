import { formatDuration } from './activity-duration.pipe';
import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'planDuration' })
export class PlanDurationPipe implements PipeTransform {
  transform(meters: number, kmPerHour: number): string {
    const minutes = Math.ceil((meters * 60) / (1000 * kmPerHour));
    return formatDuration(minutes);
  }
}
