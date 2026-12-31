import type { DriveResult, AdventurePlan, AdventureRoute, AdventureSummary, SavedAdventure, Waypoint, Profile, RouteResult } from './planning';
import type { GarminImportResult, FileImportResult } from './activity-import';
import type { ActivityRoute, UniqueSections } from './activity-route';
import type { AppTheme, DrivePreferences, RoutePreferences, Hillshade, Language, MapTheme, RemoteConfig, RoutingProvider, RoutingSettings } from '../schemas/app-settings.schema';
import type { ActivityWithRouteJson } from './activity-list-item';

export type DesktopApi = {
  readonly isMac: boolean;
  planning: {
    routes: () => Promise<AdventureRoute[]>;
    list: (page: number) => Promise<{ items: AdventureSummary[]; total: number }>;
    delete: (id: number) => Promise<void>;
    exportGpx: (id: number) => Promise<boolean>;
    get: (id: number) => Promise<SavedAdventure | null>;
    rename: (id: number, name: string) => Promise<void>;
    save: (name: string, plan: AdventurePlan, id?: number) => Promise<number>;
    drive: (home: Waypoint, start: Waypoint, preferences: DrivePreferences) => Promise<DriveResult>;
    route: (profile: Profile, locations: Waypoint[]) => Promise<RouteResult>;
  };
  settings: {
    list: () => Promise<{
      homePoint: Waypoint | null;
      routePreferences: RoutePreferences;
      drivePreferences: DrivePreferences;
      appTheme: AppTheme;
      hasGarminApiKey: boolean;
      language: Language;
      contours: boolean;
      hillshade: Hillshade;
      mapTheme: MapTheme;
      showPlanActivities: boolean;
      showUniqueSections: boolean;
      remoteConfig: RemoteConfig;
      routing: RoutingSettings;
    }>;
    saveRouting: (provider: RoutingProvider, apiKey?: string) => Promise<RoutingSettings>;
    saveHomePoint: (point: Waypoint | null) => Promise<void>;
    saveRoutePreferences: (preferences: RoutePreferences) => Promise<void>;
    saveDrivePreferences: (preferences: DrivePreferences) => Promise<void>;
    savePlanActivities: (enabled: boolean) => Promise<void>;
    saveUniqueSections: (enabled: boolean) => Promise<void>;
    saveLanguage: (language: Language) => Promise<void>;
    saveAppTheme: (theme: AppTheme) => Promise<void>;
    saveContours: (enabled: boolean) => Promise<void>;
    saveHillshade: (value: Hillshade) => Promise<void>;
    saveMapTheme: (theme: MapTheme) => Promise<void>;
    saveGarminApiKey: (apiKey: string) => Promise<{ ok: true } | { ok: false; message: string }>;
    openLicenses: () => Promise<void>;
    openLocalDataDirectory: () => Promise<void>;
  };
  activities: {
    importGarmin: (onStatus: (status: string) => void) => Promise<GarminImportResult>;
    importFiles: (files: readonly File[], onStatus: (fileName: string) => void) => Promise<FileImportResult>;
    list: () => Promise<ActivityWithRouteJson[]>;
    getRoute: (id: number) => Promise<ActivityRoute | null>;
    getUniqueSections: (id: number) => Promise<UniqueSections>;
    setHidden: (id: number, hideActivity: boolean) => Promise<void>;
    delete: (id: number) => Promise<void>;
    deleteAll: (deleteGarminDownloads: boolean) => Promise<void>;
  };
};
