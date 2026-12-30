import { join } from 'node:path';

export function dataDirectories(appData: string) {
  const userData = join(appData, 'CappuccinoApe', 'Waypoints');
  return { userData, localData: join(userData, 'LocalAppData') };
}
