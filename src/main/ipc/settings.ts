import { ipcMain, shell } from 'electron';
import { mkdir, rm } from 'node:fs/promises';
import { z } from 'zod';
import {
  AppThemeSchema,
  RoutePreferencesSchema,
  DrivePreferencesSchema,
  HillshadeSchema,
  LanguageSchema,
  MapMarkersSchema,
  MapThemeSchema,
  RoutingProviderSchema,
  type RemoteConfig,
} from '../../shared/schemas/app-settings.schema';
import { WaypointSchema } from '../../shared/schemas/planning.schema';
import { resetAndQuit } from '../db/database';
import { isImportingActivities } from './completed-activities';
import { encryptApiKey } from '../settings/api-key';
import { getAvailableVersion } from '../settings/releases';
import { resolveRoutingSettings, saveRoutingSettings } from '../settings/routing';
import { deleteSettings, getSettings, updateSettings } from '../settings/settings.repository';
import { garminDownloadDirectory, getLicensesPath, getLocalDataDirectory } from '../utils/paths';

export const registerSettingsIpc = (remoteConfig: RemoteConfig) => {
  const availableVersion = getAvailableVersion(remoteConfig.releasesUrl);
  ipcMain.handle('settings:available-version', () => availableVersion);
  ipcMain.handle('settings:list', async () => {
    const settings = await getSettings();
    const {
      appTheme,
      routePreferences,
      drivePreferences,
      garminApiKeyEncrypted,
      homePoint,
      mapMarkers,
      contours,
      hillshade,
      language,
      mapTheme,
      showPlanActivities,
      showUniqueSections,
    } = settings;
    return {
      appTheme,
      routePreferences,
      drivePreferences,
      hasGarminApiKey: Boolean(garminApiKeyEncrypted),
      homePoint,
      mapMarkers,
      contours,
      hillshade,
      language,
      mapTheme,
      showPlanActivities,
      showUniqueSections,
      remoteConfig,
      routing: await resolveRoutingSettings(remoteConfig, settings),
    };
  });

  ipcMain.handle('settings:save-routing', (_, provider: unknown, key: unknown) => {
    return saveRoutingSettings(remoteConfig, RoutingProviderSchema.parse(provider), key);
  });

  ipcMain.handle('settings:save-home-point', (_, point: unknown) => updateSettings({ homePoint: WaypointSchema.nullable().parse(point) }));
  ipcMain.handle('settings:save-route-preferences', (_, preferences: unknown) => updateSettings({ routePreferences: RoutePreferencesSchema.parse(preferences) }));
  ipcMain.handle('settings:save-drive-preferences', (_, preferences: unknown) => updateSettings({ drivePreferences: DrivePreferencesSchema.parse(preferences) }));
  ipcMain.handle('settings:save-plan-activities', (_event, enabled: unknown) => updateSettings({ showPlanActivities: z.boolean().parse(enabled) }));
  ipcMain.handle('settings:save-unique-sections', (_event, enabled: unknown) => updateSettings({ showUniqueSections: z.boolean().parse(enabled) }));

  ipcMain.handle('settings:save-language', (_event, language: unknown) => updateSettings({ language: LanguageSchema.parse(language) }));

  ipcMain.handle('settings:save-app-theme', (_event, theme: unknown) => updateSettings({ appTheme: AppThemeSchema.parse(theme) }));

  ipcMain.handle('settings:save-map-markers', (_event, markers: unknown) => updateSettings({ mapMarkers: MapMarkersSchema.parse(markers) }));
  ipcMain.handle('settings:save-contours', (_event, enabled: unknown) => updateSettings({ contours: z.boolean().parse(enabled) }));
  ipcMain.handle('settings:save-hillshade', (_event, value: unknown) => updateSettings({ hillshade: HillshadeSchema.parse(value) }));
  ipcMain.handle('settings:save-map-theme', (_event, theme: unknown) => updateSettings({ mapTheme: MapThemeSchema.parse(theme) }));

  ipcMain.handle('settings:save-garmin-api-key', async (_event, apiKey: unknown) => {
    const validation = z.string().min(20, { error: 'Key is too short' }).safeParse(apiKey);
    if (!validation.success) {
      return {
        ok: false,
        message: validation.error.issues[0]?.message ?? 'Invalid Garmin API key.',
      };
    }

    await updateSettings({ garminApiKeyEncrypted: await encryptApiKey(validation.data.trim()) });
    return { ok: true };
  });

  ipcMain.handle('settings:delete-all-data', async () => {
    if (isImportingActivities()) throw new Error('Wait for the activity import to finish before deleting local activity data.');
    await resetAndQuit(async (databaseDirectory) => {
      await rm(databaseDirectory, { recursive: true, force: true });
      await rm(garminDownloadDirectory, { recursive: true, force: true });
      await deleteSettings();
    });
  });

  ipcMain.handle('settings:open-licenses', async () => {
    const error = await shell.openPath(getLicensesPath());
    if (error) throw new Error(error);
  });

  ipcMain.handle('settings:open-local-data-directory', async () => {
    const directory = getLocalDataDirectory();
    await mkdir(directory, { recursive: true });

    const error = await shell.openPath(directory);
    if (error) throw new Error(error);
  });
};
