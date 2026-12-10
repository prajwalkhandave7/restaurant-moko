/**
 * Strict Chapter Lifecycle Controller:
 * Enforces INACTIVE / ENTERING / ACTIVE / EXITING states so:
 * - Strictly ONE chapter is ACTIVE (pinned & actively scrubbing/drawing) at any moment
 * - Chapters entering from below (within 100vh) or exiting above (within 100vh) stay visible
 *   at frame 0 / frame 1 in their isolated DOM boxes, preventing plain blank color screens
 * - Chapters completely off-screen are hidden (visibility: hidden; opacity: 0) with resources paused
 */

export type ChapterState = 'INACTIVE' | 'ENTERING' | 'ACTIVE' | 'EXITING';

export interface ChapterHooks {
  id: string;
  index: number;
  wrapperEl: HTMLElement;
  stageEl: HTMLElement;
  onActivate?: () => void;
  onDeactivate?: () => void;
  onPreactivate?: () => void;
  onRenderProgress?: (progress: number, force?: boolean) => void;
  onResetVisuals?: (progress: number) => void;
  onReleaseFarAssets?: () => void;
}

export class Chapter {
  public readonly id: string;
  public readonly index: number;
  public readonly wrapperEl: HTMLElement;
  public readonly stageEl: HTMLElement;
  public state: ChapterState = 'INACTIVE';
  public lastProgress = 0;

  private hooks: ChapterHooks;

  constructor(hooks: ChapterHooks) {
    this.id = hooks.id;
    this.index = hooks.index;
    this.wrapperEl = hooks.wrapperEl;
    this.stageEl = hooks.stageEl;
    this.hooks = hooks;
    this.applyDOMState('INACTIVE');
  }

  public setState(next: ChapterState, progress?: number) {
    const p = progress !== undefined ? progress : this.lastProgress;
    this.lastProgress = p;

    if (next === this.state && next !== 'ACTIVE') {
      return;
    }

    const wasActive = this.state === 'ACTIVE';
    this.state = next;
    this.applyDOMState(next);

    if (next === 'ENTERING') {
      this.hooks.onPreactivate?.();
      this.hooks.onResetVisuals?.(0);
      if (wasActive) this.hooks.onDeactivate?.();
    } else if (next === 'ACTIVE') {
      this.hooks.onActivate?.();
      this.hooks.onRenderProgress?.(p, true);
    } else if (next === 'EXITING') {
      this.hooks.onResetVisuals?.(1);
      if (wasActive) this.hooks.onDeactivate?.();
    } else {
      if (wasActive) this.hooks.onDeactivate?.();
    }
  }

  public freezeAt(progress: number) {
    const nextState: ChapterState = progress >= 0.5 ? 'EXITING' : 'ENTERING';
    if (this.state === nextState) {
      this.lastProgress = progress;
      this.hooks.onResetVisuals?.(progress);
      return;
    }
    this.setState(nextState, progress);
  }

  public scrub(progress: number) {
    if (this.state !== 'ACTIVE') return;
    this.lastProgress = progress;
    this.hooks.onRenderProgress?.(progress, false);
  }

  public resetVisuals(progress: number) {
    this.lastProgress = progress;
    this.hooks.onResetVisuals?.(progress);
  }

  public releaseFarAssets() {
    if (this.state === 'INACTIVE') {
      this.hooks.onReleaseFarAssets?.();
    }
  }

  private applyDOMState(state: ChapterState) {
    const el = this.stageEl;
    if (state === 'ACTIVE') {
      el.style.visibility = 'visible';
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.zIndex = '2';
      el.style.willChange = 'transform';
    } else if (state === 'ENTERING' || state === 'EXITING') {
      el.style.visibility = 'visible';
      el.style.opacity = '1';
      el.style.pointerEvents = 'none';
      el.style.zIndex = '1';
      el.style.willChange = 'auto';
    } else {
      el.style.visibility = 'hidden';
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      el.style.zIndex = '0';
      el.style.willChange = 'auto';
    }
  }
}

export class ChapterCoordinator {
  private chapters: Chapter[] = [];
  private activeId: string | null = null;
  private onDebugReport?: (info: {
    activeId: string | null;
    activeIndex: number;
    activeCount: number;
  }) => void;

  constructor(
    onDebugReport?: (info: {
      activeId: string | null;
      activeIndex: number;
      activeCount: number;
    }) => void
  ) {
    this.onDebugReport = onDebugReport;
  }

  public register(chapter: Chapter) {
    this.chapters.push(chapter);
    this.chapters.sort((a, b) => a.index - b.index);
  }

  public clear() {
    this.chapters = [];
    this.activeId = null;
  }

  public getChapters(): Chapter[] {
    return this.chapters;
  }

  public getActiveChapter(): Chapter | null {
    return this.chapters.find((c) => c.id === this.activeId) || null;
  }

