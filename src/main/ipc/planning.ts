import { writeFile } from 'node:fs/promises';
import { BrowserWindow, dialog, ipcMain } from 'electron';
import { z } from 'zod';
import { DrivePreferencesSchema, type RemoteConfig } from '../../shared/schemas/app-settings.schema';
import { AdventurePlanSchema, ProfileSchema, WaypointSchema } from '../../shared/schemas/planning.schema';
import { deleteAdventure, getAdventure, listAdventureRoutes, listAdventures, renameAdventure, saveAdventure } from '../planning/adventures.repository';
import { gpxFilename, planGpx } from '../planning/plan-gpx';
import { getDrive, getRoute } from '../valhalla/valhalla-client';

const adventureId = z.number().int().positive();
const pageNumber = z.number().int().positive();
const adventureName = z.string().trim().min(1);
const locationsSchema = z.array(WaypointSchema).min(2).max(3);

export function registerPlanningIpc(remoteConfig: RemoteConfig) {
  ipcMain.handle('plan:routes', () => listAdventureRoutes());
  ipcMain.handle('plan:list', (_, page: unknown) => listAdventures(pageNumber.parse(page)));
  ipcMain.handle('plan:delete', (_, id: unknown) => deleteAdventure(adventureId.parse(id)));
  ipcMain.handle('plan:get', (_, id: unknown) => getAdventure(adventureId.parse(id)));
  ipcMain.handle('plan:rename', (_, id: unknown, name: unknown) => renameAdventure(adventureId.parse(id), adventureName.parse(name)));
  ipcMain.handle('plan:save', (_, name: unknown, plan: unknown, id: unknown) =>
    saveAdventure(adventureName.parse(name), AdventurePlanSchema.parse(plan), adventureId.optional().parse(id)),
  );

  ipcMain.handle('plan:export-gpx', async (event, id: unknown) => {
    const adventure = await getAdventure(adventureId.parse(id));
    if (!adventure) throw new Error('Adventure not found');
    const parent = BrowserWindow.fromWebContents(event.sender);
    const options = { defaultPath: gpxFilename(adventure.name), filters: [{ name: 'GPX', extensions: ['gpx'] }] };
    const result = await (parent ? dialog.showSaveDialog(parent, options) : dialog.showSaveDialog(options));
    if (result.canceled) return false;
    await writeFile(result.filePath, planGpx(adventure), 'utf8');
    return true;
  });

  ipcMain.handle('plan:drive', (_, home: unknown, start: unknown, preferences: unknown) => {
    return getDrive(remoteConfig, WaypointSchema.parse(home), WaypointSchema.parse(start), DrivePreferencesSchema.parse(preferences));
  });
  ipcMain.handle('plan:route', (_, profile: unknown, points: unknown) => {
    return getRoute(remoteConfig, ProfileSchema.parse(profile), locationsSchema.parse(points));
  });
}
