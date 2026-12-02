import https from 'https';

export interface GifResultItem {
  id: string;
  url: string;
  previewUrl: string;
  title: string;
}

const gifsCache = new Map<string, { ts: number; gifs: GifResultItem[] }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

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

function fetchHtml(url: string, timeoutMs = 5500): Promise<string | null> {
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
          fetchHtml(nextUrl, timeoutMs).then(resolve);
          return;
        }
        if (res.statusCode && res.statusCode >= 400) {
          res.resume();
          resolve(null);
          return;
        }
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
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

function extractGifsFromHtml(html: string, limit: number): GifResultItem[] {
  const regex = /https:\/\/media\.tenor\.com\/([A-Za-z0-9_-]+)\/([^"'\s<>\\]+)\.gif/g;
  const seenIds = new Set<string>();
  const results: GifResultItem[] = [];

  for (const match of html.matchAll(regex)) {
    const fullUrl = match[0];
    const token = match[1];
    const fileSlug = match[2];
    const baseKey = token.slice(0, 11) || fullUrl;
    if (seenIds.has(baseKey)) continue;
    seenIds.add(baseKey);

    const readableTitle = fileSlug
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 48);

    results.push({
      id: baseKey,
      url: fullUrl,
      previewUrl: fullUrl,
      title: readableTitle || 'Animasyonlu GIF',
    });

    if (results.length >= limit) break;
  }

  return results;
}

async function searchGifs(query: string, limit = 18): Promise<GifResultItem[]> {
  const slug = toTenorSlug(query);
  const cacheKey = `${slug || '__trending__'}::${limit}`;
  const cached = gifsCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.gifs;
  }

  const targetUrl = slug ? `https://tenor.com/search/${slug}-gifs` : 'https://tenor.com/';
  const html = await fetchHtml(targetUrl);
  let gifs = html ? extractGifsFromHtml(html, limit) : [];

  if (gifs.length === 0 && slug) {
    const fallbackHtml = await fetchHtml('https://tenor.com/');
    if (fallbackHtml) {
      gifs = extractGifsFromHtml(fallbackHtml, limit);
    }
  }

  if (gifs.length > 0) {
    if (gifsCache.size > 80) {
      const oldestKey = gifsCache.keys().next().value;
      if (oldestKey) gifsCache.delete(oldestKey);
    }
    gifsCache.set(cacheKey, { ts: Date.now(), gifs });
  }

  return gifs;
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
  const limitRaw = Number(req.query?.limit) || 18;
  const limit = Math.max(4, Math.min(30, limitRaw));

  try {
    const gifs = await searchGifs(q, limit);
    return res.status(200).json({ gifs });
  } catch {
    return res.status(200).json({ gifs: [] });
  }
}
