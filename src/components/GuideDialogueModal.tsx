import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { GUIDE_CHARACTER } from '../data/guideQuestsConfig';
import { audio } from '../utils/audio';

export interface GuideDialoguePayload {
  id: string;
  badge?: string;
  title?: string;
  lines: string[];
  onComplete?: () => void;
}

interface GuideDialogueModalProps {
  payload: GuideDialoguePayload;
  onFinish: () => void;
}

export function GuideDialogueModal({ payload, onFinish }: GuideDialogueModalProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);

  const currentLine = payload.lines[lineIndex] ?? '';
  const isTyping = visibleChars < currentLine.length;

  // Reset line progression whenever a new dialogue payload opens
  useEffect(() => {
    setLineIndex(0);
    setVisibleChars(0);
  }, [payload.id]);

  // Ultra-snappy typing effect (~150 chars/sec via rAF so text feels crisp and never drags)
  useEffect(() => {
    if (visibleChars >= currentLine.length) return;
    let rafId = 0;
    let lastMs = performance.now();
    const charsPerSec = Math.max(90, 1000 / Math.max(5, GUIDE_CHARACTER.typingSpeedMs));
    let carry = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastMs) / 1000);
      lastMs = now;
      carry += dt * charsPerSec;
      const step = Math.floor(carry);
      if (step >= 1) {
        carry -= step;
        setVisibleChars((prev) => {
          const next = Math.min(currentLine.length, prev + step);
          return next;
        });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [currentLine, lineIndex, payload.id, visibleChars >= currentLine.length]);

  const handleNext = () => {
    audio.playUiTap();
    if (isTyping) {
      setVisibleChars(currentLine.length);
      return;
    }
    if (lineIndex + 1 < payload.lines.length) {
      setLineIndex((i) => i + 1);
      setVisibleChars(0);
    } else {
      onFinish();
    }
  };

  // Allow Enter / Space to advance cleanly without moving player
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const shownText = currentLine.slice(0, visibleChars);

  return (
    <div
      className="pointer-events-auto fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
      role="dialog"
      aria-live="polite"
      aria-label={`${GUIDE_CHARACTER.name} dialogue`}
    >
      <div
        onClick={() => {
          if (isTyping) setVisibleChars(currentLine.length);
        }}
        className="animate-pop-in flex w-full max-w-2xl cursor-pointer items-end gap-3.5 rounded-3xl border-2 p-4 text-[#fff6ed] shadow-2xl sm:gap-5 sm:p-5"
        style={{
          borderColor: GUIDE_CHARACTER.accentColor,
          background: 'linear-gradient(155deg, rgba(46, 30, 62, 0.96) 0%, rgba(28, 18, 42, 0.97) 100%)',
        }}
      >
        {/* Guide Portrait Avatar */}
        <div className="relative shrink-0">
          <div
            className="h-20 w-20 overflow-hidden rounded-full border-2 shadow-lg sm:h-24 sm:w-24"
            style={{ borderColor: GUIDE_CHARACTER.accentColor }}
          >
            <img
              src={GUIDE_CHARACTER.avatarUrl}
              alt={GUIDE_CHARACTER.name}
              className="h-full w-full object-cover"
              draggable={false}
            />
          </div>
          <span
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#231730] shadow"
            style={{ backgroundColor: GUIDE_CHARACTER.accentColor }}
          >
            {GUIDE_CHARACTER.role}
          </span>
        </div>

        {/* Name, Typing Text & Next Button */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-base font-bold text-[#ffd166] sm:text-lg">
              {GUIDE_CHARACTER.name}
            </span>
            {payload.badge && (
              <span className="rounded-full border border-[#ffd166]/45 bg-[#ffd166]/15 px-2 py-0.5 text-[10px] font-semibold text-[#ffd166]">
                {payload.badge}
              </span>
            )}
            {payload.title && (
              <span className="text-[11px] font-medium text-[#fbd2e1]/80">{payload.title}</span>
            )}
          </div>

          <p className="mt-1.5 min-h-[3.2rem] text-sm leading-relaxed text-[#fff6ed]/95 sm:min-h-[3.5rem] sm:text-[15px]">
            {shownText}
            {isTyping && (
              <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-[#ffd166] align-middle" />
            )}
          </p>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#fbd2e1]/60">
              {lineIndex + 1} / {payload.lines.length}
            </span>
            <button
              onClick={handleNext}
              className="flex cursor-pointer items-center gap-1 rounded-full px-4 py-1.5 text-xs font-bold text-[#231730] shadow-md transition hover:brightness-110 active:scale-95 sm:text-sm"
              style={{ backgroundColor: GUIDE_CHARACTER.accentColor }}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
