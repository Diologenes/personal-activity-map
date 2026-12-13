import { readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { asPlainVertical, init } from 'license-checker-rseidelsohn';

export async function generateLicenses() {
  const packages = await promisify(init)({ start: process.cwd(), production: true, excludePrivatePackages: true });
  const electron = await readFile('node_modules/electron/LICENSE', 'utf8');
  await writeFile('assets/THIRD-PARTY-LICENSES.txt', `Electron\n${electron}\n\n${asPlainVertical(packages)}`);
}
