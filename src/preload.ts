import { contextBridge } from 'electron';
import { garminMapApi } from './main/adapter/ipc/garmin-map';

contextBridge.exposeInMainWorld('garminMap', garminMapApi);
