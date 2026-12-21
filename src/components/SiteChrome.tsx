import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ParsedRoute } from '../lib/router.ts';

interface SiteHeaderProps {
  brandName: string;
  route: ParsedRoute;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS = [
  { label: 'Background', path: '/background', match: ['background'] },
  { label: 'Experience', path: '/experience', match: ['experience'] },
  { label: 'Research & Projects', path: '/works', match: ['works', 'work-detail'] },
  { label: 'Blog', path: '/blog', match: ['blog', 'blog-detail'] },
  { label: 'Archive', path: '/archive', match: ['archive'] },
] as const;

export function SiteHeader({ brandName, route, onNavigate }: SiteHeaderProps) {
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
      <header className="sticky top-0 z-40 bg-[#07060F]/86 backdrop-blur-lg border-b border-[#262040] neon-rule-bottom">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 h-16 md:h-20 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="font-editorial text-xl md:text-2xl font-bold tracking-[-0.02em] synthwave-gradient-text hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
          >
            {brandName}
          </a>

          {/* Zone 2: Five concise single-line text links (desktop lg+ to prevent tablet crowding) */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-5 xl:gap-8">
            {NAV_ITEMS.map((item) => {
              const active = (item.match as readonly string[]).includes(route.page);
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  data-active={active ? 'true' : 'false'}
                  className={`editorial-link text-[15px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#F4F2FF]' : 'text-[#B4ADD1] hover:text-[#F4F2FF]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action link */}
          <div className="hidden lg:flex items-center shrink-0">
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, '/contact')}
              className={`px-4 py-2 text-sm font-medium tracking-[0.02em] border transition-all whitespace-nowrap shrink-0 ${
                route.page === 'contact'
                  ? 'border-[#FF2E88] text-[#F4F2FF] bg-[#FF2E88] shadow-[0_0_20px_rgba(255,46,136,0.4)]'
                  : 'border-[#00E5FF]/55 text-[#00E5FF] hover:border-[#00E5FF] hover:bg-[#00E5FF]/10 hover:shadow-[0_0_18px_rgba(0,229,255,0.22)]'
              }`}
            >
              Contact
            </a>
          </div>

          {/* Mobile & tablet menu button */}
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden w-11 h-11 flex items-center justify-center text-[#F4F2FF] hover:text-[#00E5FF] transition-colors shrink-0"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile & tablet overlay navigation panel (does not push page content) */}
        {menuOpen && (
          <div className="lg:hidden absolute left-0 right-0 top-full z-50 border-t border-b border-[#262040] bg-[#090714] px-4 sm:px-6 md:px-10 py-4 sm:py-6 max-h-[calc(100dvh-4rem)] md:max-h-[calc(100dvh-5rem)] overflow-y-auto shadow-[0_24px_48px_rgba(4,3,10,0.85)]">
            <nav aria-label="Mobile" className="flex flex-col divide-y divide-[#1D1833]">
              {NAV_ITEMS.map((item) => {
                const active = (item.match as readonly string[]).includes(route.page);
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={(e) => handleLinkClick(e, item.path)}
                    className={`py-4 font-editorial text-xl sm:text-2xl font-medium transition-colors ${
                      active ? 'text-[#FF2E88]' : 'text-[#F4F2FF] hover:text-[#00E5FF]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="/contact"
                onClick={(e) => handleLinkClick(e, '/contact')}
                className={`py-4 font-editorial text-xl sm:text-2xl font-medium transition-colors ${
                  route.page === 'contact' ? 'text-[#FF2E88]' : 'text-[#00E5FF] hover:text-[#FF2E88]'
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
          className="lg:hidden fixed inset-0 top-16 md:top-20 z-30 bg-[#05040B]/55 backdrop-blur-[2px]"
        />
      )}
    </>
  );
}

interface SiteFooterProps {
  brandName: string;
  location: string;
  onNavigate: (path: string) => void;
}

export function SiteFooter({ brandName, location, onNavigate }: SiteFooterProps) {
  const year = new Date().getFullYear();
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="border-t border-[#262040] neon-rule-top bg-[#07060F]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-10 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm font-medium text-[#B4ADD1]">
          <span className="font-editorial text-base synthwave-gradient-text font-semibold">{brandName}</span>
          <span className="hidden sm:inline text-[#4D4378]" aria-hidden="true">·</span>
          <span className="font-tabular">© {year}</span>
          <span className="hidden sm:inline text-[#4D4378]" aria-hidden="true">·</span>
          <span>{location}</span>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#B4ADD1]">
          <a href="/background" onClick={(e) => handleLink(e, '/background')} className="hover:text-[#00E5FF] transition-colors whitespace-nowrap">
            Background
          </a>
          <a href="/experience" onClick={(e) => handleLink(e, '/experience')} className="hover:text-[#00E5FF] transition-colors whitespace-nowrap">
            Experience
          </a>
          <a href="/works" onClick={(e) => handleLink(e, '/works')} className="hover:text-[#00E5FF] transition-colors whitespace-nowrap">
            Research &amp; Projects
          </a>
          <a href="/blog" onClick={(e) => handleLink(e, '/blog')} className="hover:text-[#00E5FF] transition-colors whitespace-nowrap">
            Blog
          </a>
          <a href="/archive" onClick={(e) => handleLink(e, '/archive')} className="hover:text-[#00E5FF] transition-colors whitespace-nowrap">
            Archive
          </a>
          <a href="/contact" onClick={(e) => handleLink(e, '/contact')} className="hover:text-[#FF2E88] transition-colors whitespace-nowrap">
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
}

export function CurtainOverlay({ phase }: { phase: 'idle' | 'covering' | 'revealing' }) {
  return (
    <div className="curtain-overlay" data-phase={phase} aria-hidden="true">
      <div className="curtain-hairline" />
    </div>
  );
}
