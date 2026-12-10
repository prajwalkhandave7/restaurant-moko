import React, { useEffect, useState } from 'react';
import { X, Plus, Minus, Trash2, CheckCircle2 } from 'lucide-react';
import { DishConfig } from '../data/dishes';

export interface OrderItem {
  dish: DishConfig;
  quantity: number;
}

interface OrderDrawerProps {
  open: boolean;
  items: OrderItem[];
  cutouts: Record<string, string>;
  onClose: () => void;
  onUpdateQty: (dishId: string, delta: number) => void;
  onRemove: (dishId: string) => void;
  onClearOrder: () => void;
}

export const OrderDrawer: React.FC<OrderDrawerProps> = ({
  open,
  items,
  cutouts,
  onClose,
  onUpdateQty,
  onRemove,
  onClearOrder,
}) => {
  const [tableNumber, setTableNumber] = useState('Table 04');
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    const code = `SOL-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedCode(code);
    onClearOrder();
  };

  const handleClose = () => {
    setSubmittedCode(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Table Order">
      <button
        type="button"
        aria-label="Close order drawer"
        onClick={handleClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-sm cursor-pointer"
      />

      <aside className="relative z-10 w-full max-w-md bg-[#141311] text-[#F6F1E7] border-l border-white/12 h-full flex flex-col justify-between shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">Your Table Order</h2>
            <p className="font-mono-tabular text-xs text-[#F6F1E7]/60 mt-0.5">
              {totalCount} {totalCount === 1 ? 'course' : 'courses'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close order drawer"
            className="h-10 w-10 rounded-full border border-white/15 flex items-center justify-center hover:bg-white hover:text-[#141311] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {submittedCode ? (
            <div className="py-12 text-center space-y-4">
              <CheckCircle2 className="h-10 w-10 text-[#A9C4A0] mx-auto" />
              <h3 className="font-display text-2xl font-bold">Order Sent to Kitchen</h3>
              <p className="text-sm text-[#F6F1E7]/75 max-w-xs mx-auto leading-relaxed">
                Ticket <span className="font-mono-tabular text-[#E6B85C]">{submittedCode}</span> for{' '}
                {tableNumber} is firing now. Courses arrive in sequence with the lazy susan.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-4 px-5 py-2.5 rounded-lg bg-[#F6F1E7] text-[#141311] text-sm font-medium hover:bg-white transition-colors cursor-pointer"
              >
                Return to Table
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-base font-medium text-[#F6F1E7]/85">Your table order is empty</p>
              <p className="text-sm text-[#F6F1E7]/55 max-w-xs mx-auto">
                Spin the lazy susan and select the front dish to inspect ingredients and add courses.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/10">
              {items.map(({ dish, quantity }) => (
                <li key={dish.id} className="py-4 flex items-center gap-4">
                  <div className="h-16 w-16 rounded-xl bg-white/5 flex items-center justify-center p-1.5 shrink-0">
                    <img
                      src={cutouts[dish.id] || dish.imagePath}
                      alt={dish.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#F6F1E7] truncate">{dish.name}</p>
                    <p className="font-mono-tabular text-xs text-[#F6F1E7]/55 mt-0.5">
                      {dish.timeLabel} · ${dish.price}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease ${dish.name}`}
                        onClick={() => onUpdateQty(dish.id, -1)}
                        className="h-7 w-7 rounded border border-white/15 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="font-mono-tabular text-xs w-5 text-center">{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${dish.name}`}
                        onClick={() => onUpdateQty(dish.id, 1)}
                        className="h-7 w-7 rounded border border-white/15 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-mono-tabular text-sm font-medium">
                      ${dish.price * quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${dish.name}`}
                      onClick={() => onRemove(dish.id)}
                      className="text-[#F6F1E7]/45 hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && !submittedCode && (
          <form onSubmit={handleSubmitOrder} className="p-6 border-t border-white/10 space-y-4 bg-black/25">
            <div className="flex items-center justify-between text-xs text-[#F6F1E7]/70">
              <label htmlFor="table-select">Seating Location</label>
              <select
                id="table-select"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="bg-white/10 border border-white/15 rounded-md px-2.5 py-1.5 text-xs text-[#F6F1E7] focus:outline-none"
              >
                <option value="Table 04" className="bg-[#141311]">Table 04 · Window</option>
                <option value="Table 08" className="bg-[#141311]">Table 08 · Courtyard</option>
                <option value="Chef Counter" className="bg-[#141311]">Chef Counter</option>
              </select>
            </div>

            <div className="flex items-center justify-between text-base font-medium">
              <span>Subtotal</span>
              <span className="font-mono-tabular text-xl">${subtotal}</span>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-6 rounded-lg bg-[#F6F1E7] text-[#141311] text-sm font-medium hover:bg-white transition-colors cursor-pointer"
            >
              Send Order to Kitchen
            </button>
          </form>
        )}
      </aside>
    </div>
  );
};
