import type { Context } from '@netlify/functions';

const SPOTIFY_TYPES = new Set(['track', 'album', 'playlist', 'episode']);
const SPOTIFY_ID_RE = /^[a-zA-Z0-9]{10,40}$/;

function jsonResponse(body: Record<string, unknown>, status = 200, cacheControl?: string): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  };
  if (cacheControl) {
    headers['Cache-Control'] = cacheControl;
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export default async function handler(req: Request, _context: Context): Promise<Response> {
  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const reqUrl = new URL(req.url);
  const type = (reqUrl.searchParams.get('type') || '').toLowerCase();
  const id = reqUrl.searchParams.get('id') || '';

  if (!SPOTIFY_TYPES.has(type) || !SPOTIFY_ID_RE.test(id)) {
    return jsonResponse({ error: 'Invalid Spotify item.' }, 400);
  }

  try {
    const embedRes = await fetch(`https://open.spotify.com/embed/${type}/${id}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PortfolioPreview/1.0)',
        Accept: 'text/html',
      },
    });
    if (!embedRes.ok) {
      return jsonResponse({ error: 'Could not load Spotify metadata.' }, 502);
    }

    const html = await embedRes.text();
    const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/);
    if (!match) {
      return jsonResponse({ error: 'Spotify metadata unavailable.' }, 502);
    }

    const parsed = JSON.parse(match[1]) as {
      props?: {
        pageProps?: {
          state?: {
            data?: {
              entity?: {
                title?: string;
                name?: string;
                subtitle?: string;
                artists?: Array<{ name?: string }>;
                audioPreview?: { url?: string };
                trackList?: Array<{
                  title?: string;
                  subtitle?: string;
                  audioPreview?: { url?: string };
                }>;
                visualIdentity?: {
                  image?: Array<{ url?: string }>;
                };
              };
            };
          };
        };
      };
    };

    const entity = parsed?.props?.pageProps?.state?.data?.entity;
    if (!entity) {
      return jsonResponse({ error: 'Track not found.' }, 404);
    }

    const firstPlayableTrack = entity.trackList?.find((t) => Boolean(t?.audioPreview?.url));
    const title = entity.title || entity.name || firstPlayableTrack?.title || 'Spotify Audio';
    const artistList = (entity.artists || [])
      .map((a) => (typeof a?.name === 'string' ? a.name.trim() : ''))
      .filter(Boolean);
    const artist =
      artistList.join(', ') || entity.subtitle || firstPlayableTrack?.subtitle || 'Spotify';
    const coverUrl = entity.visualIdentity?.image?.[0]?.url || '';
    const previewUrl = entity.audioPreview?.url || firstPlayableTrack?.audioPreview?.url || '';

    return jsonResponse(
      {
        title,
        artist,
        coverUrl,
        previewUrl,
        spotifyUrl: `https://open.spotify.com/${type}/${id}`,
      },
      200,
      'public, max-age=3600'
    );
  } catch {
    return jsonResponse({ error: 'Failed to fetch Spotify preview.' }, 502);
  }
}
