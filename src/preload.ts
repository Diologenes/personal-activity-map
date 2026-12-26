import { contextBridge, ipcRenderer } from 'electron';
import { desktopApi } from './main/ipc/preload-api';

contextBridge.exposeInMainWorld('desktopApi', desktopApi);

if (desktopApi.isMac) {
  window.addEventListener('DOMContentLoaded', () => document.documentElement.setAttribute('data-mac-windowed', ''));
  ipcRenderer.on('window:full-screen', (_event, fullScreen: boolean) => {
    document.documentElement?.toggleAttribute('data-mac-windowed', !fullScreen);
  });
}
