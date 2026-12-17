import express from 'express';
import path from 'path';
import http from 'http';
import https from 'https';
import zlib from 'zlib';
import net from 'net';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const cache = new Map<string, string>();

const seedTracks: Record<string, { videoId: string | null; audioUrl?: string | null }> = {
  // Hileli - Manifest & Ajda Pekkan (Studio Audio matching LRC sync)
  'hileli': { videoId: 'xl9mZmjLor8' },
  'hileli manifest': { videoId: 'xl9mZmjLor8' },
  'manifest hileli': { videoId: 'xl9mZmjLor8' },
  'hileli ajda pekkan': { videoId: 'xl9mZmjLor8' },
  'ajda pekkan hileli': { videoId: 'xl9mZmjLor8' },
  'hileli manifest ajda pekkan': { videoId: 'xl9mZmjLor8' },
  'manifest ajda pekkan hileli': { videoId: 'xl9mZmjLor8' },

  // Ajda Pekkan
  'ajda pekkan arada sirada': { videoId: 'chZHq2wUwOU' },
  'arada sirada ajda pekkan': { videoId: 'chZHq2wUwOU' },
  'arada sirada': { videoId: 'chZHq2wUwOU' },
  'ajda pekkan yakar gecerim': { videoId: 'Xpp_y2Os5Co' },
  'yakar gecerim ajda pekkan': { videoId: 'Xpp_y2Os5Co' },
  'yakar gecerim': { videoId: 'Xpp_y2Os5Co' },
  'ajda pekkan o benim dunyam': { videoId: 'aAPuhE7G58E' },
  'o benim dunyam ajda pekkan': { videoId: 'aAPuhE7G58E' },
  'ajda pekkan resim': { videoId: '6uCsExNeu88' },
  'resim ajda pekkan': { videoId: '6uCsExNeu88' },

  // Manifest
  'manifest tralala': { videoId: '501_AIycOw4' },
  'tralala manifest': { videoId: '501_AIycOw4' },
  'toz pembe manifest': { videoId: 'dJLat7mJm58' },
  'manifest toz pembe': { videoId: 'dJLat7mJm58' },

  // Popular Turkish & Global hits
  'askin olayim simge': { videoId: 'VREnTCTeS4k' },
  'simge askin olayim': { videoId: 'VREnTCTeS4k' },
  'antidepresan mert demir': { videoId: 'i6CSvLvSNZ4' },
  'mert demir antidepresan': { videoId: 'i6CSvLvSNZ4' },
  'antidepresan mert demir mabel matiz': { videoId: 'i6CSvLvSNZ4' },
  'atese dustum mert demir': { videoId: 'RQmXet6kZ-Y' },
  'mert demir atese dustum': { videoId: 'RQmXet6kZ-Y' },
  'sezen aksu vazgectim': { videoId: '83PXWOoucDU' },
  'vazgectim sezen aksu': { videoId: '83PXWOoucDU' },
  'tarkan kuzu kuzu': { videoId: 'NAHRpEqgcL4' },
  'kuzu kuzu tarkan': { videoId: 'NAHRpEqgcL4' },
  'tarkan simarik': { videoId: 'cpp69ghR1IM' },
  'simarik tarkan': { videoId: 'cpp69ghR1IM' },
  'ezhel geceler': { videoId: 'XokJGO8ALVs' },
  'geceler ezhel': { videoId: 'XokJGO8ALVs' },
  'birds of a feather billie eilish': { videoId: 'd5gf9dXbPi0' },
  'billie eilish birds of a feather': { videoId: 'd5gf9dXbPi0' },
  'runaway aurora': { videoId: 'mSIQ70Lfs-g' },
  'aurora runaway': { videoId: 'mSIQ70Lfs-g' },
  'as it was harry styles': { videoId: 'V1Z586zoeeE' },
  'harry styles as it was': { videoId: 'V1Z586zoeeE' },
  'taylor swift cruel summer': { videoId: 'ic8j13piAhQ' },
  'cruel summer taylor swift': { videoId: 'ic8j13piAhQ' },
  'the weeknd blinding lights': { videoId: 'fHI8X4OXluQ' },
  'blinding lights the weeknd': { videoId: 'fHI8X4OXluQ' },
  'starboy the weeknd': { videoId: '34Na4j8AVgA' },
  'the weeknd starboy': { videoId: '34Na4j8AVgA' },
  'fascist cerpow': { videoId: 'KR7QDK4saas' },
  'cerpow fascist': { videoId: 'KR7QDK4saas' },
};

