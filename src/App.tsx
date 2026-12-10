import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { DISHES, DishConfig } from './data/dishes';
import { generateOakTableDataUrl, processDishCutout } from './utils/cutout';
import { soundEngine } from './utils/sound';
import { Chapter, ChapterCoordinator } from './utils/chapterController';
import { AtmosphereOverlays } from './components/AtmosphereOverlays';
import { ClockDial } from './components/ClockDial';
import { DishDetailModal } from './components/DishDetailModal';
import { OrderDrawer, OrderItem } from './components/OrderDrawer';
import { MenuModal } from './components/MenuModal';
import { DiveTransition, ChapterDOMHandle } from './components/DiveTransition';
import { DishChapter } from './components/DishChapter';
import { IngredientInterlude, IngredientInterludeHandle } from './components/IngredientInterlude';
import { ChefPhilosophy, ScrollRegistrationHandle } from './components/ChefPhilosophy';
import { MenuListSection } from './components/MenuListSection';
import { VelocityMarquee } from './components/VelocityMarquee';
import { ReservationRoom } from './components/ReservationRoom';
import { AssemblingFooter } from './components/AssemblingFooter';
import { GlobalPolish } from './components/GlobalPolish';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

// Single source of truth constants for scroll distances so pins and scrubs never drift
const HERO_SCROLL_MULTIPLIER = 6; // 600vh
const DIVE_SCROLL_MULTIPLIER = 1.3; // 130vh
const CHAPTER_SCROLL_VH = 300; // 300vh per dish chapter

