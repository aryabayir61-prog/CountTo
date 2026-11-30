import { musicAudioEngine, PRESET_SONGS, SongTrack } from './musicAudioEngine';
import { pipService } from './pipService';

export interface MusicPiPState {
  track: SongTrack;
  colors: [string, string];
  isPlaying: boolean;
  duration: number;
  isSchoolBlocked: boolean;
}

const CANVAS_W = 960;
const CANVAS_H = 540;
const VINYL_CX = 562;
const VINYL_CY = 270;
const VINYL_R = 178;
const SLEEVE_CX = 338;
const SLEEVE_CY = 270;
const SLEEVE_SIZE = 336;
const PIVOT_X = 762;
const PIVOT_Y = 130;

function parseHexColor(hex: string): [number, number, number] {
  const clean = (hex || '').replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (![r, g, b].some(isNaN)) return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (![r, g, b].some(isNaN)) return [r, g, b];
  }
  return [36, 36, 41];
}

function mixHex(hexA: string, hexB: string, weightA: number): string {
  const [rA, gA, bA] = parseHexColor(hexA);
  const [rB, gB, bB] = parseHexColor(hexB);
  const wA = Math.max(0, Math.min(1, weightA));
  const wB = 1 - wA;
  const r = Math.round(rA * wA + rB * wB);
  const g = Math.round(gA * wA + gB * wB);
  const b = Math.round(bA * wA + bB * wB);
  return `rgb(${r}, ${g}, ${b})`;
}

function hexWithAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHexColor(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fitTextWithEllipsis(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const raw = (text || '').trim();
  if (!raw) return '';
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let trimmed = raw;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trimEnd()}...`;
}

class MusicPiPService {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private discBuffer: HTMLCanvasElement | null = null;
  private sheenBuffer: HTMLCanvasElement | null = null;
  private video: HTMLVideoElement | null = null;

  private track: SongTrack = PRESET_SONGS[0];
  private colors: [string, string] = PRESET_SONGS[0].colors;
  private isPlaying: boolean = false;
  private duration: number = PRESET_SONGS[0].durationSec || 180;
  private isSchoolBlocked: boolean = false;

  // Cover image cache (CORS-safe)
  private loadedCoverUrl: string = '';
  private coverImg: HTMLImageElement | null = null;
  private coverLoadFailed: boolean = false;
  private lastDiscKey: string = '';

  // Vinyl platter & tonearm physics
  private vinylAngleDeg: number = 0;
  private vinylVelocityDegPerSec: number = 0;
  private tonearmAngleDeg: number = -3.5;
  private lastTickPerfMs: number = 0;

  // Background-safe render ticker & silent audio track for native Auto-PiP eligibility
  private tickIntervalId: number | null = null;
  private tickWorker: Worker | null = null;
  private silentAudioCtx: AudioContext | null = null;
  private silentAudioTrack: MediaStreamTrack | null = null;
  private isPiPActive: boolean = false;
  private isEnteringPiP: boolean = false;
  private autoEnteredPiP: boolean = false;
  private isPrimed: boolean = false;
  private hasLifecycleListeners: boolean = false;

  constructor() {
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      this.setupLifecycleListeners();
    }
  }

  private ensureSilentAudioTrack(): MediaStreamTrack | null {
    if (this.silentAudioTrack && this.silentAudioTrack.readyState === 'live') {
      if (this.silentAudioCtx?.state === 'suspended') {
        this.silentAudioCtx.resume().catch(() => {});
      }
      return this.silentAudioTrack;
    }

    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = this.silentAudioCtx || new AudioCtx();
      this.silentAudioCtx = ctx;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const dest = ctx.createMediaStreamDestination();
      osc.connect(gain);
      gain.connect(dest);
      osc.start();
      const track = dest.stream.getAudioTracks()[0] || null;
      this.silentAudioTrack = track;
      return track;
    } catch {
      return null;
    }
  }

  private attachStreamToVideo(includeAudio = false) {
    if (!this.canvas || !this.video) return;
    if (!this.video.srcObject) {
      const captureFn = (this.canvas as any).captureStream;
      if (typeof captureFn !== 'function') return;
      const stream: MediaStream = captureFn.call(this.canvas, 30);
      this.video.srcObject = stream;
    }

    if (includeAudio && this.video.srcObject instanceof MediaStream) {
      const existingAudio = this.video.srcObject.getAudioTracks();
      if (existingAudio.length === 0) {
        const audioTrack = this.ensureSilentAudioTrack();
        if (audioTrack) {
          this.video.srcObject.addTrack(audioTrack);
          this.video.muted = false;
          this.video.volume = 0.01;
        }
      }
    }
  }

  private ensureInitialized(): boolean {
    if (typeof document === 'undefined') return false;
    if (this.canvas && this.ctx && this.video) return true;

    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return false;

    this.canvas = canvas;
    this.ctx = ctx;

    this.buildSheenBuffer();
    this.rebuildDiscBuffer();

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.setAttribute('aria-hidden', 'true');
    try {
      (video as any).autoPictureInPicture = true;
    } catch {}
    video.style.position = 'fixed';
    video.style.top = '-9999px';
    video.style.left = '-9999px';
    video.style.width = '1px';
    video.style.height = '1px';
    video.style.opacity = '0';
    video.style.pointerEvents = 'none';

    document.body.appendChild(video);
    this.video = video;

    video.addEventListener('enterpictureinpicture', () => {
      this.isPiPActive = true;
      if (document.visibilityState === 'hidden') {
        this.autoEnteredPiP = true;
      }
      this.startRenderLoop();
    });

    video.addEventListener('leavepictureinpicture', () => {
      this.isPiPActive = false;
      this.autoEnteredPiP = false;
      this.stopRenderLoop();
      if (!this.isPlaying && this.video && !this.video.paused) {
        this.video.pause();
      }
    });

    this.drawFrame(0);
    return true;
  }

  private setupLifecycleListeners() {
    if (this.hasLifecycleListeners) return;
    this.hasLifecycleListeners = true;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (
          this.isPlaying &&
          !this.isSchoolBlocked &&
          !this.isPiPActive &&
          !pipService.getIsActive() &&
          !document.pictureInPictureElement
        ) {
          this.enterPictureInPicture(true);
        }
      } else if (document.visibilityState === 'visible') {
        if (this.autoEnteredPiP && this.isPiPActive) {
          this.exitPictureInPicture();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    this.registerMediaSessionHandlers();
  }

  private registerMediaSessionHandlers() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    const trySetHandler = (
      action: MediaSessionAction | 'enterpictureinpicture',
      handler: () => void
    ) => {
      try {
        ms.setActionHandler(action as MediaSessionAction, handler);
      } catch {
        // Unsupported on this browser
      }
    };

    trySetHandler('play', () => {
      this.notifyUserPlaybackGesture();
      musicAudioEngine.resume();
    });
    trySetHandler('pause', () => {
      musicAudioEngine.pause();
    });
    trySetHandler('previoustrack', () => {
      this.notifyUserPlaybackGesture();
      musicAudioEngine.previous();
    });
    trySetHandler('nexttrack', () => {
      this.notifyUserPlaybackGesture();
      musicAudioEngine.next();
    });
    trySetHandler('enterpictureinpicture', () => {
      if (
        this.isPlaying &&
        !this.isSchoolBlocked &&
        !pipService.getIsActive() &&
        !document.pictureInPictureElement
      ) {
        this.enterPictureInPicture(true);
      }
    });
  }

  private syncMediaSessionMetadata() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      if (typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: this.track.name,
          artist: this.track.artist,
          album: 'CountTo Music',
          artwork: this.track.albumCover
            ? [
                { src: this.track.albumCover, sizes: '600x600', type: 'image/jpeg' },
              ]
            : [],
        });
      }
      navigator.mediaSession.playbackState = this.isPlaying ? 'playing' : 'paused';
    } catch {
      // Ignore MediaSession metadata errors
    }
  }

  public updateState(state: MusicPiPState) {
    const trackChanged = state.track.id !== this.track.id || state.track.name !== this.track.name;
    const colorsChanged =
      state.colors[0] !== this.colors[0] || state.colors[1] !== this.colors[1];

    this.track = state.track;
    this.colors = state.colors;
    this.isPlaying = state.isPlaying;
    this.duration = state.duration > 0 ? state.duration : state.track.durationSec || 180;
    this.isSchoolBlocked = state.isSchoolBlocked;

    if (this.isSchoolBlocked && this.isPiPActive) {
      this.exitPictureInPicture();
    }

    if (state.track.albumCover && state.track.albumCover !== this.loadedCoverUrl) {
      this.loadAlbumCover(state.track.albumCover);
    }

    if (trackChanged || colorsChanged) {
      this.rebuildDiscBuffer();
    }

    this.syncMediaSessionMetadata();
    this.registerMediaSessionHandlers();

    if (this.video) {
      if (this.isPlaying && !this.isSchoolBlocked) {
        if (this.isPrimed && this.video.paused) {
          this.video.play().catch(() => {});
        }
      } else if (!this.isPiPActive && !this.video.paused) {
        this.video.pause();
      }
    }

    if (this.canvas && this.ctx && !this.isPiPActive) {
      this.drawFrame(0);
    }
  }

  // Must be invoked during user playback gestures (Play / Select / Next / Prev)
  // so the hidden captureStream <video> stays active & primed for instant Auto-PiP on tab switch.
  public notifyUserPlaybackGesture() {
    if (typeof document === 'undefined' || this.isSchoolBlocked) return;
    if (!this.ensureInitialized() || !this.canvas || !this.video) return;

    try {
      (this.video as any).autoPictureInPicture = true;
    } catch {}

    this.drawFrame(0);
    this.attachStreamToVideo(true);

    if (this.video.paused) {
      this.video
        .play()
        .then(() => {
          this.isPrimed = true;
        })
        .catch(() => {
          // Retry muted if unmuted autoplay was rejected
          if (this.video) {
            this.video.muted = true;
            this.video.play().then(() => {
              this.isPrimed = true;
            }).catch(() => {});
          }
        });
    } else {
      this.isPrimed = true;
    }
  }

  private loadAlbumCover(url: string) {
    this.loadedCoverUrl = url;
    this.coverLoadFailed = false;
    this.coverImg = null;

    if (typeof Image === 'undefined' || !url) {
      this.coverLoadFailed = true;
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (this.loadedCoverUrl !== url) return;
      this.coverImg = img;
      this.coverLoadFailed = false;
      if (this.canvas && this.ctx) {
        this.drawFrame(0);
      }
    };
    img.onerror = () => {
      if (this.loadedCoverUrl !== url) return;
      this.coverImg = null;
      this.coverLoadFailed = true;
      if (this.canvas && this.ctx) {
        this.drawFrame(0);
      }
    };
    img.src = url;
  }

  private buildSheenBuffer() {
    const size = VINYL_R * 2 + 8;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const sctx = c.getContext('2d');
    if (!sctx) return;

    const half = size / 2;
    sctx.save();
    sctx.beginPath();
    sctx.arc(half, half, VINYL_R, 0, Math.PI * 2);
    sctx.clip();

    if (typeof sctx.createConicGradient === 'function') {
      // Matches CSS: conic-gradient(from 28deg at 50% 50%, ...)
      // Canvas startAngle 0 is +X (3 o'clock); CSS 0deg is -Y (12 o'clock) -> offset -90deg.
      const startRad = ((28 - 90) * Math.PI) / 180;
      const g = sctx.createConicGradient(startRad, half, half);
      g.addColorStop(0 / 360, 'rgba(255,255,255,0)');
      g.addColorStop(26 / 360, 'rgba(255,255,255,0.22)');
      g.addColorStop(54 / 360, 'rgba(255,255,255,0.04)');
      g.addColorStop(92 / 360, 'rgba(255,255,255,0)');
      g.addColorStop(182 / 360, 'rgba(255,255,255,0)');
      g.addColorStop(208 / 360, 'rgba(255,255,255,0.18)');
      g.addColorStop(236 / 360, 'rgba(255,255,255,0.03)');
      g.addColorStop(274 / 360, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, size, size);
    }

    sctx.restore();
    this.sheenBuffer = c;
  }

  private rebuildDiscBuffer() {
    const key = `${this.track.id}::${this.track.name}::${this.track.artist}::${this.colors[0]}`;
    if (key === this.lastDiscKey && this.discBuffer) return;
    this.lastDiscKey = key;

    const size = VINYL_R * 2 + 12;
    const c = this.discBuffer || document.createElement('canvas');
    c.width = size;
    c.height = size;
    const dctx = c.getContext('2d');
    if (!dctx) return;

    const cx = size / 2;
    const cy = size / 2;
    dctx.clearRect(0, 0, size, size);

    // Base dark vinyl body
    dctx.save();
    dctx.beginPath();
    dctx.arc(cx, cy, VINYL_R, 0, Math.PI * 2);
    dctx.fillStyle = '#09090b';
    dctx.fill();
    dctx.clip();

    // Fine concentric grooves matching repeating-radial-gradient (#0c0c0f -> #17171d -> #09090c)
    for (let r = 82; r < VINYL_R - 1; r += 3.3) {
      dctx.beginPath();
      dctx.arc(cx, cy, r, 0, Math.PI * 2);
      dctx.strokeStyle = '#0c0c0f';
      dctx.lineWidth = 1.4;
      dctx.stroke();

      dctx.beginPath();
      dctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
      dctx.strokeStyle = '#17171d';
      dctx.lineWidth = 0.9;
      dctx.stroke();
    }

    // Outer lead-in bevel
    dctx.beginPath();
    dctx.arc(cx, cy, VINYL_R - 0.5, 0, Math.PI * 2);
    dctx.strokeStyle = 'rgba(255,255,255,0.15)';
    dctx.lineWidth = 1;
    dctx.stroke();

    // LP track divider rings (inset 12% & inset 21%)
    dctx.beginPath();
    dctx.arc(cx, cy, VINYL_R * 0.76, 0, Math.PI * 2);
    dctx.strokeStyle = 'rgba(255,255,255,0.06)';
    dctx.lineWidth = 1;
    dctx.stroke();

    dctx.beginPath();
    dctx.arc(cx, cy, VINYL_R * 0.58, 0, Math.PI * 2);
    dctx.strokeStyle = 'rgba(255,255,255,0.05)';
    dctx.lineWidth = 1;
    dctx.stroke();

    // Dead-wax inner run-out zone (inset 28%)
    const deadWaxR = VINYL_R * 0.44;
    dctx.beginPath();
    dctx.arc(cx, cy, deadWaxR, 0, Math.PI * 2);
    dctx.fillStyle = 'rgba(9,9,11,0.60)';
    dctx.fill();
    dctx.strokeStyle = 'rgba(255,255,255,0.09)';
    dctx.lineWidth = 1;
    dctx.stroke();

    // Printed center paper label (146 / 344 diameter ratio -> radius ~75.5)
    const labelR = VINYL_R * (146 / 344);
    dctx.save();
    dctx.beginPath();
    dctx.arc(cx, cy, labelR, 0, Math.PI * 2);
    dctx.strokeStyle = 'rgba(0,0,0,0.85)';
    dctx.lineWidth = 4;
    dctx.stroke();

    const labelGrad = dctx.createRadialGradient(
      cx - labelR * 0.24,
      cy - labelR * 0.36,
      2,
      cx,
      cy,
      labelR
    );
    labelGrad.addColorStop(0, mixHex(this.colors[0], '#eef0f2', 0.22));
    labelGrad.addColorStop(1, mixHex(this.colors[0], '#d4d8dd', 0.30));
    dctx.fillStyle = labelGrad;
    dctx.fill();

    // Subtle inset paper ring shadow
    dctx.beginPath();
    dctx.arc(cx, cy, labelR - 1, 0, Math.PI * 2);
    dctx.strokeStyle = 'rgba(0,0,0,0.14)';
    dctx.lineWidth = 2;
    dctx.stroke();

    // Subtle printed inner ring (inset 7px)
    dctx.beginPath();
    dctx.arc(cx, cy, labelR - 7, 0, Math.PI * 2);
    dctx.strokeStyle = 'rgba(23,23,23,0.15)';
    dctx.lineWidth = 1;
    dctx.stroke();

    // Track Title (top half)
    dctx.textAlign = 'center';
    dctx.textBaseline = 'middle';
    dctx.fillStyle = '#171717';
    dctx.font = '700 12.5px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    const fittedTitle = fitTextWithEllipsis(dctx, this.track.name, 104);
    dctx.fillText(fittedTitle, cx, cy - 33);

    // Artist Name (bottom half)
    dctx.fillStyle = '#404040';
    dctx.font = '500 10.5px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    const fittedArtist = fitTextWithEllipsis(dctx, this.track.artist, 98);
    dctx.fillText(fittedArtist, cx, cy + 31);

    // Micro barcode accent
    drawRoundedRectPath(dctx, cx - 8, cy + 56, 16, 2, 1);
    dctx.fillStyle = 'rgba(23,23,23,0.25)';
    dctx.fill();

    dctx.restore();
    dctx.restore();

    this.discBuffer = c;
  }

  private drawFrame(dtSec: number) {
    const ctx = this.ctx;
    if (!ctx) return;

    // 1. Physics update (smooth belt-drive vinyl inertia + damped tonearm sweep)
    const targetVel = this.isPlaying ? 82 : 0;
    if (dtSec > 0) {
      this.vinylVelocityDegPerSec +=
        (targetVel - this.vinylVelocityDegPerSec) * Math.min(1, dtSec * 5.2);
      if (!this.isPlaying && this.vinylVelocityDegPerSec < 0.08) {
        this.vinylVelocityDegPerSec = 0;
      }
      this.vinylAngleDeg =
        (this.vinylAngleDeg + this.vinylVelocityDegPerSec * dtSec) % 360;
    }

    const liveSec = musicAudioEngine.getPreciseCurrentTime();
    const progressRatio =
      this.duration > 0 ? Math.max(0, Math.min(1, liveSec / this.duration)) : 0;
    const targetArmAngle = this.isPlaying ? 18.5 + progressRatio * 13 : -3.5;

    if (dtSec > 0) {
      this.tonearmAngleDeg +=
        (targetArmAngle - this.tonearmAngleDeg) * Math.min(1, dtSec * 9.5);
    } else {
      this.tonearmAngleDeg = targetArmAngle;
    }

    // 2. Matte Studio Turntable Surface & Restrained Album Tint (0 changes vs FullscreenTurntableModal)
    const bgGrad = ctx.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.44,
      10,
      CANVAS_W * 0.5,
      CANVAS_H * 0.44,
      CANVAS_W * 0.56
    );
    bgGrad.addColorStop(0, mixHex(this.colors[0], '#242429', 0.22));
    bgGrad.addColorStop(0.56, '#16161a');
    bgGrad.addColorStop(1, '#0c0c0f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Secondary soft radial glow at (28%, 52%)
    const glowGrad = ctx.createRadialGradient(
      CANVAS_W * 0.28,
      CANVAS_H * 0.52,
      4,
      CANVAS_W * 0.28,
      CANVAS_H * 0.52,
      CANVAS_W * 0.46
    );
    glowGrad.addColorStop(0, hexWithAlpha(this.colors[1], 0.07));
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 3. Center-Right: Grooved Spinning Vinyl Platter
    // Recessed trough ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(VINYL_CX, VINYL_CY, VINYL_R + 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Disc drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.90)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    ctx.beginPath();
    ctx.arc(VINYL_CX, VINYL_CY, VINYL_R, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();
    ctx.restore();

    // Rotating pre-rendered grooved vinyl + label
    if (this.discBuffer) {
      ctx.save();
      ctx.translate(VINYL_CX, VINYL_CY);
      ctx.rotate((this.vinylAngleDeg * Math.PI) / 180);
      ctx.drawImage(
        this.discBuffer,
        -this.discBuffer.width / 2,
        -this.discBuffer.height / 2
      );
      ctx.restore();
    }

    // Stationary overhead softbox specular conic reflection
    if (this.sheenBuffer) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(
        this.sheenBuffer,
        VINYL_CX - this.sheenBuffer.width / 2,
        VINYL_CY - this.sheenBuffer.height / 2
      );
      ctx.restore();
    }

    // Outer subtle rim highlight
    ctx.beginPath();
    ctx.arc(VINYL_CX, VINYL_CY, VINYL_R - 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Stationary brushed steel center spindle pin
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    const spindleGrad = ctx.createLinearGradient(
      VINYL_CX - 8,
      VINYL_CY - 8,
      VINYL_CX + 8,
      VINYL_CY + 8
    );
    spindleGrad.addColorStop(0, '#f4f4f5');
    spindleGrad.addColorStop(0.5, '#a1a1aa');
    spindleGrad.addColorStop(1, '#3f3f46');
    ctx.beginPath();
    ctx.arc(VINYL_CX, VINYL_CY, 8, 0, Math.PI * 2);
    ctx.fillStyle = spindleGrad;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(VINYL_CX, VINYL_CY, 8, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(38,38,38,0.80)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 4. Left: Tactile Cardboard Album Sleeve (-2.4deg tilted overlapping vinyl)
    ctx.save();
    ctx.translate(SLEEVE_CX, SLEEVE_CY);
    ctx.rotate((-2.4 * Math.PI) / 180);

    const halfS = SLEEVE_SIZE / 2;

    // Deep studio drop shadow casting onto table & vinyl
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.88)';
    ctx.shadowBlur = 50;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 22;
    drawRoundedRectPath(ctx, -halfS, -halfS, SLEEVE_SIZE, SLEEVE_SIZE, 7);
    ctx.fillStyle = '#171717';
    ctx.fill();
    ctx.restore();

    // Sleeve content clipped to rounded rect
    ctx.save();
    drawRoundedRectPath(ctx, -halfS, -halfS, SLEEVE_SIZE, SLEEVE_SIZE, 7);
    ctx.clip();

    if (this.coverImg && !this.coverLoadFailed) {
      // Object-fit: cover
      const iw = this.coverImg.naturalWidth || SLEEVE_SIZE;
      const ih = this.coverImg.naturalHeight || SLEEVE_SIZE;
      const scale = Math.max(SLEEVE_SIZE / iw, SLEEVE_SIZE / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(this.coverImg, -dw / 2, -dh / 2, dw, dh);
    } else {
      const fbGrad = ctx.createLinearGradient(-halfS, -halfS, halfS, halfS);
      fbGrad.addColorStop(0, this.colors[0]);
      fbGrad.addColorStop(1, this.colors[1]);
      ctx.fillStyle = fbGrad;
      ctx.fillRect(-halfS, -halfS, SLEEVE_SIZE, SLEEVE_SIZE);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(fitTextWithEllipsis(ctx, this.track.name, SLEEVE_SIZE - 48), 0, -10);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '500 14px system-ui, -apple-system, sans-serif';
      ctx.fillText(fitTextWithEllipsis(ctx, this.track.artist, SLEEVE_SIZE - 48), 0, 18);
    }

    // Left spine crease
    const spineGrad = ctx.createLinearGradient(-halfS, 0, -halfS + 7, 0);
    spineGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
    spineGrad.addColorStop(0.5, 'rgba(0,0,0,0.20)');
    spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(-halfS, -halfS, 7, SLEEVE_SIZE);

    // Right edge depth shadow onto vinyl
    const rightEdgeGrad = ctx.createLinearGradient(halfS - 5, 0, halfS, 0);
    rightEdgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    rightEdgeGrad.addColorStop(1, 'rgba(0,0,0,0.60)');
    ctx.fillStyle = rightEdgeGrad;
    ctx.fillRect(halfS - 5, -halfS, 5, SLEEVE_SIZE);

    // Matte studio diagonal sheen
    const matteGrad = ctx.createLinearGradient(-halfS, -halfS, halfS, halfS);
    matteGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
    matteGrad.addColorStop(0.45, 'rgba(255,255,255,0)');
    matteGrad.addColorStop(1, 'rgba(0,0,0,0.30)');
    ctx.fillStyle = matteGrad;
    ctx.fillRect(-halfS, -halfS, SLEEVE_SIZE, SLEEVE_SIZE);

    // Top 1px specular rim
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-halfS, -halfS, SLEEVE_SIZE, 1);

    ctx.restore();
    ctx.restore();

    // 5. Far Right: Sculpted Brushed Metal Tonearm
    // Oval recessed turntable plinth baseplate
    ctx.save();
    const plinthX = PIVOT_X - 29;
    const plinthY = PIVOT_Y - 22;
    const plinthW = 58;
    const plinthH = 116;
    drawRoundedRectPath(ctx, plinthX, plinthY, plinthW, plinthH, 29);
    const plinthGrad = ctx.createLinearGradient(0, plinthY, 0, plinthY + plinthH);
    plinthGrad.addColorStop(0, 'rgba(255,255,255,0.07)');
    plinthGrad.addColorStop(0.45, '#1c1c21');
    plinthGrad.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = plinthGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Pivoting Tonearm Assembly
    ctx.save();
    ctx.translate(PIVOT_X, PIVOT_Y);
    ctx.rotate((this.tonearmAngleDeg * Math.PI) / 180);

    // Rear Counterweight
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    drawRoundedRectPath(ctx, -12, -24, 24, 30, 4);
    const cwGrad = ctx.createLinearGradient(0, -24, 0, 6);
    cwGrad.addColorStop(0, '#3f3f46');
    cwGrad.addColorStop(0.5, '#27272a');
    cwGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = cwGrad;
    ctx.fill();
    ctx.restore();
    drawRoundedRectPath(ctx, -12, -24, 24, 30, 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Counterweight groove accent
    drawRoundedRectPath(ctx, -10, -18, 20, 2, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fill();

    // Brushed Aluminum Arm Shaft (drawn before gimbal housing so gimbal sits on top)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.80)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
    drawRoundedRectPath(ctx, -2.75, 10, 5.5, 208, 2.75);
    const shaftGrad = ctx.createLinearGradient(-2.75, 0, 2.75, 0);
    shaftGrad.addColorStop(0, '#9ca3af');
    shaftGrad.addColorStop(0.45, '#f4f4f5');
    shaftGrad.addColorStop(1, '#71717a');
    ctx.fillStyle = shaftGrad;
    ctx.fill();
    ctx.restore();

    // Gimbal Pivot Housing (on top of counterweight & shaft top)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    const gimbalGrad = ctx.createLinearGradient(-16, -16, 16, 16);
    gimbalGrad.addColorStop(0, '#a1a1aa');
    gimbalGrad.addColorStop(0.5, '#3f3f46');
    gimbalGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = gimbalGrad;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner gimbal center screw
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#18181b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Angled Matte-Black Headshell + Finger Lift + Stylus
    ctx.save();
    ctx.translate(0, 215);
    ctx.rotate((19 * Math.PI) / 180);

    // Finger lift wire
    drawRoundedRectPath(ctx, 9, 7, 7, 2, 1);
    ctx.fillStyle = '#d4d4d8';
    ctx.fill();

    // Headshell body
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    drawRoundedRectPath(ctx, -10, 0, 20, 40, 3);
    const hsGrad = ctx.createLinearGradient(0, 0, 0, 40);
    hsGrad.addColorStop(0, '#27272a');
    hsGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = hsGrad;
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, -10, 0, 20, 40, 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Glowing Stylus Tip Pinpoint
    ctx.save();
    if (this.isPlaying) {
      ctx.shadowColor = 'rgba(255,255,255,0.95)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffffff';
    } else {
      ctx.fillStyle = '#52525b';
    }
    ctx.beginPath();
    ctx.arc(0, 35, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  private tickRender = () => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt =
      this.lastTickPerfMs > 0
        ? Math.min(0.1, Math.max(0.001, (now - this.lastTickPerfMs) / 1000))
        : 1 / 30;
    this.lastTickPerfMs = now;
    this.drawFrame(dt);
  };

  private startRenderLoop() {
    this.stopRenderLoop();
    this.lastTickPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    // Inline Web Worker keeps 30fps vinyl rotation unthrottled even when main tab is hidden!
    if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
      try {
        const blob = new Blob(
          ['setInterval(() => postMessage(0), 33);'],
          { type: 'application/javascript' }
        );
        const workerUrl = URL.createObjectURL(blob);
        const worker = new Worker(workerUrl);
        URL.revokeObjectURL(workerUrl);
        worker.onmessage = () => {
          this.tickRender();
        };
        this.tickWorker = worker;
        return;
      } catch {
        // Fallback to interval if Blob Worker is disallowed by CSP
      }
    }

    this.tickIntervalId = window.setInterval(this.tickRender, 33);
  }

  private stopRenderLoop() {
    if (this.tickWorker) {
      try {
        this.tickWorker.terminate();
      } catch {}
      this.tickWorker = null;
    }
    if (this.tickIntervalId !== null) {
      window.clearInterval(this.tickIntervalId);
      this.tickIntervalId = null;
    }
  }

  public async enterPictureInPicture(isAuto = false): Promise<boolean> {
    if (typeof document === 'undefined' || this.isSchoolBlocked) return false;
    if (!document.pictureInPictureEnabled) return false;
    if (pipService.getIsActive()) return false;
    if (this.isEnteringPiP) return false;
    if (!this.ensureInitialized() || !this.canvas || !this.video) return false;

    if (document.pictureInPictureElement === this.video) {
      this.isPiPActive = true;
      return true;
    }

    this.isEnteringPiP = true;
    try {
      this.drawFrame(0);
      this.attachStreamToVideo(false);

      if (this.video.paused) {
        try {
          await this.video.play();
        } catch {
          this.video.muted = true;
          await this.video.play();
        }
      }

      if (this.video.readyState < 1) {
        await new Promise<void>((resolve) => {
          const v = this.video;
          if (!v || v.readyState >= 1) {
            resolve();
            return;
          }
          const done = () => {
            v.removeEventListener('loadedmetadata', done);
            resolve();
          };
          v.addEventListener('loadedmetadata', done, { once: true });
          window.setTimeout(done, 400);
        });
      }

      if (document.pictureInPictureElement && document.pictureInPictureElement !== this.video) {
        return false;
      }

      await this.video.requestPictureInPicture();
      this.isPiPActive = true;
      this.autoEnteredPiP = isAuto;
      this.startRenderLoop();
      return true;
    } catch {
      return false;
    } finally {
      this.isEnteringPiP = false;
    }
  }

  public async exitPictureInPicture(): Promise<void> {
    this.autoEnteredPiP = false;
    this.stopRenderLoop();
    if (typeof document !== 'undefined' && document.pictureInPictureElement === this.video) {
      try {
        await document.exitPictureInPicture();
      } catch {}
    }
    this.isPiPActive = false;
  }
}

export const musicPipService = new MusicPiPService();
