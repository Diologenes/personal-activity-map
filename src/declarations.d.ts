/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />
/// <reference types="vite/client" />
declare module '*.css';

interface Window {
  garminMap: import('./shared/types/garmin-map-api').GarminMapApi;
}
