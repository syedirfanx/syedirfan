import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { MediaPlate } from '../components/MediaPlate.tsx';
import { isSafeHref } from '../lib/router.ts';
import { parseSpotifyLink, type ParsedSpotifyLink } from '../lib/spotify.ts';
import type { GalleryItem, MusicTrack, SiteContent } from '../types/site.ts';

interface ArchivePageProps {
  content: SiteContent;
}

interface AlbumGroup {
  id: string;
  name: string;
  description: string;
  items: GalleryItem[];
  cover: GalleryItem;
}

const UNTAGGED_ALBUM_ID = '__general__';

export function ArchivePage({ content }: ArchivePageProps) {
  const { gallery, extracurriculars } = content;
  const [openAlbumId, setOpenAlbumId] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const albums = useMemo<AlbumGroup[]>(() => {
    const groups = new Map<string, AlbumGroup>();

    for (const item of gallery) {
      const trimmedName = (item.album || '').trim();
      const id = trimmedName || UNTAGGED_ALBUM_ID;
      const name = trimmedName || 'General';
      const desc = (item.albumDescription || '').trim();

      const existing = groups.get(id);
      if (existing) {
        existing.items.push(item);
        if (!existing.description && desc) {
          existing.description = desc;
        }
        if (!existing.cover.image && item.image) {
          existing.cover = item;
        }
      } else {
        groups.set(id, {
          id,
          name,
          description: desc,
          items: [item],
          cover: item,
        });
      }
    }

    return Array.from(groups.values());
  }, [gallery]);

  const activeAlbum = useMemo(
    () => (openAlbumId ? albums.find((a) => a.id === openAlbumId) ?? null : null),
    [albums, openAlbumId]
  );

  const activeItems = activeAlbum?.items ?? [];

  useEffect(() => {
    setLightboxIdx(null);
  }, [openAlbumId]);

  useEffect(() => {
    if (!activeAlbum && lightboxIdx === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (lightboxIdx !== null && activeItems.length > 0) {
        if (e.key === 'Escape') {
          setLightboxIdx(null);
        } else if (e.key === 'ArrowRight') {
          setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % activeItems.length));
        } else if (e.key === 'ArrowLeft') {
          setLightboxIdx((prev) =>
            prev === null ? null : (prev - 1 + activeItems.length) % activeItems.length
          );
        }
      } else if (e.key === 'Escape') {
        setOpenAlbumId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeAlbum, lightboxIdx, activeItems.length]);

  const activeFrame =
    lightboxIdx !== null && lightboxIdx < activeItems.length
      ? activeItems[lightboxIdx]
      : null;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10 md:py-16">
      {/* Photography Albums */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8 sm:mb-10 pb-4 border-b border-[#222833] neon-rule-bottom">
          <h1 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7]">
            Gallery
          </h1>
          <span className="font-tabular text-[13px] font-medium text-[#8EB2DC]">
            {albums.length} {albums.length === 1 ? 'album' : 'albums'}
          </span>
        </div>

        {albums.length === 0 ? (
          <p className="text-[15px] text-[#A8B0BE] py-8">No albums added yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {albums.map((album) => (
              <article key={album.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => setOpenAlbumId(album.id)}
                  className="text-left w-full cursor-pointer flex flex-col"
                  aria-label={`Open ${album.name} album`}
                >
                  <div className="overflow-hidden w-full">
                    <MediaPlate
                      src={album.cover.image}
                      alt={album.cover.imageAlt || album.name}
                      fallbackTitle={album.name}
                      className="aspect-[4/3]"
                      imgClassName="group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="mt-3 flex flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-editorial text-base sm:text-[17px] font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors leading-snug truncate">
                        {album.name}
                      </h2>
                      <span className="font-tabular text-xs font-medium text-[#8EB2DC] shrink-0">
                        {album.items.length}
                      </span>
                    </div>
                    {album.description && (
                      <p className="text-[13px] leading-[1.5] text-[#A8B0BE] line-clamp-2">
                        {album.description}
                      </p>
                    )}
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Recently Playing (Spotify On-Site Preview) */}
      {(() => {
        const musicTracks = (content.profile.music || [])
          .slice(0, 6)
          .map((track) => {
            const parsed = parseSpotifyLink(track.spotifyUrl);
            return parsed ? { track, parsed } : null;
          })
          .filter(
            (entry): entry is { track: MusicTrack; parsed: ParsedSpotifyLink } => Boolean(entry)
          );

        return (
          <section className="mt-16 sm:mt-24 pt-10 sm:pt-14 border-t border-[#222833]">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8 sm:mb-10 pb-4 border-b border-[#222833] neon-rule-bottom">
              <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7]">
                Recently Playing
              </h2>
              <span className="font-tabular text-[13px] font-medium text-[#8EB2DC]">
                {musicTracks.length} {musicTracks.length === 1 ? 'track' : 'tracks'}
              </span>
            </div>

            {musicTracks.length === 0 ? (
              <p className="text-[15px] text-[#A8B0BE] py-4">No tracks added yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {musicTracks.map(({ track, parsed }, idx) => (
                  <div
                    key={track.id}
                    className="luxury-surface rounded-xl p-3 hover:border-[#8EB2DC]/50 transition-all duration-300 hover:-translate-y-0.5 flex flex-col gap-2.5"
                  >
                    <iframe
                      src={parsed.embedUrl}
                      width="100%"
                      height="152"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      title={`Spotify player ${idx + 1}`}
                      className="block w-full border-0 rounded-xl bg-[#121212]"
                    />
                    {track.note && (
                      <p className="px-1 text-sm leading-[1.55] text-[#A8B0BE]">
                        {track.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })()}

      {/* Extracurricular Works */}
      <section className="mt-16 sm:mt-24 pt-10 sm:pt-14 border-t border-[#222833]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-8 sm:mb-10">
          <h2 className="font-editorial text-2xl md:text-[28px] font-semibold text-[#F2F4F7]">
            Extracurriculars &amp; Community
          </h2>
        </div>

        <div className="divide-y divide-[#222833] border-y border-[#222833]">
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

      {/* Album Popup Modal (portaled to document.body) */}
      {activeAlbum &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeAlbum.name} album`}
            onClick={() => setOpenAlbumId(null)}
            className="fixed inset-0 z-[90] bg-[#080A0F]/82 backdrop-blur-md p-3 sm:p-5 md:p-8 flex items-center justify-center overflow-hidden"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="luxury-surface w-full max-w-[1040px] max-h-[88dvh] rounded-xl flex flex-col overflow-hidden"
            >
              <div className="flex items-start justify-between gap-4 shrink-0 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[#222833]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="font-editorial text-xl md:text-[22px] font-semibold text-[#F2F4F7] truncate">
                      {activeAlbum.name}
                    </h2>
                    <span className="font-tabular text-[13px] font-medium text-[#8EB2DC] shrink-0">
                      {activeAlbum.items.length}{' '}
                      {activeAlbum.items.length === 1 ? 'photo' : 'photos'}
                    </span>
                  </div>
                  {activeAlbum.description && (
                    <p className="mt-1.5 text-[13px] leading-[1.55] text-[#A8B0BE] max-w-[68ch]">
                      {activeAlbum.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOpenAlbumId(null)}
                  aria-label="Close album popup"
                  className="w-9 h-9 shrink-0 rounded-md flex items-center justify-center border border-[#222833] text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                  {activeAlbum.items.map((item, idx) => (
                    <figure key={item.id} className="group flex flex-col">
                      <button
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="text-left w-full cursor-pointer overflow-hidden rounded-lg"
                        aria-label={`Open photo ${idx + 1} from ${activeAlbum.name} in fullscreen viewer`}
                      >
                        <MediaPlate
                          src={item.image}
                          alt={item.imageAlt || item.caption || activeAlbum.name}
                          fallbackTitle={activeAlbum.name}
                          className="aspect-[4/3] rounded-lg"
                          imgClassName="group-hover:scale-[1.03]"
                        />
                      </button>
                      {item.caption && (
                        <figcaption className="mt-2">
                          <p className="text-[13px] leading-[1.5] text-[#A8B0BE] line-clamp-2">
                            {item.caption}
                          </p>
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Bounded Responsive Fullscreen Viewer (portaled to document.body) */}
      {activeFrame &&
        activeAlbum &&
        lightboxIdx !== null &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeAlbum.name} photo ${lightboxIdx + 1}`}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-[100] bg-[#090B10]/95 backdrop-blur-md p-3 sm:p-5 md:p-8 flex items-center justify-center overflow-hidden"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[960px] max-h-full flex flex-col bg-[#171B23] border border-[#222833] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
            >
              <div className="flex items-center justify-between gap-3 shrink-0 px-3.5 py-2.5 sm:px-5 sm:py-3.5 border-b border-[#222833]">
                <p className="font-tabular text-xs sm:text-sm font-medium text-[#A8B0BE] truncate min-w-0">
                  <span className="text-[#8EB2DC]">
                    {String(lightboxIdx + 1).padStart(2, '0')} /{' '}
                    {String(activeItems.length).padStart(2, '0')}
                  </span>
                  <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                  <span className="font-editorial text-base sm:text-lg text-[#F2F4F7]">
                    {activeAlbum.name}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Close viewer"
                  className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center border border-[#222833] text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="w-full min-h-0 flex-1 bg-[#0F1218] flex items-center justify-center p-2 sm:p-4 overflow-hidden">
                <img
                  src={activeFrame.image}
                  alt={activeFrame.imageAlt || activeFrame.caption || activeAlbum.name}
                  referrerPolicy="no-referrer"
                  className="block max-w-full max-h-[60vh] sm:max-h-[68vh] w-auto h-auto object-contain border border-[#222833]"
                />
              </div>

              {(activeFrame.caption || activeItems.length > 1) && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 px-3.5 py-3 sm:px-5 sm:py-3.5 border-t border-[#222833]">
                  <div className="min-w-0 flex-1">
                    {activeFrame.caption && (
                      <p className="text-sm sm:text-[15px] text-[#F2F4F7] leading-[1.55] max-h-20 sm:max-h-24 overflow-y-auto pr-1">
                        {activeFrame.caption}
                      </p>
                    )}
                  </div>

                  {activeItems.length > 1 && (
                    <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIdx(
                            (lightboxIdx - 1 + activeItems.length) % activeItems.length
                          )
                        }
                        aria-label="Previous image"
                        className="min-h-[40px] px-4 py-2 border border-[#222833] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => setLightboxIdx((lightboxIdx + 1) % activeItems.length)}
                        aria-label="Next image"
                        className="min-h-[40px] px-4 py-2 border border-[#222833] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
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
    </div>
  );
}
