import { contextBridge } from 'electron';
import { desktopApi } from './main/ipc/preload-api';

contextBridge.exposeInMainWorld('desktopApi', desktopApi);
