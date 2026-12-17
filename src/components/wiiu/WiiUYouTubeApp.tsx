import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Play, Search, Tv } from 'lucide-react';
import { playWiiUSfx } from './WiiUAudioPlayer';

interface WiiUYouTubeAppProps {
  onBack: () => void;
}

interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channel: string;
  durationText: string;
  thumbnail: string;
}

const STARTER_VIDEOS: YouTubeVideoItem[] = [
  {
    videoId: 'plVdpR2t0bA',
    title: 'Wii U Menu (Main Theme) — Nostaljik Arka Plan',
    channel: 'Nintendo Soundtracks',
    durationText: '10:00',
    thumbnail: 'https://i.ytimg.com/vi/plVdpR2t0bA/hqdefault.jpg',
  },
  {
    videoId: 'jfKfPfyJRdk',
    title: 'lofi hip hop radio — ders çalışırken & odaklanırken',
    channel: 'Lofi Girl',
    durationText: 'Canlı',
    thumbnail: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg',
  },
  {
    videoId: '5qap5aO4i9A',
    title: 'Chill Beats & Ambient Focus Mix',
    channel: 'Chillhop Music',
    durationText: 'Mix',
    thumbnail: 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg',
  },
  {
    videoId: 'YTGgxnTffdg',
    title: 'Wii U Bootup Sequence Sound & Ambience',
    channel: 'Console Archives',
    durationText: '0:28',
    thumbnail: 'https://i.ytimg.com/vi/YTGgxnTffdg/hqdefault.jpg',
  },
];

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const vParam = u.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
    const shortsMatch = u.pathname.match(/\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/);
    if (shortsMatch) return shortsMatch[1];
  } catch {
    // Not a URL
  }
  return null;
}

export const WiiUYouTubeApp: React.FC<WiiUYouTubeAppProps> = ({ onBack }) => {
  const [query, setQuery] = useState<string>('');
  const [videos, setVideos] = useState<YouTubeVideoItem[]>(STARTER_VIDEOS);
  const [selectedVideo, setSelectedVideo] = useState<YouTubeVideoItem>(STARTER_VIDEOS[1]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const runSearch = async (searchTerm: string) => {
    const clean = searchTerm.trim();
    if (!clean) return;

    const directId = extractYouTubeId(clean);
    if (directId) {
      const customVideo: YouTubeVideoItem = {
        videoId: directId,
        title: `YouTube Video (${directId})`,
        channel: 'Doğrudan Bağlantı',
        durationText: 'Video',
        thumbnail: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
      };
      setSelectedVideo(customVideo);
      return;
    }

    setIsSearching(true);
    try {
      const res = await fetch(`/api/youtube-search?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (Array.isArray(data.videos) && data.videos.length > 0) {
        setVideos(data.videos);
        setSelectedVideo(data.videos[0]);
      }
    } catch {
      // Keep current list on transient failure
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/youtube-search?q=t%C3%BCrk%C3%A7e%20m%C3%BCzik%20pop%C3%BCler', {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.videos) && data.videos.length > 0) {
          setVideos(data.videos);
        }
      })
      .catch(() => {
        // Fallback to starter videos silently
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="fixed inset-0 z-[115] bg-[#121216] text-white flex flex-col select-none">
      {/* Classic Wii U YouTube Top Header with Back Button */}
      <header className="h-16 px-4 sm:px-6 bg-[#1b1b22] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              playWiiUSfx('back');
              onBack();
            }}
            className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menüye Dön</span>
          </button>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#cc181e]">
            <Tv className="w-4 h-4 text-white" />
            <span className="font-extrabold text-sm tracking-tight">YouTube</span>
          </div>
        </div>

        {/* Search / URL Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex-1 max-w-xl flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="YouTube'da ara veya video linki yapıştır..."
              className="w-full h-10 pl-10 pr-4 rounded-full bg-black/50 border border-white/15 text-sm text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#ff3b3b]"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="h-10 px-4 rounded-full bg-[#cc181e] hover:bg-[#e11d24] text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 disabled:opacity-60"
          >
            {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Ara</span>}
          </button>
        </form>
      </header>

      {/* Main Split Stage: Embedded YouTube iFrame Player + Video Queue */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 p-4 sm:p-6 overflow-hidden">
        {/* Official YouTube Embed iFrame */}
        <div className="flex-1 flex flex-col min-h-0 gap-3">
          <div className="relative w-full aspect-video lg:aspect-auto lg:flex-1 rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl">
            <iframe
              key={selectedVideo.videoId}
              src={`https://www.youtube.com/embed/${selectedVideo.videoId}?autoplay=1&rel=0&modestbranding=1`}
              title={selectedVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>

          <div className="px-1 shrink-0">
            <h2 className="text-base sm:text-lg font-bold text-white truncate">
              {selectedVideo.title}
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5 truncate">
              {selectedVideo.channel} · {selectedVideo.durationText}
            </p>
          </div>
        </div>

        {/* Right Side Recommended / Search Results List */}
        <aside className="w-full lg:w-[340px] xl:w-[380px] flex flex-col min-h-0 bg-[#18181f] rounded-2xl border border-white/10 overflow-hidden shrink-0">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between text-xs font-bold text-neutral-300">
            <span>Videolar</span>
            <div className="flex items-center gap-1.5">
              {['Müzik', 'Oyun', 'Lo-Fi'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setQuery(chip);
                    runSearch(chip);
                  }}
                  className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/15 text-[11px] font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-2">
            {videos.map((v) => {
              const isPlaying = v.videoId === selectedVideo.videoId;
              return (
                <button
                  key={v.videoId}
                  type="button"
                  onClick={() => {
                    playWiiUSfx('select');
                    setSelectedVideo(v);
                  }}
                  className={`w-full text-left p-2 rounded-xl flex items-start gap-3 transition-colors cursor-pointer ${
                    isPlaying
                      ? 'bg-[#cc181e]/25 border border-[#ff4747]/40'
                      : 'hover:bg-white/8 border border-transparent'
                  }`}
                >
                  <div className="relative w-28 aspect-video rounded-lg overflow-hidden bg-black shrink-0">
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/85 text-[10px] font-semibold text-white">
                      {v.durationText}
                    </span>
                    {isPlaying && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <Play className="w-5 h-5 text-white fill-white" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white line-clamp-2 leading-snug">
                      {v.title}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-1 truncate">
                      {v.channel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
