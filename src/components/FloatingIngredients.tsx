import React from 'react';
import { ASSETS } from '../data/dishes';

interface FloatingIngredientsProps {
  ingredients: string[];
  activeIndex: number;
  layer1Ref: React.RefObject<HTMLDivElement | null>;
  layer2Ref: React.RefObject<HTMLDivElement | null>;
  layer3Ref: React.RefObject<HTMLDivElement | null>;
  reducedMotion: boolean;
}

interface BokehSlot {
  id: number;
  layer: 1 | 2 | 3;
  baseX: number;
  baseY: number;
  size: number;
  baseRot: number;
}

const SLOTS: BokehSlot[] = [
  // Layer 1 (Distant soft bokeh & macro light flecks)
  { id: 0, layer: 1, baseX: 11, baseY: 22, size: 54, baseRot: -25 },
  { id: 1, layer: 1, baseX: 86, baseY: 26, size: 62, baseRot: 32 },
  { id: 2, layer: 1, baseX: 20, baseY: 74, size: 48, baseRot: 18 },
  // Layer 2 (Midground shallow-DOF botanical / spice warmth)
  { id: 3, layer: 2, baseX: 15, baseY: 46, size: 78, baseRot: -14 },
  { id: 4, layer: 2, baseX: 83, baseY: 54, size: 84, baseRot: 44 },
  { id: 5, layer: 2, baseX: 74, baseY: 20, size: 66, baseRot: -38 },
  // Layer 3 (Foreground out-of-focus lens bokeh)
  { id: 6, layer: 3, baseX: 6, baseY: 66, size: 128, baseRot: 28 },
  { id: 7, layer: 3, baseX: 89, baseY: 72, size: 136, baseRot: -32 },
];

const PALETTE_SWATCHES: Record<
  string,
  { glow: string; core: string; macro: string; pos: string }
> = {
  chili: {
    glow: 'rgba(196, 52, 34, 0.36)',
    core: 'rgba(232, 92, 62, 0.22)',
    macro: ASSETS.macros.paella,
    pos: '32% 40%',
  },
  saffron: {
    glow: 'rgba(228, 154, 52, 0.42)',
    core: 'rgba(250, 204, 108, 0.26)',
    macro: ASSETS.macros.paella,
    pos: '58% 48%',
  },
  basil: {
    glow: 'rgba(116, 152, 82, 0.34)',
    core: 'rgba(170, 204, 128, 0.22)',
    macro: ASSETS.dishes.tacos,
    pos: '46% 52%',
  },
  lime: {
    glow: 'rgba(154, 194, 82, 0.34)',
    core: 'rgba(218, 240, 148, 0.24)',
    macro: ASSETS.dishes.tacos,
    pos: '66% 64%',
  },
  raspberry: {
    glow: 'rgba(194, 42, 74, 0.36)',
    core: 'rgba(244, 118, 142, 0.24)',
    macro: ASSETS.macros.brulee,
    pos: '64% 38%',
  },
  petal: {
    glow: 'rgba(232, 184, 104, 0.38)',
    core: 'rgba(255, 232, 180, 0.28)',
    macro: ASSETS.macros.souffle,
    pos: '45% 44%',
  },
  sesame: {
    glow: 'rgba(236, 206, 158, 0.34)',
    core: 'rgba(255, 244, 224, 0.24)',
    macro: ASSETS.macros.dimsum,
    pos: '52% 48%',
  },
};

export const FloatingIngredients: React.FC<FloatingIngredientsProps> = ({
  ingredients,
  activeIndex,
  layer1Ref,
  layer2Ref,
  layer3Ref,
  reducedMotion,
}) => {
  const renderLayer = (
    layerNum: 1 | 2 | 3,
    ref: React.RefObject<HTMLDivElement | null>,
    blurClass: string,
    visibilityClass: string
  ) => {
    const items = SLOTS.filter((s) => s.layer === layerNum);

    return (
      <div
        ref={ref}
        className={`pointer-events-none absolute inset-0 overflow-hidden ${visibilityClass} ${
          layerNum === 3 ? 'z-[8]' : 'z-[3]'
        }`}
        aria-hidden="true"
      >
        {items.map((slot) => {
          const type = ingredients[slot.id % ingredients.length] || 'saffron';
          const palette = PALETTE_SWATCHES[type] || PALETTE_SWATCHES.saffron;
          const offsetX = (((activeIndex * 19 + slot.id * 11) % 15) - 7) * 1.1;
          const offsetY = (((activeIndex * 13 + slot.id * 7) % 13) - 6) * 1.2;
          const rotShift = ((activeIndex * 37 + slot.id * 23) % 70) - 35;

          return (
            <div
              key={slot.id}
              className={`absolute rounded-full ${
                reducedMotion ? '' : 'transition-transform duration-700 ease-out'
              } ${blurClass}`}
              style={{
                left: `${slot.baseX}%`,
                top: `${slot.baseY}%`,
                width: `${slot.size}px`,
                height: `${slot.size}px`,
                transform: `translate3d(${offsetX}vw, ${offsetY}vh, 0) rotate(${
                  slot.baseRot + rotShift
                }deg)`,
                opacity: layerNum === 1 ? 0.55 : layerNum === 2 ? 0.68 : 0.5,
              }}
            >
              {/* Soft optical feathered photographic macro orb — zero hard cartoon outlines */}
              <div
                className="w-full h-full rounded-full overflow-hidden"
                style={{
                  background: `radial-gradient(circle at 38% 35%, ${palette.core}, ${palette.glow} 52%, transparent 74%)`,
                  maskImage:
                    'radial-gradient(circle, rgba(0,0,0,0.9) 18%, rgba(0,0,0,0.42) 52%, transparent 72%)',
                  WebkitMaskImage:
                    'radial-gradient(circle, rgba(0,0,0,0.9) 18%, rgba(0,0,0,0.42) 52%, transparent 72%)',
                }}
              >
                <img
                  src={palette.macro}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-150 opacity-75 saturate-110"
                  style={{ objectPosition: palette.pos }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {renderLayer(1, layer1Ref, 'blur-[5px]', 'block')}
      {renderLayer(2, layer2Ref, 'blur-[2.5px]', 'hidden md:block')}
      {renderLayer(3, layer3Ref, 'blur-[12px]', 'hidden md:block')}
    </>
  );
};
