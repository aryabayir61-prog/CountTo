import petalSleeveArt from '../assets/images/petal_vinyl_sleeve_1798267326754.jpg';
import petalLabelArt from '../assets/images/petal_vinyl_label_1798267327602.jpg';

export type PetalPressingId = 'opal' | 'silver' | 'rosewater';
export type PetalVinylSide = 'A' | 'B';

export interface PetalPressingConfig {
  id: PetalPressingId;
  label: string;
  turkishLabel: string;
  swatch: string;
  pressingSpec: string;
  /** Core translucent wax gradient */
  waxRadial: string;
  /** Grooves repeating radial pattern */
  groovePattern: string;
  /** Conic marbling / pearl swirl overlay */
  marbleConic: string;
  /** Outer translucent bevel rim color */
  rimColor: string;
  /** Ambient studio backdrop tint */
  ambientPrimary: string;
  ambientSecondary: string;
  /** Dead-wax engraved runout ink color */
  etchInk: string;
  /** Side-B botanical etching line color */
  sideBEtchStroke: string;
  /** Pressed floral petals suspended inside the vinyl wax */
  petalColors: [string, string, string];
  /** Center paper label soft tint overlay */
  labelTint: string;
  labelInk: string;
  labelMutedInk: string;
  labelBorder: string;
  /** Tonearm metal accent */
  tonearmGradient: string;
  spindleGradient: string;
  stylusGlow: string;
  /** Floating ambient petals color */
  ambientPetalFill: string;
  ambientPetalEdge: string;
  swatchBorder: string;
}

export const PETAL_SLEEVE_ART = petalSleeveArt;
export const PETAL_LABEL_ART = petalLabelArt;

