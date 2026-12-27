import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTex(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function finalizeDataTex(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function wrapSet(
  map: THREE.CanvasTexture,
  normalMap: THREE.CanvasTexture,
  roughnessMap: THREE.CanvasTexture
): PbrTextureSet {
  return {
    map,
    normalMap,
    roughnessMap,
    dispose() {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

// Fast seeded deterministic hash for seamless periodic noise
function hash2(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function tileableValueNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, period, seed);
  const b = hash2(ix + 1, iy, period, seed);
  const c = hash2(ix, iy + 1, period, seed);
  const d = hash2(ix + 1, iy + 1, period, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function buildFbmHeightfield(size: number, basePeriod: number, octaves: number, seed: number): Float32Array {
  const field = new Float32Array(size * size);
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const row = y * size;
      for (let x = 0; x < size; x++) {
        field[row + x] += tileableValueNoise(x / size, v, period, seed + o * 31) * amp;
      }
    }
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  const inv = 1 / norm;
  for (let i = 0; i < field.length; i++) field[i] *= inv;
  return field;
}

// Sobel filter converting a seamless heightfield into a crisp Tangent-Space OpenGL normal map
function heightToNormalCanvas(height: Float32Array, size: number, strength = 2.6): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const at = (x: number, y: number) => height[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const idx = (y * size + x) * 4;
      d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function heightToRoughnessCanvas(
  height: Float32Array,
  size: number,
  minRough: number,
  maxRough: number,
  invert = false
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const h = invert ? 1 - height[i] : height[i];
    const v = Math.round(Math.max(0, Math.min(1, minRough + (maxRough - minRough) * h)) * 255);
    const idx = i * 4;
    d[idx] = v;
    d[idx + 1] = v;
    d[idx + 2] = v;
    d[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r * 255, c.g * 255, c.b * 255];
}

// ===== HIGH-RESOLUTION MEADOW GROUND PBR SET (512 -> tiled crisp 5x5 across island) =====
export function createMeadowPbrSet(
  baseHex: string,
  lightHex: string,
  darkHex: string,
  accentFlowerHex: string,
  anisotropy = 4,
  seed = 11
): PbrTextureSet {
  const size = 512;
  const fbm = buildFbmHeightfield(size, 6, 4, seed);
  const micro = buildFbmHeightfield(size, 24, 3, seed + 101);
  const height = new Float32Array(size * size);
  const [cA_r, cA_g, cA_b] = hexToRgb(darkHex);
  const [cB_r, cB_g, cB_b] = hexToRgb(baseHex);
  const [cC_r, cC_g, cC_b] = hexToRgb(lightHex);

  const [albedo, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let i = 0; i < size * size; i++) {
    const n = fbm[i] * 0.68 + micro[i] * 0.32;
    height[i] = n;
    let r: number, g: number, b: number;
    if (n < 0.5) {
      const t = n * 2;
      r = cA_r + (cB_r - cA_r) * t;
      g = cA_g + (cB_g - cA_g) * t;
      b = cA_b + (cB_b - cA_b) * t;
    } else {
      const t = (n - 0.5) * 2;
      r = cB_r + (cC_r - cB_r) * t;
      g = cB_g + (cC_g - cB_g) * t;
      b = cB_b + (cC_b - cB_b) * t;
    }
    const idx = i * 4;
    d[idx] = Math.min(255, Math.max(0, Math.round(r)));
    d[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
    d[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
    d[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // Layer fine painted grass blade tufts directly into albedo + subtle height bumps
  ctx.lineCap = 'round';
  for (let i = 0; i < 3200; i++) {
    const x = hash2(i, 3, 4096, seed) * size;
    const y = hash2(i, 17, 4096, seed) * size;
    const blades = 2 + (i % 3);
    const col = i % 3 === 0 ? lightHex : i % 3 === 1 ? baseHex : darkHex;
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.25 + (i % 5) * 0.08;
    ctx.lineWidth = 1.0 + (i % 3) * 0.4;
    for (let b = 0; b < blades; b++) {
      const ang = -Math.PI / 2 + ((b - (blades - 1) / 2) * 0.38) + (hash2(i + b, 9, 4096, seed) - 0.5) * 0.35;
      const len = 5 + hash2(i, b + 21, 4096, seed) * 9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(ang) * len * 0.55, y + Math.sin(ang) * len * 0.55, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
    const hx = Math.floor(x) % size;
    const hy = Math.floor(y) % size;
    height[hy * size + hx] = Math.min(1, height[hy * size + hx] + 0.16);
  }

  // Tiny wild clover leaves & fallen blossom specks
  ctx.globalAlpha = 0.52;
  for (let i = 0; i < 280; i++) {
    const x = hash2(i, 53, 4096, seed) * size;
    const y = hash2(i, 79, 4096, seed) * size;
    ctx.fillStyle = i % 4 === 0 ? accentFlowerHex : i % 4 === 1 ? '#fff7e8' : i % 4 === 2 ? lightHex : '#ffe4f0';
    ctx.beginPath();
    ctx.ellipse(x, y, 1.8 + (i % 2) * 0.9, 1.2 + (i % 2) * 0.6, i * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const normalCanvas = heightToNormalCanvas(height, size, 3.2);
  const roughCanvas = heightToRoughnessCanvas(height, size, 0.72, 0.96, true);
  return wrapSet(
    finalizeColorTex(albedo, 5, 5, anisotropy),
    finalizeDataTex(normalCanvas, 5, 5, anisotropy),
    finalizeDataTex(roughCanvas, 5, 5, anisotropy)
  );
}

// ===== HAND-LAID COBBLESTONE PBR SET (TRUE HEIGHTFIELD -> SOBEL NORMAL & ROUGHNESS) =====
export function createCobblePbrSet(anisotropy = 4, tintHex = '#dfd1c5'): PbrTextureSet {
  const size = 512;
  const fbm = buildFbmHeightfield(size, 8, 4, 33);
  const height = new Float32Array(size * size);
  const [albedo, ctx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  // Mossy mortar base
  ctx.fillStyle = '#6f745c';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#efefef'; // rough mortar
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size; i++) height[i] = 0.08 + fbm[i] * 0.16;

  // Soft mossy patches in joints
  for (let i = 0; i < 360; i++) {
    const x = hash2(i, 1, 2048, 77) * size;
    const y = hash2(i, 2, 2048, 77) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 134, 78, 0.34)' : 'rgba(66, 98, 58, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, 4 + hash2(i, 3, 2048, 77) * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const baseCol = new THREE.Color(tintHex);
  const rows = 8;
  const cols = 5;
  const cellW = size / cols;
  const cellH = size / rows;

  const drawStone = (cx: number, cy: number, w: number, h: number, seedId: number) => {
    const rad = 11 + (seedId % 4) * 2;
    const shadeOff = (hash2(seedId, 5, 1024, 91) - 0.5) * 0.14;
    const cTop = baseCol.clone().offsetHSL(0, (hash2(seedId, 8, 1024, 91) - 0.5) * 0.05, shadeOff + 0.06);
    const cBot = baseCol.clone().offsetHSL(0, 0, shadeOff - 0.08);
    const grad = ctx.createLinearGradient(cx, cy - h / 2, cx, cy + h / 2);
    grad.addColorStop(0, cTop.getStyle());
    grad.addColorStop(1, cBot.getStyle());

    // Albedo stone face
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, rad);
    ctx.fill();

    // Subtle stone grain speckles & bevel highlight
    ctx.strokeStyle = 'rgba(255, 248, 238, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h - 4, rad - 1);
    ctx.stroke();

    ctx.fillStyle = 'rgba(65, 52, 46, 0.16)';
    for (let s = 0; s < 10; s++) {
      const sx = cx + (hash2(seedId * 13 + s, 1, 2048, 12) - 0.5) * (w - 14);
      const sy = cy + (hash2(seedId * 13 + s, 2, 2048, 12) - 0.5) * (h - 12);
      ctx.beginPath();
      ctx.arc(sx, sy, 1 + (s % 2) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth glossy stone roughness (darker in roughnessMap -> slight sunlight sheen)
    const rVal = Math.round(135 + hash2(seedId, 11, 1024, 91) * 45);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.beginPath();
    rCtx.roundRect(cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h - 4, rad);
    rCtx.fill();

    // Smooth pillowed height profile for Sobel normal map
    const x0 = Math.max(0, Math.floor(cx - w / 2));
    const x1 = Math.min(size - 1, Math.ceil(cx + w / 2));
    const y0 = Math.max(0, Math.floor(cy - h / 2));
    const y1 = Math.min(size - 1, Math.ceil(cy + h / 2));
    const hw = w * 0.5;
    const hh = h * 0.5;
    for (let py = y0; py <= y1; py++) {
      const dy = Math.abs(py - cy) / hh;
      for (let px = x0; px <= x1; px++) {
        const dx = Math.abs(px - cx) / hw;
        const corner = Math.max(dx, dy);
        if (corner <= 1.0) {
          const edge = Math.pow(Math.max(0, 1 - Math.pow(corner, 4)), 0.5);
          const hv = 0.25 + edge * 0.62 + fbm[py * size + px] * 0.13;
          height[py * size + px] = Math.max(height[py * size + px], hv);
        }
      }
    }
  };

  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 0 ? 0 : cellW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const seedId = row * 31 + ((col + cols) % cols) * 7 + 5;
      const cx = col * cellW + offset + cellW * 0.5 + (hash2(col, row, 16, 44) - 0.5) * 6;
      const cy = row * cellH + cellH * 0.5 + (hash2(row, col, 16, 55) - 0.5) * 4;
      const w = cellW - 11;
      const h = cellH - 10;
      drawStone(cx, cy, w, h, seedId);
    }
  }

  const normalCanvas = heightToNormalCanvas(height, size, 4.4);
  return wrapSet(
    finalizeColorTex(albedo, 3, 3, anisotropy),
    finalizeDataTex(normalCanvas, 3, 3, anisotropy),
    finalizeDataTex(roughC, 3, 3, anisotropy)
  );
}

// ===== FURROWED TREE BARK PBR SET =====
export function createBarkPbrSet(baseHex = '#6b4736', anisotropy = 4): PbrTextureSet {
  const size = 256;
  const fbm = buildFbmHeightfield(size, 6, 4, 59);
  const height = new Float32Array(size * size);
  const [albedo, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const [br, bg, bb] = hexToRgb(baseHex);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const furrow = Math.sin(u * Math.PI * 16 + fbm[y * size + x] * 7.5) * 0.5 + 0.5;
      const detail = tileableValueNoise(u, v * 0.5, 18, 22);
      const h = Math.max(0, Math.min(1, furrow * 0.65 + detail * 0.25 + fbm[y * size + x] * 0.2));
      height[y * size + x] = h;
      const shade = 0.58 + h * 0.62;
      const idx = (y * size + x) * 4;
      d[idx] = Math.min(255, Math.round(br * shade));
      d[idx + 1] = Math.min(255, Math.round(bg * shade));
      d[idx + 2] = Math.min(255, Math.round(bb * shade));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle green moss tufts on lower creases
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = 'rgba(104, 148, 86, 0.24)';
    ctx.beginPath();
    ctx.ellipse(hash2(i, 4, 512, 81) * size, hash2(i, 9, 512, 81) * size, 4 + (i % 6), 8 + (i % 10), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const normalCanvas = heightToNormalCanvas(height, size, 4.8);
  const roughCanvas = heightToRoughnessCanvas(height, size, 0.82, 0.98, true);
  return wrapSet(
    finalizeColorTex(albedo, 1, 2, anisotropy),
    finalizeDataTex(normalCanvas, 1, 2, anisotropy),
    finalizeDataTex(roughCanvas, 1, 2, anisotropy)
  );
}

// ===== STRATIFIED CLIFF ROCK PBR SET =====
export function createRockPbrSet(baseHex = '#7c6b70', anisotropy = 4): PbrTextureSet {
  const size = 512;
  const fbm = buildFbmHeightfield(size, 6, 5, 19);
  const height = new Float32Array(size * size);
  const [albedo, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const [br, bg, bb] = hexToRgb(baseHex);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const v = y / size;
      const strata = Math.sin((v * 14 + fbm[i] * 2.2) * Math.PI) * 0.5 + 0.5;
      const ridge = 1 - Math.abs(fbm[i] * 2 - 1);
      const h = Math.max(0, Math.min(1, strata * 0.42 + ridge * 0.38 + fbm[i] * 0.28));
      height[i] = h;
      const shade = 0.62 + h * 0.6;
      const idx = i * 4;
      d[idx] = Math.min(255, Math.round(br * shade));
      d[idx + 1] = Math.min(255, Math.round(bg * shade));
      d[idx + 2] = Math.min(255, Math.round(bb * shade));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle vertical fracture cracks
  ctx.strokeStyle = 'rgba(32, 22, 34, 0.34)';
  ctx.lineWidth = 2.2;
  for (let c = 0; c < 18; c++) {
    let x = hash2(c, 1, 512, 66) * size;
    let y = hash2(c, 2, 512, 66) * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (hash2(c * 9 + s, 3, 512, 66) - 0.5) * 28;
      y += 18 + hash2(c * 9 + s, 4, 512, 66) * 20;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const normalCanvas = heightToNormalCanvas(height, size, 4.5);
  const roughCanvas = heightToRoughnessCanvas(height, size, 0.72, 0.96, true);
  return wrapSet(
    finalizeColorTex(albedo, 3, 2, anisotropy),
    finalizeDataTex(normalCanvas, 3, 2, anisotropy),
    finalizeDataTex(roughCanvas, 3, 2, anisotropy)
  );
}

// ===== WOOD PLANK PBR SET =====
export function createWoodPbrSet(baseHex = '#8d5d43', anisotropy = 4): PbrTextureSet {
  const size = 256;
  const fbm = buildFbmHeightfield(size, 6, 3, 41);
  const height = new Float32Array(size * size);
  const [albedo, ctx] = makeCanvas(size, size);
  const [br, bg, bb] = hexToRgb(baseHex);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const planks = 6;
  const ph = size / planks;

  for (let y = 0; y < size; y++) {
    const pIdx = Math.floor(y / ph);
    const py = (y % ph) / ph;
    const seam = py < 0.06 || py > 0.94 ? 0.25 : 1.0;
    const plankShift = (hash2(pIdx, 7, 16, 23) - 0.5) * 0.14;
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const grain = Math.sin((py * 10 + fbm[i] * 3.8 + pIdx * 1.9) * Math.PI) * 0.5 + 0.5;
      const h = (0.38 + grain * 0.42 + fbm[i] * 0.2) * seam;
      height[i] = h;
      const shade = (0.72 + grain * 0.34 + plankShift) * (seam < 1 ? 0.52 : 1.0);
      const idx = i * 4;
      d[idx] = Math.min(255, Math.round(br * shade));
      d[idx + 1] = Math.min(255, Math.round(bg * shade));
      d[idx + 2] = Math.min(255, Math.round(bb * shade));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle brass/iron nail heads at plank ends
  ctx.fillStyle = 'rgba(42, 30, 24, 0.72)';
  for (let p = 0; p < planks; p++) {
    const ny = p * ph + ph * 0.5;
    for (const nx of [14, size - 14]) {
      ctx.beginPath();
      ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const normalCanvas = heightToNormalCanvas(height, size, 3.8);
  const roughCanvas = heightToRoughnessCanvas(height, size, 0.58, 0.88, true);
  return wrapSet(
    finalizeColorTex(albedo, 1, 1, anisotropy),
    finalizeDataTex(normalCanvas, 1, 1, anisotropy),
    finalizeDataTex(roughCanvas, 1, 1, anisotropy)
  );
}

// ===== SCALLOPED ROOF SHINGLE PBR SET =====
export function createRoofShinglePbrSet(baseHex: string, accentHex: string, anisotropy = 4): PbrTextureSet {
  const size = 512;
  const height = new Float32Array(size * size);
  const [albedo, ctx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);
  ctx.fillStyle = '#4a1d32';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 10;
  const tw = size / cols;
  const th = size / rows;

  for (let row = 0; row < rows; row++) {
    const shift = row % 2 === 0 ? 0 : tw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * tw + shift;
      const y = row * th;
      const pick = hash2(col + 10, row, 64, 15) > 0.38 ? baseHex : accentHex;
      const c = new THREE.Color(pick);
      const grad = ctx.createLinearGradient(x, y, x, y + th);
      grad.addColorStop(0, c.clone().offsetHSL(0, 0, 0.08).getStyle());
      grad.addColorStop(1, c.clone().offsetHSL(0, 0, -0.1).getStyle());
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 1, tw - 4, th + 2, [3, 3, 14, 14]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 10, 26, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glazed top edge sheen
      const rv = Math.round(115 + hash2(col + 5, row + 3, 64, 15) * 45);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.beginPath();
      rCtx.roundRect(x + 3, y + 2, tw - 6, th - 2, [3, 3, 13, 13]);
      rCtx.fill();

      // Bevel step height for overlapping shadow normal
      const x0 = Math.max(0, Math.floor(x + 2));
      const x1 = Math.min(size - 1, Math.ceil(x + tw - 2));
      const y0 = Math.max(0, Math.floor(y + 1));
      const y1 = Math.min(size - 1, Math.ceil(y + th));
      for (let py = y0; py <= y1; py++) {
        const ty = (py - y0) / Math.max(1, y1 - y0);
        for (let px = x0; px <= x1; px++) {
          const tx = Math.abs((px - (x0 + x1) * 0.5) / ((x1 - x0) * 0.5 + 0.01));
          const hv = Math.min(1, 0.25 + ty * 0.58 + (1 - tx * tx) * 0.18);
          height[py * size + px] = hv;
        }
      }
    }
  }

  const normalCanvas = heightToNormalCanvas(height, size, 4.2);
  return wrapSet(
    finalizeColorTex(albedo, 2, 2, anisotropy),
    finalizeDataTex(normalCanvas, 2, 2, anisotropy),
    finalizeDataTex(roughC, 2, 2, anisotropy)
  );
}

// ===== SUBTLE STUCCO PLASTER / VEINED MARBLE PBR SET =====
export function createPlasterPbrSet(baseHex = '#fff4e8', anisotropy = 4, veined = false): PbrTextureSet {
  const size = 256;
  const fbm = buildFbmHeightfield(size, 6, 4, veined ? 105 : 73);
  const height = new Float32Array(size * size);
  const [albedo, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const [br, bg, bb] = hexToRgb(baseHex);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      let h = fbm[i];
      let shade = 0.9 + h * 0.16;
      if (veined) {
        const vein = Math.pow(1 - Math.abs(Math.sin((x / size * 4 + y / size * 2 + fbm[i] * 3.2) * Math.PI)), 10);
        shade -= vein * 0.16;
        h = 0.65 - vein * 0.3 + fbm[i] * 0.2;
      }
      height[i] = h;
      const idx = i * 4;
      d[idx] = Math.min(255, Math.round(br * shade));
      d[idx + 1] = Math.min(255, Math.round(bg * shade));
      d[idx + 2] = Math.min(255, Math.round(bb * shade));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const normalCanvas = heightToNormalCanvas(height, size, veined ? 1.8 : 2.6);
  const roughCanvas = heightToRoughnessCanvas(height, size, veined ? 0.22 : 0.72, veined ? 0.45 : 0.92, true);
  return wrapSet(
    finalizeColorTex(albedo, 2, 2, anisotropy),
    finalizeDataTex(normalCanvas, 2, 2, anisotropy),
    finalizeDataTex(roughCanvas, 2, 2, anisotropy)
  );
}

// ===== SEAMLESS WATER RIPPLE NORMAL MAP =====
export function createWaterNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const fbmA = buildFbmHeightfield(size, 6, 4, 211);
  const fbmB = buildFbmHeightfield(size, 10, 3, 307);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const wave = Math.sin((x / size) * Math.PI * 6 + fbmA[i] * 4) * 0.18 + Math.cos((y / size) * Math.PI * 8 + fbmB[i] * 3) * 0.14;
      height[i] = Math.max(0, Math.min(1, fbmA[i] * 0.55 + fbmB[i] * 0.35 + wave + 0.1));
    }
  }
  const normalCanvas = heightToNormalCanvas(height, size, 3.6);
  return finalizeDataTex(normalCanvas, 3, 3, anisotropy);
}

// ===== SILKY WATERFALL STREAM TEXTURE =====
export function createWaterFlowTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(130, 224, 255, 0.72)');
  grad.addColorStop(0.5, 'rgba(182, 240, 255, 0.92)');
  grad.addColorStop(1, 'rgba(130, 224, 255, 0.72)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Layered translucent foam ribbons
  for (let i = 0; i < 120; i++) {
    const x = hash2(i, 3, 512, 88) * 256;
    const y = hash2(i, 7, 512, 88) * 512;
    const len = 36 + hash2(i, 11, 512, 88) * 110;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(218, 246, 255, 0.42)';
    ctx.lineWidth = 1.2 + (i % 4) * 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (hash2(i, 13, 512, 88) - 0.5) * 6, y + len);
    ctx.stroke();
    if (y + len > 512) {
      ctx.beginPath();
      ctx.moveTo(x, y - 512);
      ctx.lineTo(x, y + len - 512);
      ctx.stroke();
    }
  }
  return finalizeColorTex(canvas, 1, 2, anisotropy);
}

// ===== ALPHA-CUTOUT PAINTED BOTANICAL CARDS =====

// Multi-petal blossom spray card for cherry / sakura / memory trees!
export function createBlossomSprayTexture(foliageHex = '#ff8ec6', anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const baseCol = new THREE.Color(foliageHex);
  const twigCol = '#5c3c31';

  // Delicate internal twigs
  ctx.strokeStyle = twigCol;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 224);
  ctx.quadraticCurveTo(120, 150, 128, 60);
  ctx.moveTo(126, 170);
  ctx.quadraticCurveTo(75, 135, 52, 108);
  ctx.moveTo(126, 165);
  ctx.quadraticCurveTo(175, 130, 204, 102);
  ctx.stroke();

  // Small crisp dark-green accent leaves peeking behind blossoms
  for (let l = 0; l < 10; l++) {
    const a = (l / 10) * Math.PI * 2 + 0.2;
    const lx = 128 + Math.cos(a) * (42 + (l % 3) * 20);
    const ly = 122 + Math.sin(a) * (36 + (l % 2) * 22);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a + 0.5);
    ctx.fillStyle = l % 2 === 0 ? '#5c9c62' : '#4a8552';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7ec482';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Lush cluster of 15 painted 5-petal blossoms with shaded inner throats & golden stamens
  const blossomSpots: [number, number, number][] = [
    [128, 126, 26], [88, 102, 23], [168, 98, 22], [116, 72, 24], [150, 68, 20],
    [62, 138, 21], [192, 136, 22], [96, 154, 24], [160, 156, 24], [128, 178, 20],
    [76, 68, 18], [182, 62, 18], [128, 36, 19], [46, 104, 17], [210, 104, 17],
  ];
  blossomSpots.forEach(([bx, by, br], idx) => {
    const shade = ((idx % 4) - 1.5) * 0.06;
    const petalOuter = baseCol.clone().offsetHSL(0.015 * (idx % 3 - 1), 0.04, 0.14 + shade).getStyle();
    const petalInner = baseCol.clone().offsetHSL(-0.02, 0.08, -0.06 + shade).getStyle();
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(idx * 0.55);
    for (let p = 0; p < 5; p++) {
      ctx.save();
      ctx.rotate((p / 5) * Math.PI * 2);
      const grad = ctx.createRadialGradient(0, -br * 0.25, 2, 0, -br * 0.65, br * 0.85);
      grad.addColorStop(0, petalInner);
      grad.addColorStop(0.65, petalOuter);
      grad.addColorStop(1, '#fff5fa');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-br * 0.42, -br * 0.35, -br * 0.45, -br * 0.92, -br * 0.08, -br * 0.95);
      ctx.lineTo(0, -br * 0.78);
      ctx.lineTo(br * 0.08, -br * 0.95);
      ctx.bezierCurveTo(br * 0.45, -br * 0.92, br * 0.42, -br * 0.35, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    // Warm stamen center
    ctx.fillStyle = '#ffd86b';
    ctx.beginPath();
    ctx.arc(0, 0, br * 0.16, 0, Math.PI * 2);
    ctx.fill();
    for (let st = 0; st < 5; st++) {
      const sa = (st / 5) * Math.PI * 2;
      ctx.fillStyle = '#fff1b5';
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * br * 0.22, Math.sin(sa) * br * 0.22, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// Feathery evergreen pine needle bough spray card
export function createPineBoughTexture(colorHex = '#3e7853', anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const base = new THREE.Color(colorHex);
  const dark = base.clone().offsetHSL(0, 0.04, -0.14).getStyle();
  const light = base.clone().offsetHSL(0.02, -0.02, 0.12).getStyle();

  // Central twig stem
  ctx.strokeStyle = '#5a3a29';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 240);
  ctx.lineTo(128, 26);
  ctx.stroke();

  // Radiating fine pine needles along stem
  ctx.lineCap = 'round';
  for (let row = 0; row < 28; row++) {
    const t = row / 27;
    const y = 228 - t * 195;
    const spread = (1 - t * 0.72) * 96;
    for (const dir of [-1, 1]) {
      for (let sub = 0; sub < 3; sub++) {
        ctx.strokeStyle = (row + sub) % 3 === 0 ? light : (row + sub) % 3 === 1 ? base.getStyle() : dark;
        ctx.lineWidth = 2.6 - t * 0.6;
        const len = spread * (0.72 + (sub % 2) * 0.34);
        const angle = dir * (0.65 + sub * 0.18 - t * 0.25);
        ctx.beginPath();
        ctx.moveTo(128, y);
        ctx.lineTo(128 + Math.sin(angle) * len, y - Math.cos(angle) * len * 0.78);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// Crisp painted grass tuft card for lush ground cover!
export function createGrassTuftTexture(baseHex = '#62a85f', tipHex = '#a8e07c', anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 9; i++) {
    const bx = 22 + (i / 8) * 84 + (hash2(i, 4, 64, 19) - 0.5) * 10;
    const h = 58 + hash2(i, 8, 64, 19) * 58;
    const lean = ((i - 4) * 9) + (hash2(i, 12, 64, 19) - 0.5) * 16;
    const grad = ctx.createLinearGradient(bx, 126, bx + lean, 126 - h);
    grad.addColorStop(0, baseHex);
    grad.addColorStop(1, tipHex);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - 5.5, 128);
    ctx.quadraticCurveTo(bx + lean * 0.4 - 2, 128 - h * 0.55, bx + lean, 128 - h);
    ctx.quadraticCurveTo(bx + lean * 0.4 + 3, 128 - h * 0.55, bx + 5.5, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// Painted wildflower cluster card (stem + leaves + detailed 5-petal blossom!)
export function createWildflowerTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  // Stems
  ctx.strokeStyle = '#538f52';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const stems: [number, number, number][] = [[64, 34, 64], [42, 56, 56], [88, 52, 72]];
  stems.forEach(([tx, ty, bx]) => {
    ctx.beginPath();
    ctx.moveTo(bx, 126);
    ctx.quadraticCurveTo((bx + tx) * 0.5, (126 + ty) * 0.5 + 8, tx, ty);
    ctx.stroke();
  });
  // Base leaves
  ctx.fillStyle = '#5da15a';
  ctx.beginPath();
  ctx.ellipse(48, 108, 16, 7, -0.5, 0, Math.PI * 2);
  ctx.ellipse(80, 108, 16, 7, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // White tintable petals (tinted per instance via InstancedMesh.setColorAt!)
  stems.forEach(([fx, fy], idx) => {
    const r = idx === 0 ? 18 : 13;
    ctx.save();
    ctx.translate(fx, fy);
    for (let p = 0; p < 5; p++) {
      ctx.save();
      ctx.rotate((p / 5) * Math.PI * 2 + idx * 0.4);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.58, r * 0.42, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffd15c';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// ===== LEGACY SIMPLE HELPERS (still used by awnings & sky dome) =====
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(22, 12, 34, 0.62)');
  grad.addColorStop(0.45, 'rgba(22, 12, 34, 0.28)');
  grad.addColorStop(1, 'rgba(22, 12, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyGradientTexture(topHex: string, bottomHex: string, isNight = false): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.48, new THREE.Color(topHex).lerp(new THREE.Color(bottomHex), 0.65).getStyle());
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  if (isNight) {
    // Dreamy soft aurora ribbons across the upper sky
    for (let band = 0; band < 2; band++) {
      const ag = ctx.createLinearGradient(0, 90 + band * 40, 1024, 180 + band * 30);
      ag.addColorStop(0, 'rgba(130, 175, 255, 0)');
      ag.addColorStop(0.35, band === 0 ? 'rgba(182, 138, 255, 0.16)' : 'rgba(116, 224, 215, 0.12)');
      ag.addColorStop(0.68, 'rgba(255, 162, 224, 0.14)');
      ag.addColorStop(1, 'rgba(130, 175, 255, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, 120 + band * 35);
      for (let x = 0; x <= 1024; x += 64) {
        ctx.lineTo(x, 120 + band * 35 + Math.sin(x * 0.012 + band) * 32);
      }
      ctx.lineTo(1024, 230 + band * 35);
      ctx.lineTo(0, 230 + band * 35);
      ctx.closePath();
      ctx.fill();
    }

    // Soft glowing crescent moon halo
    const moonGrad = ctx.createRadialGradient(260, 130, 8, 260, 130, 115);
    moonGrad.addColorStop(0, 'rgba(255, 252, 232, 0.92)');
    moonGrad.addColorStop(0.24, 'rgba(220, 205, 255, 0.36)');
    moonGrad.addColorStop(1, 'rgba(220, 205, 255, 0)');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(140, 10, 240, 240);

    for (let i = 0; i < 420; i++) {
      const x = hash2(i, 1, 2048, 303) * 1024;
      const y = hash2(i, 2, 2048, 303) * 295;
      const r = 0.6 + hash2(i, 3, 2048, 303) * 2.1;
      ctx.fillStyle = `rgba(255, 248, 224, ${0.35 + hash2(i, 4, 2048, 303) * 0.65})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (i % 20 === 0) {
        ctx.strokeStyle = 'rgba(255, 248, 224, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - 6, y);
        ctx.lineTo(x + 6, y);
        ctx.moveTo(x, y - 6);
        ctx.lineTo(x, y + 6);
        ctx.stroke();
      }
    }
  } else {
    // Radiant warm sun bloom on horizon + soft airy cirrus wisps
    const sunGrad = ctx.createRadialGradient(512, 228, 12, 512, 228, 250);
    sunGrad.addColorStop(0, 'rgba(255, 254, 236, 0.9)');
    sunGrad.addColorStop(0.3, 'rgba(255, 230, 194, 0.42)');
    sunGrad.addColorStop(1, 'rgba(255, 230, 194, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(250, 0, 524, 480);

    for (let i = 0; i < 42; i++) {
      const cx = hash2(i, 1, 2048, 404) * 1024;
      const cy = 165 + hash2(i, 2, 2048, 404) * 175;
      const w = 52 + hash2(i, 3, 2048, 404) * 95;
      const h = 12 + hash2(i, 4, 2048, 404) * 24;
      ctx.fillStyle = 'rgba(255, 252, 255, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.24, cy - h * 0.48, w * 0.52, h * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStripedAwningTexture(colorA: string, colorB: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  for (let i = 0; i < 8; i++) {
    const grad = ctx.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
    const base = i % 2 === 0 ? colorA : colorB;
    grad.addColorStop(0, new THREE.Color(base).offsetHSL(0, 0, -0.06).getStyle());
    grad.addColorStop(0.5, base);
    grad.addColorStop(1, new THREE.Color(base).offsetHSL(0, 0, -0.06).getStyle());
    ctx.fillStyle = grad;
    ctx.fillRect(i * 32, 0, 32, 256);
  }
  // Subtle woven fabric horizontal threads
  ctx.fillStyle = 'rgba(40, 20, 30, 0.05)';
  for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 256, 1);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
