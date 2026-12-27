import { useState } from 'react';
import { RotateCcw, Save, X } from 'lucide-react';
import { GameSettings, QualityMode } from '../types/game';

interface SettingsPauseModalProps {
  settings: GameSettings;
  lastSavedAt: string;
  onUpdateSettings: (next: GameSettings) => void;
  onManualSave: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsPauseModal({
  settings,
  lastSavedAt,
  onUpdateSettings,
  onManualSave,
  onResetSave,
  onClose,
}: SettingsPauseModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const set = <K extends keyof GameSettings>(k: K, v: GameSettings[K]) => {
    onUpdateSettings({ ...settings, [k]: v });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ background: 'rgba(18, 10, 28, 0.82)' }}
    >
      <div
        className="animate-pop-in flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-[#f5b951]/55 text-[#fff6ed] shadow-2xl"
        style={{ background: '#281838' }}
      >
        <div className="flex items-center justify-between border-b border-[#fff6ed]/15 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#ffd166]">Paused & Settings</h2>
            <p className="text-[11px] text-[#fbd2e1]/75">
              Last saved: {new Date(lastSavedAt).toLocaleTimeString()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#fff6ed]/25 hover:border-[#ffd166]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="jeetu-scroll space-y-4 overflow-y-auto p-5 text-xs">
          {/* Volumes */}
          {[
            { key: 'masterVolume', label: 'Master Volume' },
            { key: 'musicVolume', label: 'Music Box Volume' },
            { key: 'sfxVolume', label: 'Sound Effects' },
            { key: 'cameraSensitivity', label: 'Camera Sensitivity', min: 0.4, max: 2.0 },
          ].map(({ key, label, min = 0, max = 1 }) => (
            <label key={key} className="block space-y-1">
              <div className="flex justify-between font-semibold text-[#fbd2e1]">
                <span>{label}</span>
                <span className="font-mono text-[#ffd166]">
                  {Math.round((settings[key as keyof GameSettings] as number) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={0.05}
                value={settings[key as keyof GameSettings] as number}
                onChange={(e) => set(key as keyof GameSettings, Number(e.target.value) as never)}
                className="w-full accent-[#f28bb2]"
              />
            </label>
          ))}

          {/* Quality */}
          <div className="space-y-1.5">
            <div className="font-semibold text-[#fbd2e1]">Graphics Quality</div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as QualityMode[]).map((q) => (
                <button
                  key={q}
                  onClick={() => set('quality', q)}
                  className={`cursor-pointer rounded-xl py-2 font-bold capitalize transition ${
                    settings.quality === q ? 'bg-[#e36da1] text-white' : 'bg-[#3b2354] text-[#fbd2e1]'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { key: 'joystickEnabled', label: 'Touch Joystick' },
              { key: 'reducedMotion', label: 'Reduced Motion' },
            ].map(({ key, label }) => {
              const on = settings[key as keyof GameSettings] as boolean;
              return (
                <button
                  key={key}
                  onClick={() => set(key as keyof GameSettings, !on as never)}
                  className={`cursor-pointer rounded-xl border p-2.5 font-semibold transition ${
                    on ? 'border-[#ffd166] bg-[#492c68] text-[#ffd166]' : 'border-[#fff6ed]/15 bg-[#341f49] text-[#fbd2e1]'
                  }`}
                >
                  {label}: {on ? 'ON' : 'OFF'}
                </button>
              );
            })}
            <button
              onClick={() => set('textSize', settings.textSize === 'large' ? 'normal' : 'large')}
              className="col-span-2 cursor-pointer rounded-xl border border-[#fff6ed]/15 bg-[#341f49] p-2.5 font-semibold text-[#fbd2e1]"
            >
              HUD Text Size: {settings.textSize === 'large' ? 'Large' : 'Normal'}
            </button>
          </div>

          {/* Save & Reset */}
          <div className="flex flex-wrap gap-2.5 border-t border-[#fff6ed]/10 pt-3">
            <button
              onClick={onManualSave}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#7eb896] py-2.5 font-bold text-[#1f132b] hover:opacity-90"
            >
              <Save className="h-4 w-4" /> Save Now
            </button>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-400/50 px-4 py-2.5 font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Save
              </button>
            ) : (
              <button
                onClick={() => {
                  onResetSave();
                  setConfirmReset(false);
                }}
                className="cursor-pointer rounded-full bg-rose-500 px-4 py-2.5 font-bold text-white"
              >
                Confirm Reset
              </button>
            )}
          </div>

          <div className="border-t border-[#fff6ed]/10 pt-3 text-center text-[11px] text-[#fbd2e1]/75">
            3D village kit:{' '}
            <a
              href="https://quaternius.com/packs/medievalvillagemegakit.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#ffd166] underline underline-offset-2"
            >
              Quaternius Medieval Village MegaKit
            </a>{' '}
            (CC0 1.0 Public Domain)
          </div>
        </div>
      </div>
    </div>
  );
}
