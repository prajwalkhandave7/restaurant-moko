import React, { useImperativeHandle, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CheckCircle2 } from 'lucide-react';
import { ASSETS, DISHES } from '../data/dishes';
import { ScrollRegistrationHandle } from './ChefPhilosophy';

interface ReservationRoomProps {
  tableSrc: string;
  cutouts: Record<string, string>;
  reducedMotion: boolean;
  onActiveContrast: (isDark: boolean, bgColor: string) => void;
}

const TIME_SLOTS = ['18:00', '19:30', '21:00'];

export const ReservationRoom = React.forwardRef<ScrollRegistrationHandle, ReservationRoomProps>(
  ({ tableSrc, cutouts, reducedMotion, onActiveContrast }, ref) => {
    const sectionRef = useRef<HTMLElement>(null);
    const roomBgRef = useRef<HTMLImageElement>(null);
    const miniTableRef = useRef<HTMLDivElement>(null);

    const [name, setName] = useState('');
    const [date, setDate] = useState('2026-12-18');
    const [guests, setGuests] = useState('2 Guests');
    const [timeSlot, setTimeSlot] = useState('19:30');
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [confirmed, setConfirmed] = useState<string | null>(null);
    const [miniRotDeg, setMiniRotDeg] = useState(0);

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
            onEnter: () => onActiveContrast(true, '#11100E'),
            onEnterBack: () => onActiveContrast(true, '#11100E'),
          })
        );

        if (!reducedMotion) {
          created.push(
            ScrollTrigger.create({
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
              refreshPriority,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = self.progress;
                if (roomBgRef.current) {
                  gsap.set(roomBgRef.current, { y: (p - 0.5) * -90, scale: 1.12 });
                }
                setMiniRotDeg(p * 180);
              },
            })
          );
        }

        return created;
      },
    }));

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (name.trim().length < 2) {
        setErrorMsg('Please enter the guest name for the table.');
        return;
      }
      if (!date) {
        setErrorMsg('Please choose a seating date.');
        return;
      }
      setErrorMsg(null);
      setConfirmed(`Table reserved for ${name.trim()} (${guests}) on ${date} at ${timeSlot}.`);
    };

    return (
      <section
        ref={sectionRef}
        id="reserve-section"
        className="chapter relative min-h-screen flex items-center bg-[#11100E] text-[#F5EFE6] py-24 sm:py-32 px-6 sm:px-10"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <img
            ref={roomBgRef}
            src={ASSETS.editorial.room}
            alt=""
            referrerPolicy="no-referrer"
            width={1600}
            height={900}
            className="w-full h-full object-cover opacity-35"
            style={{ transform: 'scale(1.12)' }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#11100E] via-[#11100E]/75 to-[#11100E]/90" />
        </div>

        <div className="relative z-[2] max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-5 flex flex-col items-center text-center space-y-6">
            <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
              <div
                className="absolute inset-4 rounded-full bg-black/60 blur-2xl"
                aria-hidden="true"
              />
              <div
                ref={miniTableRef}
                className="relative w-full h-full flex items-center justify-center"
                style={{ transform: `rotate(${miniRotDeg}deg)` }}
              >
                {tableSrc && (
                  <img
                    src={tableSrc}
                    alt="Pale oak lazy susan set for dinner"
                    width={320}
                    height={320}
                    className="w-full h-full object-contain rounded-full shadow-2xl"
                  />
                )}
                {DISHES.map((dish, i) => {
                  const angle = (i * Math.PI * 2) / DISHES.length;
                  const radiusPct = 32;
                  const left = 50 + radiusPct * Math.cos(angle);
                  const top = 50 + radiusPct * Math.sin(angle);
                  return (
                    <img
                      key={dish.id}
                      src={cutouts[dish.id] || dish.imagePath}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      width={64}
                      height={64}
                      className="absolute w-14 h-14 sm:w-16 sm:h-16 object-contain -translate-x-1/2 -translate-y-1/2 drop-shadow-lg"
                      style={{
                        left: `${left}%`,
                        top: `${top}%`,
                        transform: `translate(-50%, -50%) rotate(${-miniRotDeg}deg)`,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono-tabular text-xs tracking-widest uppercase text-[#E6B85C]">
                THE TABLE IS SET
              </p>
              <p className="text-sm text-[#F5EFE6]/70 max-w-xs">
                Six courses rotate gently across warm pale oak from twilight into late supper.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-white/12 bg-[#161411]/88 backdrop-blur-md p-7 sm:p-10 shadow-2xl">
              <p className="font-mono-tabular text-xs tracking-widest uppercase text-[#E6B85C]">
                EVENING SEATING
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1 mb-6">
                Reserve the Table
              </h2>

              {confirmed ? (
                <div className="py-8 space-y-5 transition-opacity duration-500">
                  <div className="flex items-start gap-3 text-[#A9C4A0]">
                    <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                    <p className="text-base text-[#F5EFE6] leading-relaxed">{confirmed}</p>
                  </div>
                  <p className="text-xs text-[#F5EFE6]/60">
                    Your seating includes the full six-course lazy-susan rotation.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmed(null);
                      setName('');
                    }}
                    className="px-4 py-2 rounded-lg border border-white/20 text-xs font-medium hover:bg-white hover:text-[#11100E] transition-colors cursor-pointer"
                  >
                    Modify or add another seating
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="room-name" className="block text-xs text-[#F5EFE6]/70">
                        Guest Name
                      </label>
                      <input
                        id="room-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder="Clara Vance"
                        className="w-full rounded-lg bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-[#F5EFE6] placeholder:text-[#F5EFE6]/35 focus:outline-none focus:border-[#E6B85C]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="room-date" className="block text-xs text-[#F5EFE6]/70">
                        Date
                      </label>
                      <input
                        id="room-date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full rounded-lg bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm font-mono-tabular text-[#F5EFE6] focus:outline-none focus:border-[#E6B85C]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div className="space-y-1.5">
                      <label htmlFor="room-guests" className="block text-xs text-[#F5EFE6]/70">
                        Party Size
                      </label>
                      <select
                        id="room-guests"
                        value={guests}
                        onChange={(e) => setGuests(e.target.value)}
                        className="w-full rounded-lg bg-[#1A1814] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#E6B85C]"
                      >
                        <option value="2 Guests">2 Guests</option>
                        <option value="4 Guests">4 Guests</option>
                        <option value="6 Guests · Full Table">6 Guests · Full Table</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs text-[#F5EFE6]/70">Time Slot</span>
                      <div className="grid grid-cols-3 gap-2">
                        {TIME_SLOTS.map((slot) => {
                          const active = timeSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setTimeSlot(slot)}
                              className={`py-2.5 rounded-lg text-xs font-mono-tabular border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#E6B85C] text-[#141210] border-[#E6B85C] font-medium'
                                  : 'bg-white/5 text-[#F5EFE6]/80 border-white/15 hover:bg-white/10'
                              }`}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {errorMsg && (
                    <p role="alert" className="text-xs text-rose-400">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full sm:w-auto px-7 py-3 rounded-lg bg-[#F5EFE6] text-[#11100E] text-sm font-medium hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Confirm Reservation
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }
);
