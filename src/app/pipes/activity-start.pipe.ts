import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'activityStart' })
export class ActivityStartPipe implements PipeTransform {
  private readonly dateTimeFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  private readonly dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

  transform(timestamp: number | null, includeTime = true): string {
    if (timestamp === null) return '—';

    return (includeTime ? this.dateTimeFormatter : this.dateFormatter).format(timestamp);
  }
}
