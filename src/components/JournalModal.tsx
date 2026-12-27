import { useState } from 'react';
import { Award, Flower2, Gem, Shuffle, Sparkles, Star, X } from 'lucide-react';
import { WORLD_LIST } from '../data/worlds';
import { PersonalContent, SaveData } from '../types/game';
import { audio } from '../utils/audio';

interface JournalModalProps {
  save: SaveData;
  content: PersonalContent;
  onOpenScratch: () => void;
  onClose: () => void;
}

export function JournalModal({ save, content, onOpenScratch, onClose }: JournalModalProps) {
  const [tab, setTab] = useState<'stars' | 'petals' | 'tokens' | 'quests' | 'shuffle'>('stars');
  const [shuffledCard, setShuffledCard] = useState<string | null>(null);

  const drawShuffle = () => {
    audio.playCollect();
    const pool = [
      ...content.reasons22.filter((_, idx) => save.memoryPetals.includes(idx + 1)).map((r, i) => `🌸 Petal Reason: ${r} (${i + 1})`),
      ...content.insideJokes.map((j) => `😂 Inside Joke: ${j}`),
      ...content.memories.map((m) => `${m.emoji} ${m.title}: ${m.caption}`),
    ];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setShuffledCard(pick);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ background: 'rgba(18, 10, 28, 0.82)' }}
    >
      <div
        className="animate-pop-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-[#f5b951]/55 text-[#fff6ed] shadow-2xl"
        style={{ background: '#281838' }}
      >
        <div className="flex items-center justify-between border-b border-[#fff6ed]/15 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#ffd166]">Friendship Journal & Keepsakes</h2>
            <p className="text-xs text-[#fbd2e1]/85">
              {save.heartStars.length}/7 Stars · {save.memoryPetals.length}/22 Petals · {save.secretTokens.length}/12 Tokens · {save.discoveredSecrets.length} Secrets
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#fff6ed]/25 hover:border-[#ffd166]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#fff6ed]/10 px-5 py-3">
          {[
            { id: 'stars', label: 'Stars & Badges', icon: Star },
            { id: 'petals', label: `22 Petals (${save.memoryPetals.length})`, icon: Flower2 },
            { id: 'tokens', label: `12 Tokens (${save.secretTokens.length})`, icon: Gem },
            { id: 'quests', label: 'Quests & Secrets', icon: Award },
            { id: 'shuffle', label: 'Memory Shuffle', icon: Shuffle },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id as typeof tab)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                tab === id
                  ? 'bg-[#e36da1] text-white'
                  : 'bg-[#3b2354] text-[#fbd2e1] hover:bg-[#492c68]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="jeetu-scroll flex-1 overflow-y-auto p-5">
          {tab === 'stars' && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {WORLD_LIST.map((w) => {
                const earned = save.heartStars.includes(w.id);
                return (
                  <div
                    key={w.id}
                    className={`rounded-2xl border p-4 ${
                      earned ? 'border-[#ffd166]/70 bg-[#3d2556]' : 'border-[#fff6ed]/10 bg-[#311d45]/70 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-base font-bold text-[#fff6ed]">{w.starName}</span>
                      <Star className={`h-5 w-5 ${earned ? 'fill-[#ffd166] text-[#ffd166]' : 'text-[#fff6ed]/30'}`} />
                    </div>
                    <p className="mt-1 text-xs text-[#fbd2e1]">{w.name}</p>
                    <div className="mt-2 inline-block rounded-full bg-[#231730]/70 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffd166]">
                      Badge: {w.badgeName} {earned ? '✓' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'petals' && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {content.reasons22.map((reason, idx) => {
                const num = idx + 1;
                const found = save.memoryPetals.includes(num);
                return (
                  <div
                    key={num}
                    className={`rounded-2xl border p-3.5 ${
                      found ? 'border-[#f28bb2]/60 bg-[#3d2556]' : 'border-[#fff6ed]/10 bg-[#301c42]/70'
                    }`}
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#f28bb2]">
                      Petal #{num} {found ? '· Found ✨' : '· Unfound'}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#fff6ed]/90">
                      {found ? reason : 'Explore Welcome Garden & Heartwood Forest to unveil this reason.'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'tokens' && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
                const found = save.secretTokens.includes(num);
                return (
                  <div
                    key={num}
                    className={`flex flex-col items-center rounded-2xl border p-4 text-center ${
                      found ? 'border-[#c7a9f2] bg-[#3d2556]' : 'border-[#fff6ed]/10 bg-[#301c42]/70 opacity-60'
                    }`}
                  >
                    <Gem className={`h-6 w-6 ${found ? 'text-[#ffd166]' : 'text-[#fff6ed]/30'}`} />
                    <span className="mt-1.5 text-xs font-bold">Token #{num}</span>
                    <span className="text-[10px] text-[#fbd2e1]/75">{found ? 'Collected' : 'Cavern'}</span>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {WORLD_LIST.map((w) => {
                  const done = save.heartStars.includes(w.id);
                  return (
                    <div key={w.id} className="rounded-2xl border border-[#fff6ed]/15 bg-[#36204c] p-3.5">
                      <div className="flex items-center justify-between text-xs font-bold text-[#ffd166]">
                        <span>{w.mainQuestTitle}</span>
                        <span>{done ? 'Done ✓' : 'Open'}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#fff6ed]/85">{w.mainQuestDesc}</p>
                      <p className="mt-1.5 text-[11px] text-[#fbd2e1]/75">Secret: {w.secretDesc}</p>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ffd166]/45 bg-[#3d2556] p-4">
                <div>
                  <h4 className="font-display text-base font-bold text-[#ffd166]">Scratch-to-Reveal Card</h4>
                  <p className="text-xs text-[#fbd2e1]">Brush the shimmer card for a hidden keepsake note.</p>
                </div>
                <button
                  onClick={onOpenScratch}
                  className="cursor-pointer rounded-full bg-[#e36da1] px-4 py-2 text-xs font-bold text-white hover:bg-[#d5558e]"
                >
                  Open Scratch Card
                </button>
              </div>
            </div>
          )}

          {tab === 'shuffle' && (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <Sparkles className="h-9 w-9 text-[#ffd166]" />
              <h3 className="font-display text-xl font-bold text-[#fff6ed]">Memory Shuffle</h3>
              <p className="max-w-md text-sm text-[#fbd2e1]/85">
                Draw a random memory slot, inside joke, or unlocked petal reason from your scrapbook.
              </p>
              <button
                onClick={drawShuffle}
                className="flex cursor-pointer items-center gap-2 rounded-full bg-[#e36da1] px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-[#d5558e]"
              >
                <Shuffle className="h-4 w-4" />
                Draw a Keepsake Card
              </button>
              {shuffledCard && (
                <div className="animate-pop-in mt-2 w-full max-w-lg rounded-3xl border-2 border-[#ffd166]/70 bg-[#fff5eb] p-6 text-sm font-medium leading-relaxed text-[#38224b] shadow-xl sm:text-base">
                  {shuffledCard}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
