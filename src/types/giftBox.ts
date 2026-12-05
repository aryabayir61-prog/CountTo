export type GiftItemType =
  | 'vinyl_record'
  | 'snow_globe'
  | 'hot_cocoa'
  | 'teddy_bear'
  | 'star_lantern'
  | 'polaroid'
  | 'candy_cane'
  | 'mini_snowman'
  | 'heart_crystal'
  | 'music_box'
  | 'fortune_cookie'
  | 'mini_camera'
  | 'wish_bottle'
  | 'party_popper'
  | 'gingerbread_house'
  | 'scented_candle'
  | 'holiday_stocking'
  | 'mini_pine_tree';

export type GiftDecorationType =
  | 'pine_sprig'
  | 'gold_stars'
  | 'snowflake_crystal'
  | 'holly_berries'
  | 'mini_bow'
  | 'bell_ornament'
  | 'cinnamon_orange'
  | 'peppermint_swirl'
  | 'north_star'
  | 'wax_seal'
  | 'confetti_cluster'
  | 'mistletoe';

export type GiftNoteStyle = 'cream' | 'midnight_gold' | 'mint_frost' | 'blush_rose';

export interface PlacedGiftItem {
  id: string;
  type: GiftItemType;
  xPct: number; // 10..90 inside box interior
  yPct: number; // 12..88 inside box interior
  rotation: number; // -25..25 deg
  scale: number; // 0.75..1.35
  trackId?: string; // If type === 'vinyl_record', chosen SongTrack id
  customMessage?: string; // Optional user-written surprise message revealed on tap
}

export interface PlacedGiftDecoration {
  id: string;
  type: GiftDecorationType;
  xPct: number;
  yPct: number;
  rotation: number;
  scale: number;
}

export interface GiftNoteCard {
  enabled: boolean;
  toName: string;
  fromName: string;
  message: string;
  style: GiftNoteStyle;
  xPct: number;
  yPct: number;
  rotation: number;
}

export interface GiftBoxData {
  id: string;
  name: string; // Hediye kutusu adı (köşede etiket olarak görünür)
  boxColorId: string;
  ribbonColorId: string;
  hasFairyLights: boolean;
  hasSparkleAura: boolean;
  hasBoxSnow?: boolean;
  hasCozyGlow?: boolean;
  items: PlacedGiftItem[];
  decorations: PlacedGiftDecoration[];
  note: GiftNoteCard;
  createdAt: number;
  updatedAt: number;
}
