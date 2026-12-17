import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Home,
  Loader2,
  RotateCw,
  Search,
  ExternalLink,
} from 'lucide-react';
import { playWiiUSfx } from './WiiUAudioPlayer';

interface WiiUBrowserAppProps {
  onBack: () => void;
}

interface BookmarkItem {
  title: string;
  url: string;
  subtitle: string;
  color: string;
}

const WIIU_BOOKMARKS: BookmarkItem[] = [
  {
    title: 'DuckDuckGo Arama',
    url: 'https://html.duckduckgo.com/html/',
    subtitle: 'Hızlı web araması',
    color: '#de5833',
  },
  {
    title: 'Wikipedia Türkçe',
    url: 'https://tr.wikipedia.org/wiki/Anasayfa',
    subtitle: 'Özgür Ansiklopedi',
    color: '#3366cc',
  },
  {
    title: 'BBC Türkçe',
    url: 'https://www.bbc.com/turkce',
    subtitle: 'Dünya & Türkiye Haberleri',
    color: '#b80000',
  },
  {
    title: 'GitHub',
    url: 'https://github.com/trending',
    subtitle: 'Popüler Açık Kaynak',
    color: '#24292e',
  },
  {
    title: 'Internet Archive',
    url: 'https://archive.org',
    subtitle: 'Dijital Kütüphane',
    color: '#0f766e',
  },
  {
    title: 'NTV Haber',
    url: 'https://www.ntv.com.tr',
    subtitle: 'Güncel Gündem',
    color: '#1d4ed8',
  },
];

function normalizeBrowserInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  // Looks like domain (has a dot and no spaces)
  if (!trimmed.includes(' ') && trimmed.includes('.')) {
    return `https://${trimmed}`;
  }
  return `https://html.duckduckgo.com/html/?q=${encodeURIComponent(trimmed)}`;
}

