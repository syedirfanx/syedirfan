import { ArrowRight, ArrowUpRight } from 'lucide-react';
import blogVisual from '../assets/images/section_blog_visual_1798531812585.jpg';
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
  const recentPosts = posts.filter((p) => p.status === 'published').slice(0, 2);

  return (
    <div>
      {/* Balanced Split Hero */}
      <section className="relative border-b border-[#222833] neon-rule-bottom">
        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-12 sm:py-14 md:py-16 lg:py-20 flex flex-col lg:flex-row items-center lg:justify-center gap-8 sm:gap-10 lg:gap-14 xl:gap-16 text-center lg:text-left">
          {/* Clean Portrait Frame */}
          <figure className="shrink-0 w-[144px] sm:w-[172px] lg:w-[200px] stagger-in stagger-1">
            <div className="relative group">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 -z-10 rounded-2xl blur-2xl opacity-45 bg-[radial-gradient(ellipse_at_top_left,rgba(124,156,206,0.22),transparent_65%),radial-gradient(ellipse_at_bottom_right,rgba(104,158,178,0.16),transparent_65%)]"
              />
              <div className="rounded-2xl p-1.5 bg-gradient-to-b from-[#2A3343]/65 via-[#181E28]/55 to-[#10141C]/80 border border-[#2B3444]/75 shadow-[0_28px_70px_rgba(2,4,10,0.72),inset_0_1px_0_rgba(255,255,255,0.09)]">
                <div className="relative rounded-[11px] overflow-hidden">
                  <MediaPlate
                    src={profile.heroImage}
                    alt={profile.heroImageAlt}
                    fallbackTitle={profile.name}
                    className="w-full aspect-[3/4] rounded-[11px] border-0 shadow-none"
                    imgClassName="object-top group-hover:scale-[1.03]"
                    priority
                    themedShade
                  />
                  {profile.heroCaption && (
                    <figcaption className="pointer-events-none absolute inset-0 overflow-hidden flex items-end bg-gradient-to-t from-[#06090E]/90 via-[#06090E]/32 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                      <span className="w-full px-3.5 pb-3 pt-10 text-[11.5px] leading-[1.35] tracking-[0.02em] font-medium text-[#E8ECF2]/95 font-tabular translate-y-1.5 group-hover:translate-y-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                        {profile.heroCaption}
                      </span>
                    </figcaption>
                  )}
                </div>
              </div>
            </div>
          </figure>

          {/* Editorial Copy */}
          <div className="lg:flex-initial min-w-0 max-w-[62ch]">
            <p className="text-[13px] font-medium tracking-[0.02em] text-[#A8B0BE] mb-4 stagger-in stagger-1">
              <span>
                <span className="text-[#8EB2DC]">{profile.role}</span>
                <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                <span>{profile.location}</span>
              </span>
            </p>

            <h1 className="font-editorial text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.12] tracking-[-0.032em] font-semibold text-display-sheen text-balance stagger-in stagger-2">
              {profile.heroHeadline}
            </h1>

            <p className="mt-5 text-[15px] leading-[1.72] text-[#A8B0BE] max-w-[54ch] mx-auto lg:mx-0 stagger-in stagger-3">
              {profile.heroSubheadline}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-4 stagger-in stagger-4">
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
        {/* Portfolio Index Preview */}
        <section className="py-14 sm:py-18 md:py-24">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4 mb-8 sm:mb-10">
            <h2 className="font-editorial text-2xl md:text-[28px] tracking-[-0.025em] font-semibold text-[#F2F4F7]">
              Portfolio
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/portfolio')}
              className="editorial-link text-[13px] font-medium text-[#A8B0BE] hover:text-[#F2F4F7] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Full Portfolio
            </button>
          </div>

          <div className="divide-y divide-[#222833] border-y border-[#222833]">
            {selectedWorks.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => onNavigate(`/portfolio/${project.slug}`)}
                className="row-shade w-full py-5 md:py-6 px-3 -mx-3 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 text-left group cursor-pointer"
              >
                <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                  <div className="hidden sm:block w-24 md:w-28 shrink-0 overflow-hidden rounded-lg">
                    <MediaPlate
                      src={project.image}
                      alt={project.imageAlt}
                      fallbackTitle={project.title}
                      className="aspect-[16/10] rounded-lg"
                      imgClassName="group-hover:scale-[1.04]"
                      themedShade
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-editorial text-lg md:text-xl font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors">
                      {project.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#A8B0BE]">{project.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-1 shrink-0 text-[13px] font-normal text-[#A8B0BE]">
                  <span>{project.category}</span>
                  <span aria-hidden="true" className="text-[#4B5466]">·</span>
                  <span className="font-tabular">{project.year}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#8890A0] group-hover:text-[#8EB2DC] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Writing Preview */}
        {recentPosts.length > 0 && (
          <section className="py-14 sm:py-18 md:py-24 border-t border-[#222833]/80 neon-rule-top">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4 mb-8 sm:mb-10">
              <h2 className="font-editorial text-2xl md:text-[28px] tracking-[-0.025em] font-semibold text-[#F2F4F7]">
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

            <div className="mb-8 sm:mb-10 overflow-hidden rounded-xl border border-[#1E2633] shadow-[0_20px_50px_rgba(0,0,0,0.48)]">
              <img
                src={blogVisual}
                alt="Editorial notebook and fountain pen on dark slate"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-[150px] sm:h-[190px] object-cover object-center"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
              {recentPosts.map((post) => (
                <article
                  key={post.id}
                  className="luxury-surface rounded-xl p-5 sm:p-6 flex flex-col hover:-translate-y-0.5 hover:border-[#8EB2DC]/45 hover:shadow-[0_28px_65px_rgba(2,4,10,0.72),inset_0_1px_0_rgba(255,255,255,0.09)]"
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
