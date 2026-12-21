import { getStore } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const ADMIN_EMAIL = 'syed111042@gmail.com';
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'windy-hub-2mn89';
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export const config: Config = {
  path: ['/api/admin/upload', '/.netlify/functions/admin-upload'],
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function detectImageExtension(bytes: Uint8Array): { ext: string; mime: string } | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  const gifSig = String.fromCharCode(...bytes.slice(0, 6));
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return { ext: 'gif', mime: 'image/gif' };
  }
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export default async function handler(req: Request, _context: Context): Promise<Response> {
  try {
    if (req.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    const authHeader = req.headers.get('authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }
    const idToken = authHeader.slice(7).trim();
    if (!idToken) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }

    try {
      const { payload } = await jwtVerify(idToken, JWKS, {
        issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
        audience: FIREBASE_PROJECT_ID,
        algorithms: ['RS256'],
      });
      const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
      const emailVerified = payload.email_verified === true;
      const sub = typeof payload.sub === 'string' ? payload.sub : '';
      if (!sub || !emailVerified || email !== ADMIN_EMAIL) {
        return jsonResponse({ error: 'Admin access denied.' }, 403);
      }
    } catch {
      return jsonResponse({ error: 'Invalid or expired session token.' }, 401);
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Invalid request body.' }, 400);
    }

    const rawData = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
    if (!rawData) {
      return jsonResponse({ error: 'No image data received.' }, 400);
    }

    const base64Payload = rawData.includes(',') ? rawData.slice(rawData.indexOf(',') + 1) : rawData;
    let bytes: Uint8Array;
    try {
      bytes = decodeBase64ToBytes(base64Payload);
    } catch {
      return jsonResponse({ error: 'Invalid image encoding.' }, 400);
    }

    if (bytes.length === 0) {
      return jsonResponse({ error: 'Uploaded file is empty.' }, 400);
    }
    if (bytes.length > MAX_UPLOAD_BYTES) {
      return jsonResponse({ error: 'Image must be 4 MB or smaller.' }, 413);
    }

    const detected = detectImageExtension(bytes);
    if (!detected) {
      return jsonResponse({ error: 'Only PNG, JPEG, WebP, or GIF images are allowed.' }, 400);
    }

    const safeName = `${crypto.randomUUID()}.${detected.ext}`;
    const store = getStore('uploads');
    const payloadBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    await store.set(safeName, payloadBuffer, {
      metadata: {
        contentType: detected.mime,
        size: bytes.length,
      },
    });

    const origin = new URL(req.url).origin;
    return jsonResponse(
      {
        url: `${origin}/uploads/${safeName}`,
        mimeType: detected.mime,
        size: bytes.length,
      },
      201
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected upload failure.';
    return jsonResponse({ error: message }, 500);
  }
}
