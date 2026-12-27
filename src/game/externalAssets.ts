import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type HdriStatus = 'idle' | 'loading' | 'loaded' | 'fallback' | 'error';

export interface AssetLoadStats {
  worldId: string;
  modelsQueued: number;
  modelsLoaded: number;
  modelsFailed: number;
  texturesQueued: number;
  texturesLoaded: number;
  texturesFailed: number;
  hdriStatus: HdriStatus;
  activeRequests: number;
  errors: string[];
  lastUpdatedMs: number;
}

export interface QuaterniusModelPlacement {
  file: string;
  world: string;
  x: number;
  y?: number;
  z: number;
  h: number;
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  castShadow?: boolean;
}

interface QuaterniusManifest {
  source?: string;
  license?: string;
  models?: QuaterniusModelPlacement[];
}

// Exclusive external asset directory for Quaternius — Medieval Village MegaKit (CC0 1.0)
// Source: https://quaternius.com/packs/medievalvillagemegakit.html
export const QUATERNIUS_BASE_URL = '/assets/quaternius/medieval_village';
const QUATERNIUS_MANIFEST_URL = `${QUATERNIUS_BASE_URL}/manifest.json`;

const gltfLoader = new GLTFLoader();
const gltfCache = new Map<string, Promise<THREE.Group>>();
let manifestPromise: Promise<QuaterniusModelPlacement[]> | null = null;

// ===== Lightweight Asset Loading Progress & Error Tracker =====
let activeWorldToken = 0;
const statsListeners = new Set<(s: AssetLoadStats) => void>();
let stats: AssetLoadStats = createEmptyStats('');

function createEmptyStats(worldId: string): AssetLoadStats {
  return {
    worldId,
    modelsQueued: 0,
    modelsLoaded: 0,
    modelsFailed: 0,
    texturesQueued: 0,
    texturesLoaded: 0,
    texturesFailed: 0,
    hdriStatus: 'fallback', // Built-in lightweight RoomEnvironment (zero external HDRI download)
    activeRequests: 0,
    errors: [],
    lastUpdatedMs: performance.now(),
  };
}

let notifyScheduled = false;
function emitStats() {
  stats.lastUpdatedMs = performance.now();
  if (notifyScheduled) return;
  notifyScheduled = true;
  window.setTimeout(() => {
    notifyScheduled = false;
    const snap: AssetLoadStats = { ...stats, errors: [...stats.errors] };
    statsListeners.forEach((fn) => fn(snap));
  }, 50);
}

function recordError(msg: string) {
  if (!stats.errors.includes(msg) && stats.errors.length < 24) {
    stats.errors.push(msg);
  }
  emitStats();
}

export function resetWorldAssetStats(worldId: string): number {
  activeWorldToken += 1;
  stats = createEmptyStats(worldId);
  emitStats();
  return activeWorldToken;
}

export function getAssetLoadStats(): AssetLoadStats {
  return { ...stats, errors: [...stats.errors] };
}

export function subscribeAssetStats(listener: (s: AssetLoadStats) => void): () => void {
  statsListeners.add(listener);
  listener(getAssetLoadStats());
  return () => {
    statsListeners.delete(listener);
  };
}

function loadQuaterniusManifest(): Promise<QuaterniusModelPlacement[]> {
  if (manifestPromise) return manifestPromise;
  manifestPromise = fetch(QUATERNIUS_MANIFEST_URL)
    .then(async (res) => {
      if (!res.ok) return [];
      const data = (await res.json()) as QuaterniusManifest;
      return Array.isArray(data.models) ? data.models : [];
    })
    .catch(() => []);
  return manifestPromise;
}

function loadGltfTemplate(url: string, anisotropy = 4): Promise<THREE.Group> {
  const existing = gltfCache.get(url);
  if (existing) return existing;

  stats.activeRequests += 1;
  emitStats();

  const p = new Promise<THREE.Group>((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const sm = m as THREE.MeshStandardMaterial;
            if (sm.map) sm.map.anisotropy = anisotropy;
            if (sm.normalMap) sm.normalMap.anisotropy = anisotropy;
            if (sm.roughnessMap) sm.roughnessMap.anisotropy = anisotropy;
            if (sm.alphaTest > 0 || (sm.map && sm.transparent)) {
              sm.side = THREE.DoubleSide;
            }
          });
        });
        resolve(root);
      },
      undefined,
      (err) => {
        gltfCache.delete(url);
        reject(err);
      }
    );
  }).finally(() => {
    stats.activeRequests = Math.max(0, stats.activeRequests - 1);
    emitStats();
  });

  gltfCache.set(url, p);
  return p;
}

function normalizeAndPlace(
  template: THREE.Group,
  targetHeight: number,
  castShadow: boolean
): THREE.Group {
  const obj = template.clone(true);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = size.y > 0.0001 ? targetHeight / size.y : 1.0;
  const pivot = new THREE.Group();
  obj.position.set(-center.x, -box.min.y, -center.z);
  obj.scale.setScalar(1);
  pivot.scale.setScalar(scale);
  pivot.add(obj);

  pivot.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
  });

  return pivot;
}

/**
 * Loads and places any Quaternius Medieval Village MegaKit .glb/.gltf models
 * listed for `worldId` inside /public/assets/quaternius/medieval_village/manifest.json.
 * Zero network requests for heavy textures or HDRIs when the manifest is empty.
 */
export async function placeQuaterniusVillageModels(
  worldId: string,
  targetGroup: THREE.Group,
  anisotropy: number,
  isDisposed: () => boolean
): Promise<void> {
  const token = activeWorldToken;
  const all = await loadQuaterniusManifest();
  if (isDisposed() || token !== activeWorldToken) return;

  const placements = all.filter((m) => m.world === worldId && m.file && !m.file.includes('..'));
  if (placements.length === 0) return;

  stats.modelsQueued += placements.length;
  emitStats();

  for (const pl of placements) {
    if (isDisposed() || token !== activeWorldToken) return;
    const url = `${QUATERNIUS_BASE_URL}/${encodeURIComponent(pl.file).replace(/%2F/g, '/')}`;
    try {
      const template = await loadGltfTemplate(url, anisotropy);
      if (isDisposed() || token !== activeWorldToken) return;
      const inst = normalizeAndPlace(template, pl.h, pl.castShadow ?? true);
      inst.position.set(pl.x, pl.y ?? 0, pl.z);
      inst.rotation.set(pl.rotX ?? 0, pl.rotY ?? 0, pl.rotZ ?? 0);
      targetGroup.add(inst);
      stats.modelsLoaded += 1;
      emitStats();
    } catch {
      stats.modelsFailed += 1;
      recordError(`Quaternius model missing or failed: ${pl.file}`);
    }
  }
}

export function clearUnusedExternalCaches(): void {
  gltfCache.clear();
  manifestPromise = null;
}
