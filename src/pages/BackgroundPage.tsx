import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import practiceVisual from '../assets/images/section_practice_visual_1798531813076.jpg';
import { MediaPlate } from '../components/MediaPlate.tsx';
import { isSafeHref } from '../lib/router.ts';
import type { SiteContent } from '../types/site.ts';

interface BackgroundPageProps {
  content: SiteContent;
  onNavigate: (path: string) => void;
}

export function BackgroundPage({ content, onNavigate }: BackgroundPageProps) {
  const { profile, experience, extracurriculars } = content;
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  useEffect(() => {
    if (window.location.hash === '#experience') {
      const el = document.getElementById('experience');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  const toggleItem = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7">
          <h1 className="font-editorial text-[clamp(1.45rem,2.6vw,2.1rem)] leading-[1.28] font-semibold text-[#F2F4F7] max-w-[38ch] text-balance">
            {profile.bioIntro}
          </h1>

          <div className="mt-7 space-y-5 text-[15px] leading-[1.75] text-[#A8B0BE] max-w-[64ch]">
            {profile.bioParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {profile.philosophyQuote && (
            <blockquote className="mt-12 py-8 border-y border-[#222833] neon-rule-top neon-rule-bottom">
              <p className="font-editorial text-xl md:text-2xl leading-[1.38] text-[#F2F4F7] font-medium max-w-[42ch] text-balance">
                “{profile.philosophyQuote}”
              </p>
            </blockquote>
          )}
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-28 w-full max-w-[380px] sm:max-w-[420px] lg:max-w-none mx-auto lg:mx-0">
          <div className="luxury-surface rounded-xl p-2.5 sm:p-3">
            <MediaPlate
              src={profile.heroImage}
              alt={profile.heroImageAlt}
              fallbackTitle={profile.name}
              className="aspect-[3/4] rounded-lg border-0"
              imgClassName="object-top hover:scale-[1.02]"
              priority
              themedShade
            />
          </div>
          <div className="mt-5 pt-4 border-t border-[#222833]">
            <p className="font-brand text-lg font-semibold tracking-[0.015em] text-[#F2F4F7]">
              {profile.name}
            </p>
            <p className="mt-1.5 text-[13px] font-medium text-[#A8B0BE]">
              <span>
                <span className="text-[#8EB2DC]">{profile.role}</span>
                <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                <span>{profile.location}</span>
              </span>
            </p>
            {profile.availability && (
              <p className="mt-2.5 text-[13px] leading-[1.6] text-[#A8B0BE]">
                {profile.availability}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Capabilities */}
      {profile.capabilities.length > 0 && (
        <section className="mt-14 sm:mt-20 md:mt-24 pt-10 sm:pt-14 border-t border-[#222833]">
          <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7] mb-7 sm:mb-9">
            Practice &amp; Focus
          </h2>
          <div className="mb-8 sm:mb-10 overflow-hidden rounded-xl border border-[#1E2633] shadow-[0_22px_56px_rgba(0,0,0,0.52)]">
            <img
              src={practiceVisual}
              alt="Brushed titanium plates and precision optical prism on dark slate"
              referrerPolicy="no-referrer"
              loading="lazy"
              className="w-full h-[170px] sm:h-[220px] object-cover object-center"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 xl:gap-x-12 gap-y-8 sm:gap-y-10">
            {profile.capabilities.map((cap, idx) => (
              <div key={cap.id} className="pt-5 border-t border-[#1D222C]">
                <div className="flex items-baseline gap-3.5 mb-2">
                  <span className="font-tabular text-[13px] font-medium text-[#8EB2DC]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-editorial text-lg md:text-xl font-semibold text-[#F2F4F7]">
                    {cap.title}
                  </h3>
                </div>
                <p className="pl-8 text-sm leading-[1.68] text-[#A8B0BE]">{cap.items}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Experience */}
      {experience.length > 0 && (
        <section
          id="experience"
          className="mt-14 sm:mt-20 md:mt-24 pt-10 sm:pt-14 border-t border-[#222833] scroll-mt-24"
        >
          <div className="pb-4 border-b border-[#222833] neon-rule-bottom">
            <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7]">
              Experience
            </h2>
          </div>

          <div className="divide-y divide-[#222833] border-b border-[#222833]">
            {experience.map((item) => {
              const isOpen = expandedIds.includes(item.id);
              return (
                <div key={item.id} className="py-6 md:py-7">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleItem(item.id)}
                    className="row-shade relative w-full px-2 -mx-2 rounded-md grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 text-left group cursor-pointer pr-8 md:pr-2"
                  >
                    <div className="md:col-span-3 pt-0.5">
                      <p className="font-tabular text-[13px] font-medium text-[#8EB2DC]">{item.period}</p>
                      <p className="mt-1 text-[13px] font-medium text-[#A8B0BE]">{item.location}</p>
                    </div>

                    <div className="md:col-span-8">
                      <h3 className="font-editorial text-lg sm:text-xl md:text-[22px] font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors">
                        {item.role}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-[#A8B0BE]">
                        <span className="text-[#F2F4F7]">{item.organization}</span>
                        {item.discipline ? (
                          <>
                            <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                            <span className="text-[#8EB2DC]">{item.discipline}</span>
                          </>
                        ) : null}
                      </p>
                      <p className="mt-2.5 sm:mt-3 text-[15px] leading-[1.68] text-[#A8B0BE] max-w-[62ch]">
                        {item.summary}
                      </p>
                    </div>

                    <div className="absolute right-0 top-1 md:static md:col-span-1 flex md:justify-end items-start md:pt-1.5">
                      <ChevronDown
                        className={`w-4 h-4 text-[#A8B0BE] group-hover:text-[#8EB2DC] transition-transform duration-300 ${
                          isOpen ? 'rotate-180 text-[#8EB2DC]' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen && item.highlights.length > 0 && (
                    <div className="mt-5 md:grid md:grid-cols-12 md:gap-8">
                      <div className="hidden md:block md:col-span-3" />
                      <ul className="md:col-span-8 space-y-3 pt-4 border-t border-[#1D222C]">
                        {item.highlights.map((bullet, idx) => (
                          <li key={idx} className="flex gap-3.5 text-sm leading-[1.68] text-[#F2F4F7]/92">
                            <span className="font-tabular text-[13px] font-medium text-[#8EB2DC] pt-0.5 shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Education & A Few Highlights */}
      <section className="mt-20 md:mt-24 pt-14 border-t border-[#222833] grid grid-cols-1 lg:grid-cols-12 gap-14">
        <div className="lg:col-span-7">
          <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7] mb-7">
            Education
          </h2>
          <div className="divide-y divide-[#222833] border-y border-[#222833]">
            {profile.education.map((edu) => (
              <div key={edu.id} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-6">
                <p className="sm:col-span-3 font-tabular text-[13px] font-medium text-[#A8B0BE] pt-0.5">
                  {edu.period}
                </p>
                <div className="sm:col-span-9">
                  <h3 className="text-[15px] sm:text-base font-semibold text-[#F2F4F7]">{edu.degree}</h3>
                  <p className="mt-1 text-sm font-medium text-[#8EB2DC]">
                    {edu.institution}
                    {edu.location ? ` · ${edu.location}` : ''}
                  </p>
                  {edu.note && (
                    <p className="mt-1.5 text-sm leading-[1.65] text-[#A8B0BE]">{edu.note}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7] mb-7">
            A Few Highlights
          </h2>
          <ul className="divide-y divide-[#222833] border-y border-[#222833]">
            {profile.recognition.map((item, idx) => (
              <li key={idx} className="py-4 text-sm leading-[1.68] text-[#A8B0BE]">
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigate('/portfolio')}
              className="editorial-link text-[#F2F4F7] hover:text-[#8EB2DC] transition-colors cursor-pointer"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="editorial-link text-[#A8B0BE] hover:text-[#8EB2DC] transition-colors cursor-pointer"
            >
              Get in Touch
            </button>
          </div>
        </div>
      </section>

      {/* Extracurriculars & Community */}
      {extracurriculars.length > 0 && (
        <section
          id="extracurriculars"
          className="mt-14 sm:mt-20 md:mt-24 pt-10 sm:pt-14 border-t border-[#222833] scroll-mt-24"
        >
          <div className="pb-4 border-b border-[#222833] neon-rule-bottom">
            <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7]">
              Extracurriculars &amp; Community
            </h2>
          </div>

          <div className="divide-y divide-[#222833] border-b border-[#222833]">
            {extracurriculars.map((item) => (
              <div
                key={item.id}
                className="py-6 md:py-7 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8"
              >
                <div className="md:col-span-3 pt-0.5">
                  <p className="font-tabular text-[13px] font-medium text-[#8EB2DC]">{item.period}</p>
                  <p className="mt-1 text-[13px] font-medium text-[#8EB2DC]">{item.category}</p>
                </div>
                <div className="md:col-span-7">
                  <h3 className="font-editorial text-lg md:text-xl font-semibold text-[#F2F4F7]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[13px] font-medium text-[#A8B0BE]">{item.organization}</p>
                  <p className="mt-2.5 text-sm leading-[1.68] text-[#A8B0BE] max-w-[60ch]">
                    {item.description}
                  </p>
                </div>
                <div className="md:col-span-2 flex md:justify-end items-start pt-1 md:pt-2">
                  {item.linkLabel && isSafeHref(item.linkUrl) && (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[36px] text-sm font-medium text-[#F2F4F7] hover:text-[#8EB2DC] transition-colors whitespace-nowrap"
                    >
                      <span>{item.linkLabel}</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
