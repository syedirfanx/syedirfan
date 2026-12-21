import { useCallback, useEffect, useRef, useState } from 'react';
import { CurtainOverlay, SiteFooter, SiteHeader } from './components/SiteChrome.tsx';
import { DEFAULT_SITE_CONTENT } from './data/defaultContent.ts';
import { fetchPublicContentFromFirestore } from './lib/firestoreStore.ts';
import { parseRoute, type ParsedRoute } from './lib/router.ts';
import { ArchivePage } from './pages/ArchivePage.tsx';
import { BackgroundPage } from './pages/BackgroundPage.tsx';
import { BlogDetailPage, BlogPage } from './pages/BlogPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { ExperiencePage } from './pages/ExperiencePage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { WorkDetailPage, WorksPage } from './pages/WorksPage.tsx';
import { AdminPage } from './pages/admin/AdminPage.tsx';
import type { SiteContent } from './types/site.ts';

type CurtainPhase = 'idle' | 'covering' | 'revealing';

function getPageTitle(route: ParsedRoute, content: SiteContent): string {
  const brand = content.profile.name;
  switch (route.page) {
    case 'home':
      return `${brand} — ${content.profile.role}`;
    case 'background':
      return `Background — ${brand}`;
    case 'experience':
      return `Experience — ${brand}`;
    case 'works':
      return `Research & Projects — ${brand}`;
    case 'work-detail': {
      const proj = content.projects.find((p) => p.slug === route.slug);
      return proj ? `${proj.title} — ${brand}` : `Research & Projects — ${brand}`;
    }
    case 'blog':
      return `Blog — ${brand}`;
    case 'blog-detail': {
      const post = content.posts.find((p) => p.slug === route.slug);
      return post ? `${post.title} — ${brand}` : `Blog — ${brand}`;
    }
    case 'archive':
      return `Archive — ${brand}`;
    case 'contact':
      return `Contact — ${brand}`;
    case 'admin':
      return 'Admin';
  }
}

export default function App() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [curtainPhase, setCurtainPhase] = useState<CurtainPhase>('idle');
  const [renderKey, setRenderKey] = useState(0);
  const transitioningRef = useRef(false);
  const timerIdsRef = useRef<number[]>([]);

  const route = parseRoute(pathname);

  const loadContent = useCallback(async () => {
    try {
      const data = await fetchPublicContentFromFirestore();
      setContent(data);
    } catch {
      // Keep current content state gracefully if network call fails
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    document.title = getPageTitle(route, content);
  }, [route, content]);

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

  const navigate = useCallback((targetPath: string) => {
    const normalized = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
    if (normalized === (window.location.pathname || '/')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (transitioningRef.current) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      window.history.pushState({}, '', normalized);
      setPathname(normalized);
      setRenderKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    transitioningRef.current = true;
    setCurtainPhase('covering');

    const t1 = window.setTimeout(() => {
      window.history.pushState({}, '', normalized);
      setPathname(normalized);
      setRenderKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: 'auto' });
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

  return (
    <div className="min-h-screen synthwave-ambient text-[#F4F2FF] flex flex-col">
      <CurtainOverlay phase={curtainPhase} />

      <SiteHeader brandName={content.profile.name} route={route} onNavigate={navigate} />

      <main className="flex-1">
        <div key={renderKey} className="page-reveal">
          {route.page === 'home' && <HomePage content={content} onNavigate={navigate} />}
          {route.page === 'background' && (
            <BackgroundPage content={content} onNavigate={navigate} />
          )}
          {route.page === 'experience' && (
            <ExperiencePage content={content} onNavigate={navigate} />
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
  );
}
