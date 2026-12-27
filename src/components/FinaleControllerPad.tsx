import React, { useRef, useState } from 'react';
import { ArrowUp, Hand, Heart, RotateCcw, RotateCw, Zap } from 'lucide-react';

interface Props {
  runToggled: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onToggleRun: () => void;
  onJump: () => void;
  onWave: () => void;
  onPetMochi: () => void;
  onCameraTurn: (dir: -1 | 0 | 1) => void;
}

export const FinaleControllerPad: React.FC<Props> = ({
  runToggled,
  onJoystickMove,
  onToggleRun,
  onJump,
  onWave,
  onPetMochi,
  onCameraTurn,
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const nx = dist > 0 ? Math.cos(ang) * clamped : 0;
    const ny = dist > 0 ? Math.sin(ang) * clamped : 0;
    setJoyKnob({ x: nx, y: ny });
    onJoystickMove(nx / maxR, ny / maxR);
  };

  const resetStick = () => {
    setJoyActive(false);
    setJoyKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-4 sm:px-6 sm:pb-6">
      {/* Left: Stylistic Brass-and-Plum Compass Thumbstick */}
      <div
        ref={joyRef}
        onPointerDown={(e) => {
          setJoyActive(true);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joyActive) updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-[#f5b951]/55 bg-[#231430]/78 shadow-[0_10px_28px_rgba(12,4,22,0.55),inset_0_2px_10px_rgba(255,220,160,0.12)] backdrop-blur-md"
      >
        <div className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-[#f5b951]/30" />
        <span className="pointer-events-none absolute top-1.5 text-[9px] font-bold tracking-widest text-[#f5b951]/70">N</span>
        <span className="pointer-events-none absolute bottom-1.5 text-[9px] font-bold tracking-widest text-[#f5b951]/45">S</span>
        <span className="pointer-events-none absolute left-2 text-[9px] font-bold tracking-widest text-[#f5b951]/45">W</span>
        <span className="pointer-events-none absolute right-2 text-[9px] font-bold tracking-widest text-[#f5b951]/45">E</span>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#ffe0a3] bg-gradient-to-br from-[#e36da1] via-[#8c4396] to-[#3f2159] shadow-[0_4px_16px_rgba(227,109,161,0.55)] transition-transform ${
            joyActive ? 'scale-95' : 'duration-150'
          }`}
          style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
        >
          <div className="h-3 w-3 rounded-full bg-[#ffe8b6]/90 shadow" />
        </div>
      </div>

      {/* Right: Camera Turn Capsule + Diamond Tactile Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-1 rounded-full border border-[#f5b951]/45 bg-[#231430]/80 p-1 shadow-lg backdrop-blur-md">
          <button
            onPointerDown={() => onCameraTurn(1)}
            onPointerUp={() => onCameraTurn(0)}
            onPointerLeave={() => onCameraTurn(0)}
            onPointerCancel={() => onCameraTurn(0)}
            aria-label="Turn camera left"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#ffe8b6] transition hover:bg-[#492861] active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <span className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#f5b951]/75">
            Cam
          </span>
          <button
            onPointerDown={() => onCameraTurn(-1)}
            onPointerUp={() => onCameraTurn(0)}
            onPointerLeave={() => onCameraTurn(0)}
            onPointerCancel={() => onCameraTurn(0)}
            aria-label="Turn camera right"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#ffe8b6] transition hover:bg-[#492861] active:scale-95"
          >
            <RotateCw className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 grid-rows-3 gap-1.5">
          <div />
          <button
            onClick={onWave}
            className="flex h-11 w-11 cursor-pointer flex-col items-center justify-center rounded-xl border border-[#f5b951]/60 bg-[#321b45]/88 text-[#ffe6b3] shadow-lg backdrop-blur-md transition hover:bg-[#4a2966] active:scale-90"
            title="Wave (V)"
          >
            <Hand className="h-4 w-4" />
          </button>
          <div />

          <button
            onClick={onPetMochi}
            className="flex h-11 w-11 cursor-pointer flex-col items-center justify-center rounded-xl border border-[#ff96c8]/60 bg-[#381d4a]/88 text-[#ffc2de] shadow-lg backdrop-blur-md transition hover:bg-[#52296b] active:scale-90"
            title="Pet Mochi (P)"
          >
            <Heart className="h-4 w-4" />
          </button>
          <div />
          <button
            onClick={onToggleRun}
            className={`flex h-11 w-11 cursor-pointer flex-col items-center justify-center rounded-xl border shadow-lg backdrop-blur-md transition active:scale-90 ${
              runToggled
                ? 'border-[#ffd166] bg-[#e36da1] text-white'
                : 'border-[#f5b951]/55 bg-[#321b45]/88 text-[#ffd166] hover:bg-[#4a2966]'
            }`}
            title="Toggle Run (Shift)"
          >
            <Zap className="h-4 w-4" />
          </button>

          <div />
          <button
            onClick={onJump}
            className="flex h-11 w-11 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-[#ffe0a3] bg-gradient-to-br from-[#e36da1] to-[#6d3885] text-white shadow-[0_4px_16px_rgba(227,109,161,0.45)] transition hover:brightness-110 active:scale-90"
            title="Jump (Space)"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <div />
        </div>
      </div>
    </div>
  );
};
