import { Lock, Star, X, Compass } from 'lucide-react';
import { WORLD_LIST } from '../data/worlds';
import { SaveData, WorldId } from '../types/game';

interface WorldMapModalProps {
  save: SaveData;
  onTravel: (worldId: WorldId) => void;
  onClose: () => void;
}

export function WorldMapModal({ save, onTravel, onClose }: WorldMapModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6"
      style={{ background: 'rgba(18, 10, 28, 0.82)' }}
    >
      <div
        className="animate-pop-in flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 border-[#f5b951]/50 shadow-2xl"
        style={{ background: '#261836' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#fff6ed]/12 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#fff6ed] sm:text-2xl">
              Floating-Island World Map
            </h2>
            <p className="text-xs text-[#fbd2e1]/85">
              Tap any unlocked realm to travel · Earn the first 6 Heart Stars to open Birthday Kingdom
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#fff6ed]/25 text-[#fff6ed] hover:border-[#ffd166]"
            aria-label="Close Map"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean V2 Overview Map with separate UI pins */}
        <div className="jeetu-scroll overflow-y-auto p-4">
          <div className="relative mx-auto aspect-video w-full overflow-hidden rounded-2xl border border-[#f5b951]/40 shadow-inner">
            <img
              src="/assets/maps/00_world_overview.png"
              alt="Floating Island World Overview"
              className="h-full w-full object-cover"
              draggable={false}
            />
            {WORLD_LIST.map((w) => {
              const unlocked = save.unlockedWorldIds.includes(w.id) || (w.id === 'birthday_kingdom' && save.heartStars.length >= 6);
              const hasStar = save.heartStars.includes(w.id);
              const isCurrent = save.currentWorldId === w.id;
              return (
                <button
                  key={w.id}
                  onClick={() => unlocked && onTravel(w.id)}
                  disabled={!unlocked}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-2xl border-2 px-2.5 py-1.5 text-left shadow-xl transition ${
                    unlocked
                      ? 'hover:scale-105'
                      : 'cursor-not-allowed opacity-70 grayscale-[0.4]'
                  }`}
                  style={{
                    left: `${w.mapPin.x}%`,
                    top: `${w.mapPin.y}%`,
                    background: isCurrent ? '#e36da1' : 'rgba(35, 23, 48, 0.9)',
                    borderColor: hasStar ? '#ffd166' : isCurrent ? '#fff6ed' : unlocked ? w.accentHex : 'rgba(255,255,255,0.35)',
                  }}
                >
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    {unlocked ? (
                      hasStar ? (
                        <Star className="h-3.5 w-3.5 fill-[#ffd166] text-[#ffd166]" />
                      ) : (
                        <Compass className="h-3.5 w-3.5 text-[#fff6ed]" />
                      )
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#fff6ed]/75" />
                    )}
                    <span className="text-[11px] font-bold text-[#fff6ed] sm:text-xs">{w.order}. {w.name}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Region Cards below using the 01-07 clean region artwork */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {WORLD_LIST.map((w) => {
              const unlocked = save.unlockedWorldIds.includes(w.id) || (w.id === 'birthday_kingdom' && save.heartStars.length >= 6);
              const hasStar = save.heartStars.includes(w.id);
              const isCurrent = save.currentWorldId === w.id;
              return (
                <button
                  key={w.id}
                  onClick={() => unlocked && onTravel(w.id)}
                  disabled={!unlocked}
                  className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition ${
                    isCurrent
                      ? 'border-[#ffd166] bg-[#3f2659]'
                      : unlocked
                      ? 'border-[#fff6ed]/15 bg-[#331f47] hover:border-[#f28bb2]'
                      : 'cursor-not-allowed border-[#fff6ed]/10 bg-[#2a1a3a] opacity-55'
                  }`}
                >
                  <div className="relative h-14 w-full overflow-hidden">
                    <img src={w.mapImage} alt={w.name} className="h-full w-full object-cover transition group-hover:scale-105" />
                    {hasStar && (
                      <span className="absolute right-1 top-1 rounded-full bg-[#231730]/85 p-1">
                        <Star className="h-3 w-3 fill-[#ffd166] text-[#ffd166]" />
                      </span>
                    )}
                    {!unlocked && (
                      <span className="absolute inset-0 flex items-center justify-center bg-[#231730]/60">
                        <Lock className="h-4 w-4 text-[#fff6ed]" />
                      </span>
                    )}
                  </div>
                  <div className="p-2">
                    <div className="truncate text-[11px] font-bold text-[#fff6ed]">{w.name}</div>
                    <div className="truncate text-[10px] text-[#fbd2e1]/75">{w.starName}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
