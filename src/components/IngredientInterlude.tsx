import React, { useImperativeHandle, useRef } from 'react';
import gsap from 'gsap';
import { INGREDIENT_EXPLODED } from '../data/dishes';
import { ChapterDOMHandle } from './DiveTransition';

export interface IngredientInterludeHandle extends ChapterDOMHandle {
  getScrollDistance: () => number;
}

interface IngredientInterludeProps {
  reducedMotion: boolean;
}

export const IngredientInterlude = React.forwardRef<
  IngredientInterludeHandle,
  IngredientInterludeProps
>(({ reducedMotion }, ref) => {
  const wrapRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const getScrollDistance = () => {
    if (!trackRef.current) return 1200;
    return Math.max(400, trackRef.current.scrollWidth - window.innerWidth + 120);
  };

  const renderProgress = (p: number) => {
    const clamped = Math.max(0, Math.min(1, p));
    const dist = getScrollDistance();
    if (trackRef.current) {
      gsap.set(trackRef.current, { x: -clamped * dist });
    }
    if (progressFillRef.current) {
      gsap.set(progressFillRef.current, { scaleX: clamped });
    }

    const idx = Math.min(
      INGREDIENT_EXPLODED.length - 1,
      Math.floor(clamped * INGREDIENT_EXPLODED.length)
    );
    const bg = INGREDIENT_EXPLODED[idx]?.bgTint || '#1A1614';
    if (pinRef.current) {
      pinRef.current.style.backgroundColor = bg;
    }

    cardRefs.current.forEach((card, ci) => {
      if (!card) return;
      const speed = INGREDIENT_EXPLODED[ci]?.speed || 1;
      const offsetY = (0.5 - clamped) * (speed - 1) * 140;
      gsap.set(card, { y: offsetY });
    });
  };

  useImperativeHandle(ref, () => ({
    wrapperEl: wrapRef.current,
    stageEl: pinRef.current,
    getScrollDistance,
    renderProgress,
    resetVisuals: renderProgress,
  }));

  return (
    <section
      ref={wrapRef}
      id="ingredients-interlude"
      className="chapter w-full bg-[#1A1614] text-[#F6F1E7]"
    >
      <div
        ref={pinRef}
        className="chapter-stage flex flex-col justify-between py-20 sm:py-24 transition-colors duration-500"
      >
        <div className="relative z-[2] px-6 sm:px-10 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono-tabular text-xs tracking-widest uppercase text-[#E6B85C]">
              INTERLUDE · PROVENANCE
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mt-1">
              Six Elements, Macro Scale
            </h2>
          </div>
          <p className="hidden sm:block font-mono-tabular text-xs text-[#F6F1E7]/60">
            SCROLL ACROSS THE PANTRY
          </p>
        </div>

        {/* Horizontal Exploded Track */}
        <div className="relative z-[2] my-auto overflow-visible">
          <div
            ref={trackRef}
            className={`flex items-center gap-8 sm:gap-14 px-6 sm:px-16 ${
              reducedMotion ? 'overflow-x-auto pb-4' : 'w-max'
            }`}
          >
            {INGREDIENT_EXPLODED.map((item, idx) => (
              <div
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="w-[78vw] sm:w-[380px] lg:w-[430px] shrink-0 space-y-4"
              >
                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-black/30 border border-white/10 shadow-2xl">
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    width={430}
                    height={322}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="font-mono-tabular text-[11px] tracking-widest text-[#E6B85C]">
                    {item.origin}
                  </p>
                  <h3 className="font-display text-2xl font-bold tracking-tight">{item.name}</h3>
                  <p className="text-sm text-[#F6F1E7]/70 leading-relaxed">{item.note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Horizontal Scroll Progress Bar */}
        <div className="relative z-[2] px-6 sm:px-10">
          <div className="w-full h-px bg-white/15 overflow-hidden">
            <div
              ref={progressFillRef}
              className="h-full bg-[#E6B85C] origin-left"
              style={{ transform: reducedMotion ? 'scaleX(1)' : 'scaleX(0)' }}
            />
          </div>
        </div>
      </div>
    </section>
  );
});
