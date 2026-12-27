import React, { useRef, useState } from 'react';
import {
  BIRTHDAY_FINALE_CONFIG,
  FinaleGuestConfig,
  FinaleMuseumExhibit,
  formatFinaleText,
} from '../data/birthdayFinaleConfig';
import { birthdayAudio } from '../utils/birthdayAudio';

export type FinalePhase =
  | 'arrival_walk'
  | 'surprise'
  | 'invite'
  | 'song'
  | 'blow'
  | 'swipe'
  | 'celebrate';

interface Props {
  phase: FinalePhase;
  surpriseFlash: boolean;
  activeGuest: FinaleGuestConfig | null;
  giftsOpen: boolean;
  nearbyExhibit: FinaleMuseumExhibit | null;
  inspectExhibit: FinaleMuseumExhibit | null;
  muted: boolean;
  onToggleMute: () => void;
  onWalkThroughTrigger: () => void;
  onReadyToBlow: () => void;
  onBlowCandles: () => void;
  onSwipeCutCake: () => void;
  onCloseGuest: () => void;
  onCloseGifts: () => void;
  onInspectExhibit: (exhibit: FinaleMuseumExhibit | null) => void;
  onOpenLetter: () => void;
  onGoToMuseum: () => void;
  onGoToMeadow: () => void;
  onReplay: () => void;
}

