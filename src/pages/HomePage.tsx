import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { MediaPlate } from '../components/MediaPlate.tsx';
import { formatReadableDate } from '../lib/router.ts';
import type { SiteContent } from '../types/site.ts';

interface HomePageProps {
  content: SiteContent;
  onNavigate: (path: string) => void;
}

export function HomePage({ content, onNavigate }: HomePageProps) {
  const { profile, projects, posts } = content;
  const selectedWorks = projects.slice(0, 4);
  const recentPosts = posts.slice(0, 2);

  return (
    <div>
      {/* Balanced Split Hero */}
      <section className="relative border-b border-[#222833] neon-rule-bottom">
        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-10 sm:py-12 md:py-14 lg:py-16 flex flex-col lg:flex-row items-start lg:items-center gap-8 sm:gap-10 lg:gap-14 xl:gap-16">
          {/* Clean Portrait Frame */}
          <figure className="shrink-0 w-[184px] sm:w-[216px] lg:w-[252px] stagger-in stagger-1">
            <div className="relative group">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 -z-10 rounded-2xl blur-2xl opacity-45 bg-[radial-gradient(ellipse_at_top_left,rgba(124,156,206,0.22),transparent_65%),radial-gradient(ellipse_at_bottom_right,rgba(104,158,178,0.16),transparent_65%)]"
              />
              <MediaPlate
                src={profile.heroImage}
                alt={profile.heroImageAlt}
                fallbackTitle={profile.name}
                className="w-full aspect-[3/4] rounded-xl border-[#2C3442]/80 shadow-[0_22px_50px_rgba(2,4,8,0.58)]"
                imgClassName="object-top group-hover:scale-[1.02]"
                priority
              />
              {profile.heroCaption && (
                <figcaption className="pointer-events-none absolute inset-[1px] rounded-[11px] overflow-hidden flex items-end bg-gradient-to-t from-[#080B10]/88 via-[#080B10]/32 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                  <span className="w-full px-3.5 pb-3 pt-10 text-[11.5px] leading-[1.35] tracking-[0.02em] font-medium text-[#E8ECF2]/92 font-tabular translate-y-1.5 group-hover:translate-y-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                    {profile.heroCaption}
                  </span>
                </figcaption>
              )}
            </div>
          </figure>

          {/* Editorial Copy */}
          <div className="flex-1 min-w-0 max-w-[64ch]">
            <p className="text-[13px] font-medium tracking-[0.02em] text-[#A8B0BE] mb-4 stagger-in stagger-1">
              <span className="text-[#8EB2DC]">{profile.role}</span>
              <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
              <span>{profile.location}</span>
            </p>

            <h1 className="font-editorial text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.13] tracking-[-0.028em] font-semibold text-[#F2F4F7] text-balance stagger-in stagger-2">
              {profile.heroHeadline}
            </h1>

            <p className="mt-5 text-[15px] leading-[1.72] text-[#A8B0BE] max-w-[54ch] stagger-in stagger-3">
              {profile.heroSubheadline}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4 stagger-in stagger-4">
              <button
                type="button"
                onClick={() => onNavigate('/portfolio')}
                className="neon-cta rounded-md px-5 py-2.5 text-sm font-medium text-center cursor-pointer whitespace-nowrap shrink-0"
              >
                View Portfolio
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/background')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F2F4F7] hover:text-[#8EB2DC] transition-colors cursor-pointer whitespace-nowrap shrink-0 group"
              >
                <span className="editorial-link">Read Background</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8890A0] group-hover:text-[#8EB2DC] group-hover:translate-x-0.5 transition-all" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10">
        {/* Numbered Portfolio Index Preview */}
        <section className="py-12 sm:py-16 md:py-22">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4 mb-7 sm:mb-9">
            <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7]">
              Portfolio
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/portfolio')}
              className="editorial-link text-[13px] font-medium text-[#A8B0BE] hover:text-[#F2F4F7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Full Portfolio ({projects.length})
            </button>
          </div>

          <div className="divide-y divide-[#222833] border-y border-[#222833]">
            {selectedWorks.map((project, idx) => (
              <button
                key={project.id}
                type="button"
                onClick={() => onNavigate(`/portfolio/${project.slug}`)}
                className="row-shade w-full py-5 md:py-6 px-3 -mx-3 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left group cursor-pointer"
              >
                <div className="flex items-baseline gap-4 sm:gap-5 md:gap-7 min-w-0">
                  <span className="font-tabular text-[13px] font-medium text-[#8EB2DC] shrink-0">
                    {project.index || String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-editorial text-lg md:text-xl font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors">
                      {project.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#A8B0BE]">{project.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-1 pl-8 sm:pl-9 md:pl-0 shrink-0 text-[13px] font-normal text-[#A8B0BE]">
                  <span>{project.category}</span>
                  <span aria-hidden="true" className="text-[#4B5466]">/</span>
                  <span className="font-tabular">{project.year}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#8890A0] group-hover:text-[#8EB2DC] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Writing Preview */}
        {recentPosts.length > 0 && (
          <section className="py-12 sm:py-16 md:py-20 border-t border-[#222833]">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4 mb-7 sm:mb-9">
              <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7]">
                Recent Notes
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/blog')}
                className="editorial-link text-[13px] font-medium text-[#A8B0BE] hover:text-[#F2F4F7] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                Read Blog
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
              {recentPosts.map((post) => (
                <article
                  key={post.id}
                  className="luxury-surface rounded-xl p-5 sm:p-6 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#8EB2DC]/40"
                >
                  <p className="text-[13px] font-normal text-[#A8B0BE] font-tabular mb-2.5">
                    <span>{formatReadableDate(post.date)}</span>
                    <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                    <span className="text-[#8EB2DC]">{post.category}</span>
                    <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                    <span>{post.readTime}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/blog/${post.slug}`)}
                    className="text-left group cursor-pointer"
                  >
                    <h3 className="font-editorial text-lg md:text-[21px] leading-[1.28] font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors text-balance">
                      {post.title}
                    </h3>
                  </button>
                  <p className="mt-2.5 text-sm leading-[1.68] text-[#A8B0BE] max-w-[56ch]">
                    {post.excerpt}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
