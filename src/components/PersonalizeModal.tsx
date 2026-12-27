import { useState } from 'react';
import { Download, Save, Upload, User, X } from 'lucide-react';
import { CharacterStyle, PersonalContent } from '../types/game';

interface PersonalizeModalProps {
  content: PersonalContent;
  characterStyle: CharacterStyle;
  onSaveContent: (next: PersonalContent) => void;
  onUpdateStyle: (next: CharacterStyle) => void;
  onClose: () => void;
}

export function PersonalizeModal({
  content,
  characterStyle,
  onSaveContent,
  onUpdateStyle,
  onClose,
}: PersonalizeModalProps) {
  const [tab, setTab] = useState<'avatar' | 'letters' | 'reasons' | 'quiz'>('avatar');
  const [draft, setDraft] = useState<PersonalContent>(() => JSON.parse(JSON.stringify(content)));
  const [savedFlag, setSavedFlag] = useState(false);

  const commit = () => {
    onSaveContent(draft);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jeetu_personal_content.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PersonalContent;
        if (parsed.reasons22 && parsed.finalLetter) {
          setDraft(parsed);
          onSaveContent(parsed);
        }
      } catch {
        // Ignore invalid JSON gracefully
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ background: 'rgba(18, 10, 28, 0.84)' }}
    >
      <div
        className="animate-pop-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-[#f5b951]/55 text-[#fff6ed] shadow-2xl"
        style={{ background: '#281838' }}
      >
        <div className="flex items-center justify-between border-b border-[#fff6ed]/15 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#ffd166]">Personalize & Customize</h2>
            <p className="text-xs text-[#fbd2e1]/85">
              Saved locally offline · Replace placeholders anytime without touching code
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#fff6ed]/25 hover:border-[#ffd166]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#fff6ed]/10 px-5 py-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'avatar', label: 'Jeetu Style' },
              { id: 'letters', label: 'Letters & Jokes' },
              { id: 'reasons', label: '22 Reasons' },
              { id: 'quiz', label: 'Quiz Editor' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  tab === t.id ? 'bg-[#e36da1] text-white' : 'bg-[#3b2354] text-[#fbd2e1]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="flex cursor-pointer items-center gap-1 rounded-full border border-[#fff6ed]/25 px-3 py-1 text-[11px] font-semibold hover:border-[#ffd166]"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
            <label className="flex cursor-pointer items-center gap-1 rounded-full border border-[#fff6ed]/25 px-3 py-1 text-[11px] font-semibold hover:border-[#ffd166]">
              <Upload className="h-3.5 w-3.5" /> Import JSON
              <input type="file" accept=".json" className="hidden" onChange={handleImport} />
            </label>
          </div>
        </div>

        <div className="jeetu-scroll flex-1 overflow-y-auto p-5">
          {tab === 'avatar' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-2xl border border-[#c7a9f2]/40 bg-[#3a2352] p-3.5 text-xs text-[#fbd2e1]">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#ffd166]" />
                <span>
                  Neutral stylized placeholder character — no reference photo was supplied, so colors and hairstyle are freely editable here.
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { key: 'hairColor', label: 'Hair Color' },
                  { key: 'skinTone', label: 'Skin Tone' },
                  { key: 'eyeColor', label: 'Eye Color' },
                  { key: 'outfitColor', label: 'Outfit Color' },
                  { key: 'accentColor', label: 'Ribbon & Trim' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center justify-between rounded-xl border border-[#fff6ed]/15 bg-[#36204c] p-3 text-xs font-semibold">
                    <span>{label}</span>
                    <input
                      type="color"
                      value={characterStyle[key as keyof CharacterStyle]}
                      onChange={(e) => onUpdateStyle({ ...characterStyle, [key]: e.target.value })}
                      className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>
                ))}
                <div className="rounded-xl border border-[#fff6ed]/15 bg-[#36204c] p-3">
                  <div className="mb-2 text-xs font-semibold">Hair Style</div>
                  <div className="flex gap-1.5">
                    {(['long', 'bob', 'ponytail'] as const).map((hs) => (
                      <button
                        key={hs}
                        onClick={() => onUpdateStyle({ ...characterStyle, hairStyle: hs })}
                        className={`flex-1 cursor-pointer rounded-lg py-1.5 text-[11px] font-bold capitalize ${
                          characterStyle.hairStyle === hs ? 'bg-[#e36da1] text-white' : 'bg-[#281838] text-[#fbd2e1]'
                        }`}
                      >
                        {hs}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'letters' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-semibold text-[#fbd2e1]">
                  Recipient Name
                  <input
                    className="rounded-xl border border-[#fff6ed]/20 bg-[#36204c] px-3 py-2 text-sm text-[#fff6ed]"
                    value={draft.recipientName}
                    onChange={(e) => setDraft({ ...draft, recipientName: e.target.value })}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold text-[#fbd2e1]">
                  Birthday Date (YYYY-MM-DD)
                  <input
                    className="rounded-xl border border-[#fff6ed]/20 bg-[#36204c] px-3 py-2 text-sm text-[#fff6ed]"
                    value={draft.birthdayDateIso.slice(0, 10)}
                    onChange={(e) => setDraft({ ...draft, birthdayDateIso: `${e.target.value}T00:00:00` })}
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#fbd2e1]">
                Opening Gift Invitation Letter
                <textarea
                  rows={4}
                  className="rounded-xl border border-[#fff6ed]/20 bg-[#36204c] p-3 text-sm text-[#fff6ed]"
                  value={draft.invitationLetter}
                  onChange={(e) => setDraft({ ...draft, invitationLetter: e.target.value })}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#fbd2e1]">
                Final Birthday Kingdom Letter
                <textarea
                  rows={5}
                  className="rounded-xl border border-[#fff6ed]/20 bg-[#36204c] p-3 text-sm text-[#fff6ed]"
                  value={draft.finalLetter}
                  onChange={(e) => setDraft({ ...draft, finalLetter: e.target.value })}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#fbd2e1]">
                Closing Note (“{draft.closingNoteTitle}”)
                <textarea
                  rows={3}
                  className="rounded-xl border border-[#fff6ed]/20 bg-[#36204c] p-3 text-sm text-[#fff6ed]"
                  value={draft.closingNoteBody}
                  onChange={(e) => setDraft({ ...draft, closingNoteBody: e.target.value })}
                />
              </label>
            </div>
          )}

          {tab === 'reasons' && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {draft.reasons22.map((r, i) => (
                <label key={i} className="flex flex-col gap-1 text-[11px] font-semibold text-[#fbd2e1]">
                  Reason #{i + 1}
                  <input
                    className="rounded-xl border border-[#fff6ed]/15 bg-[#36204c] px-3 py-2 text-xs text-[#fff6ed]"
                    value={r}
                    onChange={(e) => {
                      const next = [...draft.reasons22];
                      next[i] = e.target.value;
                      setDraft({ ...draft, reasons22: next });
                    }}
                  />
                </label>
              ))}
            </div>
          )}

          {tab === 'quiz' && (
            <div className="space-y-3">
              {draft.quizQuestions.map((q, qi) => (
                <div key={q.id} className="rounded-2xl border border-[#fff6ed]/15 bg-[#36204c] p-3.5">
                  <label className="text-[11px] font-bold text-[#ffd166]">Question #{qi + 1}</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-[#fff6ed]/15 bg-[#2a193c] px-3 py-1.5 text-xs text-[#fff6ed]"
                    value={q.question}
                    onChange={(e) => {
                      const next = [...draft.quizQuestions];
                      next[qi] = { ...q, question: e.target.value };
                      setDraft({ ...draft, quizQuestions: next });
                    }}
                  />
                  <input
                    className="mt-2 w-full rounded-lg border border-[#fff6ed]/15 bg-[#2a193c] px-3 py-1.5 text-xs text-[#fbd2e1]"
                    value={q.warmReply}
                    placeholder="Warm reply"
                    onChange={(e) => {
                      const next = [...draft.quizQuestions];
                      next[qi] = { ...q, warmReply: e.target.value };
                      setDraft({ ...draft, quizQuestions: next });
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#fff6ed]/15 px-5 py-3.5">
          <span className="text-xs text-[#7eb896]">{savedFlag ? 'Saved locally ✓' : 'Changes stay offline on this device.'}</span>
          <button
            onClick={commit}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-[#e36da1] px-5 py-2 text-xs font-bold text-white shadow hover:bg-[#d5558e]"
          >
            <Save className="h-4 w-4" />
            Save Content
          </button>
        </div>
      </div>
    </div>
  );
}
