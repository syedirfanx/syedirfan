export interface ParsedLinkedInPost {
  canonicalUrl: string;
  embedUrl: string | null;
}

const URN_RE = /urn:li:(activity|ugcPost|share):(\d+)/i;
const ACTIVITY_ID_RE = /(?:activity|ugcPost|share)[:\-](\d{10,25})/i;
const IFRAME_SRC_RE = /<iframe[^>]+src=["']([^"']+)["']/i;

function isLinkedInHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'linkedin.com' ||
    host.endsWith('.linkedin.com') ||
    host === 'lnkd.in'
  );
}

/**
 * Accepts a LinkedIn post URL or a pasted LinkedIn embed <iframe> snippet.
 * Returns a normalized safe https URL and, when a post URN/ID can be extracted,
 * the corresponding LinkedIn embed iframe URL.
 */
export function parseLinkedInPost(raw: string | undefined): ParsedLinkedInPost | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const iframeMatch = IFRAME_SRC_RE.exec(trimmed);
  const candidate = (iframeMatch ? iframeMatch[1] : trimmed).trim();

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  if (!isLinkedInHost(parsed.hostname)) {
    return null;
  }

  const decoded = decodeURIComponent(candidate);
  const urnMatch = URN_RE.exec(decoded);
  if (urnMatch) {
    const kind = urnMatch[1];
    const id = urnMatch[2];
    const normalizedKind =
      kind.toLowerCase() === 'ugcpost'
        ? 'ugcPost'
        : kind.toLowerCase() === 'share'
          ? 'share'
          : 'activity';
    const urn = `urn:li:${normalizedKind}:${id}`;
    return {
      canonicalUrl: `https://www.linkedin.com/feed/update/${urn}`,
      embedUrl: `https://www.linkedin.com/embed/feed/update/${urn}`,
    };
  }

  const idMatch = ACTIVITY_ID_RE.exec(decoded);
  if (idMatch) {
    const id = idMatch[1];
    const isUgc = /ugcPost[:\-]\d+/i.test(decoded);
    const isShare = /share[:\-]\d+/i.test(decoded);
    const normalizedKind = isUgc ? 'ugcPost' : isShare ? 'share' : 'activity';
    const urn = `urn:li:${normalizedKind}:${id}`;
    return {
      canonicalUrl: `https://www.linkedin.com/feed/update/${urn}`,
      embedUrl: `https://www.linkedin.com/embed/feed/update/${urn}`,
    };
  }

  return {
    canonicalUrl: parsed.toString().slice(0, 600),
    embedUrl: null,
  };
}
