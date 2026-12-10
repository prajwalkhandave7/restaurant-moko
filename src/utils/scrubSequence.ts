/**
 * Reusable ScrubSequence canvas controller:
 * - Preloads external WebP frame sequences OR extracts ImageBitmaps from video clips at load time
 * - Falls back to a single rAF-throttled (<video> seek >= 1/30s) if bitmap extraction is blocked,
 *   or deterministic photographic synthesis from real dish + macro stills
 * - Caps devicePixelRatio at 2 and uses object-fit: cover math
 * - Only redraws when frame index changes, and releases frames when far off-screen
 */

export type SequenceMode =
  | 'dimsum'
  | 'paella'
  | 'tagine'
  | 'tacos'
  | 'brulee'
  | 'souffle';

interface ScrubSequenceOptions {
  canvas: HTMLCanvasElement;
  mode: SequenceMode;
  frameUrls: string[];
  videoUrl?: string;
  frameCount: number;
  dishImageSrc: string;
  macroImageSrc: string;
  onProgress?: (ratio: number) => void;
}

export class ScrubSequence {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private mode: SequenceMode;
  private frameUrls: string[];
  private videoUrl?: string;
  private frameCount: number;

  private frames: (HTMLImageElement | ImageBitmap)[] = [];
  private dishImg: HTMLImageElement | null = null;
  private macroImg: HTMLImageElement | null = null;
  private fallbackVideo: HTMLVideoElement | null = null;
  private videoSeekRaf: number | null = null;
  private lastVideoTargetTime = -1;

  private dishImageSrc: string;
  private macroImageSrc: string;
  private onProgress?: (ratio: number) => void;

  private loaded = false;
  private loading = false;
  private disposed = false;
  private isActive = false;
  private lastDrawnFrame = -1;
  private currentProgress = 0;

  constructor(opts: ScrubSequenceOptions) {
    this.canvas = opts.canvas;
    this.ctx = opts.canvas.getContext('2d');
    this.mode = opts.mode;
    this.frameUrls = opts.frameUrls;
    this.videoUrl = opts.videoUrl;
    this.frameCount = Math.max(24, opts.frameCount);
    this.dishImageSrc = opts.dishImageSrc;
    this.macroImageSrc = opts.macroImageSrc;
    this.onProgress = opts.onProgress;
  }

  public setActive(active: boolean) {
    this.isActive = active;
    if (!active && this.videoSeekRaf !== null) {
      cancelAnimationFrame(this.videoSeekRaf);
      this.videoSeekRaf = null;
    }
  }

  public isLoaded(): boolean {
    return this.loaded;
  }

  public resetDrawCache() {
    this.lastDrawnFrame = -1;
  }

