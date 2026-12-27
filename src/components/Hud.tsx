import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Camera,
  Clock,
  CloudRain,
  Compass,
  Flower2,
  Gem,
  Hand,
  Heart,
  Image as ImageIcon,
  Map,
  MapPin,
  Maximize2,
  Moon,
  Pause,
  RotateCcw,
  RotateCw,
  Settings2,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { WORLDS } from '../data/worlds';
import {
  ActiveModal,
  NearbyPrompt,
  SaveData,
  TimeOfDay,
  ToastMessage,
  ValleyZoneId,
  WeatherMode,
} from '../types/game';

interface HudProps {
  save: SaveData;
  nearby: NearbyPrompt | null;
  toasts: ToastMessage[];
  runToggled: boolean;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  photoMode: boolean;
  onCycleTimeOfDay: () => void;
  onCycleWeather: () => void;
  onTogglePhotoMode: () => void;
  onTeleportZone: (zone: ValleyZoneId) => void;
  onToggleRun: () => void;
  onInteract: () => void;
  onJump: () => void;
  onWave: () => void;
  onPetMochi: () => void;
  onCameraTurn: (dir: -1 | 0 | 1) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onToggleMute: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onShowHint: () => void;
}

export function Hud({
  save,
  nearby,
  toasts,
  runToggled,
  timeOfDay,
  weather,
  photoMode,
  onCycleTimeOfDay,
  onCycleWeather,
  onTogglePhotoMode,
  onTeleportZone,
  onToggleRun,
  onInteract,
  onJump,
  onWave,
  onPetMochi,
  onCameraTurn,
  onOpenModal,
  onToggleMute,
  onJoystickMove,
  onShowHint,
}: HudProps) {
  const world = WORLDS[save.currentWorldId];
  const largeText = save.settings.textSize === 'large';
  const [showRefMap, setShowRefMap] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  const [zonesOpen, setZonesOpen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const check = () => setIsPortrait(window.innerHeight > window.innerWidth * 1.05);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const enterLandscapeFullscreen = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const orient = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
      if (orient?.lock) {
        await orient.lock('landscape');
      }
    } catch {
      // Browsers/iframes may block orientation lock; ignore gracefully
    }
  };

  const joyRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const activePointerId = useRef<number | null>(null);

  const handleJoyPointer = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxR = rect.width * 0.34;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setJoyKnob({ x: kx, y: ky });
    onJoystickMove(kx / maxR, ky / maxR);
  };

  const resetJoy = () => {
    activePointerId.current = null;
    setJoyActive(false);
    setJoyKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const glassBg = { background: 'rgba(24, 16, 36, 0.62)' };
  const joyPx = Math.round(82 * save.settings.joystickSize);

  const TimeIcon =
    timeOfDay === 'morning'
      ? Sunrise
      : timeOfDay === 'sunset'
      ? Sunset
      : timeOfDay === 'night'
      ? Moon
      : timeOfDay === 'auto'
      ? Clock
      : Sun;
  const WeatherIcon = weather === 'rain' ? CloudRain : weather === 'petals' ? Flower2 : Sun;

  if (photoMode) {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-20 flex items-start justify-end"
        style={{
          paddingTop: 'max(10px, env(safe-area-inset-top))',
          paddingRight: 'max(12px, env(safe-area-inset-right))',
        }}
      >
        <button
          onClick={onTogglePhotoMode}
          className="pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-full border border-[#ffd166]/65 px-3 py-1.5 text-[11px] font-bold text-[#fff6ed] shadow-lg transition hover:scale-105"
          style={glassBg}
        >
          <Camera className="h-3.5 w-3.5 text-[#ffd166]" />
          <span>Exit Photo Mode</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between"
      style={{
        paddingTop: 'max(8px, env(safe-area-inset-top))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
        paddingLeft: 'max(10px, env(safe-area-inset-left))',
        paddingRight: 'max(10px, env(safe-area-inset-right))',
      }}
    >
      {/* Gentle Portrait Warning */}
      {isPortrait && (
        <div
          className="pointer-events-auto fixed left-1/2 top-12 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#ffd166]/70 px-3 py-1 text-[10px] font-semibold text-[#ffd166] shadow-lg whitespace-nowrap"
          style={{ background: 'rgba(24, 16, 36, 0.88)' }}
        >
          <Smartphone className="h-3 w-3 rotate-90" />
          <span>Best in landscape</span>
          <button
            onClick={enterLandscapeFullscreen}
            className="ml-0.5 cursor-pointer rounded-full bg-[#e36da1] px-2 py-0.5 text-[9px] font-bold text-white"
          >
            Rotate
          </button>
        </div>
      )}

      {/* Top Row: Compact Realm + Counters (Left) & Uniform Micro Toolbar (Right) */}
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col gap-1">
          <div
            className="flex items-center gap-2 rounded-xl border border-[#f5b951]/35 px-2.5 py-1 text-[#fff6ed] shadow-md"
            style={glassBg}
          >
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: world.accentHex }} />
            <span className={`font-display font-bold leading-none ${largeText ? 'text-xs' : 'text-[11px]'}`}>
              {world.name}
            </span>
            <span className="mx-0.5 h-3 w-px bg-white/15" />
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold tabular-nums">
              <span className="flex items-center gap-0.5 text-[#ffd166]" title="Heart Stars">
                <Star className="h-3 w-3 fill-[#ffd166]" />
                {save.heartStars.length}/7
              </span>
              <span className="flex items-center gap-0.5 text-[#fbd2e1]" title="Memory Petals">
                <Flower2 className="h-3 w-3" />
                {save.memoryPetals.length}/22
              </span>
              <span className="flex items-center gap-0.5 text-[#c7a9f2]" title="Secret Tokens">
                <Gem className="h-3 w-3" />
                {save.secretTokens.length}/12
              </span>
            </div>
          </div>

          {/* Slim collapsible quest objective chip */}
          <button
            onClick={() => setQuestOpen((v) => !v)}
            className="max-w-[205px] cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-left text-[#fff6ed]/95 shadow transition hover:border-[#ffd166]/60"
            style={{ background: 'rgba(24, 16, 36, 0.54)' }}
          >
            <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-[#ffd166]">
              <Compass className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">{world.mainQuestTitle}</span>
            </div>
            {questOpen && (
              <p className={`mt-0.5 leading-snug text-[#fff6ed]/85 ${largeText ? 'text-[10px]' : 'text-[9px]'}`}>
                {world.mainQuestDesc}
              </p>
            )}
          </button>

          {showRefMap && (
            <div
              className="animate-pop-in w-40 overflow-hidden rounded-xl border border-[#ffd166]/55 shadow-xl sm:w-48"
              style={glassBg}
            >
              <img src={world.mapImage} alt={world.name} className="aspect-video w-full object-cover" draggable={false} />
              <div className="flex items-center justify-between px-2 py-0.5 text-[9px] font-semibold text-[#fbd2e1]">
                <span>Reference</span>
                <button onClick={() => setShowRefMap(false)} className="cursor-pointer text-[#ffd166] hover:underline">
                  Hide
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Sleek Micro Utility Icons (No Minimap) */}
        <div className="pointer-events-auto relative flex flex-wrap items-center justify-end gap-1">
          <button
            onClick={onCycleTimeOfDay}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-[#fff6ed] shadow transition hover:border-[#ffd166]"
            style={glassBg}
            title={`Time: ${timeOfDay}`}
            aria-label="Cycle time of day"
          >
            <TimeIcon className="h-3.5 w-3.5 text-[#ffd166]" />
          </button>
          <button
            onClick={onCycleWeather}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-[#fff6ed] shadow transition hover:border-[#ffd166]"
            style={glassBg}
            title={`Weather: ${weather}`}
            aria-label="Cycle weather"
          >
            <WeatherIcon
              className="h-3.5 w-3.5"
              style={{ color: weather === 'rain' ? '#8ec8ff' : weather === 'petals' ? '#ff96c8' : '#ffe285' }}
            />
          </button>
          <div className="relative">
            <button
              onClick={() => setZonesOpen((v) => !v)}
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border text-[#fff6ed] shadow transition hover:border-[#ffd166] ${
                zonesOpen ? 'border-[#ffd166]' : 'border-white/20'
              }`}
              style={glassBg}
              title="Jump to Zone"
              aria-label="Quick zone jump"
            >
              <MapPin className="h-3.5 w-3.5 text-[#9effbe]" />
            </button>
            {zonesOpen && (
              <div
                className="animate-pop-in absolute right-0 top-8 z-40 flex w-28 flex-col gap-0.5 rounded-xl border border-[#ffd166]/45 p-1 shadow-xl"
                style={{ background: 'rgba(24, 16, 36, 0.92)' }}
              >
                {(
                  [
                    ['center', 'Center'],
                    ['farm', 'Farm'],
                    ['village', 'Village'],
                    ['bridge', 'Bridge'],
                    ['kids', 'Kids Green'],
                  ] as [ValleyZoneId, string][]
                ).map(([zId, label]) => (
                  <button
                    key={zId}
                    onClick={() => {
                      onTeleportZone(zId);
                      setZonesOpen(false);
                    }}
                    className="cursor-pointer rounded-lg px-2 py-1 text-left text-[10px] font-semibold text-[#fff6ed] transition hover:bg-white/15 hover:text-[#ffd166]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={onTogglePhotoMode}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-[#fff6ed] shadow transition hover:border-[#ffd166]"
            style={glassBg}
            title="Photo Mode"
            aria-label="Photo Mode"
          >
            <Camera className="h-3.5 w-3.5 text-[#fbd2e1]" />
          </button>
          {[
            { label: 'Map', icon: Map, onClick: () => onOpenModal('map'), accent: '#ffd166' },
            { label: 'Ref', icon: ImageIcon, onClick: () => setShowRefMap((v) => !v), accent: '#ff96c8' },
            { label: 'Journal', icon: BookOpen, onClick: () => onOpenModal('journal'), accent: '#fbd2e1' },
            { label: 'Personalize', icon: Settings2, onClick: () => onOpenModal('personalize'), accent: '#c7a9f2' },
            { label: 'Hint', icon: Sparkles, onClick: onShowHint, accent: '#7eb896' },
          ].map(({ label, icon: Icon, onClick, accent }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-[#fff6ed] shadow transition hover:border-[#ffd166]"
              style={glassBg}
              title={label}
              aria-label={label}
            >
              <Icon className="h-3.5 w-3.5" style={{ color: accent }} />
            </button>
          ))}
          <button
            onClick={enterLandscapeFullscreen}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-[#fff6ed] shadow transition hover:border-[#ffd166]"
            style={glassBg}
            title="Fullscreen"
            aria-label="Fullscreen"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onToggleMute}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-[#fff6ed] shadow transition hover:border-[#ffd166]"
            style={glassBg}
            title="Audio"
            aria-label="Audio"
          >
            {save.settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={() => onOpenModal('settings')}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-[#fff6ed] shadow transition hover:border-[#ffd166]"
            style={glassBg}
            title="Pause"
            aria-label="Pause"
          >
            <Pause className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Toasts */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed left-1/2 top-11 z-30 flex -translate-x-1/2 flex-col items-center gap-1">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="animate-pop-in rounded-full border border-[#ffd166]/50 px-3 py-1 text-[11px] font-semibold text-[#fff6ed] shadow-lg"
              style={{ background: 'rgba(28, 18, 42, 0.85)' }}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}

      {/* Bottom Row: Stylized Brass-and-Plum Controller Pad */}
      <div className="flex items-end justify-between gap-2 pb-1">
        {/* Left Compass-Dial Virtual Thumbstick */}
        <div className="pointer-events-auto">
          {save.settings.joystickEnabled ? (
            <div
              ref={joyRef}
              className="relative flex cursor-grab items-center justify-center rounded-full touch-none select-none active:cursor-grabbing"
              style={{
                width: `${Math.round(joyPx * 1.18)}px`,
                height: `${Math.round(joyPx * 1.18)}px`,
                opacity: Math.min(0.95, save.settings.joystickOpacity + 0.08),
                background:
                  'radial-gradient(circle at 50% 42%, rgba(56, 36, 74, 0.72) 0%, rgba(22, 14, 34, 0.86) 72%, rgba(14, 9, 22, 0.92) 100%)',
                border: joyActive
                  ? '2px solid rgba(255, 209, 102, 0.85)'
                  : '1.5px solid rgba(245, 185, 81, 0.42)',
                boxShadow: joyActive
                  ? 'inset 0 4px 14px rgba(0,0,0,0.65), 0 0 22px rgba(245, 185, 81, 0.35), 0 6px 18px rgba(0,0,0,0.45)'
                  : 'inset 0 4px 14px rgba(0,0,0,0.62), 0 6px 16px rgba(0,0,0,0.4)',
              }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                activePointerId.current = e.pointerId;
                setJoyActive(true);
                handleJoyPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (activePointerId.current === e.pointerId) handleJoyPointer(e.clientX, e.clientY);
              }}
              onPointerUp={resetJoy}
              onPointerCancel={resetJoy}
            >
              {/* Inner compass bevel ring */}
              <div
                className="pointer-events-none absolute inset-2.5 rounded-full border border-dashed border-[#f5b951]/25"
              />
              {/* Subtle cardinal directional notches */}
              <span className="pointer-events-none absolute top-1.5 h-1.5 w-1.5 rounded-full bg-[#ffd166]/65" />
              <span className="pointer-events-none absolute bottom-1.5 h-1.5 w-1.5 rounded-full bg-[#ffd166]/45" />
              <span className="pointer-events-none absolute left-1.5 h-1.5 w-1.5 rounded-full bg-[#ffd166]/45" />
              <span className="pointer-events-none absolute right-1.5 h-1.5 w-1.5 rounded-full bg-[#ffd166]/45" />

              {/* Crosshair hairlines */}
              <div className="pointer-events-none absolute inset-x-4 h-px bg-[#ffd166]/15" />
              <div className="pointer-events-none absolute inset-y-4 w-px bg-[#ffd166]/15" />

              {/* Faceted Rose-Gold & Brass Thumb Puck */}
              <div
                className="relative flex h-10 w-10 items-center justify-center rounded-full transition-shadow duration-150"
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px) scale(${joyActive ? 1.08 : 1})`,
                  background:
                    'radial-gradient(circle at 35% 28%, #ffe7a8 0%, #f5b951 34%, #d6689b 78%, #6d2c56 100%)',
                  border: '2px solid rgba(255, 246, 237, 0.85)',
                  boxShadow: joyActive
                    ? '0 0 18px rgba(255, 150, 200, 0.7), 0 4px 10px rgba(0,0,0,0.55), inset 0 2px 4px rgba(255,255,255,0.65)'
                    : '0 4px 10px rgba(0,0,0,0.52), inset 0 2px 4px rgba(255,255,255,0.55)',
                }}
              >
                <div className="h-3.5 w-3.5 rounded-full border border-white/55 bg-white/25" />
              </div>
            </div>
          ) : (
            <div
              className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#f5b951]/30 px-2.5 py-1.5 text-[10px] text-[#fff6ed]/90 shadow-lg"
              style={{
                background: 'linear-gradient(155deg, rgba(38, 24, 54, 0.82), rgba(20, 12, 30, 0.86))',
              }}
            >
              {[
                ['WASD', 'Move'],
                ['J', 'Jump'],
                ['V', 'Wave'],
                ['P', 'Pet'],
                ['E', 'Act'],
              ].map(([key, label]) => (
                <span key={key} className="flex items-center gap-1">
                  <kbd className="rounded-md border border-[#f5b951]/55 bg-[#38224b] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#ffd166] shadow-[0_2px_0_rgba(0,0,0,0.45)]">
                    {key}
                  </kbd>
                  <span className="text-[#fbd2e1]/75">{label}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right Stylized Diamond Action Pad & Camera Capsule */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {/* Glowing Brass Interact Keycap Prompt */}
          {nearby && (
            <button
              onClick={onInteract}
              className="animate-pop-in flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#ffe29a] px-3.5 py-1.5 text-[#fff6ed] shadow-xl transition hover:scale-105 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #d85a93 0%, #9b3a78 100%)',
                boxShadow: '0 0 18px rgba(245, 185, 81, 0.45), 0 6px 14px rgba(0,0,0,0.4)',
              }}
            >
              <kbd className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/60 bg-[#fff6ed] font-mono text-[11px] font-black text-[#6e2450] shadow-[0_2px_0_rgba(0,0,0,0.28)]">
                E
              </kbd>
              <span className="text-[11px] font-bold tracking-wide">{nearby.label}</span>
            </button>
          )}

          <div className="flex items-end gap-2.5">
            {/* Joined Tactile Camera L/R Capsule */}
            <div
              className="mb-1 flex items-center overflow-hidden rounded-full border border-[#f5b951]/40 shadow-lg"
              style={{
                background: 'linear-gradient(180deg, rgba(44, 28, 62, 0.85), rgba(22, 14, 34, 0.9))',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14), 0 5px 14px rgba(0,0,0,0.45)',
              }}
            >
              <button
                onPointerDown={() => onCameraTurn(1)}
                onPointerUp={() => onCameraTurn(0)}
                onPointerLeave={() => onCameraTurn(0)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#ffd166] transition hover:bg-white/10 active:bg-white/20"
                aria-label="Turn Camera Left"
                title="Rotate Left (Q)"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <span className="h-5 w-px bg-[#f5b951]/25" />
              <button
                onPointerDown={() => onCameraTurn(-1)}
                onPointerUp={() => onCameraTurn(0)}
                onPointerLeave={() => onCameraTurn(0)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#ffd166] transition hover:bg-white/10 active:bg-white/20"
                aria-label="Turn Camera Right"
                title="Rotate Right (C)"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Sculpted Diamond Tactile Button Cluster */}
            <div
              className="relative grid h-[116px] w-[116px] grid-cols-3 grid-rows-3 items-center justify-items-center rounded-full border border-[#f5b951]/35 p-1.5 shadow-xl"
              style={{
                background:
                  'radial-gradient(circle at 50% 35%, rgba(48, 30, 68, 0.78) 0%, rgba(20, 13, 30, 0.88) 100%)',
                boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.55), 0 6px 18px rgba(0,0,0,0.48)',
              }}
            >
              {/* TOP: Wave (V) */}
              <button
                onClick={onWave}
                className="col-start-2 row-start-1 flex h-9 w-9 cursor-pointer flex-col items-center justify-center rounded-full border border-[#fbd2e1]/75 text-[#fff6ed] transition active:translate-y-[1px] active:scale-95"
                style={{
                  background: 'linear-gradient(155deg, #c76298 0%, #6d2e5c 100%)',
                  boxShadow:
                    'inset 0 2px 3px rgba(255,255,255,0.4), 0 3px 0 rgba(36,14,34,0.85), 0 5px 10px rgba(0,0,0,0.35)',
                }}
                title="Wave (V)"
                aria-label="Wave"
              >
                <Hand className="h-3.5 w-3.5" />
                <span className="text-[7px] font-black leading-none tracking-wider opacity-90">V</span>
              </button>

              {/* LEFT: Pet Mochi (P) */}
              <button
                onClick={onPetMochi}
                className="col-start-1 row-start-2 flex h-9 w-9 cursor-pointer flex-col items-center justify-center rounded-full border border-[#ff96c8]/80 text-[#fff6ed] transition active:translate-y-[1px] active:scale-95"
                style={{
                  background: 'linear-gradient(155deg, #e36da1 0%, #8a3260 100%)',
                  boxShadow:
                    'inset 0 2px 3px rgba(255,255,255,0.42), 0 3px 0 rgba(48,14,34,0.85), 0 5px 10px rgba(0,0,0,0.35)',
                }}
                title="Pet Mochi (P)"
                aria-label="Pet Mochi"
              >
                <Heart className="h-3.5 w-3.5 fill-[#ffe0ed]" />
                <span className="text-[7px] font-black leading-none tracking-wider opacity-90">P</span>
              </button>

              {/* RIGHT: Run Toggle (Shift) */}
              <button
                onClick={onToggleRun}
                className={`col-start-3 row-start-2 flex h-9 w-9 cursor-pointer flex-col items-center justify-center rounded-full border transition active:translate-y-[1px] active:scale-95 ${
                  runToggled
                    ? 'border-[#fff6ed] text-[#231730]'
                    : 'border-[#c7a9f2]/70 text-[#fff6ed]'
                }`}
                style={{
                  background: runToggled
                    ? 'linear-gradient(155deg, #ffe28a 0%, #f5a623 100%)'
                    : 'linear-gradient(155deg, #7455a6 0%, #3d2861 100%)',
                  boxShadow: runToggled
                    ? 'inset 0 2px 4px rgba(255,255,255,0.65), 0 0 14px rgba(255,209,102,0.72), 0 3px 0 rgba(120,70,12,0.9)'
                    : 'inset 0 2px 3px rgba(255,255,255,0.35), 0 3px 0 rgba(28,16,46,0.88), 0 5px 10px rgba(0,0,0,0.35)',
                }}
                title="Toggle Run (Shift)"
                aria-label="Toggle Run"
              >
                <Zap className={`h-3.5 w-3.5 ${runToggled ? 'fill-[#231730]' : ''}`} />
                <span className="text-[6.5px] font-black leading-none tracking-wider uppercase">
                  {runToggled ? 'ON' : 'RUN'}
                </span>
              </button>

              {/* BOTTOM HERO: Jump (J) */}
              <button
                onClick={onJump}
                className="col-start-2 row-start-3 flex h-10 w-10 cursor-pointer flex-col items-center justify-center rounded-full border-2 border-[#fff2c2] text-[#2c1938] transition active:translate-y-[1px] active:scale-95"
                style={{
                  background: 'linear-gradient(155deg, #ffea9f 0%, #f5b951 55%, #c97f26 100%)',
                  boxShadow:
                    'inset 0 2px 5px rgba(255,255,255,0.72), 0 3px 0 rgba(102,58,10,0.92), 0 6px 14px rgba(245,185,81,0.38)',
                }}
                title="Jump (J)"
                aria-label="Jump"
              >
                <ArrowUp className="h-4 w-4 stroke-[3]" />
                <span className="text-[7px] font-black leading-none tracking-wider">J</span>
              </button>

              {/* Center decorative brass emblem dot */}
              <span className="pointer-events-none col-start-2 row-start-2 h-2 w-2 rounded-full border border-[#f5b951]/45 bg-[#f5b951]/25" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
