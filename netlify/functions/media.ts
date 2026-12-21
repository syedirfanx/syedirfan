import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/functions';

const SAFE_KEY_RE = /^[a-f0-9-]{8,64}\.(jpg|png|gif|webp)$/i;
const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
};

function extractKey(req: Request): string {
  const url = new URL(req.url);
  const queryKey = url.searchParams.get('key') || '';
  if (queryKey) return queryKey.replace(/^\/+/, '');

  const segments = url.pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] || '';
  return last === 'media' ? '' : last;
}

export default async function handler(req: Request, _context: Context): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405 });
  }

  const rawKey = extractKey(req);
  if (!SAFE_KEY_RE.test(rawKey)) {
    return new Response('Not found', { status: 404 });
  }

  const ext = rawKey.split('.').pop()?.toLowerCase() || '';
  const fallbackMime = MIME_BY_EXT[ext] || 'application/octet-stream';

  try {
    const store = getStore({ name: 'uploads', consistency: 'strong' });
    const entry = await store.getWithMetadata(rawKey, { type: 'arrayBuffer' });
    if (!entry || !entry.data) {
      return new Response('Not found', { status: 404 });
    }

    const metaMime =
      typeof entry.metadata?.contentType === 'string' && entry.metadata.contentType.startsWith('image/')
        ? entry.metadata.contentType
        : fallbackMime;

    return new Response(new Uint8Array(entry.data), {
      status: 200,
      headers: {
        'Content-Type': metaMime,
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'cross-origin',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Storage read failed';
    return new Response(msg, { status: 500 });
  }
}
