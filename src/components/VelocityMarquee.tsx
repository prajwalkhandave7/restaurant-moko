import React, { useImperativeHandle, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DISHES } from '../data/dishes';
import { ScrollRegistrationHandle } from './ChefPhilosophy';

interface VelocityMarqueeProps {
  reducedMotion: boolean;
  onActiveContrast: (isDark: boolean, bgColor: string) => void;
}

export const VelocityMarquee = React.forwardRef<ScrollRegistrationHandle, VelocityMarqueeProps>(
  ({ reducedMotion, onActiveContrast }, ref) => {
    const sectionRef = useRef<HTMLElement>(null);
    const track1Ref = useRef<HTMLDivElement>(null);
    const track2Ref = useRef<HTMLDivElement>(null);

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
            onEnter: () => onActiveContrast(true, '#141210'),
            onEnterBack: () => onActiveContrast(true, '#141210'),
          })
        );

        if (!reducedMotion) {
          created.push(
            ScrollTrigger.create({
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.4,
              refreshPriority,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = self.progress;
                const velSkew = gsap.utils.clamp(-10, 10, self.getVelocity() * 0.003);

                if (track1Ref.current) {
                  gsap.set(track1Ref.current, {
                    xPercent: -25 * p,
                    skewX: -velSkew,
                  });
                }
                if (track2Ref.current) {
                  gsap.set(track2Ref.current, {
                    xPercent: -25 + 25 * p,
                    skewX: velSkew,
                  });
                }
              },
              onLeaveBack: () => {
                if (track1Ref.current) gsap.set(track1Ref.current, { xPercent: 0, skewX: 0 });
                if (track2Ref.current) gsap.set(track2Ref.current, { xPercent: -25, skewX: 0 });
              },
            })
          );
        }

        return created;
      },
    }));

    const phrase = DISHES.map((d) => d.headline).join(' · ');

    return (
      <section
        ref={sectionRef}
        aria-label="Course cadence"
        className="chapter relative bg-[#141210] text-[#F5EFE6] py-16 sm:py-24 border-y border-white/10 select-none"
      >
        <div className="space-y-4">
          <div ref={track1Ref} className="flex whitespace-nowrap">
            <span className="font-display font-black uppercase text-[10vw] sm:text-[7.5vw] leading-none tracking-tight pr-10 text-[#F5EFE6]/90">
              {phrase} · {phrase}
            </span>
          </div>

          <div ref={track2Ref} className="flex whitespace-nowrap">
            <span className="font-display italic font-bold uppercase text-[9vw] sm:text-[6.5vw] leading-none tracking-tight pr-10 text-[#E6B85C]/80">
              {phrase} · {phrase}
            </span>
          </div>
        </div>
      </section>
    );
  }
);
