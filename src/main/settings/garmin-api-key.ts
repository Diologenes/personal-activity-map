import { safeStorage } from 'electron';

export async function encryptGarminApiKey(apiKey: string): Promise<string> {
  if (!apiKey) return '';
  if (!(await safeStorage.isAsyncEncryptionAvailable()) || (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text')) {
    throw new Error('Secure storage is unavailable.');
  }

  const encrypted = await safeStorage.encryptStringAsync(apiKey);
  return encrypted.toString('base64');
}

export async function decryptGarminApiKey(encrypted: string): Promise<string> {
  if (!encrypted) return '';
  const { result } = await safeStorage.decryptStringAsync(Buffer.from(encrypted, 'base64'));
  return result;
}