export const WiiUBrowserApp: React.FC<WiiUBrowserAppProps> = ({ onBack }) => {
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [addressInput, setAddressInput] = useState<string>('');
  const [startSearchInput, setStartSearchInput] = useState<string>('');
  const [pageTitle, setPageTitle] = useState<string>('Wii U İnternet Tarayıcısı');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const currentUrl = historyIdx >= 0 ? history[historyIdx] : null;

  const navigateTo = (rawInput: string) => {
    const resolved = normalizeBrowserInput(rawInput);
    if (!resolved) return;

    playWiiUSfx('select');
    const nextHistory = history.slice(0, historyIdx + 1);
    nextHistory.push(resolved);
    setHistory(nextHistory);
    setHistoryIdx(nextHistory.length - 1);
    setAddressInput(resolved);
    setIsLoading(true);
  };

  const handleGoBack = () => {
    if (historyIdx > 0) {
      playWiiUSfx('hover');
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setAddressInput(history[nextIdx]);
      setIsLoading(true);
    } else if (historyIdx === 0) {
      playWiiUSfx('hover');
      setHistoryIdx(-1);
      setAddressInput('');
      setPageTitle('Wii U İnternet Tarayıcısı');
    }
  };

  const handleGoForward = () => {
    if (historyIdx < history.length - 1) {
      playWiiUSfx('hover');
      const nextIdx = historyIdx + 1;
      setHistoryIdx(nextIdx);
      setAddressInput(history[nextIdx]);
      setIsLoading(true);
    }
  };

  const handleGoHome = () => {
    playWiiUSfx('hover');
    setHistoryIdx(-1);
    setAddressInput('');
    setPageTitle('Wii U İnternet Tarayıcısı');
    setIsLoading(false);
  };

  // Listen to link clicks & page title updates sent from /api/browser-proxy injected bridge
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'wiiu-browser-navigate' && typeof data.url === 'string') {
        navigateTo(data.url);
      } else if (data.type === 'wiiu-browser-meta') {
        if (typeof data.url === 'string') {
          setAddressInput(data.url);
        }
        if (typeof data.title === 'string' && data.title.trim()) {
          setPageTitle(data.title.trim());
        }
        setIsLoading(false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  });

  const proxySrc = currentUrl
    ? `/api/browser-proxy?url=${encodeURIComponent(currentUrl)}&r=${reloadNonce}`
    : null;

  return (
    <div className="fixed inset-0 z-[115] bg-[#e9eff6] text-slate-900 flex flex-col select-none">
      {/* Classic Wii U Glossy Sky-Blue & Pearl Top Browser Bar */}
      <header
        className="px-3 sm:px-5 py-2.5 border-b border-slate-300/80 flex flex-wrap items-center gap-2 shrink-0"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, #e4edf7 100%)',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
        }}
      >
        {/* Return to Wii U Menu */}
        <button
          type="button"
          onClick={() => {
            playWiiUSfx('back');
            onBack();
          }}
          className="h-9 px-3.5 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm hover:brightness-105 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Menüye Dön</span>
        </button>

        {/* Browser Navigation Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleGoBack}
            disabled={historyIdx < 0}
            aria-label="Geri"
            className="w-9 h-9 rounded-full bg-white border border-slate-300/90 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleGoForward}
            disabled={historyIdx >= history.length - 1}
            aria-label="İleri"
            className="w-9 h-9 rounded-full bg-white border border-slate-300/90 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (currentUrl) {
                setIsLoading(true);
                setReloadNonce((n) => n + 1);
              }
            }}
            disabled={!currentUrl}
            aria-label="Yenile"
            className="w-9 h-9 rounded-full bg-white border border-slate-300/90 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-600' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleGoHome}
            aria-label="Başlangıç Sayfası"
            className="w-9 h-9 rounded-full bg-white border border-slate-300/90 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Address / Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateTo(addressInput);
          }}
          className="flex-1 min-w-[200px] flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Globe className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Web adresi yaz veya DuckDuckGo'da ara (örn: tr.wikipedia.org)"
              className="w-full h-9 pl-10 pr-4 rounded-full bg-white border border-slate-300 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-sky-500 shadow-inner"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-4 rounded-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            Git
          </button>
        </form>

        <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 max-w-[200px] truncate">
          {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600 shrink-0" />}
          <span className="truncate font-medium">{pageTitle}</span>
        </div>
      </header>

      {/* Main Content Stage: Start Page OR Live Proxied Website iFrame */}
      <div className="flex-1 min-h-0 relative bg-white overflow-hidden">
        {!proxySrc ? (
          <div
            className="w-full h-full overflow-y-auto flex flex-col items-center justify-center p-6 sm:p-10"
            style={{
              background:
                'radial-gradient(ellipse at 50% 25%, #ffffff 0%, #eef4fb 65%, #dce6f2 100%)',
            }}
          >
            <div className="w-full max-w-3xl flex flex-col items-center gap-6">
              {/* Wii U Browser Header Badge */}
              <div className="flex flex-col items-center text-center gap-2">
                <div className="w-16 h-16 rounded-full bg-gradient-to-b from-[#38bdf8] via-[#2563eb] to-[#1e3a8a] flex items-center justify-center shadow-[0_12px_28px_rgba(37,99,235,0.28)] ring-4 ring-white">
                  <Globe className="w-9 h-9 text-white" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                  Wii U İnternet Tarayıcısı
                </h1>
                <p className="text-sm text-slate-500">
                  Yerleşik proxy sayesinde engellemeye takılmadan web sitelerinde gezinebilirsiniz.
                </p>
              </div>

              {/* Quick Search Box */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  navigateTo(startSearchInput);
                }}
                className="w-full max-w-xl flex items-center gap-2 bg-white p-1.5 rounded-full shadow-[0_10px_28px_rgba(15,23,42,0.08)] border border-slate-200"
              >
                <Search className="w-5 h-5 text-sky-600 ml-3 shrink-0" />
                <input
                  type="text"
                  value={startSearchInput}
                  onChange={(e) => setStartSearchInput(e.target.value)}
                  placeholder="Web'de ara veya bir site adresi yaz..."
                  className="flex-1 h-10 px-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
                <button
                  type="submit"
                  className="h-10 px-6 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-white text-sm font-bold cursor-pointer hover:brightness-105 transition-all whitespace-nowrap shrink-0"
                >
                  Ara
                </button>
              </form>

              {/* Speed Dial Bookmarks */}
              <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mt-2">
                {WIIU_BOOKMARKS.map((bm) => (
                  <button
                    key={bm.url}
                    type="button"
                    onClick={() => navigateTo(bm.url)}
                    className="group p-4 rounded-2xl bg-white/95 hover:bg-white border border-slate-200/90 shadow-sm hover:shadow-md text-left transition-all cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: bm.color }}
                        />
                        <span className="font-bold text-sm text-slate-800 truncate">
                          {bm.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 truncate">{bm.subtitle}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-600 shrink-0 mt-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <iframe
            key={`${currentUrl}-${reloadNonce}`}
            src={proxySrc}
            title={pageTitle}
            onLoad={() => setIsLoading(false)}
            className="w-full h-full border-0 bg-white"
            sandbox="allow-same-origin allow-scripts allow-forms"
          />
        )}
      </div>
    </div>
  );
};
