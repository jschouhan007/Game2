import { useEffect, useState } from 'react';
import { Activity, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import type { CameraInspectionPreset, EngineDiagnostics } from '../game/GameEngine';
import { WorldId } from '../types/game';

interface DevDiagnosticsPanelProps {
  getDiagnostics: () => EngineDiagnostics | null;
  onClearErrors: () => void;
  onJumpWorld: (worldId: WorldId) => void;
  onCameraPreset: (preset: CameraInspectionPreset) => void;
}

type StatusTone = 'green' | 'yellow' | 'red';

function Badge({ label, value, tone }: { label: string; value: string; tone: StatusTone }) {
  const dot = tone === 'green' ? 'bg-emerald-400' : tone === 'yellow' ? 'bg-amber-400' : 'bg-red-400';
  const text =
    tone === 'green' ? 'text-emerald-200' : tone === 'yellow' ? 'text-amber-200' : 'text-red-200';
  return (
    <div className="flex items-center justify-between gap-2 border-b border-white/10 py-0.5 text-[10px]">
      <span className="text-white/65">{label}</span>
      <span className={`flex items-center gap-1.5 font-mono font-semibold ${text}`}>
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
        <span className="truncate max-w-[165px]" title={value}>
          {value}
        </span>
      </span>
    </div>
  );
}

export function DevDiagnosticsPanel({
  getDiagnostics,
  onClearErrors,
  onJumpWorld,
  onCameraPreset,
}: DevDiagnosticsPanelProps) {
  const [open, setOpen] = useState(false);
  const [diag, setDiag] = useState<EngineDiagnostics | null>(null);

  useEffect(() => {
    if (!open) return;
    const sample = () => setDiag(getDiagnostics());
    sample();
    const id = window.setInterval(sample, 400);
    return () => window.clearInterval(id);
  }, [open, getDiagnostics]);

  const fpsTone: StatusTone = !diag
    ? 'yellow'
    : diag.fps >= 45
    ? 'green'
    : diag.fps >= 20
    ? 'yellow'
    : 'red';
  const webglTone: StatusTone = !diag
    ? 'yellow'
    : diag.contextLost || !diag.webglAvailable || diag.rendererStatus === 'error'
    ? 'red'
    : diag.rendererStatus === 'fallback' || diag.isSoftwareGl
    ? 'yellow'
    : 'green';
  const assetTone: StatusTone = !diag
    ? 'yellow'
    : diag.assetStats.modelsFailed > 0 || diag.assetStats.texturesFailed > 0
    ? 'red'
    : diag.assetStats.activeRequests > 0 || diag.assetStats.hdriStatus === 'fallback'
    ? 'yellow'
    : 'green';

  return (
    <div
      className="pointer-events-auto fixed left-2 z-50"
      style={{ bottom: open ? '12px' : '96px' }}
    >
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/25 px-2 py-1 font-mono text-[10px] font-bold text-[#ffd166] shadow-md transition hover:border-[#ffd166]"
          style={{ background: 'rgba(18, 12, 28, 0.85)' }}
          title="Open Dev Diagnostics"
        >
          <Activity className="h-3 w-3" />
          DEV
          <ChevronUp className="h-3 w-3" />
        </button>
      ) : (
        <div
          className="jeetu-scroll max-h-[70vh] w-[290px] overflow-y-auto rounded-xl border border-[#f5b951]/45 p-2.5 text-[#fff6ed] shadow-2xl"
          style={{ background: 'rgba(16, 11, 26, 0.94)' }}
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-white/15 pb-1">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#ffd166]">
              <Activity className="h-3.5 w-3.5" />
              RENDER DIAGNOSTICS
            </div>
            <button
              onClick={() => setOpen(false)}
              className="flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] text-white/75 hover:bg-white/10"
              aria-label="Collapse diagnostics"
            >
              Hide
              <ChevronDown className="h-3 w-3" />
            </button>
          </div>

          {diag ? (
            <>
              <Badge
                label="WebGL"
                value={diag.webglAvailable ? `${diag.webglVersion}${diag.isSoftwareGl ? ' (SW)' : ''}` : 'Unavailable'}
                tone={webglTone}
              />
              <Badge label="GPU" value={diag.gpuRenderer} tone={diag.isSoftwareGl ? 'yellow' : 'green'} />
              <Badge
                label="Renderer"
                value={`${diag.rendererStatus} · ${diag.composerActive ? 'Composer' : 'Direct'}`}
                tone={webglTone}
              />
              <Badge label="World" value={diag.currentWorldId} tone="green" />
              <Badge
                label="Canvas"
                value={`${diag.canvasWidth}x${diag.canvasHeight} @${diag.devicePixelRatio}x`}
                tone={diag.canvasWidth > 0 && diag.canvasHeight > 0 ? 'green' : 'red'}
              />
              <Badge
                label="Camera"
                value={`${diag.cameraPos[0]}, ${diag.cameraPos[1]}, ${diag.cameraPos[2]}`}
                tone="green"
              />
              <Badge label="FPS" value={`${diag.fps} fps (${diag.frameTimeMs}ms)`} tone={fpsTone} />
              <Badge
                label="Draw Calls"
                value={`${diag.drawCalls}`}
                tone={diag.drawCalls < 140 ? 'green' : diag.drawCalls < 300 ? 'yellow' : 'red'}
              />
              <Badge
                label="Triangles"
                value={diag.triangles.toLocaleString()}
                tone={diag.triangles < 600000 ? 'green' : diag.triangles < 1400000 ? 'yellow' : 'red'}
              />
              <Badge
                label="GPU Cache"
                value={`${diag.geometries} geo · ${diag.textures} tex · ${diag.programs} prog`}
                tone="green"
              />
              {diag.jsHeapMb !== null && (
                <Badge
                  label="JS Heap"
                  value={`${diag.jsHeapMb} MB`}
                  tone={diag.jsHeapMb < 220 ? 'green' : diag.jsHeapMb < 450 ? 'yellow' : 'red'}
                />
              )}
              <Badge
                label="glTF Models"
                value={`${diag.assetStats.modelsLoaded}/${diag.assetStats.modelsQueued} (fail ${diag.assetStats.modelsFailed})`}
                tone={diag.assetStats.modelsFailed > 0 ? 'red' : assetTone}
              />
              <Badge
                label="PBR Tex"
                value={`${diag.assetStats.texturesLoaded}/${diag.assetStats.texturesQueued} (fail ${diag.assetStats.texturesFailed})`}
                tone={diag.assetStats.texturesFailed > 0 ? 'red' : assetTone}
              />
              <Badge
                label="HDRI"
                value={diag.assetStats.hdriStatus}
                tone={
                  diag.assetStats.hdriStatus === 'loaded'
                    ? 'green'
                    : diag.assetStats.hdriStatus === 'error'
                    ? 'red'
                    : 'yellow'
                }
              />

              {/* Quick dev camera & world inspection controls */}
              <div className="mt-2 border-t border-white/15 pt-1.5">
                <div className="mb-1 text-[9px] font-bold uppercase tracking-wider text-white/60">
                  World Jump
                </div>
                <div className="flex flex-wrap gap-1">
                  {(['welcome_garden', 'memory_meadows'] as WorldId[]).map((w) => (
                    <button
                      key={w}
                      onClick={() => onJumpWorld(w)}
                      className={`cursor-pointer rounded border px-2 py-0.5 font-mono text-[9px] font-semibold ${
                        diag.currentWorldId === w
                          ? 'border-[#ffd166] bg-[#e36da1] text-white'
                          : 'border-white/20 bg-white/5 text-white/80 hover:border-[#ffd166]'
                      }`}
                    >
                      {w === 'welcome_garden' ? 'Welcome Garden' : 'Memory Meadows'}
                    </button>
                  ))}
                </div>

                <div className="mb-1 mt-2 text-[9px] font-bold uppercase tracking-wider text-white/60">
                  Inspection Camera
                </div>
                <div className="flex flex-wrap gap-1">
                  {(['overview', 'tree', 'pond', 'cliff', 'play'] as CameraInspectionPreset[]).map((p) => (
                    <button
                      key={p}
                      onClick={() => onCameraPreset(p)}
                      className="cursor-pointer rounded border border-white/20 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] uppercase text-white/85 hover:border-[#ffd166]"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Error Logs */}
              {(diag.jsErrors.length > 0 || diag.assetStats.errors.length > 0) && (
                <div className="mt-2 rounded-lg border border-red-400/40 bg-red-950/50 p-1.5">
                  <div className="mb-1 flex items-center justify-between text-[9px] font-bold text-red-200">
                    <span>
                      ERRORS ({diag.jsErrors.length + diag.assetStats.errors.length})
                    </span>
                    <button
                      onClick={onClearErrors}
                      className="flex cursor-pointer items-center gap-0.5 text-red-200 hover:underline"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                      Clear
                    </button>
                  </div>
                  <div className="max-h-24 space-y-0.5 overflow-y-auto font-mono text-[9px] text-red-100/90">
                    {diag.jsErrors.map((e, i) => (
                      <div key={`j-${i}`} className="break-words">
                        • {e}
                      </div>
                    ))}
                    {diag.assetStats.errors.map((e, i) => (
                      <div key={`a-${i}`} className="break-words">
                        • {e}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-2 text-[10px] text-white/60">Engine initializing…</div>
          )}
        </div>
      )}
    </div>
  );
}
