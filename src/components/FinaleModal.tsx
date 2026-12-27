import { useState } from 'react';
import { Flame, Sparkles, Star, X } from 'lucide-react';
import { PersonalContent, SaveData } from '../types/game';
import { audio } from '../utils/audio';

interface FinaleModalProps {
  save: SaveData;
  content: PersonalContent;
  onLightCandle: (count: number) => void;
  onSelectWish: (wish: string) => void;
  onClaimCelebration: () => void;
  onFireworks: () => void;
  onClose: () => void;
}

export function FinaleModal({
  save,
  content,
  onLightCandle,
  onSelectWish,
  onClaimCelebration,
  onFireworks,
  onClose,
}: FinaleModalProps) {
  const [showOneLastThing, setShowOneLastThing] = useState(false);

  const wishes = [
    'Peaceful mornings & bold adventures',
    'Endless laughter with favorite people',
    'Big dreams turning quietly real at 22',
    'Good health, cozy vibes & great cake',
  ];

  const allLit = save.litCandles >= 22;

  const lightNext = () => {
    if (allLit) return;
    audio.playCandle();
    const next = Math.min(22, save.litCandles + 1);
    onLightCandle(next);
    if (next === 22) {
      audio.playStarFanfare();
      onFireworks();
      onClaimCelebration();
    }
  };

  const lightAll = () => {
    audio.playStarFanfare();
    onLightCandle(22);
    onFireworks();
    onClaimCelebration();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ background: 'rgba(18, 10, 28, 0.85)' }}
    >
      <div
        className="animate-pop-in flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-[#ffd166] text-[#fff6ed] shadow-2xl"
        style={{ background: 'linear-gradient(165deg, #321d4a 0%, #231433 100%)' }}
      >
        <div className="flex items-center justify-between border-b border-[#ffd166]/25 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#ffd166] sm:text-2xl">
              Happy {content.turningAge}nd Birthday, {content.recipientName}!
            </h2>
            <p className="text-xs text-[#fbd2e1]">Seven Star Court · 22 Birthday Candles Finale</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#fff6ed]/25 hover:border-[#ffd166]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="jeetu-scroll space-y-5 overflow-y-auto p-5">
          {/* Wish Picker */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-widest text-[#fbd2e1]">
              Step 1 · Choose a Wish for Age 22
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {wishes.map((w) => (
                <button
                  key={w}
                  onClick={() => {
                    audio.playUiTap();
                    onSelectWish(w);
                  }}
                  className={`cursor-pointer rounded-xl border p-3 text-left text-xs font-semibold transition ${
                    save.chosenWish === w
                      ? 'border-[#ffd166] bg-[#5a3b75] text-[#ffd166]'
                      : 'border-[#fff6ed]/15 bg-[#38224f] text-[#fff6ed] hover:border-[#f28bb2]'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* 22 Interactive Candles */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-[#fbd2e1]">
                Step 2 · Light All 22 Candles ({save.litCandles}/22)
              </span>
              {!allLit && (
                <div className="flex gap-2">
                  <button
                    onClick={lightNext}
                    className="cursor-pointer rounded-full bg-[#e36da1] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#d5558e]"
                  >
                    Light Next Candle
                  </button>
                  <button
                    onClick={lightAll}
                    className="cursor-pointer rounded-full border border-[#ffd166] px-3.5 py-1.5 text-xs font-bold text-[#ffd166] hover:bg-[#ffd166]/15"
                  >
                    Light All 22 ✨
                  </button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-11 gap-1.5 rounded-2xl border border-[#ffd166]/30 bg-[#261638] p-3">
              {Array.from({ length: 22 }, (_, i) => {
                const lit = i < save.litCandles;
                return (
                  <button
                    key={i}
                    onClick={lightNext}
                    className={`flex flex-col items-center rounded-lg py-1.5 transition ${
                      lit ? 'bg-[#ffd166]/20' : 'bg-[#3a2352] hover:bg-[#492c68]'
                    }`}
                    title={`Candle ${i + 1}`}
                  >
                    <Flame className={`h-4 w-4 ${lit ? 'fill-[#ffd166] text-[#ff9f43]' : 'text-[#fff6ed]/25'}`} />
                    <span className="font-mono text-[9px] text-[#fff6ed]/80">{i + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Revealed Final Letter & Closing Button */}
          {allLit && (
            <div className="animate-pop-in space-y-4 rounded-3xl border-2 border-[#ffd166]/70 bg-[#fff5eb] p-6 text-[#38224b] shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-lg font-bold text-[#b04b7a]">
                  <Star className="h-5 w-5 fill-[#f5b951] text-[#f5b951]" />
                  <span>Celebration Star Earned!</span>
                </div>
                <button
                  onClick={onFireworks}
                  className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#38224b] px-4 py-1.5 text-xs font-bold text-[#ffd166] hover:opacity-90"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Launch Fireworks
                </button>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#4f3363] sm:text-base">
                {content.finalLetter}
              </p>
              {!showOneLastThing ? (
                <button
                  onClick={() => {
                    audio.playGiftOpen();
                    setShowOneLastThing(true);
                  }}
                  className="cursor-pointer rounded-full bg-[#e36da1] px-6 py-2.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#d5558e]"
                >
                  {content.closingNoteTitle}
                </button>
              ) : (
                <div className="animate-pop-in rounded-2xl border border-[#e36da1]/40 bg-[#fbd2e1]/35 p-4 text-sm font-semibold leading-relaxed text-[#38224b]">
                  {content.closingNoteBody}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
