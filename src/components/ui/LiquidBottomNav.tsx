import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { NavTab } from '../../types/music';

export interface NavItemConfig {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface LiquidBottomNavProps {
  items: NavItemConfig[];
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
}

export const LiquidBottomNav: React.FC<LiquidBottomNavProps> = ({
  items,
  activeTab,
  onSelect,
}) => {
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeTab),
  );

  const prevIndexRef = useRef(activeIndex);
  const [transitionState, setTransitionState] = useState<{
    from: number;
    to: number;
    key: number;
    moving: boolean;
  }>({
    from: activeIndex,
    to: activeIndex,
    key: 0,
    moving: false,
  });

  useEffect(() => {
    if (prevIndexRef.current !== activeIndex) {
      const from = prevIndexRef.current;
      prevIndexRef.current = activeIndex;
      setTransitionState((prev) => ({
        from,
        to: activeIndex,
        key: prev.key + 1,
        moving: true,
      }));

      const timer = window.setTimeout(() => {
        setTransitionState((curr) => ({ ...curr, moving: false }));
      }, 360);
      return () => window.clearTimeout(timer);
    }
  }, [activeIndex]);

  const colPct = 100 / items.length;
  const fromPct = (transitionState.from + 0.5) * colPct;
  const toPct = (transitionState.to + 0.5) * colPct;
  const minPct = Math.min(fromPct, toPct);
  const spanPct = Math.abs(toPct - fromPct);
  const movingRight = transitionState.to >= transitionState.from;
  const activeCenterPct = (activeIndex + 0.5) * colPct;

  return (
    <nav
      aria-label="Bottom navigation"
      className="pointer-events-auto w-full max-w-md rounded-[32px] bg-[#0B071C]/92 backdrop-blur-2xl border border-[#D8B4FE]/22 shadow-[0_18px_48px_rgba(3,2,14,0.82),inset_0_1px_0_rgba(255,255,255,0.12)] px-3 pt-2.5 pb-2"
    >
      <div className="relative grid grid-cols-4 items-start">
        {/* Recessed Horizontal Connecting Rail */}
        <div
          aria-hidden="true"
          className="absolute top-[22px] -translate-y-1/2 h-[2.5px] rounded-full bg-white/[0.08] pointer-events-none"
          style={{
            left: `${colPct / 2}%`,
            right: `${colPct / 2}%`,
          }}
        />

        {/* Stretched Glowing Liquid Beam Trail on Tab Change */}
        {transitionState.key > 0 && spanPct > 0 && (
          <motion.div
            key={transitionState.key}
            aria-hidden="true"
            initial={{ left: `${fromPct}%`, width: '0%', opacity: 0.95 }}
            animate={{
              left: [`${fromPct}%`, `${minPct}%`, `${toPct}%`],
              width: ['0%', `${spanPct}%`, '0%'],
              opacity: [0.95, 1, 0],
            }}
            transition={{
              duration: 0.44,
              times: [0, 0.42, 1],
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute top-[22px] -translate-y-1/2 h-[6px] rounded-full pointer-events-none z-10"
            style={{
              background:
                'linear-gradient(90deg, #7C3AED 0%, #A855F7 50%, #E879F9 100%)',
              boxShadow: '0 0 18px rgba(168, 85, 247, 0.9)',
            }}
          />
        )}

        {/* Active Traveling Luminous Purple Orb */}
        <motion.div
          aria-hidden="true"
          animate={{
            left: `calc(${activeCenterPct}% - 22px)`,
            scaleX: transitionState.moving ? 1.24 : 1,
            scaleY: transitionState.moving ? 0.9 : 1,
          }}
          transition={{
            left: { type: 'spring', stiffness: 360, damping: 27, mass: 0.85 },
            scaleX: { duration: 0.22, ease: 'easeOut' },
            scaleY: { duration: 0.22, ease: 'easeOut' },
          }}
          className="absolute top-0 w-[44px] h-[44px] rounded-full pointer-events-none z-20 flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at 35% 28%, #D8B4FE 0%, #9333EA 46%, #5B21B6 100%)',
            boxShadow:
              '0 0 22px rgba(147, 51, 234, 0.82), inset 0 1px 1.5px rgba(255, 255, 255, 0.48)',
          }}
        >
          {/* Liquid Pinch Droplet Accent on Edge */}
          <span
            className={`absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 rounded-[2px] bg-[#7C3AED] transition-opacity duration-200 ${
              movingRight ? '-left-1' : '-right-1'
            } ${transitionState.moving ? 'opacity-95' : 'opacity-55'}`}
          />
        </motion.div>

        {/* Navigation Buttons */}
        {items.map((item, idx) => {
          const Icon = item.icon;
          const active = idx === activeIndex;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => onSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className="relative flex flex-col items-center justify-start gap-1 group rounded-2xl"
            >
              {/* Dark Recessed Circular Well */}
              <div className="relative w-[44px] h-[44px] rounded-full flex items-center justify-center bg-[#060410]/85 border border-white/[0.06] shadow-[inset_0_2px_6px_rgba(0,0,0,0.8)]">
                <motion.span
                  animate={{
                    scale: active ? 1.12 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className={`relative z-30 flex items-center justify-center transition-colors duration-200 ${
                    active ? 'text-white' : 'text-[#C4B5FD]/65 group-hover:text-white'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </motion.span>
              </div>

              <span
                className={`text-[10px] font-medium leading-none tracking-tight transition-colors duration-200 ${
                  active ? 'text-white' : 'text-[#C4B5FD]/65 group-hover:text-[#E9D5FF]'
                }`}
              >
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
