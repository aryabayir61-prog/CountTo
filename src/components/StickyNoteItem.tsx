import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  MoreHorizontal,
  X,
  Bold,
  Italic,
  Underline,
  Palette,
  Check,
  Sticker,
  Sparkles,
  Search,
  Loader2,
  RefreshCw,
  Timer,
} from 'lucide-react';
import { StickyNote, NoteSticker, NoteGif } from '../types/stickyNote';
import { ThemeConfig } from '../types/countdown';
import { playPaperTearSound, playHoverClickSound, playCelebrationChime, playLiquidPopSound } from '../utils/audio';
import { fireCelebrationConfetti } from '../utils/confetti';
import { STICKERS, STICKER_CATEGORIES, StickerDefinition } from '../data/stickers';
import {
  parseNoteIntelligenceCommands,
  NoteIntelligenceCommand,
  foldTurkish,
} from '../utils/noteIntelligence';

function endsWithIncompleteConnector(rawText: string): boolean {
  const trimmed = rawText.replace(/\u200B/g, '').trim();
  if (!trimmed) return false;
  if (/[,;+\->|]$/.test(trimmed)) return true;
  const lastWord = foldTurkish(trimmed.split(/\s+/).pop() || '');
  return [
    've',
    'veya',
    'ardindan',
    'ardndan',
    'sonra',
    'sonrasinda',
    'ayrica',
    'hem',
    'ile',
    'adi',
    'ismi',
    'saat',
    'temayi',
    'temasi',
  ].includes(lastWord);
}

interface GifSearchResult {
  id: string;
  url: string;
  previewUrl: string;
  title: string;
}

const GIF_QUICK_TAGS: { id: string; label: string; query: string }[] = [
  { id: 'trend', label: 'Trend', query: '' },
  { id: 'kahve', label: 'Kahve', query: 'kahve' },
  { id: 'kedi', label: 'Kedi', query: 'kedi' },
  { id: 'ders', label: 'Ders', query: 'ders çalışma' },
  { id: 'kutlama', label: 'Kutlama', query: 'kutlama' },
  { id: 'alkis', label: 'Alkış', query: 'alkış' },
  { id: 'dans', label: 'Dans', query: 'dans' },
  { id: 'mutlu', label: 'Mutlu', query: 'mutlu' },
];

