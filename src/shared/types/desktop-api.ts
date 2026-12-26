import type { ActivityRoute, UniqueSections } from './activity-route';
import type { AppTheme, Language, MapTheme, RemoteConfig } from '../schemas/app-settings.schema';
import type { ActivityWithRouteJson } from './activity-list-item';

export type ActivityImportErrorCode = 'missing-api-key' | 'invalid-api-key' | 'import-failed';
export type ActivityImportResult = { ok: true; importedCount: number } | { ok: false; code: ActivityImportErrorCode };
export type ManualImportResult = {
  importedCount: number;
  skippedCount: number;
  failures: { name: string; message: string }[];
};

export type DesktopApi = {
  readonly isMac: boolean;
  settings: {
    list: () => Promise<{ appTheme: AppTheme; hasGarminApiKey: boolean; language: Language; mapTheme: MapTheme; showUniqueSections: boolean; remoteConfig: RemoteConfig }>;
    saveUniqueSections: (enabled: boolean) => Promise<void>;
    saveLanguage: (language: Language) => Promise<void>;
    saveAppTheme: (theme: AppTheme) => Promise<void>;
    saveMapTheme: (theme: MapTheme) => Promise<void>;
    saveGarminApiKey: (apiKey: string) => Promise<{ ok: true } | { ok: false; message: string }>;
    openLicenses: () => Promise<void>;
    openLocalDataDirectory: () => Promise<void>;
  };
  activities: {
    importGarmin: (onStatus: (status: string) => void) => Promise<ActivityImportResult>;
    importFit: (files: readonly File[], onStatus: (status: string) => void) => Promise<ManualImportResult>;
    list: () => Promise<ActivityWithRouteJson[]>;
    getRoute: (id: number) => Promise<ActivityRoute | null>;
    getUniqueSections: (id: number) => Promise<UniqueSections>;
    setHidden: (id: number, hideActivity: boolean) => Promise<void>;
    delete: (id: number) => Promise<void>;
    deleteAll: (deleteGarminDownloads: boolean) => Promise<void>;
  };
};
