import { setTimeout } from 'node:timers/promises';
import { GarminActivitySchema, type GarminActivity } from '../../shared/schemas/garmin-activity.schema';
import { fetchRequest } from '../adapter/http/fetch-request';
import { logger } from '../utils/logger';

const GARMIN_API_BASE_URL = 'https://personal.connectapi.garmin.com';
const TOKEN_ENDPOINT = `${GARMIN_API_BASE_URL}/personalapitoken-service/personal-api/personal-api-key/token`;
const ACTIVITIES_ENDPOINT = `${GARMIN_API_BASE_URL}/activitylist-service/activities/search/activities`;
const ACTIVITY_DOWNLOAD_ENDPOINT = `${GARMIN_API_BASE_URL}/download-service/files/activity`;
const ACTIVITIES_PAGE_SIZE = 100;
const DOWNLOAD_START_INTERVAL_MS = 250;

let nextDownloadStart = 0;

const waitForDownloadSlot = async ({ signal }: Request): Promise<void> => {
  let remaining = nextDownloadStart - performance.now();
  while (remaining > 0) {
    await setTimeout(Math.ceil(remaining), undefined, { signal });
    remaining = nextDownloadStart - performance.now();
  }

  signal.throwIfAborted();
  nextDownloadStart = performance.now() + DOWNLOAD_START_INTERVAL_MS;
};

export const getAccessToken = async (apiKey: string): Promise<string | null> => {
  logger.info('Fetching access token...');
  const response = await fetchRequest(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: '*/*',
      Authorization: `ApiKey ${apiKey}`,
    },
  });

  // Garmin can return 404 for a deleted API key.
  if (response.status === 401 || response.status === 404) {
    logger.info(`Garmin token request failed (HTTP ${response.status}).`);
    return null;
  }

  if (!response.ok) {
    throw new Error(`Garmin token request failed (HTTP ${response.status}).`);
  }

  const token = (await response.text()).trim();
  if (!token || token.split('.').length !== 3) {
    throw new Error('Garmin returned an invalid access token.');
  }

  return token;
};

export const fetchAllActivities = async (accessToken: string): Promise<GarminActivity[]> => {
  logger.info('Fetching activities...');
  const activities: GarminActivity[] = [];
  let start = 0;

  while (true) {
    const url = new URL(ACTIVITIES_ENDPOINT);
    url.searchParams.set('start', String(start));
    url.searchParams.set('limit', String(ACTIVITIES_PAGE_SIZE));

    const response = await fetchRequest(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Garmin activities request failed (HTTP ${response.status}).`);
    }

    const page = GarminActivitySchema.array().parse(await response.json());

    activities.push(...page);

    if (page.length < ACTIVITIES_PAGE_SIZE) {
      return activities;
    }

    start += page.length;
  }
};

export const downloadActivityArchive = async (accessToken: string, activityId: number): Promise<Buffer> => {
  logger.info(`Downloading activity data ${activityId}...`);
  const response = await fetchRequest(`${ACTIVITY_DOWNLOAD_ENDPOINT}/${activityId}`, {
    onRequest: waitForDownloadSlot,
    headers: {
      Accept: 'application/zip, application/x-zip-compressed, application/octet-stream',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Garmin download for activity ${activityId} failed (HTTP ${response.status}).`);
  }

  return Buffer.from(await response.arrayBuffer());
};
