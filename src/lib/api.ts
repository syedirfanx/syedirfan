import { scrypt } from 'scrypt-js';
import { getCurrentIdToken } from './firebase.ts';

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.toLowerCase().includes('application/json');
}

async function readJson<T>(res: Response): Promise<T> {
  if (!isJsonResponse(res)) {
    throw new Error(`API_UNAVAILABLE:${res.status}`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { error?: string }).error || `Request failed (${res.status}).`;
    throw new Error(msg);
  }
  return data as T;
}

const MAX_CLIENT_UPLOAD_BYTES = 8 * 1024 * 1024;
const NETLIFY_SAFE_RAW_BYTES = 3.5 * 1024 * 1024;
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

async function optimizeImageIfNeeded(file: File): Promise<string> {
  if (file.size <= NETLIFY_SAFE_RAW_BYTES || file.type === 'image/gif') {
    return fileToBase64(file);
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = bitmapUrl;
    });

    const maxDim = 2400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return fileToBase64(file);
    }
    ctx.drawImage(img, 0, 0, width, height);

    const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(outType, 0.88);
    if (dataUrl.length > 5_200_000) {
      return canvas.toDataURL('image/jpeg', 0.78);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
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
  const dataBase64 = await optimizeImageIfNeeded(file);

  const endpoints = ['/api/admin/upload', '/.netlify/functions/admin-upload'];
  let lastRes: Response | null = null;

  for (const endpoint of endpoints) {
    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ dataBase64 }),
      });
    } catch {
      continue;
    }

    lastRes = res;
    if (isJsonResponse(res)) {
      return readJson<{ url: string; mimeType: string; size: number }>(res);
    }
    if (res.status !== 404 && res.status !== 405) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `Upload failed (HTTP ${res.status})${text ? `: ${text.slice(0, 120)}` : '.'}`
      );
    }
  }

  if (lastRes) {
    throw new Error(
      `Upload service returned HTTP ${lastRes.status}. Ensure the latest commit (including netlify/functions/) is pushed and deployed to Netlify, or paste a hosted https:// image URL below.`
    );
  }
  throw new Error(
    'Upload service could not be reached. Please try again or paste a hosted https:// image URL.'
  );
}

export interface AdminPasswordLockPayload {
  algo: 'scrypt-v1';
  salt: string;
  hash: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function isValidHexLock(value: unknown): value is AdminPasswordLockPayload {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    obj.algo === 'scrypt-v1' &&
    typeof obj.salt === 'string' &&
    obj.salt.length >= 32 &&
    obj.salt.length <= 64 &&
    /^[a-f0-9]+$/.test(obj.salt) &&
    typeof obj.hash === 'string' &&
    obj.hash.length === 128 &&
    /^[a-f0-9]+$/.test(obj.hash)
  );
}

function safeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function clientScryptHex(password: string, saltHex: string): Promise<string> {
  const passwordBytes = new TextEncoder().encode(password);
  const saltBytes = hexToBytes(saltHex);
  // Matches Node.js crypto.scryptSync default cost parameters (N=16384, r=8, p=1, dkLen=64)
  const derived = await scrypt(passwordBytes, saltBytes, 16384, 8, 1, 64);
  return bytesToHex(derived);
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
  try {
    const res = await fetch('/api/admin/password/status', { headers });
    if (!isJsonResponse(res) || res.status === 404 || res.status === 405) {
      return { envPasswordConfigured: false };
    }
    return await readJson<{ envPasswordConfigured: boolean }>(res);
  } catch {
    return { envPasswordConfigured: false };
  }
}

export async function hashAdminPassword(password: string): Promise<AdminPasswordLockPayload> {
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }
  if (password.length > 200) {
    throw new Error('Password is too long.');
  }

  const headers = await requireAuthHeaders();
  try {
    const res = await fetch('/api/admin/password/hash', {
      method: 'POST',
      headers,
      body: JSON.stringify({ password }),
    });
    if (isJsonResponse(res) && res.status !== 404 && res.status !== 405) {
      return await readJson<AdminPasswordLockPayload>(res);
    }
  } catch {
    // Fall back to client-side scrypt when deployed statically (e.g., Netlify)
  }

  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = bytesToHex(saltBytes);
  const hash = await clientScryptHex(password, salt);
  return { algo: 'scrypt-v1', salt, hash };
}

export async function verifyAdminPassword(
  password: string,
  lock?: AdminPasswordLockPayload | null
): Promise<{ ok: boolean }> {
  if (!password) {
    throw new Error('Please enter your password.');
  }

  const headers = await requireAuthHeaders();
  try {
    const res = await fetch('/api/admin/password/verify', {
      method: 'POST',
      headers,
      body: JSON.stringify({ password, lock: lock ?? undefined }),
    });
    if (isJsonResponse(res) && res.status !== 404 && res.status !== 405) {
      return await readJson<{ ok: boolean }>(res);
    }
  } catch {
    // Fall back to client-side scrypt verification when deployed statically (e.g., Netlify)
  }

  if (!isValidHexLock(lock)) {
    throw new Error('No admin password is configured yet.');
  }

  const candidateHash = await clientScryptHex(password, lock.salt);
  if (!safeHexEqual(candidateHash, lock.hash)) {
    throw new Error('Incorrect password.');
  }
  return { ok: true };
}
