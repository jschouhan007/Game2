const SAVE_KEY = 'operation_find_jaiuu_save_v1';

export const DEFAULT_SETTINGS = {
  musicVol: 0.45,
  sfxVol: 0.85,
  ambienceVol: 0.55,
  camFollowSens: 1.0,
  weather: 'clear', // 'clear' | 'golden' | 'drizzle'
  showMinimap: true,
};

export const DEFAULT_WARDROBE = {
  jacketColor: '#a8213e',
  scarfColor: '#cf9b3a',
  cowBandColor: '#dc2626',
};

export function loadSave() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSave(payload) {
  if (typeof window === 'undefined') return;
  try {
    const safePhotos = Array.isArray(payload.capturedPhotos)
      ? payload.capturedPhotos.slice(-8)
      : [];
    const serializable = {
      ...payload,
      capturedPhotos: safePhotos,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(serializable));
  } catch {
    // Retry without base64 photos if localStorage quota is tight
    try {
      const stripped = { ...payload, capturedPhotos: [], savedAt: Date.now() };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(stripped));
    } catch {
      // Ignore storage errors gracefully
    }
  }
}

export function clearSave() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}
