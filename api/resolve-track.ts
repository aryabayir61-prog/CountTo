import https from 'https';

interface ResolvedTrack {
  videoId: string | null;
  audioUrl?: string | null;
}

const cache = new Map<string, ResolvedTrack>();

const seedTracks: Record<string, ResolvedTrack> = {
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

  if (candidate.lengthSec === 0) return -100;
  if (candidate.lengthSec < 45) return -100;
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
    if (artistRatio === 0) return -80;
    score += artistRatio * 35;

    const channelArtistMatch = artistTokens.some((a) => candChannel.includes(a));
    if (channelArtistMatch) score += 16;
  }

  let durDiff = 0;
  if (targetDurationSec > 30 && candidate.lengthSec > 0) {
    durDiff = Math.abs(candidate.lengthSec - targetDurationSec);
    if (durDiff <= 3) score += 42;
    else if (durDiff <= 6) score += 22;
    else if (durDiff <= 10) score += 4;
    else if (durDiff <= 20) score -= 34;
    else score -= 75;
  }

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

async function resolveTrack(
  query: string,
  title: string = '',
  artist: string = '',
  durationSec: number = 0
): Promise<ResolvedTrack> {
  const cleanTitle = stripTrackNoise(title);
  const cleanArtist = artist.trim();
  const primaryQuery = cleanTitle && cleanArtist ? `${cleanTitle} ${cleanArtist}` : query;
  const cacheKey = foldTurkish(`${primaryQuery}::${cleanTitle}::${cleanArtist}::${Math.round(durationSec || 0)}`);
  const seedKey = foldTurkish(primaryQuery);
  const rawSeedKey = foldTurkish(query);

  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)!;
  }
  if (seedTracks[seedKey]) {
    return seedTracks[seedKey];
  }
  if (seedTracks[rawSeedKey]) {
    return seedTracks[rawSeedKey];
  }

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

  let audioUrl: string | null = null;
  try {
    audioUrl = await fetchItunesAudio(primaryQuery, cleanTitle || query, cleanArtist);
  } catch {}

  const result: ResolvedTrack = { videoId: videoId || null, audioUrl: audioUrl || null };
  if (videoId || audioUrl) {
    cache.set(cacheKey, result);
  }

  return result;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const q = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
  const title = typeof req.query?.title === 'string' ? req.query.title.trim() : '';
  const artist = typeof req.query?.artist === 'string' ? req.query.artist.trim() : '';
  const durationSec = Number(req.query?.duration) || 0;
  if (!q && !title) {
    return res.status(400).json({ error: 'Query required' });
  }

  try {
    const result = await resolveTrack(q || `${title} ${artist}`.trim(), title, artist, durationSec);
    return res.status(200).json(result);
  } catch {
    return res.status(200).json({ videoId: null, audioUrl: null });
  }
}
