import { ArrowUpRight } from 'lucide-react';
import { MediaPlate } from '../components/MediaPlate.tsx';
import { formatReadableDate } from '../lib/router.ts';
import type { SiteContent } from '../types/site.ts';

interface HomePageProps {
  content: SiteContent;
  onNavigate: (path: string) => void;
}

export function HomePage({ content, onNavigate }: HomePageProps) {
  const { profile, experience, projects, posts } = content;
  const recentExp = experience.slice(0, 3);
  const selectedWorks = projects.slice(0, 4);
  const recentPosts = posts.slice(0, 2);

  return (
    <div>
      {/* Split Asymmetric Hero with subtle horizon grid floor */}
      <section className="synthwave-grid-horizon border-b border-[#262040]/70">
        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-10 sm:py-14 md:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Hero Portrait with Dot-Grid Halo & Rounded Gradient Frame */}
          <div className="lg:col-span-4 lg:pt-1 flex flex-col items-center lg:items-start">
            <div className="relative isolate w-full max-w-[236px] sm:max-w-[268px] lg:max-w-[304px]">
              {/* Softly masked dot-grid texture behind the portrait */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 -z-20 opacity-55 bg-[radial-gradient(#4A3F7A_1px,transparent_1px)] [background-size:14px_14px] [mask-image:radial-gradient(ellipse_at_center,black_42%,transparent_76%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,black_42%,transparent_76%)]"
              />
              {/* Ambient synthwave halo glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 -z-10 rounded-3xl blur-2xl opacity-55 bg-[linear-gradient(145deg,rgba(255,46,136,0.34)_0%,rgba(155,92,255,0.22)_50%,rgba(0,229,255,0.3)_100%)]"
              />

              {/* Sleek rounded gradient-rim frame */}
              <div className="rounded-2xl p-[1px] bg-gradient-to-br from-[#FF2E88]/60 via-[#3B3068]/70 to-[#00E5FF]/60 shadow-[0_24px_64px_rgba(4,3,10,0.82)]">
                <div className="rounded-[15px] bg-[#0B0917]/95 p-2.5 sm:p-3 backdrop-blur-md">
                  <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden">
                    <MediaPlate
                      src={profile.heroImage}
                      alt={profile.heroImageAlt}
                      fallbackTitle={profile.name}
                      className="w-full h-full rounded-xl border-0"
                      imgClassName="object-top"
                      priority
                    />
                  </div>
                  {profile.heroCaption && (
                    <p className="mt-3 px-1 pb-0.5 text-sm font-medium text-[#C4BDE0] text-center font-tabular">
                      {profile.heroCaption}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col justify-between gap-10">
            <div>
              <p className="text-sm font-medium tracking-[0.02em] text-[#B4ADD1] mb-5 sm:mb-6">
                <span className="text-[#00E5FF]">{profile.role}</span>
                <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
                <span>{profile.location}</span>
              </p>

              <h1 className="font-editorial text-[clamp(2.15rem,5.2vw,4.5rem)] leading-[1.04] font-semibold text-[#F4F2FF] text-balance">
                {profile.heroHeadline}
              </h1>

              <p className="mt-6 sm:mt-7 text-base md:text-[17px] leading-[1.7] text-[#B4ADD1] max-w-[56ch]">
                {profile.heroSubheadline}
              </p>

              <div className="mt-8 sm:mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/works')}
                  className="neon-cta w-full sm:w-auto px-6 py-3 text-[15px] font-medium text-center cursor-pointer whitespace-nowrap shrink-0"
                >
                  View Research &amp; Projects
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/background')}
                  className="editorial-link text-[15px] font-medium text-[#F4F2FF] hover:text-[#00E5FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Read Background
                </button>
              </div>
            </div>

            {/* Quiet Career Snapshot Ledger */}
            <div className="pt-8 border-t border-[#262040]">
              <div className="divide-y divide-[#1A1630]">
                {recentExp.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate('/experience')}
                    className="w-full py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-8 text-left group cursor-pointer"
                  >
                    <span className="font-tabular text-sm font-medium text-[#00E5FF] sm:w-40 shrink-0">
                      {item.period}
                    </span>
                    <span className="text-[15px] font-medium text-[#F4F2FF] group-hover:text-[#FF2E88] transition-colors">
                      {item.role}, {item.organization}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10">
        {/* Numbered Selected Works Index Preview */}
        <section className="py-12 sm:py-16 md:py-22">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4 mb-8 sm:mb-10">
            <h2 className="font-editorial text-3xl md:text-4xl font-semibold text-[#F4F2FF]">
              Research &amp; Projects
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/works')}
              className="editorial-link text-sm font-medium text-[#B4ADD1] hover:text-[#00E5FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              All Research &amp; Projects ({projects.length})
            </button>
          </div>

          <div className="divide-y divide-[#262040] border-y border-[#262040]">
            {selectedWorks.map((project, idx) => (
              <button
                key={project.id}
                type="button"
                onClick={() => onNavigate(`/works/${project.slug}`)}
                className="w-full py-6 md:py-7 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left group cursor-pointer"
              >
                <div className="flex items-baseline gap-4 sm:gap-5 md:gap-8 min-w-0">
                  <span className="font-tabular text-sm font-medium text-[#FF2E88] shrink-0">
                    {project.index || String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-editorial text-2xl md:text-[32px] font-semibold text-[#F4F2FF] group-hover:text-[#00E5FF] transition-colors">
                      {project.title}
                    </h3>
                    <p className="mt-1.5 text-[15px] text-[#B4ADD1]">{project.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1 pl-9 sm:pl-10 md:pl-0 shrink-0 text-sm font-medium text-[#B4ADD1]">
                  <span>{project.category}</span>
                  <span aria-hidden="true" className="text-[#4D4378]">/</span>
                  <span className="font-tabular">{project.year}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#B4ADD1] group-hover:text-[#FF2E88] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Writing Preview */}
        {recentPosts.length > 0 && (
          <section className="py-12 sm:py-16 md:py-20 border-t border-[#262040]">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4 mb-8 sm:mb-10">
              <h2 className="font-editorial text-3xl md:text-4xl font-semibold text-[#F4F2FF]">
                Recent Notes
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/blog')}
                className="editorial-link text-sm font-medium text-[#B4ADD1] hover:text-[#00E5FF] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                Read Blog
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 lg:gap-16">
              {recentPosts.map((post) => (
                <article key={post.id} className="flex flex-col">
                  <p className="text-sm font-medium text-[#B4ADD1] font-tabular mb-3">
                    <span>{formatReadableDate(post.date)}</span>
                    <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
                    <span className="text-[#FF2E88]">{post.category}</span>
                    <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
                    <span>{post.readTime}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/blog/${post.slug}`)}
                    className="text-left group cursor-pointer"
                  >
                    <h3 className="font-editorial text-2xl md:text-[30px] leading-[1.18] font-semibold text-[#F4F2FF] group-hover:text-[#00E5FF] transition-colors text-balance">
                      {post.title}
                    </h3>
                  </button>
                  <p className="mt-3 text-base leading-[1.68] text-[#B4ADD1] max-w-[56ch]">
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
