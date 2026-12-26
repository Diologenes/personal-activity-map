import { Component, ElementRef, viewChild } from '@angular/core';

@Component({
  selector: 'app-route-endpoint-labels',
  // MapLibre moves the labels onto its canvas when a single route is visible.
  host: { class: 'hidden' },
  template: `
    <span #start [class]="labelClasses">A</span>
    <span #finish [class]="labelClasses">B</span>
  `,
})
export class RouteEndpointLabelsComponent {
  protected readonly labelClasses = 'pointer-events-none grid size-8 place-items-center rounded-full bg-primary text-[13px] font-bold text-primary-foreground';

  private readonly start = viewChild.required<ElementRef<HTMLElement>>('start');
  private readonly finish = viewChild.required<ElementRef<HTMLElement>>('finish');

  get elements() {
    return { start: this.start().nativeElement, finish: this.finish().nativeElement };
  }
}
