import type {
  Drive,
  DriveParams,
  DriveResult,
  PlannedActivityPlan,
  PlannedActivityRoute,
  PlannedActivitySummary,
  PlannedActivity,
  Waypoint,
  Profile,
  RouteResult,
  Segment,
} from './planning';
import type { GarminImportResult, FileImportResult } from './completed-activity-import';
import type { CompletedActivityRoute, UniqueSections } from './completed-activity-route';
import type {
  AppTheme,
  DrivePreferences,
  RoutePreferences,
  Hillshade,
  MapMarkers,
  Language,
  MapTheme,
  RemoteConfig,
  RoutingProvider,
  RoutingSettings,
} from '../schemas/app-settings.schema';
import type { CompletedActivityWithRouteJson } from './completed-activity-list-item';

export type DesktopApi = {
  readonly isMac: boolean;
  openGoogleDirections: (home: Waypoint, start: Waypoint) => Promise<void>;
  openGoogleMaps: (point: Waypoint, zoom: number) => Promise<void>;
  planning: {
    routes: () => Promise<PlannedActivityRoute[]>;
    list: (page: number) => Promise<{ items: PlannedActivitySummary[]; total: number }>;
    delete: (id: number) => Promise<void>;
    exportGpx: (id: number) => Promise<boolean>;
    get: (id: number) => Promise<PlannedActivity | null>;
    rename: (id: number, name: string) => Promise<void>;
    importGpx: (name: string, track: Segment, creator: string) => Promise<number>;
    save: (name: string, plan: PlannedActivityPlan, id?: number) => Promise<number>;
    getCachedDrive: (id: number, params: DriveParams) => Promise<Drive | null>;
    cacheDrive: (id: number, params: DriveParams, drive: Drive) => Promise<void>;
    drive: (home: Waypoint, start: Waypoint, preferences: DrivePreferences) => Promise<DriveResult>;
    route: (profile: Profile, locations: Waypoint[]) => Promise<RouteResult>;
  };
  settings: {
    availableVersion: () => Promise<string | null>;
    list: () => Promise<{
      homePoint: Waypoint | null;
      routePreferences: RoutePreferences;
      drivePreferences: DrivePreferences;
      appTheme: AppTheme;
      hasGarminApiKey: boolean;
      language: Language;
      mapMarkers: MapMarkers;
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
    saveMapMarkers: (markers: MapMarkers) => Promise<void>;
    saveContours: (enabled: boolean) => Promise<void>;
    saveHillshade: (value: Hillshade) => Promise<void>;
    saveMapTheme: (theme: MapTheme) => Promise<void>;
    saveGarminApiKey: (apiKey: string) => Promise<{ ok: true } | { ok: false; message: string }>;
    openLicenses: () => Promise<void>;
    deleteAllData: () => Promise<void>;
    openLocalDataDirectory: () => Promise<void>;
  };
  completedActivities: {
    importGarmin: (onStatus: (status: string) => void) => Promise<GarminImportResult>;
    importFiles: (files: readonly File[], onStatus: (fileName: string) => void) => Promise<FileImportResult>;
    list: () => Promise<CompletedActivityWithRouteJson[]>;
    getRoute: (id: number) => Promise<CompletedActivityRoute | null>;
    getUniqueSections: (id: number) => Promise<UniqueSections>;
    setHidden: (id: number, hideActivity: boolean) => Promise<void>;
    delete: (id: number) => Promise<void>;
    deleteAll: (deleteGarminDownloads: boolean) => Promise<void>;
  };
};
