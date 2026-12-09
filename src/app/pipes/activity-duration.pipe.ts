import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'activityDuration' })
export class ActivityDurationPipe implements PipeTransform {
  transform(duration: number | null): string {
    if (duration === null) return '—';

    const totalMinutes = Math.round(duration / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
  }
}
