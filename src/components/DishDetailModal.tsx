import React, { useEffect, useState } from 'react';
import { X, Plus, Minus, Check } from 'lucide-react';
import { DishConfig } from '../data/dishes';

interface DishDetailModalProps {
  dish: DishConfig | null;
  cutoutSrc: string | null;
  onClose: () => void;
  onAddToOrder: (dish: DishConfig, quantity: number) => void;
}

export const DishDetailModal: React.FC<DishDetailModalProps> = ({
  dish,
  cutoutSrc,
  onClose,
  onAddToOrder,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setJustAdded(false);
  }, [dish?.id]);

  useEffect(() => {
    if (!dish) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dish, onClose]);

  if (!dish) return null;

  const handleAdd = () => {
    onAddToOrder(dish, quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1100);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
    >
      {/* Dimmed backdrop */}
      <button
        type="button"
        aria-label="Close dish detail"
        onClick={onClose}
        className="absolute inset-0 bg-black/68 backdrop-blur-md transition-opacity duration-300 cursor-pointer"
      />

      {/* Inspection Container */}
      <div className="relative z-10 w-full max-w-5xl rounded-2xl bg-[#141311]/95 text-[#F6F1E7] border border-white/12 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close detail panel"
          className="absolute top-5 right-5 z-20 h-11 w-11 rounded-full border border-white/20 bg-black/30 hover:bg-white hover:text-[#141311] text-[#F6F1E7] flex items-center justify-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Left: Dish scaled 1.35x on studio plinth */}
        <div
          className="md:col-span-6 relative flex items-center justify-center p-8 sm:p-12 min-h-[290px] md:min-h-[460px]"
          style={{ background: dish.bgGradient }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 35% 28%, rgba(255,255,255,0.22) 0%, rgba(0,0,0,0.32) 100%)',
            }}
          />
          <div className="relative w-56 h-56 sm:w-72 sm:h-72 flex items-center justify-center">
            {/* Contact shadow */}
            <div
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[78%] h-10 rounded-full bg-black/55 blur-xl"
              aria-hidden="true"
            />
            <img
              src={cutoutSrc || dish.imagePath}
              alt={dish.name}
              referrerPolicy="no-referrer"
              className="relative z-10 w-full h-full object-contain scale-[1.22] md:scale-[1.35] transition-transform duration-500 ease-out drop-shadow-2xl"
            />
          </div>
        </div>

        {/* Right: Editorial specs & Add to order */}
        <div className="md:col-span-6 flex flex-col justify-between p-8 sm:p-10 gap-8">
          <div className="space-y-5 pr-8">
            <div className="flex items-center gap-2.5 text-xs font-mono-tabular tracking-widest text-[#F6F1E7]/70">
              <span>{dish.clockTime}</span>
              <span aria-hidden="true">·</span>
              <span>{dish.timeLabel}</span>
            </div>

            <div className="space-y-2">
              <p
                className="font-display text-3xl sm:text-4xl font-black tracking-tight leading-none"
                style={{ color: dish.isDark ? dish.headlineColor : '#F6F1E7' }}
              >
                {dish.headline}
              </p>
              <h2
                id="dish-modal-title"
                className="text-xl sm:text-2xl font-medium text-[#F6F1E7] tracking-tight"
              >
                {dish.name}
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#F6F1E7]/80 leading-relaxed max-w-md">
              {dish.description}
            </p>

            {/* Unboxed metadata tags per Zero-Pill rule */}
            <div className="pt-2 border-t border-white/12 flex flex-wrap items-center gap-2 text-xs text-[#F6F1E7]/65 tracking-wide">
              {dish.tags.map((tag, i) => (
                <React.Fragment key={tag}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <span>{tag}</span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Contiguous Purchase / Order Module */}
          <div className="pt-6 border-t border-white/12 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="block text-xs text-[#F6F1E7]/60">Course Price</span>
                <span className="font-mono-tabular text-2xl font-medium text-[#F6F1E7]">
                  ${dish.price * quantity}
                </span>
              </div>

              <div className="flex items-center gap-1 border border-white/20 rounded-lg p-1">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="h-9 w-9 rounded-md flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-mono-tabular w-8 text-center text-sm">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(12, q + 1))}
                  className="h-9 w-9 rounded-md flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="w-full py-3.5 px-6 rounded-lg font-medium text-sm tracking-wide flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap bg-[#F6F1E7] text-[#141311] hover:bg-white active:scale-[0.99]"
            >
              {justAdded ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Added to table order</span>
                </>
              ) : (
                <span>Add to order · ${dish.price * quantity}</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
