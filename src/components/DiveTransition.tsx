import React, { useImperativeHandle, useRef } from 'react';
import gsap from 'gsap';
import { DISHES } from '../data/dishes';

export interface ChapterDOMHandle {
  wrapperEl: HTMLElement | null;
  stageEl: HTMLElement | null;
  renderProgress: (p: number, force?: boolean) => void;
  resetVisuals: (p: number) => void;
  setActive?: (active: boolean) => void;
  preload?: () => void;
  releaseFarAssets?: () => void;
  resize?: () => void;
}

interface DiveTransitionProps {
  tableSrc: string;
  cutouts: Record<string, string>;
  reducedMotion: boolean;
}

const HEADLINE_WORDS = ['Six', 'Plates,', 'Inside', 'the', 'Moment'];

export const DiveTransition = React.forwardRef<ChapterDOMHandle, DiveTransitionProps>(
  ({ tableSrc, cutouts, reducedMotion }, ref) => {
    const wrapRef = useRef<HTMLElement>(null);
    const pinRef = useRef<HTMLDivElement>(null);
    const tableCarryRef = useRef<HTMLDivElement>(null);
    const frontDishRef = useRef<HTMLDivElement>(null);
    const sageMaskRef = useRef<HTMLDivElement>(null);
    const scrimRef = useRef<HTMLDivElement>(null);
    const eyebrowRef = useRef<HTMLParagraphElement>(null);
    const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const subtitleRef = useRef<HTMLParagraphElement>(null);
    const ruleRef = useRef<HTMLDivElement>(null);

    const renderProgress = (p: number) => {
      const clamped = Math.max(0, Math.min(1, p));
      const easeOut = 1 - Math.pow(1 - clamped, 2.2);

      // 1. Exact full-scale Hero pale-oak table gliding forward & out downward
      if (tableCarryRef.current) {
        gsap.set(tableCarryRef.current, {
          scale: 1 + easeOut * 1.12,
          yPercent: easeOut * 38,
          opacity: Math.max(0, 1 - clamped * 1.22),
        });
      }

      // Front dish advances toward the lower foreground and fades cleanly out
      if (frontDishRef.current) {
        gsap.set(frontDishRef.current, {
          scale: 1 + easeOut * 0.45,
          yPercent: easeOut * 36,
          opacity: Math.max(0, 1 - clamped * 1.32),
        });
      }

      // Smooth crossfade from Hero's closing daylight sage into deep obsidian (#14100D)
      const darkMix = Math.min(1, clamped / 0.4);
      if (sageMaskRef.current) {
        gsap.set(sageMaskRef.current, {
          opacity: Math.max(0, 1 - darkMix),
        });
      }
      if (scrimRef.current) {
        gsap.set(scrimRef.current, {
          opacity: 0.55 + darkMix * 0.45,
        });
      }

      // 2. Crisp editorial copy animation in the clean upper-center focal zone
      const textReveal = Math.min(1, Math.max(0, (clamped - 0.04) / 0.45));

      if (eyebrowRef.current) {
        gsap.set(eyebrowRef.current, {
          opacity: 0.6 + textReveal * 0.4,
          y: (1 - textReveal) * 16,
        });
      }

      wordRefs.current.forEach((el, idx) => {
        if (!el) return;
        const start = 0.03 + idx * 0.05;
        const localP = Math.min(1, Math.max(0, (clamped - start) / 0.25));
        gsap.set(el, {
          opacity: 0.65 + localP * 0.35,
          y: (1 - localP) * 20,
        });
      });

      if (ruleRef.current) {
        gsap.set(ruleRef.current, {
          scaleX: 0.3 + textReveal * 0.7,
          opacity: 0.5 + textReveal * 0.5,
        });
      }

      if (subtitleRef.current) {
        const subP = Math.min(1, Math.max(0, (clamped - 0.1) / 0.4));
        gsap.set(subtitleRef.current, {
          opacity: 0.55 + subP * 0.4,
          y: (1 - subP) * 16,
        });
      }
    };

    const resetVisuals = (p: number) => {
      renderProgress(p);
    };

    useImperativeHandle(ref, () => ({
      wrapperEl: wrapRef.current,
      stageEl: pinRef.current,
      renderProgress,
      resetVisuals,
    }));

    const leadDish = DISHES[0];
    const leadDishSrc = cutouts[leadDish.id] || leadDish.imagePath;

    return (
      <section
        ref={wrapRef}
        id="dive-transition"
        aria-label="Into the kitchen"
        className="chapter w-full bg-[#14100D]"
      >
        <div
          ref={pinRef}
          className="chapter-stage flex flex-col items-center justify-center bg-[#14100D]"
        >
          {/* Ambient warm dark vignette */}
          <div
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                'radial-gradient(ellipse at 50% 38%, #241D16 0%, #14100D 68%, #0C0A08 100%)',
            }}
            aria-hidden="true"
          />

          {/* Seamless opening tone matching Hero closing sage */}
          <div
            ref={sageMaskRef}
            className="pointer-events-none absolute inset-0 z-[2]"
            style={{
              opacity: reducedMotion ? 0 : 1,
              background:
                'radial-gradient(circle at 50% 35%, #A9C79E 0%, #98B88E 56%, #7C9D72 100%)',
            }}
            aria-hidden="true"
          />

          {/* Full-Scale Hero Table Continuation */}
          <div className="table-stage-perspective pointer-events-none absolute inset-0 z-[3] flex items-center justify-center overflow-hidden">
            <div
              ref={tableCarryRef}
              className="table-tilted-plane relative flex items-center justify-center"
              style={{
                width: 'min(76vw, 980px)',
                height: 'min(76vw, 980px)',
                minWidth: '410px',
                minHeight: '410px',
                marginTop: '20vh',
                opacity: reducedMotion ? 0.12 : 1,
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
                  src={tableSrc}
                  alt=""
                  aria-hidden="true"
                  width={980}
                  height={980}
                  className="relative w-full h-full object-contain rounded-full"
                  draggable={false}
                />
              )}
            </div>
          </div>

          {/* Front Lead Dish aligned with Hero bottom-center dish */}
          <div
            ref={frontDishRef}
            className="pointer-events-none absolute left-1/2 top-[76vh] -translate-x-1/2 -translate-y-1/2 z-[4] w-[158px] h-[158px] sm:w-[238px] sm:h-[238px] lg:w-[272px] lg:h-[272px] flex items-center justify-center"
            style={{ opacity: reducedMotion ? 0 : 1 }}
            aria-hidden="true"
          >
            <div className="absolute bottom-[15%] left-[51%] -translate-x-1/2 w-[62%] h-[12%] rounded-full bg-[#120A03]/70 blur-[6px]" />
            <img
              src={leadDishSrc}
              alt=""
              referrerPolicy="no-referrer"
              width={272}
              height={272}
              className="relative w-full h-full object-contain drop-shadow-[0_14px_20px_rgba(24,14,6,0.28)]"
            />
          </div>

          {/* Upper readability scrim intensifying cleanly as sage fades to obsidian */}
          <div
            ref={scrimRef}
            className="pointer-events-none absolute inset-x-0 top-0 h-[66vh] z-[5]"
            style={{
              opacity: reducedMotion ? 1 : 0.55,
              background:
                'linear-gradient(180deg, rgba(16,13,10,0.86) 0%, rgba(16,13,10,0.62) 62%, rgba(16,13,10,0) 100%)',
            }}
            aria-hidden="true"
          />

          {/* Unobstructed Editorial Transition Copy */}
          <div className="relative z-[8] -mt-[14vh] sm:-mt-[16vh] text-center px-6 max-w-2xl space-y-4">
            <p
              ref={eyebrowRef}
              className="font-mono-tabular text-xs tracking-[0.26em] uppercase text-[#E6B85C] drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]"
              style={{ opacity: reducedMotion ? 1 : 0.6 }}
            >
              CLOSER TO THE TABLE
            </p>

            <h2 className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-bold tracking-tight leading-[1.02] text-[#F6F1E7] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              {HEADLINE_WORDS.map((word, idx) => (
                <span
                  key={word}
                  ref={(el) => {
                    wordRefs.current[idx] = el;
                  }}
                  className="inline-block mr-[0.24em] last:mr-0"
                  style={{ opacity: reducedMotion ? 1 : 0.65 }}
                >
                  {word}
                </span>
              ))}
            </h2>

            <div
              ref={ruleRef}
              className="w-16 h-px mx-auto bg-[#E6B85C]/65 origin-center"
              style={{ opacity: reducedMotion ? 1 : 0.5 }}
              aria-hidden="true"
            />

            <p
              ref={subtitleRef}
              className="text-sm sm:text-base text-[#F6F1E7]/90 leading-relaxed max-w-lg mx-auto drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]"
              style={{ opacity: reducedMotion ? 0.92 : 0.55 }}
            >
              Keep scrolling to step into each dish—steam rising, saffron steeped, sugar glass cracking under flame.
            </p>
          </div>
        </div>
      </section>
    );
  }
);
