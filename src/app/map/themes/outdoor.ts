import type { Map as MapLibreMap } from 'maplibre-gl';
import type { MapTheme } from '../../../shared/schemas/app-settings.schema';

// Local paths in an 18 × 18 viewBox, keyed by OpenFreeMap class or subclass.
const terrain = {
  peak: 'M3 14 9 4 15 14Z',
  saddle: 'M3 4Q9 12 15 4M3 14Q9 6 15 14',
};
const sights = {
  viewpoint: 'M2 9Q9 -1 16 9Q9 19 2 9ZM11 9A2 2 0 1 1 7 9A2 2 0 1 1 11 9Z',
  castle: 'M4 15V9L3 7V3H6V6H8V3H10V6H12V3H15V7L14 9V15H4ZM8 15V12A1 1 0 0 1 10 12V15',
  ruins: 'M3 15V4H6V7H9V11H12V9H15V15ZM3 10H6M10 15V13',
  shelter: 'M2 8 9 3 16 8M4 7V15H14V7M7 15V10H11V15',
  picnic_site: 'M4 6H14M8 6 4 15M10 6 14 15M2 11H16',
};

export function registerOutdoorIcons(map: MapLibreMap, theme: MapTheme, styles: CSSStyleDeclaration): void {
  const dark = theme === 'dark';
  const color = styles.getPropertyValue(dark ? '--color-map-label-major' : '--map-label-place-default').trim();
  const halo = styles.getPropertyValue(dark ? '--color-map-label-halo' : '--map-label-halo-default').trim();
  const accent = styles.getPropertyValue(dark ? '--color-map-label-water' : '--map-label-water-default').trim();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 36;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [key, path] of Object.entries({ ...terrain, ...sights })) {
    const icon = new Path2D(path);
    ctx.clearRect(0, 0, 18, 18);
    ctx.strokeStyle = halo;
    ctx.lineWidth = 4;
    ctx.stroke(icon);
    ctx.strokeStyle = key in terrain ? color : accent;
    ctx.lineWidth = 1.6;
    ctx.stroke(icon);
    const image = ctx.getImageData(0, 0, 36, 36);
    const id = 'outdoor-' + key;
    if (map.hasImage(id)) map.updateImage(id, image);
    else map.addImage(id, image, { pixelRatio: 2 });
  }
}
