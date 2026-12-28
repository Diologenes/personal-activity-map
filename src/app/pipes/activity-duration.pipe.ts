import { translate } from '@jsverse/transloco';
import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'activityDuration' })
export class ActivityDurationPipe implements PipeTransform {
  transform(duration: number | null): string {
    if (duration === null) return '—';

    return formatDuration(Math.round(duration / 60));
  }
}

export function formatDuration(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return hours > 0 ? translate('units.duration', { hours, minutes }) : translate('units.minutes', { minutes });
}
