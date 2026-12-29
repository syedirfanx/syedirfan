import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import portfolioVisual from '../assets/images/section_portfolio_visual_1798531813794.jpg';
import { MediaPlate } from '../components/MediaPlate.tsx';
import { parseLinkedInPost } from '../lib/linkedin.ts';
import { isSafeHref } from '../lib/router.ts';
import type { SiteContent } from '../types/site.ts';

const DEFAULT_CATEGORIES = ['Systems', 'Product', 'Open Source'];
const BULLET_LINE_RE = /^\s*(?:[-*•])\s+(.*)$/;

function FormattedText({ text, className }: { text: string; className: string }) {
  const lines = (text || '').split(/\r?\n/);
  const blocks: Array<{ type: 'p'; content: string } | { type: 'ul'; items: string[] }> = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const bulletMatch = BULLET_LINE_RE.exec(rawLine);
    if (bulletMatch) {
      const itemText = bulletMatch[1].trim();
      if (!itemText) continue;
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'ul') {
        last.items.push(itemText);
      } else {
        blocks.push({ type: 'ul', items: [itemText] });
      }
    } else {
      blocks.push({ type: 'p', content: trimmed });
    }
  }

  if (blocks.length === 0) return null;

  return (
    <div className="space-y-3.5">
      {blocks.map((block, idx) =>
        block.type === 'ul' ? (
          <ul key={idx} className={`space-y-2 ${className}`}>
            {block.items.map((item, itemIdx) => (
              <li key={itemIdx} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-[0.68em] w-1.5 h-1.5 rounded-full bg-[#8EB2DC] shrink-0"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={idx} className={className}>
            {block.content}
          </p>
        )
      )}
    </div>
  );
}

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
      <div className="relative mb-8 sm:mb-10 overflow-hidden rounded-xl border border-[#1E2633] shadow-[0_22px_56px_rgba(0,0,0,0.52)]">
        <img
          src={portfolioVisual}
          alt="Dark anodized aluminum blocks and smoked glass slabs"
          referrerPolicy="no-referrer"
          className="w-full h-[160px] sm:h-[210px] object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#06080B]/88 via-[#06080B]/28 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex items-end">
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F2F4F7] tracking-[-0.028em]">
            Portfolio
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-[#222833] neon-rule-bottom pb-4 mb-8 sm:mb-10">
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
                className={`editorial-link text-[13px] font-medium tracking-[0.02em] transition-colors cursor-pointer whitespace-nowrap shrink-0 pb-1 ${
                  active ? 'text-[#8EB2DC]' : 'text-[#A8B0BE] hover:text-[#F2F4F7]'
                }`}
                data-active={active ? 'true' : 'false'}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 border-y border-[#222833] text-center">
          <p className="font-editorial text-xl text-[#8890A0]">
            No projects published in this category yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Numbered Works Index */}
          <div className="lg:col-span-7 divide-y divide-[#222833] border-y border-[#222833]">
            {filtered.map((project) => {
              const isHighlighted = previewProject?.id === project.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(project.id)}
                  onFocus={() => setHoveredId(project.id)}
                  onClick={() => onNavigate(`/portfolio/${project.slug}`)}
                  className="row-shade w-full py-6 sm:py-7 px-3 -mx-3 flex items-start justify-between gap-4 sm:gap-6 text-left group cursor-pointer"
                >
                  <div className="flex-1 min-w-0">
                    <h2
                      className={`font-editorial text-lg sm:text-xl font-semibold transition-colors ${
                        isHighlighted
                          ? 'text-[#8EB2DC]'
                          : 'text-[#F2F4F7] group-hover:text-[#8EB2DC]'
                      }`}
                    >
                      {project.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#A8B0BE]">{project.subtitle}</p>
                    <p className="mt-2.5 text-[13px] font-medium text-[#A8B0BE]">
                      <span>{project.category}</span>
                      <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                      <span className="font-tabular">{project.year}</span>
                      <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                      <span>{project.role}</span>
                    </p>
                    <div className="lg:hidden mt-4 w-full max-w-[440px]">
                      <MediaPlate
                        src={project.image}
                        alt={project.imageAlt}
                        fallbackTitle={project.title}
                        className="aspect-[16/10] rounded-lg"
                        themedShade
                      />
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 mt-1.5 sm:mt-2 shrink-0 text-[#A8B0BE] group-hover:text-[#8EB2DC] transition-colors" />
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
                  className="aspect-[16/10] rounded-xl border-[#262E3C] shadow-[0_20px_50px_rgba(4,6,12,0.48)]"
                  themedShade
                />
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <p className="text-sm font-semibold text-[#F2F4F7]">{previewProject.title}</p>
                  <p className="font-tabular text-[13px] font-medium text-[#8EB2DC]">{previewProject.year}</p>
                </div>
                <p className="mt-1.5 text-sm leading-[1.65] text-[#A8B0BE]">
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
  const [findingIdx, setFindingIdx] = useState<number | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const findings = useMemo(
    () => (project?.findings || []).filter((f) => f.image && isSafeHref(f.image)),
    [project]
  );

  const linkedInPost = useMemo(
    () => parseLinkedInPost(project?.linkedinPostUrl),
    [project]
  );
  const linkedInHref = linkedInPost?.canonicalUrl || (isSafeHref(project?.linkedinPostUrl) ? project?.linkedinPostUrl : '');

  useEffect(() => {
    setFindingIdx(null);
    setHeroImgFailed(false);
  }, [slug, project?.image]);

  useEffect(() => {
    if (findingIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFindingIdx(null);
      } else if (e.key === 'ArrowRight' && findings.length > 1) {
        setFindingIdx((cur) => (cur === null ? null : (cur + 1) % findings.length));
      } else if (e.key === 'ArrowLeft' && findings.length > 1) {
        setFindingIdx((cur) =>
          cur === null ? null : (cur - 1 + findings.length) % findings.length
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [findingIdx, findings.length]);

  if (!project) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-20 sm:py-28 text-center">
        <p className="text-[13px] font-medium text-[#8EB2DC] mb-3">Project Not Found</p>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F2F4F7] mb-7">
          This monograph is not in the archive.
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/portfolio')}
          className="editorial-link text-[15px] font-medium text-[#F2F4F7] hover:text-[#8EB2DC] cursor-pointer"
        >
          Return to Portfolio
        </button>
      </div>
    );
  }

  const prevProject = index > 0 ? content.projects[index - 1] : content.projects[content.projects.length - 1];
  const nextProject = index < content.projects.length - 1 ? content.projects[index + 1] : content.projects[0];
  const activeFinding = findingIdx !== null ? findings[findingIdx] ?? null : null;

  return (
    <article className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-12 md:py-20">
      <button
        type="button"
        onClick={() => onNavigate('/portfolio')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#A8B0BE] hover:text-[#8EB2DC] transition-colors mb-8 sm:mb-12 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Portfolio</span>
      </button>

      {/* Hero Section with Background Visual */}
      <header className="relative overflow-hidden rounded-xl border border-[#262E3C] bg-[#0B0E14] shadow-[0_24px_60px_rgba(0,0,0,0.52)] min-h-[260px] sm:min-h-[300px] md:min-h-[340px] flex flex-col justify-end">
        {project.image && isSafeHref(project.image) && !heroImgFailed ? (
          <>
            <img
              src={project.image}
              alt={project.imageAlt}
              referrerPolicy="no-referrer"
              loading="eager"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.92] contrast-[1.1] saturate-[0.9]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(145deg,rgba(142,178,220,0.24)_0%,rgba(60,96,148,0.12)_45%,rgba(6,8,11,0.34)_100%)] mix-blend-soft-light"
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 25% 20%, rgba(124,152,200,0.14), transparent 55%), radial-gradient(circle at 80% 85%, rgba(142,178,220,0.1), transparent 55%), linear-gradient(160deg, #151A22 0%, #0C0F14 100%)',
            }}
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06080B]/92 via-[#06080B]/48 to-[#06080B]/16"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06080B]/68 via-[#06080B]/18 to-transparent"
        />
        <div className="relative z-10 p-6 sm:p-8 md:p-10 max-w-4xl">
          <p className="text-[13px] font-medium text-[#8EB2DC] font-tabular mb-3">
            <span>
              <span className="text-[#8EB2DC]">{project.category}</span>
              <span className="mx-2 text-[#5B667A]" aria-hidden="true">·</span>
              <span className="text-[#D4DCE8]">{project.year}</span>
            </span>
          </p>
          <h1 className="font-editorial text-[clamp(1.6rem,3vw,2.45rem)] leading-[1.15] font-semibold text-[#F2F4F7] text-balance drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)]">
            {project.title}
          </h1>
          <p className="mt-3 font-editorial text-base sm:text-lg md:text-xl text-[#D4DCE8]/90 font-medium max-w-[68ch] drop-shadow-[0_1px_12px_rgba(0,0,0,0.4)]">
            {project.subtitle}
          </p>
        </div>
      </header>

      {/* Monograph Metadata Row */}
      <div className="mt-6 sm:mt-8 border-y border-[#222833] text-sm">
        <div className="py-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
          <div>
            <p className="text-[13px] font-medium text-[#A8B0BE] mb-1">Role</p>
            <p className="text-[#F2F4F7] font-medium">{project.role}</p>
          </div>
          <div>
            <p className="text-[13px] font-medium text-[#A8B0BE] mb-1">Location</p>
            <p className="text-[#F2F4F7] font-medium">{project.location}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-[13px] font-medium text-[#A8B0BE] mb-1">Stack</p>
            <p className="text-[#8EB2DC] font-medium">{project.stack}</p>
          </div>
        </div>
        {(project.coAuthors?.trim() || project.supervisor?.trim()) && (
          <div className="py-4 border-t border-[#1D222C] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
            {project.coAuthors?.trim() && (
              <div className="sm:col-span-2">
                <p className="text-[13px] font-medium text-[#A8B0BE] mb-1">Co-authors</p>
                <p className="text-[#F2F4F7] font-medium">{project.coAuthors.trim()}</p>
              </div>
            )}
            {project.supervisor?.trim() && (
              <div className="sm:col-span-2">
                <p className="text-[13px] font-medium text-[#A8B0BE] mb-1">Supervisor</p>
                <p className="text-[#F2F4F7] font-medium">{project.supervisor.trim()}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Key Metrics */}
      {project.metrics.length > 0 && (
        <div className="mt-10 sm:mt-12 pb-10 sm:pb-12 border-b border-[#222833] grid grid-cols-1 sm:grid-cols-3 gap-8">
          {project.metrics.map((metric, idx) => (
            <div key={idx}>
              <p className="font-editorial text-2xl sm:text-3xl md:text-4xl text-[#F2F4F7] font-semibold tabular-nums">
                {metric.value}
              </p>
              <p className="mt-1.5 text-[13px] font-medium text-[#A8B0BE]">{metric.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Narrative Monograph Sections */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-x-12 lg:gap-x-16 gap-y-10 sm:gap-y-12">
        <section>
          <h2 className="font-editorial text-xl md:text-[22px] font-semibold text-[#F2F4F7] mb-3">Problem</h2>
          <FormattedText text={project.problem} className="text-[15px] leading-[1.75] text-[#A8B0BE]" />
        </section>
        <section>
          <h2 className="font-editorial text-xl md:text-[22px] font-semibold text-[#F2F4F7] mb-3">Approach</h2>
          <FormattedText text={project.approach} className="text-[15px] leading-[1.75] text-[#A8B0BE]" />
        </section>
        <section>
          <h2 className="font-editorial text-xl md:text-[22px] font-semibold text-[#F2F4F7] mb-3">Architecture</h2>
          <FormattedText text={project.architecture} className="text-[15px] leading-[1.75] text-[#A8B0BE]" />
        </section>
        <section>
          <h2 className="font-editorial text-xl md:text-[22px] font-semibold text-[#F2F4F7] mb-3">Outcome</h2>
          <FormattedText text={project.outcome} className="text-[15px] leading-[1.75] text-[#F2F4F7]" />
        </section>
      </div>

      {/* Findings & Charts */}
      {findings.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#222833]">
          <div className="mb-7">
            <h2 className="font-editorial text-xl md:text-[22px] font-semibold text-[#F2F4F7]">
              Findings &amp; Charts
            </h2>
          </div>
          <div
            className={`grid grid-cols-1 gap-6 sm:gap-8 ${
              findings.length > 1 ? 'md:grid-cols-2' : 'max-w-4xl mx-auto'
            }`}
          >
            {findings.map((finding, fIdx) => (
              <figure
                key={finding.id}
                className="luxury-surface rounded-xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setFindingIdx(fIdx)}
                  aria-label={`Expand ${finding.title || `figure ${fIdx + 1}`}`}
                  className="relative group w-full bg-[#0F1218] p-3 sm:p-4 flex items-center justify-center cursor-zoom-in border-b border-[#222833]"
                >
                  <img
                    src={finding.image}
                    alt={finding.title || finding.caption || `${project.title} figure ${fIdx + 1}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full max-h-[380px] object-contain"
                  />
                  <span className="pointer-events-none absolute top-3 right-3 w-8 h-8 rounded-md bg-[#0C0F14]/80 border border-[#222833] flex items-center justify-center text-[#A8B0BE] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                </button>
                {(finding.title || finding.caption) && (
                  <figcaption className="p-4 sm:p-5 space-y-1.5">
                    <p className="text-[13px] font-medium text-[#F2F4F7]">
                      <span className="font-tabular text-[#8EB2DC] mr-2">
                        Fig. {String(fIdx + 1).padStart(2, '0')}
                      </span>
                      {finding.title}
                    </p>
                    {finding.caption && (
                      <p className="text-sm leading-[1.65] text-[#A8B0BE]">{finding.caption}</p>
                    )}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Project Links */}
      {(isSafeHref(project.liveUrl) ||
        isSafeHref(project.repoUrl) ||
        isSafeHref(project.publicationUrl)) && (
        <div className="mt-12 pt-6 border-t border-[#222833] flex flex-wrap items-center gap-x-8 gap-y-4 text-[15px] font-medium">
          {isSafeHref(project.publicationUrl) && (
            <a
              href={project.publicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[#8EB2DC] hover:text-[#F2F4F7] transition-colors"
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
              className="inline-flex items-center gap-2 text-[#8EB2DC] hover:text-[#F2F4F7] transition-colors"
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
              className="inline-flex items-center gap-2 text-[#A8B0BE] hover:text-[#8EB2DC] transition-colors"
            >
              <span>Source Repository</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          )}
        </div>
      )}

      {/* LinkedIn Post Card (avoids browser/Edge iframe blocking) */}
      {linkedInHref && (
        <section className="mt-12 pt-10 border-t border-[#222833]">
          <a
            href={linkedInHref}
            target="_blank"
            rel="noopener noreferrer"
            className="luxury-surface rounded-xl p-5 sm:p-6 flex items-center justify-between gap-5 group transition-all duration-300 hover:-translate-y-0.5 hover:border-[#8EB2DC]/50"
          >
            <div className="flex items-start gap-4 min-w-0">
              <span
                aria-hidden="true"
                className="shrink-0 w-10 h-10 rounded-lg border border-[#8EB2DC]/35 bg-[#8EB2DC]/10 flex items-center justify-center text-[#8EB2DC] font-semibold text-sm tracking-tight"
              >
                in
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium text-[#8EB2DC] tracking-[0.02em]">
                  LinkedIn Post
                </p>
                <p className="mt-1 font-editorial text-lg font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors truncate">
                  {project.title}
                </p>
                <p className="mt-1 text-sm text-[#A8B0BE]">
                  View the write-up and discussion for this project on LinkedIn.
                </p>
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#A8B0BE] group-hover:text-[#8EB2DC] transition-colors whitespace-nowrap">
              <span className="hidden sm:inline">Open</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </span>
          </a>
        </section>
      )}

      {/* Previous / Next Navigation */}
      {content.projects.length > 1 && (
        <nav
          aria-label="Project navigation"
          className="mt-14 sm:mt-20 pt-8 sm:pt-10 border-t border-[#222833] flex flex-col sm:flex-row sm:items-center justify-between gap-6"
        >
          <button
            type="button"
            onClick={() => onNavigate(`/portfolio/${prevProject.slug}`)}
            className="text-left group cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#A8B0BE]">
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </span>
            <p className="mt-1 font-editorial text-lg md:text-xl font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors">
              {prevProject.title}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(`/portfolio/${nextProject.slug}`)}
            className="sm:text-right group cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#A8B0BE]">
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
            <p className="mt-1 font-editorial text-lg md:text-xl font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors">
              {nextProject.title}
            </p>
          </button>
        </nav>
      )}
      {/* Findings & Charts Fullscreen Viewer */}
      {activeFinding &&
        findingIdx !== null &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeFinding.title || `${project.title} figure ${findingIdx + 1}`}
            onClick={() => setFindingIdx(null)}
            className="fixed inset-0 z-[100] bg-[#090B10]/95 backdrop-blur-md p-3 sm:p-5 md:p-8 flex items-center justify-center overflow-hidden"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[1040px] max-h-full rounded-xl flex flex-col bg-[#171B23] border border-[#222833] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
            >
              <div className="flex items-center justify-between gap-3 shrink-0 px-3.5 py-2.5 sm:px-5 sm:py-3.5 border-b border-[#222833]">
                <p className="font-tabular text-xs sm:text-sm font-medium text-[#A8B0BE] truncate min-w-0">
                  <span className="text-[#8EB2DC]">
                    Fig. {String(findingIdx + 1).padStart(2, '0')}
                  </span>
                  {activeFinding.title && (
                    <>
                      <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                      <span className="font-editorial text-base sm:text-lg text-[#F2F4F7]">
                        {activeFinding.title}
                      </span>
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setFindingIdx(null)}
                  aria-label="Close figure viewer"
                  className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-md flex items-center justify-center border border-[#222833] text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="w-full min-h-0 flex-1 bg-[#0F1218] flex items-center justify-center p-2 sm:p-4 overflow-hidden">
                <img
                  src={activeFinding.image}
                  alt={activeFinding.title || activeFinding.caption || `${project.title} figure ${findingIdx + 1}`}
                  referrerPolicy="no-referrer"
                  className="block max-w-full max-h-[64vh] sm:max-h-[72vh] w-auto h-auto object-contain rounded-lg border border-[#222833]"
                />
              </div>

              {(activeFinding.caption || findings.length > 1) && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 px-3.5 py-3 sm:px-5 sm:py-3.5 border-t border-[#222833]">
                  <div className="min-w-0 flex-1">
                    {activeFinding.caption && (
                      <p className="text-sm sm:text-[15px] text-[#F2F4F7] leading-[1.55] max-h-20 sm:max-h-24 overflow-y-auto pr-1">
                        {activeFinding.caption}
                      </p>
                    )}
                  </div>

                  {findings.length > 1 && (
                    <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setFindingIdx((findingIdx - 1 + findings.length) % findings.length)
                        }
                        aria-label="Previous figure"
                        className="min-h-[40px] px-4 py-2 rounded-md border border-[#222833] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => setFindingIdx((findingIdx + 1) % findings.length)}
                        aria-label="Next figure"
                        className="min-h-[40px] px-4 py-2 rounded-md border border-[#222833] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        Next
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </article>
  );
}
