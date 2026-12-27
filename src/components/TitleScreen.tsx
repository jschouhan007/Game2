import { useEffect, useState } from 'react';
import { Gift, Sparkles, Play, Volume2, VolumeX } from 'lucide-react';
import { PersonalContent } from '../types/game';
import { getBirthdayCountdown } from '../utils/storage';
import { audio } from '../utils/audio';

interface TitleScreenProps {
  content: PersonalContent;
  seenIntro: boolean;
  muted: boolean;
  hasProgress: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onOpenGiftLetter: () => void;
}

export function TitleScreen({
  content,
  seenIntro,
  muted,
  hasProgress,
  onToggleMute,
  onStart,
  onOpenGiftLetter,
}: TitleScreenProps) {
  const [countdown, setCountdown] = useState(() => getBirthdayCountdown(content.birthdayDateIso));
  const [giftStage, setGiftStage] = useState<'closed' | 'opening' | 'letter'>(seenIntro ? 'closed' : 'closed');
  const [confettiPieces, setConfettiPieces] = useState<Array<{ id: number; left: number; color: string; delay: number; rot: number }>>([]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setCountdown(getBirthdayCountdown(content.birthdayDateIso));
    }, 1000);
    return () => window.clearInterval(t);
  }, [content.birthdayDateIso]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (giftStage === 'closed') {
          if (seenIntro || hasProgress) onStart();
          else handleOpenGift();
        } else if (giftStage === 'letter') {
          onStart();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleOpenGift = () => {
    audio.unlock();
    audio.playGiftOpen();
    setGiftStage('opening');
    setConfettiPieces(
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: 20 + Math.random() * 60,
        color: ['#f28bb2', '#ffd166', '#c7a9f2', '#fff6ed', '#7eb896'][i % 5],
        delay: Math.random() * 0.25,
        rot: Math.random() * 360,
      }))
    );
    window.setTimeout(() => {
      setGiftStage('letter');
      onOpenGiftLetter();
    }, 520);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-8">
      {/* Top Bar: Countdown + Sound Toggle */}
      <div className="flex items-start justify-between gap-3">
        <div
          className="pointer-events-auto rounded-2xl border border-[#f5b951]/40 px-4 py-2 text-[#fff6ed] shadow-xl"
          style={{ background: 'rgba(35, 23, 48, 0.86)' }}
        >
          {countdown.passed ? (
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#ffd166] sm:text-sm">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>Happy {content.turningAge}nd Birthday, {content.recipientName}!</span>
            </div>
          ) : (
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#fbd2e1]">
                Countdown to 8 February 2027 · Turning {content.turningAge}
              </span>
              <div className="mt-0.5 flex items-baseline gap-2.5 font-mono text-sm font-bold tabular-nums text-[#ffd166] sm:text-base">
                <span>{countdown.days}d</span>
                <span>{String(countdown.hours).padStart(2, '0')}h</span>
                <span>{String(countdown.minutes).padStart(2, '0')}m</span>
                <span>{String(countdown.seconds).padStart(2, '0')}s</span>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            audio.unlock();
            onToggleMute();
          }}
          className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#fff6ed]/25 text-[#fff6ed] shadow-lg transition hover:border-[#f5b951] hover:text-[#ffd166]"
          style={{ background: 'rgba(35, 23, 48, 0.86)' }}
          aria-label="Toggle Sound"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Confetti Burst */}
      {confettiPieces.length > 0 && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {confettiPieces.map((c) => (
            <span
              key={c.id}
              className="absolute top-1/2 h-2.5 w-2.5 rounded-sm transition-all duration-1000 ease-out"
              style={{
                left: `${c.left}%`,
                backgroundColor: c.color,
                transform: `translateY(${giftStage === 'letter' ? '-220px' : '-20px'}) rotate(${c.rot}deg)`,
                opacity: giftStage === 'letter' ? 0 : 1,
                transitionDelay: `${c.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Center Letter Modal when Gift Opens */}
      {giftStage === 'letter' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4" style={{ background: 'rgba(20, 11, 30, 0.62)' }}>
          <div
            className="animate-pop-in relative w-full max-w-lg rounded-3xl border-2 border-[#f5b951]/60 p-6 text-[#38224b] shadow-2xl sm:p-8"
            style={{ background: 'linear-gradient(160deg, #fff8f0 0%, #f7e6dc 100%)' }}
          >
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#a64b79]">
              <Sparkles className="h-4 w-4" />
              <span>A Secret Invitation</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#38224b] sm:text-3xl">
              For {content.recipientName} ✨
            </h2>
            <p className="jeetu-scroll mt-4 max-h-52 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-[#4f3363] sm:text-base">
              {content.invitationLetter}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                onClick={() => setGiftStage('closed')}
                className="cursor-pointer rounded-full border border-[#38224b]/20 px-5 py-2.5 text-sm font-semibold text-[#38224b] transition hover:bg-[#38224b]/10"
              >
                Back
              </button>
              <button
                onClick={() => {
                  audio.unlock();
                  audio.playUiTap();
                  onStart();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-full bg-[#e36da1] px-6 py-2.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#d5558e]"
              >
                <Play className="h-4 w-4 fill-current" />
                Step into Welcome Garden
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Title Lockup & Primary CTA over the calm lower-left/center sky */}
      <div className="flex flex-col items-center gap-4 pb-2 text-center">
        {/* Bespoke SVG Storybook Crest */}
        <svg viewBox="0 0 420 96" className="h-20 w-auto drop-shadow-[0_6px_18px_rgba(35,23,48,0.65)] sm:h-24" aria-label="JEETU: The Little World of Wonders">
          <defs>
            <linearGradient id="jeetuGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff7e2" />
              <stop offset="55%" stopColor="#ffd166" />
              <stop offset="100%" stopColor="#f28bb2" />
            </linearGradient>
          </defs>
          <path d="M56 36 L60 46 L70 50 L60 54 L56 64 L52 54 L42 50 L52 46 Z" fill="#ffd166" opacity="0.95" />
          <path d="M364 28 L367 36 L375 39 L367 42 L364 50 L361 42 L353 39 L361 36 Z" fill="#f28bb2" opacity="0.95" />
          <text
            x="210"
            y="54"
            textAnchor="middle"
            fontFamily="Fraunces, Georgia, serif"
            fontWeight="700"
            fontSize="54"
            letterSpacing="4"
            fill="url(#jeetuGold)"
            stroke="#231730"
            strokeWidth="2.5"
            paintOrder="stroke"
          >
            JEETU
          </text>
          <text
            x="210"
            y="81"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="600"
            fontSize="13.5"
            letterSpacing="4.2"
            fill="#fff6ed"
            stroke="#231730"
            strokeWidth="1.2"
            paintOrder="stroke"
          >
            THE LITTLE WORLD OF WONDERS
          </text>
        </svg>

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
          {!hasProgress && !seenIntro ? (
            <button
              onClick={handleOpenGift}
              className="animate-float-gentle flex cursor-pointer items-center gap-2.5 rounded-full border-2 border-[#ffd166] bg-[#e36da1] px-7 py-3.5 text-base font-bold text-white shadow-[0_12px_30px_rgba(35,23,48,0.45)] transition hover:scale-105 hover:bg-[#d5558e]"
            >
              <Gift className="h-5 w-5" />
              Untie Your Birthday Gift
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  audio.unlock();
                  audio.playUiTap();
                  onStart();
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-full border-2 border-[#ffd166] bg-[#e36da1] px-8 py-3.5 text-base font-bold text-white shadow-[0_12px_30px_rgba(35,23,48,0.45)] transition hover:scale-105 hover:bg-[#d5558e]"
              >
                <Play className="h-5 w-5 fill-current" />
                {hasProgress ? 'Continue Adventure' : 'Enter Welcome Garden'}
              </button>
              <button
                onClick={handleOpenGift}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-[#fff6ed]/35 px-5 py-3.5 text-sm font-semibold text-[#fff6ed] shadow-lg transition hover:border-[#ffd166]"
                style={{ background: 'rgba(35, 23, 48, 0.86)' }}
              >
                <Gift className="h-4 w-4 text-[#ffd166]" />
                Replay Letter
              </button>
            </>
          )}
        </div>

        <p
          className="rounded-full px-4 py-1 text-[11px] font-medium tracking-wide text-[#fff6ed]/90"
          style={{ background: 'rgba(35, 23, 48, 0.68)' }}
        >
          WASD / Arrows Move · Shift Run · Drag Camera · E / Space Interact · Esc Pause
        </p>
      </div>
    </div>
  );
}
