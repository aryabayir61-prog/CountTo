import { CountdownStyle, ThemeId } from '../types/countdown';
import { THEMES } from './themes';
import { PRESET_SONGS, SongTrack } from './trackConstants';

export type NoteIntelligenceCommand =
  | {
      type: 'kronometre';
      presetMs: number;
      label?: string;
      stop?: boolean;
    }
  | {
      type: 'theme';
      themeId?: ThemeId;
      direction?: 'next' | 'prev' | 'random';
    }
  | {
      type: 'create_event';
      title: string;
      targetDate: string;
      themeId?: ThemeId;
      style?: CountdownStyle;
    }
  | {
      type: 'select_event';
      query: string;
    }
  | {
      type: 'rename_event';
      title: string;
    }
  | {
      type: 'delete_active_event';
    }
  | {
      type: 'style';
      style: CountdownStyle;
    }
  | {
      type: 'navigate';
      view: 'display' | 'list' | 'themes';
    }
  | {
      type: 'fullscreen';
      enabled: boolean | 'toggle';
    }
  | {
      type: 'sound';
      enabled: boolean | 'toggle';
    }
  | {
      type: 'milliseconds';
      enabled: boolean | 'toggle';
    }
  | {
      type: 'orientation';
      vertical: boolean | 'toggle';
    }
  | {
      type: 'ambient_music';
      enabled: boolean | 'toggle';
    }
  | {
      type: 'music';
      operation:
        | 'play_track'
        | 'play_query'
        | 'pause'
        | 'resume'
        | 'next'
        | 'previous'
        | 'shuffle'
        | 'repeat'
        | 'mute'
        | 'seek'
        | 'fullscreen';
      track?: SongTrack;
      query?: string;
      muted?: boolean;
      seconds?: number;
      enabled?: boolean;
    }
  | {
      type: 'note_color';
      color?: string;
    }
  | {
      type: 'celebrate';
    }
  | {
      type: 'introduce';
    }
  | {
      type: 'open_create_modal';
    }
  | {
      type: 'open_shortcuts';
    };