  public async preload(): Promise<void> {
    if (this.loaded || this.loading || this.disposed) return;
    this.loading = true;

    const loadImg = (src: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    try {
      // 1. Load external WebP/image sequence frames if provided
      if (this.frameUrls.length > 0) {
        let done = 0;
        const loadedFrames = await Promise.all(
          this.frameUrls.map(async (url) => {
            const img = await loadImg(url);
            done += 1;
            if (!this.disposed) {
              this.onProgress?.(done / this.frameUrls.length);
            }
            return img;
          })
        );
        if (!this.disposed) {
          this.frames = loadedFrames.filter((f): f is HTMLImageElement => f !== null);
        }
      }

      // 2. If a video clip URL is provided and no sequence frames exist, extract ImageBitmaps
      if (this.frames.length === 0 && this.videoUrl) {
        const extracted = await this.extractVideoFrames(this.videoUrl);
        if (!this.disposed && extracted.length > 0) {
          this.frames = extracted;
        }
      }

      // 3. Load real dish + macro stills for photographic scrubbing
      if (this.frames.length === 0) {
        const [dish, macro] = await Promise.all([
          loadImg(this.dishImageSrc),
          loadImg(this.macroImageSrc),
        ]);
        if (!this.disposed) {
          this.dishImg = dish;
          this.macroImg = macro;
        }
        this.onProgress?.(1);
      }
    } catch {
      // Graceful fallback — never throw unhandled asset errors
      this.onProgress?.(1);
    }

    if (!this.disposed) {
      this.loaded = true;
      this.loading = false;
      this.resize();
      this.renderAtProgress(this.currentProgress, true);
    }
  }

  /**
   * Extracts frames from an HTMLVideoElement into ImageBitmaps at load time
   * so scroll never calls video.currentTime directly.
   */
  private async extractVideoFrames(url: string): Promise<ImageBitmap[]> {
    if (typeof createImageBitmap !== 'function') return [];

    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';

      const bitmaps: ImageBitmap[] = [];
      let cleanedUp = false;

      const finish = (result: ImageBitmap[]) => {
        if (cleanedUp) return;
        cleanedUp = true;
        video.removeAttribute('src');
        video.load();
        resolve(result);
      };

      video.onerror = () => finish([]);
      video.onloadedmetadata = async () => {
        try {
          const duration = video.duration;
          if (!duration || !Number.isFinite(duration)) {
            finish([]);
            return;
          }

          const targetCount = Math.min(this.frameCount, 72);
          const off = document.createElement('canvas');
          const vw = Math.min(1280, video.videoWidth || 640);
          const vh = Math.round((vw / Math.max(1, video.videoWidth || 640)) * (video.videoHeight || 480));
          off.width = vw;
          off.height = vh;
          const offCtx = off.getContext('2d');
          if (!offCtx) {
            finish([]);
            return;
          }

          for (let i = 0; i < targetCount; i++) {
            if (this.disposed) {
              bitmaps.forEach((b) => b.close());
              finish([]);
              return;
            }
            const t = (i / Math.max(1, targetCount - 1)) * Math.max(0.01, duration - 0.02);
            await new Promise<void>((resSeek) => {
              const onSeeked = () => {
                video.removeEventListener('seeked', onSeeked);
                resSeek();
              };
              video.addEventListener('seeked', onSeeked);
              video.currentTime = t;
            });
            offCtx.drawImage(video, 0, 0, vw, vh);
            const bmp = await createImageBitmap(off);
            bitmaps.push(bmp);
            this.onProgress?.((i + 1) / targetCount);
          }

          finish(bitmaps);
        } catch {
          // If CORS blocks canvas readback, fall back to throttled video seeker
          this.initThrottledFallbackVideo(url);
          finish([]);
        }
      };

      video.src = url;
    });
  }

  private initThrottledFallbackVideo(url: string) {
    if (this.fallbackVideo || this.disposed) return;
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    this.fallbackVideo = video;
  }

  private scheduleFallbackVideoDraw(progress: number) {
    const video = this.fallbackVideo;
    if (!video || !video.duration || this.disposed || !this.isActive) return;

    const targetTime = progress * Math.max(0.01, video.duration - 0.02);
    if (Math.abs(targetTime - this.lastVideoTargetTime) < 1 / 30) return;
    this.lastVideoTargetTime = targetTime;

    if (this.videoSeekRaf !== null) return;
    this.videoSeekRaf = requestAnimationFrame(() => {
      this.videoSeekRaf = null;
      if (!this.isActive || this.disposed || !this.fallbackVideo) return;

      const drawFrame = () => {
        if (!this.ctx || !this.fallbackVideo || !this.isActive) return;
        this.drawCover(this.fallbackVideo, 0, 0, this.canvas.width, this.canvas.height);
      };

      const v = this.fallbackVideo as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: () => void) => number;
      };
      if (typeof v.requestVideoFrameCallback === 'function') {
        v.requestVideoFrameCallback(drawFrame);
      } else {
        v.addEventListener('seeked', drawFrame, { once: true });
      }
      v.currentTime = this.lastVideoTargetTime;
    });
  }

  public resize() {
    if (this.disposed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const isMobile = window.innerWidth < 768;
    const targetW = Math.min(
      isMobile ? 800 : 1600,
      Math.max(320, Math.round((rect.width || 640) * dpr))
    );
    const targetH = Math.max(240, Math.round((rect.height || 480) * dpr));

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.lastDrawnFrame = -1;
      if (this.isActive) {
        this.renderAtProgress(this.currentProgress, true);
      }
    }
  }

  public renderAtProgress(progress: number, force = false) {
    if (this.disposed || !this.ctx) return;
    if (!this.isActive && !force) return;

    const clamped = Math.max(0, Math.min(1, progress));
    this.currentProgress = clamped;

    if (this.fallbackVideo && this.frames.length === 0) {
      this.scheduleFallbackVideoDraw(clamped);
      return;
    }

    const total = this.frames.length > 0 ? this.frames.length : this.frameCount;
    const frameIdx = Math.min(total - 1, Math.floor(clamped * (total - 1)));

    if (!force && frameIdx === this.lastDrawnFrame) return;
    this.lastDrawnFrame = frameIdx;

    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w === 0 || h === 0) return;

    this.ctx.clearRect(0, 0, w, h);

    if (this.frames.length > 0) {
      const frame = this.frames[frameIdx];
      if (frame) {
        this.drawCover(frame, 0, 0, w, h, 1, 0, 0);
      }
      return;
    }

    const p = frameIdx / Math.max(1, total - 1);
    this.drawPhotographicSequenceFrame(p, w, h);
  }

  private drawCover(
    source: HTMLImageElement | ImageBitmap | HTMLVideoElement,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    zoom = 1,
    offsetX = 0,
    offsetY = 0
  ) {
    if (!this.ctx) return;
    const sw =
      source instanceof HTMLVideoElement ? source.videoWidth : source.width;
    const sh =
      source instanceof HTMLVideoElement ? source.videoHeight : source.height;
    if (sw === 0 || sh === 0) return;

    const imgRatio = sw / sh;
    const boxRatio = dw / dh;

    let drawW = dw * zoom;
    let drawH = dh * zoom;
    if (imgRatio > boxRatio) {
      drawH = dh * zoom;
      drawW = drawH * imgRatio;
    } else {
      drawW = dw * zoom;
      drawH = drawW / imgRatio;
    }

    const x = dx + (dw - drawW) * 0.5 + offsetX;
    const y = dy + (dh - drawH) * 0.5 + offsetY;
    this.ctx.drawImage(source, x, y, drawW, drawH);
  }

  private drawPhotographicSequenceFrame(p: number, w: number, h: number) {
    const ctx = this.ctx;
    if (!ctx) return;

    const baseImg = this.dishImg;
    const macroImg = this.macroImg || this.dishImg;

    if (this.mode === 'dimsum') {
      if (baseImg) {
        ctx.save();
        ctx.globalAlpha = 1;
        this.drawCover(baseImg, 0, 0, w, h, 1.0 + p * 0.16, 0, p * h * 0.03);
        ctx.restore();
      }
      if (macroImg && p > 0.32) {
        const reveal = Math.min(1, (p - 0.32) / 0.62);
        ctx.save();
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, Math.max(w, h) * 0.72 * reveal, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalAlpha = Math.min(1, reveal * 1.25);
        this.drawCover(macroImg, 0, 0, w, h, 1.12 - reveal * 0.08, 0, 0);
        ctx.restore();
      }
      // Subtle translucent heat vapor (soft low-alpha mist)
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const phase = (p * 1.3 + i * 0.19) % 1;
        const sx = w * (0.3 + i * 0.1) + Math.sin(p * 4 + i) * 16;
        const sy = h * (0.76 - phase * 0.66);
        const rad = w * (0.14 + phase * 0.16);
        const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
        grad.addColorStop(0, `rgba(255,252,245,${(1 - phase) * 0.13})`);
        grad.addColorStop(1, 'rgba(255,252,245,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (this.mode === 'paella') {
      if (baseImg) {
        this.drawCover(baseImg, 0, 0, w, h, 1.0 + p * 0.14, 0, 0);
      }
      if (macroImg && p > 0.34) {
        const mix = Math.min(1, (p - 0.34) / 0.58);
        ctx.save();
        ctx.globalAlpha = mix;
        this.drawCover(macroImg, 0, 0, w, h, 1.12 - mix * 0.07, 0, 0);
        ctx.restore();
      }
      // Warm golden-hour studio sunbeam sweep from top-left
      const beam = Math.sin(p * Math.PI);
      if (beam > 0.04) {
        ctx.save();
        const grad = ctx.createRadialGradient(
          w * (0.28 + p * 0.28),
          h * 0.25,
          12,
          w * 0.45,
          h * 0.45,
          w * 0.65
        );
        grad.addColorStop(0, `rgba(255, 224, 156, ${beam * 0.22})`);
        grad.addColorStop(1, 'rgba(255, 224, 156, 0)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      return;
    }

    if (this.mode === 'tagine') {
      const img = macroImg || baseImg;
      if (img) {
        this.drawCover(img, 0, 0, w, h, 1.0 + p * 0.2, 0, -p * 12);
      }
      // Soft hearth amber glow + delicate rising vapor
      ctx.save();
      const glow = ctx.createRadialGradient(w * 0.46, h * 0.58, 10, w * 0.46, h * 0.58, w * 0.52);
      glow.addColorStop(0, `rgba(255, 190, 96, ${0.08 + Math.sin(p * Math.PI) * 0.14})`);
      glow.addColorStop(1, 'rgba(255, 190, 96, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      ctx.save();
      for (let i = 0; i < 4; i++) {
        const phase = (p * 1.15 + i * 0.24) % 1;
        const sx = w * (0.34 + i * 0.09) + Math.sin(p * 3.5 + i) * 12;
        const sy = h * (0.68 - phase * 0.58);
        const rad = w * (0.12 + phase * 0.15);
        const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
        grad.addColorStop(0, `rgba(255,248,236,${(1 - phase) * 0.1})`);
        grad.addColorStop(1, 'rgba(255,248,236,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (this.mode === 'tacos') {
      if (baseImg) {
        this.drawCover(baseImg, 0, 0, w, h, 1.02 + p * 0.16, -p * 8, p * 4);
      }
      // Crisp high-noon specular sunlight sweep
      const gleam = Math.sin(p * Math.PI);
      if (gleam > 0.03) {
        ctx.save();
        const grad = ctx.createRadialGradient(
          w * (0.72 - p * 0.34),
          h * (0.28 + p * 0.24),
          8,
          w * 0.55,
          h * 0.45,
          w * 0.52
        );
        grad.addColorStop(0, `rgba(255, 250, 232, ${gleam * 0.2})`);
        grad.addColorStop(1, 'rgba(255, 250, 232, 0)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      return;
    }

    if (this.mode === 'brulee') {
      if (baseImg) {
        this.drawCover(baseImg, 0, 0, w, h, 1.02 + p * 0.12, 0, 0);
      }
      if (macroImg) {
        const reveal = Math.min(1, Math.max(0, (p - 0.28) / 0.52));
        ctx.save();
        ctx.globalAlpha = reveal;
        this.drawCover(macroImg, 0, 0, w, h, 1.1 - reveal * 0.06, 0, 0);
        ctx.restore();
      }
      const glowPeak = Math.sin(p * Math.PI);
      if (glowPeak > 0.04) {
        ctx.save();
        const gx = w * (0.36 + p * 0.28);
        const gy = h * 0.44;
        const grad = ctx.createRadialGradient(gx, gy, 8, gx, gy, w * 0.42);
        grad.addColorStop(0, `rgba(255, 200, 108, ${glowPeak * 0.28})`);
        grad.addColorStop(0.5, `rgba(235, 128, 48, ${glowPeak * 0.12})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      return;
    }

    // Soufflé: gentle upward lens rise + macro crumb interior wipe + subtle warm vapor
    if (baseImg) {
      this.drawCover(baseImg, 0, 0, w, h, 1.02 + p * 0.14, 0, -p * h * 0.04);
    }
    if (macroImg && p > 0.35) {
      const wipe = Math.min(1, (p - 0.35) / 0.55);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w * wipe, h);
      ctx.clip();
      this.drawCover(macroImg, 0, 0, w, h, 1.06, 0, 0);
      ctx.restore();
    }
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const phase = (p * 1.1 + i * 0.25) % 1;
      const sx = w * (0.36 + i * 0.08) + Math.sin(p * 3 + i) * 10;
      const sy = h * (0.52 - phase * 0.44);
      const rad = w * (0.1 + phase * 0.14);
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
      grad.addColorStop(0, `rgba(255, 248, 240, ${(1 - phase) * 0.1})`);
      grad.addColorStop(1, 'rgba(255, 248, 240, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Release cached frames/bitmaps when chapter is >2 chapters away to keep memory flat.
   */
  public releaseFrames() {
    for (const f of this.frames) {
      if (typeof ImageBitmap !== 'undefined' && f instanceof ImageBitmap) {
        f.close();
      }
    }
    this.frames = [];
    this.dishImg = null;
    this.macroImg = null;
    this.loaded = false;
    this.loading = false;
    this.lastDrawnFrame = -1;
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  public dispose() {
    this.disposed = true;
    this.setActive(false);
    this.releaseFrames();
    if (this.fallbackVideo) {
      this.fallbackVideo.removeAttribute('src');
      this.fallbackVideo.load();
      this.fallbackVideo = null;
    }
  }
}
