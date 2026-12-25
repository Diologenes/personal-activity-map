import { TranslocoPipe } from '@jsverse/transloco';
import { DecimalPipe } from '@angular/common';
import { afterRenderEffect, Component, computed, ElementRef, input, linkedSignal, viewChild } from '@angular/core';
import type { ActivityRoute } from '../../../../shared/types/activity-route';
import { buildElevationProfile, findElevationPoint, type ElevationPoint } from './elevation-profile';

@Component({
  selector: 'app-elevation-profile',
  imports: [TranslocoPipe, DecimalPipe],
  host: {
    class: 'grid min-w-0 grid-cols-1',
    '[hidden]': '!profile()',
  },
  templateUrl: './elevation-profile.component.html',
})
export class ElevationProfileComponent {
  readonly route = input.required<ActivityRoute>();

  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');
  protected readonly profile = computed(() => buildElevationProfile(this.route()));
  readonly hoveredPoint = linkedSignal({ source: this.profile, computation: (): ElevationPoint | null => null });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const profile = this.profile();
      const canvas = this.canvas()?.nativeElement;
      if (!profile || !canvas) return;

      const draw = () => this.#drawProfile(canvas, profile);
      draw();
      const observer = new ResizeObserver(draw);
      observer.observe(canvas);
      onCleanup(() => observer.disconnect());
    });
  }

  protected trackPointer(event: PointerEvent, canvas: HTMLCanvasElement): void {
    const profile = this.profile();
    const { left, width } = canvas.getBoundingClientRect();
    if (!profile || width <= 2) return;

    const progress = Math.max(0, Math.min(1, (event.clientX - left - 1) / (width - 2)));
    this.hoveredPoint.set(findElevationPoint(profile.segments, progress * profile.distance));
  }

  #drawProfile(canvas: HTMLCanvasElement, { segments, distance, bottom, top }: NonNullable<ReturnType<typeof buildElevationProfile>>): void {
    const context = canvas.getContext('2d');
    const { width, height } = canvas.getBoundingClientRect();
    if (!context || width <= 2 || height <= 2) return;

    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.strokeStyle = context.fillStyle = getComputedStyle(canvas).color;
    context.lineWidth = 2;
    context.lineJoin = 'round';
    const x = (pointDistance: number) => 1 + (pointDistance / distance) * (width - 2);
    const y = (elevation: number) => 1 + ((top - elevation) / (top - bottom)) * (height - 2);

    for (const points of segments) {
      context.beginPath();
      context.moveTo(x(points[0].distance), y(points[0].elevation));
      for (let index = 1; index < points.length; index++) {
        context.lineTo(x(points[index].distance), y(points[index].elevation));
      }
      context.stroke();
      context.lineTo(x(points[points.length - 1].distance), height);
      context.lineTo(x(points[0].distance), height);
      context.closePath();
      context.globalAlpha = 0.18;
      context.fill();
      context.globalAlpha = 1;
    }
  }
}
