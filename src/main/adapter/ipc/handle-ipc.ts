import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import { logger } from '../../utils/logger';

export const handleIpc = <Args extends unknown[]>(channel: string, handler: (event: IpcMainInvokeEvent, ...args: Args) => unknown): void => {
  ipcMain.handle(channel, async (event, ...args: Args) => {
    try {
      return await handler(event, ...args);
    } catch (error) {
      logger.error('IPC handler failed for %s. %O', channel, error);
      throw error;
    }
  });
};
