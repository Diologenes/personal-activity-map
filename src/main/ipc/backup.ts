import { randomUUID } from 'node:crypto';
import { dialog, ipcMain, type WebContents } from 'electron';
import { z } from 'zod';
import { version } from '../../../package.json';
import { activityCounts } from '../backup/backup.repository';
import { backupFilename, createBackup } from '../backup/create-backup';
import { restoreBackup } from '../backup/restore-backup';
import { withDatabase } from '../db/database';

const filters = [{ name: 'Waypoints', extensions: ['waypoints'] }];
const selectionSchema = z.object({ completed: z.boolean(), planned: z.boolean() }).refine((value) => value.completed || value.planned);

// Keep paths in the main process. Each dialog authorizes one operation in its own window.
function pendingFile<T>() {
  const files = new WeakMap<WebContents, { token: string; file: T }>();
  return {
    select(sender: WebContents, file: T) {
      const token = randomUUID();
      files.set(sender, { token, file });
      return token;
    },
    take(sender: WebContents, token: string) {
      const pending = files.get(sender);
      if (!pending || pending.token !== token) throw new Error('Invalid backup confirmation');
      files.delete(sender);
      return pending.file;
    },
  };
}

export function registerBackupIpc() {
  const destinations = pendingFile<{ path: string; selection: z.infer<typeof selectionSchema> }>();
  const sources = pendingFile<{ path: string; acceptedVersion?: string }>();

  ipcMain.handle('backup:counts', () => withDatabase(activityCounts));
  ipcMain.handle('backup:select-destination', async ({ sender }, value: unknown) => {
    const selection = selectionSchema.parse(value);
    const { canceled, filePath } = await dialog.showSaveDialog({ filters, defaultPath: backupFilename(selection) });
    if (canceled || !filePath) return null;
    return destinations.select(sender, { path: filePath, selection });
  });

  ipcMain.handle('backup:create', ({ sender }, token: string) => {
    const { path, selection } = destinations.take(sender, token);
    return withDatabase((db) => createBackup(db, path, selection, version));
  });

  ipcMain.handle('backup:select-source', async ({ sender }) => {
    const { canceled, filePaths } = await dialog.showOpenDialog({ filters, properties: ['openFile'] });
    if (canceled || !filePaths.length) return null;
    return sources.select(sender, { path: filePaths[0] });
  });

  ipcMain.handle('backup:restore', async ({ sender }, token: string) => {
    const { path, acceptedVersion } = sources.take(sender, token);
    const result = await withDatabase((db) => restoreBackup(db, path, version, acceptedVersion));
    if (result.status !== 'warning') return result;
    return { ...result, token: sources.select(sender, { path, acceptedVersion: result.appVersion }) };
  });
}
