import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import { AssetLoadStats, subscribeAssetStats } from '../game/externalAssets';

export function LoadingOverlay() {
  const [stats, setStats] = useState<AssetLoadStats | null>(null);
  const [dismissedErrorCount, setDismissedErrorCount] = useState(0);

  useEffect(() => {
    return subscribeAssetStats((next) => {
      setStats(next);
    });
  }, []);

  if (!stats || !stats.worldId) return null;

  const totalQueued = stats.modelsQueued + stats.texturesQueued + (stats.hdriStatus === 'idle' ? 0 : 1);
  const totalDone =
    stats.modelsLoaded +
    stats.modelsFailed +
    stats.texturesLoaded +
    stats.texturesFailed +
    (stats.hdriStatus === 'loaded' || stats.hdriStatus === 'fallback' || stats.hdriStatus === 'error' ? 1 : 0);

  const isLoading = stats.activeRequests > 0 || (totalQueued > 0 && totalDone < totalQueued);
  const hasNewErrors = stats.errors.length > dismissedErrorCount && stats.errors.length > 0;
  const pct = totalQueued > 0 ? Math.min(100, Math.round((totalDone / totalQueued) * 100)) : 0;

  if (!isLoading && !hasNewErrors) return null;

  return (
    <div className="pointer-events-none fixed left-1/2 top-2.5 z-40 flex -translate-x-1/2 flex-col items-center gap-1">
      {isLoading && (
        <div
          className="flex items-center gap-2 rounded-full border border-[#f5b951]/45 px-3 py-1 text-[11px] font-semibold text-[#fff6ed] shadow-lg"
          style={{ background: 'rgba(26, 17, 38, 0.88)' }}
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ffd166]" />
          <span>Loading 3D assets</span>
          <span className="font-mono text-[#ffd166] tabular-nums">{pct}%</span>
          <span className="hidden text-[10px] text-[#fbd2e1]/80 sm:inline">
            (models {stats.modelsLoaded}/{stats.modelsQueued} · tex {stats.texturesLoaded}/{stats.texturesQueued})
          </span>
        </div>
      )}

      {!isLoading && hasNewErrors && (
        <div
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-red-400/60 px-3 py-1 text-[11px] font-semibold text-red-100 shadow-lg"
          style={{ background: 'rgba(48, 16, 26, 0.92)' }}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-red-300" />
          <span>{stats.errors.length} asset warning{stats.errors.length > 1 ? 's' : ''}</span>
          <button
            onClick={() => setDismissedErrorCount(stats.errors.length)}
            className="cursor-pointer rounded-full p-0.5 hover:bg-white/10"
            aria-label="Dismiss asset warning"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {isLoading && totalDone === totalQueued && totalQueued > 0 && (
        <div
          className="flex items-center gap-1.5 rounded-full border border-emerald-400/50 px-2.5 py-0.5 text-[10px] text-emerald-100"
          style={{ background: 'rgba(16, 38, 28, 0.88)' }}
        >
          <CheckCircle2 className="h-3 w-3 text-emerald-300" />
          Ready
        </div>
      )}
    </div>
  );
}
