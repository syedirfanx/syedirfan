import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MediaPlate } from '../components/MediaPlate.tsx';
import { isSafeHref } from '../lib/router.ts';
import type { SiteContent } from '../types/site.ts';

const DEFAULT_CATEGORIES = ['Systems', 'Product', 'Open Source'];

interface WorksPageProps {
  content: SiteContent;
  onNavigate: (path: string) => void;
}

export function WorksPage({ content, onNavigate }: WorksPageProps) {
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filters = useMemo(() => {
    const base =
      content.profile.projectCategories && content.profile.projectCategories.length > 0
        ? content.profile.projectCategories
        : DEFAULT_CATEGORIES;
    const seen = new Set<string>();
    const list: string[] = [];

    for (const raw of base) {
      const name = raw.trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    }
    for (const proj of content.projects) {
      const name = (proj.category || '').trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    }

    return ['All', ...list];
  }, [content.profile.projectCategories, content.projects]);

  const effectiveFilter = filters.includes(activeFilter) ? activeFilter : 'All';
  const filtered =
    effectiveFilter === 'All'
      ? content.projects
      : content.projects.filter((p) => p.category === effectiveFilter);

  const previewProject =
    filtered.find((p) => p.id === hoveredId) ?? filtered[0] ?? null;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10 md:py-16">
      <h1 className="sr-only">Portfolio</h1>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-[#262040] neon-rule-bottom pb-4 mb-8 sm:mb-10">
        {/* Interactive Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter projects"
          className="flex flex-wrap items-center gap-x-5 gap-y-3"
        >
          {filters.map((cat) => {
            const active = effectiveFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveFilter(cat);
                  setHoveredId(null);
                }}
                className={`editorial-link text-sm font-medium tracking-[0.02em] transition-colors cursor-pointer whitespace-nowrap shrink-0 pb-1 ${
                  active ? 'text-[#00E5FF]' : 'text-[#B4ADD1] hover:text-[#F4F2FF]'
                }`}
                data-active={active ? 'true' : 'false'}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <span className="font-tabular text-sm font-medium text-[#FF2E88] whitespace-nowrap">
          {String(filtered.length).padStart(2, '0')} {filtered.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 border-y border-[#262040] text-center">
          <p className="font-editorial text-2xl text-[#9F97BD]">
            No projects published in this category yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Numbered Works Index */}
          <div className="lg:col-span-7 divide-y divide-[#262040] border-y border-[#262040]">
            {filtered.map((project, idx) => {
              const isHighlighted = previewProject?.id === project.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(project.id)}
                  onFocus={() => setHoveredId(project.id)}
                  onClick={() => onNavigate(`/portfolio/${project.slug}`)}
                  className="w-full py-6 sm:py-7 flex items-start justify-between gap-4 sm:gap-6 text-left group cursor-pointer"
                >
                  <div className="flex items-baseline gap-4 sm:gap-5 md:gap-7 flex-1 min-w-0">
                    <span className="font-tabular text-sm font-medium text-[#FF2E88] shrink-0">
                      {project.index || String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex-1 min-w-0">
                      <h2
                        className={`font-editorial text-xl sm:text-2xl font-semibold transition-colors ${
                          isHighlighted
                            ? 'text-[#00E5FF]'
                            : 'text-[#F4F2FF] group-hover:text-[#00E5FF]'
                        }`}
                      >
                        {project.title}
                      </h2>
                      <p className="mt-1.5 text-[15px] text-[#B4ADD1]">{project.subtitle}</p>
                      <p className="mt-3 text-sm font-medium text-[#B4ADD1]">
                        <span>{project.category}</span>
                        <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
                        <span className="font-tabular">{project.year}</span>
                        <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
                        <span>{project.role}</span>
                      </p>
                      <div className="lg:hidden mt-4 w-full max-w-[440px]">
                        <MediaPlate
                          src={project.image}
                          alt={project.imageAlt}
                          fallbackTitle={project.title}
                          className="aspect-[16/10]"
                        />
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 mt-1.5 sm:mt-2 shrink-0 text-[#B4ADD1] group-hover:text-[#FF2E88] transition-colors" />
                </button>
              );
            })}
          </div>

          {/* Desktop Hover Preview Plate */}
          <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-28">
            {previewProject && (
              <div>
                <MediaPlate
                  src={previewProject.image}
                  alt={previewProject.imageAlt}
                  fallbackTitle={previewProject.title}
                  className="aspect-[16/10] shadow-[0_16px_48px_rgba(7,6,15,0.85),0_0_32px_rgba(0,229,255,0.1)]"
                />
                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <p className="text-sm font-semibold text-[#F4F2FF]">{previewProject.title}</p>
                  <p className="font-tabular text-sm font-medium text-[#FF2E88]">{previewProject.year}</p>
                </div>
                <p className="mt-2 text-[15px] leading-[1.65] text-[#B4ADD1]">
                  {previewProject.summary}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface WorkDetailPageProps {
  content: SiteContent;
  slug: string;
  onNavigate: (path: string) => void;
}

export function WorkDetailPage({ content, slug, onNavigate }: WorkDetailPageProps) {
  const index = content.projects.findIndex((p) => p.slug === slug);
  const project = index >= 0 ? content.projects[index] : null;

  if (!project) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-20 sm:py-28 text-center">
        <p className="text-sm font-medium text-[#FF2E88] mb-4">Project Not Found</p>
        <h1 className="font-editorial text-4xl font-semibold text-[#F4F2FF] mb-8">
          This monograph is not in the archive.
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/portfolio')}
          className="editorial-link text-[15px] font-medium text-[#F4F2FF] hover:text-[#00E5FF] cursor-pointer"
        >
          Return to Portfolio
        </button>
      </div>
    );
  }

  const prevProject = index > 0 ? content.projects[index - 1] : content.projects[content.projects.length - 1];
  const nextProject = index < content.projects.length - 1 ? content.projects[index + 1] : content.projects[0];

  return (
    <article className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-12 md:py-20">
      <button
        type="button"
        onClick={() => onNavigate('/portfolio')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#B4ADD1] hover:text-[#00E5FF] transition-colors mb-8 sm:mb-12 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Portfolio</span>
      </button>

      <header className="max-w-4xl">
        <p className="text-sm font-medium text-[#FF2E88] font-tabular mb-4">
          <span>Project {project.index}</span>
          <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
          <span className="text-[#00E5FF]">{project.category}</span>
          <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
          <span className="text-[#B4ADD1]">{project.year}</span>
        </p>
        <h1 className="font-editorial text-[clamp(1.75rem,3.8vw,3.1rem)] leading-[1.12] font-semibold text-[#F4F2FF] text-balance">
          {project.title}
        </h1>
        <p className="mt-4 font-editorial text-lg sm:text-xl md:text-2xl text-[#B4ADD1] font-medium max-w-[44ch]">
          {project.subtitle}
        </p>
      </header>

      {/* Monograph Metadata Row */}
      <div className="mt-8 sm:mt-10 border-y border-[#262040] text-[15px]">
        <div className="py-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
          <div>
            <p className="text-sm font-medium text-[#B4ADD1] mb-1">Role</p>
            <p className="text-[#F4F2FF] font-medium">{project.role}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-[#B4ADD1] mb-1">Location</p>
            <p className="text-[#F4F2FF] font-medium">{project.location}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-sm font-medium text-[#B4ADD1] mb-1">Stack</p>
            <p className="text-[#00E5FF] font-medium">{project.stack}</p>
          </div>
        </div>
        {(project.coAuthors?.trim() || project.supervisor?.trim()) && (
          <div className="py-5 border-t border-[#1D1833] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
            {project.coAuthors?.trim() && (
              <div className="sm:col-span-2">
                <p className="text-sm font-medium text-[#B4ADD1] mb-1">Co-authors</p>
                <p className="text-[#F4F2FF] font-medium">{project.coAuthors.trim()}</p>
              </div>
            )}
            {project.supervisor?.trim() && (
              <div className="sm:col-span-2">
                <p className="text-sm font-medium text-[#B4ADD1] mb-1">Supervisor</p>
                <p className="text-[#F4F2FF] font-medium">{project.supervisor.trim()}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Hero Visual Plate */}
      <div className="mt-8 sm:mt-12">
        <MediaPlate
          src={project.image}
          alt={project.imageAlt}
          fallbackTitle={project.title}
          className="aspect-[16/9] shadow-[0_20px_60px_rgba(7,6,15,0.85)]"
          priority
        />
      </div>

      {/* Key Metrics */}
      {project.metrics.length > 0 && (
        <div className="mt-10 sm:mt-12 pb-10 sm:pb-12 border-b border-[#262040] grid grid-cols-1 sm:grid-cols-3 gap-8">
          {project.metrics.map((metric, idx) => (
            <div key={idx}>
              <p className="font-editorial text-3xl sm:text-4xl md:text-5xl synthwave-gradient-text font-semibold tabular-nums">
                {metric.value}
              </p>
              <p className="mt-2 text-sm font-medium text-[#B4ADD1]">{metric.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Narrative Monograph Sections */}
      <div className="mt-14 max-w-[70ch] space-y-12">
        <section>
          <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F4F2FF] mb-4">Problem</h2>
          <p className="text-base md:text-[17px] leading-[1.8] text-[#B4ADD1]">{project.problem}</p>
        </section>
        <section>
          <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F4F2FF] mb-4">Approach</h2>
          <p className="text-base md:text-[17px] leading-[1.8] text-[#B4ADD1]">{project.approach}</p>
        </section>
        <section>
          <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F4F2FF] mb-4">Architecture</h2>
          <p className="text-base md:text-[17px] leading-[1.8] text-[#B4ADD1]">{project.architecture}</p>
        </section>
        <section>
          <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F4F2FF] mb-4">Outcome</h2>
          <p className="text-base md:text-[17px] leading-[1.8] text-[#F4F2FF]">{project.outcome}</p>
        </section>

        {(isSafeHref(project.liveUrl) ||
          isSafeHref(project.repoUrl) ||
          isSafeHref(project.publicationUrl)) && (
          <div className="pt-6 border-t border-[#262040] flex flex-wrap items-center gap-8 text-[15px] font-medium">
            {isSafeHref(project.publicationUrl) && (
              <a
                href={project.publicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#00E5FF] hover:text-[#F4F2FF] transition-colors"
              >
                <span>Publication</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
            {isSafeHref(project.liveUrl) && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#FF2E88] hover:text-[#00E5FF] transition-colors"
              >
                <span>Live Reference</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
            {isSafeHref(project.repoUrl) && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#B4ADD1] hover:text-[#00E5FF] transition-colors"
              >
                <span>Source Repository</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Previous / Next Navigation */}
      {content.projects.length > 1 && (
        <nav
          aria-label="Project navigation"
          className="mt-14 sm:mt-20 pt-8 sm:pt-10 border-t border-[#262040] flex flex-col sm:flex-row sm:items-center justify-between gap-6"
        >
          <button
            type="button"
            onClick={() => onNavigate(`/portfolio/${prevProject.slug}`)}
            className="text-left group cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[#B4ADD1]">
              <ArrowLeft className="w-4 h-4" />
              Previous
            </span>
            <p className="mt-1 font-editorial text-2xl font-semibold text-[#F4F2FF] group-hover:text-[#00E5FF] transition-colors">
              {prevProject.title}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(`/portfolio/${nextProject.slug}`)}
            className="sm:text-right group cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[#B4ADD1]">
              Next
              <ArrowRight className="w-4 h-4" />
            </span>
            <p className="mt-1 font-editorial text-2xl font-semibold text-[#F4F2FF] group-hover:text-[#FF2E88] transition-colors">
              {nextProject.title}
            </p>
          </button>
        </nav>
      )}
    </article>
  );
}
