import { useEffect, useMemo, useRef, useState } from 'react';
import { GameEngine } from './engine/GameEngine.js';
import { HUD } from './ui/HUD.jsx';
import { GAME_STATES } from './config/storyConfig.js';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snapshot, setSnapshot] = useState<Record<string, unknown> | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setBootError('3D graphics context was lost. Tap Reload to resume your adventure.');
    };
    const onContextRestored = () => {
      setBootError(null);
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    let engine: GameEngine | null = null;
    try {
      engine = new GameEngine(canvas, (nextState: Record<string, unknown>) => {
        setSnapshot(nextState);
      });
      engineRef.current = engine;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start the 3D scene.';
      console.error('[App] GameEngine startup failed:', err);
      setBootError(msg);
    }

    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  const actions = useMemo(
    () => ({
      setDifficulty: (id: string) => engineRef.current?.setDifficulty(id),
      startFromTitle: () => engineRef.current?.startFromTitle(),
      continueSavedGame: () => engineRef.current?.continueSavedGame(),
      resetSavedGame: () => engineRef.current?.resetSavedGame(),
      updateSettings: (partial: Record<string, unknown>) => engineRef.current?.updateSettings(partial),
      updateWardrobe: (partial: Record<string, unknown>) => engineRef.current?.updateWardrobe(partial),
      nextIntroPage: () => engineRef.current?.nextIntroPage(),
      skipIntroToMap: () => engineRef.current?.skipIntroToMap(),
      focusMapCity: (cityId: string) => engineRef.current?.focusMapCity(cityId),
      travelToCity: (cityId: string) => engineRef.current?.travelToCity(cityId),
      guideToStation: () => engineRef.current?.guideToStation(),
      confirmTicketPurchase: () => engineRef.current?.confirmTicketPurchase(),
      closeTicketCounter: () => engineRef.current?.closeTicketCounter(),
      setSarovarMode: (mode: string) => engineRef.current?.setSarovarMode(mode),
      tossSarovarBread: () => engineRef.current?.tossSarovarBread(),
      releaseSarovarDiya: () => engineRef.current?.releaseSarovarDiya(),
      ringActiveTempleBell: () => engineRef.current?.ringActiveTempleBell(),
      setParkRideType: (type: string) => engineRef.current?.setParkRideType(type),
      feedCowSnack: () => engineRef.current?.feedCowSnack(),
      callCow: () => engineRef.current?.callCow(),
      honkRideHorn: () => engineRef.current?.honkRideHorn(),
      playDialogueBlip: (pitch: number) => engineRef.current?.playDialogueBlip(pitch),
      leaveSpecialScene: () => engineRef.current?.leaveSpecialScene(),
      closeStickyNote: () => engineRef.current?.closeStickyNote(),
      acceptShopGift: () => engineRef.current?.acceptShopGift(),
      openPhotoMode: () => engineRef.current?.openPhotoMode(),
      closePhotoMode: () => engineRef.current?.closePhotoMode(),
      captureLandmarkPhoto: () => engineRef.current?.captureLandmarkPhoto(),
      resetMapOverview: () => engineRef.current?.resetMapOverview(),
      startJourneyFromMap: () => engineRef.current?.startJourneyFromMap(),
      toggleMute: () => engineRef.current?.toggleMute(),
      togglePause: () => engineRef.current?.togglePause(),
      toggleMapPeek: () => engineRef.current?.toggleMapPeek(),
      setJoystick: (x: number, y: number) => engineRef.current?.setJoystick(x, y),
      triggerJump: () => engineRef.current?.triggerJump(),
      triggerDash: () => engineRef.current?.triggerDash(),
      triggerInteract: () => engineRef.current?.triggerInteract(),
      advanceDialogue: () => engineRef.current?.advanceDialogue(),
      popExcuseBubble: (id: number) => engineRef.current?.popExcuseBubble(id),
      advanceBlowCandles: (amt: number) => engineRef.current?.advanceBlowCandles(amt),
      sliceBirthdayCake: () => engineRef.current?.sliceBirthdayCake(),
      restartGame: () => engineRef.current?.restartGame(),
    }),
    []
  );

  // Allow pointer interaction on the canvas during free-roam gameplay, Sarovar, Park Ride, Photo Mode, AND 3D India Map
  const allowCanvasPointer =
    (snapshot?.state === GAME_STATES.PLAYING && !snapshot?.paused) ||
    snapshot?.state === GAME_STATES.SAROVAR_FISH ||
    snapshot?.state === GAME_STATES.PARK_RIDE ||
    snapshot?.state === GAME_STATES.PHOTO_MODE ||
    snapshot?.state === GAME_STATES.MAP_INTRO ||
    Boolean(snapshot?.mapPeek);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#162433]">
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none ${allowCanvasPointer ? '' : 'pointer-events-none'}`}
      />
      <HUD snapshot={snapshot} actions={actions} />
      {bootError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231730]/95 p-6 text-[#fff6ed]">
          <div className="max-w-md rounded-2xl border border-[#e6be5f]/55 bg-[#2e1b3d] p-6 text-center shadow-2xl">
            <h1 className="font-display text-xl font-bold text-[#ffd166]">Unable to Load 3D View</h1>
            <p className="mt-2 text-sm text-[#f7eadc]/90">{bootError}</p>
            <p className="mt-2 text-xs text-[#fff6ed]/65">
              Make sure hardware acceleration is enabled and try reloading the page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-full bg-[#e5bc5c] px-5 py-2 text-sm font-bold text-[#1f1410] transition hover:bg-[#f0cf7b]"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
