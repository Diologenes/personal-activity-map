import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import type { FeatureCollection, LineString } from 'geojson';
import {
  canvas,
  circleMarker,
  featureGroup,
  geoJSON,
  layerGroup,
  map as createLeafletMap,
  svg,
  type CircleMarker,
  type Layer,
  type Map as LeafletMap,
  type PathOptions,
} from 'leaflet';
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ActivityDistancePipe } from '../../pipes/activity-distance.pipe';
import type { ElevationPoint } from './elevation-profile/elevation-profile';
import { addRouteEndpointLabels } from './route-endpoint-labels';
import type { MapThemeConfig } from './themes/map-themes';

setWorkerUrl(workerUrl);

const openStreetMapLink = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
const openFreeMapAttribution = [
  '<a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>',
  '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">&copy; OpenMapTiles</a>',
  `Data from ${openStreetMapLink}`,
].join(' ');
const activityDistance = new ActivityDistancePipe();
const hoveredRoutePane = 'route-hover';

function formatElapsedTime(elapsedTime: number | null): string {
  if (elapsedTime === null) return '—';

  const seconds = Math.floor(elapsedTime);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
}

export class ActivityMap {
  private readonly map: LeafletMap;
  private readonly routeLayer = featureGroup();
  private readonly hoveredRouteLayer = featureGroup();
  private readonly endpointLayer = layerGroup();
  private readonly profileMarker: CircleMarker;
  private readonly resizeObserver: ResizeObserver;
  private routeStyle: PathOptions = {};
  private hoveredRouteStyle: PathOptions = {};
  private basemapLayer?: Layer;
  private activeTheme?: MapThemeConfig;

  constructor(container: HTMLElement) {
    this.map = createLeafletMap(container, { trackResize: false, preferCanvas: true, renderer: canvas({ tolerance: 5 }), maxZoom: 19 });
    this.map.setView([51.16, 10.45], 6);
    this.map.attributionControl.setPrefix(false);
    this.map.zoomControl.setPosition('topright');

    const hoverPane = this.map.createPane(hoveredRoutePane);
    hoverPane.style.zIndex = '450';
    hoverPane.style.pointerEvents = 'none';

    this.routeLayer.addTo(this.map);
    this.hoveredRouteLayer.addTo(this.map);
    this.endpointLayer.addTo(this.map);

    const styles = getComputedStyle(container);
    this.profileMarker = circleMarker([0, 0], {
      // Leaflet keeps the renderer after marker removal. The SVG lets clicks pass through to the routes.
      renderer: svg({ pane: 'markerPane' }),
      radius: 6,
      weight: 2,
      color: styles.getPropertyValue('--background').trim(),
      fillColor: styles.getPropertyValue('--primary').trim(),
      fillOpacity: 1,
      interactive: false,
    }).bindTooltip('', { className: 'route-profile-tooltip', permanent: true, direction: 'top', offset: [0, -8], opacity: 1 });

    this.resizeObserver = new ResizeObserver(() => this.map.invalidateSize({ debounceMoveend: true }));
    this.resizeObserver.observe(container);
  }

  setProfilePoint(point: ElevationPoint | null): void {
    if (point) {
      const { position, elapsedTime, elevation, distance } = point;
      this.profileMarker
        .setLatLng(position)
        .setTooltipContent(`${formatElapsedTime(elapsedTime)} · ${Math.round(elevation)} m · ${activityDistance.transform(distance)}`)
        .addTo(this.map);
    } else {
      this.profileMarker.remove();
    }
  }

  showRoutes(
    activities: readonly { id: number; routeGeoJson: FeatureCollection<LineString> }[],
    controls: HTMLElement,
    routeDetails: HTMLElement | undefined,
    onRouteClick?: (activityId: number) => void,
  ): void {
    this.hoveredRouteLayer.clearLayers();
    this.routeLayer.clearLayers();
    this.endpointLayer.clearLayers();

    const hasSingleRoute = activities.length === 1;
    for (const { id, routeGeoJson } of activities) {
      const route = geoJSON(routeGeoJson, { interactive: !hasSingleRoute || !!onRouteClick, style: this.routeStyle });
      if (!hasSingleRoute) {
        route.on('mouseover', () => {
          geoJSON(routeGeoJson, { pane: hoveredRoutePane, interactive: false, style: this.hoveredRouteStyle }).addTo(this.hoveredRouteLayer);
        });
        route.on('mouseout', () => this.hoveredRouteLayer.clearLayers());
      }
      if (onRouteClick) route.on('click', () => onRouteClick(id));
      route.addTo(this.routeLayer);
    }

    if (hasSingleRoute) {
      addRouteEndpointLabels(this.endpointLayer, activities[0].routeGeoJson);
    }

    this.fitRoutes(controls, hasSingleRoute, routeDetails);
  }

  setDesign(theme: MapThemeConfig, lineWidth: number): void {
    if (this.activeTheme !== theme) {
      this.basemapLayer?.remove();
      const { style, designAttribution } = theme;
      const attribution = designAttribution ? `${openFreeMapAttribution} · ${designAttribution}` : openFreeMapAttribution;
      this.basemapLayer = maplibreGL({ style, attributionControl: { customAttribution: attribution } }).addTo(this.map);
      this.activeTheme = theme;
    }

    const mapStyles = getComputedStyle(this.map.getContainer());
    this.routeStyle = { color: mapStyles.getPropertyValue(theme.routeColorVariable).trim(), weight: lineWidth };
    this.hoveredRouteStyle = { color: mapStyles.getPropertyValue(theme.routeHoverColorVariable).trim(), weight: lineWidth + 2 };
    this.routeLayer.setStyle(this.routeStyle);
    this.hoveredRouteLayer.setStyle(this.hoveredRouteStyle);
  }

  destroy(): void {
    this.resizeObserver.disconnect();
    this.map.remove();
  }

  private fitRoutes(controls: HTMLElement, hasSingleRoute: boolean, routeDetails?: HTMLElement): void {
    const routeBounds = this.routeLayer.getBounds();
    if (!routeBounds.isValid()) return;

    const controlsBounds = controls.getBoundingClientRect();
    const mapBounds = this.map.getContainer().getBoundingClientRect();
    const controlsOverlapMap = controlsBounds.bottom > mapBounds.top;
    const leftInset = controlsOverlapMap ? controlsBounds.right - mapBounds.left : 0;
    const detailsBounds = routeDetails?.getBoundingClientRect();
    const bottomInset = detailsBounds ? Math.max(0, mapBounds.bottom - detailsBounds.top) : 0;
    const verticalPadding = 24;
    const horizontalPadding = hasSingleRoute ? 36 : 24;

    this.map.invalidateSize({ debounceMoveend: true });
    this.map.fitBounds(routeBounds, {
      paddingTopLeft: [leftInset + horizontalPadding, verticalPadding],
      paddingBottomRight: [horizontalPadding, bottomInset + verticalPadding],
      maxZoom: 16,
      animate: false,
    });
  }
}
