import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import type { CompletedActivitySummary } from '../../../shared/types/completed-activity-list-item';
import { ActivityDistancePipe } from '../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../pipes/activity-duration.pipe';
import { ActivitySpeedPipe } from '../../pipes/activity-speed.pipe';
import { PropertyValueComponent } from '../property-value/property-value.component';

@Component({
  selector: 'dl[appActivityMetrics]',
  imports: [PropertyValueComponent, TranslocoPipe, ActivityDistancePipe, ActivityDurationPipe, ActivitySpeedPipe],
  template: `
    @let element = activity();
    <div appPropertyValue="common.distance" [value]="element.distance | activityDistance"></div>
    <div appPropertyValue="common.duration" [value]="element.duration | activityDuration"></div>
    <div appPropertyValue="activities.averageSpeed" [value]="element.averageSpeed | activitySpeed"></div>
    <div appPropertyValue="map.elevationGain" [value]="element.elevationGain === null ? null : ('units.meters' | transloco: { value: round(element.elevationGain) })"></div>
    <div appPropertyValue="activities.avgHeartRate" [value]="element.avgHeartRate === null ? null : element.avgHeartRate + ' bpm'"></div>
    <div appPropertyValue="activities.maxHeartRate" [value]="element.maxHeartRate === null ? null : element.maxHeartRate + ' bpm'"></div>
    <div appPropertyValue="activities.calories" [value]="element.calories === null ? null : round(element.calories) + ' kcal'"></div>
    <ng-content />
  `,
})
export class ActivityMetricsComponent {
  readonly activity = input.required<CompletedActivitySummary>({ alias: 'appActivityMetrics' });
  protected readonly round = Math.round;
}