function foldTurkish(str: string): string {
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

function stripTrackNoise(str: string): string {
  return str
    .replace(/\((?:feat|ft|with|featuring)[^)]*\)/gi, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s*-\s*(?:single|album|ep|remastered|radio edit|version).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeSignificant(str: string): string[] {
  const folded = foldTurkish(stripTrackNoise(str));
  if (!folded) return [];
  const raw = folded.split(' ').filter(Boolean);
  const filtered = raw.filter(
    (w) => w.length >= 2 && !['feat', 'ft', 'the', 'and', 've', 'ile', 'official', 'audio', 'video'].includes(w)
  );
  return filtered.length > 0 ? filtered : raw;
}

function parseLengthToSeconds(lengthText?: string): number {
  if (!lengthText) return 0;
  const parts = lengthText.trim().split(':').map((n) => parseInt(n, 10));
  if (parts.some((n) => isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function extractYtInitialData(html: string): any | null {
  const markers = ['var ytInitialData = ', 'window["ytInitialData"] = '];
  for (const marker of markers) {
    const idx = html.indexOf(marker);
    if (idx === -1) continue;
    const startBrace = html.indexOf('{', idx + marker.length);
    if (startBrace === -1) continue;

    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = startBrace; i < html.length; i++) {
      const ch = html[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\' && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(startBrace, i + 1));
          } catch {
            break;
          }
        }
      }
    }
  }
  return null;
}

interface YouTubeCandidate {
  videoId: string;
  title: string;
  channel: string;
  lengthSec: number;
}

function collectYouTubeCandidates(root: any): YouTubeCandidate[] {
  const candidates: YouTubeCandidate[] = [];
  const seen = new Set<string>();

  function walk(node: any) {
    if (!node || typeof node !== 'object') return;
    if (node.adSlotRenderer || node.promotedSparklesWebRenderer || node.searchPyvRenderer) {
      return;
    }
    if (node.videoRenderer && typeof node.videoRenderer.videoId === 'string') {
      const vr = node.videoRenderer;
      const vid = vr.videoId;
      if (/^[a-zA-Z0-9_-]{11}$/.test(vid) && !seen.has(vid)) {
        seen.add(vid);
        const title =
          vr.title?.runs?.map((r: any) => r.text).join('') ||
          vr.title?.simpleText ||
          '';
        const channel =
          vr.ownerText?.runs?.map((r: any) => r.text).join('') ||
          vr.longBylineText?.runs?.map((r: any) => r.text).join('') ||
          '';
        const lengthText = vr.lengthText?.simpleText || '';
        const lengthSec = parseLengthToSeconds(lengthText);
        if (title) {
          candidates.push({ videoId: vid, title, channel, lengthSec });
        }
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else {
      for (const key of Object.keys(node)) walk(node[key]);
    }
  }

  walk(root);
  return candidates;
}

function scoreYouTubeCandidate(
  candidate: YouTubeCandidate,
  targetTitle: string,
  targetArtist: string,
  rawQuery: string,
  targetDurationSec: number = 0
): number {
  const candTitle = foldTurkish(candidate.title);
  const candChannel = foldTurkish(candidate.channel);
  const candCombined = `${candTitle} ${candChannel}`;
  const reqCombined = foldTurkish(`${targetTitle} ${targetArtist} ${rawQuery}`);

  // Filter Shorts / livestreams / ultra-long mixes unless requested
  if (candidate.lengthSec === 0) return -100; // Live stream or non-standard
  if (candidate.lengthSec < 45) return -100; // Shorts / snippets
  if (candidate.lengthSec > 720 && !reqCombined.includes('mix') && !reqCombined.includes('konser')) {
    return -60;
  }

  let score = 0;

  const titleTokens = tokenizeSignificant(targetTitle || rawQuery);
  const artistTokens = tokenizeSignificant(targetArtist);

  if (titleTokens.length > 0) {
    const matchedTitle = titleTokens.filter((t) => candTitle.includes(t)).length;
    const titleRatio = matchedTitle / titleTokens.length;
    if (titleRatio === 0) return -100;
    if (titleRatio < 0.5) score -= 30;
    else score += titleRatio * 45;

    const cleanTitleFolded = foldTurkish(stripTrackNoise(targetTitle || rawQuery));
    if (cleanTitleFolded && candTitle.includes(cleanTitleFolded)) {
      score += 20;
    }
  }

  if (artistTokens.length > 0) {
    const matchedArtist = artistTokens.filter((a) => candCombined.includes(a)).length;
    const artistRatio = matchedArtist / artistTokens.length;
    if (artistRatio === 0) {
      // Wrong artist for a song name -> strongly reject!
      return -80;
    }
    score += artistRatio * 35;

    // Extra boost if channel itself is the artist / Topic / VEVO
    const channelArtistMatch = artistTokens.some((a) => candChannel.includes(a));
    if (channelArtistMatch) score += 16;
  }

  // Strongly lock to studio master duration when catalog duration is known (avoids MV intros)
  let durDiff = 0;
  if (targetDurationSec > 30 && candidate.lengthSec > 0) {
    durDiff = Math.abs(candidate.lengthSec - targetDurationSec);
    if (durDiff <= 3) score += 42;
    else if (durDiff <= 6) score += 22;
    else if (durDiff <= 10) score += 4;
    else if (durDiff <= 20) score -= 34;
    else score -= 75;
  }

  // Prefer studio audio / Topic / Lyric videos (exact sync without 20s music-video skit intros)
  const isAudioMaster =
    candTitle.includes('official audio') ||
    candTitle.includes('(audio)') ||
    candChannel.includes('topic') ||
    candTitle.includes('official lyric') ||
    candTitle.includes('lyrics') ||
    candTitle.includes('sarki sozleri');

  const isMusicVideo =
    candTitle.includes('official music video') ||
    candTitle.includes('music video') ||
    candTitle.includes('official video');

  if (isAudioMaster) {
    score += 26;
  } else if (isMusicVideo) {
    if (targetDurationSec > 30 && durDiff > 4) {
      score -= 18;
    } else if (targetDurationSec === 0) {
      score -= 10;
    }
  } else if (
    candChannel.includes('vevo') ||
    candChannel.includes('netd muzik') ||
    candChannel.includes('dmc')
  ) {
    score += 6;
  }

  // Penalize covers, karaoke, remixes, slowed/reverb, reactions, live unless user asked for them
  const unwantedTags = [
    'cover',
    'karaoke',
    'reaction',
    'tepki',
    'slowed',
    'reverb',
    '8d',
    'nightcore',
    'instrumental',
    'enstrumantal',
    'remix',
    'parody',
    'parodi',
    'tutorial',
    'piano',
    'teaser',
    'fragman',
    'live',
    'canli',
    'akustik',
    'acoustic',
  ];
  for (const tag of unwantedTags) {
    if (candTitle.includes(tag) && !reqCombined.includes(tag)) {
      score -= 28;
    }
  }

  return score;
}

function fetchYouTubeSearchCandidates(query: string): Promise<YouTubeCandidate[]> {
  return new Promise((resolve) => {
    const req = https.get(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      },
      (res) => {
        let html = '';
        res.on('data', (c) => (html += c));
        res.on('end', () => {
          const initialData = extractYtInitialData(html);
          if (!initialData) {
            resolve([]);
            return;
          }
          resolve(collectYouTubeCandidates(initialData));
        });
      }
    );

    req.on('error', () => resolve([]));
    req.setTimeout(5000, () => {
      req.destroy();
      resolve([]);
    });
  });
}

async function searchYouTubeQuery(
  query: string,
  targetTitle: string,
  targetArtist: string,
  targetDurationSec: number = 0
): Promise<string | null> {
  const candidates = await fetchYouTubeSearchCandidates(query);
  if (candidates.length === 0) return null;

  let bestId: string | null = null;
  let bestScore = -Infinity;
  for (const cand of candidates.slice(0, 14)) {
    const sc = scoreYouTubeCandidate(cand, targetTitle, targetArtist, query, targetDurationSec);
    if (sc > bestScore) {
      bestScore = sc;
      bestId = cand.videoId;
    }
  }
  return bestScore >= 25 ? bestId : null;
}

function fetchItunesFromCountry(query: string, country: string): Promise<any[]> {
  return new Promise((resolve) => {
    const req = https.get(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=6&country=${country}`,
      (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => {
          try {
            const data = JSON.parse(body);
            resolve(Array.isArray(data.results) ? data.results : []);
          } catch {
            resolve([]);
          }
        });
      }
    );
    req.on('error', () => resolve([]));
    req.setTimeout(3500, () => {
      req.destroy();
      resolve([]);
    });
  });
}

async function fetchItunesAudio(
  query: string,
  targetTitle: string,
  targetArtist: string
): Promise<string | null> {
  let results = await fetchItunesFromCountry(query, 'tr');
  if (results.length === 0) {
    results = await fetchItunesFromCountry(query, 'us');
  }
  if (results.length === 0) return null;

  const titleTokens = tokenizeSignificant(targetTitle || query);
  const artistTokens = tokenizeSignificant(targetArtist);

  let bestUrl: string | null = null;
  let bestScore = -Infinity;

  for (const r of results) {
    if (!r?.previewUrl) continue;
    const tName = foldTurkish(r.trackName || '');
    const aName = foldTurkish(r.artistName || '');
    let score = 0;

    if (titleTokens.length > 0) {
      const matched = titleTokens.filter((t) => tName.includes(t)).length;
      const ratio = matched / titleTokens.length;
      if (ratio < 0.5) continue;
      score += ratio * 50;
    }

    if (artistTokens.length > 0) {
      const matchedA = artistTokens.filter((a) => aName.includes(a)).length;
      if (matchedA === 0) continue;
      score += (matchedA / artistTokens.length) * 40;
    }

    if (score > bestScore) {
      bestScore = score;
      bestUrl = r.previewUrl;
    }
  }

  return bestUrl;
}

const memoryCache = new Map<string, { videoId: string | null; audioUrl?: string | null }>();

function normalizeQuery(q: string): string {
  return foldTurkish(q);
}

async function resolveYouTubeId(
  query: string,
  title: string = '',
  artist: string = '',
  durationSec: number = 0
): Promise<{ videoId: string | null; audioUrl?: string | null }> {
  const cleanTitle = stripTrackNoise(title);
  const cleanArtist = artist.trim();
  const primaryQuery = cleanTitle && cleanArtist ? `${cleanTitle} ${cleanArtist}` : query;
  const cacheKey = normalizeQuery(`${primaryQuery}::${cleanTitle}::${cleanArtist}::${Math.round(durationSec || 0)}`);
  const seedKey = normalizeQuery(primaryQuery);
  const rawSeedKey = normalizeQuery(query);

  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey)!;
  }

  if (seedTracks[seedKey]) {
    return seedTracks[seedKey];
  }
  if (seedTracks[rawSeedKey]) {
    return seedTracks[rawSeedKey];
  }

  // 1. Search official audio + general results in parallel so studio audio/Topic always competes against MVs
  const [audioCandidates, generalCandidates] = await Promise.all([
    fetchYouTubeSearchCandidates(`${primaryQuery} official audio`),
    fetchYouTubeSearchCandidates(primaryQuery),
  ]);

  const seenIds = new Set<string>();
  const combined: YouTubeCandidate[] = [];
  for (const c of [...audioCandidates.slice(0, 12), ...generalCandidates.slice(0, 12)]) {
    if (!seenIds.has(c.videoId)) {
      seenIds.add(c.videoId);
      combined.push(c);
    }
  }

  let videoId: string | null = null;
  let bestScore = -Infinity;
  for (const cand of combined) {
    const sc = scoreYouTubeCandidate(cand, cleanTitle || query, cleanArtist, primaryQuery, durationSec);
    if (sc > bestScore) {
      bestScore = sc;
      videoId = cand.videoId;
    }
  }
  if (bestScore < 25) {
    videoId = null;
  }

  if (!videoId && cleanTitle && cleanArtist && primaryQuery !== query) {
    videoId = await searchYouTubeQuery(query, cleanTitle, cleanArtist, durationSec);
  }

  // 2. Fetch verified iTunes audio fallback
  let audioUrl: string | null = null;
  try {
    audioUrl = await fetchItunesAudio(primaryQuery, cleanTitle || query, cleanArtist);
  } catch {}

  const result = { videoId: videoId || null, audioUrl: audioUrl || null };
  if (videoId || audioUrl) {
    memoryCache.set(cacheKey, result);
  }

  return result;
}

// API to resolve any song to a YouTube videoId and audio stream
app.get('/api/resolve-track', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const title = typeof req.query.title === 'string' ? req.query.title.trim() : '';
  const artist = typeof req.query.artist === 'string' ? req.query.artist.trim() : '';
  const durationSec = Number(req.query.duration) || 0;
  if (!q && !title) {
    return res.status(400).json({ error: 'Query required' });
  }

  try {
    const result = await resolveYouTubeId(q || `${title} ${artist}`.trim(), title, artist, durationSec);
    return res.json(result);
  } catch {
    return res.json({ videoId: null, audioUrl: null });
  }
});

interface LyricLinePayload {
  timeSec: number | null;
  text: string;
  isInstrumental?: boolean;
}

interface LyricsResponsePayload {
  found: boolean;
  synced: boolean;
  lines: LyricLinePayload[];
}

const lyricsCache = new Map<string, LyricsResponsePayload>();

function fetchJsonHttps(url: string, timeoutMs = 4500): Promise<any | null> {
  return new Promise((resolve) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'CountToMusic/1.0 (https://countto.app)',
          'Accept': 'application/json',
        },
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 400) {
          res.resume();
          resolve(null);
          return;
        }
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch {
            resolve(null);
          }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(null);
    });
  });
}

function parseLrcLyrics(lrc: string): LyricLinePayload[] {
  const rawEntries: LyricLinePayload[] = [];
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
      const timeSec = mins * 60 + secs + frac;
      rawEntries.push({
        timeSec,
        text: isSymbolOnly ? '' : text,
        isInstrumental: isSymbolOnly,
      });
    }
  }

  rawEntries.sort((a, b) => (a.timeSec ?? 0) - (b.timeSec ?? 0));

  // Collapse consecutive instrumental breaks and strip trailing breaks
  const out: LyricLinePayload[] = [];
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

function parsePlainLyrics(plain: string): LyricLinePayload[] {
  return plain
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('['))
    .map((text) => ({ timeSec: null, text }));
}

function scoreLyricsCandidate(
  item: any,
  targetTitle: string,
  targetArtist: string,
  durationSec: number
): number {
  if (!item || item.instrumental) return -100;
  const hasSynced = typeof item.syncedLyrics === 'string' && item.syncedLyrics.trim().length > 20;
  if (!hasSynced) return -100;

  const itemTrack = foldTurkish(stripTrackNoise(item.trackName || item.name || ''));
  const itemArtist = foldTurkish(item.artistName || '');
  const titleTokens = tokenizeSignificant(targetTitle);
  const artistTokens = tokenizeSignificant(targetArtist);

  if (titleTokens.length > 0) {
    const matchedTitle = titleTokens.filter((t) => itemTrack.includes(t)).length;
    if (matchedTitle / titleTokens.length < 0.65) return -100;
  }
  if (artistTokens.length > 0) {
    const matchedArtist = artistTokens.filter((a) => itemArtist.includes(a)).length;
    if (matchedArtist === 0) return -100;
  }

  // Strict video-duration certainty gate: synced LRC MUST match actual playing video within ±5 seconds
  if (durationSec > 0) {
    if (typeof item.duration !== 'number' || item.duration <= 0) return -100;
    const diff = Math.abs(item.duration - durationSec);
    if (diff > 5) return -100;
    return 100 - diff * 10;
  }

  return 60;
}

async function resolveTrackLyrics(
  title: string,
  artist: string,
  durationSec: number
): Promise<LyricsResponsePayload> {
  const cleanTitle = stripTrackNoise(title);
  const primaryArtist = artist.split(/[,&]|feat\.?|ft\.?/i)[0]?.trim() || artist.trim();
  const cacheKey = normalizeQuery(`${cleanTitle}::${artist}::${Math.round(durationSec || 0)}`);
  if (lyricsCache.has(cacheKey)) {
    return lyricsCache.get(cacheKey)!;
  }

  const candidates: any[] = [];

  // 1. Always search list so we can match exact duration against all available versions (Studio vs MV)
  const [exact, list] = await Promise.all([
    fetchJsonHttps(
      `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(primaryArtist)}${
        durationSec > 0 ? `&duration=${Math.round(durationSec)}` : ''
      }`
    ),
    fetchJsonHttps(
      `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(primaryArtist)}`
    ),
  ]);

  if (exact && !exact.statusCode) {
    candidates.push(exact);
  }
  if (Array.isArray(list)) {
    candidates.push(...list.slice(0, 12));
  }

  if (candidates.length === 0) {
    const broadUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(`${cleanTitle} ${primaryArtist}`.trim())}`;
    const broadList = await fetchJsonHttps(broadUrl);
    if (Array.isArray(broadList)) {
      candidates.push(...broadList.slice(0, 12));
    }
  }

  let bestItem: any = null;
  let bestScore = -Infinity;
  for (const item of candidates) {
    const sc = scoreLyricsCandidate(item, cleanTitle, artist, durationSec);
    if (sc > bestScore) {
      bestScore = sc;
      bestItem = item;
    }
  }

  let payload: LyricsResponsePayload = { found: false, synced: false, lines: [] };
  if (bestItem && bestScore > 0 && typeof bestItem.syncedLyrics === 'string' && bestItem.syncedLyrics.trim()) {
    const parsed = parseLrcLyrics(bestItem.syncedLyrics);
    const vocalLines = parsed.filter((l) => !l.isInstrumental && l.timeSec !== null);
    const maxTime = vocalLines.reduce((m, l) => Math.max(m, l.timeSec ?? 0), 0);
    const withinDuration = durationSec <= 0 || maxTime <= durationSec + 6;
    if (vocalLines.length >= 4 && withinDuration) {
      payload = { found: true, synced: true, lines: parsed };
    }
  }

  lyricsCache.set(cacheKey, payload);
  return payload;
}

// API to automatically fetch synced/plain lyrics for CountTo Music Sing
app.get('/api/lyrics', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const title = typeof req.query.title === 'string' ? req.query.title.trim() : '';
  const artist = typeof req.query.artist === 'string' ? req.query.artist.trim() : '';
  const durationSec = Number(req.query.duration) || 0;

  if (!title) {
    return res.json({ found: false, synced: false, lines: [] });
  }

  try {
    const result = await resolveTrackLyrics(title, artist, durationSec);
    return res.json(result);
  } catch {
    return res.json({ found: false, synced: false, lines: [] });
  }
});

interface GifResultItem {
  id: string;
  url: string;
  previewUrl: string;
  title: string;
}

const gifsCache = new Map<string, { ts: number; gifs: GifResultItem[] }>();

function toTenorSlug(query: string): string {
  return query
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
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function fetchHtmlPage(url: string, timeoutMs = 5500): Promise<string | null> {
  return new Promise((resolve) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
          Accept: 'text/html,application/xhtml+xml',
        },
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const nextUrl = res.headers.location.startsWith('http')
            ? res.headers.location
            : `https://tenor.com${res.headers.location}`;
          fetchHtmlPage(nextUrl, timeoutMs).then(resolve);
          return;
        }
        if (res.statusCode && res.statusCode >= 400) {
          res.resume();
          resolve(null);
          return;
        }
        let body = '';
        res.on('data', (c) => {
          body += c;
        });
        res.on('end', () => resolve(body));
      }
    );
    req.on('error', () => resolve(null));
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(null);
    });
  });
}

