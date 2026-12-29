import type { ComponentRef, OutputRef } from '@angular/core';
import { Marker, Popup, type LngLat, type Map } from 'maplibre-gl';

export class WaypointPopup extends Popup {
  constructor() {
    super({ focusAfterOpen: false, maxWidth: 'none', closeOnClick: false, closeButton: false, offset: 20, className: 'waypoint-popup' });
  }

  render(ref: ComponentRef<{ dismiss: OutputRef<void> }>): HTMLElement {
    ref.instance.dismiss.subscribe(() => this.remove());
    this.once('close', () => ref.destroy());
    ref.changeDetectorRef.detectChanges();
    return ref.location.nativeElement;
  }

  show(map: Map, lngLat: LngLat, content: HTMLElement): void {
    this.setLngLat(lngLat).setDOMContent(content).addTo(map);
    content.focus({ preventScroll: true });
  }

  showPreview(map: Map, lngLat: LngLat, content: HTMLElement): void {
    const dot = document.createElement('span');
    dot.className = 'waypoint-preview pointer-events-none grid size-6 place-items-center rounded-full border-2 text-base leading-none font-bold shadow-md';
    dot.textContent = '+';
    dot.setAttribute('aria-hidden', 'true');
    const preview = new Marker({ element: dot }).setLngLat(lngLat).addTo(map);
    this.once('close', () => preview.remove());
    this.show(map, lngLat, content);
  }
}
