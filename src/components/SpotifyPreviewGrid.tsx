import { ArrowUpRight, Disc3, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseSpotifyLink, type ParsedSpotifyLink } from '../lib/spotify.ts';
import type { MusicTrack } from '../types/site.ts';

interface SpotifyPreviewData {
  title: string;
  artist: string;
  coverUrl: string;
  previewUrl: string;
  spotifyUrl: string;
}

interface ResolvedTrack {
  track: MusicTrack;
  parsed: ParsedSpotifyLink;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const whole = Math.floor(sec);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

async function fetchSpotifyPreview(type: string, id: string): Promise<SpotifyPreviewData | null> {
  const query = `type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`;
  const endpoints = [`/api/spotify-preview?${query}`, `/.netlify/functions/spotify-preview?${query}`];

  for (const url of endpoints) {
    try {
      const res = await fetch(url);
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.toLowerCase().includes('application/json')) continue;
      const data = (await res.json()) as Partial<SpotifyPreviewData>;
      if (data && typeof data.title === 'string') {
        return {
          title: data.title,
          artist: typeof data.artist === 'string' ? data.artist : 'Spotify',
          coverUrl: typeof data.coverUrl === 'string' ? data.coverUrl : '',
          previewUrl: typeof data.previewUrl === 'string' ? data.previewUrl : '',
          spotifyUrl: typeof data.spotifyUrl === 'string' ? data.spotifyUrl : '',
        };
      }
    } catch {
      // Try next endpoint
    }
  }
  return null;
}

