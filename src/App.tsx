import { useEffect, useMemo, useRef, useState } from 'react';
import type { MysteryEngine } from './mystery/MysteryEngine.js';
import { MysteryHUD } from './mystery/MysteryHUD.jsx';
import { M_STATES } from './mystery/storyData.js';
import { OpeningPrelude } from './components/OpeningPrelude.tsx';
import { HerGardenOverlay } from './components/HerGardenOverlay.tsx';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MysteryEngine | null>(null);
  const [snapshot, setSnapshot] = useState<Record<string, unknown> | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [bootStage, setBootStage] = useState('Loading 3D engine…');
  const [showIntro, setShowIntro] = useState(true);
  const [showGarden, setShowGarden] = useState(false);
  const engineModulePromiseRef = useRef<Promise<typeof import('./mystery/MysteryEngine.js')> | null>(null);

  // Preload the heavy 3D game chunk quietly in parallel while the Hanumanji intro plays
  useEffect(() => {
    if (!engineModulePromiseRef.current) {
      engineModulePromiseRef.current = import('./mystery/MysteryEngine.js');
    }
  }, []);

  useEffect(() => {
    if (showIntro) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setBootError('3D graphics context was lost. Tap Reload to resume the case.');
    };
    const onContextRestored = () => {
      setBootError(null);
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    let cancelled = false;
    let engine: MysteryEngine | null = null;
    let raf1 = 0;
    let raf2 = 0;

    // Reuse the preloaded 3D engine chunk immediately once the blessing intro concludes
    const engineModulePromise =
      engineModulePromiseRef.current || import('./mystery/MysteryEngine.js');

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(async () => {
        if (cancelled) return;
        try {
          const { MysteryEngine: EngineClass } = await engineModulePromise;
          if (cancelled) return;
          setBootStage('Building Marigold Village…');
          await new Promise<void>((resolve) => {
            raf2 = requestAnimationFrame(() => resolve());
          });
          if (cancelled) return;
          engine = new EngineClass(canvas, (nextState: Record<string, unknown>) => {
            if (!cancelled) setSnapshot(nextState);
          });
          engineRef.current = engine;
        } catch (err) {
          if (cancelled) return;
          const msg = err instanceof Error ? err.message : 'Unable to start the 3D scene.';
          console.error('[App] MysteryEngine startup failed:', err);
          setBootError(msg);
        }
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
      engine?.dispose();
      engineRef.current = null;
    };
  }, [showIntro]);

  const actions = useMemo(
    () => ({
      startNewGame: () => engineRef.current?.startNewGame(),
      continueGame: () => engineRef.current?.continueGame(),
      resetSave: () => engineRef.current?.resetSave(),
      setState: (next: string) => engineRef.current?.setState(next),
      toggleMute: () => engineRef.current?.toggleMute(),
      updateSettings: (partial: Record<string, unknown>) =>
        engineRef.current?.updateSettings(partial),
      setJoystick: (x: number, y: number) => engineRef.current?.setJoystick(x, y),
      jumpToRoom: (zoneId: string) => engineRef.current?.jumpToRoom(zoneId),
      solveKitchenContradiction: () => engineRef.current?.solveKitchenContradiction(),
      triggerInteract: () => engineRef.current?.triggerInteract(),
      closeInspect: () => engineRef.current?.closeInspect(),
      advanceDialogue: () => engineRef.current?.advanceDialogue(),
      pickDialogueChoice: (choice: { label: string; reply: string }) =>
        engineRef.current?.pickDialogueChoice(choice),
      blowCandles: () => engineRef.current?.blowCandles(),
      cutFirstSlice: () => engineRef.current?.cutFirstSlice(),
      enterExploreMode: () => engineRef.current?.enterExploreMode(),
      breakWaxSeal: () => engineRef.current?.breakWaxSeal(),
      completePuzzle: (id: string) => engineRef.current?.completePuzzle(id),
      ringReceptionBell: () => engineRef.current?.ringReceptionBell(),
      pressDialogue: () => engineRef.current?.pressDialogue(),
      presentEvidenceToNpc: (clueId: string) =>
        engineRef.current?.presentEvidenceToNpc(clueId),
      connectDeductionCards: (aId: string, bId: string) =>
        engineRef.current?.connectDeductionCards(aId, bId),
      capturePhotoBoothFrame: (caption: string) =>
        engineRef.current?.capturePhotoBoothFrame(caption),
      clearPhotoBoothFrames: () => engineRef.current?.clearPhotoBoothFrames(),
      downloadKeepsakeCard: () => engineRef.current?.downloadKeepsakeCard(),
      setWardrobe: (partial: Record<string, unknown>) =>
        engineRef.current?.setWardrobe(partial),
      setPhotoMode: (on: boolean) => engineRef.current?.setPhotoMode(on),
      capturePhotoModePng: () => engineRef.current?.capturePhotoModePng(),
      cycleCarouselSpeed: () => engineRef.current?.cycleCarouselSpeed(),
      setDriveInput: (partial: Record<string, unknown>) =>
        engineRef.current?.setDriveInput(partial),
      setBoostHeld: (held: boolean) => engineRef.current?.setBoostHeld(held),
      setSprintHeld: (held: boolean) => engineRef.current?.setSprintHeld(held),
      exitVehicle: () => engineRef.current?.exitVehicle(),
      honkVehicle: () => engineRef.current?.honkVehicle(),
      toggleVehicleCamera: () => engineRef.current?.toggleVehicleCamera(),
      setTrackLivery: (on: boolean) => engineRef.current?.setTrackLivery(on),
      spawnSupercarAtTrack: () => engineRef.current?.spawnSupercarAtTrack(),
      resetVehicleOnTrack: () => engineRef.current?.resetVehicleOnTrack(),
      fireWeapon: () => engineRef.current?.fireWeapon(),
      setFiringHeld: (on: boolean) => engineRef.current?.setFiringHeld(on),
      captureRangePortraitDataUrl: (weaponId?: string) =>
        engineRef.current?.captureRangePortraitDataUrl(weaponId) ?? '',
      toggleAim: () => engineRef.current?.toggleAim(),
      reloadWeapon: () => engineRef.current?.reloadWeapon(),
      holsterWeapon: () => engineRef.current?.holsterWeapon(),
      closeBook: () => engineRef.current?.closeBook(),
      boardTrain: () => engineRef.current?.boardTrain(),
      skipTrainRide: () => engineRef.current?.skipTrainRide(),
      cycleRideCamera: () => engineRef.current?.cycleRideCamera(),
      returnFromPlanet: () => engineRef.current?.returnFromPlanet(),
      setAsgardPreset: (id: string) => engineRef.current?.setAsgardPreset(id),
      setAsgardQuality: (lvl: string) => engineRef.current?.setAsgardQuality(lvl),
      startAsgardCinematic: () => engineRef.current?.startAsgardCinematic(),
      skipAsgardCinematic: () => engineRef.current?.skipAsgardCinematic(),
      closeReunionCard: () => engineRef.current?.closeReunionCard(),
      boardTram: () => engineRef.current?.boardTram(),
      exitTram: () => engineRef.current?.exitTram(),
      skipTramStop: () => engineRef.current?.skipTramStop(),
      cycleTramCamera: () => engineRef.current?.cycleTramCamera(),
      spawnAsiaAsset: (id: string) => engineRef.current?.spawnAsiaAsset(id),
      undoAsiaSpawn: () => engineRef.current?.undoAsiaSpawn(),
      clearAsiaSpawns: () => engineRef.current?.clearAsiaSpawns(),
      setAsiaPreferLod2: (flag: boolean) => engineRef.current?.setAsiaPreferLod2(flag),
      setTimeOfDay: (mode: string) => engineRef.current?.setTimeOfDay(mode),
      setPostcardView: (id: string | null) => engineRef.current?.setPostcardView(id),
      closeWishAltar: () => engineRef.current?.closeWishAltar?.(),
      addWorldTreeWish: (text: string) => engineRef.current?.addWorldTreeWish?.(text),
      openGarden: () => {
        engineRef.current?.setExternalPause?.(true);
        setShowGarden(true);
      },
    }),
    []
  );

  const allowCanvasPointer = snapshot?.state === M_STATES.PLAYING;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#04030a]">
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none ${allowCanvasPointer ? '' : 'pointer-events-none'}`}
      />
      {!showIntro && !showGarden && <MysteryHUD snapshot={snapshot} actions={actions} />}
      {showIntro && <OpeningPrelude onComplete={() => setShowIntro(false)} />}
      {showGarden && (
        <HerGardenOverlay
          onClose={() => {
            setShowGarden(false);
            engineRef.current?.setExternalPause?.(false);
          }}
        />
      )}
      {!showIntro && !snapshot && !bootError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#efe6d5] p-6 text-[#1e242b]">
          <div className="w-full max-w-sm border border-[#b8893a]/55 bg-[#fffdf9] px-7 py-8 text-center shadow-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#b8893a]">
              The Birthday Case
            </p>
            <h1 className="font-display mt-2 text-2xl font-bold text-[#a8323e]">
              Jeetu’s Last Clue
            </h1>
            <div className="mx-auto my-4 h-px w-20 bg-[#b8893a]/45" />
            <p className="text-sm font-medium text-[#1e242b]">
              {bootStage}
            </p>
            <p className="mt-1.5 text-xs text-[#5d646b]">
              Opening cobblestone lanes, sunlit shops, and V12 supercars
            </p>
          </div>
        </div>
      )}
      {bootError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#faf6ee]/95 p-6 text-[#1e242b]">
          <div className="max-w-md border border-[#b8893a]/55 bg-[#fffdf9] p-6 text-center shadow-2xl">
            <h1 className="font-display text-xl font-bold text-[#a8323e]">Unable to Load 3D View</h1>
            <p className="mt-2 text-sm text-[#1e242b]">{bootError}</p>
            <p className="mt-2 text-xs text-[#5d646b]">
              Make sure hardware acceleration is enabled and try reloading the page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer bg-[#a8323e] px-5 py-2 text-sm font-semibold text-[#faf6ee] transition hover:bg-[#8d2833]"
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
