import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientBackground } from './components/AmbientBackground.tsx';
import { SearchModal } from './components/SearchModal.tsx';
import { CurtainOverlay, SiteFooter, SiteHeader } from './components/SiteChrome.tsx';
import { DEFAULT_SITE_CONTENT } from './data/defaultContent.ts';
import { fetchPublicContentFromFirestore } from './lib/firestoreStore.ts';
import { parseRoute, type ParsedRoute } from './lib/router.ts';
import { ArchivePage } from './pages/ArchivePage.tsx';
import { BackgroundPage } from './pages/BackgroundPage.tsx';
import { BlogDetailPage, BlogPage } from './pages/BlogPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { WorkDetailPage, WorksPage } from './pages/WorksPage.tsx';
import { AdminPage } from './pages/admin/AdminPage.tsx';
import type { SiteContent } from './types/site.ts';

type CurtainPhase = 'idle' | 'covering' | 'revealing';

function getPageTitle(route: ParsedRoute): string {
  return route.page === 'admin' ? 'Admin' : 'Syed Irfan';
}

const CACHE_KEY = 'syedirfanx_public_content_v1';

function readCachedContent(): SiteContent | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SiteContent>;
    if (parsed && parsed.profile && parsed.contact && Array.isArray(parsed.projects)) {
      return parsed as SiteContent;
    }
  } catch {
    // Ignore storage access or parse errors
  }
  return null;
}

function writeCachedContent(data: SiteContent): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export default function App() {
  const [initialCache] = useState<SiteContent | null>(() => readCachedContent());
  const [content, setContent] = useState<SiteContent>(() => initialCache ?? DEFAULT_SITE_CONTENT);
  const [bootReady, setBootReady] = useState<boolean>(() => initialCache !== null);
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [curtainPhase, setCurtainPhase] = useState<CurtainPhase>('idle');
  const [renderKey, setRenderKey] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const transitioningRef = useRef(false);
  const timerIdsRef = useRef<number[]>([]);

  const route = parseRoute(pathname);

  const loadContent = useCallback(async () => {
    try {
      const data = await fetchPublicContentFromFirestore();
      setContent(data);
      writeCachedContent(data);
    } catch {
      // Keep current content state gracefully if network call fails
    } finally {
      setBootReady(true);
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    document.title = getPageTitle(route);
  }, [route]);

  useEffect(() => {
    const clearTimers = () => {
      timerIdsRef.current.forEach((id) => window.clearTimeout(id));
      timerIdsRef.current = [];
    };

    const onPopState = () => {
      setPathname(window.location.pathname || '/');
      setRenderKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      clearTimers();
    };
  }, []);

  useEffect(() => {
    if (route.page === 'admin') {
      setSearchOpen(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [route.page]);

  const navigate = useCallback((targetPath: string, hash?: string) => {
    const normalized = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
    const scrollToTarget = (behavior: ScrollBehavior) => {
      if (hash) {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior, block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior });
    };

    if (normalized === (window.location.pathname || '/')) {
      scrollToTarget('smooth');
      return;
    }
    if (transitioningRef.current) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      window.history.pushState({}, '', normalized);
      setPathname(normalized);
      setRenderKey((k) => k + 1);
      if (hash) {
        window.requestAnimationFrame(() => scrollToTarget('auto'));
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return;
    }

    transitioningRef.current = true;
    setCurtainPhase('covering');

    const t1 = window.setTimeout(() => {
      window.history.pushState({}, '', normalized);
      setPathname(normalized);
      setRenderKey((k) => k + 1);
      if (hash) {
        window.requestAnimationFrame(() => scrollToTarget('auto'));
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      setCurtainPhase('revealing');

      const t2 = window.setTimeout(() => {
        setCurtainPhase('idle');
        transitioningRef.current = false;
      }, 440);
      timerIdsRef.current.push(t2);
    }, 360);

    timerIdsRef.current.push(t1);
  }, []);

  // Hidden standalone /admin route — never wrapped in public header/footer
  if (route.page === 'admin') {
    return (
      <>
        <CurtainOverlay phase={curtainPhase} />
        <div key={renderKey} className="page-reveal">
          <AdminPage onContentSaved={loadContent} onNavigate={navigate} />
        </div>
      </>
    );
  }

  if (!bootReady) {
    return (
      <div className="min-h-screen synthwave-ambient bg-[#0C0F14] text-[#A8B0BE] flex items-center justify-center p-6">
        <p className="relative z-10 font-tabular text-sm font-medium tracking-[0.06em]">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen synthwave-ambient text-[#F2F4F7] flex flex-col">
      <AmbientBackground />
      <CurtainOverlay phase={curtainPhase} />

      <div className="relative z-10 flex flex-col flex-1">
        <SiteHeader
          brandName={content.profile.name}
          route={route}
          onNavigate={navigate}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main className="flex-1">
          <div key={renderKey} className="page-reveal">
            {route.page === 'home' && <HomePage content={content} onNavigate={navigate} />}
            {route.page === 'background' && (
              <BackgroundPage content={content} onNavigate={navigate} />
            )}
            {route.page === 'works' && <WorksPage content={content} onNavigate={navigate} />}
            {route.page === 'work-detail' && (
              <WorkDetailPage content={content} slug={route.slug} onNavigate={navigate} />
            )}
            {route.page === 'blog' && <BlogPage content={content} onNavigate={navigate} />}
            {route.page === 'blog-detail' && (
              <BlogDetailPage content={content} slug={route.slug} onNavigate={navigate} />
            )}
            {route.page === 'archive' && <ArchivePage content={content} />}
            {route.page === 'contact' && <ContactPage content={content} />}
          </div>
        </main>

        <SiteFooter
          brandName={content.profile.name}
          location={content.profile.location}
          onNavigate={navigate}
        />
      </div>

      <SearchModal
        open={searchOpen}
        content={content}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}
