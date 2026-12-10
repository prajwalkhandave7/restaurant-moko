import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import gsap from 'gsap';
import { Plus, Check } from 'lucide-react';
import { DishConfig } from '../data/dishes';
import { ScrubSequence, SequenceMode } from '../utils/scrubSequence';
import { ChapterDOMHandle } from './DiveTransition';

interface DishChapterProps {
  dish: DishConfig;
  index: number;
  cutoutSrc?: string;
  reducedMotion: boolean;
  onAddToOrder: (dish: DishConfig) => void;
}

const BRULEE_POEM = [
  'Torch kisses amber cane,',
  'Glass shatters beneath the spoon,',
  'Warm cream waits below.',
];

export const DishChapter = React.forwardRef<ChapterDOMHandle, DishChapterProps>(
  ({ dish, index, reducedMotion, onAddToOrder }, ref) => {
    const wrapRef = useRef<HTMLElement>(null);
    const pinRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const sequenceRef = useRef<ScrubSequence | null>(null);

    const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const poemWordRefs = useRef<(HTMLSpanElement | null)[]>([]);

    const dimsumMacroRef = useRef<HTMLDivElement>(null);
    const paellaMacroRef = useRef<HTMLDivElement>(null);
    const bruleeMacroRef = useRef<HTMLDivElement>(null);
    const souffleWipeRef = useRef<HTMLDivElement>(null);

    const [seqLoadRatio, setSeqLoadRatio] = useState(0);
    const [added, setAdded] = useState(false);

    const chapterNum = String(index + 1).padStart(2, '0');
    const titleWords = dish.chapterTitle.split(' ');
    const poemWords = BRULEE_POEM.join(' / ').split(' ');

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const seq = new ScrubSequence({
        canvas,
        mode: dish.id as SequenceMode,
        frameUrls: dish.sequenceFrames,
        frameCount: dish.frameCount,
        dishImageSrc: dish.imagePath,
        macroImageSrc: dish.macroPath,
        onProgress: (r) => setSeqLoadRatio(r),
      });
      sequenceRef.current = seq;

      if (reducedMotion) {
        seq.setActive(true);
        seq.preload().then(() => seq.renderAtProgress(0.85, true));
      }

      return () => {
        seq.dispose();
        sequenceRef.current = null;
      };
    }, [dish, reducedMotion]);

    const applyVisualsAtProgress = (p: number, force = false) => {
      const clamped = Math.max(0, Math.min(1, p));

      // 1. Scrub canvas optical photographic sequence
      sequenceRef.current?.renderAtProgress(clamped, force);

      // 2. Scrubbed word-by-word headline reveal
      wordRefs.current.forEach((el, wi) => {
        if (!el) return;
        const start = wi * 0.1;
        const localP = Math.min(1, Math.max(0, (clamped - start) / 0.25));
        gsap.set(el, {
          opacity: 0.38 + 0.62 * localP,
          y: (1 - localP) * 18,
        });
      });

      // 3. Dish-specific pure photographic macro reveals (zero cartoon shapes)
      if (dish.id === 'dimsum' && dimsumMacroRef.current) {
        const reveal = Math.min(1, Math.max(0, (clamped - 0.36) / 0.56));
        const rad = Math.round(reveal * 72);
        gsap.set(dimsumMacroRef.current, {
          clipPath: `circle(${rad}% at 50% 50%)`,
          scale: 1.14 - reveal * 0.14,
          opacity: reveal > 0.02 ? 1 : 0,
        });
      }

      if (dish.id === 'paella' && paellaMacroRef.current) {
        const mix = Math.min(1, Math.max(0, (clamped - 0.34) / 0.56));
        gsap.set(paellaMacroRef.current, {
          opacity: mix,
          scale: 1.12 - mix * 0.08,
        });
      }

      if (dish.id === 'brulee') {
        if (bruleeMacroRef.current) {
          const reveal = Math.min(1, Math.max(0, (clamped - 0.28) / 0.52));
          gsap.set(bruleeMacroRef.current, {
            opacity: reveal,
            scale: 1.1 - reveal * 0.06,
          });
        }
        poemWordRefs.current.forEach((el, pi) => {
          if (!el) return;
          const start = 0.2 + (pi / Math.max(1, poemWords.length)) * 0.6;
          gsap.set(el, { opacity: clamped >= start ? 1 : 0.22 });
        });
      }

      if (dish.id === 'souffle' && souffleWipeRef.current) {
        const wipe = Math.min(100, Math.max(0, ((clamped - 0.35) / 0.55) * 100));
        gsap.set(souffleWipeRef.current, {
          clipPath: `inset(0 ${100 - wipe}% 0 0)`,
        });
      }
    };

    useImperativeHandle(ref, () => ({
      wrapperEl: wrapRef.current,
      stageEl: pinRef.current,
      setActive: (active: boolean) => {
        sequenceRef.current?.setActive(active);
        if (active && sequenceRef.current && !sequenceRef.current.isLoaded()) {
          sequenceRef.current.preload();
        }
      },
      preload: () => {
        sequenceRef.current?.preload();
      },
      renderProgress: (p: number, force = false) => {
        applyVisualsAtProgress(p, force);
      },
      resetVisuals: (p: number) => {
        sequenceRef.current?.resetDrawCache();
        applyVisualsAtProgress(p, true);
      },
      releaseFarAssets: () => {
        sequenceRef.current?.releaseFrames();
      },
      resize: () => {
        sequenceRef.current?.resize();
      },
    }));

    const ink = dish.isDark ? '#F6F1E7' : '#181613';
    const mutedInk = dish.isDark ? 'rgba(246,241,231,0.72)' : 'rgba(24,22,19,0.72)';

    const handleAdd = () => {
      onAddToOrder(dish);
      setAdded(true);
      setTimeout(() => setAdded(false), 1100);
    };

    return (
      <section
        ref={wrapRef}
        id={`chapter-${dish.id}`}
        className="chapter w-full"
        style={{
          backgroundColor: dish.bgColor,
          backgroundImage: dish.bgGradient,
          color: ink,
        }}
      >
        <div ref={pinRef} className="chapter-stage flex items-center">
          {/* Subtle time-of-day light tint (local z-0) */}
          <div
            className="pointer-events-none absolute inset-0 z-0 opacity-35"
            style={{ background: dish.lightTint, mixBlendMode: 'soft-light' }}
            aria-hidden="true"
          />

          {/* Huge subtle backdrop dish word (local z-[1]) */}
          <div
            className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden select-none"
            aria-hidden="true"
          >
            <span
              className="font-display font-black uppercase text-[19vw] leading-none tracking-tighter whitespace-nowrap opacity-[0.06]"
              style={{ color: dish.headlineColor }}
            >
              {dish.headline}
            </span>
          </div>

          {/* Main 2-Column Editorial Chapter Stage (local z-[5]) */}
          <div className="relative z-[5] w-full max-w-6xl mx-auto px-6 sm:px-10 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Narrative, Word-Scrubbed Headline, Tags & Add to Order */}
            <div className="lg:col-span-5 space-y-5">
              <p className="font-mono-tabular text-xs tracking-widest uppercase opacity-75">
                CHAPTER {chapterNum} / 06 · {dish.timeLabel}
              </p>

              <h2
                className="font-display text-4xl sm:text-6xl font-black tracking-tight leading-[0.95] text-balance"
                style={{ color: dish.headlineColor }}
              >
                {titleWords.map((word, wi) => (
                  <span
                    key={`${dish.id}-w-${wi}`}
                    ref={(el) => {
                      wordRefs.current[wi] = el;
                    }}
                    className="inline-block mr-[0.26em]"
                    style={{ opacity: reducedMotion ? 1 : 0.38 }}
                  >
                    {word}
                  </span>
                ))}
              </h2>

              <p className="text-base sm:text-lg font-medium leading-relaxed max-w-md">
                {dish.chapterNote}
              </p>

              <div
                className="flex flex-wrap items-center gap-2 text-xs tracking-wide pt-1"
                style={{ color: mutedInk }}
              >
                {dish.tags.map((tag, ti) => (
                  <React.Fragment key={tag}>
                    {ti > 0 && <span aria-hidden="true">·</span>}
                    <span>{tag}</span>
                  </React.Fragment>
                ))}
              </div>

              {dish.id === 'brulee' && (
                <p
                  className="font-display italic text-sm sm:text-base pt-2 border-t max-w-sm leading-relaxed"
                  style={{
                    borderColor: dish.isDark ? 'rgba(246,241,231,0.16)' : 'rgba(24,22,19,0.16)',
                  }}
                >
                  {poemWords.map((pw, pi) => (
                    <span
                      key={`poem-${pi}`}
                      ref={(el) => {
                        poemWordRefs.current[pi] = el;
                      }}
                      className="inline-block mr-[0.28em]"
                      style={{ opacity: reducedMotion ? 1 : 0.22 }}
                    >
                      {pw}
                    </span>
                  ))}
                </p>
              )}

              <div className="pt-4 flex items-center gap-5">
                <span className="font-mono-tabular text-2xl font-medium">${dish.price}</span>
                <button
                  type="button"
                  onClick={handleAdd}
                  className="px-5 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: dish.isDark ? '#F6F1E7' : '#181613',
                    color: dish.isDark ? '#141311' : '#F6F1E7',
                  }}
                >
                  {added ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Added to order</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>Add to order</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right: ScrubSequence Photographic Canvas & Real Macro Photography */}
            <div className="lg:col-span-7 relative">
              <div
                className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden shadow-[0_32px_64px_-16px_rgba(14,10,6,0.42)]"
                style={{
                  backgroundColor: dish.bgColor,
                }}
              >
                <img
                  src={dish.imagePath}
                  alt={dish.name}
                  referrerPolicy="no-referrer"
                  width={800}
                  height={600}
                  className="absolute inset-0 z-0 w-full h-full object-cover"
                />

                {seqLoadRatio > 0 && seqLoadRatio < 1 && (
                  <div
                    className="absolute top-0 left-0 h-0.5 bg-[#E6B85C] z-[9] transition-all duration-150"
                    style={{ width: `${Math.round(seqLoadRatio * 100)}%` }}
                  />
                )}

                <canvas
                  ref={canvasRef}
                  width={800}
                  height={600}
                  className="relative z-[1] w-full h-full block"
                  aria-label={`${dish.name} interactive frame sequence`}
                />

                {dish.id === 'dimsum' && (
                  <div
                    ref={dimsumMacroRef}
                    className="pointer-events-none absolute inset-0 z-[2]"
                    style={{
                      clipPath: reducedMotion ? 'circle(38% at 50% 50%)' : 'circle(0% at 50% 50%)',
                      opacity: reducedMotion ? 1 : 0,
                    }}
                  >
                    <img
                      src={dish.macroPath}
                      alt="Extreme macro of translucent pleated prawn har gow"
                      referrerPolicy="no-referrer"
                      width={800}
                      height={800}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {dish.id === 'paella' && (
                  <div
                    ref={paellaMacroRef}
                    className="pointer-events-none absolute inset-0 z-[2]"
                    style={{ opacity: reducedMotion ? 0.6 : 0 }}
                  >
                    <img
                      src={dish.macroPath}
                      alt="Macro close-up of saffron paella rice and prawns"
                      referrerPolicy="no-referrer"
                      width={800}
                      height={800}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {dish.id === 'brulee' && (
                  <div
                    ref={bruleeMacroRef}
                    className="pointer-events-none absolute inset-0 z-[2]"
                    style={{ opacity: reducedMotion ? 0.6 : 0 }}
                  >
                    <img
                      src={dish.macroPath}
                      alt="Macro close-up of torched caramelized sugar crust"
                      referrerPolicy="no-referrer"
                      width={800}
                      height={800}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {dish.id === 'souffle' && (
                  <div
                    ref={souffleWipeRef}
                    className="pointer-events-none absolute inset-0 z-[2]"
                    style={{
                      clipPath: reducedMotion ? 'inset(0 45% 0 0)' : 'inset(0 100% 0 0)',
                    }}
                  >
                    <img
                      src={dish.macroPath}
                      alt="Airy dark chocolate soufflé honeycomb interior"
                      referrerPolicy="no-referrer"
                      width={800}
                      height={800}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute right-0 inset-y-0 w-px bg-white/60 shadow-[0_0_14px_rgba(255,255,255,0.65)]" />
                  </div>
                )}

                {/* Soft photographic optical vignette & natural studio rim */}
                <div
                  className="pointer-events-none absolute inset-0 z-[3]"
                  style={{
                    boxShadow: 'inset 0 0 42px rgba(14, 10, 6, 0.28)',
                  }}
                  aria-hidden="true"
                />

                <div className="pointer-events-none absolute bottom-3 left-4 right-4 z-[4] flex items-center justify-between text-[11px] font-mono-tabular text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
                  <span>{dish.name}</span>
                  <span>{dish.clockTime}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }
);
