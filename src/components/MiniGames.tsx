import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, Star, X } from 'lucide-react';
import { PersonalContent } from '../types/game';
import { audio } from '../utils/audio';

function ModalFrame({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ background: 'rgba(20, 11, 30, 0.8)' }}
    >
      <div
        className="animate-pop-in flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-[#f5b951]/60 text-[#fff6ed] shadow-2xl"
        style={{ background: '#2b1a3d' }}
      >
        <div className="flex items-center justify-between border-b border-[#fff6ed]/15 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#ffd166]">{title}</h2>
            {subtitle && <p className="text-xs text-[#fbd2e1]/85">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#fff6ed]/25 hover:border-[#ffd166]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="jeetu-scroll overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

// ===== 1. MEMORY MATCH =====
export function MemoryMatchModal({
  onWin,
  onClose,
}: {
  onWin: () => void;
  onClose: () => void;
}) {
  const symbols = ['🌸', '⭐', '🐰', '🌙', '☕', '🎂'];
  const deck = useMemo(() => {
    const arr = [...symbols, ...symbols].map((icon, i) => ({ id: i, icon }));
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, []);

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);

  const handleFlip = (idx: number) => {
    if (locked || flipped.includes(idx) || matched.includes(deck[idx].icon)) return;
    audio.playUiTap();
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      setLocked(true);
      const [a, b] = next;
      if (deck[a].icon === deck[b].icon) {
        window.setTimeout(() => {
          audio.playCollect();
          const newMatched = [...matched, deck[a].icon];
          setMatched(newMatched);
          setFlipped([]);
          setLocked(false);
          if (newMatched.length === symbols.length) {
            audio.playStarFanfare();
          }
        }, 380);
      } else {
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  const won = matched.length === symbols.length;

  return (
    <ModalFrame
      title="Memory Match"
      subtitle="Flip pairs softly at your own pace — match all 6 keepsake icons!"
      onClose={onClose}
    >
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {deck.map((card, i) => {
          const shown = flipped.includes(i) || matched.includes(card.icon);
          const isMatched = matched.includes(card.icon);
          return (
            <button
              key={card.id}
              onClick={() => handleFlip(i)}
              className={`flex aspect-square cursor-pointer items-center justify-center rounded-2xl border-2 text-2xl shadow-md transition-transform sm:text-3xl ${
                isMatched
                  ? 'scale-95 border-[#ffd166] bg-[#5a3b75]'
                  : shown
                  ? 'border-[#f28bb2] bg-[#fff4ec]'
                  : 'border-[#fff6ed]/20 bg-[#3e2658] hover:border-[#f5b951]'
              }`}
            >
              {shown ? card.icon : <Sparkles className="h-5 w-5 text-[#ffd166]/60" />}
            </button>
          );
        })}
      </div>
      {won && (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-[#ffd166]/60 bg-[#3d2556] p-4 text-center">
          <div className="flex items-center gap-2 font-display text-lg font-bold text-[#ffd166]">
            <Star className="h-5 w-5 fill-[#ffd166]" /> All Pairs Restored!
          </div>
          <button
            onClick={onWin}
            className="cursor-pointer rounded-full bg-[#e36da1] px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-[#d5558e]"
          >
            Claim Memory Star Reward
          </button>
        </div>
      )}
    </ModalFrame>
  );
}

// ===== 2. FRIENDSHIP QUIZ =====
export function FriendshipQuizModal({
  content,
  onWin,
  onClose,
}: {
  content: PersonalContent;
  onWin: () => void;
  onClose: () => void;
}) {
  const qs = content.quizQuestions;
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const q = qs[idx];

  const choose = (optIdx: number) => {
    if (feedback) return;
    audio.playCollect();
    setFeedback(optIdx === q.correctIndex ? `✨ ${q.warmReply}` : `💛 No wrong answers in Giggle Village! ${q.warmReply}`);
  };

  const next = () => {
    setFeedback(null);
    if (idx + 1 >= qs.length) {
      audio.playStarFanfare();
      setDone(true);
    } else {
      setIdx(idx + 1);
    }
  };

  return (
    <ModalFrame
      title="Friendship Quiz"
      subtitle="Zero harsh penalties — customize all questions in Personalize!"
      onClose={onClose}
    >
      {done ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <CheckCircle2 className="h-12 w-12 text-[#ffd166]" />
          <h3 className="font-display text-2xl font-bold text-[#ffd166]">Quiz Complete!</h3>
          <p className="max-w-sm text-sm text-[#fff6ed]/85">
            The Giggle Village crowd erupts into delighted applause and confetti.
          </p>
          <button
            onClick={onWin}
            className="mt-2 cursor-pointer rounded-full bg-[#e36da1] px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-[#d5558e]"
          >
            Claim Reward
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-xs font-bold uppercase tracking-widest text-[#fbd2e1]">
            Question {idx + 1} of {qs.length}
          </div>
          <h3 className="font-display text-lg font-bold text-[#fff6ed] sm:text-xl">{q.question}</h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {q.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => choose(i)}
                className={`cursor-pointer rounded-2xl border p-3.5 text-left text-sm font-medium transition ${
                  feedback
                    ? i === q.correctIndex
                      ? 'border-[#ffd166] bg-[#5a3b75] text-[#ffd166]'
                      : 'border-[#fff6ed]/10 bg-[#36204c]/60 text-[#fff6ed]/60'
                    : 'border-[#fff6ed]/25 bg-[#3b2354] text-[#fff6ed] hover:border-[#f28bb2]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          {feedback && (
            <div className="animate-pop-in flex flex-col gap-3 rounded-2xl border border-[#ffd166]/45 bg-[#3a2252] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[#fff6ed]">{feedback}</p>
              <button
                onClick={next}
                className="shrink-0 cursor-pointer rounded-full bg-[#e36da1] px-5 py-2 text-xs font-bold text-white hover:bg-[#d5558e]"
              >
                {idx + 1 >= qs.length ? 'Finish Quiz' : 'Next'}
              </button>
            </div>
          )}
        </div>
      )}
    </ModalFrame>
  );
}

// ===== 3. RELAXED BALLOON POP =====
export function BalloonPopModal({
  onWin,
  onClose,
}: {
  onWin: () => void;
  onClose: () => void;
}) {
  const palette = ['#f28bb2', '#ffd166', '#c7a9f2', '#7eb896', '#7fdfff'];
  const [popped, setPopped] = useState<number[]>([]);
  const target = 10;

  const balloons = useMemo(
    () =>
      Array.from({ length: target }, (_, i) => ({
        id: i,
        left: 10 + (i % 5) * 19,
        top: 16 + Math.floor(i / 5) * 42 + (i % 2) * 8,
        color: palette[i % palette.length],
        note: ['Laugh!', 'Cake!', 'Sparkle!', 'Yay!', 'Wishes!', 'Hugs!', 'Magic!', 'Joy!', 'Party!', '22!'][i],
      })),
    []
  );

  const pop = (id: number) => {
    if (popped.includes(id)) return;
    audio.playBalloonPop();
    const next = [...popped, id];
    setPopped(next);
    if (next.length === target) audio.playStarFanfare();
  };

  const won = popped.length === target;

  return (
    <ModalFrame
      title="Balloon Pop Carnival"
      subtitle={`Pop all ${target} pastel balloons — relaxed mode, no timer! (${popped.length}/${target})`}
      onClose={onClose}
    >
      <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-[#fff6ed]/15 bg-gradient-to-b from-[#49326b] to-[#2d1c42]">
        {balloons.map((b) => {
          const isPopped = popped.includes(b.id);
          return (
            <button
              key={b.id}
              onClick={() => pop(b.id)}
              disabled={isPopped}
              className={`absolute flex h-16 w-14 cursor-pointer flex-col items-center justify-center rounded-full text-xs font-bold text-[#231730] shadow-xl transition-all duration-200 ${
                isPopped ? 'scale-150 opacity-0 pointer-events-none' : 'animate-float-gentle hover:scale-110'
              }`}
              style={{
                left: `${b.left}%`,
                top: `${b.top}%`,
                backgroundColor: b.color,
                animationDelay: `${b.id * 0.2}s`,
              }}
            >
              <span>{b.note}</span>
            </button>
          );
        })}
        {won && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#231730]/80 p-4 text-center">
            <h3 className="font-display text-2xl font-bold text-[#ffd166]">Pop-tastic!</h3>
            <p className="text-sm text-[#fff6ed]">Every single carnival balloon popped with joy.</p>
            <button
              onClick={onWin}
              className="cursor-pointer rounded-full bg-[#e36da1] px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-[#d5558e]"
            >
              Claim Reward
            </button>
          </div>
        )}
      </div>
    </ModalFrame>
  );
}

// ===== 4. SCRATCH-TO-REVEAL KEEPSAKE =====
export function ScratchCardModal({
  message,
  onRevealed,
  onClose,
}: {
  message: string;
  onRevealed: () => void;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, '#c7a9f2');
    grad.addColorStop(0.5, '#f28bb2');
    grad.addColorStop(1, '#f5b951');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(35,23,48,0.65)';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scratch gently with mouse or finger ✨', c.width / 2, c.height / 2);
  }, []);

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();

    // Sample reveal percentage cheaply
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let cleared = 0;
    const step = 32;
    let total = 0;
    for (let i = 3; i < data.length; i += 4 * step) {
      total++;
      if (data[i] < 128) cleared++;
    }
    const nextPct = Math.round((cleared / total) * 100);
    setPct(nextPct);
    if (nextPct >= 45 && pct < 45) {
      audio.playCollect();
      onRevealed();
    }
  };

  return (
    <ModalFrame
      title="Scratch-to-Reveal Keepsake"
      subtitle="Brush away the shimmer foil to unveil a hidden birthday note"
      onClose={onClose}
    >
      <div className="relative mx-auto h-52 w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#ffd166] bg-[#fff5eb] shadow-inner">
        <div className="flex h-full flex-col items-center justify-center p-6 text-center text-[#38224b]">
          <Sparkles className="mb-2 h-6 w-6 text-[#e36da1]" />
          <p className="font-display text-base font-bold sm:text-lg">{message}</p>
        </div>
        <canvas
          ref={canvasRef}
          width={480}
          height={220}
          className="absolute inset-0 h-full w-full cursor-pointer touch-none"
          style={{ opacity: pct >= 70 ? 0 : 1, transition: 'opacity 0.4s ease' }}
          onPointerDown={(e) => {
            drawing.current = true;
            scratch(e);
          }}
          onPointerMove={(e) => {
            if (drawing.current) scratch(e);
          }}
          onPointerUp={() => {
            drawing.current = false;
          }}
        />
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-[#fbd2e1]">
        <span>Revealed: {pct}%</span>
        <button
          onClick={() => {
            setPct(100);
            audio.playCollect();
            onRevealed();
          }}
          className="cursor-pointer rounded-full border border-[#fff6ed]/25 px-3 py-1 text-[#fff6ed] hover:border-[#ffd166]"
        >
          Reveal All
        </button>
      </div>
    </ModalFrame>
  );
}

// ===== 5. GENTLE SEQUENCE / PATTERN PUZZLE =====
export function GentlePuzzleModal({
  title,
  subtitle,
  prompt,
  items,
  targetOrder,
  rewardLabel,
  onWin,
  onClose,
}: {
  title: string;
  subtitle: string;
  prompt: string;
  items: Array<{ id: string; label: string; icon: string }>;
  targetOrder: string[];
  rewardLabel: string;
  onWin: () => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [hint, setHint] = useState<string | null>(null);

  const handlePick = (id: string) => {
    if (picked.includes(id)) return;
    audio.playUiTap();
    const next = [...picked, id];
    const expect = targetOrder[picked.length];
    if (id !== expect) {
      setHint('Almost! Let’s try the gentle sequence again: ' + targetOrder.map((tid) => items.find((i) => i.id === tid)?.label).join(' → '));
      setPicked([]);
      return;
    }
    setHint(null);
    setPicked(next);
    if (next.length === targetOrder.length) {
      audio.playStarFanfare();
    }
  };

  const solved = picked.length === targetOrder.length;

  return (
    <ModalFrame title={title} subtitle={subtitle} onClose={onClose}>
      <p className="mb-4 text-sm text-[#fff6ed]/90">{prompt}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((it) => {
          const idx = picked.indexOf(it.id);
          return (
            <button
              key={it.id}
              onClick={() => handlePick(it.id)}
              className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 p-4 transition ${
                idx >= 0
                  ? 'border-[#ffd166] bg-[#573975]'
                  : 'border-[#fff6ed]/20 bg-[#3a2352] hover:border-[#f28bb2]'
              }`}
            >
              <span className="text-2xl">{it.icon}</span>
              <span className="text-xs font-bold">{it.label}</span>
              {idx >= 0 && (
                <span className="rounded-full bg-[#ffd166] px-2 py-0.5 text-[10px] font-bold text-[#231730]">
                  #{idx + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {hint && <p className="mt-4 rounded-xl bg-[#3d2556] p-3 text-xs text-[#ffd166]">{hint}</p>}
      {solved && (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-[#ffd166]/60 bg-[#3d2556] p-4 text-center">
          <div className="font-display text-lg font-bold text-[#ffd166]">✨ Harmony Restored!</div>
          <button
            onClick={onWin}
            className="cursor-pointer rounded-full bg-[#e36da1] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#d5558e]"
          >
            {rewardLabel}
          </button>
        </div>
      )}
    </ModalFrame>
  );
}