function extractTenorGifs(html: string, limit: number): GifResultItem[] {
  const regex = /https:\/\/media\.tenor\.com\/([A-Za-z0-9_-]+)\/([^"'\s<>\\]+)\.gif/g;
  const seen = new Set<string>();
  const list: GifResultItem[] = [];
  for (const match of html.matchAll(regex)) {
    const fullUrl = match[0];
    const key = match[1].slice(0, 11) || fullUrl;
    if (seen.has(key)) continue;
    seen.add(key);
    const title = match[2].replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 48);
    list.push({
      id: key,
      url: fullUrl,
      previewUrl: fullUrl,
      title: title || 'Animasyonlu GIF',
    });
    if (list.length >= limit) break;
  }
  return list;
}

app.get('/api/gifs', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const limitRaw = Number(req.query.limit) || 18;
  const limit = Math.max(4, Math.min(30, limitRaw));
  const slug = toTenorSlug(q);
  const cacheKey = `${slug || '__trending__'}::${limit}`;
  const cached = gifsCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < 10 * 60 * 1000) {
    return res.json({ gifs: cached.gifs });
  }

  try {
    const html = await fetchHtmlPage(slug ? `https://tenor.com/search/${slug}-gifs` : 'https://tenor.com/');
    let gifs = html ? extractTenorGifs(html, limit) : [];
    if (gifs.length === 0 && slug) {
      const trending = await fetchHtmlPage('https://tenor.com/');
      if (trending) gifs = extractTenorGifs(trending, limit);
    }
    if (gifs.length > 0) {
      if (gifsCache.size > 80) {
        const firstKey = gifsCache.keys().next().value;
        if (firstKey) gifsCache.delete(firstKey);
      }
      gifsCache.set(cacheKey, { ts: Date.now(), gifs });
    }
    return res.json({ gifs });
  } catch {
    return res.json({ gifs: [] });
  }
});

