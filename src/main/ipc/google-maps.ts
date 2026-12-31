import { ipcMain, shell } from 'electron';
import { z } from 'zod';
import { WaypointSchema } from '../../shared/schemas/planning.schema';

export function registerGoogleMapsIpc() {
  ipcMain.handle('map:open-google-maps', (_, point: unknown, zoom: unknown) => {
    const level = z.int().min(0).max(21).parse(zoom);
    const { lat, lon } = WaypointSchema.parse(point);
    const center = `${lat.toFixed(6)},${lon.toFixed(6)}`;
    return shell.openExternal(`https://www.google.com/maps/@?api=1&map_action=map&center=${encodeURIComponent(center)}&zoom=${level}&basemap=satellite`);
  });

  ipcMain.handle('map:open-google-directions', (_, home: unknown, start: unknown) => {
    const origin = WaypointSchema.parse(home);
    const destination = WaypointSchema.parse(start);
    const params = new URLSearchParams({
      api: '1',
      origin: `${origin.lat},${origin.lon}`,
      destination: `${destination.lat},${destination.lon}`,
      travelmode: 'driving',
    });
    return shell.openExternal(`https://www.google.com/maps/dir/?${params}`);
  });
}