export default function App() {
  const isDebug = useMemo(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1',
    []
  );

  // Asset loading & cutout cache state
  const [loadPercent, setLoadPercent] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [tableSrc, setTableSrc] = useState<string>('');
  const [cutouts, setCutouts] = useState<Record<string, string>>({});

  // Interactive UI state
  const [activeIndex, setActiveIndex] = useState(0);
  const [tableRotationDeg, setTableRotationDeg] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [detailDish, setDetailDish] = useState<DishConfig | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [orderBounce, setOrderBounce] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [inPostHero, setInPostHero] = useState(false);
  const [postHeroDark, setPostHeroDark] = useState(true);
  const [globalScrollProgress, setGlobalScrollProgress] = useState(0);

  // Debug HUD state (active only when ?debug=1)
  const [debugInfo, setDebugInfo] = useState<{
    scrollY: number;
    activeId: string | null;
    activeIndex: number;
    activeCount: number;
    overlapWarning: string | null;
  }>({
    scrollY: 0,
    activeId: 'hero',
    activeIndex: 0,
    activeCount: 1,
    overlapWarning: null,
  });

  // Cursor-following "OPEN" tag and front-dish hover tilt
  const [hoverFront, setHoverFront] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [headlineAnimKey, setHeadlineAnimKey] = useState(0);

  // Hero stage refs
  const stageWrapperRef = useRef<HTMLElement>(null);
  const stagePinRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const tablePlaneRef = useRef<HTMLDivElement>(null);
  const tableDiskRef = useRef<HTMLImageElement>(null);
  const headlineWrapRef = useRef<HTMLDivElement>(null);
  const headlineTextRef = useRef<HTMLHeadingElement>(null);
  const dishWrapRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dishVisualRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dishShadowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const goboRef = useRef<HTMLDivElement>(null);

  // Downstream chapter & section imperative handles
  const diveRef = useRef<ChapterDOMHandle>(null);
  const chapterRefs = useRef<(ChapterDOMHandle | null)[]>([]);
  const interludeRef = useRef<IngredientInterludeHandle>(null);
  const philosophyRef = useRef<ScrollRegistrationHandle>(null);
  const menuSectionRef = useRef<ScrollRegistrationHandle>(null);
  const marqueeRef = useRef<ScrollRegistrationHandle>(null);
  const reservationRef = useRef<ScrollRegistrationHandle>(null);
  const footerRef = useRef<ScrollRegistrationHandle>(null);

  // Runtime controller refs
  const lenisRef = useRef<Lenis | null>(null);
  const heroTriggerRef = useRef<ScrollTrigger | null>(null);
  const coordinatorRef = useRef<ChapterCoordinator | null>(null);
  const pinRangesRef = useRef<{ id: string; start: number; end: number }[]>([]);
  const activeIndexRef = useRef(0);
  const rotationProgressRef = useRef(0);
  const introProgressRef = useRef(0);

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Preload pale-oak lazy-susan table & studio dish cutouts with try/catch error-proofing
  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];

    const loadAll = async () => {
      try {
        const tableUrl = generateOakTableDataUrl(1024);
        if (!cancelled) {
          setTableSrc(tableUrl);
          setLoadPercent(15);
        }

        let completed = 0;
        const results: Record<string, string> = {};

        await Promise.all(
          DISHES.map(async (dish) => {
            try {
              const processed = await processDishCutout(dish.imagePath, dish.id);
              if (processed.startsWith('blob:')) {
                objectUrls.push(processed);
              }
              results[dish.id] = processed;
            } catch {
              results[dish.id] = dish.imagePath;
            }
            completed += 1;
            if (!cancelled) {
              setLoadPercent(15 + Math.round((completed / DISHES.length) * 85));
            }
          })
        );

        if (!cancelled) {
          setCutouts(results);
          setLoadPercent(100);
          await (document.fonts?.ready ?? Promise.resolve());
          if (!cancelled) {
            setAssetsReady(true);
            requestAnimationFrame(() => {
              ScrollTrigger.refresh();
            });
          }
        }
      } catch {
        if (!cancelled) {
          setLoadPercent(100);
          setAssetsReady(true);
        }
      }
    };

    loadAll();

    return () => {
      cancelled = true;
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Compute responsive ellipse geometry and position all 6 dishes using GSAP quickSetters
  const layoutDishesRef = useRef<(rotRad: number, introP: number) => void>(() => {});

  useEffect(() => {
    const dishQuick = DISHES.map((_, i) => {
      const wrap = dishWrapRefs.current[i];
      const shadow = dishShadowRefs.current[i];
      if (!wrap) return null;
      return {
        setX: gsap.quickSetter(wrap, 'x', 'px'),
        setY: gsap.quickSetter(wrap, 'y', 'px'),
        setScale: gsap.quickSetter(wrap, 'scale'),
        setOpacity: gsap.quickSetter(wrap, 'opacity'),
        setZ: gsap.quickSetter(wrap, 'zIndex'),
        setShadowOpacity: shadow ? gsap.quickSetter(shadow, 'opacity') : null,
        setShadowScale: shadow ? gsap.quickSetter(shadow, 'scale') : null,
      };
    });

    const setTableRot = tableDiskRef.current
      ? gsap.quickSetter(tableDiskRef.current, 'rotation', 'deg')
      : null;
    const setTablePlaneScale = tablePlaneRef.current
      ? gsap.quickSetter(tablePlaneRef.current, 'scale')
      : null;
    const setTablePlaneY = tablePlaneRef.current
      ? gsap.quickSetter(tablePlaneRef.current, 'y', 'px')
      : null;
    const setGoboX = goboRef.current ? gsap.quickSetter(goboRef.current, 'x', 'px') : null;
    const setGoboY = goboRef.current ? gsap.quickSetter(goboRef.current, 'y', 'px') : null;

    layoutDishesRef.current = (rotRad: number, introP: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 768;

      const cx = vw * 0.5;
      const cy = isMobile ? vh * 0.62 : vh * 0.60;
      const rx = isMobile ? Math.min(vw * 0.36, 175) : Math.min(vw * 0.31, 410);
      const ry = rx * Math.cos((62 * Math.PI) / 180) * 0.96;

      const easedIntro = 1 - Math.pow(1 - Math.min(1, Math.max(0, introP)), 2);
      if (setTablePlaneScale) setTablePlaneScale(1.08 - 0.08 * easedIntro);
      if (setTablePlaneY) setTablePlaneY((1 - easedIntro) * 18);
      if (setTableRot) setTableRot((rotRad * 180) / Math.PI);

      const rotNorm = rotRad / (Math.PI * 2);
      if (setGoboX) setGoboX(Math.sin(rotRad * 0.5) * 48);
      if (setGoboY) setGoboY(rotNorm * -70);

      DISHES.forEach((_, i) => {
        const q = dishQuick[i];
        if (!q) return;

        const baseAngle = Math.PI / 2 - i * ((Math.PI * 2) / DISHES.length);
        const theta = baseAngle + rotRad;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const depthNorm = (sinT + 1) * 0.5;
        const scale = 0.62 + 0.38 * depthNorm;
        const frontHighlight = Math.pow(Math.max(0, sinT), 7);
        const frontLift = frontHighlight * -10;

        const x = cx + rx * cosT;
        const y = cy + ry * sinT + frontLift;

        q.setX(x);
        q.setY(y);
        q.setScale(scale);
        q.setOpacity(1);
        // Keep local z-index strictly within 5..9 inside the isolated hero chapter
        q.setZ(Math.round(depthNorm * 4) + 5);

        if (q.setShadowOpacity) q.setShadowOpacity(0.45 + 0.35 * depthNorm);
        if (q.setShadowScale) q.setShadowScale(0.92 + 0.1 * depthNorm);
      });
    };

    layoutDishesRef.current(0, assetsReady ? 1 : 0);
  }, [assetsReady]);

  const updateActiveDish = useCallback((nextIndex: number) => {
    if (nextIndex === activeIndexRef.current) return;
    activeIndexRef.current = nextIndex;
    setActiveIndex(nextIndex);
    setHeadlineAnimKey((k) => k + 1);
    soundEngine.playDishChime(nextIndex);
  }, []);

  useEffect(() => {
    if (!headlineTextRef.current || reducedMotion) return;
    gsap.fromTo(
      headlineTextRef.current,
      { yPercent: 105, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.55, ease: 'power3.out', overwrite: true }
    );
  }, [headlineAnimKey, reducedMotion]);

  const handleActiveContrast = useCallback((isDark: boolean) => {
    setPostHeroDark(isDark);
  }, []);

  // =========================================================================
  // CENTRALIZED SCROLL SYSTEM: ONE Lenis + ONE buildScroll() + reconcile()
  // =========================================================================
  useEffect(() => {
    if (!assetsReady) return;

    // 1. Reduced-motion static fallback (no pins, no scrub, no parallax)
    if (reducedMotion) {
      introProgressRef.current = 1;
      const targetRot = (activeIndex / DISHES.length) * Math.PI * 2;
      rotationProgressRef.current = activeIndex / DISHES.length;
      layoutDishesRef.current(targetRot, 1);
      setTableRotationDeg((targetRot * 180) / Math.PI);

      // Show all chapters cleanly in static flow
      if (stagePinRef.current) {
        stagePinRef.current.style.visibility = 'visible';
        stagePinRef.current.style.opacity = '1';
      }
      if (diveRef.current?.stageEl) {
        diveRef.current.stageEl.style.visibility = 'visible';
        diveRef.current.stageEl.style.opacity = '1';
        diveRef.current.renderProgress(1, true);
      }
      chapterRefs.current.forEach((ch) => {
        if (ch?.stageEl) {
          ch.stageEl.style.visibility = 'visible';
          ch.stageEl.style.opacity = '1';
        }
        ch?.setActive?.(true);
        ch?.renderProgress(0.85, true);
      });
      if (interludeRef.current?.stageEl) {
        interludeRef.current.stageEl.style.visibility = 'visible';
        interludeRef.current.stageEl.style.opacity = '1';
      }
      return;
    }

    // 2. Single Lenis instance synced strictly once with ScrollTrigger + GSAP ticker
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    const coordinator = new ChapterCoordinator((report) => {
      if (isDebug) {
        setDebugInfo((prev) => ({
          ...prev,
          activeId: report.activeId,
          activeIndex: report.activeIndex,
          activeCount: report.activeCount,
        }));
      }
    });
    coordinatorRef.current = coordinator;

    let idleScrollTimer: number | null = null;
    let resizeDebounceTimer: number | null = null;

    const reconcile = () => {
      if (!coordinatorRef.current) return;
      const sy = window.scrollY;
      coordinatorRef.current.reconcileFromScroll(sy, pinRangesRef.current);

      const heroRange = pinRangesRef.current[0];
      if (heroRange) {
        setInPostHero(sy > heroRange.end);
      }

      if (isDebug) {
        let overlapMsg: string | null = null;
        const ranges = pinRangesRef.current;
        for (let i = 0; i < ranges.length - 1; i++) {
          if (ranges[i].end > ranges[i + 1].start + 2) {
            overlapMsg = `Overlap: ${ranges[i].id} (${Math.round(ranges[i].end)}) > ${ranges[i + 1].id} (${Math.round(ranges[i + 1].start)})`;
            console.warn('[Solstice Scroll]', overlapMsg);
            break;
          }
        }
        const activeChapters = coordinatorRef.current
          .getChapters()
          .filter((c) => c.state === 'ACTIVE');
        if (activeChapters.length > 1) {
          console.warn(
            '[Solstice Scroll] Multiple chapters visible:',
            activeChapters.map((c) => c.id)
          );
        }
        setDebugInfo((prev) => ({
          ...prev,
          scrollY: Math.round(sy),
          overlapWarning: overlapMsg,
        }));
      }
    };

    const buildScroll = () => {
      ScrollTrigger.getAll().forEach((t) => t.kill());
      coordinator.clear();
      heroTriggerRef.current = null;

      const pinnedTriggers: { id: string; trigger: ScrollTrigger }[] = [];
      const setHeadlineSkew = headlineTextRef.current
        ? gsap.quickSetter(headlineTextRef.current, 'skewX', 'deg')
        : null;

      // -----------------------------------------------------------------------
      // A) HERO CHAPTER (index 0, refreshPriority 20)
      // -----------------------------------------------------------------------
      if (stageWrapperRef.current && stagePinRef.current) {
        const heroChapter = new Chapter({
          id: 'hero',
          index: 0,
          wrapperEl: stageWrapperRef.current,
          stageEl: stagePinRef.current,
          onActivate: () => {
            setInPostHero(false);
          },
          onRenderProgress: (p) => {
            const introP = Math.min(1, p / 0.12);
            const rotP = Math.max(0, (p - 0.12) / 0.88);
            const rotRad = rotP * Math.PI * 2;
            introProgressRef.current = introP;
            rotationProgressRef.current = rotP;
            setTableRotationDeg(Math.round(rotP * 360));
            layoutDishesRef.current(rotRad, introP);
            const nearest = Math.round(rotP * DISHES.length) % DISHES.length;
            updateActiveDish(nearest);
          },
          onResetVisuals: (p) => {
            if (setHeadlineSkew) setHeadlineSkew(0);
            const introP = Math.min(1, p / 0.12);
            const rotP = Math.max(0, (p - 0.12) / 0.88);
            layoutDishesRef.current(rotP * Math.PI * 2, introP);
          },
        });
        coordinator.register(heroChapter);

        const snapPoints = [
          0,
          0.12,
          ...Array.from({ length: 6 }, (_, i) => 0.12 + 0.88 * ((i + 1) / 6)),
        ];

        const heroSt = ScrollTrigger.create({
          trigger: stageWrapperRef.current,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * HERO_SCROLL_MULTIPLIER)}`,
          pin: stagePinRef.current,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 20,
          markers: isDebug,
          scrub: 1,
          snap: {
            snapTo: snapPoints,
            duration: { min: 0.25, max: 0.55 },
            delay: 0.08,
            ease: 'power2.inOut',
          },
          onEnter: () => {
            setInPostHero(false);
            coordinator.activateOnly('hero');
          },
          onEnterBack: () => {
            setInPostHero(false);
            coordinator.activateOnly('hero');
          },
          onLeave: () => {
            setInPostHero(true);
            setPostHeroDark(true);
            heroChapter.freezeAt(1);
            coordinator.enterBoundary('dive');
          },
          onLeaveBack: () => {
            heroChapter.freezeAt(0);
          },
          onUpdate: (self) => {
            const p = self.progress;
            heroChapter.scrub(p);
            const vel = gsap.utils.clamp(-4, 4, self.getVelocity() * 0.0016);
            if (setHeadlineSkew) setHeadlineSkew(-vel);
          },
        });
        heroTriggerRef.current = heroSt;
        pinnedTriggers.push({ id: 'hero', trigger: heroSt });
      }

      // -----------------------------------------------------------------------
      // B) DIVE TRANSITION CHAPTER (index 1, refreshPriority 19)
      // -----------------------------------------------------------------------
      const diveHandle = diveRef.current;
      if (diveHandle?.wrapperEl && diveHandle?.stageEl) {
        const diveChapter = new Chapter({
          id: 'dive',
          index: 1,
          wrapperEl: diveHandle.wrapperEl,
          stageEl: diveHandle.stageEl,
          onPreactivate: () => {
            chapterRefs.current[0]?.preload?.();
          },
          onActivate: () => {
            setInPostHero(true);
            setPostHeroDark(true);
          },
          onRenderProgress: (p, force) => diveHandle.renderProgress(p, force),
          onResetVisuals: (p) => diveHandle.resetVisuals(p),
        });
        coordinator.register(diveChapter);

        // Preload first dish assets when approaching Dive
        ScrollTrigger.create({
          trigger: diveHandle.wrapperEl,
          start: 'top 200%',
          end: 'bottom -100%',
          refreshPriority: 19,
          onEnter: () => chapterRefs.current[0]?.preload?.(),
          onEnterBack: () => chapterRefs.current[0]?.preload?.(),
        });

        const diveSt = ScrollTrigger.create({
          trigger: diveHandle.wrapperEl,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * DIVE_SCROLL_MULTIPLIER)}`,
          pin: diveHandle.stageEl,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 19,
          markers: isDebug,
          scrub: 0.75,
          onEnter: () => {
            setInPostHero(true);
            setPostHeroDark(true);
            coordinator.activateOnly('dive', 0);
            chapterRefs.current[0]?.preload?.();
          },
          onEnterBack: () => {
            setInPostHero(true);
            setPostHeroDark(true);
            coordinator.activateOnly('dive', 1);
          },
          onLeave: () => {
            diveChapter.freezeAt(1);
            coordinator.enterBoundary(`chapter-${DISHES[0].id}`);
          },
          onLeaveBack: () => {
            diveChapter.freezeAt(0);
            coordinator.exitBoundary('hero');
          },
          onUpdate: (self) => diveChapter.scrub(self.progress),
        });
        pinnedTriggers.push({ id: 'dive', trigger: diveSt });
      }

      // -----------------------------------------------------------------------
      // C) SIX DISH CHAPTERS (indices 2..7, refreshPriority 18..13)
      //    Single constant CHAPTER_SCROLL_VH = 300 for both pin and scrub
      // -----------------------------------------------------------------------
      DISHES.forEach((dish, i) => {
        const handle = chapterRefs.current[i];
        if (!handle?.wrapperEl || !handle?.stageEl) return;

        const chapterId = `chapter-${dish.id}`;
        const priority = 18 - i;
        const chapterIndex = 2 + i;

        const ch = new Chapter({
          id: chapterId,
          index: chapterIndex,
          wrapperEl: handle.wrapperEl,
          stageEl: handle.stageEl,
          onPreactivate: () => handle.preload?.(),
          onActivate: () => {
            setInPostHero(true);
            setPostHeroDark(dish.isDark);
            handle.setActive?.(true);
          },
          onDeactivate: () => handle.setActive?.(false),
          onRenderProgress: (p, force) => handle.renderProgress(p, force),
          onResetVisuals: (p) => handle.resetVisuals(p),
          onReleaseFarAssets: () => handle.releaseFarAssets?.(),
        });
        coordinator.register(ch);

        // Preload assets early within 100vh of entering without fighting coordinator visibility
        ScrollTrigger.create({
          trigger: handle.wrapperEl,
          start: 'top 200%',
          end: 'bottom -100%',
          refreshPriority: priority,
          onEnter: () => handle.preload?.(),
          onEnterBack: () => handle.preload?.(),
        });

        const getChapterEnd = () => `+=${Math.round(window.innerHeight * (CHAPTER_SCROLL_VH / 100))}`;

        const st = ScrollTrigger.create({
          trigger: handle.wrapperEl,
          start: 'top top',
          end: getChapterEnd,
          pin: handle.stageEl,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: priority,
          markers: isDebug,
          scrub: 0.7,
          onEnter: () => {
            setInPostHero(true);
            setPostHeroDark(dish.isDark);
            coordinator.activateOnly(chapterId, 0);
            // Preload next chapter gently
            chapterRefs.current[i + 1]?.preload?.();
          },
          onEnterBack: () => {
            setInPostHero(true);
            setPostHeroDark(dish.isDark);
            coordinator.activateOnly(chapterId, 1);
            chapterRefs.current[i - 1]?.preload?.();
          },
          onLeave: () => {
            ch.freezeAt(1);
            const nextId = i + 1 < DISHES.length ? `chapter-${DISHES[i + 1].id}` : 'interlude';
            coordinator.enterBoundary(nextId);
          },
          onLeaveBack: () => {
            ch.freezeAt(0);
            const prevId = i > 0 ? `chapter-${DISHES[i - 1].id}` : 'dive';
            coordinator.exitBoundary(prevId);
          },
          onUpdate: (self) => ch.scrub(self.progress),
        });
        pinnedTriggers.push({ id: chapterId, trigger: st });
      });

      // -----------------------------------------------------------------------
      // D) INGREDIENT INTERLUDE HORIZONTAL PIN (index 8, refreshPriority 12)
      // -----------------------------------------------------------------------
      const interludeHandle = interludeRef.current;
      if (interludeHandle?.wrapperEl && interludeHandle?.stageEl) {
        const interludeCh = new Chapter({
          id: 'interlude',
          index: 8,
          wrapperEl: interludeHandle.wrapperEl,
          stageEl: interludeHandle.stageEl,
          onActivate: () => {
            setInPostHero(true);
            setPostHeroDark(true);
          },
          onRenderProgress: (p, force) => interludeHandle.renderProgress(p, force),
          onResetVisuals: (p) => interludeHandle.resetVisuals(p),
        });
        coordinator.register(interludeCh);

        const interludeSt = ScrollTrigger.create({
          trigger: interludeHandle.wrapperEl,
          start: 'top top',
          end: () => `+=${interludeHandle.getScrollDistance()}`,
          pin: interludeHandle.stageEl,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 12,
          markers: isDebug,
          scrub: 0.75,
          onEnter: () => {
            setInPostHero(true);
            setPostHeroDark(true);
            coordinator.activateOnly('interlude', 0);
          },
          onEnterBack: () => {
            setInPostHero(true);
            setPostHeroDark(true);
            coordinator.activateOnly('interlude', 1);
          },
          onLeave: () => {
            interludeCh.freezeAt(1);
          },
          onLeaveBack: () => {
            interludeCh.freezeAt(0);
            coordinator.exitBoundary(`chapter-${DISHES[DISHES.length - 1].id}`);
          },
          onUpdate: (self) => interludeCh.scrub(self.progress),
        });
        pinnedTriggers.push({ id: 'interlude', trigger: interludeSt });
      }

      // -----------------------------------------------------------------------
      // E) STATIC & EDITORIAL LOWER SECTIONS (refreshPriority 11..7)
      // -----------------------------------------------------------------------
      const philTriggers = philosophyRef.current?.buildTriggers(11, isDebug) || [];
      const philEl = document.getElementById('philosophy-section');
      if (philEl) {
        ScrollTrigger.create({
          trigger: philEl,
          start: 'top top',
          refreshPriority: 11,
          onEnter: () => coordinator.deactivateAll(),
          onLeaveBack: () => coordinator.exitBoundary('interlude'),
        });
      }
      void philTriggers;
      menuSectionRef.current?.buildTriggers(10, isDebug);
      marqueeRef.current?.buildTriggers(9, isDebug);
      reservationRef.current?.buildTriggers(8, isDebug);
      footerRef.current?.buildTriggers(7, isDebug);

      // Sort all ScrollTriggers by refreshPriority / DOM order and calculate pin bounds
      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      pinRangesRef.current = pinnedTriggers.map((item) => ({
        id: item.id,
        start: item.trigger.start,
        end: item.trigger.end,
      }));

      // Re-render active chapter cleanly on ScrollTrigger refresh
      ScrollTrigger.addEventListener('refresh', onScrollTriggerRefresh);

      reconcile();
    };

    const onScrollTriggerRefresh = () => {
      pinRangesRef.current = ScrollTrigger.getAll()
        .filter((t) => t.pin)
        .sort((a, b) => a.start - b.start)
        .map((t, idx) => {
          const chapters = coordinator.getChapters();
          return {
            id: chapters[idx]?.id || `pin-${idx}`,
            start: t.start,
            end: t.end,
          };
        });

      const active = coordinator.getActiveChapter();
      if (active) {
        const match = pinRangesRef.current.find((r) => r.id === active.id);
        if (match) {
          const span = Math.max(1, match.end - match.start);
          const p = Math.max(0, Math.min(1, (window.scrollY - match.start) / span));
          active.resetVisuals?.(p);
        }
      }
      reconcile();
    };

    buildScroll();

    // Gentle entrance drop-in on Hero dishes
    gsap.fromTo(
      dishVisualRefs.current.filter(Boolean),
      { y: -28, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.75, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' }
    );

    // Sync Lenis + ScrollTrigger + chapter boundaries synchronously
    lenis.on('scroll', () => {
      ScrollTrigger.update();
      reconcile();
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setGlobalScrollProgress(window.scrollY / maxScroll);

      if (idleScrollTimer !== null) window.clearTimeout(idleScrollTimer);
      idleScrollTimer = window.setTimeout(reconcile, 120);
    });

    const tickLenis = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickLenis);
    gsap.ticker.lagSmoothing(0);

    const onScrollEnd = () => reconcile();
    window.addEventListener('scrollend', onScrollEnd);

    // Debounced 200ms resize / orientationchange rebuild
    const handleResizeOrRotate = () => {
      if (resizeDebounceTimer !== null) window.clearTimeout(resizeDebounceTimer);
      resizeDebounceTimer = window.setTimeout(() => {
        layoutDishesRef.current(rotationProgressRef.current * Math.PI * 2, introProgressRef.current);
        chapterRefs.current.forEach((ch) => ch?.resize?.());
        ScrollTrigger.removeEventListener('refresh', onScrollTriggerRefresh);
        buildScroll();
      }, 200);
    };

    window.addEventListener('resize', handleResizeOrRotate);
    window.addEventListener('orientationchange', handleResizeOrRotate);

    return () => {
      if (idleScrollTimer !== null) window.clearTimeout(idleScrollTimer);
      if (resizeDebounceTimer !== null) window.clearTimeout(resizeDebounceTimer);
      window.removeEventListener('scrollend', onScrollEnd);
      window.removeEventListener('resize', handleResizeOrRotate);
      window.removeEventListener('orientationchange', handleResizeOrRotate);
      ScrollTrigger.removeEventListener('refresh', onScrollTriggerRefresh);
      ScrollTrigger.getAll().forEach((t) => t.kill());
      coordinator.clear();
      gsap.ticker.remove(tickLenis);
      lenis.destroy();
      lenisRef.current = null;
      heroTriggerRef.current = null;
      coordinatorRef.current = null;
    };
  }, [assetsReady, reducedMotion, isDebug, updateActiveDish]);

  // Keep reduced-motion layout synced when activeIndex changes via tap/arrow
  useEffect(() => {
    if (!reducedMotion || !assetsReady) return;
    const rotRad = (activeIndex / DISHES.length) * Math.PI * 2;
    rotationProgressRef.current = activeIndex / DISHES.length;
    setTableRotationDeg(Math.round((activeIndex / DISHES.length) * 360));
    layoutDishesRef.current(rotRad, 1);
  }, [activeIndex, reducedMotion, assetsReady]);

  // Scroll to a specific dish step (0..5) on Hero lazy susan
  const scrollToDish = useCallback(
    (targetIdx: number) => {
      const wrapped = ((targetIdx % DISHES.length) + DISHES.length) % DISHES.length;
      soundEngine.playTick(360);

      if (reducedMotion || !heroTriggerRef.current) {
        updateActiveDish(wrapped);
        return;
      }

      const st = heroTriggerRef.current;
      const targetProgress = 0.12 + 0.88 * (wrapped / DISHES.length);
      const targetY = st.start + targetProgress * (st.end - st.start);

      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, { duration: 0.95 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    },
    [reducedMotion, updateActiveDish]
  );

  // Drag-to-spin on the lazy-susan table mapped directly to scroll position
  const dragStateRef = useRef<{ active: boolean; startX: number; startScrollY: number; moved: boolean }>({
    active: false,
    startX: 0,
    startScrollY: 0,
    moved: false,
  });

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-no-drag="true"]')) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollY: window.scrollY,
      moved: false,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    setCursorPos({ x: e.clientX, y: e.clientY });

    if (!dragStateRef.current.active || reducedMotion || !heroTriggerRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    const st = heroTriggerRef.current;
    const scrollSpan = st.end - st.start;
    const deltaScroll =
      (-dx / Math.max(window.innerWidth * 0.75, 420)) * (scrollSpan / DISHES.length) * 1.4;
    const nextY = gsap.utils.clamp(st.start, st.end, dragStateRef.current.startScrollY + deltaScroll);
    window.scrollTo(0, nextY);
  };

  const handleStagePointerUp = () => {
    dragStateRef.current.active = false;
  };

  // Front dish hover 3D micro-tilt (max 4 deg)
  const handleFrontDishMouseMove = (e: React.MouseEvent<HTMLButtonElement>, idx: number) => {
    if (idx !== activeIndex || reducedMotion) return;
    const visual = dishVisualRefs.current[idx];
    if (!visual) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    gsap.to(visual, {
      rotateY: nx * 4,
      rotateX: -ny * 4,
      duration: 0.25,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleFrontDishMouseLeave = (idx: number) => {
    setHoverFront(false);
    const visual = dishVisualRefs.current[idx];
    if (!visual) return;
    gsap.to(visual, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.35,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (detailDish || orderOpen || menuOpen) return;
      if (e.key === 'ArrowRight') {
        scrollToDish(activeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        scrollToDish(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, detailDish, orderOpen, menuOpen, scrollToDish]);

  const handleAddToOrder = useCallback((dish: DishConfig, quantity = 1) => {
    soundEngine.playOrderConfirm();
    setOrderItems((prev) => {
      const existing = prev.find((item) => item.dish.id === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.dish.id === dish.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { dish, quantity }];
    });
    setOrderBounce(true);
    setTimeout(() => setOrderBounce(false), 380);
  }, []);

  const handleUpdateQty = (dishId: string, delta: number) => {
    setOrderItems((prev) =>
      prev
        .map((item) =>
          item.dish.id === dishId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveOrder = (dishId: string) => {
    setOrderItems((prev) => prev.filter((item) => item.dish.id !== dishId));
  };

  const totalOrderCount = useMemo(
    () => orderItems.reduce((sum, item) => sum + item.quantity, 0),
    [orderItems]
  );

  const currentDish = DISHES[activeIndex] || DISHES[0];
  const effectiveDark = inPostHero ? postHeroDark : currentDish.isDark;
  const uiInk = effectiveDark ? '#F5EFE6' : '#181613';
  const uiMutedInk = effectiveDark ? 'rgba(245,239,230,0.7)' : 'rgba(24,22,19,0.7)';
  const uiBorder = effectiveDark ? 'rgba(245,239,230,0.28)' : 'rgba(24,22,19,0.24)';

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
  };

  const scrollToSection = useCallback((elementId: string) => {
    const target = document.getElementById(elementId);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.4 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const scrollToChapters = () => scrollToSection('chapter-dimsum');

  const scrollToReserve = () => scrollToSection('reserve-section');

  const scrollToTop = (durationSec = 2.0) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: durationSec });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen selection:bg-black/20">
      <GlobalPolish
        scrollProgress={globalScrollProgress}
        reducedMotion={reducedMotion}
        isDarkSurface={effectiveDark}
      />

      {/* Debug HUD (?debug=1) */}
      {isDebug && (
        <aside
          className="fixed bottom-4 left-4 z-[80] rounded-lg bg-black/85 text-[#F5EFE6] border border-white/20 px-3.5 py-2.5 font-mono-tabular text-[11px] space-y-1 shadow-xl pointer-events-none"
          aria-label="Scroll Debug HUD"
        >
          <div>scrollY: {debugInfo.scrollY}px</div>
          <div>
            chapter: {debugInfo.activeId ?? 'none (static)'} (#{debugInfo.activeIndex})
          </div>
          <div className={debugInfo.activeCount > 1 ? 'text-rose-400' : 'text-emerald-400'}>
            ACTIVE count: {debugInfo.activeCount}
          </div>
          {debugInfo.overlapWarning && (
            <div className="text-rose-400">{debugInfo.overlapWarning}</div>
          )}
        </aside>
      )}

      {/* Preloader Curtain */}
      <div
        className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#141311] text-[#F5EFE6] transition-opacity duration-700 ${
          assetsReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        aria-hidden={assetsReady}
      >
        <div className="text-center space-y-5 px-6">
          <p className="font-display text-4xl sm:text-5xl font-black tracking-tight">SOLSTICE</p>
          <div className="w-48 h-px bg-white/15 mx-auto overflow-hidden">
            <div
              className="h-full bg-[#E6B85C] transition-all duration-200"
              style={{ width: `${loadPercent}%` }}
            />
          </div>
          <p className="font-mono-tabular text-xs tracking-widest text-[#F5EFE6]/70">
            SETTING THE TABLE · {loadPercent}%
          </p>
        </div>
      </div>

      {/* Fixed 3-Zone Top Bar Contract */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 px-5 sm:px-10 py-4 sm:py-5 flex items-center justify-between gap-8 transition-all duration-500 ${
          inPostHero
            ? effectiveDark
              ? 'bg-[#12110F]/75 backdrop-blur-md border-b border-white/10'
              : 'bg-[#F4EFE6]/82 backdrop-blur-md border-b border-black/10'
            : ''
        }`}
        style={{ color: uiInk }}
        data-no-drag="true"
      >
        <button
          type="button"
          onClick={() => scrollToTop(1.2)}
          className="font-display text-xl sm:text-2xl font-black tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
        >
          SOLSTICE
        </button>

        <nav className="hidden md:flex items-center gap-7 text-xs font-mono-tabular tracking-wider">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="hover:opacity-65 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            MENU
          </button>
          <button
            type="button"
            onClick={scrollToChapters}
            className="hover:opacity-65 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            CHAPTERS
          </button>
          <button
            type="button"
            onClick={scrollToReserve}
            className="hover:opacity-65 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            RESERVE
          </button>
          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex items-center gap-1.5 hover:opacity-65 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{soundOn ? 'SOUND ON' : 'SOUND OFF'}</span>
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="md:hidden text-xs font-mono-tabular tracking-wider px-2.5 py-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            MENU
          </button>
          <button
            type="button"
            onClick={() => setOrderOpen(true)}
            className={`px-4 py-2 rounded-lg text-xs font-mono-tabular tracking-wider transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer border ${
              orderBounce ? 'scale-110' : 'scale-100'
            }`}
            style={{
              backgroundColor: effectiveDark ? '#F5EFE6' : '#181613',
              color: effectiveDark ? '#141311' : '#F5EFE6',
              borderColor: 'transparent',
            }}
          >
            ORDER ({totalOrderCount})
          </button>
        </div>
      </header>

      {/* Main Scroll-Pinned Lazy-Susan Stage (Isolated Chapter) */}
      <main
        ref={stageWrapperRef}
        className="chapter w-full"
        style={{ backgroundColor: currentDish.bgColor }}
      >
        <div
          ref={stagePinRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className="chapter-stage select-none touch-pan-y cursor-grab active:cursor-grabbing"
        >
          {/* Animated Background Color & Daylight Gradient (local z-0) */}
          <div
            ref={bgRef}
            className="absolute inset-0 z-0 transition-all duration-700 ease-out"
            style={{
              backgroundColor: currentDish.bgColor,
              backgroundImage: currentDish.bgGradient,
            }}
          />

          {/* Giant Editorial Headline Behind the Table (local z-[2]) */}
          <div
            ref={headlineWrapRef}
            className="pointer-events-none absolute inset-x-0 top-[15%] sm:top-[13%] z-[2] flex justify-center overflow-hidden px-4"
            aria-hidden="true"
          >
            <div className="overflow-hidden py-2">
              <h1
                ref={headlineTextRef}
                className="font-display font-black uppercase text-[18vw] leading-[0.84] tracking-tighter text-center whitespace-nowrap transition-colors duration-700"
                style={{ color: currentDish.headlineColor }}
              >
                {currentDish.headline}
              </h1>
            </div>
          </div>

          {/* Side Daylight Editorial Context (local z-[12] above atmospheric shadow) */}
          <div
            className="hidden md:flex absolute left-10 top-1/2 -translate-y-1/2 z-[12] flex-col gap-1.5 pointer-events-none transition-colors duration-500 max-w-[190px]"
            style={{ color: uiInk }}
          >
            <span className="font-mono-tabular text-[11px] tracking-widest uppercase opacity-80">
              COURSE 0{activeIndex + 1} / 0{DISHES.length}
            </span>
            <span className="text-base font-medium leading-snug">{currentDish.name}</span>
            <span className="font-mono-tabular text-sm opacity-90">${currentDish.price}</span>
          </div>

          <div
            className="hidden md:flex absolute right-10 top-1/2 -translate-y-1/2 z-[12] flex-col items-end text-right gap-1.5 pointer-events-none transition-colors duration-500 max-w-[210px]"
            style={{ color: uiInk }}
          >
            <span className="font-mono-tabular text-[11px] tracking-widest uppercase opacity-80">
              {currentDish.timeLabel}
            </span>
            <p className="text-xs leading-relaxed opacity-90">{currentDish.description}</p>
          </div>

          {/* 3D Tilted Pale-Oak Lazy-Susan Table (local z-[4]) */}
          <div className="table-stage-perspective pointer-events-none absolute inset-0 z-[4] flex items-center justify-center">
            <div
              ref={tablePlaneRef}
              className="table-tilted-plane relative flex items-center justify-center"
              style={{
                width: 'min(76vw, 980px)',
                height: 'min(76vw, 980px)',
                minWidth: '410px',
                minHeight: '410px',
                marginTop: '20vh',
              }}
            >
              <div
                className="absolute inset-[3%] rounded-full bg-black/45 blur-2xl translate-y-10"
                aria-hidden="true"
              />
              <div
                className="absolute inset-[1.5%] rounded-full bg-[#7A5936] translate-y-3"
                aria-hidden="true"
              />
              {tableSrc && (
                <img
                  ref={tableDiskRef}
                  src={tableSrc}
                  alt="Pale oak rotating lazy-susan table"
                  width={980}
                  height={980}
                  className="relative w-full h-full object-contain rounded-full"
                  draggable={false}
                />
              )}
            </div>
          </div>

          {/* Six Upright Photoreal Dishes Positioned by Ellipse Math (local z 5..9) */}
          <div className="absolute inset-0 z-[6] pointer-events-none">
            {DISHES.map((dish, i) => {
              const isFront = i === activeIndex;
              const imgSrc = cutouts[dish.id] || dish.imagePath;

              return (
                <button
                  key={dish.id}
                  ref={(el) => {
                    dishWrapRefs.current[i] = el;
                  }}
                  type="button"
                  onClick={() => {
                    if (dragStateRef.current.moved) return;
                    if (isFront) {
                      setDetailDish(dish);
                    } else {
                      scrollToDish(i);
                    }
                  }}
                  onMouseEnter={() => {
                    if (isFront) setHoverFront(true);
                  }}
                  onMouseMove={(e) => handleFrontDishMouseMove(e, i)}
                  onMouseLeave={() => handleFrontDishMouseLeave(i)}
                  aria-label={
                    isFront ? `Inspect ${dish.name}` : `Rotate table to ${dish.name}`
                  }
                  className="pointer-events-auto absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-[158px] h-[158px] sm:w-[238px] sm:h-[238px] lg:w-[272px] lg:h-[272px] flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white rounded-full"
                  style={{ perspective: '800px' }}
                >
                  <div
                    ref={(el) => {
                      dishShadowRefs.current[i] = el;
                    }}
                    className="pointer-events-none absolute inset-0"
                    aria-hidden="true"
                  >
                    {/* Broad diffused studio directional shadow (away from top-left light) */}
                    <div className="absolute bottom-[9%] left-[53%] -translate-x-1/2 w-[78%] h-[22%] rounded-full bg-[#1C1006]/55 blur-[16px]" />
                    {/* Tight ambient occlusion contact ring where vessel rests on oak */}
                    <div className="absolute bottom-[15%] left-[51%] -translate-x-1/2 w-[62%] h-[12%] rounded-full bg-[#120A03]/70 blur-[6px]" />
                  </div>

                  <div
                    ref={(el) => {
                      dishVisualRefs.current[i] = el;
                    }}
                    className="relative w-full h-full flex items-center justify-center"
                  >
                    <img
                      src={imgSrc}
                      alt={dish.name}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      width={272}
                      height={272}
                      className={`w-full h-full object-contain transition-[filter] duration-500 ${
                        isFront
                          ? 'drop-shadow-[0_14px_20px_rgba(24,14,6,0.28)]'
                          : 'drop-shadow-[0_10px_14px_rgba(24,14,6,0.2)]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Atmospheric Overlays (local z-[9]) */}
          <AtmosphereOverlays
            goboRef={goboRef}
            lightTint={currentDish.lightTint}
            hasSteam={currentDish.hasSteam}
            reducedMotion={reducedMotion}
          />

          {/* Bottom Stage HUD (local z-[12]) */}
          <div
            className="absolute bottom-5 sm:bottom-7 inset-x-5 sm:inset-x-10 z-[12] flex items-end justify-between gap-4 pointer-events-none"
            data-no-drag="true"
          >
            <div className="pointer-events-auto">
              <ClockDial
                hours={currentDish.hours}
                minutes={currentDish.minutes}
                tableRotationDeg={tableRotationDeg}
                clockTime={currentDish.clockTime}
                timeLabel={currentDish.timeLabel}
                isDark={currentDish.isDark}
              />
            </div>

            <div className="hidden lg:flex flex-col items-center gap-2 pb-1">
              <p
                className="font-mono-tabular text-[11px] tracking-widest uppercase transition-colors duration-500"
                style={{ color: uiMutedInk }}
              >
                SPIN THE TABLE · TAP A DISH TO OPEN IT
              </p>
              <div className="flex items-center gap-2 pointer-events-auto">
                {DISHES.map((d, idx) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-label={`Jump to ${d.name}`}
                    onClick={() => scrollToDish(idx)}
                    className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                    style={{
                      width: idx === activeIndex ? '22px' : '6px',
                      backgroundColor: idx === activeIndex ? uiInk : uiBorder,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5 pointer-events-auto">
              <button
                type="button"
                aria-label="Previous dish"
                onClick={() => scrollToDish(activeIndex - 1)}
                className="h-11 w-11 rounded-full border flex items-center justify-center transition-colors duration-200 hover:bg-black/10 cursor-pointer"
                style={{ borderColor: uiBorder, color: uiInk }}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next dish"
                onClick={() => scrollToDish(activeIndex + 1)}
                className="h-11 w-11 rounded-full border flex items-center justify-center transition-colors duration-200 hover:bg-black/10 cursor-pointer"
                style={{ borderColor: uiBorder, color: uiInk }}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Cursor-following "OPEN" hover hint on front dish */}
      {hoverFront && !detailDish && !orderOpen && !menuOpen && (
        <div
          className="pointer-events-none fixed z-[65] hidden md:flex items-center justify-center px-3 py-1.5 rounded-md bg-[#141311] text-[#F5EFE6] font-mono-tabular text-[11px] tracking-widest shadow-lg"
          style={{
            left: cursorPos.x + 16,
            top: cursorPos.y - 14,
          }}
        >
          OPEN
        </div>
      )}

      {/* 1) Dive Transition */}
      <DiveTransition
        ref={diveRef}
        tableSrc={tableSrc}
        cutouts={cutouts}
        reducedMotion={reducedMotion}
      />

      {/* 2) Six Scroll-Scrubbed Dish Chapters */}
      {DISHES.map((dish, idx) => (
        <DishChapter
          key={dish.id}
          ref={(el) => {
            chapterRefs.current[idx] = el;
          }}
          dish={dish}
          index={idx}
          cutoutSrc={cutouts[dish.id] || dish.imagePath}
          reducedMotion={reducedMotion}
          onAddToOrder={(d) => handleAddToOrder(d, 1)}
        />
      ))}

      {/* 3) Interlude: Ingredient Exploded View (Pinned Horizontal Scroll) */}
      <IngredientInterlude
        ref={interludeRef}
        reducedMotion={reducedMotion}
      />

      {/* 4) Philosophy / Chef Section */}
      <ChefPhilosophy
        ref={philosophyRef}
        reducedMotion={reducedMotion}
        onActiveContrast={handleActiveContrast}
      />

      {/* 5) Editorial Menu List with Cursor-Following Photo */}
      <MenuListSection
        ref={menuSectionRef}
        cutouts={cutouts}
        reducedMotion={reducedMotion}
        onAddToOrder={(d) => handleAddToOrder(d, 1)}
        onInspectDish={(d) => setDetailDish(d)}
        onActiveContrast={handleActiveContrast}
      />

      {/* 6) Velocity-Skewed Marquee */}
      <VelocityMarquee
        ref={marqueeRef}
        reducedMotion={reducedMotion}
        onActiveContrast={handleActiveContrast}
      />

      {/* 7) Calm Dark Reservation Room + Live Rotating Table Illustration */}
      <ReservationRoom
        ref={reservationRef}
        tableSrc={tableSrc}
        cutouts={cutouts}
        reducedMotion={reducedMotion}
        onActiveContrast={handleActiveContrast}
      />

      {/* 8) Assembling Giant Wordmark Footer */}
      <AssemblingFooter
        ref={footerRef}
        reducedMotion={reducedMotion}
        onSpinAgain={() => scrollToTop(2.0)}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenOrder={() => setOrderOpen(true)}
        onScrollToSection={scrollToSection}
        onActiveContrast={handleActiveContrast}
      />

      {/* Interactive Dish Detail Panel */}
      <DishDetailModal
        dish={detailDish}
        cutoutSrc={detailDish ? cutouts[detailDish.id] || detailDish.imagePath : null}
        onClose={() => setDetailDish(null)}
        onAddToOrder={handleAddToOrder}
      />

      {/* Slide-Over Order Drawer */}
      <OrderDrawer
        open={orderOpen}
        items={orderItems}
        cutouts={cutouts}
        onClose={() => setOrderOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveOrder}
        onClearOrder={() => setOrderItems([])}
      />

      {/* Quick Seasonal Menu Index */}
      <MenuModal
        open={menuOpen}
        activeIndex={activeIndex}
        cutouts={cutouts}
        onClose={() => setMenuOpen(false)}
        onSelectDish={scrollToDish}
        onAddToOrder={(dish) => handleAddToOrder(dish, 1)}
      />
    </div>
  );
}