// ==================== WII U YOUTUBE SEARCH API ====================
interface YouTubeSearchVideo {
  videoId: string;
  title: string;
  channel: string;
  durationText: string;
  thumbnail: string;
}

function collectYouTubeSearchVideos(root: any): YouTubeSearchVideo[] {
  const results: YouTubeSearchVideo[] = [];
  const seen = new Set<string>();

  function walk(node: any) {
    if (!node || typeof node !== 'object' || results.length >= 20) return;
    if (node.adSlotRenderer || node.promotedSparklesWebRenderer || node.searchPyvRenderer) {
      return;
    }
    if (node.videoRenderer && typeof node.videoRenderer.videoId === 'string') {
      const vr = node.videoRenderer;
      const vid = vr.videoId;
      if (/^[a-zA-Z0-9_-]{11}$/.test(vid) && !seen.has(vid)) {
        seen.add(vid);
        const title =
          vr.title?.runs?.map((r: any) => r.text).join('') ||
          vr.title?.simpleText ||
          '';
        const channel =
          vr.ownerText?.runs?.map((r: any) => r.text).join('') ||
          vr.longBylineText?.runs?.map((r: any) => r.text).join('') ||
          'YouTube';
        const durationText = vr.lengthText?.simpleText || 'Canlı / Video';
        if (title) {
          results.push({
            videoId: vid,
            title,
            channel,
            durationText,
            thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          });
        }
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else {
      for (const key of Object.keys(node)) walk(node[key]);
    }
  }

  walk(root);
  return results;
}

app.get('/api/youtube-search', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const rawQ = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const query = rawQ || 'Wii U music playlist gaming';

  try {
    const html = await new Promise<string | null>((resolve) => {
      const request = https.get(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
        },
        (ytRes) => {
          let body = '';
          ytRes.on('data', (c) => (body += c));
          ytRes.on('end', () => resolve(body));
        }
      );
      request.on('error', () => resolve(null));
      request.setTimeout(5500, () => {
        request.destroy();
        resolve(null);
      });
    });

    if (!html) {
      return res.json({ videos: [] });
    }
    const initialData = extractYtInitialData(html);
    if (!initialData) {
      return res.json({ videos: [] });
    }
    return res.json({ videos: collectYouTubeSearchVideos(initialData) });
  } catch {
    return res.json({ videos: [] });
  }
});

