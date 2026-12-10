import React, { useImperativeHandle, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ASSETS } from '../data/dishes';

export interface ScrollRegistrationHandle {
  buildTriggers: (refreshPriority: number, markers: boolean) => ScrollTrigger[];
}

interface ChefPhilosophyProps {
  reducedMotion: boolean;
  onActiveContrast: (isDark: boolean, bgColor: string) => void;
}

const MANIFESTO =
  'Every morning begins before the city wakes—lighting oak embers, scalding wheat starch by hand, and steeping saffron in warm iron until six quiet hours of daylight arrive together around one turning table.';

const STATS = [
  { target: 6, label: 'Seasonal Dishes' },
  { target: 1, label: 'Turning Oak Table' },
  { target: 0, label: 'Shortcuts Taken' },
];

export const ChefPhilosophy = React.forwardRef<ScrollRegistrationHandle, ChefPhilosophyProps>(
  ({ reducedMotion, onActiveContrast }, ref) => {
    const sectionRef = useRef<HTMLElement>(null);
    const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const photoWrapRef = useRef<HTMLDivElement>(null);
    const photoImgRef = useRef<HTMLImageElement>(null);
    const [counts, setCounts] = useState(() =>
      reducedMotion ? STATS.map((s) => s.target) : [0, 0, 0]
    );
    const countedRef = useRef(false);

    const words = MANIFESTO.split(' ');

    useImperativeHandle(ref, () => ({
      buildTriggers: (refreshPriority: number, markers: boolean) => {
        if (!sectionRef.current) return [];
        const created: ScrollTrigger[] = [];

        created.push(
          ScrollTrigger.create({
            trigger: sectionRef.current,
            start: 'top 60%',
            end: 'bottom 40%',
            refreshPriority,
            invalidateOnRefresh: true,
            onEnter: () => onActiveContrast(false, '#F4EFE6'),
            onEnterBack: () => onActiveContrast(false, '#F4EFE6'),
          })
        );

        if (reducedMotion) {
          setCounts(STATS.map((s) => s.target));
          return created;
        }

        created.push(
          ScrollTrigger.create({
            trigger: sectionRef.current,
            start: 'top 72%',
            end: 'bottom 68%',
            scrub: 0.6,
            refreshPriority,
            markers,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              wordRefs.current.forEach((el, idx) => {
                if (!el) return;
                const threshold = idx / words.length;
                const lit = Math.min(1, Math.max(0, (p - threshold * 0.85) / 0.14));
                gsap.set(el, { opacity: 0.28 + 0.72 * lit });
              });

              if (photoWrapRef.current) {
                const inset = Math.max(0, 18 - p * 28);
                gsap.set(photoWrapRef.current, {
                  clipPath: `inset(${inset}% 0% ${inset * 0.4}% 0% round 16px)`,
                });
              }
              if (photoImgRef.current) {
                gsap.set(photoImgRef.current, {
                  scale: 1.12 - p * 0.12,
                });
              }
            },
            onLeaveBack: () => {
              wordRefs.current.forEach((el) => {
                if (el) gsap.set(el, { opacity: 0.28 });
              });
            },
          })
        );

        created.push(
          ScrollTrigger.create({
            trigger: sectionRef.current,
            start: 'top 45%',
            refreshPriority,
            once: true,
            onEnter: () => {
              if (countedRef.current) return;
              countedRef.current = true;
              const obj = { s0: 0, s1: 0, s2: 3 };
              gsap.to(obj, {
                s0: STATS[0].target,
                s1: STATS[1].target,
                s2: STATS[2].target,
                duration: 1.1,
                ease: 'power2.out',
                onUpdate: () => {
                  setCounts([Math.round(obj.s0), Math.round(obj.s1), Math.round(obj.s2)]);
                },
              });
            },
          })
        );

        return created;
      },
    }));

    return (
      <section
        ref={sectionRef}
        id="philosophy-section"
        className="chapter relative bg-[#F4EFE6] text-[#181613] py-24 sm:py-36 px-6 sm:px-10"
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-7 space-y-12">
            <div className="space-y-5">
              <p className="font-mono-tabular text-xs tracking-widest uppercase text-[#8F1E16]">
                THE KITCHEN PHILOSOPHY
              </p>
              <p className="font-display text-2xl sm:text-4xl lg:text-[2.6rem] font-bold leading-[1.2] tracking-tight">
                {words.map((word, idx) => (
                  <span
                    key={idx}
                    ref={(el) => {
                      wordRefs.current[idx] = el;
                    }}
                    className="inline-block mr-[0.26em]"
                    style={{ opacity: reducedMotion ? 1 : 0.28 }}
                  >
                    {word}
                  </span>
                ))}
              </p>
            </div>

            <div className="pt-8 border-t border-black/12 grid grid-cols-3 gap-6">
              {STATS.map((stat, i) => (
                <div key={stat.label} className="space-y-1">
                  <span className="font-display text-4xl sm:text-5xl font-black font-mono-tabular block">
                    {counts[i]}
                  </span>
                  <span className="block text-xs sm:text-sm text-[#181613]/70">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              ref={photoWrapRef}
              className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl shadow-xl bg-[#1C1915]"
              style={{
                clipPath: reducedMotion
                  ? 'inset(0% 0% 0% 0% round 16px)'
                  : 'inset(14% 0% 6% 0% round 16px)',
              }}
            >
              <img
                ref={photoImgRef}
                src={ASSETS.editorial.chef}
                alt="Chef plating saffron and herbs at the wood-fired kitchen pass"
                referrerPolicy="no-referrer"
                width={600}
                height={800}
                className="w-full h-full object-cover"
                style={{ transform: reducedMotion ? 'scale(1)' : 'scale(1.12)' }}
              />
            </div>
          </div>
        </div>
      </section>
    );
  }
);