function parseKronometreCommand(rawText: string): {
  matched: boolean;
  presetMs: number;
  label?: string;
} {
  const normalized = rawText.replace(/\u200B/g, '').trimStart();
  const firstLine = (normalized.split(/\r?\n/)[0] || '').trim();
  const cmdMatch = firstLine.match(/^\/kronometre(?:\s+(.*))?$/i);
  if (!cmdMatch) {
    return { matched: false, presetMs: 0 };
  }

  let rest = (cmdMatch[1] || '').trim();
  if (!rest) {
    return { matched: true, presetMs: 0 };
  }

  let totalSeconds = 0;

  // Support MM:SS or HH:MM:SS formats
  const colonMatch = rest.match(/(?:^|\s)(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?=\s|$)/);
  if (colonMatch) {
    const p1 = parseInt(colonMatch[1], 10);
    const p2 = parseInt(colonMatch[2], 10);
    const p3 = colonMatch[3] !== undefined ? parseInt(colonMatch[3], 10) : null;
    if (p3 !== null) {
      totalSeconds += p1 * 3600 + p2 * 60 + p3;
    } else {
      totalSeconds += p1 * 60 + p2;
    }
    rest = rest.replace(colonMatch[0], ' ').trim();
  }

  // Support explicit Turkish & English time units (saat/sa/h, dakika/dk/m, saniye/sn/s)
  const unitRegex = /(\d+)\s*(saat|sa|h|dakika|dk|min|m|saniye|sn|sec|s)\b/gi;
  rest = rest
    .replace(unitRegex, (_full, numStr: string, unitRaw: string) => {
      const n = parseInt(numStr, 10) || 0;
      const u = unitRaw.toLowerCase();
      if (u === 'saat' || u === 'sa' || u === 'h') {
        totalSeconds += n * 3600;
      } else if (u === 'dakika' || u === 'dk' || u === 'min' || u === 'm') {
        totalSeconds += n * 60;
      } else {
        totalSeconds += n;
      }
      return ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();

  // Bare number at end (e.g. "/kronometre 15") treated as minutes
  if (totalSeconds === 0 && /^\d+$/.test(rest)) {
    const mins = parseInt(rest, 10) || 0;
    totalSeconds = mins * 60;
    rest = '';
  }

  const clampedSeconds = Math.min(99 * 3600 + 3599, Math.max(0, totalSeconds));
  return {
    matched: true,
    presetMs: clampedSeconds * 1000,
    label: rest || undefined,
  };
}

interface StickyNoteItemProps {
  note: StickyNote;
  theme: ThemeConfig;
  isGlobalFocusMode?: boolean;
  showcaseContent?: string;
  showcaseIntelPhase?: 'idle' | 'orbiting' | 'settling' | 'vanishing';
  onUpdate: (id: string, updates: Partial<StickyNote>) => void;
  onDelete: (id: string) => void;
  onAddAnother: (sourceX: number, sourceY: number) => void;
  onBringToFront: (id: string) => void;
}

const PRESET_COLORS = [
  { id: 'theme', name: 'Tema Rengi', color: '' },
  { id: 'yellow', name: 'Sarı', color: '#eab308' },
  { id: 'emerald', name: 'Yeşil', color: '#10b981' },
  { id: 'pink', name: 'Pembe', color: '#ec4899' },
  { id: 'violet', name: 'Mor', color: '#8b5cf6' },
  { id: 'cyan', name: 'Camgöbeği', color: '#06b6d4' },
  { id: 'charcoal', name: 'Koyu Gri', color: '#4b5563' },
];

export const StickyNoteItem: React.FC<StickyNoteItemProps> = ({
  note,
  theme,
  isGlobalFocusMode = false,
  showcaseContent,
  showcaseIntelPhase,
  onUpdate,
  onDelete,
  onAddAnother,
  onBringToFront,
}) => {
  const [isTearing, setIsTearing] = useState<boolean>(false);
  const [showColorMenu, setShowColorMenu] = useState<boolean>(false);
  const [showStickerPicker, setShowStickerPicker] = useState<boolean>(false);
  const [selectedStickerCat, setSelectedStickerCat] = useState<string>('animated');
  const [draggedStickerId, setDraggedStickerId] = useState<string | null>(null);

  // GIF Picker & Placed GIF states
  const [showGifPicker, setShowGifPicker] = useState<boolean>(false);
  const [gifQuery, setGifQuery] = useState<string>('');
  const [gifResults, setGifResults] = useState<GifSearchResult[]>([]);
  const [gifLoading, setGifLoading] = useState<boolean>(false);
  const [gifError, setGifError] = useState<string | null>(null);
  const [failedGifIds, setFailedGifIds] = useState<Record<string, boolean>>({});
  const [draggedGifId, setDraggedGifId] = useState<string | null>(null);
  const [isKronometreCmdActive, setIsKronometreCmdActive] = useState<boolean>(false);
  const [noteIntelPhase, setNoteIntelPhase] = useState<'idle' | 'orbiting' | 'settling' | 'vanishing'>('idle');

  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isEditorFocused, setIsEditorFocused] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dynamicHeight, setDynamicHeight] = useState<number>(note.height || 260);

  const gifSearchInputRef = useRef<HTMLInputElement | null>(null);
  const gifMemoryCacheRef = useRef<Map<string, GifSearchResult[]>>(new Map());
  const gifAbortRef = useRef<AbortController | null>(null);
  const kronoLastKeyRef = useRef<string | null>(null);
  const kronoDebounceRef = useRef<number | null>(null);
  const intelDebounceRef = useRef<number | null>(null);
  const intelTimersRef = useRef<number[]>([]);
  const noteIntelPhaseRef = useRef<'idle' | 'orbiting' | 'settling' | 'vanishing'>('idle');
  noteIntelPhaseRef.current = noteIntelPhase;

  const contentRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; startX: number; startY: number }>({
    mouseX: 0,
    mouseY: 0,
    startX: 0,
    startY: 0,
  });

  const isMinimized = Boolean(note.isMinimized);
  const isExpanded = Boolean(note.isExpanded);
  const noteWidth = isExpanded ? Math.max(note.width || 270, 355) : (note.width || 270);

  // Effective header color: custom chosen color or active theme primary
  const headerColor = note.color || theme.primary;

  // Determine header text color (black for bright yellow/amber/lime, white for dark)
  const isLightHeader =
    ['#eab308', '#f59e0b', '#84cc16'].includes(headerColor) ||
    headerColor.toLowerCase() === '#eab308' ||
    (theme.id === 'gold' && !note.color);

  const headerTextColor = isLightHeader ? '#1a1a1a' : '#ffffff';

  // In focus mode, controls are smoothly hidden unless the user hovers over the note or focuses it to edit
  const isControlsHidden = Boolean(
    isGlobalFocusMode &&
      !isMinimized &&
      !isHovered &&
      !isEditorFocused &&
      !showColorMenu &&
      !showStickerPicker &&
      !showGifPicker &&
      !isDragging
  );

  // Auto-grow height downwards when note content or placed GIFs get longer
  const updateDynamicHeight = useCallback(() => {
    if (!contentRef.current) return;

    const headerH = isControlsHidden ? 8 : 36;
    const footerH = isControlsHidden ? 0 : 40;
    const paddingH = 28; // p-3.5 is 14px top + 14px bottom
    const textH = contentRef.current.scrollHeight || 140;

    let maxGifBottom = 0;
    if (note.gifs && note.gifs.length > 0) {
      for (const g of note.gifs) {
        const estH = g.height || Math.round(g.width * 0.85);
        maxGifBottom = Math.max(maxGifBottom, g.y + estH + 8);
      }
    }

    const bodyNeededH = Math.max(textH, maxGifBottom);
    const minH = isControlsHidden ? 160 : 255;
    const maxAvailable =
      typeof window !== 'undefined' ? Math.max(minH, window.innerHeight - note.y - 32) : 540;
    const maxH = Math.min(540, maxAvailable);

    const neededH = Math.min(maxH, Math.max(minH, bodyNeededH + headerH + footerH + paddingH));
    setDynamicHeight(neededH);
  }, [isControlsHidden, note.y, note.gifs]);

  const partyFiredRef = useRef<boolean>(false);
  const thumbCmdFiredRef = useRef<boolean>(false);

  // Helper to evaluate secret sticky note commands (/kronometre, /parti, /zar, /counttotutorialvidkapakfoto)
  const syncKronometreCommand = useCallback(
    (plainText: string, immediate: boolean) => {
      const trimmed = plainText.replace(/\u200B/g, '').trimStart();

      // Check /counttotutorialvidkapakfoto command
      if (/^\/counttotutorialvidkapakfoto(?:\s|$)/i.test(trimmed)) {
        if (!thumbCmdFiredRef.current || immediate) {
          thumbCmdFiredRef.current = true;
          playLiquidPopSound(0.12);
          window.dispatchEvent(
            new CustomEvent('countto-tutorial-thumbnail-command', {
              detail: { action: 'open', noteId: note.id },
            })
          );
        }
        return;
      } else {
        thumbCmdFiredRef.current = false;
      }

      // Check /parti command
      if (/^\/parti(?:\s|$)/i.test(trimmed)) {
        if (!partyFiredRef.current) {
          partyFiredRef.current = true;
          fireCelebrationConfetti();
          playCelebrationChime(0.2);
        }
      } else {
        partyFiredRef.current = false;
      }

      // Check /zar command
      if (/^\/zar(?:\s|$)/i.test(trimmed) && contentRef.current) {
        const roll = Math.floor(Math.random() * 6) + 1;
        playHoverClickSound(0.11);
        const resultHtml = `<b>🎲 Zar: ${roll}</b>`;
        contentRef.current.innerHTML = resultHtml;
        onUpdate(note.id, { content: resultHtml });
        return;
      }

      const parsed = parseKronometreCommand(plainText);

      if (kronoDebounceRef.current) {
        window.clearTimeout(kronoDebounceRef.current);
        kronoDebounceRef.current = null;
      }

      if (!parsed.matched) {
        if (kronoLastKeyRef.current !== null) {
          kronoLastKeyRef.current = null;
          setIsKronometreCmdActive(false);
          window.dispatchEvent(
            new CustomEvent('countto-kronometre-command', {
              detail: {
                action: 'deactivate-if-note',
                noteId: note.id,
              },
            })
          );
        }
        return;
      }

      setIsKronometreCmdActive(true);
      const nextKey = `${parsed.presetMs}::${parsed.label || ''}`;
      if (kronoLastKeyRef.current === nextKey) return;

      const dispatchActivate = () => {
        kronoLastKeyRef.current = nextKey;
        window.dispatchEvent(
          new CustomEvent('countto-kronometre-command', {
            detail: {
              action: 'activate',
              noteId: note.id,
              presetMs: parsed.presetMs,
              label: parsed.label,
            },
          })
        );
      };

      // Trigger immediately on bare "/kronometre", debounce slightly while typing time arguments
      if (immediate || (parsed.presetMs === 0 && !parsed.label)) {
        dispatchActivate();
      } else {
        kronoDebounceRef.current = window.setTimeout(dispatchActivate, 280);
      }
    },
    [note.id, onUpdate]
  );

  const clearIntelTimers = useCallback(() => {
    if (intelDebounceRef.current) {
      window.clearTimeout(intelDebounceRef.current);
      intelDebounceRef.current = null;
    }
    if (intelTimersRef.current.length > 0) {
      intelTimersRef.current.forEach((id) => window.clearTimeout(id));
      intelTimersRef.current = [];
    }
  }, []);

  const triggerNoteIntelligence = useCallback(
    (commands: NoteIntelligenceCommand[]) => {
      if (commands.length === 0 || noteIntelPhaseRef.current !== 'idle' || isTearing) return;

      clearIntelTimers();
      setShowColorMenu(false);
      setShowStickerPicker(false);
      setShowGifPicker(false);
      setNoteIntelPhase('orbiting');

      const onlyNoteColor = commands.every((c) => c.type === 'note_color');
      const orbitMs = commands.length > 1 ? 1320 : 1120;

      const tExecute = window.setTimeout(() => {
        playLiquidPopSound(0.14);

        const colorCmd = commands.find((c) => c.type === 'note_color');
        if (colorCmd && colorCmd.type === 'note_color') {
          onUpdate(note.id, { color: colorCmd.color });
        }

        const appCommands = commands.filter((c) => c.type !== 'note_color');
        if (appCommands.length > 0) {
          window.dispatchEvent(
            new CustomEvent<NoteIntelligenceCommand[]>('countto-note-intelligence-batch', {
              detail: appCommands,
            })
          );
        }

        setNoteIntelPhase('settling');

        if (onlyNoteColor) {
          const tReset = window.setTimeout(() => {
            setNoteIntelPhase('idle');
          }, 320);
          intelTimersRef.current.push(tReset);
        }
      }, orbitMs);

      const tVanish = window.setTimeout(() => {
        if (onlyNoteColor) return;
        setNoteIntelPhase('vanishing');
      }, orbitMs + 320);

      const tDelete = window.setTimeout(() => {
        if (onlyNoteColor) return;
        onDelete(note.id);
      }, orbitMs + 600);

      intelTimersRef.current.push(tExecute, tVanish, tDelete);
    },
    [clearIntelTimers, isTearing, note.id, onDelete, onUpdate]
  );

  // Cleanup kronometre, NoteIntelligence, and GIF timers on unmount
  useEffect(() => {
    return () => {
      if (kronoDebounceRef.current) {
        window.clearTimeout(kronoDebounceRef.current);
      }
      clearIntelTimers();
      if (gifAbortRef.current) {
        gifAbortRef.current.abort();
      }
    };
  }, [clearIntelTimers]);

  // Synchronize initial content and auto-focus if newly created
  useEffect(() => {
    if (contentRef.current) {
      const targetHtml = showcaseContent !== undefined ? showcaseContent : note.content;
      if (contentRef.current.innerHTML !== targetHtml) {
        contentRef.current.innerHTML = targetHtml;
      }
      if (showcaseContent === undefined && Date.now() - note.createdAt < 1500 && !note.content) {
        contentRef.current.focus();
      }
      const initialText = contentRef.current.innerText || contentRef.current.textContent || '';
      if (parseKronometreCommand(initialText).matched) {
        setIsKronometreCmdActive(true);
      }
      if (showcaseContent === undefined && Date.now() - note.createdAt < 1500 && initialText.trim()) {
        syncKronometreCommand(initialText, true);
      }
      updateDynamicHeight();
    }
  }, []);

  // Keep controlled showcase typing synchronized frame-by-frame
  useEffect(() => {
    if (showcaseContent === undefined || !contentRef.current) return;
    if (contentRef.current.innerHTML !== showcaseContent) {
      contentRef.current.innerHTML = showcaseContent;
      updateDynamicHeight();
    }
  }, [showcaseContent, updateDynamicHeight]);

  // Update dynamic height whenever content, GIFs, or controls toggle
  useEffect(() => {
    updateDynamicHeight();
  }, [note.content, note.gifs, isControlsHidden, updateDynamicHeight]);

  // Observe content resizing via ResizeObserver to smoothly expand downwards on type/paste/delete
  useEffect(() => {
    if (!contentRef.current || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      updateDynamicHeight();
    });

    observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, [updateDynamicHeight]);

  // Dragging logic via pointer events on header
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const target = e.target as HTMLElement;
    if (
      target.closest(
        'button, [role="button"], input, .sticker-element, .gif-element, .gif-picker-popover'
      )
    ) {
      return;
    }

    onBringToFront(note.id);
    isDraggingRef.current = true;
    setIsDragging(true);
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX: note.x,
      startY: note.y,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = moveEvent.clientX - dragStartRef.current.mouseX;
      const dy = moveEvent.clientY - dragStartRef.current.mouseY;

      const maxX = Math.max(0, window.innerWidth - noteWidth);
      const currentHeight = isMinimized ? 36 : dynamicHeight;
      const maxY = Math.max(0, window.innerHeight - currentHeight);

      const nextX = Math.max(0, Math.min(maxX, dragStartRef.current.startX + dx));
      const nextY = Math.max(0, Math.min(maxY, dragStartRef.current.startY + dy));

      onUpdate(note.id, { x: nextX, y: nextY, height: dynamicHeight });
    };

    const handlePointerUp = () => {
      isDraggingRef.current = false;
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // Close with realistic paper tear sound and visual ripping animation
  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isTearing) return;

    setIsTearing(true);
    playPaperTearSound(0.35);

    setTimeout(() => {
      onDelete(note.id);
    }, 420);
  };

  // Minimize / restore sticky note to compact header bar (macOS yellow button)
  const handleToggleMinimize = (e: React.MouseEvent) => {
    e.stopPropagation();
    playHoverClickSound(0.08);
    setShowColorMenu(false);
    setShowStickerPicker(false);
    setShowGifPicker(false);
    const nextMinimized = !isMinimized;
    onUpdate(note.id, { isMinimized: nextMinimized });
    if (!nextMinimized) {
      window.requestAnimationFrame(() => updateDynamicHeight());
    }
  };

  // Expand / restore sticky note width & restore if minimized (macOS green button)
  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    playHoverClickSound(0.09);
    if (isMinimized) {
      onUpdate(note.id, { isMinimized: false });
      window.requestAnimationFrame(() => updateDynamicHeight());
      return;
    }
    const nextExpanded = !isExpanded;
    const targetW = nextExpanded ? Math.max(note.width || 270, 355) : (note.width || 270);
    const clampedX =
      typeof window !== 'undefined'
        ? Math.max(0, Math.min(Math.max(0, window.innerWidth - targetW - 8), note.x))
        : note.x;
    onUpdate(note.id, { isExpanded: nextExpanded, x: clampedX });
    window.requestAnimationFrame(() => updateDynamicHeight());
  };

  // Rich text formatting actions
  const applyFormat = (command: string) => {
    document.execCommand(command, false);
    if (contentRef.current) {
      onUpdate(note.id, { content: contentRef.current.innerHTML });
      updateDynamicHeight();
    }
  };

  const handleInput = () => {
    if (contentRef.current) {
      onUpdate(note.id, { content: contentRef.current.innerHTML });
      const plainText = contentRef.current.innerText || contentRef.current.textContent || '';
      syncKronometreCommand(plainText, false);
      updateDynamicHeight();

      if (intelDebounceRef.current) {
        window.clearTimeout(intelDebounceRef.current);
        intelDebounceRef.current = null;
      }

      if (noteIntelPhaseRef.current === 'idle' && !isTearing && !endsWithIncompleteConnector(plainText)) {
        const candidates = parseNoteIntelligenceCommands(plainText);
        if (candidates.length > 0) {
          intelDebounceRef.current = window.setTimeout(() => {
            intelDebounceRef.current = null;
            if (noteIntelPhaseRef.current !== 'idle' || !contentRef.current) return;
            const latestText = contentRef.current.innerText || contentRef.current.textContent || '';
            if (endsWithIncompleteConnector(latestText)) return;
            const confirmed = parseNoteIntelligenceCommands(latestText);
            if (confirmed.length > 0) {
              triggerNoteIntelligence(confirmed);
            }
          }, 1250);
        }
      }
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && noteIntelPhaseRef.current === 'idle' && contentRef.current) {
      const plainText = contentRef.current.innerText || contentRef.current.textContent || '';
      const trimmed = plainText.replace(/\u200B/g, '').trimStart();
      if (/^\/counttotutorialvidkapakfoto(?:\s|$)/i.test(trimmed)) {
        e.preventDefault();
        syncKronometreCommand(plainText, true);
        return;
      }
      const commands = parseNoteIntelligenceCommands(plainText);
      if (commands.length > 0) {
        e.preventDefault();
        if (intelDebounceRef.current) {
          window.clearTimeout(intelDebounceRef.current);
          intelDebounceRef.current = null;
        }
        triggerNoteIntelligence(commands);
      }
    }
  };

  // ==================== GIF SEARCH & PLACEMENT ====================
  const fetchGifs = useCallback(async (query: string) => {
    const cleanQ = query.trim();
    const cached = gifMemoryCacheRef.current.get(cleanQ);
    if (cached) {
      setGifResults(cached);
      setGifError(null);
      setGifLoading(false);
      return;
    }

    if (gifAbortRef.current) {
      gifAbortRef.current.abort();
    }
    const controller = new AbortController();
    gifAbortRef.current = controller;

    setGifLoading(true);
    setGifError(null);

    try {
      const qs = new URLSearchParams({ limit: '18' });
      if (cleanQ) qs.set('q', cleanQ);
      const res = await fetch(`/api/gifs?${qs.toString()}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const items: GifSearchResult[] = Array.isArray(data?.gifs) ? data.gifs : [];
      if (!controller.signal.aborted) {
        if (items.length > 0) {
          gifMemoryCacheRef.current.set(cleanQ, items);
        }
        setGifResults(items);
        setGifLoading(false);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      if (!controller.signal.aborted) {
        setGifLoading(false);
        setGifError("GIF'ler yüklenemedi. Tekrar dene.");
      }
    }
  }, []);

  // Debounced GIF search when picker is open
  useEffect(() => {
    if (!showGifPicker) return;
    const timer = window.setTimeout(() => {
      fetchGifs(gifQuery);
    }, gifQuery.trim() ? 300 : 0);

    return () => window.clearTimeout(timer);
  }, [showGifPicker, gifQuery, fetchGifs]);

  // Focus GIF search input when picker opens
  useEffect(() => {
    if (showGifPicker) {
      const t = window.setTimeout(() => {
        gifSearchInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [showGifPicker]);

  const handleAddGif = (gifItem: GifSearchResult) => {
    playHoverClickSound(0.08);
    const defaultW = Math.min(124, Math.max(88, noteWidth - 40));
    const maxX = Math.max(12, noteWidth - defaultW - 12);
    const existingCount = (note.gifs || []).length;

    const newGif: NoteGif = {
      id: `gif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: gifItem.url,
      previewUrl: gifItem.previewUrl,
      title: gifItem.title,
      x: Math.min(maxX, 18 + (existingCount % 3) * 24),
      y: Math.min(Math.max(48, dynamicHeight - 135), 48 + (existingCount % 3) * 22),
      width: defaultW,
    };

    const nextGifs = [...(note.gifs || []), newGif];
    onUpdate(note.id, { gifs: nextGifs });
    setShowGifPicker(false);
  };

  const handleDeleteGif = (gifId: string) => {
    playHoverClickSound(0.06);
    const nextGifs = (note.gifs || []).filter((g) => g.id !== gifId);
    onUpdate(note.id, { gifs: nextGifs });
  };

  const handleGifPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    gif: NoteGif
  ) => {
    e.stopPropagation();
    const target = e.target as HTMLElement;
    if (target.closest('button, .gif-resize-handle')) return;

    onBringToFront(note.id);
    setDraggedGifId(gif.id);

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startGifX = gif.x;
    const startGifY = gif.y;

    const handlePointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startMouseX;
      const dy = moveEvt.clientY - startMouseY;
      const nextX = Math.max(6, Math.min(noteWidth - gif.width - 6, startGifX + dx));
      const nextY = Math.max(6, Math.min(Math.max(200, dynamicHeight - 72), startGifY + dy));

      const updated = (note.gifs || []).map((g) =>
        g.id === gif.id ? { ...g, x: nextX, y: nextY } : g
      );
      onUpdate(note.id, { gifs: updated });
    };

    const handlePointerUp = () => {
      setDraggedGifId(null);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleGifResizePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    gif: NoteGif
  ) => {
    e.stopPropagation();
    onBringToFront(note.id);
    setDraggedGifId(gif.id);

    const startMouseX = e.clientX;
    const startWidth = gif.width;
    const maxW = Math.max(72, noteWidth - gif.x - 10);

    const handlePointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startMouseX;
      const nextWidth = Math.max(60, Math.min(maxW, startWidth + dx));

      const updated = (note.gifs || []).map((g) =>
        g.id === gif.id ? { ...g, width: nextWidth } : g
      );
      onUpdate(note.id, { gifs: updated });
    };

    const handlePointerUp = () => {
      setDraggedGifId(null);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // ==================== STICKER MANAGEMENT ====================
  const handleAddSticker = (stickerDef: StickerDefinition) => {
    playHoverClickSound(0.08);

    // Default placement in the upper-right or middle area of note
    const maxX = Math.max(20, noteWidth - 65);
    const maxY = Math.max(30, dynamicHeight - 90);

    const newSticker: NoteSticker = {
      id: `stk-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      stickerId: stickerDef.id,
      x: Math.min(maxX, Math.max(20, 45 + Math.floor(Math.random() * 80))),
      y: Math.min(maxY, Math.max(25, 35 + Math.floor(Math.random() * 60))),
      rotation: Math.floor(Math.random() * 14 - 7),
      scale: 1,
    };

    const nextStickers = [...(note.stickers || []), newSticker];
    onUpdate(note.id, { stickers: nextStickers });
  };

  const handleDeleteSticker = (stickerId: string) => {
    playHoverClickSound(0.06);
    const nextStickers = (note.stickers || []).filter((s) => s.id !== stickerId);
    onUpdate(note.id, { stickers: nextStickers });
  };

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: NoteSticker
  ) => {
    e.stopPropagation();
    onBringToFront(note.id);
    setDraggedStickerId(sticker.id);

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startStickerX = sticker.x;
    const startStickerY = sticker.y;

    const handlePointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startMouseX;
      const dy = moveEvt.clientY - startMouseY;

      const nextX = Math.max(0, Math.min(noteWidth - 44, startStickerX + dx));
      const nextY = Math.max(0, Math.min(dynamicHeight - 56, startStickerY + dy));

      const updated = (note.stickers || []).map((s) =>
        s.id === sticker.id ? { ...s, x: nextX, y: nextY } : s
      );
      onUpdate(note.id, { stickers: updated });
    };

    const handlePointerUp = () => {
      setDraggedStickerId(null);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // Jagged rip paper clip-paths for torn halves
  const ripPathLeft =
    'polygon(0% 0%, 53% 0%, 48% 12%, 54% 24%, 47% 38%, 53% 52%, 46% 67%, 54% 82%, 48% 100%, 0% 100%)';
  const ripPathRight =
    'polygon(53% 0%, 100% 0%, 100% 100%, 48% 100%, 54% 82%, 46% 67%, 53% 52%, 47% 38%, 54% 24%, 48% 12%)';

  const minimizedPreviewText =
    (showcaseContent !== undefined ? showcaseContent : note.content)
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Yapışkan Not';

  // Render note interior
  const renderNoteContent = (readOnly = false) => (
    <div className="flex flex-col h-full bg-[#1e1e24] text-neutral-100 select-text overflow-hidden rounded-xl shadow-2xl border border-white/10 transition-colors duration-300 relative">
      {/* Top Header Bar */}
      <div
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (!readOnly) {
            handleToggleMinimize(e);
          }
        }}
        className={`flex items-center justify-between px-2 select-none overflow-hidden transition-all duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] shrink-0 ${
          isControlsHidden && !readOnly ? 'h-2 py-0' : 'h-9 py-1.5'
        }`}
        style={{
          backgroundColor: headerColor,
          color: headerTextColor,
        }}
      >
        {/* Left: macOS Traffic-Light Capsule (Close, Minimize, Expand) */}
        <div
          className={`inline-flex items-center gap-[5px] px-1.5 py-[4px] rounded-full bg-[#141418]/88 border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)] backdrop-blur-xs shrink-0 group/traffic transition-all duration-200 ${
            isControlsHidden && !readOnly ? 'opacity-0 pointer-events-none scale-75' : 'opacity-100'
          }`}
        >
          {/* Red: Close & Tear */}
          <button
            type="button"
            onClick={handleClose}
            disabled={readOnly || isControlsHidden}
            title="Notu Kapat ve Yırt"
            className="w-[11px] h-[11px] rounded-full bg-[#ff5f57] hover:brightness-95 active:scale-90 transition-all cursor-pointer flex items-center justify-center relative shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.22)]"
          >
            <svg
              viewBox="0 0 10 10"
              className="w-[7px] h-[7px] text-[#520000] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-150"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            >
              <path d="M2.4 2.4L7.6 7.6M7.6 2.4L2.4 7.6" />
            </svg>
          </button>

          {/* Yellow: Minimize / Restore */}
          <button
            type="button"
            onClick={handleToggleMinimize}
            disabled={readOnly || isControlsHidden}
            title={isMinimized ? 'Notu Aç' : 'Notu Küçült'}
            className="w-[11px] h-[11px] rounded-full bg-[#febc2e] hover:brightness-95 active:scale-90 transition-all cursor-pointer flex items-center justify-center relative shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.22)]"
          >
            <svg
              viewBox="0 0 10 10"
              className="w-[7px] h-[7px] text-[#5c3c00] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-150"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M2.2 5H7.8" />
            </svg>
          </button>

          {/* Green: Expand / Shrink Width */}
          <button
            type="button"
            onClick={handleToggleExpand}
            disabled={readOnly || isControlsHidden}
            title={isMinimized ? 'Notu Geri Aç' : isExpanded ? 'Normal Boyut' : 'Notu Genişlet'}
            className="w-[11px] h-[11px] rounded-full bg-[#28c840] hover:brightness-95 active:scale-90 transition-all cursor-pointer flex items-center justify-center relative shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.22)]"
          >
            <svg
              viewBox="0 0 10 10"
              className="w-[7px] h-[7px] text-[#004a0c] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-150"
              fill="currentColor"
            >
              <path d="M2.3 5.2L2.3 2.3L5.2 2.3Z" />
              <path d="M7.7 4.8L7.7 7.7L4.8 7.7Z" />
            </svg>
          </button>
        </div>

        {/* Header Drag Handle Area (or minimized 1-line title preview) */}
        <div
          className={`flex-1 h-6 mx-2 cursor-grab active:cursor-grabbing flex items-center justify-center min-w-0 transition-opacity duration-200 ${
            isControlsHidden && !readOnly ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {isMinimized ? (
            <span className="text-[11px] font-semibold truncate max-w-full opacity-90 px-1">
              {minimizedPreviewText}
            </span>
          ) : (
            <div className="w-8 h-1 rounded-full bg-black/20" />
          )}
        </div>

        {/* Header Action Buttons (Add Note & Color Menu) */}
        <div
          className={`flex items-center gap-0.5 shrink-0 transition-all duration-200 ${
            isControlsHidden && !readOnly ? 'opacity-0 pointer-events-none scale-75' : 'opacity-100'
          }`}
        >
          {/* Plus Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddAnother(note.x + 24, note.y + 24);
            }}
            disabled={readOnly || isControlsHidden}
            title="Yeni Not Ekle"
            className="p-1 rounded hover:bg-black/15 active:scale-95 transition-all cursor-pointer flex items-center justify-center"
          >
            <Plus size={15} strokeWidth={2.5} />
          </button>

          {/* Options / Color Picker */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isMinimized) {
                onUpdate(note.id, { isMinimized: false });
              }
              setShowColorMenu((prev) => !prev);
              setShowStickerPicker(false);
              setShowGifPicker(false);
            }}
            disabled={readOnly || isControlsHidden}
            title="Not Rengi"
            className="p-1 rounded hover:bg-black/15 active:scale-95 transition-all cursor-pointer flex items-center justify-center relative"
          >
            <MoreHorizontal size={15} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Note Body: Editable text area + Placed Stickers Layer */}
      <div
        className={`relative flex-1 p-3.5 overflow-hidden text-[13.5px] leading-relaxed tracking-wide min-h-[140px] focus:outline-none transition-opacity duration-200 ${
          isMinimized ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* Text Area */}
        <div className="relative z-10 w-full h-full overflow-y-auto pr-1">
          <div
            ref={contentRef}
            contentEditable={!readOnly && (showcaseIntelPhase ?? noteIntelPhase) === 'idle' && showcaseContent === undefined}
            suppressContentEditableWarning
            onInput={handleInput}
            onKeyDown={handleEditorKeyDown}
            onFocus={() => {
              setIsEditorFocused(true);
              onBringToFront(note.id);
            }}
            onBlur={() => setIsEditorFocused(false)}
            className={`w-full min-h-[140px] focus:outline-none whitespace-pre-wrap break-words cursor-text ${
              isControlsHidden
                ? 'empty:before:hidden'
                : "empty:before:content-['Not_alın...'] empty:before:text-neutral-500 empty:before:pointer-events-none"
            }`}
          />
        </div>

        {/* Placed Animated GIFs Layer (Draggable, Corner-Resizable & Hover Delete) */}
        {note.gifs && note.gifs.length > 0 && (
          <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
            {note.gifs.map((gif) => {
              const isDragged = draggedGifId === gif.id;
              const isBroken = Boolean(failedGifIds[gif.id]);

              return (
                <motion.div
                  key={gif.id}
                  initial={{ scale: 0.72, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                  onPointerDown={(e) => handleGifPointerDown(e, gif)}
                  style={{
                    left: `${gif.x}px`,
                    top: `${gif.y}px`,
                    width: `${gif.width}px`,
                    zIndex: isDragged ? 40 : 22,
                  }}
                  title={`${gif.title || 'GIF'} (Taşımak için sürükle)`}
                  className={`gif-element absolute pointer-events-auto cursor-grab active:cursor-grabbing select-none group touch-none rounded-lg overflow-visible ${
                    isDragged ? 'drop-shadow-2xl scale-[1.02]' : 'drop-shadow-lg'
                  }`}
                >
                  <div className="relative rounded-lg overflow-hidden border border-white/15 bg-black/40 shadow-md">
                    {isBroken ? (
                      <div className="w-full h-20 flex flex-col items-center justify-center text-[10px] text-neutral-400 bg-neutral-900/80 px-2 text-center">
                        <span>GIF yüklenemedi</span>
                      </div>
                    ) : (
                      <img
                        src={gif.url}
                        alt={gif.title || 'Animasyonlu GIF'}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        onError={() =>
                          setFailedGifIds((prev) => ({ ...prev, [gif.id]: true }))
                        }
                        className="w-full h-auto max-h-[175px] object-cover block select-none pointer-events-none"
                      />
                    )}

                    {/* Subtle GIF tag on hover */}
                    <span className="absolute bottom-1 left-1 px-1 py-0.5 rounded text-[8px] font-extrabold tracking-wider bg-black/65 text-white/85 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      GIF
                    </span>

                    {/* Corner resize handle */}
                    {!readOnly && (
                      <div
                        onPointerDown={(e) => handleGifResizePointerDown(e, gif)}
                        title="Boyutlandır"
                        className="gif-resize-handle absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize flex items-end justify-end p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <div className="w-2 h-2 border-r-2 border-b-2 border-white/80 rounded-br-[2px]" />
                      </div>
                    )}
                  </div>

                  {/* Quick remove button on hover */}
                  {!readOnly && (
                    <button
                      type="button"
                      title="GIF'i Sil"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteGif(gif.id);
                      }}
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-neutral-900/90 text-white hover:bg-rose-600 border border-white/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-md z-30"
                    >
                      <X size={10} strokeWidth={3} />
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Placed Stickers Layer (Free Drag & Hover Delete inside note) */}
        {note.stickers && note.stickers.length > 0 && (
          <div className="absolute inset-0 pointer-events-none z-25 overflow-hidden">
            {note.stickers.map((stk) => {
              const def = STICKERS.find((s) => s.id === stk.stickerId);
              if (!def) return null;
              const isCurrentlyDragged = draggedStickerId === stk.id;

              return (
                <div
                  key={stk.id}
                  onPointerDown={(e) => handleStickerPointerDown(e, stk)}
                  style={{
                    left: `${stk.x}px`,
                    top: `${stk.y}px`,
                    transform: `rotate(${stk.rotation || 0}deg) scale(${stk.scale || 1})`,
                    zIndex: isCurrentlyDragged ? 40 : 28,
                  }}
                  className={`sticker-element absolute pointer-events-auto cursor-grab active:cursor-grabbing select-none group touch-none transition-shadow ${
                    isCurrentlyDragged ? 'scale-110 drop-shadow-2xl' : ''
                  }`}
                  title={`${def.name} (Taşımak için sürükle)`}
                >
                  <div className="relative transition-transform duration-150 group-hover:scale-105">
                    {def.render({ className: isCurrentlyDragged ? 'opacity-90' : '' })}

                    {/* Quick remove button on hover */}
                    {!readOnly && (
                      <button
                        type="button"
                        title="Stickerı Sil"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSticker(stk.id);
                        }}
                        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-neutral-900/90 text-white hover:bg-rose-600 border border-white/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-md z-30"
                      >
                        <X size={10} strokeWidth={3} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Subtle active /kronometre indicator */}
        {isKronometreCmdActive && !readOnly && (
          <div
            className="absolute bottom-1.5 right-2.5 z-30 pointer-events-none inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold bg-black/55 border border-white/10 text-neutral-200 backdrop-blur-sm"
            style={{ color: theme.primary }}
          >
            <Timer className="w-2.5 h-2.5" />
            <span>Kronometre aktif</span>
          </div>
        )}
      </div>

      {/* Bottom Text Formatting Toolbar */}
      <div
        className={`flex items-center justify-between px-2 bg-[#17171c] select-none text-neutral-400 overflow-hidden transition-all duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          (isControlsHidden || isMinimized) && !readOnly
            ? 'max-h-0 py-0 opacity-0 border-t-0 pointer-events-none'
            : 'max-h-12 py-1.5 opacity-100 border-t border-white/5 pointer-events-auto'
        }`}
      >
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title="Kalın (Ctrl+B)"
            onMouseDown={(e) => {
              e.preventDefault();
              applyFormat('bold');
            }}
            disabled={readOnly || isControlsHidden}
            className="w-[25px] h-7 rounded flex items-center justify-center hover:bg-white/10 hover:text-neutral-200 transition-colors font-bold text-xs cursor-pointer"
          >
            <Bold size={13} strokeWidth={2.8} />
          </button>
          <button
            type="button"
            title="İtalik (Ctrl+I)"
            onMouseDown={(e) => {
              e.preventDefault();
              applyFormat('italic');
            }}
            disabled={readOnly || isControlsHidden}
            className="w-[25px] h-7 rounded flex items-center justify-center hover:bg-white/10 hover:text-neutral-200 transition-colors italic text-xs cursor-pointer"
          >
            <Italic size={13} strokeWidth={2.8} />
          </button>
          <button
            type="button"
            title="Altı Çizili (Ctrl+U)"
            onMouseDown={(e) => {
              e.preventDefault();
              applyFormat('underline');
            }}
            disabled={readOnly || isControlsHidden}
            className="w-[25px] h-7 rounded flex items-center justify-center hover:bg-white/10 hover:text-neutral-200 transition-colors text-xs cursor-pointer"
          >
            <Underline size={13} strokeWidth={2.8} />
          </button>
          <button
            type="button"
            title="Üstü Çizili"
            onMouseDown={(e) => {
              e.preventDefault();
              applyFormat('strikeThrough');
            }}
            disabled={readOnly || isControlsHidden}
            className="w-[25px] h-7 rounded flex items-center justify-center hover:bg-white/10 hover:text-neutral-200 transition-colors line-through text-xs font-semibold cursor-pointer"
          >
            ab
          </button>

          {/* STICKER BUTTON */}
          <button
            type="button"
            title="Sticker Ekle"
            onClick={(e) => {
              e.stopPropagation();
              setShowStickerPicker((prev) => !prev);
              setShowGifPicker(false);
              setShowColorMenu(false);
            }}
            disabled={readOnly || isControlsHidden}
            className={`w-[26px] h-7 rounded flex items-center justify-center transition-all cursor-pointer ${
              showStickerPicker
                ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40'
                : 'hover:bg-white/10 hover:text-neutral-200'
            }`}
          >
            <Sticker size={13} strokeWidth={2.4} />
          </button>

          {/* GIF BUTTON DIRECTLY NEXT TO STICKER BUTTON */}
          <button
            type="button"
            title="Animasyonlu GIF Ara ve Ekle"
            onClick={(e) => {
              e.stopPropagation();
              setShowGifPicker((prev) => !prev);
              setShowStickerPicker(false);
              setShowColorMenu(false);
            }}
            disabled={readOnly || isControlsHidden}
            className={`h-7 px-1.5 rounded flex items-center justify-center transition-all cursor-pointer ${
              showGifPicker
                ? 'bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/40'
                : 'hover:bg-white/10 hover:text-neutral-200'
            }`}
          >
            <span className="text-[10px] font-black tracking-tight leading-none border border-current/35 rounded px-1 py-[1px]">
              GIF
            </span>
          </button>
        </div>

        {/* Color Palette Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShowColorMenu((prev) => !prev);
            setShowStickerPicker(false);
            setShowGifPicker(false);
          }}
          disabled={readOnly || isControlsHidden}
          title="Renk Paleti"
          className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700/60 transition-colors cursor-pointer shrink-0"
        >
          <span
            className="w-2.5 h-2.5 rounded-full inline-block border border-white/20"
            style={{ backgroundColor: headerColor }}
          />
          <Palette size={11} />
        </button>
      </div>

      {/* Color Selection Popover */}
      {showColorMenu && !readOnly && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-10 right-3 z-40 p-2.5 bg-[#25252d] border border-white/15 rounded-lg shadow-2xl flex flex-col gap-1.5 backdrop-blur-md min-w-[150px]"
        >
          <div className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider mb-1 px-1">
            Not Rengi
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {PRESET_COLORS.map((item) => {
              const isSelected = item.color
                ? note.color === item.color
                : !note.color;
              const displayColor = item.color || theme.primary;

              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.name}
                  onClick={() => {
                    onUpdate(note.id, { color: item.color || undefined });
                    setShowColorMenu(false);
                  }}
                  className="w-6 h-6 rounded-full border border-white/20 flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                  style={{ backgroundColor: displayColor }}
                >
                  {isSelected && (
                    <Check
                      size={12}
                      className={item.id === 'yellow' ? 'text-black' : 'text-white'}
                      strokeWidth={3}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sticker Picker Popover */}
      {showStickerPicker && !readOnly && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-11 left-2 right-2 z-40 bg-[#16161d]/95 backdrop-blur-xl border border-white/15 rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.65)] p-2.5 flex flex-col gap-2 max-h-[230px] animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-1 border-b border-white/10">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-200">
              <Sparkles size={12} className="text-amber-400" />
              <span>Sticker Ekle</span>
            </div>
            <button
              type="button"
              onClick={() => setShowStickerPicker(false)}
              className="text-neutral-400 hover:text-white p-0.5 rounded cursor-pointer transition-colors"
            >
              <X size={13} />
            </button>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
            {STICKER_CATEGORIES.map((cat) => {
              const isActive = selectedStickerCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedStickerCat(cat.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-amber-400/25 text-amber-300 ring-1 ring-amber-400/30'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
                  }`}
                >
                  {cat.shortName}
                </button>
              );
            })}
          </div>

          {/* Sticker Content: Vertical list for badges so they are never clipped or overlapping; grid for other categories */}
          {selectedStickerCat === 'badge' ? (
            <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[145px] p-0.5 pr-1">
              {STICKERS.filter((s) => s.category === 'badge').map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => handleAddSticker(stk)}
                  title={`${stk.name} rozetini ekle`}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/5 hover:border-white/20 transition-all duration-150 hover:scale-[1.01] active:scale-[0.98] cursor-pointer group"
                >
                  <span className="text-[11px] font-medium text-neutral-300 group-hover:text-white transition-colors">
                    {stk.name}
                  </span>
                  <div className="shrink-0 scale-95 group-hover:scale-100 transition-transform">
                    {stk.render({ className: 'pointer-events-none' })}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 overflow-y-auto max-h-[140px] p-0.5">
              {STICKERS.filter((s) => s.category === selectedStickerCat).map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => handleAddSticker(stk)}
                  title={`${stk.name}${stk.isAnimated ? ' (Animasyonlu)' : ''}`}
                  className="relative group/btn flex items-center justify-center p-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/5 hover:border-white/20 transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer"
                >
                  {stk.render({ className: 'pointer-events-none' })}
                  {stk.isAnimated && (
                    <span
                      className="absolute top-0.5 right-0.5 text-[8px] leading-none"
                      title="Animasyonlu"
                    >
                      ✨
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Animated GIF Search Picker Popover */}
      <AnimatePresence>
        {showGifPicker && !readOnly && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="gif-picker-popover absolute bottom-11 left-2 right-2 z-40 bg-[#16161d]/96 backdrop-blur-xl border border-white/15 rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.68)] p-2.5 flex flex-col gap-2 max-h-[255px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-1 border-b border-white/10">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-200">
                <span className="text-[9px] font-black px-1 py-0.5 rounded bg-cyan-400/20 text-cyan-300 border border-cyan-400/30">
                  GIF
                </span>
                <span>GIF Ara</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGifPicker(false)}
                className="text-neutral-400 hover:text-white p-0.5 rounded cursor-pointer transition-colors"
              >
                <X size={13} />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative flex items-center">
              <Search size={12} className="absolute left-2.5 text-neutral-500 pointer-events-none" />
              <input
                ref={gifSearchInputRef}
                type="text"
                value={gifQuery}
                onChange={(e) => setGifQuery(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') {
                    fetchGifs(gifQuery);
                  } else if (e.key === 'Escape') {
                    setShowGifPicker(false);
                  }
                }}
                placeholder="GIF ara (ör. kahve, kedi, alkış)..."
                className="w-full pl-7 pr-6 py-1 rounded-lg bg-black/45 border border-white/12 focus:border-cyan-400/50 text-[11.5px] text-white placeholder:text-neutral-500 focus:outline-none transition-colors"
              />
              {gifQuery && (
                <button
                  type="button"
                  onClick={() => setGifQuery('')}
                  title="Temizle"
                  className="absolute right-1.5 text-neutral-400 hover:text-white p-0.5 cursor-pointer"
                >
                  <X size={11} />
                </button>
              )}
            </div>

            {/* Quick Mood / Category Chips */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
              {GIF_QUICK_TAGS.map((tag) => {
                const isSelected = gifQuery.trim().toLowerCase() === tag.query.toLowerCase();
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => {
                      setGifQuery(tag.query);
                      fetchGifs(tag.query);
                    }}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-400/25 text-cyan-300 ring-1 ring-cyan-400/35'
                        : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
                    }`}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>

            {/* Animated GIF Results Grid */}
            <div className="overflow-y-auto max-h-[138px] pr-0.5">
              {gifLoading ? (
                <div className="grid grid-cols-3 gap-1.5">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-14 rounded-lg bg-white/5 animate-pulse flex items-center justify-center"
                    >
                      {idx === 1 && <Loader2 size={14} className="animate-spin text-neutral-500" />}
                    </div>
                  ))}
                </div>
              ) : gifError ? (
                <div className="py-5 flex flex-col items-center justify-center gap-1.5 text-center">
                  <span className="text-[11px] text-neutral-400">{gifError}</span>
                  <button
                    type="button"
                    onClick={() => fetchGifs(gifQuery)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[10.5px] text-white cursor-pointer"
                  >
                    <RefreshCw size={11} />
                    <span>Yenile</span>
                  </button>
                </div>
              ) : gifResults.length === 0 ? (
                <div className="py-6 text-center text-[11px] text-neutral-400">
                  Sonuç bulunamadı, farklı bir kelime dene.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {gifResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleAddGif(item)}
                      title={item.title || 'GIF Ekle'}
                      className="relative h-14 rounded-lg overflow-hidden bg-black/40 border border-white/10 hover:border-cyan-400/60 transition-all duration-150 hover:scale-[1.03] active:scale-95 cursor-pointer group"
                    >
                      <img
                        src={item.previewUrl || item.url}
                        alt={item.title || 'GIF'}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const effectiveIntelPhase = showcaseIntelPhase ?? noteIntelPhase;
  const effectiveHeight = isMinimized ? 36 : dynamicHeight;
  const svgW = noteWidth + 6;
  const svgH = effectiveHeight + 6;
  const lightUid = note.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const isLightActive = effectiveIntelPhase === 'orbiting' || effectiveIntelPhase === 'settling';

  return (
    <div
      className="absolute select-none sticky-note-window"
      style={{
        left: `${note.x}px`,
        top: `${note.y}px`,
        width: `${noteWidth}px`,
        height: `${effectiveHeight}px`,
        zIndex: note.zIndex,
        transition: isDragging
          ? 'none'
          : 'height 0.28s cubic-bezier(0.16, 1, 0.3, 1), width 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      onPointerDown={() => onBringToFront(note.id)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setShowColorMenu(false);
      }}
    >
      <AnimatePresence>
        {!isTearing ? (
          /* Normal Note View with Drag Pointer Support & NoteIntelligence Rounded Corner Light */
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: -10 }}
            animate={
              effectiveIntelPhase === 'vanishing'
                ? { scale: 0.93, opacity: 0, y: -8, filter: 'blur(4px)' }
                : { scale: 1, opacity: 1, y: 0, filter: 'blur(0px)' }
            }
            exit={{ scale: 0.9, opacity: 0 }}
            transition={
              effectiveIntelPhase === 'vanishing'
                ? { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                : { type: 'spring', damping: 22, stiffness: 280 }
            }
            className="w-full h-full relative rounded-xl"
            style={{
              boxShadow:
                effectiveIntelPhase === 'orbiting'
                  ? `0 0 28px -4px ${headerColor}66`
                  : 'none',
              transition: 'box-shadow 0.32s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            onPointerDown={handlePointerDown}
          >
            {/* NoteIntelligence Rounded Corner Orbit Light */}
            {isLightActive && (
              <>
                {/* Top-left corner radiant flare */}
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={
                    effectiveIntelPhase === 'orbiting'
                      ? { opacity: [0.55, 0.95, 0.65], scale: [0.9, 1.12, 0.96] }
                      : { opacity: 0, scale: 0.65 }
                  }
                  transition={
                    effectiveIntelPhase === 'orbiting'
                      ? { duration: 1.15, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                  }
                  style={{
                    background: `radial-gradient(circle, ${headerColor}cc 0%, ${headerColor}38 45%, transparent 72%)`,
                  }}
                  className="pointer-events-none absolute -top-4 -left-4 w-12 h-12 rounded-full z-50 blur-[3px]"
                />

                {/* Smooth Rounded Perimeter Light Track */}
                <svg
                  aria-hidden="true"
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="pointer-events-none absolute -inset-[3px] w-[calc(100%+6px)] h-[calc(100%+6px)] z-50 overflow-visible"
                >
                  <defs>
                    <filter id={`ni-glow-${lightUid}`} x="-35%" y="-35%" width="170%" height="170%">
                      <feGaussianBlur stdDeviation="3.4" />
                    </filter>
                  </defs>

                  {/* Soft outer theme-colored glow halo */}
                  <motion.rect
                    x="3"
                    y="3"
                    width={noteWidth}
                    height={effectiveHeight}
                    rx="13"
                    ry="13"
                    pathLength={100}
                    fill="none"
                    stroke={headerColor}
                    strokeWidth={7}
                    strokeLinecap="round"
                    filter={`url(#ni-glow-${lightUid})`}
                    initial={{ strokeDasharray: '6 94', strokeDashoffset: 0, strokeOpacity: 0.35 }}
                    animate={
                      effectiveIntelPhase === 'orbiting'
                        ? {
                            strokeDasharray: '28 72',
                            strokeDashoffset: [0, -100],
                            strokeOpacity: 0.92,
                          }
                        : {
                            strokeDasharray: '0 100',
                            strokeOpacity: 0,
                          }
                    }
                    transition={
                      effectiveIntelPhase === 'orbiting'
                        ? {
                            strokeDashoffset: { duration: 0.72, repeat: Infinity, ease: 'linear' },
                            strokeDasharray: { duration: 0.24, ease: 'easeOut' },
                            strokeOpacity: { duration: 0.2, ease: 'easeOut' },
                          }
                        : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
                    }
                  />

                  {/* Crisp theme-colored orbiting beam */}
                  <motion.rect
                    x="3"
                    y="3"
                    width={noteWidth}
                    height={effectiveHeight}
                    rx="13"
                    ry="13"
                    pathLength={100}
                    fill="none"
                    stroke={headerColor}
                    strokeWidth={3}
                    strokeLinecap="round"
                    initial={{ strokeDasharray: '6 94', strokeDashoffset: 0, strokeOpacity: 0.5 }}
                    animate={
                      effectiveIntelPhase === 'orbiting'
                        ? {
                            strokeDasharray: '26 74',
                            strokeDashoffset: [0, -100],
                            strokeOpacity: 1,
                          }
                        : {
                            strokeDasharray: '0 100',
                            strokeOpacity: 0,
                          }
                    }
                    transition={
                      effectiveIntelPhase === 'orbiting'
                        ? {
                            strokeDashoffset: { duration: 0.72, repeat: Infinity, ease: 'linear' },
                            strokeDasharray: { duration: 0.24, ease: 'easeOut' },
                            strokeOpacity: { duration: 0.18, ease: 'easeOut' },
                          }
                        : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                    }
                  />

                  {/* Luminous specular core filament */}
                  <motion.rect
                    x="3"
                    y="3"
                    width={noteWidth}
                    height={effectiveHeight}
                    rx="13"
                    ry="13"
                    pathLength={100}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={1.35}
                    strokeLinecap="round"
                    initial={{ strokeDasharray: '4 96', strokeDashoffset: -3, strokeOpacity: 0.45 }}
                    animate={
                      effectiveIntelPhase === 'orbiting'
                        ? {
                            strokeDasharray: '14 86',
                            strokeDashoffset: [-3, -103],
                            strokeOpacity: 0.9,
                          }
                        : {
                            strokeDasharray: '0 100',
                            strokeOpacity: 0,
                          }
                    }
                    transition={
                      effectiveIntelPhase === 'orbiting'
                        ? {
                            strokeDashoffset: { duration: 0.72, repeat: Infinity, ease: 'linear' },
                            strokeDasharray: { duration: 0.24, ease: 'easeOut' },
                            strokeOpacity: { duration: 0.18, ease: 'easeOut' },
                          }
                        : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                    }
                  />
                </svg>
              </>
            )}

            {renderNoteContent(false)}
          </motion.div>
        ) : (
          /* Realistic Paper Tearing / Ripping Animation Split */
          <div className="w-full h-full relative pointer-events-none">
            {/* Left ripped half tearing away */}
            <motion.div
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
              animate={{
                x: -34,
                y: 56,
                rotate: -15,
                opacity: 0,
                scale: 0.85,
              }}
              transition={{ duration: 0.38, ease: [0.32, 0, 0.67, 0] }}
              style={{
                clipPath: ripPathLeft,
                WebkitClipPath: ripPathLeft,
              }}
              className="absolute inset-0 w-full h-full shadow-2xl"
            >
              {renderNoteContent(true)}
            </motion.div>

            {/* Right ripped half tearing away */}
            <motion.div
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
              animate={{
                x: 36,
                y: 64,
                rotate: 17,
                opacity: 0,
                scale: 0.85,
              }}
              transition={{ duration: 0.38, ease: [0.32, 0, 0.67, 0] }}
              style={{
                clipPath: ripPathRight,
                WebkitClipPath: ripPathRight,
              }}
              className="absolute inset-0 w-full h-full shadow-2xl"
            >
              {renderNoteContent(true)}
            </motion.div>

            {/* Paper tear friction fiber spark line */}
            <motion.div
              initial={{ opacity: 0.8, scaleY: 0 }}
              animate={{ opacity: 0, scaleY: 1.2 }}
              transition={{ duration: 0.2 }}
              className="absolute left-1/2 top-0 bottom-0 w-1 bg-white/40 blur-xs -translate-x-1/2"
            />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
