import { Component, ElementRef, viewChild } from '@angular/core';

@Component({
  selector: 'app-route-endpoint-labels',
  // MapLibre moves the labels onto its canvas when a single route is visible.
  host: { class: 'hidden' },
  template: `
    <span #start>A</span>
    <span #finish>B</span>
  `,
  styleUrl: './route-endpoint-labels.component.css',
})
export class RouteEndpointLabelsComponent {
  private readonly start = viewChild.required<ElementRef<HTMLElement>>('start');
  private readonly finish = viewChild.required<ElementRef<HTMLElement>>('finish');

  get elements() {
    return { start: this.start().nativeElement, finish: this.finish().nativeElement };
  }
}
