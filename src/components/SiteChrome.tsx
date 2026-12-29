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
      <header className="sticky top-0 z-40 bg-[#06080B]/76 backdrop-blur-2xl border-b border-[#1D2430]/85 neon-rule-bottom shadow-[inset_0_-1px_0_rgba(255,255,255,0.035),0_18px_48px_rgba(0,0,0,0.62)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 h-16 md:h-20 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="font-wordmark uppercase text-[15px] md:text-[17px] font-semibold tracking-[0.22em] leading-none text-[#F2F4F7] hover:text-[#8EB2DC] transition-colors whitespace-nowrap shrink-0"
          >
            {brandName}
          </a>

          {/* Zone 2: Four concise single-line uppercase links */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-8 xl:gap-11">
            {NAV_ITEMS.map((item) => {
              const active = (item.match as readonly string[]).includes(route.page);
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  data-active={active ? 'true' : 'false'}
                  className={`editorial-link text-[11.5px] font-medium uppercase tracking-[0.16em] transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#F2F4F7]' : 'text-[#96A0B0] hover:text-[#F2F4F7]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Subtle search trigger + divider + Contact action */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search site"
              title="Search (Ctrl+K)"
              className="w-9 h-9 rounded-md flex items-center justify-center text-[#96A0B0] hover:text-[#F2F4F7] hover:bg-[#121721]/85 border border-transparent hover:border-[#2A3343] transition-all duration-200 cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>
            <span aria-hidden="true" className="w-px h-4 bg-[#222A38]" />
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, '/contact')}
              className={`rounded-md px-4 py-2 text-[11.5px] font-semibold uppercase tracking-[0.14em] border transition-all duration-200 whitespace-nowrap shrink-0 ${
                route.page === 'contact'
                  ? 'border-[#8EB2DC] bg-[#8EB2DC] text-[#06080B] shadow-[0_8px_24px_rgba(142,178,220,0.22)]'
                  : 'border-[#2A3445] bg-[#0F141C]/85 text-[#F2F4F7] shadow-[inset_0_1px_0_rgba(255,255,255,0.065)] hover:border-[#8EB2DC]/75 hover:bg-[#141B26] hover:text-[#8EB2DC]'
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
              className="w-11 h-11 flex items-center justify-center text-[#F2F4F7] hover:text-[#8EB2DC] transition-colors shrink-0 cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile & tablet overlay navigation panel */}
        {menuOpen && (
          <div className="lg:hidden absolute left-0 right-0 top-full z-50 border-t border-b border-[#1D2430] bg-[#070A0F]/97 backdrop-blur-2xl px-4 sm:px-6 md:px-10 py-4 sm:py-6 max-h-[calc(100dvh-4rem)] md:max-h-[calc(100dvh-5rem)] overflow-y-auto shadow-[0_24px_56px_rgba(0,0,0,0.72)]">
            <nav aria-label="Mobile" className="flex flex-col divide-y divide-[#171C26]">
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
  onNavigate?: (path: string) => void;
}

export function SiteFooter({ brandName, location, onNavigate }: SiteFooterProps) {
  const year = new Date().getFullYear();

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="border-t border-[#1D2430]/85 neon-rule-top bg-[#06080B]/84 backdrop-blur-xl">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-12 sm:py-14 flex flex-col items-center text-center lg:flex-row lg:items-center lg:justify-between lg:text-left gap-7 lg:gap-8">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-3 text-[#F2F4F7] hover:text-[#8EB2DC] transition-colors shrink-0"
        >
          <BrandMark className="w-7 h-7 shrink-0" decorative />
          <span className="font-wordmark uppercase text-[12px] md:text-[13px] font-semibold tracking-[0.22em] leading-none">
            {brandName}
          </span>
        </a>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#8E98A8]"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => handleLinkClick(e, item.path)}
              className="hover:text-[#F2F4F7] transition-colors whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
          <a
            href="/contact"
            onClick={(e) => handleLinkClick(e, '/contact')}
            className="hover:text-[#F2F4F7] transition-colors whitespace-nowrap"
          >
            Contact
          </a>
        </nav>

        <span className="inline-flex items-center gap-3 text-[12px] font-normal tracking-[0.04em] text-[#8E98A8] shrink-0">
          <span className="font-tabular">© {year}</span>
          <span className="text-[#3C4555]" aria-hidden="true">·</span>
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
