import { GarminActivitySchema, type GarminActivity } from '../../shared/schemas/garmin-activity.schema';
import { fetchRequest } from '../adapter/http/fetch-request';

const GARMIN_API_BASE_URL = 'https://personal.connectapi.garmin.com';
const TOKEN_ENDPOINT = `${GARMIN_API_BASE_URL}/personalapitoken-service/personal-api/personal-api-key/token`;
const ACTIVITIES_ENDPOINT = `${GARMIN_API_BASE_URL}/activitylist-service/activities/search/activities`;
const ACTIVITY_DOWNLOAD_ENDPOINT = `${GARMIN_API_BASE_URL}/download-service/files/activity`;
const ACTIVITIES_PAGE_SIZE = 100;

export const getAccessToken = async (apiKey: string): Promise<string | null> => {
  console.log('Fetching access token...');
  const response = await fetchRequest(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: '*/*',
      Authorization: `ApiKey ${apiKey}`,
    },
  });

  if (response.status === 401) return null;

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
  console.log('Fetching activities...');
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
  console.log(`Downloading activity data ${activityId}...`);
  const response = await fetchRequest(`${ACTIVITY_DOWNLOAD_ENDPOINT}/${activityId}`, {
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
