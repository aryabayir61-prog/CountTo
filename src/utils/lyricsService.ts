export interface LyricLine {
  timeSec: number | null;
  text: string;
  isInstrumental?: boolean;
}

export interface LyricsResult {
  trackId: string;
  found: boolean;
  synced: boolean;
  lines: LyricLine[];
}

const clientLyricsCache = new Map<string, Omit<LyricsResult, 'trackId'>>();

export function foldTrClient(str: string): string {
  return str
    .replace(/İ/g, 'i')
    .toLowerCase()
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[&/\\#,+()$~%.'":*?<>{}\[\]|\-_!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripNoiseClient(str: string): string {
  return str
    .replace(/\((?:feat|ft|with|featuring)[^)]*\)/gi, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s*-\s*(?:single|album|ep|remastered|radio edit|version).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeClient(str: string): string[] {
  const folded = foldTrClient(stripNoiseClient(str));
  if (!folded) return [];
  const raw = folded.split(' ').filter(Boolean);
  const filtered = raw.filter(
    (w) =>
      w.length >= 2 &&
      !['feat', 'ft', 'the', 'and', 've', 'ile', 'official', 'audio', 'video'].includes(w)
  );
  return filtered.length > 0 ? filtered : raw;
}

export function parseLrcClient(lrc: string): LyricLine[] {
  const rawEntries: LyricLine[] = [];
  const lines = lrc.split(/\r?\n/);
  const tagRegex = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  for (const rawLine of lines) {
    const matches = [...rawLine.matchAll(tagRegex)];
    if (matches.length === 0) continue;
    const text = rawLine.replace(tagRegex, '').trim();
    const isSymbolOnly = !text || /^[♪♫•.\-_\s]+$/.test(text);
    for (const m of matches) {
      const mins = parseInt(m[1], 10);
      const secs = parseInt(m[2], 10);
      const fracRaw = m[3] || '0';
      const frac = parseInt(fracRaw.padEnd(3, '0').slice(0, 3), 10) / 1000;
      rawEntries.push({
        timeSec: mins * 60 + secs + frac,
        text: isSymbolOnly ? '' : text,
        isInstrumental: isSymbolOnly,
      });
    }
  }
  rawEntries.sort((a, b) => (a.timeSec ?? 0) - (b.timeSec ?? 0));
  const out: LyricLine[] = [];
  for (const entry of rawEntries) {
    if (entry.isInstrumental) {
      if (out.length === 0 || out[out.length - 1].isInstrumental) continue;
      out.push(entry);
    } else {
      out.push(entry);
    }
  }
  while (out.length > 0 && out[out.length - 1].isInstrumental) {
    out.pop();
  }
  return out;
}

export async function fetchLyricsDirectFromLrclib(
  title: string,
  artist: string,
  durationSec: number,
  signal: AbortSignal
): Promise<Omit<LyricsResult, 'trackId'>> {
  const cleanTitle = stripNoiseClient(title);
  const primaryArtist = artist.split(/[,&]|feat\.?|ft\.?/i)[0]?.trim() || artist.trim();
  const candidates: any[] = [];

  const tryFetchJson = async (url: string) => {
    try {
      const res = await fetch(url, { signal });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  };

  const [exact, list] = await Promise.all([
    tryFetchJson(
      `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(primaryArtist)}${
        durationSec > 0 ? `&duration=${Math.round(durationSec)}` : ''
      }`
    ),
    tryFetchJson(
      `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(primaryArtist)}`
    ),
  ]);

  if (exact && !exact.statusCode) candidates.push(exact);
  if (Array.isArray(list)) candidates.push(...list.slice(0, 12));

  if (candidates.length === 0) {
    const broad = await tryFetchJson(
      `https://lrclib.net/api/search?q=${encodeURIComponent(`${cleanTitle} ${primaryArtist}`.trim())}`
    );
    if (Array.isArray(broad)) candidates.push(...broad.slice(0, 12));
  }

  const titleTokens = tokenizeClient(cleanTitle);
  const artistTokens = tokenizeClient(artist);
  let bestItem: any = null;
  let bestScore = -Infinity;

  for (const item of candidates) {
    if (!item || item.instrumental) continue;
    const itemHasSynced =
      typeof item.syncedLyrics === 'string' && item.syncedLyrics.trim().length > 20;
    if (!itemHasSynced) continue;

    const itemTrack = foldTrClient(stripNoiseClient(item.trackName || item.name || ''));
    const itemArtist = foldTrClient(item.artistName || '');
    if (titleTokens.length > 0) {
      const matchedT = titleTokens.filter((t) => itemTrack.includes(t)).length;
      if (matchedT / titleTokens.length < 0.65) continue;
    }
    if (artistTokens.length > 0) {
      const matchedA = artistTokens.filter((a) => itemArtist.includes(a)).length;
      if (matchedA === 0) continue;
    }

    let sc = 60;
    if (durationSec > 0) {
      if (typeof item.duration !== 'number' || item.duration <= 0) continue;
      const diff = Math.abs(item.duration - durationSec);
      if (diff > 5) continue;
      sc = 100 - diff * 10;
    }

    if (sc > bestScore) {
      bestScore = sc;
      bestItem = item;
    }
  }

  if (
    bestItem &&
    bestScore > 0 &&
    typeof bestItem.syncedLyrics === 'string' &&
    bestItem.syncedLyrics.trim()
  ) {
    const parsed = parseLrcClient(bestItem.syncedLyrics);
    const vocalLines = parsed.filter((l) => !l.isInstrumental && l.timeSec !== null);
    const maxTime = vocalLines.reduce((m, l) => Math.max(m, l.timeSec ?? 0), 0);
    const withinDuration = durationSec <= 0 || maxTime <= durationSec + 6;
    if (vocalLines.length >= 4 && withinDuration) {
      return { found: true, synced: true, lines: parsed };
    }
  }
  return { found: false, synced: false, lines: [] };
}

export async function fetchTrackLyrics(
  trackId: string,
  title: string,
  artist: string,
  durationSec: number,
  signal: AbortSignal
): Promise<LyricsResult> {
  const durationArg = Math.round(durationSec || 0);
  const cacheKey = foldTrClient(
    `${stripNoiseClient(title)}::${artist || ''}::${durationArg}`
  );

  const cached = clientLyricsCache.get(cacheKey);
  if (cached) {
    return { trackId, ...cached };
  }

  const params = new URLSearchParams({
    title,
    artist: artist || '',
    duration: String(durationArg),
  });

  let resolved: Omit<LyricsResult, 'trackId'> | null = null;

  try {
    const res = await fetch(`/api/lyrics?${params.toString()}`, { signal });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data && typeof data.found === 'boolean') {
        resolved = {
          found: Boolean(
            data.found &&
              data.synced &&
              Array.isArray(data.lines) &&
              data.lines.length > 0
          ),
          synced: Boolean(data.synced),
          lines: Array.isArray(data.lines) ? data.lines : [],
        };
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
  }

  if (!resolved) {
    resolved = await fetchLyricsDirectFromLrclib(
      title,
      artist || '',
      durationArg,
      signal
    );
  }

  const finalPayload: Omit<LyricsResult, 'trackId'> = resolved || {
    found: false,
    synced: false,
    lines: [],
  };
  clientLyricsCache.set(cacheKey, finalPayload);
  return { trackId, ...finalPayload };
}
