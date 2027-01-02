export type BackupSelection = { completed: boolean; planned: boolean };
export type BackupCounts = { completed: number; planned: number };

export type RestoreResult =
  | { status: 'incompatible' }
  | { status: 'warning'; appVersion: string; currentVersion: string; token: string }
  | { status: 'restored'; restored: number; skipped: number };