export function SpotifyPreviewGrid({ tracks }: { tracks: MusicTrack[] }) {
  const resolvedTracks = useMemo<ResolvedTrack[]>(
    () =>
      tracks
        .slice(0, 6)
        .map((track) => {
          const parsed = parseSpotifyLink(track.spotifyUrl);
          return parsed ? { track, parsed } : null;
        })
        .filter((entry): entry is ResolvedTrack => Boolean(entry)),
    [tracks]
  );

  const [metaById, setMetaById] = useState<Record<string, SpotifyPreviewData>>({});
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [playErrorId, setPlayErrorId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    const toFetch = resolvedTracks.filter(
      ({ track }) => !metaById[track.id] && !loadingIds[track.id]
    );
    if (toFetch.length === 0) return;

    setLoadingIds((prev) => {
      const next = { ...prev };
      toFetch.forEach(({ track }) => {
        next[track.id] = true;
      });
      return next;
    });

    void Promise.all(
      toFetch.map(async ({ track, parsed }) => {
        const data = await fetchSpotifyPreview(parsed.type, parsed.id);
        return { id: track.id, data };
      })
    ).then((results) => {
      if (!active) return;
      setMetaById((prev) => {
        const next = { ...prev };
        for (const r of results) {
          if (r.data) next[r.id] = r.data;
        }
        return next;
      });
      setLoadingIds((prev) => {
        const next = { ...prev };
        for (const r of results) {
          delete next[r.id];
        }
        return next;
      });
    });

    return () => {
      active = false;
    };
  }, [resolvedTracks]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => setDuration(audio.duration || 30);
    const onPlay = () => setIsPaused(false);
    const onPause = () => setIsPaused(true);
    const onEnded = () => {
      setIsPaused(true);
      setCurrentTime(0);
      setPlayingId(null);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audioRef.current = null;
    };
  }, []);

  const togglePlay = async (trackId: string, previewUrl: string) => {
    const audio = audioRef.current;
    if (!audio || !previewUrl) return;
    setPlayErrorId(null);

    if (playingId === trackId) {
      if (audio.paused) {
        try {
          await audio.play();
        } catch {
          setPlayErrorId(trackId);
        }
      } else {
        audio.pause();
      }
      return;
    }

    audio.pause();
    audio.src = previewUrl;
    audio.currentTime = 0;
    setCurrentTime(0);
    setDuration(30);
    setPlayingId(trackId);
    try {
      await audio.play();
    } catch {
      setPlayErrorId(trackId);
      setIsPaused(true);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>, trackId: string) => {
    const audio = audioRef.current;
    if (!audio || playingId !== trackId || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrentTime(audio.currentTime);
  };

  if (resolvedTracks.length === 0) {
    return <p className="text-[15px] text-[#B4ADD1] py-4">No tracks added yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      {resolvedTracks.map(({ track, parsed }) => {
        const meta = metaById[track.id];
        const isLoading = Boolean(loadingIds[track.id]) && !meta;
        const isCurrent = playingId === track.id;
        const isTrackPlaying = isCurrent && !isPaused;
        const progressPct = isCurrent && duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
        const hasAudioPreview = Boolean(meta?.previewUrl);

        return (
          <div
            key={track.id}
            className={`border bg-[#0E0C1C] p-4 transition-colors flex flex-col gap-3.5 ${
              isTrackPlaying
                ? 'border-[#00E5FF] shadow-[0_0_24px_rgba(0,229,255,0.12)]'
                : 'border-[#262040] hover:border-[#00E5FF]/55'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 shrink-0 border border-[#262040] bg-[#07060F] overflow-hidden flex items-center justify-center">
                {meta?.coverUrl ? (
                  <img
                    src={meta.coverUrl}
                    alt={meta.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Disc3 className={`w-6 h-6 text-[#9F97BD] ${isLoading ? 'animate-spin' : ''}`} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-editorial text-lg font-semibold text-[#F4F2FF] leading-snug truncate">
                  {meta?.title || (isLoading ? 'Loading track...' : 'Spotify Track')}
                </p>
                <p className="mt-0.5 text-sm text-[#B4ADD1] truncate">
                  {meta?.artist || parsed.type}
                </p>
              </div>

              {hasAudioPreview ? (
                <button
                  type="button"
                  onClick={() => void togglePlay(track.id, meta.previewUrl)}
                  aria-label={isTrackPlaying ? `Pause ${meta?.title}` : `Play ${meta?.title} preview`}
                  className="w-10 h-10 shrink-0 flex items-center justify-center bg-[#FF2E88] hover:bg-[#FF54A0] text-[#F4F2FF] transition-colors cursor-pointer"
                >
                  {isTrackPlaying ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5" />
                  )}
                </button>
              ) : (
                <a
                  href={parsed.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open on Spotify"
                  className="w-10 h-10 shrink-0 flex items-center justify-center border border-[#262040] text-[#F4F2FF] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>

            {hasAudioPreview && (
              <div className="space-y-1.5">
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Audio preview progress"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration)}
                  aria-valuenow={Math.round(isCurrent ? currentTime : 0)}
                  onClick={(e) => handleSeek(e, track.id)}
                  className="h-1.5 w-full bg-[#1B1733] cursor-pointer overflow-hidden"
                >
                  <div
                    className="h-full bg-gradient-to-r from-[#FF2E88] to-[#00E5FF] transition-[width] duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-tabular text-[#9F97BD]">
                  <span>
                    {isCurrent ? `${formatSeconds(currentTime)} / ${formatSeconds(duration)}` : '0:30 preview'}
                  </span>
                  <a
                    href={parsed.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#00E5FF] hover:text-[#F4F2FF] transition-colors"
                  >
                    Spotify <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            {!hasAudioPreview && !isLoading && (
              <div className="flex items-center justify-between text-xs text-[#9F97BD]">
                <span>Preview unavailable from Spotify</span>
                <a
                  href={parsed.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#00E5FF] hover:text-[#F4F2FF] transition-colors"
                >
                  Open in Spotify <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            )}

            {playErrorId === track.id && (
              <p className="text-xs text-[#FF6B9E]">
                Audio playback was blocked by browser settings — use the Spotify link instead.
              </p>
            )}

            {track.note && (
              <p className="pt-1 border-t border-[#1E1936] text-sm leading-[1.55] text-[#B4ADD1]">
                {track.note}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
