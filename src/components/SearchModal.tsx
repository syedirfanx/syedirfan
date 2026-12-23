import { ArrowUpRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SiteContent } from '../types/site.ts';

interface SearchResult {
  id: string;
  section: string;
  title: string;
  meta: string;
  snippet?: string;
  path: string;
  hash?: string;
}

interface SearchModalProps {
  open: boolean;
  content: SiteContent;
  onClose: () => void;
  onNavigate: (path: string, hash?: string) => void;
}

const QUICK_PAGES: SearchResult[] = [
  { id: 'page-home', section: 'Pages', title: 'Home', meta: 'Introduction & overview', path: '/' },
  {
    id: 'page-background',
    section: 'Pages',
    title: 'Background',
    meta: 'Story, experience, education & extracurriculars',
    path: '/background',
  },
  { id: 'page-portfolio', section: 'Pages', title: 'Portfolio', meta: 'Selected work & projects', path: '/portfolio' },
  { id: 'page-blog', section: 'Pages', title: 'Blog', meta: 'Articles & notes', path: '/blog' },
  { id: 'page-archive', section: 'Pages', title: 'Archive', meta: 'Photography & music', path: '/archive' },
  { id: 'page-contact', section: 'Pages', title: 'Contact', meta: 'Get in touch', path: '/contact' },
];

function extractSnippet(parts: Array<string | undefined>, query: string): string | undefined {
  const lower = query.toLowerCase();
  for (const part of parts) {
    if (!part) continue;
    const clean = part.replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const idx = clean.toLowerCase().indexOf(lower);
    if (idx !== -1) {
      const start = Math.max(0, idx - 32);
      const end = Math.min(clean.length, idx + lower.length + 72);
      const prefix = start > 0 ? '...' : '';
      const suffix = end < clean.length ? '...' : '';
      return `${prefix}${clean.slice(start, end)}${suffix}`;
    }
  }
  return undefined;
}

