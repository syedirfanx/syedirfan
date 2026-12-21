import { MediaPlate } from '../components/MediaPlate.tsx';
import type { SiteContent } from '../types/site.ts';

interface BackgroundPageProps {
  content: SiteContent;
  onNavigate: (path: string) => void;
}

export function BackgroundPage({ content, onNavigate }: BackgroundPageProps) {
  const { profile } = content;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7">
          <h1 className="font-editorial text-[clamp(1.65rem,3.4vw,2.75rem)] leading-[1.22] font-semibold text-[#F4F2FF] max-w-[38ch] text-balance">
            {profile.bioIntro}
          </h1>

          <div className="mt-8 space-y-6 text-base md:text-[17px] leading-[1.78] text-[#B4ADD1] max-w-[65ch]">
            {profile.bioParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {profile.philosophyQuote && (
            <blockquote className="mt-14 py-9 border-y border-[#262040] neon-rule-top neon-rule-bottom">
              <p className="font-editorial text-2xl md:text-3xl leading-[1.35] synthwave-gradient-text font-medium max-w-[42ch] text-balance">
                “{profile.philosophyQuote}”
              </p>
            </blockquote>
          )}
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-28 w-full max-w-[380px] sm:max-w-[420px] lg:max-w-none mx-auto lg:mx-0">
          <MediaPlate
            src={profile.heroImage}
            alt={profile.heroImageAlt}
            fallbackTitle={profile.name}
            className="aspect-[3/4] shadow-[0_20px_60px_rgba(7,6,15,0.8),0_0_40px_rgba(0,229,255,0.1)]"
            imgClassName="object-top"
            priority
          />
          <div className="mt-5 pt-4 border-t border-[#262040]">
            <p className="font-editorial text-xl font-semibold text-[#F4F2FF]">{profile.name}</p>
            <p className="mt-1 text-sm font-medium text-[#B4ADD1]">
              <span className="text-[#00E5FF]">{profile.role}</span>
              <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
              <span>{profile.location}</span>
            </p>
            {profile.availability && (
              <p className="mt-3 text-sm leading-[1.6] text-[#B4ADD1]">
                {profile.availability}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Capabilities */}
      {profile.capabilities.length > 0 && (
        <section className="mt-14 sm:mt-20 md:mt-24 pt-10 sm:pt-14 border-t border-[#262040]">
          <h2 className="font-editorial text-3xl md:text-4xl font-semibold text-[#F4F2FF] mb-8 sm:mb-10">
            Practice &amp; Focus
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 lg:gap-x-16 gap-y-8 sm:gap-y-10">
            {profile.capabilities.map((cap, idx) => (
              <div key={cap.id} className="pt-5 border-t border-[#1D1833]">
                <div className="flex items-baseline gap-4 mb-2">
                  <span className="font-tabular text-sm font-medium text-[#00E5FF]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-editorial text-2xl font-semibold text-[#F4F2FF]">
                    {cap.title}
                  </h3>
                </div>
                <p className="pl-9 text-[15px] leading-[1.7] text-[#B4ADD1]">{cap.items}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Education & A Few Highlights */}
      <section className="mt-20 md:mt-24 pt-14 border-t border-[#262040] grid grid-cols-1 lg:grid-cols-12 gap-14">
        <div className="lg:col-span-7">
          <h2 className="font-editorial text-3xl font-semibold text-[#F4F2FF] mb-8">
            Education
          </h2>
          <div className="divide-y divide-[#262040] border-y border-[#262040]">
            {profile.education.map((edu) => (
              <div key={edu.id} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
                <p className="sm:col-span-3 font-tabular text-sm font-medium text-[#B4ADD1] pt-0.5">
                  {edu.period}
                </p>
                <div className="sm:col-span-9">
                  <h3 className="text-base sm:text-[17px] font-semibold text-[#F4F2FF]">{edu.degree}</h3>
                  <p className="mt-1 text-[15px] font-medium text-[#FF2E88]">
                    {edu.institution}
                    {edu.location ? ` · ${edu.location}` : ''}
                  </p>
                  {edu.note && (
                    <p className="mt-2 text-[15px] leading-[1.65] text-[#B4ADD1]">{edu.note}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <h2 className="font-editorial text-3xl font-semibold text-[#F4F2FF] mb-8">
            A Few Highlights
          </h2>
          <ul className="divide-y divide-[#262040] border-y border-[#262040]">
            {profile.recognition.map((item, idx) => (
              <li key={idx} className="py-5 text-[15px] leading-[1.68] text-[#B4ADD1]">
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-[15px] font-medium">
            <button
              type="button"
              onClick={() => onNavigate('/experience')}
              className="editorial-link text-[#F4F2FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
            >
              View Experience
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="editorial-link text-[#B4ADD1] hover:text-[#FF2E88] transition-colors cursor-pointer"
            >
              Get in Touch
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
