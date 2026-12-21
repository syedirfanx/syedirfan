import { getCurrentIdToken } from './firebase.ts';

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { error?: string }).error || `Request failed (${res.status}).`;
    throw new Error(msg);
  }
  return data as T;
}

const MAX_CLIENT_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadAdminImage(
  file: File
): Promise<{ url: string; mimeType: string; size: number }> {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    throw new Error('Please choose a PNG, JPEG, WebP, or GIF image.');
  }
  if (file.size > MAX_CLIENT_UPLOAD_BYTES) {
    throw new Error('Image must be 8 MB or smaller.');
  }
  const idToken = await getCurrentIdToken();
  if (!idToken) {
    throw new Error('Please sign in again before uploading images.');
  }
  const dataBase64 = await fileToBase64(file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ dataBase64 }),
  });
  return readJson<{ url: string; mimeType: string; size: number }>(res);
}

export interface AdminPasswordLockPayload {
  algo: 'scrypt-v1';
  salt: string;
  hash: string;
}

async function requireAuthHeaders(): Promise<Record<string, string>> {
  const idToken = await getCurrentIdToken();
  if (!idToken) {
    throw new Error('Please sign in again to continue.');
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
}

export async function getAdminPasswordStatus(): Promise<{ envPasswordConfigured: boolean }> {
  const headers = await requireAuthHeaders();
  const res = await fetch('/api/admin/password/status', { headers });
  return readJson<{ envPasswordConfigured: boolean }>(res);
}

export async function hashAdminPassword(password: string): Promise<AdminPasswordLockPayload> {
  const headers = await requireAuthHeaders();
  const res = await fetch('/api/admin/password/hash', {
    method: 'POST',
    headers,
    body: JSON.stringify({ password }),
  });
  return readJson<AdminPasswordLockPayload>(res);
}

export async function verifyAdminPassword(
  password: string,
  lock?: AdminPasswordLockPayload | null
): Promise<{ ok: boolean }> {
  const headers = await requireAuthHeaders();
  const res = await fetch('/api/admin/password/verify', {
    method: 'POST',
    headers,
    body: JSON.stringify({ password, lock: lock ?? undefined }),
  });
  return readJson<{ ok: boolean }>(res);
}