export const FinaleCelebrationOverlay: React.FC<Props> = ({
  phase,
  surpriseFlash,
  activeGuest,
  giftsOpen,
  nearbyExhibit,
  inspectExhibit,
  muted,
  onToggleMute,
  onWalkThroughTrigger,
  onReadyToBlow,
  onBlowCandles,
  onSwipeCutCake,
  onCloseGuest,
  onCloseGifts,
  onInspectExhibit,
  onOpenLetter,
  onGoToMuseum,
  onGoToMeadow,
  onReplay,
}) => {
  const [swipePct, setSwipePct] = useState(0);
  const [playingVoice, setPlayingVoice] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateSwipe = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    setSwipePct(pct);
    if (pct >= 0.72) {
      draggingRef.current = false;
      setSwipePct(1);
      onSwipeCutCake();
      window.setTimeout(() => setSwipePct(0), 250);
    }
  };

  const handleToggleVoice = (guest: FinaleGuestConfig) => {
    if (playingVoice) {
      birthdayAudio.stopVoiceNote();
      setPlayingVoice(false);
      return;
    }
    setPlayingVoice(true);
    birthdayAudio.playVoiceNote(guest.voiceNoteUrl);
    if (!guest.voiceNoteUrl) {
      window.setTimeout(() => setPlayingVoice(false), 1200);
    }
  };

  const handleCloseGuestCard = () => {
    birthdayAudio.stopVoiceNote();
    setPlayingVoice(false);
    onCloseGuest();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Bar: Banner + Museum/Party Quick Links + Audio + Replay */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2">
        <div className="rounded-full border border-[#f5b951]/50 bg-[#2a1938]/85 px-4 py-1.5 text-xs font-bold tracking-wide text-[#ffe8b6] shadow-lg backdrop-blur-md">
          ✦ {formatFinaleText(BIRTHDAY_FINALE_CONFIG.bannerText)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={nearbyExhibit ? onGoToMeadow : onGoToMuseum}
            className="cursor-pointer rounded-full border border-[#ffd166]/65 bg-gradient-to-r from-[#5a3275] to-[#3a224d] px-3.5 py-1.5 text-xs font-bold text-[#ffeab5] shadow-lg backdrop-blur-md transition hover:scale-105"
          >
            {nearbyExhibit ? '🎂 Birthday Party' : '🏛 Memory Museum →'}
          </button>
          {phase === 'celebrate' && (
            <button
              onClick={onOpenLetter}
              className="cursor-pointer rounded-full border border-[#ffd166]/55 bg-[#3a224d]/88 px-3.5 py-1.5 text-xs font-bold text-[#ffe5a3] shadow-lg backdrop-blur-md transition hover:bg-[#4e2f66]"
            >
              💌 Letter
            </button>
          )}
          <button
            onClick={onReplay}
            className="cursor-pointer rounded-full border border-[#ff96c8]/50 bg-[#3a224d]/85 px-3.5 py-1.5 text-xs font-bold text-[#ffd6e8] shadow-lg backdrop-blur-md transition hover:bg-[#4e2f66]"
          >
            ↻ Replay
          </button>
          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="cursor-pointer rounded-full border border-white/25 bg-[#261733]/85 px-3 py-1.5 text-xs font-semibold text-[#f3e8ff] shadow-lg backdrop-blur-md transition hover:bg-[#3a254d]"
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>

      {/* Full-Width "SURPRISE!" Burst */}
      {surpriseFlash && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
          <div className="animate-bounce rounded-3xl border-2 border-[#ffd166] bg-[#361d4a]/90 px-10 py-6 text-center shadow-[0_0_60px_rgba(255,209,102,0.55)] backdrop-blur-md">
            <div className="font-display text-4xl font-extrabold tracking-wider text-[#ffd166] sm:text-6xl">
              {BIRTHDAY_FINALE_CONFIG.surpriseWord}
            </div>
            <div className="mt-1 text-sm font-semibold text-[#ffe0ec] sm:text-base">
              {formatFinaleText(BIRTHDAY_FINALE_CONFIG.bannerText)} 🎉
            </div>
          </div>
        </div>
      )}

      {/* Bottom Interactive Prompt Zone */}
      <div className="pointer-events-none mb-24 flex flex-col items-center sm:mb-4">
        {/* Museum Floating Portrait Proximity Plaque (shows live playing track!) */}
        {nearbyExhibit && !inspectExhibit && !activeGuest && !giftsOpen && (
          <div className="pointer-events-auto flex items-center gap-3.5 rounded-2xl border border-[#ffd166]/65 bg-[#291738]/92 px-4 py-2.5 text-[#fff6ed] shadow-2xl backdrop-blur-md">
            <img
              src={nearbyExhibit.photoUrl}
              alt={nearbyExhibit.title}
              className="h-12 w-10 shrink-0 rounded-lg border border-[#ffd166]/60 object-cover"
            />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold text-[#fff4e6]">
                {nearbyExhibit.title}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#ffd166]">
                <span className="inline-flex h-2.5 items-end gap-0.5">
                  <span className="h-2 w-0.5 animate-pulse rounded-full bg-[#ffd166]" />
                  <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-[#ff96c8]" />
                  <span className="h-1.5 w-0.5 animate-pulse rounded-full bg-[#ffd166]" />
                </span>
                <span>{nearbyExhibit.musicTitle}</span>
              </div>
            </div>
            <button
              onClick={() => onInspectExhibit(nearbyExhibit)}
              className="cursor-pointer rounded-full bg-[#e36da1] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#f07caf]"
            >
              View
            </button>
          </div>
        )}

        {!nearbyExhibit && phase === 'arrival_walk' && (
          <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl border border-[#f5b951]/40 bg-[#251633]/84 px-5 py-3 text-center text-[#fff5e8] shadow-xl backdrop-blur-md">
            <p className="text-xs font-medium text-[#fbd2e1] sm:text-sm">
              Walk across the bridge &amp; through the flower arch — or visit the Memory Museum beside it
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={onWalkThroughTrigger}
                className="cursor-pointer rounded-full bg-[#e36da1] px-4 py-1 text-xs font-bold text-white transition hover:bg-[#f07caf]"
              >
                Step Through Arch →
              </button>
              <button
                onClick={onGoToMuseum}
                className="cursor-pointer rounded-full border border-[#ffd166]/60 bg-[#3a224d] px-4 py-1 text-xs font-bold text-[#ffe8b6] transition hover:bg-[#4f2e69]"
              >
                🏛 Enter Museum
              </button>
            </div>
          </div>
        )}

        {!nearbyExhibit && phase === 'song' && (
          <div className="pointer-events-auto flex flex-col items-center gap-2.5 rounded-2xl border border-[#ffd166]/60 bg-[#2e1a40]/92 px-6 py-4 text-center text-[#fff6ed] shadow-2xl backdrop-blur-md">
            <div className="text-sm font-bold text-[#ffd166] sm:text-base">
              ♪ Happy Birthday {BIRTHDAY_FINALE_CONFIG.recipientName}! ♪
            </div>
            <div className="text-xs text-[#fbd2e1]">
              Everyone is clapping and cheering around the cake…
            </div>
            <button
              onClick={onReadyToBlow}
              className="cursor-pointer rounded-full bg-gradient-to-r from-[#f5b951] to-[#ff8ab4] px-5 py-2 text-xs font-extrabold text-[#2a1438] shadow-md transition hover:scale-105"
            >
              Make a Wish &amp; Blow Candles →
            </button>
          </div>
        )}

        {!nearbyExhibit && phase === 'blow' && (
          <div className="pointer-events-auto flex flex-col items-center gap-3 rounded-2xl border-2 border-[#ffd166]/70 bg-[#2e1a40]/92 px-7 py-4 text-center text-[#fff6ed] shadow-2xl backdrop-blur-md">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#ffe5a3]">
              Step 1 · Make a Wish
            </div>
            <button
              onClick={onBlowCandles}
              className="cursor-pointer rounded-full bg-gradient-to-r from-[#ffd166] via-[#ff9eb8] to-[#ffd166] px-7 py-3 text-sm font-extrabold text-[#2b143b] shadow-[0_0_24px_rgba(255,209,102,0.45)] transition hover:scale-105 active:scale-95"
            >
              🕯️ Tap to Blow Out the Candles
            </button>
          </div>
        )}

        {!nearbyExhibit && phase === 'swipe' && (
          <div className="pointer-events-auto flex w-full max-w-sm flex-col items-center gap-2.5 rounded-2xl border-2 border-[#ff96c8]/75 bg-[#2e1a40]/94 px-5 py-4 text-center text-[#fff6ed] shadow-2xl backdrop-blur-md">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#ffd166]">
              Step 2 · Cut the Cake
            </div>
            <div
              ref={trackRef}
              onPointerDown={(e) => {
                draggingRef.current = true;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                updateSwipe(e.clientX);
              }}
              onPointerMove={(e) => {
                if (draggingRef.current) updateSwipe(e.clientX);
              }}
              onPointerUp={() => {
                draggingRef.current = false;
                if (swipePct < 0.72) setSwipePct(0);
              }}
              className="relative h-12 w-full cursor-pointer select-none overflow-hidden rounded-full border border-[#f5b951]/60 bg-[#482a5e] touch-none"
            >
              <div
                className="h-full bg-gradient-to-r from-[#ff8ab4] via-[#ffd166] to-[#ff9ec7] transition-all duration-75"
                style={{ width: `${Math.max(14, swipePct * 100)}%` }}
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
                🍰 Swipe across to slice the cake →
              </div>
            </div>
          </div>
        )}

        {!nearbyExhibit && phase === 'celebrate' && !activeGuest && !giftsOpen && !inspectExhibit && (
          <div className="pointer-events-auto rounded-full border border-[#ffd166]/45 bg-[#281636]/82 px-5 py-2 text-center text-xs font-medium text-[#ffe8c2] shadow-lg backdrop-blur-md">
            Tap guests for wishes · Walk east into the Memory Museum for floating portraits &amp; music
          </div>
        )}
      </div>

      {/* Full-View Museum Floating Portrait Modal */}
      {inspectExhibit && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#140a20]/82 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#f5b951]/75 bg-[#2c193b] text-[#fff6ed] shadow-2xl">
            <div className="relative bg-[#1a0e26]">
              <img
                src={inspectExhibit.photoUrl}
                alt={inspectExhibit.title}
                className="max-h-[58vh] w-full object-contain"
              />
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#ffd166]">
                  {inspectExhibit.dateLabel}
                </span>
                <span className="rounded-full border border-[#ff96c8]/45 bg-[#3f2354] px-2.5 py-0.5 text-[11px] font-semibold text-[#ffd6e8]">
                  ♪ {inspectExhibit.musicTitle}
                </span>
              </div>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                {inspectExhibit.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#fbd2e1]/90">
                {inspectExhibit.caption}
              </p>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => onInspectExhibit(null)}
                  className="cursor-pointer rounded-full bg-[#e36da1] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#f07caf]"
                >
                  Back to Gallery
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Guest Photo, Message & Voice Note Modal */}
      {activeGuest && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180d24]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border-2 border-[#f5b951]/65 bg-[#311d42] p-6 text-[#fff6ed] shadow-2xl">
            <div className="flex items-start gap-4">
              {activeGuest.photoUrl ? (
                <img
                  src={activeGuest.photoUrl}
                  alt={activeGuest.name}
                  className="h-20 w-20 shrink-0 rounded-2xl border-2 border-[#ffd166] object-cover"
                />
              ) : (
                <div
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-[#ffd166] text-2xl font-extrabold text-white shadow-inner"
                  style={{ backgroundColor: activeGuest.outfitColor }}
                >
                  {activeGuest.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#ffd166]">
                  {activeGuest.relation}
                </div>
                <h3 className="font-display text-2xl font-bold text-white">
                  {activeGuest.name}
                </h3>
                <p className="mt-1 text-xs text-[#fbd2e1]/75">
                  Birthday Wish
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-[#231330]/80 p-4 text-sm leading-relaxed text-[#fff2e6]">
              &ldquo;{formatFinaleText(activeGuest.message)}&rdquo;
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                onClick={() => handleToggleVoice(activeGuest)}
                className="cursor-pointer rounded-full border border-[#ffd166]/65 bg-[#4a2b61] px-4 py-2 text-xs font-bold text-[#ffe5a3] transition hover:bg-[#5c3678]"
              >
                {playingVoice
                  ? '■ Stop Voice Note'
                  : activeGuest.voiceNoteUrl
                  ? '▶ Play Voice Note'
                  : '♪ Play Voice Chime (Placeholder)'}
              </button>
              <button
                onClick={handleCloseGuestCard}
                className="cursor-pointer rounded-full bg-[#e36da1] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#f07caf]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gift Pile & Photo Wall Memory Album Modal */}
      {giftsOpen && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180d24]/78 p-4 backdrop-blur-sm">
          <div className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-[#f5b951]/65 bg-[#311d42] p-6 text-[#fff6ed] shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-[#ffd166]">
                  Memory Keepsakes
                </div>
                <h3 className="font-display text-2xl font-bold text-white">
                  {formatFinaleText("Photos With {NAME}")}
                </h3>
              </div>
              <button
                onClick={onCloseGifts}
                className="cursor-pointer rounded-full bg-[#e36da1] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#f07caf]"
              >
                Close
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {BIRTHDAY_FINALE_CONFIG.memoryPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="overflow-hidden rounded-2xl border border-white/15 bg-[#fff9f2] text-[#3a1f3d] shadow-md"
                >
                  {photo.photoUrl ? (
                    <img
                      src={photo.photoUrl}
                      alt={photo.title}
                      className="h-44 w-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-44 w-full items-center justify-center text-5xl"
                      style={{ backgroundColor: photo.tintHex }}
                    >
                      {photo.emoji}
                    </div>
                  )}
                  <div className="p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8c5a82]">
                      {photo.dateLabel}
                    </div>
                    <div className="font-display text-base font-bold text-[#4a224d]">
                      {photo.title}
                    </div>
                    <p className="mt-1 text-xs text-[#694466]">{photo.caption}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
