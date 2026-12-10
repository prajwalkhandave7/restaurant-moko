import React, { useEffect } from 'react';
import { X, ArrowUpRight, Plus } from 'lucide-react';
import { DishConfig, DISHES } from '../data/dishes';

interface MenuModalProps {
  open: boolean;
  activeIndex: number;
  cutouts: Record<string, string>;
  onClose: () => void;
  onSelectDish: (index: number) => void;
  onAddToOrder: (dish: DishConfig) => void;
}

export const MenuModal: React.FC<MenuModalProps> = ({
  open,
  activeIndex,
  cutouts,
  onClose,
  onSelectDish,
  onAddToOrder,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Full Tasting Menu"
    >
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-md cursor-pointer"
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#141311] text-[#F6F1E7] border border-white/12 shadow-2xl p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <p className="font-mono-tabular text-xs tracking-widest uppercase text-[#E6B85C]">
              Six Hours · One Lazy Susan
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1">
              Seasonal Tasting Index
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tasting menu"
            className="h-10 w-10 rounded-full border border-white/15 flex items-center justify-center hover:bg-white hover:text-[#141311] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-white/10">
          {DISHES.map((dish, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <div
                key={dish.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-16 rounded-xl bg-white/5 p-1.5 shrink-0 flex items-center justify-center">
                    <img
                      src={cutouts[dish.id] || dish.imagePath}
                      alt={dish.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono-tabular text-xs text-[#F6F1E7]/55">
                      <span>{dish.clockTime}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dish.timeLabel}</span>
                      {isCurrent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#E6B85C]">On Front</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-lg font-medium text-[#F6F1E7] truncate mt-0.5">
                      {dish.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#F6F1E7]/65 line-clamp-1">
                      {dish.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                  <span className="font-mono-tabular text-base font-medium mr-2">
                    ${dish.price}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDish(idx);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-lg border border-white/18 text-xs font-medium hover:bg-white/10 transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Spin to</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddToOrder(dish)}
                    className="px-3.5 py-2 rounded-lg bg-[#F6F1E7] text-[#141311] text-xs font-medium hover:bg-white transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
