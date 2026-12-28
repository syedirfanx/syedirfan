import { Menu, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ParsedRoute } from '../lib/router.ts';
import { BrandMark } from './BrandMark.tsx';

interface SiteHeaderProps {
  brandName: string;
  route: ParsedRoute;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS = [
  { label: 'Background', path: '/background', match: ['background'] },
  { label: 'Portfolio', path: '/portfolio', match: ['works', 'work-detail'] },
  { label: 'Blog', path: '/blog', match: ['blog', 'blog-detail'] },
  { label: 'Archive', path: '/archive', match: ['archive'] },
] as const;

export function SiteHeader({ brandName, route, onNavigate, onOpenSearch }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [route]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMenuOpen(false);
    onNavigate(path);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#090C11]/76 backdrop-blur-2xl border-b border-[#262E3C]/65 neon-rule-bottom shadow-[0_12px_40px_rgba(0,0,0,0.46)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 h-16 md:h-20 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="font-brand text-[18px] md:text-[20px] font-semibold tracking-[0.02em] text-[#F2F4F7] hover:text-[#8EB2DC] transition-colors whitespace-nowrap shrink-0"
          >
            {brandName}
          </a>

          {/* Zone 2: Four concise single-line text links */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 xl:gap-9">
            {NAV_ITEMS.map((item) => {
              const active = (item.match as readonly string[]).includes(route.page);
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  data-active={active ? 'true' : 'false'}
                  className={`editorial-link text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#F2F4F7]' : 'text-[#A8B0BE] hover:text-[#F2F4F7]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Subtle search trigger + primary Contact action */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search site"
              title="Search (Ctrl+K)"
              className="w-9 h-9 rounded-md flex items-center justify-center text-[#A8B0BE] hover:text-[#8EB2DC] hover:bg-[#151A22]/80 border border-transparent hover:border-[#2E3646] transition-all duration-200 cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, '/contact')}
              className={`rounded-md px-4 py-2 text-sm font-medium tracking-[0.015em] border transition-all duration-200 whitespace-nowrap shrink-0 ${
                route.page === 'contact'
                  ? 'border-[#8EB2DC] bg-[#8EB2DC] text-[#0C0F14] shadow-[0_6px_20px_rgba(142,178,220,0.2)]'
                  : 'border-[#2E3646]/90 bg-[#151A22]/75 text-[#F2F4F7] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-[#8EB2DC]/80 hover:text-[#8EB2DC]'
              }`}
            >
              Contact
            </a>
          </div>

          {/* Mobile & tablet search + menu buttons */}
          <div className="lg:hidden flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenSearch();
              }}
              aria-label="Search site"
              className="w-10 h-10 flex items-center justify-center text-[#A8B0BE] hover:text-[#8EB2DC] transition-colors shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="w-11 h-11 flex items-center justify-center text-[#F2F4F7] hover:text-[#8EB2DC] transition-colors shrink-0"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile & tablet overlay navigation panel */}
        {menuOpen && (
          <div className="lg:hidden absolute left-0 right-0 top-full z-50 border-t border-b border-[#222833] bg-[#10141B]/98 backdrop-blur-xl px-4 sm:px-6 md:px-10 py-4 sm:py-6 max-h-[calc(100dvh-4rem)] md:max-h-[calc(100dvh-5rem)] overflow-y-auto shadow-[0_24px_48px_rgba(4,6,12,0.65)]">
            <nav aria-label="Mobile" className="flex flex-col divide-y divide-[#1C212B]">
              {NAV_ITEMS.map((item) => {
                const active = (item.match as readonly string[]).includes(route.page);
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={(e) => handleLinkClick(e, item.path)}
                    className={`py-3.5 font-editorial text-lg sm:text-xl font-medium transition-colors ${
                      active ? 'text-[#8EB2DC]' : 'text-[#F2F4F7] hover:text-[#8EB2DC]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="/contact"
                onClick={(e) => handleLinkClick(e, '/contact')}
                className={`py-3.5 font-editorial text-lg sm:text-xl font-medium transition-colors ${
                  route.page === 'contact' ? 'text-[#8EB2DC]' : 'text-[#F2F4F7] hover:text-[#8EB2DC]'
                }`}
              >
                Contact
              </a>
            </nav>
          </div>
        )}
      </header>

      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
          className="lg:hidden fixed inset-0 top-16 md:top-20 z-30 bg-[#080A0F]/60 backdrop-blur-[3px]"
        />
      )}
    </>
  );
}

interface SiteFooterProps {
  brandName: string;
  location: string;
}

export function SiteFooter({ brandName, location }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#222833]/70 neon-rule-top bg-[#0B0E14]/82 backdrop-blur-md">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-12 sm:py-14 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-6 text-[13px] font-normal text-[#A8B0BE]">
        <span className="inline-flex items-center gap-2.5">
          <BrandMark className="w-7 h-7 shrink-0" decorative />
          <span className="font-brand text-sm text-[#F2F4F7] font-semibold tracking-[0.02em]">
            {brandName}
          </span>
        </span>
        <span className="inline-flex items-center gap-3">
          <span className="font-tabular">© {year}</span>
          <span className="text-[#4B5466]" aria-hidden="true">·</span>
          <span>{location}</span>
        </span>
      </div>
    </footer>
  );
}

export function CurtainOverlay({ phase }: { phase: 'idle' | 'covering' | 'revealing' }) {
  return (
    <div
      className="curtain-overlay flex items-center justify-center"
      data-phase={phase}
      aria-hidden="true"
    >
      <div className="curtain-hairline" />
      <BrandMark className="w-14 h-14 opacity-85" decorative />
    </div>
  );
}
