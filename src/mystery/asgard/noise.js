/**
 * Deterministic seeded PRNG and multi-frequency noise utilities
 * for the floating continent of Asgard.
 * Every phase shares the exact same seed & mathematical surface functions
 * so city, palace, rivers, and bridges remain permanently grounded.
 */

export const ASGARD_SEED = 420771;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Fast deterministic integer hashes
function hash2(ix, iz, seed = ASGARD_SEED) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function hash3(ix, iy, iz, seed = ASGARD_SEED) {
  let h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function valueNoise2D(x, z, seed = ASGARD_SEED) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fz = fade(z - iz);

  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);

  return lerp(lerp(a, b, fx), lerp(c, d, fx), fz) * 2 - 1;
}

export function valueNoise3D(x, y, z, seed = ASGARD_SEED) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const fz = fade(z - iz);

  const n000 = hash3(ix, iy, iz, seed);
  const n100 = hash3(ix + 1, iy, iz, seed);
  const n010 = hash3(ix, iy + 1, iz, seed);
  const n110 = hash3(ix + 1, iy + 1, iz, seed);
  const n001 = hash3(ix, iy, iz + 1, seed);
  const n101 = hash3(ix + 1, iy, iz + 1, seed);
  const n011 = hash3(ix, iy + 1, iz + 1, seed);
  const n111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const nx00 = lerp(n000, n100, fx);
  const nx10 = lerp(n010, n110, fx);
  const nx01 = lerp(n001, n101, fx);
  const nx11 = lerp(n011, n111, fx);
  const nxy0 = lerp(nx00, nx10, fy);
  const nxy1 = lerp(nx01, nx11, fy);
  return lerp(nxy0, nxy1, fz) * 2 - 1;
}

export function fbm2D(x, z, octaves = 5, lacunarity = 2.04, gain = 0.5, seed = ASGARD_SEED) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, z * freq, seed + i * 197) * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / Math.max(norm, 1e-6);
}

export function ridgedFbm2D(x, z, octaves = 5, lacunarity = 2.12, gain = 0.52, seed = ASGARD_SEED + 73) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(valueNoise2D(x * freq, z * freq, seed + i * 251));
    const ridge = n * n;
    sum += ridge * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / Math.max(norm, 1e-6);
}

export function fbm3D(x, y, z, octaves = 4, lacunarity = 2.05, gain = 0.5, seed = ASGARD_SEED + 313) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise3D(x * freq, y * freq, z * freq, seed + i * 139) * amp;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / Math.max(norm, 1e-6);
}

export function warpedFbm2D(x, z, octaves = 5, warpStrength = 0.65, seed = ASGARD_SEED + 509) {
  const wx = fbm2D(x * 0.8 + 3.7, z * 0.8 - 1.9, 3, 2.0, 0.5, seed + 17);
  const wz = fbm2D(x * 0.8 - 4.3, z * 0.8 + 2.8, 3, 2.0, 0.5, seed + 83);
  return fbm2D(x + wx * warpStrength, z + wz * warpStrength, octaves, 2.03, 0.5, seed);
}

/** Distance from a point (x,z) to a quadratic/polyline curve for carved rivers & valleys */
export function distToPolyline2D(x, z, pts) {
  let minD2 = Infinity;
  let bestT = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const abx = bx - ax;
    const abz = bz - az;
    const len2 = abx * abx + abz * abz || 1;
    const t = clamp(((x - ax) * abx + (z - az) * abz) / len2, 0, 1);
    const px = ax + abx * t;
    const pz = az + abz * t;
    const dx = x - px;
    const dz = z - pz;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD2) {
      minD2 = d2;
      bestT = (i + t) / (pts.length - 1);
    }
  }
  return { dist: Math.sqrt(minD2), t: bestT };
}
