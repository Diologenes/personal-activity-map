export type GarminImportErrorCode = 'missing-api-key' | 'invalid-api-key' | 'import-failed';
export type GarminImportResult = { ok: true; importedCount: number } | { ok: false; code: GarminImportErrorCode };

export type FileImportErrorCode = 'unsupported-file' | 'invalid-fit' | 'missing-session' | 'invalid-gpx' | 'invalid-gzip' | 'missing-track' | 'missing-track-time' | 'read-failed';
export type FileImportResult = {
  importedCount: number;
  skippedCount: number;
  failures: { name: string; code: FileImportErrorCode }[];
};