export function foldTurkish(input: string): string {
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function cleanCommandText(raw: string): string {
  return raw
    .replace(/\u200B/g, '')
    .replace(/\r?\n+/g, ' ; ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[-•*>]+\s*/, '')
    .trim();
}

function normalizeCommonTypos(folded: string): string {
  return folded
    .replace(/\b(?:ardndan|ardina|ardinan|ardnda|ardindn)\b/g, 'ardindan')
    .replace(/\b(?:sonrasnda|sonrasida|snrasinda)\b/g, 'sonrasinda')
    .replace(/\b(?:snra|sonr)\b/g, 'sonra')
    .replace(/\b(?:ayrca|ayrica)\b/g, 'ayrica')
    .replace(/\b(?:sarkisni|sarkisni|sarkiyi|sarksn|sarksi|sarkisini|sarkilarini|sarkilari)\b/g, 'sarki')
    .replace(/\b(?:parcasini|parcasni|parcayi)\b/g, 'parca')
    .replace(/\b(?:muzigi|muzigini|mzigi|muzgi)\b/g, 'muzik')
    .replace(/\b(?:saliseyi|salisey|salisyi|saliseleri|saliseyi)\b/g, 'saliseyi')
    .replace(/\b(?:kronomtre|kronomtresi|kronometreye|kronometreyi|kronometresi)\b/g, 'kronometre')
    .replace(/\b(?:ekrna|ekrn|ekrani)\b/g, 'ekrani')
    .replace(/\btozpembe(?:yi|ye|ye|si)?\b/g, 'toz pembe')
    .replace(/\b(?:dakkalik|dklik|dakikalik)\b/g, 'dakika')
    .replace(/\b(?:saniyelik|snlik)\b/g, 'saniye');
}

function stripTurkishSuffixes(token: string): string[] {
  const candidates = new Set<string>([token]);
  const strippedApos = token.replace(/['’].*$/, '');
  if (strippedApos.length >= 2) candidates.add(strippedApos);

  const suffixes = [
    'ten',
    'tan',
    'den',
    'dan',
    'nin',
    'nun',
    'nun',
    'in',
    'un',
    'yi',
    'yu',
    'ya',
    'ye',
    'si',
    'su',
    'ta',
    'te',
    'da',
    'de',
    'i',
    'u',
    'a',
    'e',
  ];

  for (const base of [...candidates]) {
    for (const suf of suffixes) {
      if (base.length > suf.length + 2 && base.endsWith(suf)) {
        candidates.add(base.slice(0, -suf.length));
      }
    }
  }
  return [...candidates];
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

const TURKISH_NUMBER_WORDS: Record<string, number> = {
  sifir: 0,
  bir: 1,
  iki: 2,
  uc: 3,
  dort: 4,
  bes: 5,
  alti: 6,
  yedi: 7,
  sekiz: 8,
  dokuz: 9,
  on: 10,
  onbir: 11,
  oniki: 12,
  onuc: 13,
  ondort: 14,
  onbes: 15,
  onalti: 16,
  onyedi: 17,
  onsekiz: 18,
  ondokuz: 19,
  yirmi: 20,
  otuz: 30,
  kirk: 40,
  elli: 50,
  altmis: 60,
  yetmis: 70,
  seksen: 80,
  doksan: 90,
  yuz: 100,
};

function replaceSpelledTurkishNumbers(folded: string): string {
  let out = folded;
  const tens = ['on', 'yirmi', 'otuz', 'kirk', 'elli', 'altmis', 'yetmis', 'seksen', 'doksan'];
  const units = ['bir', 'iki', 'uc', 'dort', 'bes', 'alti', 'yedi', 'sekiz', 'dokuz'];
  for (const t of tens) {
    for (const u of units) {
      const val = TURKISH_NUMBER_WORDS[t] + TURKISH_NUMBER_WORDS[u];
      out = out.replace(new RegExp(`\\b${t}\\s+${u}\\b`, 'g'), String(val));
    }
  }
  for (const [word, val] of Object.entries(TURKISH_NUMBER_WORDS)) {
    out = out.replace(new RegExp(`\\b${word}\\b`, 'g'), String(val));
  }
  return out;
}

function capitalizeTurkishTitle(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map((word) => {
      if (!word) return word;
      return word.charAt(0).toLocaleUpperCase('tr-TR') + word.slice(1);
    })
    .join(' ');
}

const THEME_PHRASE_ALIASES: Array<[string, ThemeId]> = [
  ['toz pembe', 'dustypink'],
  ['dusty rose', 'dustypink'],
  ['dusty pink', 'dustypink'],
  ['gul kurusu', 'dustypink'],
  ['kutup isigi', 'aurora'],
  ['siber kor', 'cyber'],
  ['cyber ember', 'cyber'],
  ['kozmik menekse', 'violet'],
  ['cosmic violet', 'violet'],
  ['obsidyen altin', 'gold'],
  ['obsidian gold', 'gold'],
  ['zumrut vaha', 'emerald'],
  ['emerald zen', 'emerald'],
  ['saf minimal', 'monochrome'],
  ['stark mono', 'monochrome'],
  ['kizil tutulma', 'crimson'],
  ['crimson eclipse', 'crimson'],
  ['gece yarisi', 'midnight'],
  ['midnight abyss', 'midnight'],
  ['sakura cicegi', 'sakura'],
  ['neon sakura', 'sakura'],
  ['siber misket', 'hyperlime'],
  ['hyper lime', 'hyperlime'],
  ['kutup buzulu', 'nordic'],
  ['nordic glacier', 'nordic'],
  ['sunset glow', 'sunset'],
  ['gun batimi', 'sunset'],
  ['80ler retrodalga', 'synthwave'],
  ['derin nebula', 'nebula'],
  ['cosmic plasma', 'nebula'],
  ['gunes isiltisi', 'solarpunk'],
  ['solarpunk amber', 'solarpunk'],
  ['maldiv turkuazi', 'aquamarine'],
  ['lagoon coral', 'aquamarine'],
  ['ates lavi', 'volcano'],
  ['volcanic magma', 'volcano'],
  ['siber terminal', 'matrix'],
  ['matrix code', 'matrix'],
  ['lavanta esintisi', 'lavender'],
  ['lavender mist', 'lavender'],
  ['okyanus derinligi', 'deepocean'],
  ['deep ocean', 'deepocean'],
  ['sicak karamel', 'caramel'],
  ['caramel warmth', 'caramel'],
  ['adacayi dinginligi', 'sage'],
  ['sage zen', 'sage'],
  ['buzul kobalt', 'cobalt'],
  ['ice cobalt', 'cobalt'],
  ['bakir ufuk', 'copper'],
  ['copper horizon', 'copper'],
  ['ay isigi', 'moonlight'],
  ['platinum moonlight', 'moonlight'],
  ['tokyo gece', 'tokyo'],
  ['tokyo drift', 'tokyo'],
  ['kyoto yesili', 'matcha'],
  ['kyoto matcha', 'matcha'],
  ['bordo kadife', 'cherry'],
  ['velvet cherry', 'cherry'],
  ['col vahasi', 'oasis'],
  ['mirage oasis', 'oasis'],
  ['kraliyet ametist', 'amethyst'],
  ['royal amethyst', 'amethyst'],
  ['okaliptus sisi', 'eucalyptus'],
  ['eucalyptus mist', 'eucalyptus'],
  ['tropik safak', 'sunburst'],
  ['tropic sunburst', 'sunburst'],
];

const THEME_COLOR_ALIASES: Record<string, ThemeId> = {
  tozpembe: 'dustypink',
  mavi: 'midnight',
  lacivert: 'midnight',
  yesil: 'emerald',
  zumrut: 'emerald',
  mor: 'violet',
  menekse: 'violet',
  pembe: 'sakura',
  kirmizi: 'crimson',
  kizil: 'crimson',
  sari: 'gold',
  altin: 'gold',
  turuncu: 'cyber',
  siyah: 'monochrome',
  beyaz: 'monochrome',
  gri: 'monochrome',
  karanlik: 'monochrome',
  minimal: 'monochrome',
  turkuaz: 'aquamarine',
  lavanta: 'lavender',
  bakir: 'copper',
  karamel: 'caramel',
  adacayi: 'sage',
  bordo: 'cherry',
  visne: 'cherry',
  ametist: 'amethyst',
  buzul: 'nordic',
  okyanus: 'deepocean',
  ates: 'volcano',
  lav: 'volcano',
  volkan: 'volcano',
  gunes: 'solarpunk',
  kutup: 'aurora',
  siber: 'cyber',
  retro: 'synthwave',
  plazma: 'nebula',
  kobalt: 'cobalt',
  platin: 'moonlight',
  okaliptus: 'eucalyptus',
  tropik: 'sunburst',
  fistik: 'hyperlime',
  limon: 'hyperlime',
};

function matchThemeIdFromText(foldedText: string): ThemeId | null {
  const normalized = normalizeCommonTypos(foldedText);
  const tokens = normalized
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const ignoredTokens = new Set([
    'tema',
    'temayi',
    'temaya',
    'temasini',
    'temasina',
    'temasi',
    'renk',
    'rengini',
    'rengi',
    'ayarla',
    'yap',
    'degistir',
    'sec',
    'gec',
    'ac',
    'olsun',
    'olarak',
    'lutfen',
    'bana',
    'su',
    'bu',
    'de',
    'da',
  ]);

  const expandedMeaningful: string[] = [];
  for (const tok of tokens) {
    if (ignoredTokens.has(tok)) continue;
    expandedMeaningful.push(tok);
  }
  if (expandedMeaningful.length === 0) return null;

  const joined = expandedMeaningful.join(' ');
  const themeIds = Object.keys(THEMES) as ThemeId[];

  // 1. Multi-word phrase aliases (longest first — e.g. "toz pembe" beats "pembe")
  const sortedPhrases = [...THEME_PHRASE_ALIASES].sort((a, b) => b[0].length - a[0].length);
  for (const [phrase, tid] of sortedPhrases) {
    if (joined.includes(phrase) || normalized.includes(phrase)) {
      return tid;
    }
  }

  // 2. Direct ID or exact theme name match (including suffix-stripped tokens)
  for (const tid of themeIds) {
    const foldedName = foldTurkish(THEMES[tid].name).replace(/[^a-z0-9\s]/g, ' ');
    const nameWords = foldedName.split(/\s+/).filter(Boolean);
    if (foldedName.includes(joined) && joined.length >= 3) return tid;

    for (const tok of expandedMeaningful) {
      for (const stem of stripTurkishSuffixes(tok)) {
        if (stem === tid) return tid;
        if (stem.length >= 4 && nameWords.includes(stem)) {
          return tid;
        }
      }
    }
  }

  // 3. Single-word Turkish color & mood aliases
  for (const tok of expandedMeaningful) {
    for (const stem of stripTurkishSuffixes(tok)) {
      if (THEME_COLOR_ALIASES[stem]) {
        return THEME_COLOR_ALIASES[stem];
      }
    }
  }

  // 4. Fuzzy typo tolerance against multi-word theme phrases, IDs & name words
  for (const [phrase, tid] of sortedPhrases) {
    if (joined.length >= 4 && levenshtein(joined, phrase) <= 2) {
      return tid;
    }
  }

  let bestTid: ThemeId | null = null;
  let bestScore = Infinity;
  for (const tok of expandedMeaningful) {
    if (tok.length < 4) continue;
    for (const stem of stripTurkishSuffixes(tok)) {
      if (stem.length < 4) continue;
      for (const tid of themeIds) {
        const distId = levenshtein(stem, tid);
        const maxAllowed = tid.length >= 7 ? 2 : 1;
        if (distId <= maxAllowed && distId < bestScore) {
          bestScore = distId;
          bestTid = tid;
        }
        const nameWords = foldTurkish(THEMES[tid].name)
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 4);
        for (const nw of nameWords) {
          const distW = levenshtein(stem, nw);
          const maxW = nw.length >= 7 ? 2 : 1;
          if (distW <= maxW && distW < bestScore) {
            bestScore = distW;
            bestTid = tid;
          }
        }
      }
    }
  }

  return bestTid;
}

function matchStyleFromText(folded: string): CountdownStyle | null {
  if (/\b(?:flip|kart|cevirme|3d flip)\b/.test(folded)) return 'flip';
  if (/\b(?:orbital|halka|halkalar|yoringe|daire)\b/.test(folded)) return 'orbital';
  if (/\b(?:kinetic|kinetik|akis)\b/.test(folded)) return 'kinetic';
  if (/\b(?:monolith|monolit|blok|dev)\b/.test(folded)) return 'monolith';
  if (/\b(?:countto|roll|kayma|klasik|varsayilan)\b/.test(folded)) return 'countTo';
  return null;
}

const WEEKDAY_MAP: Record<string, number> = {
  pazar: 0,
  pazartesi: 1,
  sali: 2,
  carsamba: 3,
  persembe: 4,
  cuma: 5,
  cumartesi: 6,
};

const MONTH_MAP: Record<string, number> = {
  ocak: 0,
  subat: 1,
  mart: 2,
  nisan: 3,
  mayis: 4,
  haziran: 5,
  temmuz: 6,
  agustos: 7,
  eylul: 8,
  ekim: 9,
  kasim: 10,
  aralik: 11,
};

function parseDurationMs(foldedWithDigits: string): number {
  let totalSec = 0;

  if (/\b(?:bir bucuk|1\.5|1,5)\s*saat/.test(foldedWithDigits)) {
    totalSec += 5400;
  } else if (/\byarim\s*saat/.test(foldedWithDigits)) {
    totalSec += 1800;
  } else if (/\bceyrek\s*saat/.test(foldedWithDigits)) {
    totalSec += 900;
  }

  const colonMatch = foldedWithDigits.match(/(?:^|\s)(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?=\s|$)/);
  if (colonMatch) {
    const p1 = parseInt(colonMatch[1], 10);
    const p2 = parseInt(colonMatch[2], 10);
    const p3 = colonMatch[3] !== undefined ? parseInt(colonMatch[3], 10) : null;
    if (p3 !== null) {
      totalSec += p1 * 3600 + p2 * 60 + p3;
    } else {
      totalSec += p1 * 60 + p2;
    }
  }

  const unitRegex = /(\d+)\s*(gun|saat|sa|dakika|dakikalik|dk|dklik|saniye|saniyelik|sn|snlik)\b/g;
  let m: RegExpExecArray | null;
  while ((m = unitRegex.exec(foldedWithDigits)) !== null) {
    const n = parseInt(m[1], 10) || 0;
    const u = m[2];
    if (u === 'gun') {
      totalSec += n * 86400;
    } else if (u === 'saat' || u === 'sa') {
      totalSec += n * 3600;
    } else if (u.startsWith('dakika') || u.startsWith('dk')) {
      totalSec += n * 60;
    } else {
      totalSec += n;
    }
  }

  return Math.min(99 * 3600 * 1000 + 3599000, Math.max(0, totalSec * 1000));
}

function parseEventTargetDate(rawClean: string): Date | null {
  const folded = replaceSpelledTurkishNumbers(normalizeCommonTypos(foldTurkish(rawClean)));
  const now = new Date();

  const hasSonra = /\b(?:sonra|icinde|kala)\b/.test(folded);
  const relUnitHit =
    /\b(?:yarim\s*saat|ceyrek\s*saat|(?:bir\s*bucuk|1\.5|1,5)\s*saat|\d+\s*(?:gun|saat|sa|dakika|dk|saniye|sn|hafta))\s*(?:sonra|icinde)\b/.test(
      folded
    ) ||
    (hasSonra &&
      /(?:yarim\s*saat|ceyrek\s*saat|\d+\s*(?:gun|saat|sa|dakika|dk|saniye|sn|hafta))/.test(
        folded
      ));

  if (relUnitHit) {
    let offsetMs = 0;
    const weekMatch = folded.match(/(\d+)\s*hafta/);
    if (weekMatch) offsetMs += (parseInt(weekMatch[1], 10) || 0) * 7 * 86400_000;
    const durMs = parseDurationMs(folded);
    offsetMs += durMs;
    if (offsetMs > 0) {
      return new Date(now.getTime() + offsetMs);
    }
  }

  if (/\byilbasi\b/.test(folded)) {
    const yearMatch = folded.match(/\b(20\d{2})\b/);
    const yr = yearMatch ? parseInt(yearMatch[1], 10) : now.getFullYear() + 1;
    return new Date(yr, 0, 1, 0, 0, 0, 0);
  }

  let explicitDate: Date | null = null;
  const numericDateMatch = folded.match(/\b(\d{1,2})[./](\d{1,2})(?:[./](20\d{2}))?\b/);
  if (numericDateMatch) {
    const day = parseInt(numericDateMatch[1], 10);
    const month = parseInt(numericDateMatch[2], 10) - 1;
    const year = numericDateMatch[3] ? parseInt(numericDateMatch[3], 10) : now.getFullYear();
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      explicitDate = new Date(year, month, day, 9, 0, 0, 0);
    }
  } else {
    const monthRegex = new RegExp(
      `\\b(\\d{1,2})\\s+(${Object.keys(MONTH_MAP).join('|')})(?:\\s+(20\\d{2}))?\\b`
    );
    const monthMatch = folded.match(monthRegex);
    if (monthMatch) {
      const day = parseInt(monthMatch[1], 10);
      const month = MONTH_MAP[monthMatch[2]];
      const year = monthMatch[3] ? parseInt(monthMatch[3], 10) : now.getFullYear();
      explicitDate = new Date(year, month, day, 9, 0, 0, 0);
    }
  }

  const target = explicitDate ? new Date(explicitDate) : new Date(now);
  let dayExplicit = Boolean(explicitDate);

  if (!explicitDate) {
    if (/\bobur\s*gun\b/.test(folded)) {
      target.setDate(target.getDate() + 2);
      dayExplicit = true;
    } else if (/\byarin\b/.test(folded)) {
      target.setDate(target.getDate() + 1);
      dayExplicit = true;
    } else if (/\bbugun\b/.test(folded)) {
      dayExplicit = true;
    } else {
      for (const [dayName, dayIdx] of Object.entries(WEEKDAY_MAP)) {
        if (new RegExp(`\\b${dayName}(?:\\s+gunu)?\\b`).test(folded)) {
          let diff = (dayIdx - now.getDay() + 7) % 7;
          if (diff === 0) diff = 7;
          target.setDate(target.getDate() + diff);
          dayExplicit = true;
          break;
        }
      }
    }
  }

  let hasClockTime = false;
  let hh = target.getHours();
  let mm = 0;

  if (/\bgece\s*yarisi\b/.test(folded)) {
    hh = 0;
    mm = 0;
    hasClockTime = true;
    if (!dayExplicit) {
      target.setDate(target.getDate() + 1);
      dayExplicit = true;
    }
  } else if (/\boglen\b/.test(folded)) {
    hh = 12;
    mm = 0;
    hasClockTime = true;
  } else {
    const colonClock = folded.match(/(?:saat\s+)?(\d{1,2})[:.](\d{2})(?:'?(?:da|de|ta|te))?\b/);
    const hourHalf = folded.match(/\bsaat\s+(\d{1,2})\s+bucuk(?:ta|da)?\b/);
    const hourSuffix = folded.match(/\bsaat\s+(\d{1,2})(?:'?(?:da|de|ta|te|a|e))?\b/);
    const suffixOnly = folded.match(/\b(\d{1,2})'(?:da|de|ta|te)\b/);

    if (colonClock) {
      const h = parseInt(colonClock[1], 10);
      const m = parseInt(colonClock[2], 10);
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        hh = h;
        mm = m;
        hasClockTime = true;
      }
    } else if (hourHalf) {
      const h = parseInt(hourHalf[1], 10);
      if (h >= 0 && h <= 23) {
        hh = h;
        mm = 30;
        hasClockTime = true;
      }
    } else if (hourSuffix) {
      const h = parseInt(hourSuffix[1], 10);
      if (h >= 0 && h <= 23) {
        hh = h;
        mm = 0;
        hasClockTime = true;
      }
    } else if (suffixOnly) {
      const h = parseInt(suffixOnly[1], 10);
      if (h >= 0 && h <= 23) {
        hh = h;
        mm = 0;
        hasClockTime = true;
      }
    }
  }

  if (hasClockTime) {
    target.setHours(hh, mm, 0, 0);
    if (!dayExplicit && target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    return target;
  }

  if (dayExplicit) {
    if (!explicitDate && target.getTime() <= now.getTime()) {
      target.setHours(now.getHours(), now.getMinutes(), 0, 0);
    }
    return target;
  }

  return null;
}

function extractEventTitle(rawClean: string): string {
  const quoted = rawClean.match(/["'“]([^"'”]+)["'”]/);
  if (quoted && quoted[1].trim()) {
    return capitalizeTurkishTitle(quoted[1]);
  }

  const explicitNameMatch = rawClean.match(
    /(?:adı|adi|ismi|başlığı|basligi|adlı|adli)\s+(.+?)(?=\s+(?:olsun|olarak|ve\s+|saat\s+|\d+\s*(?:dk|dakika|saat|saniye|gün|gun)|yarım|yarim|çeyrek|ceyrek|yarın|yarin|bugün|bugun|teması|temasi|stili)|$)/i
  );
  if (explicitNameMatch && explicitNameMatch[1].trim()) {
    return capitalizeTurkishTitle(explicitNameMatch[1].replace(/[,.;:]+$/, ''));
  }

  const stripped = rawClean
    .replace(/\b(?:yeni|bir|etkinlik|etkinliği|etkinligi|etkinlikler|geri\s*sayım|geri\s*sayim|sayaç|sayac|oluştur|olustur|ekle|kur|ayarla|başlat|baslat|yap|olsun|olarak|için|icin|ve|tarihli|adında|adinda|ismiyle)\b/gi, ' ')
    .replace(/\b(?:saat\s+\d{1,2}(?:[:.]\d{2})?(?:'?(?:da|de|ta|te))?|\d{1,2}['’]?(?:da|de|ta|te)|yarım\s*saat|çeyrek\s*saat|yarın|bugün|öğlen|gece\s*yarısı|sonra|kala|içinde)\b/gi, ' ')
    .replace(/\b\d+\s*(?:saat|dakika|dk|saniye|sn|gün|gun|hafta)\b/gi, ' ')
    .replace(/\b\d{1,2}[./]\d{1,2}(?:[./]20\d{2})?\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (stripped.length >= 2) {
    return capitalizeTurkishTitle(stripped);
  }
  return 'Yeni Etkinlik';
}

function extractSongQueryRemainder(foldedNormalized: string): string {
  return foldedNormalized
    .replace(/\b(?:muzik|sarki|parca|cal|oynat|baslat|ac|dinlet|dinle|bir|su|lutfen|simdi|hemen|bana|olsun|istiyorum)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchSongFromText(foldedNormalized: string): { track: SongTrack | null; queryRemainder: string } {
  const cleaned = extractSongQueryRemainder(foldedNormalized);
  if (!cleaned) return { track: null, queryRemainder: '' };

  const queryTokens = cleaned.split(/\s+/).filter(Boolean);
  const queryStems = new Set<string>();
  for (const qt of queryTokens) {
    for (const st of stripTurkishSuffixes(qt)) {
      if (st.length >= 2) queryStems.add(st);
    }
  }

  let bestTrack: SongTrack | null = null;
  let bestScore = 0;

  for (const track of PRESET_SONGS) {
    const fName = foldTurkish(track.name).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const fArtist = foldTurkish(track.artist).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const nameWords = fName.split(/\s+/).filter((w) => w.length >= 2);
    const artistWords = fArtist.split(/\s+/).filter((w) => w.length >= 2 && w !== 'and');

    let score = 0;
    let matchedName = false;
    let matchedArtist = false;

    // Full song name match in query (or vice-versa)
    const joinedStems = [...queryStems].join(' ');
    if (cleaned.includes(fName) || joinedStems.includes(fName)) {
      score += 75;
      matchedName = true;
    } else if (fName.length >= 4 && fName.includes(cleaned) && cleaned.length >= 4) {
      score += 55;
      matchedName = true;
    }

    // Individual song word matches (with suffix stripping + fuzzy tolerance)
    let matchedNameWords = 0;
    for (const nw of nameWords) {
      let hit = false;
      for (const st of queryStems) {
        if (st === nw || (nw.length >= 4 && levenshtein(st, nw) <= 1)) {
          hit = true;
          break;
        }
      }
      if (hit) matchedNameWords++;
    }
    if (matchedNameWords > 0 && !matchedName) {
      score += Math.round((matchedNameWords / nameWords.length) * 58);
      matchedName = true;
    }

    // Artist matches (e.g. "manifestten", "ajda pekkandan", "simgeden")
    let matchedArtistWords = 0;
    for (const aw of artistWords) {
      for (const st of queryStems) {
        if (st === aw || (aw.length >= 4 && levenshtein(st, aw) <= 1)) {
          matchedArtistWords++;
          break;
        }
      }
    }
    if (matchedArtistWords > 0) {
      score += 32 + matchedArtistWords * 12;
      matchedArtist = true;
    }

    if (matchedName && matchedArtist) {
      score += 30;
    }

    if (score > bestScore) {
      bestScore = score;
      bestTrack = track;
    }
  }

  return {
    track: bestScore >= 40 ? bestTrack : null,
    queryRemainder: cleaned,
  };
}

const NOTE_COLOR_MAP: Record<string, string> = {
  tema: '',
  varsayilan: '',
  sari: '#eab308',
  yesil: '#10b981',
  pembe: '#ec4899',
  mor: '#8b5cf6',
  mavi: '#06b6d4',
  camgobegi: '#06b6d4',
  turkuaz: '#06b6d4',
  gri: '#4b5563',
  koyu: '#4b5563',
};

const TERMINAL_VERBS = new Set([
  'ayarla',
  'ayarlayiver',
  'kur',
  'baslat',
  'ac',
  'kapat',
  'durdur',
  'duraklat',
  'bitir',
  'cik',
  'olustur',
  'ekle',
  'yap',
  'degistir',
  'sec',
  'gec',
  'don',
  'git',
  'oynat',
  'cal',
  'dinlet',
  'devam',
  'surdur',
  'sil',
  'kaldir',
  'yenile',
  'goster',
  'gizle',
  'patlat',
  'kutla',
  'izle',
  'sustur',
  'kucult',
  'buyut',
  'sar',
  'sifirla',
  'karistir',
  'tekrarla',
  'atla',
  'cevir',
  'olsun',
]);

const DOMAIN_HINTS_REGEX =
  /\b(?:ses|sesi|salise|saliseyi|tema|temayi|temalar|kronometre|zamanlayici|timer|etkinlik|etkinligi|geri\s*sayim|stil|stili|flip|orbital|kinetic|kinetik|monolith|monolit|countto|dikey|yatay|tam\s*ekran|ana\s*ekran|ambient|ambiyans\w*|ortam\s*sesi?|arka\s*plan\s*muzi\w*|muzik|sarki|parca|konfeti|kutlama|tanitim|coverflow|pikap|not\s*reng|kisayol|rastgele|sonraki|onceki|karistir|tekrar|manifest|ajda|billie|aurora|harry|simge|mert|mabel|cerpow|hileli|tralala|toz\s*pembe|antidepresan|runaway)\b/;

function parseSingleCommandClause(rawClause: string): NoteIntelligenceCommand | null {
  const clean = rawClause.replace(/\s+/g, ' ').trim();
  if (clean.length < 3) return null;

  const folded = normalizeCommonTypos(foldTurkish(clean));
  const foldedDigits = replaceSpelledTurkishNumbers(folded);

  const hasVerb =
    /\b(?:ayarla|kur|baslat|ac|kapat|durdur|duraklat|bitir|cik|olustur|ekle|yap|degistir|sec|gec|don|git|oynat|cal|dinlet|devam|surdur|sil|kaldir|yenile|goster|gizle|patlat|kutla|izle|sustur|kucult|buyut|sar|sifirla|karistir|tekrarla|atla|cevir)\b/.test(
      folded
    );

  // 1. CREATE NEW EVENT / COUNTDOWN
  const isEventCreateIntent =
    (/\b(?:etkinlik|etkinligi|geri\s*sayim|geri\s*sayimi)\b/.test(folded) &&
      /\b(?:olustur|ekle|kur|baslat|ac|ayarla|yeni)\b/.test(folded)) ||
    (/\b(?:adi|ismi)\b/.test(folded) && /\b(?:sonra|saat|yarin|bugun|yilbasi)\b/.test(folded));

  if (isEventCreateIntent) {
    const target = parseEventTargetDate(clean);
    if (target) {
      const title = extractEventTitle(clean);
      const optThemeMatch = folded.match(/\btema(?:si|sini|ya)?\s+([a-z0-9\s]+)$/);
      const themeId = optThemeMatch ? matchThemeIdFromText(optThemeMatch[1]) || undefined : undefined;
      const style = matchStyleFromText(folded) || undefined;
      return {
        type: 'create_event',
        title,
        targetDate: target.toISOString(),
        themeId,
        style,
      };
    }
    if (/\b(?:pencere|penceresi|penceresini|modal|ekrani)\b/.test(folded)) {
      return { type: 'open_create_modal' };
    }
  }

  // 2. KRONOMETRE / TIMER
  if (/\b(?:kronometre|zamanlayici|timer|sayac|sayaci|pomodoro)\b/.test(folded)) {
    if (/\b(?:kapat|durdur|bitir|cik|iptal|sifirla)\b/.test(folded)) {
      return { type: 'kronometre', presetMs: 0, stop: true };
    }
    let presetMs = parseDurationMs(foldedDigits);
    if (presetMs === 0 && /\bpomodoro\b/.test(folded)) {
      presetMs = 25 * 60 * 1000;
    }
    if (presetMs > 0 || hasVerb) {
      const label = /\bpomodoro\b/.test(folded)
        ? 'Pomodoro'
        : /\bders\b/.test(folded)
        ? 'Ders'
        : /\bmola\b/.test(folded)
        ? 'Mola'
        : undefined;
      return {
        type: 'kronometre',
        presetMs,
        label,
      };
    }
  }

  // 3. THEME CHANGE (Checked BEFORE music so "temayı toz pembe yap" always picks theme dustypink!)
  if (/\b(?:tema|temayi|temaya|temasini|temasi|temalar)\b/.test(folded)) {
    if (
      /\b(?:ac|git|goster|sayfasi|listesi)\b/.test(folded) &&
      !/\b(?:ayarla|yap|sec|degistir|rastgele|sonraki|onceki)\b/.test(folded)
    ) {
      return { type: 'navigate', view: 'themes' };
    }
    if (/\b(?:rastgele|surpriz|karisik)\b/.test(folded)) {
      return { type: 'theme', direction: 'random' };
    }
    if (/\b(?:sonraki|ileri|siradaki)\b/.test(folded)) {
      return { type: 'theme', direction: 'next' };
    }
    if (/\b(?:onceki|geri)\b/.test(folded)) {
      return { type: 'theme', direction: 'prev' };
    }
    const matchedTheme = matchThemeIdFromText(folded);
    if (matchedTheme) {
      return { type: 'theme', themeId: matchedTheme };
    }
  }

  // 4. NOTE COLOR ("not rengini mor yap")
  if (/\bnot\s*reng/.test(folded) && hasVerb) {
    for (const [key, hex] of Object.entries(NOTE_COLOR_MAP)) {
      if (new RegExp(`\\b${key}\\b`).test(folded)) {
        return { type: 'note_color', color: hex || undefined };
      }
    }
  }

  // 5. RENAME / SELECT / DELETE ACTIVE EVENT
  if (/\b(?:etkinlik|etkinligin|etkinligi|etkinligine|basligi|basligini)\b/.test(folded)) {
    if (/\b(?:sil|kaldir)\b/.test(folded) && /\b(?:aktif|mevcut|bu|secili)\b/.test(folded)) {
      return { type: 'delete_active_event' };
    }
    const renameMatch = clean.match(
      /(?:adını|adini|başlığını|basligini|ismini)\s+(.+?)\s+(?:yap|olsun|olarak\s+değiştir|olarak\s+degistir|değiştir|degistir)$/i
    );
    if (renameMatch && renameMatch[1].trim()) {
      return {
        type: 'rename_event',
        title: capitalizeTurkishTitle(renameMatch[1]),
      };
    }
    if (/\b(?:ac|git|goster|listesi|listesine)\b/.test(folded) && !/\b(?:gec|sec)\b/.test(folded)) {
      return { type: 'navigate', view: 'list' };
    }
    const selectMatch = clean.match(
      /(?:etkinliği|etkinligi|etkinliğine|etkinligine)\s+(.+?)\s+(?:yap|seç|sec|geç|gec|aç|ac)$/i
    );
    if (selectMatch && selectMatch[1].trim()) {
      return { type: 'select_event', query: selectMatch[1].trim() };
    }
  }

  // 6. FULLSCREEN MUSIC (COVERFLOW / PIKAP) vs APP FULLSCREEN
  if (/\b(?:coverflow|pikap)\b/.test(folded) || (/\btam\s*ekran/.test(folded) && /\b(?:muzik|muzigi|calari)\b/.test(folded))) {
    if (/\b(?:kapat|cik|kucult)\b/.test(folded)) {
      return { type: 'music', operation: 'fullscreen', enabled: false };
    }
    return { type: 'music', operation: 'fullscreen', enabled: true };
  }

  if (/\btam\s*ekran/.test(folded)) {
    if (/\b(?:cik|kapat|bitir|kucult)\b/.test(folded)) {
      return { type: 'fullscreen', enabled: false };
    }
    if (/\b(?:gec|ac|gir|yap|baslat)\b/.test(folded)) {
      return { type: 'fullscreen', enabled: true };
    }
  }

  // 7. STYLE & ORIENTATION
  if (/\b(?:stil|stili|stiline|gorunum|mod|yon|yonu)\b/.test(folded) && hasVerb) {
    const style = matchStyleFromText(folded);
    if (style) {
      return { type: 'style', style };
    }
    if (/\bdikey\b/.test(folded)) return { type: 'orientation', vertical: true };
    if (/\byatay\b/.test(folded)) return { type: 'orientation', vertical: false };
  }
  const directStyle = matchStyleFromText(folded);
  if (directStyle && /\b(?:yap|gec|ac|sec|ayarla)\b/.test(folded) && folded.split(/\s+/).length <= 5) {
    return { type: 'style', style: directStyle };
  }
  if (/\b(?:dikey|yatay)\b/.test(folded) && /\b(?:yap|gec|al|cevir|ayarla)\b/.test(folded)) {
    return { type: 'orientation', vertical: /\bdikey\b/.test(folded) };
  }

  // 8. NAVIGATION
  if (/\b(?:ana\s*ekran|ana\s*sayfa|geri\s*sayim\s*ekrani)\b/.test(folded) && /\b(?:don|gec|git|ac)\b/.test(folded)) {
    return { type: 'navigate', view: 'display' };
  }
  if (/\b(?:etkinliklere|etkinlik\s*listesine)\b/.test(folded) && /\b(?:git|gec|ac|don)\b/.test(folded)) {
    return { type: 'navigate', view: 'list' };
  }
  if (/\b(?:temalara|temalar\s*sayfasina)\b/.test(folded) && /\b(?:git|gec|ac)\b/.test(folded)) {
    return { type: 'navigate', view: 'themes' };
  }

  // 9. AMBIENT MUSIC, MILLISECONDS & SOUND
  if (/\b(?:ambient|ambiyans\w*|arka\s*plan\s*muzi\w*|ortam\s*sesi?)\b/.test(folded) && hasVerb) {
    if (/\b(?:kapat|durdur|sustur|gizle)\b/.test(folded)) {
      return { type: 'ambient_music', enabled: false };
    }
    return { type: 'ambient_music', enabled: true };
  }

  if (/\b(?:salise|saliseyi|milisaniye|milisaniyeyi)\b/.test(folded) && hasVerb) {
    if (/\b(?:gizle|kapat|kaldir|durdur)\b/.test(folded)) {
      return { type: 'milliseconds', enabled: false };
    }
    return { type: 'milliseconds', enabled: true };
  }

  if (
    /\b(?:tik\s*tak|sayac\s*sesi|sesi|ses)\b/.test(folded) &&
    /\b(?:ac|kapat|sustur|sessiz|gizle|durdur)\b/.test(folded) &&
    !/\b(?:muzik|sarki|parca|ortam)\b/.test(folded)
  ) {
    if (/\b(?:kapat|sustur|sessiz|durdur)\b/.test(folded)) {
      return { type: 'sound', enabled: false };
    }
    return { type: 'sound', enabled: true };
  }

  // 10. MUSIC CONTROLS
  if (/\b(?:muzik|sarki|parca)\b/.test(folded) && /\b(?:sesini|sesi)\b/.test(folded) && /\b(?:sustur|kapat|kis|ac)\b/.test(folded)) {
    const muteOn = /\b(?:sustur|kapat|kis)\b/.test(folded);
    return { type: 'music', operation: 'mute', muted: muteOn };
  }
  if (/\b(?:sonraki|ileri|siradaki|degistir|atla|gec)\b/.test(folded) && /\b(?:sarki|parca|muzik)\b/.test(folded)) {
    return { type: 'music', operation: 'next' };
  }
  if (/\b(?:onceki|geri)\s*(?:sarki|parca|muzik)\b/.test(folded)) {
    return { type: 'music', operation: 'previous' };
  }
  if (/\b(?:karistir|shuffle)\b/.test(folded) && hasVerb) {
    return { type: 'music', operation: 'shuffle' };
  }
  if (/\b(?:tekrar|repeat|dongu)\b/.test(folded) && hasVerb) {
    return { type: 'music', operation: 'repeat' };
  }
  if (/\b(?:sarki|muzik|parca)\b/.test(folded) && /\bsar\b/.test(folded)) {
    const seekSec = Math.round(parseDurationMs(foldedDigits) / 1000);
    if (seekSec > 0) {
      return { type: 'music', operation: 'seek', seconds: seekSec };
    }
  }
  if (/\b(?:muzik|sarki|parca)\b/.test(folded) && /\b(?:durdur|duraklat|kapat|sustur)\b/.test(folded)) {
    return { type: 'music', operation: 'pause' };
  }
  if (/\b(?:muzik|sarki|parca)\b/.test(folded) && /\b(?:devam|surdur)\b/.test(folded)) {
    return { type: 'music', operation: 'resume' };
  }
  if (/\b(?:cal|oynat|baslat|ac|dinlet)\b/.test(folded)) {
    const { track, queryRemainder } = matchSongFromText(folded);
    if (track) {
      return { type: 'music', operation: 'play_track', track };
    }
    if (/\b(?:muzik|sarki|parca)\b/.test(folded)) {
      if (queryRemainder.length >= 2) {
        return { type: 'music', operation: 'play_query', query: queryRemainder };
      }
      return { type: 'music', operation: 'resume' };
    }
  }

  // 11. CELEBRATION / INTRO KEYNOTE / SHORTCUTS
  if (/\b(?:konfeti\s*patlat|kutlama\s*yap|kutla|konfeti)\b/.test(folded) && hasVerb) {
    return { type: 'celebrate' };
  }
  if (/\b(?:tanitim|tanitimi|karsinizda\s*countto)\b/.test(folded) && /\b(?:ac|baslat|izle)\b/.test(folded)) {
    return { type: 'introduce' };
  }
  if (/\b(?:kisayol|kisayollar|kisayollari)\b/.test(folded) && /\b(?:ac|goster)\b/.test(folded)) {
    return { type: 'open_shortcuts' };
  }

  return null;
}

function splitAtVerbBoundaries(segment: string): string[] {
  const words = segment.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return [segment];

  const foldedAll = normalizeCommonTypos(foldTurkish(segment));
  const isEventSentence = /\b(?:etkinlik|etkinligi|geri\s*sayim)\b/.test(foldedAll) && /\b(?:olustur|ekle|kur|baslat)\b/.test(foldedAll);

  const clauses: string[] = [];
  let startIdx = 0;

  for (let i = 0; i < words.length; i++) {
    const wNorm = normalizeCommonTypos(foldTurkish(words[i])).replace(/[.,;!?]+$/g, '');
    if (!TERMINAL_VERBS.has(wNorm)) continue;

    // Never split mid-sentence inside "adı ... olsun" or right before a time/date phrase of create_event
    const restText = words.slice(i + 1).join(' ');
    if (!restText) continue;

    const restFolded = normalizeCommonTypos(foldTurkish(restText));
    if (isEventSentence && wNorm === 'olsun' && startIdx === 0) {
      // Allow "yeni etkinlik oluştur adı X olsun [ve] yarım saat sonra olsun" to remain intact
      if (/^(?:ve\s+)?(?:yarim\s*saat|ceyrek\s*saat|\d+\s*(?:gun|saat|dakika|dk|saniye)|yarin|bugun|saat\s+\d)/.test(restFolded)) {
        continue;
      }
    }
    if (isEventSentence && startIdx === 0 && (wNorm === 'olustur' || wNorm === 'ekle' || wNorm === 'kur' || wNorm === 'baslat')) {
      continue;
    }

    // Only split if the remaining words look like another command (contain a domain keyword or another verb)
    const restHasCommand =
      DOMAIN_HINTS_REGEX.test(restFolded) ||
      restFolded
        .split(/\s+/)
        .some((rw) => TERMINAL_VERBS.has(rw.replace(/[.,;!?]+$/g, '')));

    if (restHasCommand) {
      const slice = words.slice(startIdx, i + 1).join(' ').trim();
      if (slice) clauses.push(slice);
      startIdx = i + 1;
    }
  }

  const tail = words.slice(startIdx).join(' ').trim();
  if (tail) clauses.push(tail);
  return clauses.length > 0 ? clauses : [segment];
}

function expandSharedVerbAndSplitConjunctions(segment: string): string[] {
  const folded = normalizeCommonTypos(foldTurkish(segment));

  // If the entire segment already cleanly parses as a create_event (e.g. "adı test olsun ve yarım saat sonra olsun"),
  // don't tear its internal "ve" apart unless there's another command after it.
  if (
    /\b(?:etkinlik|etkinligi|geri\s*sayim)\b/.test(folded) &&
    /\b(?:olustur|ekle|kur|baslat)\b/.test(folded)
  ) {
    const directEvent = parseSingleCommandClause(segment);
    if (directEvent?.type === 'create_event') {
      return [segment];
    }
  }

  // Split by comma or " ve " / " veya " / " hem "
  const parts = segment
    .replace(/,\s*/g, ' __CONJ__ ')
    .replace(/\s+\b(?:veya|ve|hem\s+de|hem)\b\s+/gi, ' __CONJ__ ')
    .split(/\s*__CONJ__\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length <= 1) return [segment];

  // Check for "manifest ve ajda pekkan" inside music (single track attribution)
  const fullParsed = parseSingleCommandClause(segment);
  if (fullParsed?.type === 'music' && fullParsed.operation === 'play_track') {
    const firstPartHasVerb = /\b(?:ac|kapat|durdur|sustur|gizle|goster|ayarla|yap|gec)\b/.test(
      normalizeCommonTypos(foldTurkish(parts[0]))
    );
    if (!firstPartHasVerb) {
      return [segment];
    }
  }

  // Case 1: Shared trailing verb on the last part ("Ses ve saliseyi kapat" -> "Ses kapat", "saliseyi kapat")
  const lastWords = parts[parts.length - 1].split(/\s+/).filter(Boolean);
  const lastWordNorm = normalizeCommonTypos(foldTurkish(lastWords[lastWords.length - 1] || ''));

  const earlierLackOwnVerb = parts.slice(0, -1).every((p) => {
    const pWords = normalizeCommonTypos(foldTurkish(p)).split(/\s+/);
    return !pWords.some((w) => TERMINAL_VERBS.has(w));
  });

  if (earlierLackOwnVerb && TERMINAL_VERBS.has(lastWordNorm)) {
    const distributed: string[] = [];
    for (let i = 0; i < parts.length - 1; i++) {
      distributed.push(`${parts[i]} ${lastWords[lastWords.length - 1]}`);
    }
    distributed.push(parts[parts.length - 1]);
    return distributed;
  }

  // Case 2: Each part is its own clause ("temayı aurora yap ve konfeti patlat")
  return parts;
}

function decomposeIntoClauses(singleLine: string): string[] {
  // 1. Protect decimal commas (1,5) before turning commas into separators
  const decimalProtected = singleLine.replace(/(\d),(\d)/g, '$1__DEC__$2');

  // 2. Replace explicit sequential connectors (including typos like "ardndan")
  const withConnectorsMarked = decimalProtected
    .replace(/\s*(?:;|->|=>|\|)\s*/g, ' __SEQ__ ')
    .replace(
      /\s+\b(?:ardından|ardndan|ardina|ardında|ardinan|ardndan|sonrasında|sonrasnda|ondan\s+sonra|bundan\s+sonra|daha\s+sonra|ayrıca|ayrica|ayrca|bir\s+de|bide)\b\s+/gi,
      ' __SEQ__ '
    );

  // Split "sonra" ONLY when NOT immediately following a duration ("dakika sonra", "yarım saat sonra")
  const rawSeqSegments = withConnectorsMarked
    .split(/\s*__SEQ__\s*/)
    .flatMap((seg) => {
      const words = seg.trim().split(/\s+/).filter(Boolean);
      const out: string[] = [];
      let buf: string[] = [];
      for (let i = 0; i < words.length; i++) {
        const wFold = normalizeCommonTypos(foldTurkish(words[i]));
        if (wFold === 'sonra' && i > 0) {
          const prevFold = normalizeCommonTypos(foldTurkish(words[i - 1]));
          const isDurationLater =
            /^(?:saat|dakika|dk|saniye|sn|gun|hafta|ay|yil)$/.test(prevFold) || /^\d+$/.test(prevFold);
          if (!isDurationLater && buf.length > 0) {
            out.push(buf.join(' '));
            buf = [];
            continue;
          }
        }
        buf.push(words[i]);
      }
      if (buf.length > 0) out.push(buf.join(' '));
      return out;
    })
    .map((s) => s.replace(/__DEC__/g, ',').trim())
    .filter(Boolean);

  // 3. Inside each sequential segment, split at implicit verb boundaries (e.g. "Sesi kapat temayı toz pembe yap")
  //    and distribute shared trailing verbs ("Ses ve saliseyi kapat")
  const finalClauses: string[] = [];
  for (const seg of rawSeqSegments) {
    const verbSplit = splitAtVerbBoundaries(seg);
    for (const vs of verbSplit) {
      const conjSplit = expandSharedVerbAndSplitConjunctions(vs);
      for (const cs of conjSplit) {
        // Re-check verb boundary in case a conjunction chunk still has 2 verbs
        for (const inner of splitAtVerbBoundaries(cs)) {
          if (inner.trim()) finalClauses.push(inner.trim());
        }
      }
    }
  }

  return finalClauses;
}

/**
 * Parses single OR complex chained Turkish sticky-note commands with zero AI/LLM calls.
 * Examples:
 * - "Ses ve saliseyi kapat" -> [sound(false), milliseconds(false)]
 * - "Sesi kapat temayı toz pembe yap ardndan manifestten hileli şarkısnı çal"
 *   -> [sound(false), theme('dustypink'), music(play_track 'Hileli')]
 */
export function parseNoteIntelligenceCommands(rawText: string): NoteIntelligenceCommand[] {
  const clean = cleanCommandText(rawText);
  if (clean.length < 3) return [];

  // Keep explicit slash /kronometre, /parti, /zar, /counttotutorialvidkapakfoto managed live by StickyNoteItem
  if (/^\/(?:kronometre|parti|zar|counttotutorialvidkapakfoto)(?:\s|$)/i.test(clean)) {
    return [];
  }

  const clauses = decomposeIntoClauses(clean);
  const commands: NoteIntelligenceCommand[] = [];

  for (const clause of clauses) {
    const parsed = parseSingleCommandClause(clause);
    if (parsed) {
      commands.push(parsed);
    }
  }

  // Fallback: if decomposition produced nothing, try whole sentence as one command
  if (commands.length === 0) {
    const whole = parseSingleCommandClause(clean);
    if (whole) commands.push(whole);
  }

  return commands;
}

export function parseNoteIntelligenceCommand(rawText: string): NoteIntelligenceCommand | null {
  const list = parseNoteIntelligenceCommands(rawText);
  return list.length > 0 ? list[0] : null;
}
