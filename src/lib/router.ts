export type ParsedRoute =
  | { page: 'home' }
  | { page: 'background' }
  | { page: 'works' }
  | { page: 'work-detail'; slug: string }
  | { page: 'blog' }
  | { page: 'blog-detail'; slug: string }
  | { page: 'archive' }
  | { page: 'contact' }
  | { page: 'admin' };

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/background' || clean === '/experience') return { page: 'background' };
  if (clean === '/portfolio' || clean === '/works') return { page: 'works' };
  if (clean.startsWith('/portfolio/')) {
    const slug = safeDecode(clean.slice('/portfolio/'.length));
    return slug ? { page: 'work-detail', slug } : { page: 'works' };
  }
  if (clean.startsWith('/works/')) {
    const slug = safeDecode(clean.slice('/works/'.length));
    return slug ? { page: 'work-detail', slug } : { page: 'works' };
  }
  if (clean === '/blog') return { page: 'blog' };
  if (clean.startsWith('/blog/')) {
    const slug = safeDecode(clean.slice('/blog/'.length));
    return slug ? { page: 'blog-detail', slug } : { page: 'blog' };
  }
  if (clean === '/archive') return { page: 'archive' };
  if (clean === '/contact') return { page: 'contact' };
  if (clean === '/admin' || clean.startsWith('/admin/')) return { page: 'admin' };
  return { page: 'home' };
}

export function isSafeHref(raw: string | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function formatReadableDate(iso: string): string {
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