  /**
   * Activates target chapter exclusively as ACTIVE, keeps immediately adjacent
   * pre/post transition chapters ready only if needed, and marks off-screen chapters INACTIVE.
   */
  public activateOnly(targetId: string, progress?: number) {
    const target = this.chapters.find((c) => c.id === targetId);
    if (!target) return;

    this.activeId = targetId;
    target.setState('ACTIVE', progress);

    for (const ch of this.chapters) {
      if (ch.id !== targetId) {
        ch.setState('INACTIVE');
        if (Math.abs(ch.index - target.index) > 2) {
          ch.releaseFarAssets();
        }
      }
    }

    this.assertSingleActive('activateOnly');
  }

  public preactivate(targetId: string) {
    const target = this.chapters.find((c) => c.id === targetId);
    if (!target || target.state === 'ACTIVE') return;
    target.setState('ENTERING', 0);
  }

  public enterBoundary(targetId: string) {
    const target = this.chapters.find((c) => c.id === targetId);
    if (!target || target.state === 'ACTIVE') return;
    target.setState('ENTERING', 0);
  }

  public exitBoundary(targetId: string) {
    const target = this.chapters.find((c) => c.id === targetId);
    if (!target || target.state === 'ACTIVE') return;
    target.setState('EXITING', 1);
  }

  public deactivateAll() {
    this.activeId = null;
    for (const ch of this.chapters) {
      if (ch.state !== 'INACTIVE') {
        ch.setState('INACTIVE');
      }
    }
    this.emitDebug();
  }

  /**
   * Reconciles every chapter state directly from scrollY:
   * - Inside [start, end]: strictly ONE chapter is ACTIVE (skips redundant reset if already ACTIVE)
   * - Between (end_i, start_{i+1}) (the 100vh natural unpin scroll between chapters):
   *   chapter i is EXITING (frozen at frame 1 scrolling off top) and chapter i+1 is
   *   ENTERING (visible at frame 0 scrolling in from bottom), so ZERO blank screens appear!
   */
  public reconcileFromScroll(scrollY: number, ranges: { id: string; start: number; end: number }[]) {
    if (this.chapters.length === 0 || ranges.length === 0) return;

    const vh = window.innerHeight || 900;

    // 1. Check if scrollY is inside any pinned chapter range [start, end]
    for (const r of ranges) {
      if (scrollY >= r.start - 2 && scrollY <= r.end + 2) {
        if (this.activeId === r.id) {
          const current = this.chapters.find((c) => c.id === r.id);
          if (current?.state === 'ACTIVE') return;
        }
        const span = Math.max(1, r.end - r.start);
        const p = Math.max(0, Math.min(1, (scrollY - r.start) / span));
        this.activateOnly(r.id, p);
        return;
      }
    }

    // 2. Before first pinned trigger
    if (scrollY < ranges[0].start) {
      if (this.activeId !== ranges[0].id) {
        this.activateOnly(ranges[0].id, 0);
      }
      return;
    }

    // 3. Inside any unpin-to-pin transition gap between range[i].end and range[i+1].start (or post-interlude exit)
    for (let i = 0; i < ranges.length; i++) {
      const curr = ranges[i];
      const next = ranges[i + 1];
      const gapEnd = next ? next.start : curr.end + vh;

      if (scrollY > curr.end && scrollY < gapEnd) {
        this.activeId = null;
        for (const ch of this.chapters) {
          if (ch.id === curr.id) {
            if (ch.state !== 'EXITING') ch.setState('EXITING', 1);
          } else if (next && ch.id === next.id) {
            if (ch.state !== 'ENTERING') ch.setState('ENTERING', 0);
          } else if (ch.state !== 'INACTIVE') {
            ch.setState('INACTIVE');
          }
        }
        this.assertSingleActive('reconcileGap');
        return;
      }
    }

    // 4. Past all pinned chapters + 1 viewport (fully inside static editorial/footer sections)
    if (this.chapters.some((c) => c.state !== 'INACTIVE')) {
      this.deactivateAll();
    }
  }

  public assertSingleActive(context: string) {
    const activeOnes = this.chapters.filter((c) => c.state === 'ACTIVE');
    if (activeOnes.length > 1) {
      console.warn(
        `[Solstice Scroll] Overlap detected during ${context}: ${activeOnes
          .map((c) => c.id)
          .join(', ')} are ACTIVE simultaneously. Auto-correcting.`
      );
      const keepId = this.activeId || activeOnes[activeOnes.length - 1].id;
      for (const ch of activeOnes) {
        if (ch.id !== keepId) {
          ch.setState('INACTIVE');
        }
      }
    }
    this.emitDebug();
  }

  private emitDebug() {
    const active = this.chapters.find((c) => c.state === 'ACTIVE') || null;
    const activeCount = this.chapters.filter((c) => c.state === 'ACTIVE').length;
    this.onDebugReport?.({
      activeId: active ? active.id : null,
      activeIndex: active ? active.index : -1,
      activeCount,
    });
  }
}