export const PETAL_PRESSINGS: Record<PetalPressingId, PetalPressingConfig> = {
  opal: {
    id: 'opal',
    label: 'Opal',
    turkishLabel: 'Opal Beyaz',
    swatch: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #e7e2e8 52%, #b8b3bc 100%)',
    swatchBorder: 'rgba(255,255,255,0.5)',
    pressingSpec: '180g Yarı Saydam Opal Mermer Plak · İçinde Kurutulmuş Yaprak Baskı',
    waxRadial:
      'radial-gradient(circle at 46% 42%, rgba(255,255,255,0.92) 0%, rgba(235,230,236,0.88) 32%, rgba(203,198,208,0.84) 64%, rgba(164,158,170,0.9) 88%, rgba(226,222,230,0.95) 100%)',
    groovePattern:
      'repeating-radial-gradient(circle at center, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.03) 1.3px, rgba(72,66,78,0.16) 2.2px, rgba(255,255,255,0.08) 3.1px)',
    marbleConic:
      'conic-gradient(from 18deg at 48% 50%, rgba(255,255,255,0.45) 0deg, rgba(242,217,228,0.28) 42deg, rgba(200,214,226,0.22) 96deg, rgba(255,255,255,0.52) 152deg, rgba(212,204,222,0.3) 208deg, rgba(244,232,226,0.32) 268deg, rgba(206,216,222,0.22) 318deg, rgba(255,255,255,0.45) 360deg)',
    rimColor: 'rgba(255,255,255,0.72)',
    ambientPrimary: '#d8cfd6',
    ambientSecondary: '#8c838f',
    etchInk: 'rgba(58, 52, 62, 0.56)',
    sideBEtchStroke: 'rgba(68, 60, 74, 0.36)',
    petalColors: ['rgba(255,255,255,0.78)', 'rgba(241,219,227,0.68)', 'rgba(218,212,224,0.6)'],
    labelTint: 'rgba(250, 246, 244, 0.52)',
    labelInk: '#241f25',
    labelMutedInk: '#5c525e',
    labelBorder: 'rgba(54, 46, 58, 0.24)',
    tonearmGradient: 'linear-gradient(90deg, #bdb5b8 0%, #faf6f4 45%, #8a8288 100%)',
    spindleGradient: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #d4ccd0 48%, #5e555d 100%)',
    stylusGlow: '#fce7f3',
    ambientPetalFill: 'rgba(246, 238, 242, 0.55)',
    ambientPetalEdge: 'rgba(255, 255, 255, 0.72)',
  },
  silver: {
    id: 'silver',
    label: 'Silver',
    turkishLabel: 'Gümüş Duman',
    swatch: 'radial-gradient(circle at 35% 30%, #e4e4e7 0%, #71717a 58%, #27272a 100%)',
    swatchBorder: 'rgba(212,212,216,0.45)',
    pressingSpec: '180g Dumanlı Gümüş Jelatin Plak · El İşçiliği Metalik Oyma',
    waxRadial:
      'radial-gradient(circle at 46% 42%, rgba(182,184,190,0.88) 0%, rgba(112,114,122,0.88) 38%, rgba(56,58,64,0.92) 72%, rgba(30,31,36,0.96) 95%, rgba(150,152,160,0.82) 100%)',
    groovePattern:
      'repeating-radial-gradient(circle at center, rgba(255,255,255,0.09) 0px, rgba(16,16,20,0.22) 1.4px, rgba(212,212,220,0.13) 2.2px, rgba(20,20,24,0.24) 3.1px)',
    marbleConic:
      'conic-gradient(from 40deg at 50% 50%, rgba(255,255,255,0.18) 0deg, rgba(140,144,154,0.16) 54deg, rgba(20,20,24,0.24) 118deg, rgba(244,244,248,0.22) 182deg, rgba(90,94,104,0.14) 246deg, rgba(22,22,26,0.24) 310deg, rgba(255,255,255,0.18) 360deg)',
    rimColor: 'rgba(228,228,231,0.52)',
    ambientPrimary: '#9497a1',
    ambientSecondary: '#2d2f36',
    etchInk: 'rgba(235, 236, 240, 0.56)',
    sideBEtchStroke: 'rgba(228, 228, 235, 0.36)',
    petalColors: ['rgba(244,244,248,0.34)', 'rgba(202,204,214,0.28)', 'rgba(164,168,178,0.24)'],
    labelTint: 'rgba(238, 238, 240, 0.72)',
    labelInk: '#18181b',
    labelMutedInk: '#4b4b54',
    labelBorder: 'rgba(24, 24, 27, 0.28)',
    tonearmGradient: 'linear-gradient(90deg, #9ca3af 0%, #f4f4f5 45%, #52525b 100%)',
    spindleGradient: 'radial-gradient(circle at 35% 30%, #f4f4f5 0%, #a1a1aa 50%, #27272a 100%)',
    stylusGlow: '#f4f4f5',
    ambientPetalFill: 'rgba(220, 222, 228, 0.42)',
    ambientPetalEdge: 'rgba(255, 255, 255, 0.5)',
  },
  rosewater: {
    id: 'rosewater',
    label: 'Rosewater',
    turkishLabel: 'Gül Suyu',
    swatch: 'radial-gradient(circle at 35% 30%, #fff1f2 0%, #e7b8c6 56%, #9d6878 100%)',
    swatchBorder: 'rgba(253,164,175,0.45)',
    pressingSpec: '180g Yarı Saydam Gül Kuvarsı Plak · Şampanya Yaprak Serpmeli',
    waxRadial:
      'radial-gradient(circle at 46% 42%, rgba(255,244,246,0.92) 0%, rgba(235,204,214,0.88) 34%, rgba(199,154,168,0.86) 66%, rgba(154,108,124,0.92) 90%, rgba(238,210,220,0.95) 100%)',
    groovePattern:
      'repeating-radial-gradient(circle at center, rgba(255,255,255,0.13) 0px, rgba(255,240,245,0.03) 1.3px, rgba(105,54,72,0.16) 2.2px, rgba(255,236,242,0.07) 3.1px)',
    marbleConic:
      'conic-gradient(from 12deg at 50% 50%, rgba(255,248,248,0.42) 0deg, rgba(232,174,192,0.34) 48deg, rgba(255,228,220,0.28) 106deg, rgba(255,248,250,0.44) 174deg, rgba(186,132,150,0.28) 232deg, rgba(246,204,216,0.32) 298deg, rgba(255,248,248,0.42) 360deg)',
    rimColor: 'rgba(255,228,236,0.75)',
    ambientPrimary: '#d5a9b6',
    ambientSecondary: '#7a4b5a',
    etchInk: 'rgba(82, 42, 56, 0.58)',
    sideBEtchStroke: 'rgba(98, 52, 68, 0.38)',
    petalColors: ['rgba(255,250,252,0.82)', 'rgba(251,207,218,0.72)', 'rgba(226,178,194,0.62)'],
    labelTint: 'rgba(255, 244, 246, 0.52)',
    labelInk: '#341d25',
    labelMutedInk: '#744b59',
    labelBorder: 'rgba(84, 42, 56, 0.24)',
    tonearmGradient: 'linear-gradient(90deg, #d7b2a8 0%, #fff3ef 45%, #9f756a 100%)',
    spindleGradient: 'radial-gradient(circle at 35% 30%, #fff5f2 0%, #dfb8ae 50%, #7d534a 100%)',
    stylusGlow: '#fecdd3',
    ambientPetalFill: 'rgba(252, 222, 232, 0.52)',
    ambientPetalEdge: 'rgba(255, 245, 248, 0.72)',
  },
};