// ==================== WII U INTERNET BROWSER PROXY ====================
function isPrivateOrBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === '0.0.0.0' ||
    lower === '::1'
  ) {
    return true;
  }

  const ipVersion = net.isIP(lower);
  if (ipVersion === 4) {
    const parts = lower.split('.').map((n) => parseInt(n, 10));
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  } else if (ipVersion === 6) {
    if (lower.startsWith('fe80') || lower.startsWith('fc') || lower.startsWith('fd') || lower === '::1') {
      return true;
    }
  }
  return false;
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fetchProxyTarget(
  targetUrl: string,
  redirectsLeft = 5
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer; finalUrl: string }> {
  return new Promise((resolve, reject) => {
    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      reject(new Error('Geçersiz URL'));
      return;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      reject(new Error('Yalnızca HTTP ve HTTPS adresleri desteklenir'));
      return;
    }
    if (isPrivateOrBlockedHost(parsed.hostname)) {
      reject(new Error('Yerel ağ adreslerine erişim engellendi'));
      return;
    }

    const client = parsed.protocol === 'https:' ? https : http;
    const req = client.get(
      parsed.toString(),
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
          'Accept-Encoding': 'gzip, deflate, br',
        },
      },
      (resp) => {
        const status = resp.statusCode || 200;
        if (status >= 300 && status < 400 && resp.headers.location && redirectsLeft > 0) {
          resp.resume();
          try {
            const nextUrl = new URL(resp.headers.location, parsed.toString()).toString();
            fetchProxyTarget(nextUrl, redirectsLeft - 1).then(resolve).catch(reject);
          } catch {
            reject(new Error('Yönlendirme adresi geçersiz'));
          }
          return;
        }

        const chunks: Buffer[] = [];
        let totalLen = 0;
        const MAX_BYTES = 6 * 1024 * 1024;
        resp.on('data', (chunk: Buffer) => {
          totalLen += chunk.length;
          if (totalLen <= MAX_BYTES) {
            chunks.push(chunk);
          }
        });
        resp.on('end', () => {
          const rawBuffer = Buffer.concat(chunks);
          const encoding = (resp.headers['content-encoding'] || '').toLowerCase();

          const finish = (err: Error | null, decoded?: Buffer) => {
            resolve({
              status,
              headers: resp.headers,
              body: !err && decoded ? decoded : rawBuffer,
              finalUrl: parsed.toString(),
            });
          };

          if (encoding === 'gzip') {
            zlib.gunzip(rawBuffer, finish);
          } else if (encoding === 'deflate') {
            zlib.inflate(rawBuffer, finish);
          } else if (encoding === 'br') {
            zlib.brotliDecompress(rawBuffer, finish);
          } else {
            resolve({
              status,
              headers: resp.headers,
              body: rawBuffer,
              finalUrl: parsed.toString(),
            });
          }
        });
      }
    );

    req.on('error', (err) => reject(err));
    req.setTimeout(9000, () => {
      req.destroy();
      reject(new Error('Bağlantı zaman aşımına uğradı'));
    });
  });
}

