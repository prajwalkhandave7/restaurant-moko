import React, { useEffect, useRef, useState } from 'react';

interface GlobalPolishProps {
  scrollProgress: number;
  reducedMotion: boolean;
  isDarkSurface: boolean;
}

export const GlobalPolish: React.FC<GlobalPolishProps> = ({
  scrollProgress,
  reducedMotion,
  isDarkSurface,
}) => {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [hasMouse, setHasMouse] = useState(false);
  const [isPointerHover, setIsPointerHover] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const mq = window.matchMedia('(pointer: fine)');
    setHasMouse(mq.matches);
    if (!mq.matches) return;

    const target = { x: -100, y: -100 };
    const ring = { x: -100, y: -100 };
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
      const el = e.target as HTMLElement | null;
      const clickable = !!el?.closest('button, a, select, input, [role="button"]');
      setIsPointerHover(clickable);
    };

    const tick = () => {
      ring.x += (target.x - ring.x) * 0.18;
      ring.y += (target.y - ring.y) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) scale(${
          isPointerHover ? 1.55 : 1
        })`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, isPointerHover]);

  return (
    <>
      {/* Top 2px Global Scroll Progress Line */}
      <div
        className="pointer-events-none fixed top-0 left-0 right-0 h-[2px] z-[60] bg-transparent"
        aria-hidden="true"
      >
        <div
          className="h-full origin-left transition-colors duration-300 will-change-transform"
          style={{
            transform: `scaleX(${Math.max(0, Math.min(1, scrollProgress))})`,
            backgroundColor: isDarkSurface ? '#E6B85C' : '#181613',
          }}
        />
      </div>

      {/* Persistent Subtle Film Grain + Soft Gobo Drift Across Lower Sections */}
      <div
        className="pointer-events-none fixed inset-0 z-30 opacity-[0.03]"
        aria-hidden="true"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E")`,
          backgroundSize: '180px 180px',
        }}
      />

      {/* Minimal Desktop Custom Cursor (Dot + Ring) */}
      {hasMouse && !reducedMotion && (
        <div className="pointer-events-none fixed inset-0 z-[70] hidden lg:block" aria-hidden="true">
          <div
            ref={dotRef}
            className="fixed top-0 left-0 -ml-1 -mt-1 h-2 w-2 rounded-full transition-colors duration-200 will-change-transform"
            style={{
              backgroundColor: isDarkSurface ? '#F5EFE6' : '#181613',
            }}
          />
          <div
            ref={ringRef}
            className="fixed top-0 left-0 -ml-4 -mt-4 h-8 w-8 rounded-full border transition-[border-color,opacity] duration-200 will-change-transform"
            style={{
              borderColor: isDarkSurface ? 'rgba(245,239,230,0.45)' : 'rgba(24,22,19,0.4)',
            }}
          />
        </div>
      )}
    </>
  );
};