export const PETAL_EDITION_META = {
  catalogNumber: 'CT-LP-008',
  releaseYear: '2026',
  releaseDate: '31 Temmuz 2026',
  label: 'Republic Records · Babydoll Music',
  album: 'petal',
  artist: 'ariana grande',
  title: 'petal',
  durationLabel: '3:04',
  speedLabel: '33⅓ RPM',
  weightLabel: '180g Heavyweight',
  editionLabel: 'CountTo Özel Baskı',
  matrixSideA: 'CT-008-A  "petal in the pavement"  33⅓ RPM  BAB-08',
  matrixSideB: 'CT-008-B  "this record in rotation"  33⅓ RPM  BAB-08',
  credits: [
    'Yazarlar: Ariana Grande, Max Martin, Ilya Salmanzadeh',
    'Prodüksiyon: Max Martin · Ilya · Ariana Grande',
    'Albüm: petal (8. Stüdyo Albümü)',
    'Katalog: CT-LP-008 · Sınırlı Koleksiyon Baskısı',
  ],
  quote: '“petal in the pavement — this record in rotation”',
  linerNote:
    'Kaldırımda yağmur sonrası tek bir beyaz yaprak gibi: minimalist gümüş-jelatin estetiği, yarı saydam opal mermer baskısı ve iğne her dönüşte dead-wax üzerine işlenmiş el kazıması notlarıyla Ariana Grande’nin “petal” parçası için hazırlanmış özel CountTo koleksiyon plağı.',
};

const PETAL_PRESSING_STORAGE_KEY = 'countto_petal_pressing';
const PETAL_SIDE_STORAGE_KEY = 'countto_petal_side';

export function loadPetalPressing(): PetalPressingId {
  return 'silver';
}

export function savePetalPressing(id: PetalPressingId): void {
  try {
    localStorage.setItem(PETAL_PRESSING_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function loadPetalSide(): PetalVinylSide {
  try {
    const val = localStorage.getItem(PETAL_SIDE_STORAGE_KEY);
    if (val === 'A' || val === 'B') return val;
  } catch {
    // Ignore storage errors
  }
  return 'A';
}

export function savePetalSide(side: PetalVinylSide): void {
  try {
    localStorage.setItem(PETAL_SIDE_STORAGE_KEY, side);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Matches Ariana Grande's "petal" regardless of whether played from PRESET_SONGS,
 * YouTube search, or cached playlists.
 */
export function isPetalTrack(
  track: { id?: string; name?: string; artist?: string; youtubeId?: string } | null | undefined
): boolean {
  if (!track) return false;
  if (track.id === 'ariana-grande-petal' || track.youtubeId === '4mQyEqbaUOU') {
    return true;
  }
  const name = (track.name || '').toLowerCase().trim();
  const artist = (track.artist || '').toLowerCase().trim();
  const mentionsPetal = /\bpetal\b/.test(name);
  const mentionsAriana = artist.includes('ariana') || name.includes('ariana');
  return mentionsPetal && mentionsAriana;
}
