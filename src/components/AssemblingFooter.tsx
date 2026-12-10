import React, { useImperativeHandle, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RotateCcw, Check, ArrowUpRight, MapPin, Clock, Mail } from 'lucide-react';
import { DISHES } from '../data/dishes';
import { ScrollRegistrationHandle } from './ChefPhilosophy';

interface AssemblingFooterProps {
  reducedMotion: boolean;
  onSpinAgain: () => void;
  onOpenMenu: () => void;
  onOpenOrder: () => void;
  onScrollToSection: (elementId: string) => void;
  onActiveContrast: (isDark: boolean, bgColor: string) => void;
}

const BRAND_LETTERS = ['S', 'O', 'L', 'S', 'T', 'I', 'C', 'E'];
const SCATTER_OFFSETS = [
  { x: -46, y: 38, r: -10 },
  { x: -24, y: -32, r: 8 },
  { x: 14, y: 42, r: -6 },
  { x: -10, y: -36, r: 12 },
  { x: 22, y: 34, r: -9 },
  { x: -18, y: -28, r: 7 },
  { x: 32, y: 40, r: -11 },
  { x: 48, y: -34, r: 9 },
];

export const AssemblingFooter = React.forwardRef<ScrollRegistrationHandle, AssemblingFooterProps>(
  (
    {
      reducedMotion,
      onSpinAgain,
      onOpenMenu,
      onOpenOrder,
      onScrollToSection,
      onActiveContrast,
    },
    ref
  ) => {
    const footerRef = useRef<HTMLElement>(null);
    const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);

    const [newsletterEmail, setNewsletterEmail] = useState('');
    const [subscribed, setSubscribed] = useState(false);

    useImperativeHandle(ref, () => ({
      buildTriggers: (refreshPriority: number) => {
        if (!footerRef.current) return [];
        const created: ScrollTrigger[] = [];

        created.push(
          ScrollTrigger.create({
            trigger: footerRef.current,
            start: 'top 65%',
            refreshPriority,
            invalidateOnRefresh: true,
            onEnter: () => onActiveContrast(true, '#0E0D0B'),
            onEnterBack: () => onActiveContrast(true, '#0E0D0B'),
          })
        );

        if (!reducedMotion) {
          created.push(
            ScrollTrigger.create({
              trigger: footerRef.current,
              start: 'top 95%',
              end: 'bottom bottom',
              scrub: 0.65,
              refreshPriority,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = Math.min(1, Math.max(0, self.progress));
                const ease = 1 - Math.pow(1 - p, 2.2);
                letterRefs.current.forEach((el, idx) => {
                  if (!el) return;
                  const off = SCATTER_OFFSETS[idx];
                  gsap.set(el, {
                    x: off.x * (1 - ease),
                    y: off.y * (1 - ease),
                    rotation: off.r * (1 - ease),
                    opacity: 0.3 + 0.7 * ease,
                  });
                });
              },
              onLeaveBack: () => {
                letterRefs.current.forEach((el, idx) => {
                  if (!el) return;
                  const off = SCATTER_OFFSETS[idx];
                  gsap.set(el, {
                    x: off.x,
                    y: off.y,
                    rotation: off.r,
                    opacity: 0.3,
                  });
                });
              },
            })
          );
        }

        return created;
      },
    }));

    const handleNewsletter = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newsletterEmail.trim()) return;
      setSubscribed(true);
      setNewsletterEmail('');
    };

    return (
      <footer
        ref={footerRef}
        id="site-footer"
        className="chapter relative bg-[#0E0D0B] text-[#F5EFE6] border-t border-white/10 pt-20 pb-12 px-6 sm:px-10"
      >
        {/* Subtle warm hearth ambient glow along top edge */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-48 opacity-60"
          style={{
            background:
              'radial-gradient(ellipse 65% 100% at 50% 0%, rgba(230, 184, 92, 0.08) 0%, transparent 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-[2] max-w-6xl mx-auto space-y-16">
          {/* 1. Editorial Summary & Six Daylight Course Jumps */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 border-b border-white/10">
            <div className="space-y-3 max-w-md">
              <p className="font-mono-tabular text-[11px] tracking-widest uppercase text-[#E6B85C]">
                SOLSTICE · SAN FRANCISCO
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5EFE6] text-balance">
                Six hours of daylight, served across one turning pale-oak table.
              </h2>
            </div>

            <div className="space-y-2.5">
              <span className="block font-mono-tabular text-[11px] tracking-widest uppercase text-[#F5EFE6]/45">
                Jump to a Chapter
              </span>
              <div className="flex flex-wrap gap-2">
                {DISHES.map((dish) => (
                  <button
                    key={dish.id}
                    type="button"
                    onClick={() => onScrollToSection(`chapter-${dish.id}`)}
                    className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/12 bg-white/[0.03] hover:bg-white/10 hover:border-[#E6B85C]/50 text-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: dish.bgColor }}
                      aria-hidden="true"
                    />
                    <span className="font-mono-tabular text-[11px] text-[#E6B85C]">
                      {dish.clockTime}
                    </span>
                    <span className="text-[#F5EFE6]/85 group-hover:text-white">
                      {dish.headline}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Four-Column Restaurant Directory & Seasonal Dispatch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
            {/* Address & Dining Room */}
            <div className="lg:col-span-3 space-y-3 text-sm text-[#F5EFE6]/75">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] tracking-widest uppercase text-[#E6B85C]">
                <MapPin className="h-3.5 w-3.5" />
                <span>Dining Room</span>
              </span>
              <div className="space-y-1 leading-relaxed">
                <p className="text-[#F5EFE6] font-medium">418 Mercer Alley</p>
                <p>San Francisco, CA 94107</p>
                <p className="text-xs text-[#F5EFE6]/55 pt-1">
                  Window Seatings · Courtyard · Chef Counter (12 seats)
                </p>
              </div>
            </div>

            {/* Hours */}
            <div className="lg:col-span-3 space-y-3 text-sm text-[#F5EFE6]/75">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] tracking-widest uppercase text-[#E6B85C]">
                <Clock className="h-3.5 w-3.5" />
                <span>Service Hours</span>
              </span>
              <dl className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-3 border-b border-white/8 pb-1">
                  <dt className="text-[#F5EFE6]/60">First Light</dt>
                  <dd className="font-mono-tabular text-[#F5EFE6]">06:30 — 10:30</dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-white/8 pb-1">
                  <dt className="text-[#F5EFE6]/60">High Noon</dt>
                  <dd className="font-mono-tabular text-[#F5EFE6]">11:30 — 16:00</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#F5EFE6]/60">Supper Rotation</dt>
                  <dd className="font-mono-tabular text-[#F5EFE6]">18:00 — 23:00</dd>
                </div>
              </dl>
            </div>

            {/* Explore Links */}
            <div className="lg:col-span-3 space-y-3 text-sm text-[#F5EFE6]/75">
              <span className="block font-mono-tabular text-[11px] tracking-widest uppercase text-[#E6B85C]">
                Explore
              </span>
              <ul className="space-y-2 text-xs font-mono-tabular tracking-wider">
                <li>
                  <button
                    type="button"
                    onClick={onOpenMenu}
                    className="inline-flex items-center gap-1 text-[#F5EFE6]/80 hover:text-[#E6B85C] transition-colors cursor-pointer"
                  >
                    <span>SEASONAL INDEX</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('ingredients-interlude')}
                    className="text-[#F5EFE6]/80 hover:text-[#E6B85C] transition-colors cursor-pointer"
                  >
                    PANTRY PROVENANCE
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('philosophy-section')}
                    className="text-[#F5EFE6]/80 hover:text-[#E6B85C] transition-colors cursor-pointer"
                  >
                    KITCHEN PHILOSOPHY
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('reserve-section')}
                    className="text-[#F5EFE6]/80 hover:text-[#E6B85C] transition-colors cursor-pointer"
                  >
                    RESERVE A TABLE
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenOrder}
                    className="text-[#F5EFE6]/80 hover:text-[#E6B85C] transition-colors cursor-pointer"
                  >
                    YOUR TABLE ORDER
                  </button>
                </li>
              </ul>
            </div>

            {/* Contact & Seasonal Notes */}
            <div className="lg:col-span-3 space-y-3">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] tracking-widest uppercase text-[#E6B85C]">
                <Mail className="h-3.5 w-3.5" />
                <span>Concierge &amp; Dispatches</span>
              </span>
              <div className="text-xs text-[#F5EFE6]/70 space-y-0.5">
                <p>table@solstice-dining.example</p>
                <p className="font-mono-tabular text-[#F5EFE6]/55">+1 (415) 555-0148</p>
              </div>
              {subscribed ? (
                <p className="inline-flex items-center gap-2 text-xs text-[#A9C4A0] pt-1">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>Added to seasonal dispatches.</span>
                </p>
              ) : (
                <form onSubmit={handleNewsletter} className="flex gap-2 pt-1">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Email for menu drops"
                    aria-label="Newsletter email"
                    className="flex-1 min-w-0 rounded-lg bg-white/5 border border-white/15 px-3 py-2 text-xs text-[#F5EFE6] placeholder:text-[#F5EFE6]/35 focus:outline-none focus:border-[#E6B85C]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-[#E6B85C] text-[#0E0D0B] text-xs font-medium hover:bg-[#F5EFE6] transition-colors cursor-pointer shrink-0"
                  >
                    Join
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* 3. Assembling Architectural Brand Wordmark */}
          <div className="py-6 border-y border-white/10 overflow-hidden">
            <div
              className="flex items-center justify-center font-display font-black text-[15vw] sm:text-[12.5vw] leading-[0.88] tracking-tighter select-none text-[#F5EFE6]"
              aria-label="SOLSTICE"
            >
              {BRAND_LETTERS.map((char, idx) => (
                <span
                  key={`${char}-${idx}`}
                  ref={(el) => {
                    letterRefs.current[idx] = el;
                  }}
                  className="inline-block"
                >
                  {char}
                </span>
              ))}
            </div>
          </div>

          {/* 4. Bottom Legal & Return-to-Table Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="font-mono-tabular text-[11px] text-[#F5EFE6]/50 text-center sm:text-left">
              © 2026 SOLSTICE · A concept restaurant. All six seasonal courses rotate daily.
            </p>

            <button
              type="button"
              onClick={onSpinAgain}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E6B85C]/40 text-xs font-mono-tabular tracking-wider text-[#F5EFE6] hover:bg-[#E6B85C] hover:text-[#0E0D0B] hover:border-[#E6B85C] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Spin the table again</span>
            </button>
          </div>
        </div>
      </footer>
    );
  }
);
