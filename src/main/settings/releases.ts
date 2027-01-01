import { app } from 'electron';
import { z } from 'zod';
import { fetchRequest } from '../utils/fetch-request';
import { loadLocalEnv } from './local-env';

const releaseSchema = z.object({
  tag_name: z.string().regex(/^v?\d+\.\d+\.\d+$/),
  draft: z.literal(false),
  prerelease: z.literal(false),
});

export async function getAvailableVersion(releasesUrl?: string): Promise<string | null> {
  try {
    const env = await loadLocalEnv();
    let latestVersion = releaseSchema.shape.tag_name.safeParse(env?.['LATEST_VERSION']).data;
    if (!latestVersion) {
      if (!releasesUrl) return null;
      const release = await fetchRequest(releasesUrl, {
        schema: releaseSchema,
        signal: AbortSignal.timeout(3000),
      });
      latestVersion = release.tag_name;
    }
    const latest = latestVersion.replace(/^v/, '');
    const current = app.getVersion().split(/[+-]/)[0].split('.').map(Number);
    const parts = latest.split('.').map(Number);
    const index = parts.findIndex((part, i) => part !== current[i]);
    return index >= 0 && parts[index] > current[index] ? latest : null;
  } catch {
    return null;
  }
}