function buildWiiUBrowserFallbackHtml(targetUrl: string, reason: string): string {
  const safeUrl = escapeHtmlAttr(targetUrl);
  const safeReason = escapeHtmlAttr(reason);
  let domain = targetUrl;
  try {
    domain = new URL(targetUrl).hostname;
  } catch {
    // keep raw
  }
  const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(domain)}`;
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <title>Wii U Tarayıcı — Sayfa Bilgisi</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: linear-gradient(180deg, #f3f7fb 0%, #e4ecf5 100%);
      color: #1e293b;
      padding: 24px;
      box-sizing: border-box;
    }
    .card {
      max-width: 520px;
      width: 100%;
      background: #ffffff;
      border-radius: 22px;
      padding: 28px;
      box-shadow: 0 18px 42px rgba(15, 23, 42, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.25);
    }
    h1 { margin: 0 0 10px; font-size: 20px; color: #0f172a; }
    p { margin: 0 0 14px; font-size: 14px; line-height: 1.55; color: #475569; word-break: break-word; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
    button {
      border: none;
      border-radius: 999px;
      padding: 10px 18px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .primary { background: linear-gradient(180deg, #22b8f0, #0284c7); color: #fff; }
    .secondary { background: #f1f5f9; color: #334155; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Bu site doğrudan proxy isteğini kısıtladı</h1>
    <p><strong>Hedef:</strong> ${safeUrl}</p>
    <p>${safeReason}</p>
    <div class="actions">
      <button class="primary" onclick="window.parent.postMessage({type:'wiiu-browser-navigate',url:'${escapeHtmlAttr(searchUrl)}'},'*')">DuckDuckGo'da Ara</button>
      <button class="secondary" onclick="window.parent.postMessage({type:'wiiu-browser-navigate',url:'https://tr.wikipedia.org/wiki/Anasayfa'},'*')">Wikipedia'yı Aç</button>
    </div>
  </div>
</body>
</html>`;
}

