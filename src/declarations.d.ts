/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />
/// <reference types="vite/client" />
declare module '*.css';

interface Window {
  desktopApi: import('./shared/types/desktop-api').DesktopApi;
}
