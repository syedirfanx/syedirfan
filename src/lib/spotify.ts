const SPOTIFY_TYPES = new Set(['track', 'album', 'playlist', 'episode']);
const SPOTIFY_ID_RE = /^[a-zA-Z0-9]{10,40}$/;

export interface ParsedSpotifyLink {
  type: 'track' | 'album' | 'playlist' | 'episode';
  id: string;
  canonicalUrl: string;
  embedUrl: string;
}

export function parseSpotifyLink(raw: string | undefined): ParsedSpotifyLink | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const uriMatch = /^spotify:(track|album|playlist|episode):([a-zA-Z0-9]{10,40})$/i.exec(trimmed);
  if (uriMatch) {
    const type = uriMatch[1].toLowerCase() as ParsedSpotifyLink['type'];
    const id = uriMatch[2];
    return {
      type,
      id,
      canonicalUrl: `https://open.spotify.com/${type}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
    };
  }

  try {
    const url = new URL(trimmed);
    if (url.hostname !== 'open.spotify.com' && url.hostname !== 'play.spotify.com') {
      return null;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    const cleaned = parts[0]?.startsWith('intl-') ? parts.slice(1) : parts;
    const withoutEmbed = cleaned[0] === 'embed' ? cleaned.slice(1) : cleaned;
    const rawType = (withoutEmbed[0] || '').toLowerCase();
    const id = withoutEmbed[1] || '';

    if (!SPOTIFY_TYPES.has(rawType) || !SPOTIFY_ID_RE.test(id)) {
      return null;
    }

    const type = rawType as ParsedSpotifyLink['type'];
    return {
      type,
      id,
      canonicalUrl: `https://open.spotify.com/${type}/${id}`,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
    };
  } catch {
    return null;
  }
}
