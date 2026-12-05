import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Gift,
  Sparkles,
  RotateCw,
  Trash2,
  Check,
  Music,
  Plus,
  Minus,
  Edit3,
  RotateCcw,
  FileText,
  Lightbulb,
  Wand2,
  Snowflake,
  Flame,
  MessageSquare,
} from 'lucide-react';
import {
  GiftBoxData,
  GiftDecorationType,
  GiftItemType,
  GiftNoteStyle,
  PlacedGiftDecoration,
  PlacedGiftItem,
} from '../types/giftBox';
import {
  GIFT_BOX_COLORS,
  GIFT_DECORATIONS_CATALOG,
  GIFT_ITEMS_CATALOG,
  GIFT_NOTE_STYLES,
  GIFT_RIBBON_COLORS,
  getSurpriseMessageForItem,
  renderGiftDecorationArtwork,
  renderGiftItemArtwork,
} from '../data/giftItems';
import { PRESET_SONGS, SongTrack } from '../utils/trackConstants';
import { musicAudioEngine } from '../utils/musicAudioEngine';
import { GiftVinylDisc, WrappedGiftBox } from './GiftBoxVisual';
import {
  playGiftItemTapSound,
  playGiftOpenSound,
  playGiftPackSound,
  playGiftSoundByType,
  playHoverClickSound,
} from '../utils/audio';
import { fireCelebrationConfetti } from '../utils/confetti';

interface GiftStudioModalProps {
  isOpen: boolean;
  initialMode: 'craft' | 'unwrap';
  savedGift: GiftBoxData | null;
  onSaveGift: (gift: GiftBoxData) => void;
  onClose: () => void;
}

