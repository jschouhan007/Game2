import { ArrowRight } from 'lucide-react';
import { ObjectiveScreenState } from '../game/level1Quest';

interface ObjectiveArrowProps {
  state: ObjectiveScreenState | null;
}

export function ObjectiveArrow({ state }: ObjectiveArrowProps) {
  if (!state || !state.active) return null;

  return (
    <div
      className="pointer-events-none fixed left-0 top-0 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 transition-opacity duration-200"
      style={{
        transform: `translate(${state.x}px, ${state.y - (state.onScreen ? 26 : 0)}px) translate(-50%, -50%)`,
      }}
      aria-hidden="true"
    >
      <div
        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#fff6ed] bg-[#f5b951] text-[#231730] shadow-lg"
        style={{
          transform: `rotate(${state.angleDeg}deg)`,
          boxShadow: '0 0 14px rgba(245, 185, 81, 0.72)',
        }}
      >
        <ArrowRight className="h-4 w-4 stroke-[3]" />
      </div>
      <div
        className="whitespace-nowrap rounded-full border border-[#f5b951]/60 px-2 py-0.5 font-mono text-[10px] font-bold text-[#ffd166] shadow"
        style={{ background: 'rgba(24, 16, 36, 0.84)' }}
      >
        {state.distance}m · {state.label}
      </div>
    </div>
  );
}