export function SearchModal({ open, content, onClose, onNavigate }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const terms = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
    const matchesAll = (haystack: string) => {
      const lower = haystack.toLowerCase();
      return terms.every((t) => lower.includes(t));
    };

    const hits: SearchResult[] = [];

    // Pages
    for (const page of QUICK_PAGES) {
      if (matchesAll(`${page.title} ${page.meta}`)) {
        hits.push(page);
      }
    }

    // Portfolio projects
    for (const proj of content.projects) {
      const searchable = [
        proj.title,
        proj.subtitle,
        proj.category,
        proj.role,
        proj.year,
        proj.stack,
        proj.location,
        proj.coAuthors,
        proj.supervisor,
        proj.summary,
        proj.problem,
        proj.approach,
        proj.outcome,
      ]
        .filter(Boolean)
        .join(' ');
      if (matchesAll(searchable)) {
        hits.push({
          id: `proj-${proj.id}`,
          section: 'Portfolio',
          title: proj.title,
          meta: [proj.category, proj.year].filter(Boolean).join(' · '),
          snippet:
            extractSnippet([proj.subtitle, proj.summary, proj.stack, proj.coAuthors], terms[0]) ||
            proj.subtitle,
          path: `/portfolio/${encodeURIComponent(proj.slug)}`,
        });
      }
    }

    // Published blog posts only (never expose drafts)
    for (const post of content.posts) {
      if (post.status !== 'published') continue;
      const blockTexts = post.blocks
        .filter((b) => b.type !== 'image')
        .map((b) => b.content);
      const searchable = [post.title, post.excerpt, post.category, post.date, ...blockTexts]
        .filter(Boolean)
        .join(' ');
      if (matchesAll(searchable)) {
        hits.push({
          id: `post-${post.id}`,
          section: 'Blog',
          title: post.title,
          meta: [post.category, post.date].filter(Boolean).join(' · '),
          snippet: extractSnippet([post.excerpt, ...blockTexts], terms[0]) || post.excerpt,
          path: `/blog/${encodeURIComponent(post.slug)}`,
        });
      }
    }

    // Experience
    for (const exp of content.experience) {
      const searchable = [
        exp.role,
        exp.organization,
        exp.discipline,
        exp.location,
        exp.period,
        exp.summary,
        ...exp.highlights,
      ]
        .filter(Boolean)
        .join(' ');
      if (matchesAll(searchable)) {
        hits.push({
          id: `exp-${exp.id}`,
          section: 'Experience',
          title: exp.role,
          meta: [exp.organization, exp.period].filter(Boolean).join(' · '),
          snippet: extractSnippet([exp.summary, ...exp.highlights], terms[0]) || exp.summary,
          path: '/background',
          hash: 'experience',
        });
      }
    }

    // Education
    for (const edu of content.profile.education) {
      const searchable = [edu.degree, edu.institution, edu.location, edu.period, edu.note]
        .filter(Boolean)
        .join(' ');
      if (matchesAll(searchable)) {
        hits.push({
          id: `edu-${edu.id}`,
          section: 'Education',
          title: edu.degree,
          meta: [edu.institution, edu.period].filter(Boolean).join(' · '),
          snippet: edu.note || undefined,
          path: '/background',
        });
      }
    }

    // Extracurriculars
    for (const ext of content.extracurriculars) {
      const searchable = [ext.title, ext.category, ext.organization, ext.period, ext.description]
        .filter(Boolean)
        .join(' ');
      if (matchesAll(searchable)) {
        hits.push({
          id: `ext-${ext.id}`,
          section: 'Extracurriculars',
          title: ext.title,
          meta: [ext.organization || ext.category, ext.period].filter(Boolean).join(' · '),
          snippet: ext.description || undefined,
          path: '/background',
          hash: 'extracurriculars',
        });
      }
    }

    // Archive albums (grouped by album name)
    const albums = new Map<
      string,
      { name: string; description: string; captions: string[]; count: number }
    >();
    for (const item of content.gallery) {
      const name = (item.album || 'General').trim() || 'General';
      const key = name.toLowerCase();
      const existing = albums.get(key);
      if (existing) {
        existing.count += 1;
        if (!existing.description && item.albumDescription) {
          existing.description = item.albumDescription;
        }
        if (item.caption) existing.captions.push(item.caption);
        if (item.title) existing.captions.push(item.title);
      } else {
        albums.set(key, {
          name,
          description: item.albumDescription || '',
          captions: [item.caption, item.title].filter(Boolean),
          count: 1,
        });
      }
    }
    for (const [key, album] of albums.entries()) {
      const searchable = [album.name, album.description, ...album.captions].join(' ');
      if (matchesAll(searchable)) {
        hits.push({
          id: `album-${key}`,
          section: 'Archive',
          title: album.name,
          meta: `${album.count} ${album.count === 1 ? 'photo' : 'photos'}`,
          snippet: extractSnippet([album.description, ...album.captions], terms[0]) || album.description || undefined,
          path: '/archive',
        });
      }
    }

    return hits.slice(0, 24);
  }, [content, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        const item = results[activeIndex];
        onClose();
        onNavigate(item.path, item.hash);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, onClose, onNavigate, open, results]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-result-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  if (!open) return null;

  const grouped: Array<{ section: string; items: Array<{ item: SearchResult; index: number }> }> =
    [];
  results.forEach((item, index) => {
    const existing = grouped.find((g) => g.section === item.section);
    if (existing) {
      existing.items.push({ item, index });
    } else {
      grouped.push({ section: item.section, items: [{ item, index }] });
    }
  });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search site"
      className="fixed inset-0 z-[95] flex items-start justify-center bg-[#080A0F]/80 backdrop-blur-md px-4 pt-16 sm:pt-24 pb-8"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[620px] rounded-xl border border-[#222833] bg-[#10141B] shadow-[0_28px_70px_rgba(4,6,12,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input bar */}
        <div
          className={`flex items-center gap-3 px-4 sm:px-5 h-14 ${
            query.trim() ? 'border-b border-[#1D222C]' : ''
          }`}
        >
          <Search className="w-4 h-4 text-[#8EB2DC] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, articles, background, albums..."
            aria-label="Search site content"
            className="flex-1 min-w-0 bg-transparent text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-[#8890A0] hover:text-[#F2F4F7] px-1.5 py-1 transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#A8B0BE] hover:text-[#F2F4F7] hover:bg-[#191E27] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        {query.trim() && (
          <div ref={listRef} className="max-h-[min(60vh,460px)] overflow-y-auto py-2">
            {results.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-[#A8B0BE]">No matches for &ldquo;{query.trim()}&rdquo;.</p>
                <p className="mt-1 text-xs text-[#757E8F]">
                  Try a project name, topic, technology, or organization.
                </p>
              </div>
            ) : (
              grouped.map((group) => (
                <div key={group.section} className="py-1.5">
                  <p className="px-4 sm:px-5 pb-1.5 text-[11px] font-medium tracking-[0.06em] uppercase text-[#757E8F]">
                    {group.section}
                  </p>
                  {group.items.map(({ item, index }) => {
                    const isActive = index === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-result-index={index}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => {
                          onClose();
                          onNavigate(item.path, item.hash);
                        }}
                        className={`w-full px-4 sm:px-5 py-2.5 text-left flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                          isActive ? 'bg-[#19202B]' : 'hover:bg-[#151A22]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
                            <span
                              className={`text-sm font-medium truncate ${
                                isActive ? 'text-[#8EB2DC]' : 'text-[#F2F4F7]'
                              }`}
                            >
                              {item.title}
                            </span>
                            {item.meta && (
                              <span className="text-xs text-[#8890A0] font-tabular truncate">
                                {item.meta}
                              </span>
                            )}
                          </div>
                          {item.snippet && (
                            <p className="mt-0.5 text-xs text-[#8890A0] line-clamp-1">
                              {item.snippet}
                            </p>
                          )}
                        </div>
                        <ArrowUpRight
                          className={`w-3.5 h-3.5 mt-0.5 shrink-0 transition-colors ${
                            isActive ? 'text-[#8EB2DC]' : 'text-[#4B5466]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
