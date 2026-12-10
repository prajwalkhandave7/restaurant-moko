import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Plus, Check, ChevronDown } from 'lucide-react';
import { DISHES, DishConfig } from '../data/dishes';
import { ScrollRegistrationHandle } from './ChefPhilosophy';

interface MenuListSectionProps {
  cutouts: Record<string, string>;
  reducedMotion: boolean;
  onAddToOrder: (dish: DishConfig) => void;
  onInspectDish: (dish: DishConfig) => void;
  onActiveContrast: (isDark: boolean, bgColor: string) => void;
}

export const MenuListSection = React.forwardRef<ScrollRegistrationHandle, MenuListSectionProps>(
  ({ cutouts, reducedMotion, onAddToOrder, onInspectDish, onActiveContrast }, ref) => {
    const sectionRef = useRef<HTMLElement>(null);
    const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
    const floatRef = useRef<HTMLDivElement>(null);

    const [hoveredDish, setHoveredDish] = useState<DishConfig | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [addedId, setAddedId] = useState<string | null>(null);

    const targetPos = useRef({ x: 0, y: 0 });
    const currentPos = useRef({ x: 0, y: 0, rot: 0 });

    useImperativeHandle(ref, () => ({
      buildTriggers: (refreshPriority: number) => {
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

        if (!reducedMotion) {
          const rows = rowRefs.current.filter(Boolean);
          const tween = gsap.fromTo(
            rows,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              stagger: 0.08,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: sectionRef.current,
                start: 'top 88%',
                refreshPriority,
                once: true,
              },
            }
          );
          if (tween.scrollTrigger) {
            created.push(tween.scrollTrigger);
          }
        }

        return created;
      },
    }));

    useEffect(() => {
      if (!hoveredDish || reducedMotion) return;
      let rafId = 0;

      const tick = () => {
        const dx = targetPos.current.x - currentPos.current.x;
        const dy = targetPos.current.y - currentPos.current.y;
        currentPos.current.x += dx * 0.14;
        currentPos.current.y += dy * 0.14;
        const tilt = Math.max(-10, Math.min(10, dx * 0.18));
        currentPos.current.rot += (tilt - currentPos.current.rot) * 0.14;

        if (floatRef.current) {
          floatRef.current.style.transform = `translate3d(${currentPos.current.x}px, ${currentPos.current.y}px, 0) rotate(${currentPos.current.rot}deg)`;
        }
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }, [hoveredDish, reducedMotion]);

    const handleRowPointerMove = (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetPos.current = { x: e.clientX + 24, y: e.clientY - 120 };
    };

    const handleRowEnter = (dish: DishConfig, e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetPos.current = { x: e.clientX + 24, y: e.clientY - 120 };
      currentPos.current = { ...targetPos.current, rot: 0 };
      setHoveredDish(dish);
    };

    const handleAdd = (dish: DishConfig) => {
      onAddToOrder(dish);
      setAddedId(dish.id);
      setTimeout(() => setAddedId(null), 1000);
    };

    return (
      <section
        ref={sectionRef}
        id="editorial-menu"
        className="chapter relative bg-[#F4EFE6] text-[#181613] py-20 sm:py-28 px-6 sm:px-10 border-t border-black/10"
        onPointerMove={handleRowPointerMove}
        onMouseLeave={() => setHoveredDish(null)}
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-black/15">
            <div>
              <p className="font-mono-tabular text-xs tracking-widest uppercase text-[#8F1E16]">
                DAILY CARTE
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mt-1">
                Six Hours on the Table
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#181613]/65 max-w-xs">
              Hover a course to preview the plate, or select to open tasting notes and order.
            </p>
          </div>

          <div className="divide-y divide-black/12">
            {DISHES.map((dish, idx) => {
              const isExpanded = expandedId === dish.id;
              const imgSrc = cutouts[dish.id] || dish.imagePath;

              return (
                <div
                  key={dish.id}
                  ref={(el) => {
                    rowRefs.current[idx] = el;
                  }}
                  onPointerEnter={(e) => handleRowEnter(dish, e)}
                  onPointerLeave={() => setHoveredDish(null)}
                  className="group py-6 sm:py-7 transition-colors"
                >
                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (window.innerWidth < 768) {
                          setExpandedId(isExpanded ? null : dish.id);
                        } else {
                          onInspectDish(dish);
                        }
                      }}
                      className="flex-1 text-left flex items-baseline gap-4 sm:gap-8 cursor-pointer transition-transform duration-300 group-hover:translate-x-2"
                    >
                      <span className="font-mono-tabular text-xs text-[#181613]/50 shrink-0">
                        0{idx + 1} · {dish.clockTime}
                      </span>
                      <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-5">
                        <span className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                          {dish.name}
                        </span>
                        <span className="text-xs sm:text-sm text-[#181613]/60">
                          {dish.timeLabel}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-mono-tabular text-lg sm:text-xl font-medium">
                        ${dish.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdd(dish)}
                        aria-label={`Add ${dish.name} to order`}
                        className="hidden sm:inline-flex h-10 px-4 rounded-lg border border-black/20 hover:bg-[#181613] hover:text-[#F4EFE6] text-xs font-medium items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {addedId === dish.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>Order</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Toggle ${dish.name} details`}
                        onClick={() => setExpandedId(isExpanded ? null : dish.id)}
                        className="sm:hidden h-9 w-9 rounded-full border border-black/15 flex items-center justify-center"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="sm:hidden mt-4 pt-4 border-t border-black/10 flex items-center gap-4">
                      <img
                        src={imgSrc}
                        alt={dish.name}
                        referrerPolicy="no-referrer"
                        width={80}
                        height={80}
                        className="h-20 w-20 object-contain shrink-0"
                      />
                      <div className="space-y-2 flex-1">
                        <p className="text-xs text-[#181613]/75 leading-relaxed">
                          {dish.description}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleAdd(dish)}
                          className="px-3.5 py-2 rounded-lg bg-[#181613] text-[#F4EFE6] text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add to order · ${dish.price}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {hoveredDish && !reducedMotion && (
          <div
            ref={floatRef}
            className="pointer-events-none fixed top-0 left-0 z-40 hidden md:block w-52 h-52"
            aria-hidden="true"
          >
            <img
              src={cutouts[hoveredDish.id] || hoveredDish.imagePath}
              alt=""
              referrerPolicy="no-referrer"
              width={208}
              height={208}
              className="w-full h-full object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.35)]"
            />
          </div>
        )}
      </section>
    );
  }
);
