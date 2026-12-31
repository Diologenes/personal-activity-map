import { writeFile } from 'node:fs/promises';
import { BrowserWindow, dialog, ipcMain } from 'electron';
import { z } from 'zod';
import { DrivePreferencesSchema, RoutingProviderSchema, type RemoteConfig } from '../../shared/schemas/app-settings.schema';
import { PlannedActivityPlanSchema, ProfileSchema, SegmentSchema, WaypointSchema } from '../../shared/schemas/planning.schema';
import {
  cacheDrive,
  getCachedDrive,
  deletePlannedActivity,
  getPlannedActivity,
  listPlannedActivityRoutes,
  listPlannedActivities,
  renamePlannedActivity,
  savePlannedActivity,
} from '../planning/planned-activities.repository';
import { withDatabase } from '../db/database';
import { importedPlan } from '../planning/import-gpx';
import { gpxFilename, planGpx } from '../planning/plan-gpx';
import { getDrive, getRoute } from '../valhalla/valhalla-client';

const plannedActivityId = z.number().int().positive();
const pageNumber = z.number().int().positive();
const plannedActivityName = z.string().trim().min(1);
const driveParamsSchema = z.object({
  home: WaypointSchema,
  start: WaypointSchema,
  provider: RoutingProviderSchema,
  preferences: DrivePreferencesSchema,
});
const driveSchema = z.object({
  truncated: z.boolean(),
  coordinates: z.array(z.tuple([WaypointSchema.shape.lon, WaypointSchema.shape.lat])),
  kilometers: z.number(),
  seconds: z.number(),
});
const locationsSchema = z.array(WaypointSchema).min(2).max(3);

export function registerPlanningIpc(remoteConfig: RemoteConfig) {
  ipcMain.handle('plan:routes', () => listPlannedActivityRoutes());
  ipcMain.handle('plan:list', (_, page: unknown) => listPlannedActivities(pageNumber.parse(page)));
  ipcMain.handle('plan:delete', (_, id: unknown) => deletePlannedActivity(plannedActivityId.parse(id)));
  ipcMain.handle('plan:get', (_, id: unknown) => getPlannedActivity(plannedActivityId.parse(id)));
  ipcMain.handle('plan:rename', (_, id: unknown, name: unknown) => renamePlannedActivity(plannedActivityId.parse(id), plannedActivityName.parse(name)));
  ipcMain.handle('plan:import-gpx', async (_, name: unknown, track: unknown, creator: unknown) => {
    const title = plannedActivityName.parse(name);
    const segment = SegmentSchema.refine((s) => s.samples.length === s.geometry.coordinates.length).parse(track);
    const plan = await withDatabase((db) => importedPlan(db, segment));
    return savePlannedActivity(title, PlannedActivityPlanSchema.parse(plan), { creator: z.string().trim().parse(creator) });
  });
  ipcMain.handle('plan:save', (_, name: unknown, plan: unknown, id: unknown) =>
    savePlannedActivity(plannedActivityName.parse(name), PlannedActivityPlanSchema.parse(plan), { id: plannedActivityId.optional().parse(id) }),
  );

  ipcMain.handle('plan:export-gpx', async (event, id: unknown) => {
    const plannedActivity = await getPlannedActivity(plannedActivityId.parse(id));
    if (!plannedActivity) throw new Error('Adventure not found');
    const parent = BrowserWindow.fromWebContents(event.sender);
    const options = { defaultPath: gpxFilename(plannedActivity.name), filters: [{ name: 'GPX', extensions: ['gpx'] }] };
    const result = await (parent ? dialog.showSaveDialog(parent, options) : dialog.showSaveDialog(options));
    if (result.canceled) return false;
    await writeFile(result.filePath, planGpx(plannedActivity), 'utf8');
    return true;
  });

  ipcMain.handle('plan:get-cached-drive', (_, id: unknown, params: unknown) => getCachedDrive(plannedActivityId.parse(id), driveParamsSchema.parse(params)));
  ipcMain.handle('plan:cache-drive', (_, id: unknown, params: unknown, drive: unknown) =>
    cacheDrive(plannedActivityId.parse(id), driveParamsSchema.parse(params), driveSchema.parse(drive)),
  );
  ipcMain.handle('plan:drive', (_, home: unknown, start: unknown, preferences: unknown) => {
    return getDrive(remoteConfig, WaypointSchema.parse(home), WaypointSchema.parse(start), DrivePreferencesSchema.parse(preferences));
  });
  ipcMain.handle('plan:route', (_, profile: unknown, points: unknown) => {
    return getRoute(remoteConfig, ProfileSchema.parse(profile), locationsSchema.parse(points));
  });
}
