import { useCallback, useEffect, useRef, useState } from 'react';
import { SkipForward, Volume2, VolumeX, FastForward } from 'lucide-react';
import { HanumanIntroOverlay } from './HanumanIntroOverlay.tsx';
import { ParticleRoseBouquetAct } from './ParticleRoseBouquetAct.tsx';
import { CodeSakuraAct } from './CodeSakuraAct.tsx';

interface OpeningPreludeProps {
  onComplete: () => void;
}

type ActId = 'hanuman' | 'rose' | 'sakura';

const ACTS: Array<{ id: ActId; label: string }> = [
  { id: 'hanuman', label: 'Blessing' },
  { id: 'rose', label: '36 Roses' },
  { id: 'sakura', label: 'Code Sakura' },
];

export function OpeningPrelude({ onComplete }: OpeningPreludeProps) {
  const [act, setAct] = useState<ActId>('hanuman');
  const [muted, setMuted] = useState(false);
  const actRef = useRef<ActId>('hanuman');

  useEffect(() => {
    actRef.current = act;
  }, [act]);

  const advanceAct = useCallback(() => {
    if (actRef.current === 'hanuman') {
      actRef.current = 'rose';
      setAct('rose');
    } else if (actRef.current === 'rose') {
      actRef.current = 'sakura';
      setAct('sakura');
    } else {
      onComplete();
    }
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[100] bg-[#04030a]">
      {act === 'hanuman' && (
        <HanumanIntroOverlay onComplete={advanceAct} />
      )}
      {act === 'rose' && (
        <ParticleRoseBouquetAct muted={muted} onComplete={advanceAct} />
      )}
      {act === 'sakura' && (
        <CodeSakuraAct muted={muted} onComplete={onComplete} />
      )}

      {/* Unified subtle top navigation chrome for Acts 2 & 3 (Act 1 has its own sacred top bar) */}
      {act !== 'hanuman' && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[120] flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex cursor-pointer items-center gap-1.5 border border-white/25 bg-[#090612]/80 px-3 py-2 text-[10px] font-medium uppercase tracking-[0.18em] text-[#ffe9f2] transition hover:border-white/60"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-[#ff9cc6]" /> : <Volume2 className="h-3.5 w-3.5 text-[#ff9cc6]" />}
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={advanceAct}
              className="flex cursor-pointer items-center gap-1.5 border border-white/25 bg-[#090612]/80 px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.18em] text-[#ffe9f2] transition hover:border-white/65"
            >
              <span>{act === 'sakura' ? 'Enter Game' : 'Next'}</span>
              <SkipForward className="h-3.5 w-3.5 text-[#ff9cc6]" />
            </button>
            <button
              type="button"
              onClick={onComplete}
              className="flex cursor-pointer items-center gap-1.5 border border-[#ffb857]/40 bg-[#090612]/80 px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.18em] text-[#ffe2a8] transition hover:border-[#ffb857]/85"
            >
              <FastForward className="h-3.5 w-3.5 text-[#ffb857]" />
              <span className="hidden sm:inline">Skip All</span>
            </button>
          </div>
        </div>
      )}

      {/* Quiet Skip-All link anchored bottom-right during Act 1 so players can always jump straight in */}
      {act === 'hanuman' && (
        <button
          type="button"
          onClick={onComplete}
          className="fixed bottom-5 right-5 z-[120] cursor-pointer border border-[#ffb857]/30 bg-[#090616]/80 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#ffe2a8]/80 transition hover:border-[#ffb857]/80 hover:text-white sm:bottom-6 sm:right-8"
        >
          Skip All to Game
        </button>
      )}
    </div>
  );
}

export default OpeningPrelude;
