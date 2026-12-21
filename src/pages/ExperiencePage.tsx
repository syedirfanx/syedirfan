import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { SiteContent } from '../types/site.ts';

interface ExperiencePageProps {
  content: SiteContent;
  onNavigate: (path: string) => void;
}

export function ExperiencePage({ content, onNavigate }: ExperiencePageProps) {
  const { experience, profile } = content;
  const [expandedIds, setExpandedIds] = useState<string[]>(
    experience[0]?.id ? [experience[0].id] : []
  );

  const allExpanded = experience.length > 0 && expandedIds.length === experience.length;

  const toggleItem = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    setExpandedIds(allExpanded ? [] : experience.map((item) => item.id));
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10 md:py-16">
      <h1 className="sr-only">Experience</h1>

      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#262040] neon-rule-bottom">
        <p className="font-tabular text-sm font-medium text-[#00E5FF]">
          {String(experience.length).padStart(2, '0')} {experience.length === 1 ? 'role' : 'roles'}
        </p>
        {experience.length > 0 && (
          <button
            type="button"
            onClick={toggleAll}
            className="editorial-link text-sm font-medium tracking-[0.02em] text-[#B4ADD1] hover:text-[#F4F2FF] transition-colors cursor-pointer whitespace-nowrap"
          >
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </button>
        )}
      </div>

      <div className="divide-y divide-[#262040] border-b border-[#262040]">
        {experience.map((item) => {
          const isOpen = expandedIds.includes(item.id);
          return (
            <div key={item.id} className="py-7 md:py-9">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleItem(item.id)}
                className="relative w-full grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 text-left group cursor-pointer pr-8 md:pr-0"
              >
                <div className="md:col-span-3 pt-1">
                  <p className="font-tabular text-sm font-medium text-[#00E5FF]">{item.period}</p>
                  <p className="mt-1.5 text-sm font-medium text-[#B4ADD1]">{item.location}</p>
                </div>

                <div className="md:col-span-8">
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F4F2FF] group-hover:text-[#00E5FF] transition-colors">
                    {item.role}
                  </h2>
                  <p className="mt-1.5 text-[15px] font-medium text-[#B4ADD1]">
                    <span className="text-[#F4F2FF]">{item.organization}</span>
                    {item.discipline ? (
                      <>
                        <span className="mx-2 text-[#4D4378]" aria-hidden="true">·</span>
                        <span className="text-[#FF2E88]">{item.discipline}</span>
                      </>
                    ) : null}
                  </p>
                  <p className="mt-3 sm:mt-4 text-base leading-[1.7] text-[#B4ADD1] max-w-[62ch]">
                    {item.summary}
                  </p>
                </div>

                <div className="absolute right-0 top-1 md:static md:col-span-1 flex md:justify-end items-start md:pt-2">
                  <ChevronDown
                    className={`w-5 h-5 text-[#B4ADD1] group-hover:text-[#00E5FF] transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-[#FF2E88]' : ''
                    }`}
                  />
                </div>
              </button>

              {isOpen && item.highlights.length > 0 && (
                <div className="mt-6 md:grid md:grid-cols-12 md:gap-8">
                  <div className="hidden md:block md:col-span-3" />
                  <ul className="md:col-span-8 space-y-3.5 pt-5 border-t border-[#1D1833]">
                    {item.highlights.map((bullet, idx) => (
                      <li key={idx} className="flex gap-4 text-[15px] leading-[1.7] text-[#F4F2FF]/95">
                        <span className="font-tabular text-sm font-medium text-[#FF2E88] pt-0.5 shrink-0">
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

      {/* Availability & Next Page Prompt */}
      <div className="mt-16 pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <p className="text-[15px] text-[#B4ADD1]">{profile.availability}</p>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-[15px] font-medium shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/works')}
            className="editorial-link text-[#F4F2FF] hover:text-[#00E5FF] transition-colors cursor-pointer whitespace-nowrap"
          >
            Research &amp; Projects
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="editorial-link text-[#B4ADD1] hover:text-[#FF2E88] transition-colors cursor-pointer whitespace-nowrap"
          >
            Start a Conversation
          </button>
        </div>
      </div>
    </div>
  );
}
