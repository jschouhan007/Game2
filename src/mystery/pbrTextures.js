import * as THREE from 'three';

/**
 * Layered Procedural PBR Material & Texture Generator.
 * Synthesizes paired sRGB albedo + linear roughness + linear bump/normal maps
 * on offscreen canvases, caches every texture/material, sets max anisotropy,
 * and disposes cleanly on unmount.
 */
function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

export class PBRMaterialLibrary {
  constructor(renderer) {
    this.maxAniso = renderer ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 4;
    this.textures = [];
    this.materials = new Map();
    this.baseMaterials = new Map();
  }

  _register(tex, isColor = true, repeat = [1, 1]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.anisotropy = this.maxAniso;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  _cached(key, builder) {
    if (this.materials.has(key)) return this.materials.get(key);
    const mat = builder();
    this.materials.set(key, mat);
    return mat;
  }

  /**
   * Shares the heavy generated canvas/normal GPU Source across all repeat variants.
   * Only lightweight Texture wrappers are cloned to hold distinct repeat settings.
   */
  _cachedTiled(baseKey, repeat, builder) {
    const fullKey = `${baseKey}@@${repeat[0]}_${repeat[1]}`;
    if (this.materials.has(fullKey)) return this.materials.get(fullKey);
    if (!this.baseMaterials.has(baseKey)) {
      const baseMat = builder();
      this.baseMaterials.set(baseKey, baseMat);
      this.materials.set(fullKey, baseMat);
      return baseMat;
    }
    const baseMat = this.baseMaterials.get(baseKey);
    const mat = baseMat.clone();
    const cloneMap = (t) => {
      if (!t) return null;
      const c = t.clone();
      c.source = t.source;
      c.wrapS = THREE.RepeatWrapping;
      c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(repeat[0], repeat[1]);
      c.anisotropy = this.maxAniso;
      c.colorSpace = t.colorSpace;
      c.needsUpdate = true;
      this.textures.push(c);
      return c;
    };
    if (baseMat.map) mat.map = cloneMap(baseMat.map);
    if (baseMat.normalMap) mat.normalMap = cloneMap(baseMat.normalMap);
    if (baseMat.roughnessMap) mat.roughnessMap = cloneMap(baseMat.roughnessMap);
    this.materials.set(fullKey, mat);
    return mat;
  }

  /** Build a paired height canvas -> tangent normal map canvas texture (capped at 256px for fast CPU & low VRAM). */
  _heightToNormal(heightCanvas, strength = 2.0, repeat = [1, 1]) {
    const srcW = heightCanvas.width;
    const srcH = heightCanvas.height;
    const w = Math.min(256, srcW);
    const h = Math.min(256, srcH);
    let hCtx;
    if (w !== srcW || h !== srcH) {
      const scaled = makeCanvas(w, h);
      scaled.ctx.drawImage(heightCanvas, 0, 0, w, h);
      hCtx = scaled.ctx;
    } else {
      hCtx = heightCanvas.getContext('2d');
    }
    const src = hCtx.getImageData(0, 0, w, h).data;
    const { c, ctx } = makeCanvas(w, h);
    const out = ctx.createImageData(w, h);
    const d = out.data;

    const inv255 = 1 / 255;
    for (let y = 0; y < h; y++) {
      const ym = ((y === 0 ? h - 1 : y - 1) * w) << 2;
      const y0 = (y * w) << 2;
      const yp = ((y === h - 1 ? 0 : y + 1) * w) << 2;
      for (let x = 0; x < w; x++) {
        const xm = (x === 0 ? w - 1 : x - 1) << 2;
        const xp = (x === w - 1 ? 0 : x + 1) << 2;
        const dx = (src[y0 + xp] - src[y0 + xm]) * inv255 * strength;
        const dy = (src[yp + (x << 2)] - src[ym + (x << 2)]) * inv255 * strength;
        const invLen = 1 / (Math.sqrt(dx * dx + dy * dy + 1) || 1);
        const i = y0 + (x << 2);
        d[i] = ((-dx * invLen) * 0.5 + 0.5) * 255;
        d[i + 1] = ((-dy * invLen) * 0.5 + 0.5) * 255;
        d[i + 2] = (invLen * 0.5 + 0.5) * 255;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
    return this._register(new THREE.CanvasTexture(c), false, repeat);
  }

  wetAsphalt(repeat = [8, 4]) {
    return this._cachedTiled('wetAsphalt', repeat, () => {
      const size = 512;
      const rand = seededRandom(1101);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cR, ctx: r } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);

      a.fillStyle = '#252930'; a.fillRect(0, 0, size, size);
      r.fillStyle = '#8b8b8b'; r.fillRect(0, 0, size, size);
      h.fillStyle = '#808080'; h.fillRect(0, 0, size, size);

      // Damp sheen patches
      for (let i = 0; i < 24; i++) {
        const gx = rand() * size; const gy = rand() * size; const rad = 35 + rand() * 85;
        const gR = r.createRadialGradient(gx, gy, 4, gx, gy, rad);
        gR.addColorStop(0, 'rgba(38,38,38,0.85)'); // wet low roughness
        gR.addColorStop(1, 'rgba(135,135,135,0)');
        r.fillStyle = gR; r.fillRect(0, 0, size, size);

        const gA = a.createRadialGradient(gx, gy, 4, gx, gy, rad);
        gA.addColorStop(0, 'rgba(18,22,28,0.45)');
        gA.addColorStop(1, 'rgba(37,41,48,0)');
        a.fillStyle = gA; a.fillRect(0, 0, size, size);
      }

      // Mineral aggregate grit
      for (let i = 0; i < 4200; i++) {
        const x = rand() * size; const y = rand() * size; const v = Math.floor(30 + rand() * 38);
        a.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        a.fillRect(x, y, 2, 2);
        const hv = Math.floor(95 + rand() * 75);
        h.fillStyle = `rgb(${hv},${hv},${hv})`;
        h.fillRect(x, y, 2, 2);
      }

      // Hairline tar cracks
      a.strokeStyle = 'rgba(12,14,18,0.65)';
      a.lineWidth = 1.6;
      for (let c = 0; c < 4; c++) {
        let cx = rand() * size; let cy = rand() * size;
        a.beginPath(); a.moveTo(cx, cy);
        for (let s = 0; s < 10; s++) {
          cx += (rand() - 0.5) * 42; cy += (rand() - 0.5) * 42;
          a.lineTo(cx, cy);
        }
        a.stroke();
      }

      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        roughnessMap: this._register(new THREE.CanvasTexture(cR), false, repeat),
        normalMap: this._heightToNormal(cH, 2.2, repeat),
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.72,
        metalness: 0.08,
      });
    });
  }

  wetStonePaving(repeat = [6, 6], tint = '#52575b') {
    return this._cachedTiled(`wetStone_${tint}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(2207);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cR, ctx: r } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);

      a.fillStyle = '#25292b'; a.fillRect(0, 0, size, size);
      r.fillStyle = '#c8c8c8'; r.fillRect(0, 0, size, size);
      h.fillStyle = '#282828'; h.fillRect(0, 0, size, size);

      const base = new THREE.Color(tint);
      const rows = 4; const cols = 4;
      const rw = size / rows; const cw = size / cols;
      for (let ry = 0; ry < rows; ry++) {
        const off = (ry % 2) * (cw * 0.5);
        for (let cx = -1; cx <= cols; cx++) {
          const x = cx * cw + off + 4;
          const y = ry * rw + 4;
          const bw = cw - 8; const bh = rw - 8;
          const j = (rand() - 0.5) * 0.14;
          const col = base.clone().offsetHSL(0, (rand() - 0.5) * 0.04, j);
          a.fillStyle = `#${col.getHexString()}`;
          a.fillRect(x, y, bw, bh);
          // Subtle speckle
          for (let k = 0; k < 55; k++) {
            const sx = x + rand() * bw; const sy = y + rand() * bh;
            a.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
            a.fillRect(sx, sy, 3, 2);
          }
          const rv = Math.floor(72 + rand() * 88);
          r.fillStyle = `rgb(${rv},${rv},${rv})`;
          r.fillRect(x, y, bw, bh);
          const hv = Math.floor(175 + rand() * 40);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(x, y, bw, bh);
        }
      }
      // Subtle wet puddles across paving
      for (let i = 0; i < 8; i++) {
        const gx = rand() * size; const gy = rand() * size; const rad = 32 + rand() * 68;
        const gR = r.createRadialGradient(gx, gy, 5, gx, gy, rad);
        gR.addColorStop(0, 'rgba(24,24,24,0.85)');
        gR.addColorStop(1, 'rgba(120,120,120,0)');
        r.fillStyle = gR; r.fillRect(0, 0, size, size);
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        roughnessMap: this._register(new THREE.CanvasTexture(cR), false, repeat),
        normalMap: this._heightToNormal(cH, 3.0, repeat),
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.78,
        metalness: 0.06,
      });
    });
  }

  lobbyMarble(repeat = [6, 5]) {
    return this._cachedTiled('lobbyMarble', repeat, () => {
      const size = 512;
      const rand = seededRandom(3311);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cR, ctx: r } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);

      a.fillStyle = '#3b3530'; a.fillRect(0, 0, size, size);
      r.fillStyle = '#707070'; r.fillRect(0, 0, size, size);
      h.fillStyle = '#505050'; h.fillRect(0, 0, size, size);

      const n = 4; const step = size / n;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const isDark = (x + y) % 2 === 1;
          a.fillStyle = isDark ? '#323438' : '#e0d6c5';
          a.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
          // Delicate marble veining
          a.strokeStyle = isDark ? 'rgba(200,195,185,0.16)' : 'rgba(95,84,72,0.18)';
          a.lineWidth = 1.4;
          for (let v = 0; v < 4; v++) {
            a.beginPath();
            let vx = x * step + rand() * step; let vy = y * step;
            a.moveTo(vx, vy);
            for (let s = 0; s < 5; s++) {
              vx += (rand() - 0.5) * 32; vy += step / 5;
              a.lineTo(Math.max(x * step + 2, Math.min((x + 1) * step - 2, vx)), Math.min((y + 1) * step - 2, vy));
            }
            a.stroke();
          }
          r.fillStyle = isDark ? '#323232' : '#424242';
          r.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
          h.fillStyle = '#d8d8d8';
          h.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        roughnessMap: this._register(new THREE.CanvasTexture(cR), false, repeat),
        normalMap: this._heightToNormal(cH, 1.4, repeat),
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.36,
        metalness: 0.08,
      });
    });
  }

  woodPlanks(baseHex = '#6b472d', repeat = [4, 4]) {
    return this._cachedTiled(`wood_${baseHex}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(4423 + baseHex.charCodeAt(2));
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cR, ctx: r } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);

      const base = new THREE.Color(baseHex);
      a.fillStyle = '#241810'; a.fillRect(0, 0, size, size);
      r.fillStyle = '#c0c0c0'; r.fillRect(0, 0, size, size);
      h.fillStyle = '#303030'; h.fillRect(0, 0, size, size);

      const planks = 8; const ph = size / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph + 2;
        const c = base.clone().offsetHSL(0, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.11);
        a.fillStyle = `#${c.getHexString()}`;
        a.fillRect(0, y, size, ph - 3);

        // Wood grain lines
        for (let g = 0; g < 16; g++) {
          const gy = y + rand() * (ph - 4);
          a.strokeStyle = rand() > 0.5 ? 'rgba(20,10,4,0.16)' : 'rgba(255,220,180,0.08)';
          a.lineWidth = 1;
          a.beginPath();
          a.moveTo(0, gy);
          a.bezierCurveTo(size * 0.3, gy + (rand() - 0.5) * 8, size * 0.7, gy + (rand() - 0.5) * 8, size, gy);
          a.stroke();
        }
        // Plank end joint
        const jx = Math.floor(rand() * size);
        a.fillStyle = 'rgba(18,10,6,0.65)';
        a.fillRect(jx, y, 2, ph - 3);

        const rv = Math.floor(105 + rand() * 55);
        r.fillStyle = `rgb(${rv},${rv},${rv})`;
        r.fillRect(0, y, size, ph - 3);
        const hv = Math.floor(185 + rand() * 35);
        h.fillStyle = `rgb(${hv},${hv},${hv})`;
        h.fillRect(0, y, size, ph - 3);
      }

      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        roughnessMap: this._register(new THREE.CanvasTexture(cR), false, repeat),
        normalMap: this._heightToNormal(cH, 2.0, repeat),
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.64,
        metalness: 0.04,
      });
    });
  }

  subwayTile(repeat = [6, 3], tint = '#e2e6e4') {
    return this._cachedTiled(`subway_${tint}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(5501);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cR, ctx: r } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);

      a.fillStyle = '#8b9294'; a.fillRect(0, 0, size, size);
      r.fillStyle = '#d4d4d4'; r.fillRect(0, 0, size, size);
      h.fillStyle = '#404040'; h.fillRect(0, 0, size, size);

      const base = new THREE.Color(tint);
      const rows = 8; const cols = 4;
      const rh = size / rows; const cw = size / cols;
      for (let ry = 0; ry < rows; ry++) {
        const off = (ry % 2) * (cw * 0.5);
        for (let cx = -1; cx <= cols; cx++) {
          const x = cx * cw + off + 3; const y = ry * rh + 3;
          const col = base.clone().offsetHSL(0, 0, (rand() - 0.5) * 0.04);
          a.fillStyle = `#${col.getHexString()}`;
          a.fillRect(x, y, cw - 6, rh - 6);
          r.fillStyle = '#363636';
          r.fillRect(x, y, cw - 6, rh - 6);
          h.fillStyle = '#e5e5e5';
          h.fillRect(x, y, cw - 6, rh - 6);
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        roughnessMap: this._register(new THREE.CanvasTexture(cR), false, repeat),
        normalMap: this._heightToNormal(cH, 2.2, repeat),
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.34,
        metalness: 0.05,
      });
    });
  }

  quarryTile(repeat = [6, 6]) {
    return this._cachedTiled('quarry', repeat, () => {
      const size = 512;
      const rand = seededRandom(5599);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cR, ctx: r } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);

      a.fillStyle = '#2d2927'; a.fillRect(0, 0, size, size);
      r.fillStyle = '#d0d0d0'; r.fillRect(0, 0, size, size);
      h.fillStyle = '#404040'; h.fillRect(0, 0, size, size);

      const n = 8; const step = size / n;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const v = 0.02 * (rand() - 0.5);
          const col = new THREE.Color('#6f4a3c').offsetHSL(0, v, (rand() - 0.5) * 0.09);
          a.fillStyle = `#${col.getHexString()}`;
          a.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
          const rv = Math.floor(110 + rand() * 55);
          r.fillStyle = `rgb(${rv},${rv},${rv})`;
          r.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
          h.fillStyle = '#d0d0d0';
          h.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        roughnessMap: this._register(new THREE.CanvasTexture(cR), false, repeat),
        normalMap: this._heightToNormal(cH, 2.0, repeat),
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.65,
        metalness: 0.04,
      });
    });
  }

  plasterWall(colorHex = '#d5c9b8', repeat = [2, 1], roughness = 0.88) {
    return this._cachedTiled(`plaster_${colorHex}_${roughness}`, repeat, () => {
      const size = 256;
      const rand = seededRandom(6619 + colorHex.charCodeAt(1));
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      a.fillStyle = colorHex; a.fillRect(0, 0, size, size);
      h.fillStyle = '#808080'; h.fillRect(0, 0, size, size);
      for (let i = 0; i < 650; i++) {
        const x = rand() * size; const y = rand() * size; const sz = 4 + rand() * 14;
        a.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(20,16,12,0.04)';
        a.fillRect(x, y, sz, sz);
        const hv = Math.floor(110 + rand() * 36);
        h.fillStyle = `rgb(${hv},${hv},${hv})`;
        h.fillRect(x, y, sz * 0.6, sz * 0.6);
      }
      // Subtle lower grime gradient for real architectural wear
      const grad = a.createLinearGradient(0, size * 0.65, 0, size);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(18,14,10,0.16)');
      a.fillStyle = grad; a.fillRect(0, 0, size, size);

      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 1.2, repeat),
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness,
        metalness: 0.02,
      });
    });
  }

  brickFacade(colorHex = '#6c3b30', repeat = [4, 2]) {
    return this._cachedTiled(`brick_${colorHex}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(7703);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      a.fillStyle = '#4c4640'; a.fillRect(0, 0, size, size);
      h.fillStyle = '#383838'; h.fillRect(0, 0, size, size);
      const base = new THREE.Color(colorHex);
      const rows = 12; const cols = 6;
      const rh = size / rows; const cw = size / cols;
      for (let ry = 0; ry < rows; ry++) {
        const off = (ry % 2) * (cw * 0.5);
        for (let cx = -1; cx <= cols; cx++) {
          const col = base.clone().offsetHSL(0, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.12);
          a.fillStyle = `#${col.getHexString()}`;
          a.fillRect(cx * cw + off + 3, ry * rh + 3, cw - 6, rh - 6);
          const hv = Math.floor(175 + rand() * 55);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(cx * cw + off + 3, ry * rh + 3, cw - 6, rh - 6);
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 2.8, repeat),
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.86,
        metalness: 0.04,
      });
    });
  }

  concreteFloor(repeat = [6, 3]) {
    return this._cachedTiled('concrete', repeat, () => {
      const size = 512;
      const rand = seededRandom(8807);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cR, ctx: r } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);

      a.fillStyle = '#5c6266'; a.fillRect(0, 0, size, size);
      r.fillStyle = '#b4b4b4'; r.fillRect(0, 0, size, size);
      h.fillStyle = '#808080'; h.fillRect(0, 0, size, size);
      for (let i = 0; i < 1600; i++) {
        const x = rand() * size; const y = rand() * size; const sz = 2 + rand() * 14;
        a.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(18,22,26,0.05)';
        a.fillRect(x, y, sz, sz);
        const rv = Math.floor(135 + rand() * 80);
        r.fillStyle = `rgb(${rv},${rv},${rv})`;
        r.fillRect(x, y, sz, sz);
        const hv = Math.floor(105 + rand() * 48);
        h.fillStyle = `rgb(${hv},${hv},${hv})`;
        h.fillRect(x, y, sz * 0.5, sz * 0.5);
      }
      // Subtle expansion seams
      a.strokeStyle = 'rgba(25,28,32,0.45)'; a.lineWidth = 2;
      a.strokeRect(2, 2, size - 4, size - 4);
      a.beginPath(); a.moveTo(size / 2, 0); a.lineTo(size / 2, size); a.stroke();

      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        roughnessMap: this._register(new THREE.CanvasTexture(cR), false, repeat),
        normalMap: this._heightToNormal(cH, 1.4, repeat),
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughness: 0.78,
        metalness: 0.06,
      });
    });
  }

  soilAndGrass(repeat = [6, 6]) {
    return this._cachedTiled('gardenGround', repeat, () => {
      const size = 512;
      const rand = seededRandom(9901);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      a.fillStyle = '#2c412b'; a.fillRect(0, 0, size, size);
      h.fillStyle = '#707070'; h.fillRect(0, 0, size, size);
      for (let i = 0; i < 3600; i++) {
        const x = rand() * size; const y = rand() * size;
        const g = Math.floor(54 + rand() * 42);
        a.fillStyle = `rgb(${Math.floor(g * 0.65)},${g},${Math.floor(g * 0.55)})`;
        a.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 4);
        const hv = Math.floor(90 + rand() * 110);
        h.fillStyle = `rgb(${hv},${hv},${hv})`;
        h.fillRect(x, y, 2, 3);
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 1.8, repeat),
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughness: 0.92,
        metalness: 0.02,
      });
    });
  }

  brushedSteel(repeat = [2, 2]) {
    return this._cachedTiled('steel', repeat, () => {
      const size = 256;
      const rand = seededRandom(3003);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      a.fillStyle = '#b4bcc2'; a.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y++) {
        const v = Math.floor(170 + (rand() - 0.5) * 32);
        a.fillStyle = `rgba(${v},${v + 3},${v + 6},0.45)`;
        a.fillRect(0, y, size, 1);
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        roughness: 0.28,
        metalness: 0.88,
      });
    });
  }

  brass() {
    return this._cached('brass', () => new THREE.MeshStandardMaterial({
      color: 0xc89a45, roughness: 0.28, metalness: 0.88,
    }));
  }

  darkIron() {
    return this._cached('darkIron', () => new THREE.MeshStandardMaterial({
      color: 0x24282e, roughness: 0.44, metalness: 0.78,
    }));
  }

  fabric(hex = '#5e2f38') {
    return this._cached(`fabric_${hex}`, () => {
      const size = 128;
      const { c, ctx } = makeCanvas(size, size);
      ctx.fillStyle = hex; ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 2) {
        ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, y, size, 1);
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(c), true, [3, 3]),
        roughness: 0.9,
        metalness: 0.02,
      });
    });
  }

  glass(tint = 0x9ec0d4, opacity = 0.28) {
    return this._cached(`glass_${tint}_${opacity}`, () => new THREE.MeshPhysicalMaterial({
      color: tint,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }));
  }

  signTexture(text, { bg = '#151920', fg = '#f3d28f', sub = '', border = '#c89a45', width = 512, height = 160 } = {}) {
    const key = `sign_${text}_${bg}_${fg}_${sub}_${width}x${height}`;
    if (this.materials.has(key)) return this.materials.get(key);
    const { c, ctx } = makeCanvas(width, height);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
    if (border) {
      ctx.strokeStyle = border; ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, width - 20, height - 20);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(18, 18, width - 36, height - 36);
    }
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fontSize = sub ? Math.min(48, Math.floor(width / Math.max(8, text.length * 0.72))) : Math.min(54, Math.floor(width / Math.max(7, text.length * 0.68)));
    ctx.font = `700 ${fontSize}px Georgia, serif`;
    ctx.fillText(text, width / 2, sub ? height * 0.42 : height * 0.52);
    if (sub) {
      ctx.fillStyle = '#d7d1c4';
      ctx.font = `600 ${Math.max(16, Math.floor(fontSize * 0.42))}px sans-serif`;
      ctx.fillText(sub, width / 2, height * 0.72);
    }
    const tex = this._register(new THREE.CanvasTexture(c), true, [1, 1]);
    tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.12 });
    this.materials.set(key, mat);
    return mat;
  }

  cctvTexture() {
    const key = 'cctv_screen';
    if (this.materials.has(key)) return this.materials.get(key);
    const { c, ctx } = makeCanvas(512, 256);
    ctx.fillStyle = '#0c1416'; ctx.fillRect(0, 0, 512, 256);
    // Static scanline bars
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(90,150,155,0.08)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = '#3b6f75'; ctx.lineWidth = 4; ctx.strokeRect(8, 8, 496, 240);
    ctx.fillStyle = '#7ad0d6'; ctx.font = 'bold 20px monospace';
    ctx.fillText('CAM 03 · SERVICE CORRIDOR', 26, 40);
    ctx.fillStyle = '#e56f5c'; ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SIGNAL LOST', 256, 128);
    ctx.fillStyle = '#d7e2e4'; ctx.font = '22px monospace';
    ctx.fillText('GAP: 19:12:10 — 19:26:04', 256, 174);
    const tex = this._register(new THREE.CanvasTexture(c), true, [1, 1]);
    tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.35,
    });
    this.materials.set(key, mat);
    return mat;
  }

  whiteboardTexture() {
    const key = 'prep_whiteboard';
    if (this.materials.has(key)) return this.materials.get(key);
    const { c, ctx } = makeCanvas(512, 320);
    ctx.fillStyle = '#f2f0ea'; ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#1f2937'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText('JEETU SURPRISE — PLAN', 24, 42);
    ctx.strokeStyle = '#b9384e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(24, 52); ctx.lineTo(380, 52); ctx.stroke();
    ctx.font = '19px sans-serif'; ctx.fillStyle = '#2c3540';
    const items = [
      '19:05  Bakery van -> side door!',
      '19:12  Chiller alarm! Move cart fast',
      '19:18  Slip past CAM 03 w/ Vikram',
      '19:28  Apple break w/ cow (name: Jeetu)',
      '19:40  ROOFTOP LIGHTS ON — HIDE!',
    ];
    items.forEach((txt, i) => ctx.fillText(txt, 28, 96 + i * 42));
    ctx.fillStyle = '#9d2b3e'; ctx.font = 'italic bold 20px Georgia, serif';
    ctx.fillText('Do NOT let her see the rooftop early!', 28, 294);
    const tex = this._register(new THREE.CanvasTexture(c), true, [1, 1]);
    tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.05 });
    this.materials.set(key, mat);
    return mat;
  }

  wetFootprintsTexture() {
    const key = 'wet_footprints';
    if (this.materials.has(key)) return this.materials.get(key);
    const { c, ctx } = makeCanvas(256, 512);
    ctx.clearRect(0, 0, 256, 512);
    for (let i = 0; i < 6; i++) {
      const x = i % 2 === 0 ? 96 : 160;
      const y = 450 - i * 74;
      ctx.fillStyle = `rgba(22,28,36,${0.28 + i * 0.04})`;
      ctx.beginPath(); ctx.ellipse(x, y, 16, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y + 36, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
    const tex = this._register(new THREE.CanvasTexture(c), true, [1, 1]);
    tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshStandardMaterial({
      map: tex, transparent: true, opacity: 0.85, roughness: 0.14, metalness: 0.25, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    this.materials.set(key, mat);
    return mat;
  }

  cobblestoneLane(repeat = [10, 3], tint = '#68625c') {
    return this._cachedTiled(`cobble_${tint}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(1409);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      // Deep earthy mortar bed so every cobble reads crisply in bright daylight
      a.fillStyle = '#332c26'; a.fillRect(0, 0, size, size);
      h.fillStyle = '#1f1f1f'; h.fillRect(0, 0, size, size);
      // Authentic European porphyry palette: slate, basalt, warm granite, dusty rose & ochre-brown
      const palette = [
        new THREE.Color(tint),
        new THREE.Color('#5a5f68'), // blue-slate granite
        new THREE.Color('#7a6655'), // warm umber sandstone
        new THREE.Color('#705a54'), // dusty porphyry rose
        new THREE.Color('#4f5157'), // aged basalt
        new THREE.Color('#86715b'), // sunlit ochre-granite
      ];
      const rows = 14; const cols = 10;
      const rh = size / rows; const cw = size / cols;
      for (let ry = 0; ry < rows; ry++) {
        const off = (ry % 2) * (cw * 0.48);
        for (let cx = -1; cx <= cols + 1; cx++) {
          const jitterX = (rand() - 0.5) * 4;
          const jitterY = (rand() - 0.5) * 2.5;
          const x = cx * cw + off + 4 + jitterX;
          const y = ry * rh + 3 + jitterY;
          const bw = cw - 7 + (rand() - 0.5) * 3;
          const bh = rh - 6;
          const pick = palette[Math.floor(rand() * palette.length)];
          const col = pick.clone().offsetHSL((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.08);
          a.fillStyle = `#${col.getHexString()}`;
          a.beginPath();
          a.roundRect(x, y, bw, bh, 7);
          a.fill();
          // Fine granite mineral speckle
          for (let s = 0; s < 10; s++) {
            a.fillStyle = rand() > 0.5 ? 'rgba(255,244,224,0.08)' : 'rgba(20,16,12,0.14)';
            a.fillRect(x + 3 + rand() * (bw - 6), y + 3 + rand() * (bh - 6), 2.5, 2.5);
          }
          // Subtle sunlit bevel crown highlight & dark lower rim
          a.fillStyle = 'rgba(255,242,218,0.16)';
          a.beginPath();
          a.roundRect(x + 3, y + 2, bw - 6, bh * 0.34, 4);
          a.fill();
          a.fillStyle = 'rgba(18,14,10,0.22)';
          a.beginPath();
          a.roundRect(x + 2, y + bh * 0.72, bw - 4, bh * 0.24, 3);
          a.fill();

          const hv = Math.floor(170 + rand() * 65);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.beginPath();
          h.roundRect(x, y, bw, bh, 7);
          h.fill();
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 3.6, repeat),
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughness: 0.86,
        metalness: 0.03,
      });
    });
  }

  footpathFlagstone(repeat = [12, 2], baseHex = '#b5835c') {
    return this._cachedTiled(`flagstone_${baseHex}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(3319);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      // Warm shaded mortar seams with slight earthy tint
      a.fillStyle = '#4e3f33'; a.fillRect(0, 0, size, size);
      h.fillStyle = '#262626'; h.fillRect(0, 0, size, size);
      const palette = [
        new THREE.Color(baseHex),
        new THREE.Color('#c28f67'), // sunlit honey terracotta
        new THREE.Color('#a67554'), // warm sienna sandstone
        new THREE.Color('#b88968'), // blush rose-buff
        new THREE.Color('#9c7a5f'), // aged taupe flagstone
      ];
      const rows = 4; const cols = 4;
      const rh = size / rows; const cw = size / cols;
      for (let ry = 0; ry < rows; ry++) {
        const off = (ry % 2) * (cw * 0.5);
        for (let cx = -1; cx <= cols + 1; cx++) {
          const x = cx * cw + off + 5;
          const y = ry * rh + 5;
          const bw = cw - 10; const bh = rh - 10;
          const pick = palette[Math.floor(rand() * palette.length)];
          const col = pick.clone().offsetHSL((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.07);
          a.fillStyle = `#${col.getHexString()}`;
          a.beginPath();
          a.roundRect(x, y, bw, bh, 5);
          a.fill();
          // Sandstone grain speckle
          for (let k = 0; k < 70; k++) {
            a.fillStyle = rand() > 0.5 ? 'rgba(255,244,224,0.07)' : 'rgba(42,28,18,0.1)';
            a.fillRect(x + rand() * bw, y + rand() * bh, 3, 2);
          }
          // Subtle warm bevel along top-left edges
          a.fillStyle = 'rgba(255,240,214,0.12)';
          a.fillRect(x + 3, y + 3, bw - 6, 6);
          a.fillStyle = 'rgba(38,26,16,0.16)';
          a.fillRect(x + 3, y + bh - 8, bw - 6, 5);

          const hv = Math.floor(175 + rand() * 45);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.beginPath();
          h.roundRect(x, y, bw, bh, 5);
          h.fill();
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 2.8, repeat),
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.88,
        metalness: 0.02,
      });
    });
  }

  halfTimberWall(plasterHex = '#efe6d5', beamHex = '#4b3322', repeat = [2, 1]) {
    return this._cachedTiled(`halftimber_${plasterHex}_${beamHex}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(2617 + plasterHex.charCodeAt(1));
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      a.fillStyle = plasterHex; a.fillRect(0, 0, size, size);
      h.fillStyle = '#909090'; h.fillRect(0, 0, size, size);
      // Rich hand-troweled lime plaster mottling & trowel arcs
      for (let i = 0; i < 900; i++) {
        const px = rand() * size; const py = rand() * size; const sz = 5 + rand() * 22;
        a.fillStyle = rand() > 0.5 ? 'rgba(255,252,240,0.06)' : 'rgba(55,40,28,0.05)';
        a.fillRect(px, py, sz, sz * 0.7);
      }
      const drawBeam = (x, y, w, bh) => {
        // Subtle ambient occlusion shadow on plaster beneath/around timber
        a.fillStyle = 'rgba(24,16,10,0.18)';
        a.fillRect(x - 3, y + 3, w + 6, bh + 5);
        a.fillStyle = beamHex; a.fillRect(x, y, w, bh);
        // Subtle wood-grain streaks inside oak beams
        a.fillStyle = 'rgba(255,235,205,0.07)';
        if (w >= bh) {
          for (let g = 0; g < 4; g++) a.fillRect(x, y + 3 + g * (bh / 4), w, 2);
        } else {
          for (let g = 0; g < 3; g++) a.fillRect(x + 3 + g * (w / 3), y, 2, bh);
        }
        a.fillStyle = 'rgba(255,232,200,0.11)'; a.fillRect(x + 2, y + 2, Math.max(2, w - 4), 3);
        a.fillStyle = 'rgba(15,10,6,0.32)'; a.fillRect(x, y + bh - 4, w, 4);
        h.fillStyle = '#efefef'; h.fillRect(x, y, w, bh);
      };
      // Horizontal sills & plates
      drawBeam(0, 0, size, 28);
      drawBeam(0, size * 0.48 - 14, size, 28);
      drawBeam(0, size - 28, size, 28);
      // Vertical studs
      for (const vx of [0, 120, 248, 376, size - 24]) {
        drawBeam(vx, 0, 24, size);
      }
      // Classic diagonal medieval braces with subtle edge bevel
      const drawDiag = (x0, y0, x1, y1) => {
        a.strokeStyle = 'rgba(24,16,10,0.22)'; a.lineWidth = 27; a.lineCap = 'butt';
        a.beginPath(); a.moveTo(x0, y0 + 2); a.lineTo(x1, y1 + 2); a.stroke();
        a.strokeStyle = beamHex; a.lineWidth = 22;
        a.beginPath(); a.moveTo(x0, y0); a.lineTo(x1, y1); a.stroke();
        a.strokeStyle = 'rgba(255,232,200,0.09)'; a.lineWidth = 3;
        a.beginPath(); a.moveTo(x0, y0 - 7); a.lineTo(x1, y1 - 7); a.stroke();
        h.strokeStyle = '#ececec'; h.lineWidth = 22;
        h.beginPath(); h.moveTo(x0, y0); h.lineTo(x1, y1); h.stroke();
      };
      drawDiag(12, size - 16, 132, size * 0.5);
      drawDiag(size - 12, size - 16, 388, size * 0.5);
      drawDiag(132, size * 0.48, 12, 16);
      drawDiag(388, size * 0.48, size - 12, 16);

      // Authentic oak mortise pegs at beam intersections
      a.fillStyle = '#24170f';
      for (const vx of [12, 132, 260, 388, size - 12]) {
        for (const vy of [14, size * 0.48, size - 14]) {
          a.beginPath(); a.arc(vx - 5, vy - 5, 3, 0, Math.PI * 2); a.fill();
          a.beginPath(); a.arc(vx + 5, vy + 5, 3, 0, Math.PI * 2); a.fill();
        }
      }

      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 3.0, repeat),
        normalScale: new THREE.Vector2(0.92, 0.92),
        roughness: 0.85,
        metalness: 0.02,
      });
    });
  }

  paintedShopWindow(theme = 'books') {
    return this._cached(`shopwin_${theme}`, () => {
      const w = 512; const h = 384;
      const { c, ctx } = makeCanvas(w, h);
      // Warm interior ambient gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (theme === 'guildhall') {
        bg.addColorStop(0, '#1f3b5c'); bg.addColorStop(0.5, '#2b4d73'); bg.addColorStop(1, '#1a2d45');
      } else {
        bg.addColorStop(0, '#3a2b22'); bg.addColorStop(0.55, '#594232'); bg.addColorStop(1, '#2d2018');
      }
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

      if (theme === 'books') {
        // Warm library shelves packed with colorful vintage gold-spined books
        const cols = ['#8c2b3a', '#2c546e', '#3c6e4b', '#b88232', '#613c5c', '#c7a468', '#424854'];
        for (let r = 0; r < 3; r++) {
          const sy = 100 + r * 92;
          ctx.fillStyle = '#382417'; ctx.fillRect(18, sy, w - 36, 12);
          let bx = 26;
          while (bx < w - 42) {
            const bw = 18 + ((bx * 7 + r * 13) % 16);
            const bh = 58 + ((bx * 3 + r * 11) % 24);
            ctx.fillStyle = cols[(bx + r) % cols.length];
            ctx.fillRect(bx, sy - bh, bw - 2, bh);
            ctx.fillStyle = '#e8c468';
            ctx.fillRect(bx + 2, sy - bh + 10, bw - 6, 3);
            ctx.fillRect(bx + 2, sy - 14, bw - 6, 3);
            bx += bw;
          }
        }
        // Brass desk lamp & globe silhouette in front display
        ctx.fillStyle = '#d4a64a';
        ctx.beginPath(); ctx.arc(385, 290, 38, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4e8ea8';
        ctx.beginPath(); ctx.arc(385, 290, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5a8f5e';
        ctx.beginPath(); ctx.arc(376, 282, 14, 0, Math.PI * 2); ctx.fill();
      } else if (theme === 'florist') {
        // Soft sunlit greenhouse panes behind botanical pots & bouquets
        ctx.fillStyle = 'rgba(220,245,220,0.22)'; ctx.fillRect(16, 16, w - 32, h - 32);
        const blooms = ['#e84a70', '#f5be38', '#9b6ed1', '#f7f2e8', '#f2784b'];
        ctx.fillStyle = '#523828'; ctx.fillRect(20, 290, w - 40, 18);
        for (let i = 0; i < 6; i++) {
          const px = 66 + i * 74;
          // Terracotta pot
          ctx.fillStyle = '#b85c3c';
          ctx.beginPath(); ctx.moveTo(px - 22, 290); ctx.lineTo(px + 22, 290); ctx.lineTo(px + 16, 345); ctx.lineTo(px - 16, 345); ctx.closePath(); ctx.fill();
          // Foliage & lush flower cluster
          ctx.fillStyle = '#387a42';
          for (let l = 0; l < 5; l++) {
            ctx.beginPath(); ctx.arc(px + (l - 2) * 12, 260 - (l % 2) * 18, 20, 0, Math.PI * 2); ctx.fill();
          }
          for (let f = 0; f < 5; f++) {
            ctx.fillStyle = blooms[(i + f) % blooms.length];
            ctx.beginPath(); ctx.arc(px + Math.cos(f * 1.3) * 18, 240 + Math.sin(f * 1.7) * 14, 11, 0, Math.PI * 2); ctx.fill();
          }
        }
        // Hanging ivy vines from top
        for (let v = 0; v < 5; v++) {
          const vx = 55 + v * 98;
          ctx.strokeStyle = '#3c8546'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(vx, 0); ctx.quadraticCurveTo(vx + 22, 65, vx - 8, 125); ctx.stroke();
          ctx.fillStyle = '#e85a98'; ctx.beginPath(); ctx.arc(vx + 6, 80, 9, 0, Math.PI * 2); ctx.fill();
        }
      } else if (theme === 'cafe') {
        // Cozy warm bakery counter with tiered cake stand, croissants & lace bunting
        ctx.fillStyle = '#8c2836'; ctx.fillRect(0, 0, w, 58);
        ctx.fillStyle = '#faf0dc';
        for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(i * 44 + 22, 58, 18, 0, Math.PI); ctx.fill(); }
        ctx.fillStyle = '#d9cab0'; ctx.fillRect(20, 290, w - 40, 24);
        // Three golden-crusted cake domes & berry tartlets
        const standX = [110, 256, 402];
        standX.forEach((sx, i) => {
          ctx.fillStyle = '#d9b25f';
          ctx.fillRect(sx - 6, 252, 12, 38); ctx.fillRect(sx - 38, 246, 76, 8);
          if (i === 1) {
            // Tiered birthday cake!
            ctx.fillStyle = '#fff3e0'; ctx.fillRect(sx - 44, 198, 88, 48);
            ctx.fillStyle = '#e04863'; ctx.fillRect(sx - 46, 198, 92, 14);
            ctx.fillStyle = '#fff3e0'; ctx.fillRect(sx - 28, 158, 56, 40);
            ctx.fillStyle = '#f5be38'; ctx.fillRect(sx - 3, 134, 6, 24);
            ctx.fillStyle = '#f26d35'; ctx.beginPath(); ctx.arc(sx, 130, 6, 0, Math.PI * 2); ctx.fill();
          } else {
            // Croissants & berry tarts
            ctx.fillStyle = i === 0 ? '#c9823c' : '#a83044';
            ctx.beginPath(); ctx.arc(sx, 224, 28, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#f5be38'; ctx.beginPath(); ctx.arc(sx - 12, 226, 7, 0, Math.PI * 2); ctx.fill();
          }
        });
      } else if (theme === 'tailor') {
        // Boutique tailor display: dress form, draped crimson silk, thread spools & golden clock
        ctx.fillStyle = '#234a54'; ctx.fillRect(24, 24, w - 48, 260);
        // Draped curtains
        ctx.fillStyle = '#a8293c';
        ctx.beginPath(); ctx.moveTo(24, 24); ctx.lineTo(130, 24); ctx.quadraticCurveTo(85, 160, 24, 260); ctx.fill();
        ctx.beginPath(); ctx.moveTo(w - 24, 24); ctx.lineTo(w - 130, 24); ctx.quadraticCurveTo(w - 85, 160, w - 24, 260); ctx.fill();
        // Tailor dress form
        ctx.fillStyle = '#f2e6d0';
        ctx.beginPath(); ctx.ellipse(256, 178, 42, 62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e04863'; ctx.fillRect(218, 176, 76, 12);
        ctx.fillStyle = '#b88c3e'; ctx.fillRect(250, 240, 12, 95); ctx.fillRect(222, 326, 68, 12);
        // Golden wall clock inside display
        ctx.fillStyle = '#f8f0da'; ctx.beginPath(); ctx.arc(385, 128, 36, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d9b25f'; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = '#26201c'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(385, 128); ctx.lineTo(385, 102); ctx.moveTo(385, 128); ctx.lineTo(405, 134); ctx.stroke();
      } else if (theme === 'maps') {
        // Unrolled antique sea chart + giant golden compass rose
        ctx.fillStyle = '#e8d4ab'; ctx.fillRect(42, 48, w - 84, h - 96);
        ctx.strokeStyle = '#7a5832'; ctx.lineWidth = 5; ctx.strokeRect(54, 60, w - 108, h - 120);
        // Compass rose
        ctx.save(); ctx.translate(256, 192);
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = i % 2 === 0 ? '#a8323e' : '#234c70';
          ctx.beginPath(); ctx.moveTo(0, -82); ctx.lineTo(16, 0); ctx.lineTo(0, 14); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#e0b354'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (theme === 'guildhall') {
        // Stained-glass medieval crest window with sapphire, ruby & marigold panes
        const segs = ['#a8293b', '#e8b948', '#2f6e9e', '#387a5e', '#d97838'];
        for (let r = 0; r < 6; r++) {
          for (let col = 0; col < 6; col++) {
            ctx.fillStyle = segs[(r + col) % segs.length];
            ctx.fillRect(col * 85, r * 64, 83, 62);
            ctx.strokeStyle = '#1b1d21'; ctx.lineWidth = 5;
            ctx.strokeRect(col * 85, r * 64, 85, 64);
          }
        }
        // Central gold marigold medallion
        ctx.fillStyle = '#f5d273'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 78, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1b1d21'; ctx.lineWidth = 7; ctx.stroke();
        ctx.fillStyle = '#a8293b'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8e6b0';
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(w * 0.5 + Math.cos(ang) * 26, h * 0.5 + Math.sin(ang) * 26, 12, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Diagonal crisp daylight window glass reflection streak
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(130, 0); ctx.lineTo(20, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(160, 0); ctx.lineTo(190, 0); ctx.lineTo(80, h); ctx.lineTo(50, h); ctx.closePath(); ctx.fill();

      // Subtle inner wood frame border
      ctx.strokeStyle = '#3b2416'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.24, metalness: 0.14 });
    });
  }

  floralFrescoBorder(bgHex = '#fff3d4', accentHex = '#c42d3e', leafHex = '#387a4e') {
    return this._cached(`fresco_${bgHex}_${accentHex}_${leafHex}`, () => {
      const w = 512; const h = 96;
      const { c, ctx } = makeCanvas(w, h);
      ctx.fillStyle = bgHex; ctx.fillRect(0, 0, w, h);
      // Top & bottom thin gilded stripes
      ctx.fillStyle = '#d4a348'; ctx.fillRect(0, 6, w, 5); ctx.fillRect(0, h - 11, w, 5);
      // Hand-painted Lüftlmalerei garland wave & marigold blossoms
      ctx.strokeStyle = leafHex; ctx.lineWidth = 5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = h * 0.5 + Math.sin((x / w) * Math.PI * 8) * 18;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const fx = i * 64 + 32;
        const fy = h * 0.5 + (i % 2 === 0 ? -6 : 6);
        // Leaves
        ctx.fillStyle = leafHex;
        ctx.beginPath(); ctx.ellipse(fx - 16, fy + 8, 12, 6, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(fx + 16, fy + 8, 12, 6, 0.5, 0, Math.PI * 2); ctx.fill();
        // Flower petals
        ctx.fillStyle = i % 2 === 0 ? accentHex : '#f0b842';
        for (let p = 0; p < 6; p++) {
          const a = (p / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 11, fy + Math.sin(a) * 11, 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fff5dc'; ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2, 1);
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 });
    });
  }

  heraldicCrest(colorA = '#a8293b', colorB = '#2f6e9e', symbol = 'sun') {
    return this._cached(`crest_${colorA}_${colorB}_${symbol}`, () => {
      const s = 256;
      const { c, ctx } = makeCanvas(s, s);
      ctx.clearRect(0, 0, s, s);
      // Pointed medieval shield silhouette
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(32, 24); ctx.lineTo(s - 32, 24);
        ctx.lineTo(s - 32, 128);
        ctx.quadraticCurveTo(s - 36, 206, s * 0.5, 236);
        ctx.quadraticCurveTo(36, 206, 32, 128);
        ctx.closePath();
      };
      ctx.save(); path(); ctx.clip();
      // Quartered coat of arms
      ctx.fillStyle = colorA; ctx.fillRect(0, 0, s * 0.5, s * 0.5); ctx.fillRect(s * 0.5, s * 0.5, s * 0.5, s * 0.5);
      ctx.fillStyle = colorB; ctx.fillRect(s * 0.5, 0, s * 0.5, s * 0.5); ctx.fillRect(0, s * 0.5, s * 0.5, s * 0.5);
      // Gold cross divider
      ctx.fillStyle = '#e8b94c'; ctx.fillRect(s * 0.5 - 8, 24, 16, 220); ctx.fillRect(24, s * 0.5 - 8, s - 48, 16);
      // Center emblem medallion
      ctx.fillStyle = '#fff5dc'; ctx.beginPath(); ctx.arc(s * 0.5, s * 0.5, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = symbol === 'book' ? '#6e2638' : symbol === 'flower' ? '#2e6e4e' : symbol === 'cake' ? '#c42d3e' : '#c98828';
      if (symbol === 'sun') {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(s * 0.5, s * 0.5); ctx.lineTo(s * 0.5 + Math.cos(a) * 28, s * 0.5 + Math.sin(a) * 28); ctx.strokeStyle = '#d99826'; ctx.lineWidth = 5; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(s * 0.5, s * 0.5, 16, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(s * 0.5, s * 0.5, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff5dc'; ctx.beginPath(); ctx.arc(s * 0.5, s * 0.5, 8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // Thick gilded shield rim
      path(); ctx.strokeStyle = '#e8b94c'; ctx.lineWidth = 14; ctx.stroke();
      ctx.strokeStyle = '#5c3c16'; ctx.lineWidth = 4; ctx.stroke();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.1, roughness: 0.52, metalness: 0.18 });
    });
  }

  framedPainting(subject = 'village') {
    return this._cached(`paint_${subject}`, () => {
      const w = 384; const h = 256;
      const { c, ctx } = makeCanvas(w, h);
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      sky.addColorStop(0, '#5ea1d6'); sky.addColorStop(1, '#fae3bd');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

      if (subject === 'village') {
        ctx.fillStyle = '#5a8f5e'; ctx.fillRect(0, 165, w, 91);
        const houses = [[32, '#e89d86', '#6d2c42'], [108, '#f2c557', '#b83d2c'], [188, '#6ba7c9', '#345673'], [274, '#7cc09e', '#c95738']];
        houses.forEach(([hx, col, rf]) => {
          ctx.fillStyle = col; ctx.fillRect(hx, 108, 66, 76);
          ctx.fillStyle = rf; ctx.beginPath(); ctx.moveTo(hx - 6, 108); ctx.lineTo(hx + 33, 62); ctx.lineTo(hx + 72, 108); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fff5dc'; ctx.fillRect(hx + 16, 126, 14, 18); ctx.fillRect(hx + 38, 126, 14, 18);
        });
      } else if (subject === 'bouquet') {
        ctx.fillStyle = '#f2e8d4'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#3c6e78'; ctx.beginPath(); ctx.ellipse(192, 198, 42, 46, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#387a42';
        for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.25; ctx.beginPath(); ctx.ellipse(192 + Math.cos(a) * 58, 130 + Math.sin(a) * 44, 22, 12, a, 0, Math.PI * 2); ctx.fill(); }
        const fls = ['#e8486c', '#f5be38', '#9b6ed1', '#fff5dc', '#f27d4e'];
        for (let i = 0; i < 10; i++) { ctx.fillStyle = fls[i % fls.length]; ctx.beginPath(); ctx.arc(140 + (i % 5) * 26, 92 + Math.floor(i / 5) * 32, 16, 0, Math.PI * 2); ctx.fill(); }
      } else if (subject === 'bakery') {
        ctx.fillStyle = '#f5dfb8'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#7a4a2a'; ctx.fillRect(0, 178, w, 78);
        ctx.fillStyle = '#d48d44'; ctx.beginPath(); ctx.ellipse(150, 165, 58, 32, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff5e4'; ctx.fillRect(236, 130, 82, 48);
        ctx.fillStyle = '#c42d3e'; ctx.fillRect(234, 130, 86, 14);
      } else {
        // Antique coastal harbor & sunset
        ctx.fillStyle = '#3c7da8'; ctx.fillRect(0, 152, w, 104);
        ctx.fillStyle = '#f5be52'; ctx.beginPath(); ctx.arc(285, 86, 32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff5e4'; ctx.beginPath(); ctx.moveTo(145, 155); ctx.lineTo(145, 76); ctx.lineTo(195, 145); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6e3a28'; ctx.beginPath(); ctx.moveTo(105, 155); ctx.lineTo(205, 155); ctx.lineTo(185, 176); ctx.lineTo(125, 176); ctx.closePath(); ctx.fill();
      }
      // Subtle matte canvas border
      ctx.strokeStyle = '#c9a04a'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
    });
  }

  detailedClockFace() {
    return this._cached('detailed_clock_face', () => {
      const s = 512;
      const { c, ctx } = makeCanvas(s, s);
      const cx = s * 0.5; const cy = s * 0.5; const rad = s * 0.48;
      ctx.fillStyle = '#fbf4e0'; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
      // Gold filigree rings
      ctx.strokeStyle = '#c89b44'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, cy, rad - 10, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, rad - 44, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#243a4d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, rad * 0.52, 0, Math.PI * 2); ctx.stroke();
      // Minute tick marks
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        ctx.strokeStyle = i % 5 === 0 ? '#1b2026' : '#5f564c';
        ctx.lineWidth = i % 5 === 0 ? 7 : 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (rad - 40), cy + Math.sin(a) * (rad - 40));
        ctx.lineTo(cx + Math.cos(a) * (rad - (i % 5 === 0 ? 18 : 26)), cy + Math.sin(a) * (rad - (i % 5 === 0 ? 18 : 26)));
        ctx.stroke();
      }
      // Roman numerals
      const nums = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      ctx.fillStyle = '#1b2026'; ctx.font = 'bold 46px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      nums.forEach((n, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(n, cx + Math.cos(a) * (rad - 86), cy + Math.sin(a) * (rad - 86));
      });
      // Golden starburst center
      ctx.fillStyle = '#d4a348';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62); ctx.strokeStyle = '#d4a348'; ctx.lineWidth = 4; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.08 });
    });
  }

  canalWater(repeat = [2, 8]) {
    return this._cached(`canal_water_${repeat}`, () => {
      const s = 512;
      const rand = seededRandom(4421);
      const { c, ctx } = makeCanvas(s, s);
      const g = ctx.createLinearGradient(0, 0, s, 0);
      g.addColorStop(0.0, '#1e6e7d');
      g.addColorStop(0.2, '#2d8fa1');
      g.addColorStop(0.5, '#3aa6b8');
      g.addColorStop(0.8, '#2d8fa1');
      g.addColorStop(1.0, '#1e6e7d');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 240; i++) {
        const rx = rand() * s; const ry = rand() * s;
        ctx.fillStyle = rand() > 0.45 ? 'rgba(205,244,252,0.18)' : 'rgba(16,66,78,0.22)';
        ctx.beginPath(); ctx.ellipse(rx, ry, 18 + rand() * 34, 3 + rand() * 5, 0, 0, Math.PI * 2); ctx.fill();
      }
      const tex = this._register(new THREE.CanvasTexture(c), true, repeat);
      return new THREE.MeshPhysicalMaterial({
        map: tex, color: 0x3ea8b8, roughness: 0.14, metalness: 0.08, clearcoat: 0.9,
      });
    });
  }

  meadowGrass(repeat = [8, 8]) {
    return this._cached(`meadow_${repeat}`, () => {
      const s = 512;
      const rand = seededRandom(5503);
      const { c, ctx } = makeCanvas(s, s);
      ctx.fillStyle = '#4e8a4a'; ctx.fillRect(0, 0, s, s);
      const greens = ['#3f783d', '#5d9e52', '#4c8544', '#69a858', '#467d46'];
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = greens[Math.floor(rand() * greens.length)];
        ctx.fillRect(rand() * s, rand() * s, 3 + rand() * 8, 5 + rand() * 14);
      }
      // Subtle clover & daisy flecks
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = rand() > 0.35 ? '#fff8e6' : '#f5cf58';
        ctx.beginPath(); ctx.arc(rand() * s, rand() * s, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(c), true, repeat),
        roughness: 0.92, metalness: 0.0,
      });
    });
  }

  extraShopWindow(theme = 'toy') {
    return this._cached(`extra_win_${theme}`, () => {
      const w = 512; const h = 384;
      const { c, ctx } = makeCanvas(w, h);
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#3e2d24'); bg.addColorStop(1, '#261c17');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      if (theme === 'toy') {
        ctx.fillStyle = '#6ba7c9'; ctx.fillRect(20, 20, w - 40, 230);
        // Wooden toy shelves with colorful blocks, train & rocking horse silhouettes
        ctx.fillStyle = '#e8c488'; ctx.fillRect(20, 240, w - 40, 18);
        const blocks = ['#e04863', '#f5be38', '#45a373', '#4d92d6', '#9b6ed1'];
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = blocks[i]; ctx.fillRect(58 + i * 52, 192, 42, 48);
          ctx.fillStyle = '#fff5dc'; ctx.font = 'bold 28px Georgia'; ctx.textAlign = 'center';
          ctx.fillText('JEETU'[i], 79 + i * 52, 226);
        }
        // Cute crimson toy train engine
        ctx.fillStyle = '#c42d3e'; ctx.fillRect(328, 178, 96, 52);
        ctx.fillStyle = '#f5be38'; ctx.fillRect(396, 146, 20, 32);
        ctx.fillStyle = '#26201c'; ctx.beginPath(); ctx.arc(348, 236, 14, 0, Math.PI * 2); ctx.arc(406, 236, 14, 0, Math.PI * 2); ctx.fill();
      } else if (theme === 'music') {
        ctx.fillStyle = '#5c2635'; ctx.fillRect(20, 20, w - 40, h - 40);
        // Golden musical staff & floating notes
        ctx.strokeStyle = 'rgba(245,210,120,0.45)'; ctx.lineWidth = 4;
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(40, 110 + i * 16); ctx.lineTo(w - 40, 110 + i * 16); ctx.stroke(); }
        // Twin wooden violins
        for (const vx of [150, 360]) {
          ctx.fillStyle = '#b8682e';
          ctx.beginPath(); ctx.ellipse(vx, 228, 36, 48, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(vx, 168, 28, 34, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#3b2012'; ctx.fillRect(vx - 6, 70, 12, 100);
          ctx.fillStyle = '#e8c468'; ctx.fillRect(vx - 18, 232, 36, 8);
        }
      } else {
        // Gelato parlor: pastel striped walls + glass tub counter!
        ctx.fillStyle = '#d9f2ee'; ctx.fillRect(20, 20, w - 40, h - 40);
        const scoops = ['#f27d9e', '#7cc09e', '#f5d473', '#8cbce6', '#c5a8de', '#f29263'];
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = scoops[i];
          ctx.beginPath(); ctx.arc(76 + i * 72, 232, 32, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#fff8ec'; ctx.fillRect(48 + i * 72, 232, 56, 36);
        }
        ctx.fillStyle = '#e8c488';
        ctx.beginPath(); ctx.moveTo(212, 145); ctx.lineTo(256, 145); ctx.lineTo(234, 198); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f27d9e'; ctx.beginPath(); ctx.arc(234, 134, 24, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(130, 0); ctx.lineTo(20, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3b2416'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.24, metalness: 0.14 });
    });
  }

  gelatoMenuBoard() {
    return this._cached('gelato_menu_board', () => {
      const w = 512; const h = 320;
      const { c, ctx } = makeCanvas(w, h);
      ctx.fillStyle = '#253538'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d9a032'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#f6d690'; ctx.font = 'italic bold 34px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('Artisan Gelato', w / 2, 58);
      ctx.strokeStyle = 'rgba(246,214,144,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(64, 74); ctx.lineTo(w - 64, 74); ctx.stroke();
      const flavors = [
        ['#f27d9e', 'Strawberry Cream'],
        ['#7cc09e', 'Bronte Pistachio'],
        ['#f5d473', 'Mango Sorbet'],
        ['#8cbce6', 'Sky Blueberry'],
        ['#c5a8de', 'Honey Lavender'],
        ['#f29263', 'Blood Orange'],
      ];
      ctx.textAlign = 'left'; ctx.font = '22px Georgia';
      flavors.forEach(([col, name], idx) => {
        const colIdx = Math.floor(idx / 3);
        const rowIdx = idx % 3;
        const x = colIdx === 0 ? 44 : 268;
        const y = 128 + rowIdx * 54;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - 6, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f5f2ea'; ctx.fillText(name, x + 22, y);
      });
      ctx.fillStyle = '#9fd9cf'; ctx.font = '18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Press E at Counter for a Free Birthday Scoop!', w / 2, 286);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 });
    });
  }

  sidewalkBoard(title, sub, accentHex = '#a8323e') {
    return this._cached(`aframe_${title}_${accentHex}`, () => {
      const w = 256; const h = 320;
      const { c, ctx } = makeCanvas(w, h);
      ctx.fillStyle = '#26292d'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#e8c468'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = accentHex; ctx.fillRect(22, 22, w - 44, 58);
      ctx.fillStyle = '#fff8eb'; ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(title, w / 2, 58);
      ctx.fillStyle = '#f2ead9'; ctx.font = 'italic 20px Georgia';
      const words = sub.split(' ');
      let line = ''; let y = 140;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > w - 54) {
          ctx.fillText(line, w / 2, y); line = word; y += 30;
        } else { line = test; }
      }
      if (line) ctx.fillText(line, w / 2, y);
      ctx.fillStyle = '#e8c468'; ctx.font = 'bold 18px sans-serif';
      ctx.fillText('• OPEN TODAY •', w / 2, 272);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.76 });
    });
  }

  houseNumberPlaque(num = '12', bgHex = '#1e3a5f') {
    return this._cached(`house_num_${num}_${bgHex}`, () => {
      const w = 128; const h = 96;
      const { c, ctx } = makeCanvas(w, h);
      ctx.fillStyle = bgHex; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f6eed8'; ctx.lineWidth = 5; ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#fff8eb'; ctx.font = 'bold 48px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(num), w / 2, h / 2 + 2);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(tex);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.1 });
    });
  }

  tiledBacksplash(colA = '#d9f2ee', colB = '#f2a2b8', repeat = [4, 2]) {
    return this._cached(`backsplash_${colA}_${colB}_${repeat}`, () => {
      const s = 256;
      const { c, ctx } = makeCanvas(s, s);
      const tile = 64;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? colA : colB;
          ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(c), true, repeat),
        roughness: 0.32, metalness: 0.06,
      });
    });
  }

  roofTiles(tileHex = '#9e4733', repeat = [5, 3]) {
    return this._cachedTiled(`roof_${tileHex}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(3821 + tileHex.charCodeAt(2));
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      a.fillStyle = '#362119'; a.fillRect(0, 0, size, size);
      h.fillStyle = '#303030'; h.fillRect(0, 0, size, size);
      const base = new THREE.Color(tileHex);
      const rows = 12; const cols = 10;
      const rh = size / rows; const cw = size / cols;
      for (let ry = -1; ry <= rows; ry++) {
        const off = (ry % 2) * (cw * 0.5);
        for (let cx = -1; cx <= cols + 1; cx++) {
          const x = cx * cw + off;
          const y = ry * rh;
          const col = base.clone().offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.14);
          a.fillStyle = `#${col.getHexString()}`;
          a.beginPath();
          a.moveTo(x + 2, y);
          a.lineTo(x + cw - 2, y);
          a.lineTo(x + cw - 2, y + rh * 0.72);
          a.quadraticCurveTo(x + cw * 0.5, y + rh * 1.15, x + 2, y + rh * 0.72);
          a.closePath();
          a.fill();
          a.strokeStyle = 'rgba(20,10,6,0.35)';
          a.lineWidth = 2;
          a.stroke();
          const hv = Math.floor(165 + rand() * 50);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.beginPath();
          h.moveTo(x + 2, y);
          h.lineTo(x + cw - 2, y);
          h.lineTo(x + cw - 2, y + rh * 0.72);
          h.quadraticCurveTo(x + cw * 0.5, y + rh * 1.15, x + 2, y + rh * 0.72);
          h.closePath();
          h.fill();
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 2.8, repeat),
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.82,
        metalness: 0.04,
      });
    });
  }

  dressedStone(tint = '#d8cdba', repeat = [3, 2]) {
    return this._cachedTiled(`dressed_${tint}`, repeat, () => {
      const size = 512;
      const rand = seededRandom(5107 + tint.charCodeAt(2));
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      a.fillStyle = '#998f80'; a.fillRect(0, 0, size, size);
      h.fillStyle = '#404040'; h.fillRect(0, 0, size, size);
      const base = new THREE.Color(tint);
      const rows = 8; const cols = 4;
      const rh = size / rows; const cw = size / cols;
      for (let ry = 0; ry < rows; ry++) {
        const off = (ry % 2) * (cw * 0.5);
        for (let cx = -1; cx <= cols; cx++) {
          const x = cx * cw + off + 3;
          const y = ry * rh + 3;
          const col = base.clone().offsetHSL(0, (rand() - 0.5) * 0.04, (rand() - 0.5) * 0.1);
          a.fillStyle = `#${col.getHexString()}`;
          a.fillRect(x, y, cw - 6, rh - 6);
          for (let k = 0; k < 28; k++) {
            a.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(40,32,24,0.06)';
            a.fillRect(x + rand() * (cw - 6), y + rand() * (rh - 6), 4, 3);
          }
          const hv = Math.floor(175 + rand() * 35);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(x, y, cw - 6, rh - 6);
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 2.4, repeat),
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.85,
        metalness: 0.02,
      });
    });
  }

  parquetFloor(baseHex = '#7c5536', repeat = [4, 4]) {
    return this._cachedTiled(`parquet_${baseHex}`, repeat, () => {
      const size = 256;
      const rand = seededRandom(6143);
      const { c: cA, ctx: a } = makeCanvas(size, size);
      const { c: cH, ctx: h } = makeCanvas(size, size);
      a.fillStyle = '#3b2819'; a.fillRect(0, 0, size, size);
      h.fillStyle = '#606060'; h.fillRect(0, 0, size, size);
      const base = new THREE.Color(baseHex);
      const step = 32;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const horiz = ((x / step) + (y / step)) % 2 === 0;
          for (let k = 0; k < 2; k++) {
            const col = base.clone().offsetHSL(0, (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.1);
            a.fillStyle = `#${col.getHexString()}`;
            if (horiz) a.fillRect(x + 1, y + k * 16 + 1, 30, 14);
            else a.fillRect(x + k * 16 + 1, y + 1, 14, 30);
            h.fillStyle = '#dedede';
            if (horiz) h.fillRect(x + 1, y + k * 16 + 1, 30, 14);
            else h.fillRect(x + k * 16 + 1, y + 1, 14, 30);
          }
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 1.5, repeat),
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.48,
        metalness: 0.04,
      });
    });
  }

  menuChalkboard(title = 'TODAY AT CAFÉ ROUGE', items = []) {
    const key = `chalk_${title}_${items.length}`;
    if (this.materials.has(key)) return this.materials.get(key);
    const { c, ctx } = makeCanvas(512, 384);
    ctx.fillStyle = '#202624'; ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#d4a359'; ctx.lineWidth = 6; ctx.strokeRect(14, 14, 484, 356);
    ctx.fillStyle = '#f4dfb1'; ctx.textAlign = 'center';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(title, 256, 62);
    ctx.strokeStyle = 'rgba(244,223,177,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(64, 84); ctx.lineTo(448, 84); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#f0ede4';
    ctx.font = '21px Georgia, serif';
    items.forEach(([label, price], i) => {
      const y = 132 + i * 44;
      ctx.fillText(label, 48, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f4dfb1';
      ctx.fillText(price, 464, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f0ede4';
    });
    const tex = this._register(new THREE.CanvasTexture(c), true, [1, 1]);
    tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
    this.materials.set(key, mat);
    return mat;
  }

  carbonFiber(repeat = [3, 3]) {
    return this._cachedTiled('carbon', repeat, () => {
      const s = 128;
      const { c, ctx } = makeCanvas(s, s);
      ctx.fillStyle = '#181a1e';
      ctx.fillRect(0, 0, s, s);
      const cell = 16;
      for (let y = 0; y < s; y += cell) {
        for (let x = 0; x < s; x += cell) {
          const even = ((x / cell) + (y / cell)) % 2 === 0;
          const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
          if (even) {
            g.addColorStop(0, '#14161a');
            g.addColorStop(0.5, '#343840');
            g.addColorStop(1, '#181a1f');
          } else {
            g.addColorStop(0, '#2a2e35');
            g.addColorStop(0.5, '#121417');
            g.addColorStop(1, '#262a31');
          }
          ctx.fillStyle = g;
          ctx.fillRect(x, y, cell, cell);
        }
      }
      const tex = this._register(new THREE.CanvasTexture(c), true, repeat);
      return new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.28,
        metalness: 0.35,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      });
    });
  }

  tireTread(repeat = [1, 8]) {
    return this._cachedTiled('tiretread', repeat, () => {
      const s = 256;
      const { c: cA, ctx: a } = makeCanvas(s, s);
      const { c: cH, ctx: h } = makeCanvas(s, s);
      a.fillStyle = '#1d1f22';
      a.fillRect(0, 0, s, s);
      h.fillStyle = '#b0b0b0';
      h.fillRect(0, 0, s, s);
      // Circumferential rain grooves
      a.fillStyle = '#0e0f11';
      h.fillStyle = '#282828';
      for (const gx of [46, 102, 154, 210]) {
        a.fillRect(gx - 6, 0, 12, s);
        h.fillRect(gx - 6, 0, 12, s);
      }
      // Diagonal sipes
      a.strokeStyle = '#111214';
      a.lineWidth = 7;
      h.strokeStyle = '#303030';
      h.lineWidth = 7;
      for (let y = -32; y < s + 32; y += 36) {
        a.beginPath(); a.moveTo(0, y); a.lineTo(124, y + 24); a.stroke();
        a.beginPath(); a.moveTo(256, y); a.lineTo(132, y + 24); a.stroke();
        h.beginPath(); h.moveTo(0, y); h.lineTo(124, y + 24); h.stroke();
        h.beginPath(); h.moveTo(256, y); h.lineTo(132, y + 24); h.stroke();
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(cA), true, repeat),
        normalMap: this._heightToNormal(cH, 2.4, repeat),
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.88,
        metalness: 0.04,
      });
    });
  }

  grilleMesh(repeat = [6, 3]) {
    return this._cachedTiled('grille', repeat, () => {
      const s = 128;
      const { c, ctx } = makeCanvas(s, s);
      ctx.fillStyle = '#0d0e11';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#2b2f36';
      ctx.lineWidth = 4;
      const r = 16;
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      for (let row = -1; row < 6; row++) {
        for (let col = -1; col < 7; col++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 ? dy / 2 : 0);
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const ang = (Math.PI / 3) * i;
            const px = cx + Math.cos(ang) * (r - 2);
            const py = cy + Math.sin(ang) * (r - 2);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(c), true, repeat),
        roughness: 0.55,
        metalness: 0.55,
      });
    });
  }

  brakeRotor() {
    return this._cached('brake_rotor', () => {
      const s = 256;
      const { c, ctx } = makeCanvas(s, s);
      const cx = s / 2;
      const cy = s / 2;
      ctx.fillStyle = '#8b9099';
      ctx.fillRect(0, 0, s, s);
      const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 122);
      grad.addColorStop(0, '#44484e');
      grad.addColorStop(0.38, '#555a61');
      grad.addColorStop(0.4, '#aeb3bc');
      grad.addColorStop(0.62, '#c8cdd4');
      grad.addColorStop(0.84, '#959ba3');
      grad.addColorStop(1, '#585d64');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, 126, 0, Math.PI * 2); ctx.fill();
      // Concentric brushed grooves
      ctx.strokeStyle = 'rgba(40,44,48,0.28)';
      ctx.lineWidth = 1.5;
      for (let rr = 58; rr < 118; rr += 8) {
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
      }
      // Cross-drilled ventilation holes
      ctx.fillStyle = '#1b1d21';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        for (const rr of [68, 86, 104]) {
          const oa = a + (rr - 68) * 0.008;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(oa) * rr, cy + Math.sin(oa) * rr, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return new THREE.MeshStandardMaterial({
        map: this._register(new THREE.CanvasTexture(c), true, [1, 1]),
        roughness: 0.34,
        metalness: 0.88,
      });
    });
  }

  licensePlate(text = 'JEETU 01', accentHex = '#2352a0') {
    const key = `plate_${text}_${accentHex}`;
    if (this.materials.has(key)) return this.materials.get(key);
    const { c, ctx } = makeCanvas(512, 128);
    ctx.fillStyle = '#f2f0e8';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 58, 128);
    ctx.strokeStyle = '#1b1e23';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    // Tiny gold ring of dots on EU strip
    ctx.fillStyle = '#f2c94c';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(29 + Math.cos(a) * 16, 46 + Math.sin(a) * 16, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', 29, 102);
    ctx.fillStyle = '#17191c';
    ctx.font = 'bold 64px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 286, 68);
    const tex = this._register(new THREE.CanvasTexture(c), true, [1, 1]);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.15 });
    this.materials.set(key, mat);
    return mat;
  }

  dashCluster(accentHex = '#e63946') {
    const key = `dash_${accentHex}`;
    if (this.materials.has(key)) return this.materials.get(key);
    const { c, ctx } = makeCanvas(512, 160);
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, 512, 160);
    const drawDial = (cx, cy, r, maxLabel, needleAng) => {
      ctx.strokeStyle = '#3c434f';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 1.85, Math.PI * 2.25); ctx.stroke();
      ctx.strokeStyle = '#f2ede4';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
        ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
        ctx.stroke();
      }
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(needleAng) * (r - 14), cy + Math.sin(needleAng) * (r - 14));
      ctx.stroke();
      ctx.fillStyle = '#d8d2c7';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(maxLabel, cx, cy + 30);
    };
    drawDial(115, 86, 56, 'RPM', Math.PI * 0.92);
    drawDial(256, 86, 62, 'KM/H', Math.PI * 0.8);
    drawDial(397, 86, 46, 'FUEL', Math.PI * 1.5);
    const tex = this._register(new THREE.CanvasTexture(c), true, [1, 1]);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.1 });
    this.materials.set(key, mat);
    return mat;
  }

  dispose() {
    this.textures.forEach((t) => t.dispose());
    this.textures = [];
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
    this.baseMaterials.clear();
  }
}