function createEmptyDraft(existing?: GiftBoxData | null): GiftBoxData {
  if (existing) {
    return JSON.parse(JSON.stringify(existing)) as GiftBoxData;
  }
  return {
    id: `gift-${Date.now()}`,
    name: 'Yılbaşı Hediyem',
    boxColorId: 'crimson_velvet',
    ribbonColorId: 'gold_satin',
    hasFairyLights: true,
    hasSparkleAura: true,
    hasBoxSnow: true,
    hasCozyGlow: true,
    items: [
      {
        id: 'init-snow-globe',
        type: 'snow_globe',
        xPct: 30,
        yPct: 40,
        rotation: -6,
        scale: 1,
      },
      {
        id: 'init-vinyl',
        type: 'vinyl_record',
        xPct: 68,
        yPct: 36,
        rotation: 4,
        scale: 1,
        trackId: PRESET_SONGS[0]?.id,
      },
    ],
    decorations: [
      { id: 'dec-1', type: 'pine_sprig', xPct: 16, yPct: 18, rotation: -12, scale: 1 },
      { id: 'dec-2', type: 'gold_stars', xPct: 84, yPct: 17, rotation: 10, scale: 1 },
      { id: 'dec-3', type: 'snowflake_crystal', xPct: 18, yPct: 82, rotation: 0, scale: 0.95 },
    ],
    note: {
      enabled: true,
      toName: 'Sevgili Arkadaşıma',
      fromName: 'CountTo ile Sevgiler',
      message: 'Yeni yılda her saniyen mutluluk, müzik ve güzel anılarla dolsun!',
      style: 'cream',
      xPct: 50,
      yPct: 76,
      rotation: -2,
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export const GiftStudioModal: React.FC<GiftStudioModalProps> = ({
  isOpen,
  initialMode,
  savedGift,
  onSaveGift,
  onClose,
}) => {
  const [mode, setMode] = useState<'craft' | 'unwrap'>(initialMode);
  const [draft, setDraft] = useState<GiftBoxData>(() => createEmptyDraft(savedGift));
  const [craftPreviewOutside, setCraftPreviewOutside] = useState<boolean>(false);
  const [isPackingToSave, setIsPackingToSave] = useState<boolean>(false);

  // Selected entity for rotate / scale / delete in craft mode
  const [selectedRef, setSelectedRef] = useState<
    { kind: 'item'; id: string } | { kind: 'dec'; id: string } | { kind: 'note' } | null
  >(null);
  const [selectedVinylTrackId, setSelectedVinylTrackId] = useState<string>(
    PRESET_SONGS[0]?.id || ''
  );

  // Unwrap stage states
  const [unwrapStage, setUnwrapStage] = useState<'closed' | 'shaking' | 'unwrapping' | 'open'>(
    'closed'
  );
  const [activeAnimItemIds, setActiveAnimItemIds] = useState<Record<string, boolean>>({});
  const [tapCounts, setTapCounts] = useState<Record<string, number>>({});
  const [activeSurprise, setActiveSurprise] = useState<{
    itemId: string;
    title: string;
    message: string;
  } | null>(null);
  const [openedNoteExpanded, setOpenedNoteExpanded] = useState<boolean>(false);

  // Real CountTo music playback state
  const [musicState, setMusicState] = useState<{
    isPlaying: boolean;
    track: SongTrack | null;
  }>({ isPlaying: false, track: null });

  const boxContainerRef = useRef<HTMLDivElement | null>(null);
  const packTimerRef = useRef<number | null>(null);
  const unwrapTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const unsub = musicAudioEngine.subscribe((st) => {
      setMusicState({ isPlaying: st.isPlaying, track: st.track });
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setDraft(createEmptyDraft(savedGift));
      setCraftPreviewOutside(false);
      setIsPackingToSave(false);
      setSelectedRef(null);
      setUnwrapStage('closed');
      setOpenedNoteExpanded(false);
      setActiveAnimItemIds({});
      setTapCounts({});
      setActiveSurprise(null);
    }
    return () => {
      if (packTimerRef.current) window.clearTimeout(packTimerRef.current);
      unwrapTimersRef.current.forEach((t) => window.clearTimeout(t));
      unwrapTimersRef.current = [];
    };
  }, [isOpen, initialMode, savedGift]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (openedNoteExpanded) {
          setOpenedNoteExpanded(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, openedNoteExpanded, onClose]);

  const activeBoxColor = useMemo(
    () => GIFT_BOX_COLORS.find((c) => c.id === draft.boxColorId) || GIFT_BOX_COLORS[0],
    [draft.boxColorId]
  );

  const activeRibbonColor = useMemo(
    () => GIFT_RIBBON_COLORS.find((r) => r.id === draft.ribbonColorId) || GIFT_RIBBON_COLORS[0],
    [draft.ribbonColorId]
  );

  const activeNoteStyle = GIFT_NOTE_STYLES[draft.note.style] || GIFT_NOTE_STYLES.cream;

  // ==================== DRAG & DROP INSIDE VELVET BOX ====================
  const startDragEntity = useCallback(
    (
      e: React.PointerEvent<HTMLDivElement>,
      entity: { kind: 'item'; id: string } | { kind: 'dec'; id: string } | { kind: 'note' }
    ) => {
      if (mode !== 'craft' || craftPreviewOutside || isPackingToSave) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();

      setSelectedRef(entity);

      const container = boxContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();

      const moveHandler = (moveEvt: PointerEvent) => {
        const rawXPct = ((moveEvt.clientX - rect.left) / rect.width) * 100;
        const rawYPct = ((moveEvt.clientY - rect.top) / rect.height) * 100;
        const xPct = Math.max(12, Math.min(88, rawXPct));
        const yPct = Math.max(14, Math.min(86, rawYPct));

        setDraft((prev) => {
          if (entity.kind === 'item') {
            return {
              ...prev,
              items: prev.items.map((it) =>
                it.id === entity.id ? { ...it, xPct, yPct } : it
              ),
            };
          }
          if (entity.kind === 'dec') {
            return {
              ...prev,
              decorations: prev.decorations.map((d) =>
                d.id === entity.id ? { ...d, xPct, yPct } : d
              ),
            };
          }
          return {
            ...prev,
            note: { ...prev.note, xPct, yPct },
          };
        });
      };

      const upHandler = () => {
        window.removeEventListener('pointermove', moveHandler);
        window.removeEventListener('pointerup', upHandler);
      };

      window.addEventListener('pointermove', moveHandler);
      window.addEventListener('pointerup', upHandler);
    },
    [mode, craftPreviewOutside, isPackingToSave]
  );

  // ==================== ADD ITEMS & DECORATIONS ====================
  const handleAddItem = (type: GiftItemType) => {
    playGiftItemTapSound(0.11);
    setCraftPreviewOutside(false);

    const count = draft.items.length;
    const newItem: PlacedGiftItem = {
      id: `gi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      xPct: 26 + ((count * 19) % 48),
      yPct: 28 + ((count * 17) % 44),
      rotation: Math.round((Math.random() - 0.5) * 18),
      scale: 1,
      trackId: type === 'vinyl_record' ? selectedVinylTrackId : undefined,
    };

    setDraft((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
    setSelectedRef({ kind: 'item', id: newItem.id });
  };

  const handleAddDecoration = (type: GiftDecorationType) => {
    playGiftItemTapSound(0.09);
    setCraftPreviewOutside(false);

    const cornerCoords = [
      { x: 16, y: 18 },
      { x: 84, y: 18 },
      { x: 16, y: 82 },
      { x: 84, y: 82 },
      { x: 50, y: 15 },
      { x: 50, y: 86 },
    ];
    const spot = cornerCoords[draft.decorations.length % cornerCoords.length];

    const newDec: PlacedGiftDecoration = {
      id: `gd-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      xPct: spot.x,
      yPct: spot.y,
      rotation: Math.round((Math.random() - 0.5) * 28),
      scale: 1,
    };

    setDraft((prev) => ({
      ...prev,
      decorations: [...prev.decorations, newDec],
    }));
    setSelectedRef({ kind: 'dec', id: newDec.id });
  };

  // ==================== SELECTED ITEM TRANSFORMS ====================
  const adjustSelected = (action: 'rotate' | 'scaleUp' | 'scaleDown' | 'remove') => {
    if (!selectedRef) return;
    playHoverClickSound(0.06);

    setDraft((prev) => {
      if (selectedRef.kind === 'item') {
        if (action === 'remove') {
          return { ...prev, items: prev.items.filter((i) => i.id !== selectedRef.id) };
        }
        return {
          ...prev,
          items: prev.items.map((i) => {
            if (i.id !== selectedRef.id) return i;
            if (action === 'rotate') return { ...i, rotation: ((i.rotation + 15 + 180) % 360) - 180 };
            if (action === 'scaleUp') return { ...i, scale: Math.min(1.4, +(i.scale + 0.1).toFixed(2)) };
            return { ...i, scale: Math.max(0.7, +(i.scale - 0.1).toFixed(2)) };
          }),
        };
      }
      if (selectedRef.kind === 'dec') {
        if (action === 'remove') {
          return { ...prev, decorations: prev.decorations.filter((d) => d.id !== selectedRef.id) };
        }
        return {
          ...prev,
          decorations: prev.decorations.map((d) => {
            if (d.id !== selectedRef.id) return d;
            if (action === 'rotate') return { ...d, rotation: ((d.rotation + 20 + 180) % 360) - 180 };
            if (action === 'scaleUp') return { ...d, scale: Math.min(1.5, +(d.scale + 0.12).toFixed(2)) };
            return { ...d, scale: Math.max(0.7, +(d.scale - 0.12).toFixed(2)) };
          }),
        };
      }
      if (selectedRef.kind === 'note') {
        if (action === 'remove') {
          return { ...prev, note: { ...prev.note, enabled: false } };
        }
        if (action === 'rotate') {
          return { ...prev, note: { ...prev.note, rotation: prev.note.rotation + 6 } };
        }
      }
      return prev;
    });

    if (action === 'remove') {
      setSelectedRef(null);
    }
  };

  // ==================== SAVE & PACK INTO BOTTOM-RIGHT CORNER ====================
  const handleSaveAndPack = () => {
    if (isPackingToSave) return;
    setSelectedRef(null);
    setIsPackingToSave(true);
    playGiftPackSound(0.2);

    const finalGift: GiftBoxData = {
      ...draft,
      name: draft.name.trim() || 'Özel Hediye',
      updatedAt: Date.now(),
    };

    packTimerRef.current = window.setTimeout(() => {
      onSaveGift(finalGift);
      setIsPackingToSave(false);
    }, 620);
  };

  // ==================== UNWRAP CEREMONY SEQUENCE ====================
  const triggerUnwrapSequence = () => {
    if (unwrapStage !== 'closed') return;
    unwrapTimersRef.current.forEach((t) => window.clearTimeout(t));
    unwrapTimersRef.current = [];

    setUnwrapStage('shaking');
    playGiftOpenSound(0.22);

    const t1 = window.setTimeout(() => {
      setUnwrapStage('unwrapping');
      fireCelebrationConfetti();
    }, 340);

    const t2 = window.setTimeout(() => {
      setUnwrapStage('open');
    }, 840);

    unwrapTimersRef.current.push(t1, t2);
  };

  const handleToggleVinylTrack = (track: SongTrack) => {
    if (musicState.track?.id === track.id) {
      musicAudioEngine.togglePlayPause();
    } else {
      musicAudioEngine.play(track);
    }
  };

  const handleTapOpenItem = (item: PlacedGiftItem) => {
    const nextTap = (tapCounts[item.id] || 0) + 1;
    setTapCounts((prev) => ({ ...prev, [item.id]: nextTap }));

    if (item.type === 'vinyl_record') {
      const song = PRESET_SONGS.find((s) => s.id === item.trackId) || PRESET_SONGS[0];
      handleToggleVinylTrack(song);
      const surprise = getSurpriseMessageForItem(item.type, item.customMessage, nextTap - 1);
      setActiveSurprise({
        itemId: item.id,
        title: `${song.name} — ${song.artist}`,
        message: surprise.message,
      });
      return;
    }

    if (item.type === 'party_popper') {
      fireCelebrationConfetti();
    }

    playGiftSoundByType(item.type, 0.17);
    const surprise = getSurpriseMessageForItem(item.type, item.customMessage, nextTap - 1);
    setActiveSurprise({
      itemId: item.id,
      title: surprise.title,
      message: surprise.message,
    });

    setActiveAnimItemIds((prev) => ({ ...prev, [item.id]: true }));
    window.setTimeout(() => {
      setActiveAnimItemIds((prev) => ({ ...prev, [item.id]: false }));
    }, 1500);
  };

  // ==================== RENDER VELVET GIFT BOX INTERIOR ====================
  const renderVelvetBoxStage = (isUnwrappedView: boolean) => {
    const fairyLightCount = 20;

    return (
      <div className="relative flex flex-col items-center justify-center w-full">
        <motion.div
          ref={boxContainerRef}
          onClick={() => !isUnwrappedView && setSelectedRef(null)}
          initial={isUnwrappedView ? { scale: 0.78, opacity: 0, y: 18 } : false}
          animate={
            isPackingToSave
              ? {
                  scale: 0.16,
                  x: typeof window !== 'undefined' ? window.innerWidth * 0.42 : 420,
                  y: typeof window !== 'undefined' ? window.innerHeight * 0.42 : 340,
                  opacity: 0,
                  rotate: 8,
                }
              : { scale: 1, x: 0, y: 0, opacity: 1, rotate: 0 }
          }
          transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-[310px] h-[310px] sm:w-[430px] sm:h-[430px] md:w-[465px] md:h-[465px] rounded-3xl p-3 sm:p-4 shadow-[0_30px_90px_rgba(0,0,0,0.8)] select-none"
          style={{
            background: activeBoxColor.boxBg,
            border: `2px solid ${activeBoxColor.border}`,
            boxShadow: `0 28px 80px -15px ${activeBoxColor.glow}, inset 0 2px 6px rgba(255,255,255,0.28)`,
          }}
        >
          {/* Decorative Ribbon Tails draped on outer box rim */}
          <div
            className="absolute -top-1 left-1/2 -translate-x-1/2 w-12 h-4 rounded-b-md opacity-90 pointer-events-none"
            style={{ background: activeRibbonColor.main }}
          />
          <div
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-4 rounded-t-md opacity-90 pointer-events-none"
            style={{ background: activeRibbonColor.main }}
          />

          {/* Velvet Cushioned Interior Cavity */}
          <div
            className="relative w-full h-full rounded-2xl overflow-hidden shadow-[inset_0_14px_34px_rgba(0,0,0,0.85)] border border-white/10"
            style={{ background: activeBoxColor.innerVelvet }}
          >
            {/* Soft Tissue Paper Crinkle Rim */}
            <div
              className="absolute inset-0 pointer-events-none rounded-2xl border-[10px] border-white/[0.045]"
              style={{
                boxShadow: 'inset 0 0 36px rgba(0,0,0,0.65)',
              }}
            />

            {/* Optional Ambient Sparkle Aura */}
            {draft.hasSparkleAura && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[
                  { top: '16%', left: '22%', delay: 0 },
                  { top: '28%', left: '78%', delay: 0.7 },
                  { top: '65%', left: '19%', delay: 1.2 },
                  { top: '72%', left: '81%', delay: 0.4 },
                  { top: '48%', left: '48%', delay: 1.6 },
                ].map((sp, i) => (
                  <motion.div
                    key={i}
                    animate={{ opacity: [0.15, 0.9, 0.15], scale: [0.7, 1.25, 0.7] }}
                    transition={{
                      repeat: Infinity,
                      duration: 2.8,
                      delay: sp.delay,
                      ease: 'easeInOut',
                    }}
                    style={{ top: sp.top, left: sp.left }}
                    className="absolute w-2 h-2 rounded-full bg-amber-200 blur-[0.5px] shadow-[0_0_12px_#fde047]"
                  />
                ))}
              </div>
            )}

            {/* Optional Warm Cozy Hearth Glow */}
            {draft.hasCozyGlow && (
              <motion.div
                animate={{ opacity: [0.35, 0.68, 0.35] }}
                transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 20% 85%, rgba(251,146,60,0.34), transparent 52%), radial-gradient(circle at 82% 82%, rgba(245,158,11,0.28), transparent 50%)',
                }}
              />
            )}

            {/* Optional Box Interior Snowfall */}
            {draft.hasBoxSnow && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {Array.from({ length: 14 }).map((_, idx) => (
                  <motion.span
                    key={`bsnow-${idx}`}
                    initial={{ y: -16, opacity: 0 }}
                    animate={{
                      y: [0, 440],
                      x: [0, idx % 2 === 0 ? 14 : -14, 0],
                      opacity: [0, 0.85, 0],
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: 4.5 + (idx % 4) * 1.1,
                      delay: idx * 0.38,
                      ease: 'linear',
                    }}
                    style={{
                      left: `${6 + ((idx * 7.2) % 88)}%`,
                      top: '-6px',
                      width: idx % 3 === 0 ? '5px' : '3.5px',
                      height: idx % 3 === 0 ? '5px' : '3.5px',
                    }}
                    className="absolute rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                  />
                ))}
              </div>
            )}

            {/* Optional Warm Fairy Lights Perimeter */}
            {draft.hasFairyLights && (
              <div className="absolute inset-1.5 pointer-events-none rounded-xl">
                {Array.from({ length: fairyLightCount }).map((_, idx) => {
                  const side = Math.floor(idx / 5);
                  const pos = ((idx % 5) + 0.5) * 20;
                  const stylePos: React.CSSProperties =
                    side === 0
                      ? { top: '4px', left: `${pos}%` }
                      : side === 1
                      ? { right: '4px', top: `${pos}%` }
                      : side === 2
                      ? { bottom: '4px', left: `${pos}%` }
                      : { left: '4px', top: `${pos}%` };

                  return (
                    <motion.span
                      key={idx}
                      animate={{ opacity: [0.45, 1, 0.5], scale: [0.85, 1.15, 0.85] }}
                      transition={{
                        repeat: Infinity,
                        duration: 1.8 + (idx % 3) * 0.45,
                        delay: (idx % 4) * 0.25,
                      }}
                      style={stylePos}
                      className="absolute w-2 h-2 -ml-1 -mt-1 rounded-full bg-amber-200 shadow-[0_0_10px_#fbbf24]"
                    />
                  );
                })}
              </div>
            )}

            {/* Side & Corner Decorations Layer */}
            {draft.decorations.map((dec, idx) => {
              const isSelected = selectedRef?.kind === 'dec' && selectedRef.id === dec.id;
              return (
                <motion.div
                  key={dec.id}
                  initial={isUnwrappedView ? { scale: 0, opacity: 0 } : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: dec.scale, opacity: 1, rotate: dec.rotation }}
                  transition={{
                    type: 'spring',
                    stiffness: 320,
                    damping: 22,
                    delay: isUnwrappedView ? 0.06 * idx : 0,
                  }}
                  onPointerDown={(e) => startDragEntity(e, { kind: 'dec', id: dec.id })}
                  style={{
                    left: `${dec.xPct}%`,
                    top: `${dec.yPct}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 ${
                    !isUnwrappedView ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
                  } ${isSelected ? 'ring-2 ring-white/70 rounded-full p-0.5 bg-white/5' : ''}`}
                >
                  {renderGiftDecorationArtwork(dec.type)}
                </motion.div>
              );
            })}

            {/* Cute Physical Gift Items Layer (including CountTo Vinyl Record!) */}
            {draft.items.map((item, idx) => {
              const isSelected = selectedRef?.kind === 'item' && selectedRef.id === item.id;
              const isAnimActive = Boolean(activeAnimItemIds[item.id]);
              const trackObj =
                PRESET_SONGS.find((s) => s.id === item.trackId) || PRESET_SONGS[0];
              const isVinylPlayingHere =
                item.type === 'vinyl_record' &&
                musicState.isPlaying &&
                musicState.track?.id === trackObj.id;

              return (
                <motion.div
                  key={item.id}
                  initial={isUnwrappedView ? { scale: 0.4, opacity: 0, y: 20 } : { scale: 0.5, opacity: 0 }}
                  animate={{
                    scale: isAnimActive ? item.scale * 1.12 : item.scale,
                    opacity: 1,
                    rotate: isAnimActive ? [item.rotation, item.rotation - 8, item.rotation + 8, item.rotation] : item.rotation,
                    y: 0,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 20,
                    delay: isUnwrappedView ? 0.1 + idx * 0.09 : 0,
                  }}
                  onPointerDown={(e) => startDragEntity(e, { kind: 'item', id: item.id })}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isUnwrappedView) {
                      handleTapOpenItem(item);
                    } else {
                      setSelectedRef({ kind: 'item', id: item.id });
                    }
                  }}
                  style={{
                    left: `${item.xPct}%`,
                    top: `${item.yPct}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 ${
                    isUnwrappedView
                      ? 'cursor-pointer hover:scale-105 transition-transform'
                      : 'cursor-grab active:cursor-grabbing'
                  } ${isSelected ? 'ring-2 ring-cyan-300/80 rounded-2xl p-1 bg-white/5' : ''}`}
                >
                  {item.type === 'vinyl_record' ? (
                    <GiftVinylDisc
                      track={trackObj}
                      isPlaying={isVinylPlayingHere}
                      interactive={true}
                      onTogglePlay={() => handleToggleVinylTrack(trackObj)}
                    />
                  ) : (
                    renderGiftItemArtwork(item.type, { isActiveAnim: isAnimActive || isUnwrappedView })
                  )}
                </motion.div>
              );
            })}

            {/* Handwritten Gift Note Card Inside Box */}
            {draft.note.enabled && (
              <motion.div
                initial={isUnwrappedView ? { scale: 0.5, opacity: 0, y: 16 } : false}
                animate={{ scale: 1, opacity: 1, y: 0, rotate: draft.note.rotation }}
                transition={{ type: 'spring', stiffness: 280, damping: 22, delay: isUnwrappedView ? 0.3 : 0 }}
                onPointerDown={(e) => startDragEntity(e, { kind: 'note' })}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isUnwrappedView) {
                    playHoverClickSound(0.08);
                    setOpenedNoteExpanded(true);
                  } else {
                    setSelectedRef({ kind: 'note' });
                  }
                }}
                style={{
                  left: `${draft.note.xPct}%`,
                  top: `${draft.note.yPct}%`,
                  background: activeNoteStyle.bg,
                  color: activeNoteStyle.text,
                  borderColor: activeNoteStyle.border,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 w-[168px] sm:w-[194px] rounded-xl border px-3 py-2.5 shadow-[0_14px_30px_rgba(0,0,0,0.55)] ${
                  isUnwrappedView
                    ? 'cursor-pointer hover:scale-105 transition-transform'
                    : 'cursor-grab active:cursor-grabbing'
                } ${selectedRef?.kind === 'note' ? 'ring-2 ring-cyan-300' : ''}`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span
                    className="text-[9.5px] font-extrabold tracking-tight truncate"
                    style={{ color: activeNoteStyle.accent }}
                  >
                    {draft.note.toName || 'Sana Özel'}
                  </span>
                  <FileText className="w-3 h-3 shrink-0 opacity-60" />
                </div>
                <p className="text-[10.5px] leading-snug line-clamp-3 font-medium">
                  {draft.note.message || 'Mutlu Yıllar!'}
                </p>
                {draft.note.fromName && (
                  <div
                    className="text-[9px] mt-1.5 text-right font-semibold truncate"
                    style={{ color: activeNoteStyle.subtext }}
                  >
                    — {draft.note.fromName}
                  </div>
                )}
              </motion.div>
            )}

            {/* Empty Box Hint */}
            {draft.items.length === 0 && !draft.note.enabled && (
              <div className="absolute inset-0 flex items-center justify-center text-center p-6 pointer-events-none">
                <p className="text-xs sm:text-sm text-white/50 max-w-[220px]">
                  Sol ve sağ panellerden CountTo Plağı, sevimli eşyalar, süslemeler ve not ekle.
                </p>
              </div>
            )}
          </div>

          {/* Closing Lid Animation Overlay when Saving */}
          <AnimatePresence>
            {isPackingToSave && (
              <motion.div
                initial={{ y: -120, opacity: 0, scale: 1.06 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 z-40 rounded-3xl flex items-center justify-center border"
                style={{
                  background: activeBoxColor.lidBg,
                  borderColor: activeBoxColor.border,
                }}
              >
                <div
                  className="w-14 h-full opacity-95"
                  style={{ background: activeRibbonColor.main }}
                />
                <div
                  className="h-14 w-full absolute opacity-95"
                  style={{ background: activeRibbonColor.main }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Craft Selection Floating Adjust Bar */}
        {mode === 'craft' && selectedRef && !craftPreviewOutside && !isPackingToSave && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 flex flex-col items-center gap-2 w-full max-w-[465px]"
          >
            <div className="px-3 py-1.5 rounded-full bg-neutral-900/95 border border-white/15 backdrop-blur-xl flex items-center gap-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => adjustSelected('rotate')}
                className="px-2.5 py-1 rounded-full text-xs font-semibold text-neutral-200 hover:bg-white/10 flex items-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Döndür</span>
              </button>
              {selectedRef.kind !== 'note' && (
                <>
                  <button
                    type="button"
                    onClick={() => adjustSelected('scaleDown')}
                    className="p-1.5 rounded-full text-neutral-200 hover:bg-white/10 cursor-pointer"
                    title="Küçült"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustSelected('scaleUp')}
                    className="p-1.5 rounded-full text-neutral-200 hover:bg-white/10 cursor-pointer"
                    title="Büyüt"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <div className="w-px h-4 bg-white/10 mx-0.5" />
              <button
                type="button"
                onClick={() => adjustSelected('remove')}
                className="px-2.5 py-1 rounded-full text-xs font-semibold text-rose-400 hover:bg-rose-500/15 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Çıkar</span>
              </button>
            </div>

            {selectedRef.kind === 'item' && (() => {
              const selectedItem = draft.items.find((it) => it.id === selectedRef.id);
              if (!selectedItem) return null;
              return (
                <div className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-900/95 border border-white/15 shadow-lg">
                  <MessageSquare className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <input
                    type="text"
                    maxLength={140}
                    value={selectedItem.customMessage || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        items: prev.items.map((it) =>
                          it.id === selectedItem.id ? { ...it, customMessage: val } : it
                        ),
                      }));
                    }}
                    placeholder="Eşyaya tıklanınca çıkacak özel sürpriz mesaj (isteğe bağlı)..."
                    className="w-full bg-transparent text-xs text-white placeholder:text-neutral-500 focus:outline-none"
                  />
                </div>
              );
            })()}
          </motion.div>
        )}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="fixed inset-0 z-50 bg-[#07080c]/96 backdrop-blur-2xl flex flex-col overflow-hidden"
        >
          {/* Ambient radial aura matching chosen box color */}
          <div
            className="absolute inset-0 pointer-events-none opacity-45 transition-colors duration-500"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${activeBoxColor.glow}, transparent 62%)`,
            }}
          />

          {/* ==================== MODE 1: FULLSCREEN GIFT STUDIO ==================== */}
          {mode === 'craft' && (
            <div className="relative z-10 flex flex-col h-full w-full">
              {/* Top Studio Header Bar */}
              <header className="px-4 sm:px-6 py-3 border-b border-white/10 bg-black/40 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 min-w-0">
                  <div className="flex items-center gap-2 shrink-0">
                    <Gift className="w-5 h-5 text-amber-400" />
                    <span className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                      Hediye Kutusu Atölyesi
                    </span>
                  </div>

                  {/* Gift Name Input */}
                  <input
                    type="text"
                    value={draft.name}
                    maxLength={28}
                    onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Hediye kutusu adı..."
                    className="px-3 py-1.5 rounded-lg bg-white/[0.07] border border-white/15 focus:border-white/40 text-xs sm:text-sm font-semibold text-white placeholder:text-neutral-500 focus:outline-none w-44 sm:w-52"
                  />

                  {/* Box Color Picker Swatches */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-neutral-400 hidden md:inline">Kutu:</span>
                    {GIFT_BOX_COLORS.map((c) => {
                      const active = draft.boxColorId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          title={c.name}
                          onClick={() => {
                            playHoverClickSound(0.05);
                            setDraft((p) => ({ ...p, boxColorId: c.id }));
                          }}
                          className={`w-5 h-5 rounded-full border transition-transform cursor-pointer flex items-center justify-center ${
                            active ? 'scale-120 border-white ring-2 ring-white/30' : 'border-white/25 hover:scale-110'
                          }`}
                          style={{ background: c.lidBg }}
                        >
                          {active && <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Ribbon Color Swatches */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-neutral-400 hidden md:inline">Kurdele:</span>
                    {GIFT_RIBBON_COLORS.map((r) => {
                      const active = draft.ribbonColorId === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          title={r.name}
                          onClick={() => {
                            playHoverClickSound(0.05);
                            setDraft((p) => ({ ...p, ribbonColorId: r.id }));
                          }}
                          className={`w-4 h-4 rounded-sm rotate-45 border transition-transform cursor-pointer ${
                            active ? 'scale-125 border-white ring-2 ring-white/30' : 'border-white/25 hover:scale-110'
                          }`}
                          style={{ backgroundColor: r.main }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Right Primary Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playHoverClickSound(0.06);
                      setSelectedRef(null);
                      setDraft((p) => ({
                        ...p,
                        items: [],
                        decorations: [],
                      }));
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Temizle
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    İptal
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAndPack}
                    disabled={isPackingToSave}
                    className="px-4 py-1.5 rounded-lg text-xs font-bold text-neutral-950 bg-amber-400 hover:bg-amber-300 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-lg whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
                    <span>Kaydet ve Köşeye Koy</span>
                  </button>
                </div>
              </header>

              {/* Main 3-Column Studio Body */}
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[290px_1fr_300px] overflow-y-auto lg:overflow-hidden">
                {/* LEFT DOCK: CountTo Vinyl + Hand-Crafted Cute Items */}
                <aside className="border-b lg:border-b-0 lg:border-r border-white/10 bg-black/25 p-4 flex flex-col gap-4 lg:overflow-y-auto">
                  {/* CountTo Plağı Section */}
                  <div className="rounded-xl border border-white/12 bg-white/[0.04] p-3 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <Music className="w-3.5 h-3.5 text-cyan-400" />
                        <span>CountTo Plağı</span>
                      </div>
                      <span className="text-[10px] text-neutral-400">Çalabilir Hediye</span>
                    </div>

                    <select
                      value={selectedVinylTrackId}
                      onChange={(e) => setSelectedVinylTrackId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                    >
                      {PRESET_SONGS.map((song) => (
                        <option key={song.id} value={song.id} className="bg-neutral-900 text-white">
                          {song.name} — {song.artist}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleAddItem('vinyl_record')}
                      className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Plağa Kutuya Ekle</span>
                    </button>
                  </div>

                  {/* Interactive Toys & Music Boxes */}
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xs font-bold text-neutral-300 tracking-wide">
                      Etkileşimli Oyuncak & Müzik
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {GIFT_ITEMS_CATALOG.filter(
                        (it) => it.type !== 'vinyl_record' && it.category === 'music_toy'
                      ).map((item) => (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => handleAddItem(item.type)}
                          className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.11] border border-white/10 hover:border-white/25 transition-all flex flex-col items-center text-center gap-1.5 cursor-pointer group active:scale-95"
                        >
                          <div className="scale-75 -my-2 transition-transform group-hover:scale-90">
                            {renderGiftItemArtwork(item.type)}
                          </div>
                          <span className="text-[11px] font-semibold text-neutral-200 leading-tight">
                            {item.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cozy Winter & New Year Classics */}
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xs font-bold text-neutral-300 tracking-wide">
                      Sıcak Kış & Yılbaşı Klasikleri
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {GIFT_ITEMS_CATALOG.filter(
                        (it) => it.category === 'winter_classic'
                      ).map((item) => (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => handleAddItem(item.type)}
                          className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.11] border border-white/10 hover:border-white/25 transition-all flex flex-col items-center text-center gap-1.5 cursor-pointer group active:scale-95"
                        >
                          <div className="scale-75 -my-2 transition-transform group-hover:scale-90">
                            {renderGiftItemArtwork(item.type)}
                          </div>
                          <span className="text-[11px] font-semibold text-neutral-200 leading-tight">
                            {item.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </aside>

                {/* CENTER STAGE: Interactive Gift Box Interior / Exterior Preview */}
                <main className="p-4 sm:p-6 flex flex-col items-center justify-center relative min-h-[420px]">
                  {/* Mode Switcher: Edit Inside vs Preview Outside */}
                  <div className="mb-4 p-1 rounded-full bg-neutral-900/90 border border-white/10 flex items-center gap-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        playHoverClickSound(0.05);
                        setCraftPreviewOutside(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        !craftPreviewOutside
                          ? 'bg-white text-neutral-950 font-bold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      Kutu İçi (Süsle)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playHoverClickSound(0.05);
                        setSelectedRef(null);
                        setCraftPreviewOutside(true);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        craftPreviewOutside
                          ? 'bg-white text-neutral-950 font-bold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      Dış Paket Önizleme
                    </button>
                  </div>

                  {craftPreviewOutside ? (
                    <div className="py-6 flex flex-col items-center gap-4">
                      <WrappedGiftBox
                        boxColor={activeBoxColor}
                        ribbonColor={activeRibbonColor}
                        label={draft.name || 'Özel Hediye'}
                        size="hero"
                        unwrapStage="closed"
                      />
                      <p className="text-xs text-neutral-400">
                        Köşede ve açılışta böyle görünecek
                      </p>
                    </div>
                  ) : (
                    renderVelvetBoxStage(false)
                  )}
                </main>

                {/* RIGHT DOCK: Side Decorations + Custom Handwritten Note */}
                <aside className="border-t lg:border-t-0 lg:border-l border-white/10 bg-black/25 p-4 flex flex-col gap-4 lg:overflow-y-auto">
                  {/* Ambient Lights, Sparkles, Box Snow & Cozy Hearth Glow */}
                  <div className="rounded-xl border border-white/12 bg-white/[0.04] p-3 flex flex-col gap-2">
                    <h3 className="text-xs font-bold text-neutral-300">Kutu Atmosferi</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playHoverClickSound(0.05);
                          setDraft((p) => ({ ...p, hasFairyLights: !p.hasFairyLights }));
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          draft.hasFairyLights
                            ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                            : 'bg-white/5 border-white/10 text-neutral-400'
                        }`}
                      >
                        <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                        <span>Peri Işıkları</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playHoverClickSound(0.05);
                          setDraft((p) => ({ ...p, hasSparkleAura: !p.hasSparkleAura }));
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          draft.hasSparkleAura
                            ? 'bg-cyan-400/20 border-cyan-400/50 text-cyan-200'
                            : 'bg-white/5 border-white/10 text-neutral-400'
                        }`}
                      >
                        <Wand2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Parıltı Tozu</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playHoverClickSound(0.05);
                          setDraft((p) => ({ ...p, hasBoxSnow: !p.hasBoxSnow }));
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          draft.hasBoxSnow
                            ? 'bg-sky-400/20 border-sky-400/50 text-sky-200'
                            : 'bg-white/5 border-white/10 text-neutral-400'
                        }`}
                      >
                        <Snowflake className="w-3.5 h-3.5 shrink-0" />
                        <span>Kutu İçi Kar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playHoverClickSound(0.05);
                          setDraft((p) => ({ ...p, hasCozyGlow: !p.hasCozyGlow }));
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          draft.hasCozyGlow
                            ? 'bg-orange-400/20 border-orange-400/50 text-orange-200'
                            : 'bg-white/5 border-white/10 text-neutral-400'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5 shrink-0" />
                        <span>Sıcak Hale</span>
                      </button>
                    </div>
                  </div>

                  {/* Side / Corner Ornaments */}
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xs font-bold text-neutral-300">Kenar & Köşe Süsleri</h3>
                    <div className="grid grid-cols-3 gap-1.5">
                      {GIFT_DECORATIONS_CATALOG.map((dec) => (
                        <button
                          key={dec.type}
                          type="button"
                          onClick={() => handleAddDecoration(dec.type)}
                          className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.11] border border-white/10 hover:border-white/25 transition-all flex flex-col items-center gap-1 cursor-pointer active:scale-95"
                        >
                          <div className="scale-75 -my-1.5">
                            {renderGiftDecorationArtwork(dec.type)}
                          </div>
                          <span className="text-[10px] font-medium text-neutral-300 text-center leading-tight">
                            {dec.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Handwritten Gift Note Card Editor */}
                  <div className="rounded-xl border border-white/12 bg-white/[0.04] p-3 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-rose-400" />
                        <span>Hediye Notu</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            note: { ...p.note, enabled: !p.note.enabled },
                          }))
                        }
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold cursor-pointer transition-colors ${
                          draft.note.enabled
                            ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                            : 'bg-white/10 text-neutral-400'
                        }`}
                      >
                        {draft.note.enabled ? 'Açık' : 'Kapalı'}
                      </button>
                    </div>

                    {draft.note.enabled && (
                      <>
                        {/* Note Card Theme Swatches */}
                        <div className="flex items-center gap-1.5">
                          {(Object.keys(GIFT_NOTE_STYLES) as GiftNoteStyle[]).map((styleKey) => {
                            const st = GIFT_NOTE_STYLES[styleKey];
                            const isSel = draft.note.style === styleKey;
                            return (
                              <button
                                key={styleKey}
                                type="button"
                                title={st.name}
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    note: { ...p.note, style: styleKey },
                                  }))
                                }
                                className={`flex-1 h-5 rounded-md border transition-transform cursor-pointer ${
                                  isSel ? 'ring-2 ring-white scale-105' : 'opacity-75 hover:opacity-100'
                                }`}
                                style={{ background: st.bg, borderColor: st.border }}
                              />
                            );
                          })}
                        </div>

                        <input
                          type="text"
                          value={draft.note.toName}
                          maxLength={32}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              note: { ...p.note, toName: e.target.value },
                            }))
                          }
                          placeholder="Kime (ör. Sevgili Can)"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-black/45 border border-white/12 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/35"
                        />

                        <textarea
                          rows={3}
                          value={draft.note.message}
                          maxLength={220}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              note: { ...p.note, message: e.target.value },
                            }))
                          }
                          placeholder="Hediye mesajını yaz..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-black/45 border border-white/12 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/35 resize-none"
                        />

                        <input
                          type="text"
                          value={draft.note.fromName}
                          maxLength={32}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              note: { ...p.note, fromName: e.target.value },
                            }))
                          }
                          placeholder="Kimden"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-black/45 border border-white/12 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/35"
                        />
                      </>
                    )}
                  </div>
                </aside>
              </div>
            </div>
          )}

          {/* ==================== MODE 2: CINEMATIC UNWRAP EXPERIENCE ==================== */}
          {mode === 'unwrap' && (
            <div className="relative z-10 flex flex-col items-center justify-between h-full w-full p-4 sm:p-8">
              {/* Top Minimal Title & Close */}
              <div className="w-full max-w-4xl flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight truncate">
                    {draft.name || 'Özel Hediye'}
                  </h2>
                  <p className="text-xs text-neutral-400">
                    {unwrapStage === 'open'
                      ? 'Eşyalara ve nota dokunarak inceleyebilir, plağı çalabilirsin'
                      : 'Açmak için hediye kutusuna veya kurdeleye dokun'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Kapat"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Center Stage: Wrapped Box -> Lid Burst -> Open Velvet Box */}
              <div className="flex-1 flex flex-col items-center justify-center w-full">
                {unwrapStage !== 'open' ? (
                  <motion.div
                    initial={{ scale: 0.72, opacity: 0, y: 24 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                    className="flex flex-col items-center gap-6"
                  >
                    <WrappedGiftBox
                      boxColor={activeBoxColor}
                      ribbonColor={activeRibbonColor}
                      label={draft.name}
                      size="hero"
                      unwrapStage={unwrapStage}
                      onClick={triggerUnwrapSequence}
                    />

                    {unwrapStage === 'closed' && (
                      <motion.button
                        type="button"
                        onClick={triggerUnwrapSequence}
                        animate={{ y: [0, -4, 0] }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                        className="px-5 py-2.5 rounded-full bg-white text-neutral-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xl hover:brightness-95 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span>Hediyeyi Aç</span>
                      </motion.button>
                    )}
                  </motion.div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 w-full">
                    {renderVelvetBoxStage(true)}

                    {/* Floating Surprise Message Card revealed when tapping an interactive gift item */}
                    <AnimatePresence mode="wait">
                      {activeSurprise && (
                        <motion.div
                          key={`${activeSurprise.itemId}-${activeSurprise.message}`}
                          initial={{ opacity: 0, y: 10, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.96 }}
                          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                          className="w-full max-w-[465px] rounded-2xl bg-neutral-900/92 border border-amber-300/30 px-4 py-3 shadow-[0_14px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-amber-300 tracking-tight">
                              {activeSurprise.title}
                            </div>
                            <p className="text-xs sm:text-sm text-neutral-100 leading-relaxed mt-0.5">
                              {activeSurprise.message}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveSurprise(null)}
                            aria-label="Mesajı kapat"
                            className="p-1 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              {/* Bottom Unwrap Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {unwrapStage === 'open' && (
                  <button
                    type="button"
                    onClick={() => {
                      playHoverClickSound(0.06);
                      setActiveSurprise(null);
                      setUnwrapStage('closed');
                    }}
                    className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Tekrar Paketle</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playHoverClickSound(0.06);
                    setMode('craft');
                  }}
                  className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Kutuyu Düzenle / Yeni Tasarla</span>
                </button>
              </div>

              {/* Full Readable Note Overlay when tapped inside opened gift */}
              <AnimatePresence>
                {openedNoteExpanded && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setOpenedNoteExpanded(false)}
                    className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
                  >
                    <motion.div
                      initial={{ scale: 0.84, opacity: 0, rotate: -3 }}
                      animate={{ scale: 1, opacity: 1, rotate: 0 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        background: activeNoteStyle.bg,
                        color: activeNoteStyle.text,
                        borderColor: activeNoteStyle.border,
                      }}
                      className="w-full max-w-md rounded-2xl border-2 p-6 sm:p-7 shadow-2xl relative"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenedNoteExpanded(false)}
                        className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-black/10 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      <div
                        className="text-sm font-extrabold tracking-tight mb-3"
                        style={{ color: activeNoteStyle.accent }}
                      >
                        {draft.note.toName || 'Sana Özel'}
                      </div>
                      <p className="text-base sm:text-lg leading-relaxed font-medium whitespace-pre-wrap">
                        {draft.note.message}
                      </p>
                      {draft.note.fromName && (
                        <div
                          className="text-sm font-bold mt-6 text-right"
                          style={{ color: activeNoteStyle.subtext }}
                        >
                          — {draft.note.fromName}
                        </div>
                      )}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