function rewriteHtmlForWiiUBrowser(html: string, finalUrl: string): string {
  const safeBase = escapeHtmlAttr(finalUrl);
  const safeUrlJson = JSON.stringify(finalUrl);

  let cleaned = html
    .replace(/<meta[^>]+http-equiv=["']?(?:Content-Security-Policy|X-Frame-Options)["']?[^>]*>/gi, '')
    .replace(/\starget=["']?(?:_top|_parent|_blank)["']?/gi, '');

  const injectedBridge = `
<script>
(function(){
  var CURRENT_URL = ${safeUrlJson};
  function notifyMeta(){
    try {
      window.parent.postMessage({
        type: 'wiiu-browser-meta',
        url: CURRENT_URL,
        title: document.title || CURRENT_URL
      }, '*');
    } catch(e){}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', notifyMeta);
  } else {
    notifyMeta();
  }
  window.addEventListener('load', notifyMeta);

  document.addEventListener('click', function(e){
    var target = e.target;
    while (target && target.tagName !== 'A') {
      target = target.parentElement;
    }
    if (!target) return;
    var rawHref = target.getAttribute('href');
    if (!rawHref || rawHref.charAt(0) === '#' || rawHref.toLowerCase().indexOf('javascript:') === 0) {
      return;
    }
    try {
      var resolved = new URL(rawHref, CURRENT_URL).toString();
      if (resolved.indexOf('http://') === 0 || resolved.indexOf('https://') === 0) {
        e.preventDefault();
        e.stopPropagation();
        window.parent.postMessage({ type: 'wiiu-browser-navigate', url: resolved }, '*');
      }
    } catch(err){}
  }, true);

  document.addEventListener('submit', function(e){
    var form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    var method = (form.getAttribute('method') || 'GET').toUpperCase();
    if (method !== 'GET') return;
    try {
      var action = form.getAttribute('action') || CURRENT_URL;
      var targetUrl = new URL(action, CURRENT_URL);
      var fd = new FormData(form);
      fd.forEach(function(val, key){
        if (typeof val === 'string') {
          targetUrl.searchParams.set(key, val);
        }
      });
      e.preventDefault();
      window.parent.postMessage({ type: 'wiiu-browser-navigate', url: targetUrl.toString() }, '*');
    } catch(err){}
  }, true);
})();
</script>`;

  if (/<head[^>]*>/i.test(cleaned)) {
    cleaned = cleaned.replace(/<head([^>]*)>/i, `<head$1><base href="${safeBase}" />`);
  } else {
    cleaned = `<head><base href="${safeBase}" /></head>${cleaned}`;
  }

  if (/<\/body>/i.test(cleaned)) {
    cleaned = cleaned.replace(/<\/body>/i, `${injectedBridge}</body>`);
  } else {
    cleaned = `${cleaned}${injectedBridge}`;
  }

  return cleaned;
}

app.get('/api/browser-proxy', async (req, res) => {
  res.removeHeader('X-Frame-Options');
  res.removeHeader('Content-Security-Policy');
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';

  if (!rawUrl) {
    return res
      .status(200)
      .type('html')
      .send(buildWiiUBrowserFallbackHtml('https://tr.wikipedia.org', 'Adres belirtilmedi.'));
  }

  try {
    const { status, headers, body, finalUrl } = await fetchProxyTarget(rawUrl);
    const contentType = String(headers['content-type'] || 'text/html; charset=utf-8');

    if (status === 403 || status === 429) {
      return res
        .status(200)
        .type('html')
        .send(
          buildWiiUBrowserFallbackHtml(
            finalUrl,
            `Site bot/iframe koruması nedeniyle HTTP ${status} döndürdü.`
          )
        );
    }

    if (contentType.toLowerCase().includes('text/html') || contentType.toLowerCase().includes('application/xhtml')) {
      const htmlText = body.toString('utf8');
      const rewritten = rewriteHtmlForWiiUBrowser(htmlText, finalUrl);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(rewritten);
    }

    res.setHeader('Content-Type', contentType);
    return res.status(status).send(body);
  } catch (err: any) {
    return res
      .status(200)
      .type('html')
      .send(
        buildWiiUBrowserFallbackHtml(
          rawUrl,
          err?.message || 'Siteye şu anda ulaşılamadı.'
        )
      );
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve('dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer();
