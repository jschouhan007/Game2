import * as THREE from 'three';

/**
 * COLOSSAL COSMIC LORD VISHNU (VISHWAROOPAM) PARTICLE APPARITION
 * Loads the user's attached artwork (/assets/aistudio/image_fa6f7210.png),
 * cleanly removes the white frame, bottom watermark text, and empty outer
 * nebula/galaxy corners while keeping Lord Vishnu's body, 7 Sheshnag cobra
 * hoods, divine faces, all arms, Sudarshan Chakra, Shankh, Lotus, Mace,
 * Trident, Axe, garlands, and ornaments intact.
 *
 * Renders an adaptive, near-full-screen particle formation inspired by
 * Mahavatar Narsimha's outer-space cosmic reveal with rotating Sudarshan
 * Chakra halo, breathing energy aura waves, and rising stardust embers.
 */

const VISHNU_IMG_URL = '/assets/aistudio/image_fa6f7210.png';

/** Measure smooth elliptical containment for Vishnu's intact silhouette in cropped [0..1] UV space. */
function silhouetteMask(nx, ny) {
  // 1. Upper 7-hooded Sheshnag canopy arch (spans wide across top with curved outer drop)
  const hx = (nx - 0.5) / 0.49;
  const hy = (ny - 0.24) / 0.235;
  const hoodDist = hx * hx + hy * hy;
  // Slightly dip outer corners beyond the leftmost/rightmost cobra hoods
  const outerHoodClip =
    ny < 0.22 && (nx < 0.14 || nx > 0.86)
      ? Math.max(0, 1 - Math.hypot((nx - (nx < 0.5 ? 0.17 : 0.83)) / 0.13, (ny - 0.20) / 0.14))
      : 1;

  // 2. Central divine torso, multi-faces, arms & upper weapons (Sudarshan Chakra, Shankh, Mace, Lotus)
  const tx = (nx - 0.5) / 0.50;
  const ty = (ny - 0.48) / 0.30;
  const torsoDist = tx * tx + ty * ty;

  // 3. Lower robe, axe (left), trident (right), fading smoothly before bottom smoke cloud
  const lx = (nx - 0.5) / 0.46;
  const ly = (ny - 0.72) / 0.23;
  const lowerDist = lx * lx + ly * ly;

  // Explicit protector zones for outermost weapons so nothing gets clipped!
  const axeProtect = Math.max(0, 1 - Math.hypot((nx - 0.135) / 0.135, (ny - 0.79) / 0.16));
  const tridentProtect = Math.max(0, 1 - Math.hypot((nx - 0.855) / 0.135, (ny - 0.79) / 0.16));
  const maceProtect = Math.max(0, 1 - Math.hypot((nx - 0.058) / 0.09, (ny - 0.43) / 0.19));
  const lotusProtect = Math.max(0, 1 - Math.hypot((nx - 0.925) / 0.09, (ny - 0.40) / 0.19));
  const chakraProtect = Math.max(0, 1 - Math.hypot((nx - 0.19) / 0.12, (ny - 0.34) / 0.09));
  const shankhProtect = Math.max(0, 1 - Math.hypot((nx - 0.81) / 0.11, (ny - 0.34) / 0.11));
  const topCenterHood = Math.max(0, 1 - Math.hypot((nx - 0.50) / 0.15, (ny - 0.12) / 0.12));

  const body = Math.max(
    hoodDist < 1.05 ? (1.05 - hoodDist) * 1.45 * outerHoodClip : 0,
    torsoDist < 1.05 ? (1.05 - torsoDist) * 1.55 : 0,
    lowerDist < 1.05 ? (1.05 - lowerDist) * 1.35 : 0,
    axeProtect * 1.35,
    tridentProtect * 1.35,
    maceProtect * 1.45,
    lotusProtect * 1.45,
    chakraProtect * 1.65,
    shankhProtect * 1.45,
    topCenterHood * 1.65
  );

  // Clean horizontal margin taper (removes extreme outer edges)
  const edgeX = Math.min(nx / 0.025, (1 - nx) / 0.025, 1);
  // Clean bottom fade right after axe/trident tips (watermark already cropped off!)
  const bottomFade = ny > 0.84 ? Math.max(0, 1 - (ny - 0.84) / 0.15) : 1;
  // Subtle top margin fade
  const topFade = ny < 0.02 ? ny / 0.02 : 1;

  return Math.max(0, Math.min(1, body * edgeX * bottomFade * topFade));
}

/** Build a clean transparent cutout canvas removing white border, watermark, and outer empty nebula/galaxy corners. */
function buildVishnuCutoutCanvas(img) {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  // 1. Crop out the crisp white border + bottom "artai_samurai" watermark band
  const cropX = Math.round(srcW * 0.024);
  const cropY = Math.round(srcH * 0.018);
  const cropW = Math.round(srcW * 0.952);
  const cropH = Math.round(srcH * 0.878);

  const outH = 512;
  const outW = Math.round((cropW / cropH) * outH);
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

  const imgData = ctx.getImageData(0, 0, outW, outH);
  const data = imgData.data;

  // 2. Border-seeded BFS cutout for outer empty corner galaxy/nebula/void pixels
  const visited = new Uint8Array(outW * outH);
  const bgMask = new Uint8Array(outW * outH);
  const queue = new Int32Array(outW * outH);
  let qHead = 0;
  let qTail = 0;

  const isOuterBackgroundCandidate = (idx) => {
    const px = idx * 4;
    const r = data[px];
    const g = data[px + 1];
    const b = data[px + 2];
    const x = idx % outW;
    const y = (idx - x) / outW;
    const nx = x / outW;
    const ny = y / outH;

    // Never flood through the core inner body, faces, crown, chest, or glowing chakra
    if (nx > 0.24 && nx < 0.76 && ny > 0.14 && ny < 0.82) return false;
    // Never eat the golden Sudarshan Chakra or pink Lotus
    if (Math.hypot(nx - 0.19, ny - 0.34) < 0.09) return false;
    if (Math.hypot(nx - 0.92, ny - 0.35) < 0.075) return false;
    if (Math.hypot(nx - 0.81, ny - 0.34) < 0.065) return false;

    const luma = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
    const warmNebula = r > b + 28 && ny < 0.24 && nx < 0.36;
    const purpleGalaxy = (r > g + 16 && b > g + 12) && ny < 0.22 && nx > 0.64;
    const veryDarkOuter = luma < 0.165;
    const bottomMist = ny > 0.82 && r > b + 14;
    return warmNebula || purpleGalaxy || veryDarkOuter || bottomMist;
  };

  const pushIfValid = (x, y) => {
    if (x < 0 || x >= outW || y < 0 || y >= outH) return;
    const idx = y * outW + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isOuterBackgroundCandidate(idx)) {
      bgMask[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < outW; x++) {
    pushIfValid(x, 0);
    pushIfValid(x, outH - 1);
  }
  for (let y = 0; y < outH; y++) {
    pushIfValid(0, y);
    pushIfValid(outW - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % outW;
    const y = (idx - x) / outW;
    pushIfValid(x - 1, y);
    pushIfValid(x + 1, y);
    pushIfValid(x, y - 1);
    pushIfValid(x, y + 1);
  }

  // 3. Apply soft combined alpha matte (envelope * BFS background suppression * warm top-corner removal)
  const alphaBuf = new Float32Array(outW * outH);
  for (let y = 0; y < outH; y++) {
    const ny = y / outH;
    for (let x = 0; x < outW; x++) {
      const nx = x / outW;
      const idx = y * outW + x;
      const px = idx * 4;
      const r = data[px];
      const g = data[px + 1];
      const b = data[px + 2];

      let a = silhouetteMask(nx, ny);
      if (bgMask[idx]) a *= 0.04;

      // Extra targeted cutout for bright top-left fiery nebula corner & top-right spiral galaxy corner
      if (ny < 0.19 && nx < 0.30) {
        const dCorner = Math.hypot(nx / 0.28, ny / 0.17);
        const warmness = Math.max(0, (r - b) / 90);
        if (dCorner < 1.1 && warmness > 0.22) {
          a *= Math.max(0, 1 - warmness * (1.15 - dCorner) * 1.8);
        }
      }
      if (ny < 0.21 && nx > 0.68) {
        const dCorner = Math.hypot((1 - nx) / 0.30, ny / 0.19);
        const isNeb = b > g + 8 && r > g + 8;
        if (dCorner < 1.05 && isNeb) {
          a *= Math.max(0, (dCorner - 0.55) / 0.5);
        }
      }

      alphaBuf[idx] = Math.max(0, Math.min(1, a));
    }
  }

  // 4. Gentle 1-pass box blur feather on alpha for seamless floating cosmic integration
  for (let y = 1; y < outH - 1; y++) {
    for (let x = 1; x < outW - 1; x++) {
      const idx = y * outW + x;
      const avg =
        alphaBuf[idx] * 0.44 +
        alphaBuf[idx - 1] * 0.14 +
        alphaBuf[idx + 1] * 0.14 +
        alphaBuf[idx - outW] * 0.14 +
        alphaBuf[idx + outW] * 0.14;
      const px = idx * 4;
      // Gently boost contrast & divine luminosity on retained pixels so Vishnu outshines the Milky Way
      const r = data[px];
      const g = data[px + 1];
      const b = data[px + 2];
      data[px] = Math.min(255, Math.round(r * 1.12 + 8));
      data[px + 1] = Math.min(255, Math.round(g * 1.12 + 8));
      data[px + 2] = Math.min(255, Math.round(b * 1.18 + 12));
      data[px + 3] = Math.round(avg * 255);
    }
  }
  ctx.putImageData(imgData, 0, 0);

  return { canvas, width: outW, height: outH, aspect: outW / outH, data, alphaBuf };
}

/** Build a soft radial glow texture for particles and chakra halo. */
function makeGlowTex(inner = 'rgba(255,248,220,1)', mid = 'rgba(255,205,110,0.45)') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, inner);
  g.addColorStop(0.28, mid);
  g.addColorStop(0.62, 'rgba(110,165,255,0.12)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

/** Build ornate sacred golden Sudarshan Chakra / cosmic mandala ring texture. */
function makeChakraHaloTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256, cy = 256;
  ctx.clearRect(0, 0, 512, 512);

  // Soft outer golden-blue radiance
  const rg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 248);
  rg.addColorStop(0, 'rgba(255,220,130,0.0)');
  rg.addColorStop(0.45, 'rgba(255,205,95,0.18)');
  rg.addColorStop(0.7, 'rgba(110,175,255,0.22)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  ctx.save();
  ctx.translate(cx, cy);

  // Concentric glowing gold rings
  [118, 152, 186, 206, 224].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(255,224,132,0.72)' : 'rgba(162,216,255,0.48)';
    ctx.lineWidth = idx === 2 ? 3.5 : 1.6;
    ctx.stroke();
  });

  // 24 sacred lotus petals & Sudarshan rays
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(152, 0);
    ctx.quadraticCurveTo(176, -11, 204, 0);
    ctx.quadraticCurveTo(176, 11, 152, 0);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,212,110,0.34)' : 'rgba(150,210,255,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,235,175,0.65)';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Sharp outer flame-spoke
    ctx.beginPath();
    ctx.moveTo(206, 0);
    ctx.lineTo(240, 0);
    ctx.strokeStyle = 'rgba(255,232,165,0.58)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  // 108 fine golden dots along outer sacred rim
  for (let i = 0; i < 108; i++) {
    const a = (i / 108) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 195, Math.sin(a) * 195, i % 3 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,244,200,0.85)';
    ctx.fill();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class VishnuCosmicApparition {
  constructor(parentGroup, isSoftwareGl = false) {
    this.parentGroup = parentGroup;
    this.isSoftwareGl = isSoftwareGl;
    this.group = new THREE.Group();
    this.group.name = 'VishnuCosmicVishwaroopam';
    this.group.visible = false;
    this.group.frustumCulled = false;
    this.parentGroup.add(this.group);

    this._geos = [];
    this._mats = [];
    this._texs = [];
    this._disposed = false;
    this._ready = false;
    this._time = 0;
    this._progress = 0;
    this._aspect = 0.62;

    this._uTime = { value: 0 };
    this._uAssemble = { value: 0 };
    this._uOpacity = { value: 0 };
    this._uGlow = { value: 1 };
    this._uPointScale = { value: 1 };

    this._haloMesh = null;
    this._auraMesh = null;
    this._auraRings = [];
    this._veilMesh = null;
    this._particles = null;
    this._embers = null;
    this._miniChakra = null;

    this._buildHaloAndAura();
    this._loadAndBuildCutout();
  }

  _buildHaloAndAura() {
    const glowTex = makeGlowTex('rgba(255,222,148,0.88)', 'rgba(255,168,66,0.22)');
    const chakraTex = makeChakraHaloTex();
    this._texs.push(glowTex, chakraTex);

    // 1. Subtle warm golden cosmic backdrop glow behind Lord Vishnu
    const auraGeo = new THREE.PlaneGeometry(1.78, 1.78);
    const auraMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffd27a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this._geos.push(auraGeo);
    this._mats.push(auraMat);
    this._auraMesh = new THREE.Mesh(auraGeo, auraMat);
    this._auraMesh.position.set(0, 0.04, -0.22);
    this._auraMesh.frustumCulled = false;
    this.group.add(this._auraMesh);

    // 2. Rotating grand Sudarshan Chakra / cosmic mandala halo behind the crown & Sheshnag canopy
    const haloGeo = new THREE.PlaneGeometry(1.25, 1.25);
    const haloMat = new THREE.MeshBasicMaterial({
      map: chakraTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this._geos.push(haloGeo);
    this._mats.push(haloMat);
    this._haloMesh = new THREE.Mesh(haloGeo, haloMat);
    this._haloMesh.position.set(0, 0.14, -0.14);
    this._haloMesh.frustumCulled = false;
    this.group.add(this._haloMesh);

    // 3. Dedicated spinning glowing Sudarshan Chakra accent over Vishnu's raised hand
    const miniGeo = new THREE.PlaneGeometry(0.18, 0.18);
    const miniMat = new THREE.MeshBasicMaterial({
      map: chakraTex,
      color: 0xffd778,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this._geos.push(miniGeo);
    this._mats.push(miniMat);
    this._miniChakra = new THREE.Mesh(miniGeo, miniMat);
    this._miniChakra.position.set(-0.20, 0.16, 0.06);
    this._miniChakra.frustumCulled = false;
    this.group.add(this._miniChakra);

    // Concentric expanding white rings intentionally removed so only Lord Vishnu's golden aura & particles glow organically.

    // 5. Rising sacred stardust embers sweeping upward around Vishnu
    const emberCount = this.isSoftwareGl ? 140 : 380;
    const ePos = new Float32Array(emberCount * 3);
    const ePhase = new Float32Array(emberCount);
    const eCol = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      ePos[i * 3] = (Math.random() - 0.5) * 1.6;
      ePos[i * 3 + 1] = (Math.random() - 0.5) * 1.45;
      ePos[i * 3 + 2] = (Math.random() - 0.5) * 0.28 + 0.04;
      ePhase[i] = Math.random();
      const gold = i % 3 !== 0;
      eCol[i * 3] = gold ? 1.0 : 0.65;
      eCol[i * 3 + 1] = gold ? 0.85 : 0.86;
      eCol[i * 3 + 2] = gold ? 0.42 : 1.0;
    }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    eGeo.setAttribute('aPhase', new THREE.BufferAttribute(ePhase, 1));
    eGeo.setAttribute('color', new THREE.BufferAttribute(eCol, 3));
    const eMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this._uTime,
        uOpacity: this._uOpacity,
      },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute vec3 color;
        uniform float uTime;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float t = fract(aPhase + uTime * 0.085);
          p.y = -0.68 + t * 1.38;
          p.x += sin(uTime * 0.9 + aPhase * 22.0) * 0.045;
          vColor = color;
          vAlpha = sin(t * 3.14159) * 0.92;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((10.0 + sin(aPhase * 31.0) * 4.0) * (120.0 / max(1.0, -mv.z)), 1.5, 16.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float s = pow(max(1.0 - d * 2.0, 0.0), 2.1);
          gl_FragColor = vec4(vColor * 1.35, s * vAlpha * uOpacity * 0.85);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._geos.push(eGeo);
    this._mats.push(eMat);
    this._embers = new THREE.Points(eGeo, eMat);
    this._embers.frustumCulled = false;
    this.group.add(this._embers);
  }

  _loadAndBuildCutout() {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this._disposed) return;
      try {
        const cut = buildVishnuCutoutCanvas(img);
        this._aspect = cut.aspect;

        // Cutout core luminous billboard veiled delicately inside the swirling particle field
        const cutTex = new THREE.CanvasTexture(cut.canvas);
        cutTex.colorSpace = THREE.SRGBColorSpace;
        cutTex.minFilter = THREE.LinearFilter;
        cutTex.magFilter = THREE.LinearFilter;
        this._texs.push(cutTex);

        const veilGeo = new THREE.PlaneGeometry(cut.aspect, 1.0);
        const veilMat = new THREE.MeshBasicMaterial({
          map: cutTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        this._geos.push(veilGeo);
        this._mats.push(veilMat);
        this._veilMesh = new THREE.Mesh(veilGeo, veilMat);
        this._veilMesh.position.z = -0.02;
        this._veilMesh.frustumCulled = false;
        this.group.add(this._veilMesh);

        // Adjust Sudarshan Chakra hand spark to exact scaled X coordinate
        if (this._miniChakra) {
          this._miniChakra.position.set((0.19 - 0.5) * cut.aspect, (0.5 - 0.34) * 1.0, 0.055);
        }

        // Sample vivid divine particles strictly from retained Vishnu cutout pixels
        const maxPts = this.isSoftwareGl ? 5200 : 15500;
        const w = cut.width;
        const h = cut.height;
        const step = this.isSoftwareGl ? 3 : 2;
        const candidates = [];

        for (let y = 0; y < h; y += step) {
          for (let x = 0; x < w; x += step) {
            const idx = y * w + x;
            const alpha = cut.alphaBuf[idx];
            if (alpha < 0.24) continue;
            const px = idx * 4;
            const r = cut.data[px] / 255;
            const g = cut.data[px + 1] / 255;
            const b = cut.data[px + 2] / 255;
            const luma = r * 0.299 + g * 0.587 + b * 0.114;
            // Weight strongly toward bright gold ornaments, glowing chakra, blue skin, garlands, and crisp edges
            const weight = alpha * (0.28 + luma * 1.15);
            if (Math.random() < Math.min(1, weight * 0.85)) {
              candidates.push({ x, y, r, g, b, luma, alpha });
            }
          }
        }

        // Shuffle and clamp to maxPts for crisp uniform distribution
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = candidates[i];
          candidates[i] = candidates[j];
          candidates[j] = tmp;
        }
        const count = Math.min(maxPts, candidates.length);
        const pos = new Float32Array(count * 3);
        const scatter = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const delays = new Float32Array(count);
        const phases = new Float32Array(count);

        for (let i = 0; i < count; i++) {
          const c = candidates[i];
          const nx = c.x / w;
          const ny = c.y / h;
          const tx = (nx - 0.5) * cut.aspect;
          const ty = 0.5 - ny;
          // Gentle 3D sculptural relief: glowing face, crown, chakra & chest float forward; hoods arch behind
          const centerFocus = Math.max(0, 1 - Math.hypot((nx - 0.5) / 0.45, (ny - 0.42) / 0.45));
          const tz = (c.luma - 0.35) * 0.08 + centerFocus * 0.04 + (ny < 0.22 ? -0.035 : 0);

          pos[i * 3] = tx;
          pos[i * 3 + 1] = ty;
          pos[i * 3 + 2] = tz;

          // Swirling cosmic vortex origin around Vishnu
          const ang = Math.atan2(ty, tx) + (Math.random() - 0.5) * 1.4;
          const rad = 0.95 + Math.random() * 1.35;
          scatter[i * 3] = Math.cos(ang) * rad;
          scatter[i * 3 + 1] = Math.sin(ang) * rad * 0.78 + (Math.random() - 0.5) * 0.5;
          scatter[i * 3 + 2] = (Math.random() - 0.5) * 1.2 + 0.35;

          // Boost brilliance so Lord Vishnu clearly radiates brighter than the Milky Way
          const boost = 1.18 + c.luma * 0.42;
          col[i * 3] = Math.min(1.4, c.r * boost + 0.04);
          col[i * 3 + 1] = Math.min(1.4, c.g * boost + 0.04);
          col[i * 3 + 2] = Math.min(1.45, c.b * boost + 0.06);

          sizes[i] = 1.35 + c.luma * 1.85 + Math.random() * 0.9;
          // Ignite face, crown & Sudarshan Chakra first, then ripple outward to Sheshnag hoods & weapons
          const distCenter = Math.hypot(nx - 0.5, (ny - 0.36) * 0.95);
          delays[i] = Math.max(0, Math.min(0.62, distCenter * 0.78 + Math.random() * 0.16));
          phases[i] = Math.random() * Math.PI * 2;
        }

        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        pGeo.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        pGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        pGeo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));
        pGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

        const pMat = new THREE.ShaderMaterial({
          uniforms: {
            uTime: this._uTime,
            uAssemble: this._uAssemble,
            uOpacity: this._uOpacity,
            uPointScale: this._uPointScale,
          },
          vertexShader: /* glsl */ `
            attribute vec3 aScatter;
            attribute vec3 color;
            attribute float aSize;
            attribute float aDelay;
            attribute float aPhase;
            uniform float uTime;
            uniform float uAssemble;
            uniform float uPointScale;
            varying vec3 vColor;
            varying float vAlpha;

            void main() {
              float localT = clamp((uAssemble - aDelay) / max(0.22, 1.0 - aDelay), 0.0, 1.0);
              float ease = 1.0 - pow(max(1.0 - localT, 0.0), 3.0);

              // Subtle cosmic spiral swirl as particles coalesce into Lord Vishnu
              float swirlAng = (1.0 - ease) * 2.1;
              float cs = cos(swirlAng);
              float sn = sin(swirlAng);
              vec3 sPos = vec3(
                aScatter.x * cs - aScatter.y * sn,
                aScatter.x * sn + aScatter.y * cs,
                aScatter.z
              );

              vec3 p = mix(sPos, position, ease);
              // Gentle divine breathing micro-shimmer once formed
              float breath = sin(uTime * 1.45 + aPhase) * 0.0028 * ease;
              p.x += breath * cos(aPhase);
              p.y += breath * sin(aPhase) + sin(uTime * 0.72) * 0.008 * ease;

              float twinkle = 0.84 + 0.16 * sin(uTime * 3.1 + aPhase * 3.7);
              vColor = color * mix(1.35, 1.04, ease) * twinkle;
              vAlpha = mix(0.28, 0.96, ease);

              vec4 mv = modelViewMatrix * vec4(p, 1.0);
              float ps = aSize * uPointScale * mix(1.35, 1.0, ease) * (250.0 / max(1.0, -mv.z));
              gl_PointSize = clamp(ps, 1.5, this.isSoftwareGl ? 6.5 : 11.0);
              gl_Position = projectionMatrix * mv;
            }
          `.replace('this.isSoftwareGl ? 6.5 : 11.0', this.isSoftwareGl ? '6.5' : '11.0'),
          fragmentShader: /* glsl */ `
            uniform float uOpacity;
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
              vec2 uv = gl_PointCoord - 0.5;
              float d = length(uv);
              if (d > 0.5) discard;
              float core = pow(max(1.0 - d * 2.0, 0.0), 1.65);
              gl_FragColor = vec4(vColor, core * vAlpha * uOpacity);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });

        this._geos.push(pGeo);
        this._mats.push(pMat);
        this._particles = new THREE.Points(pGeo, pMat);
        this._particles.frustumCulled = false;
        this.group.add(this._particles);
        this._ready = true;
      } catch (err) {
        console.warn('[VishnuCosmicApparition] Cutout extraction failed:', err);
      }
    };
    img.onerror = () => {
      console.warn('[VishnuCosmicApparition] Could not load Vishnu image at', VISHNU_IMG_URL);
    };
    img.src = VISHNU_IMG_URL;
  }

  /**
   * Update adaptive screen-filling scale, placement, assembly phase, and cosmic aura animation.
   * Positions the humongous deity directly in front of the active camera so he fills ~88–94% of
   * the viewport height adaptively in both PC landscape and mobile landscape browsers.
   */
  update(dt, camera, spaceProgress = 0, visible = false) {
    this.group.visible = Boolean(visible);
    if (!visible) {
      this._uOpacity.value = 0;
      return;
    }

    this._time += dt;
    this._uTime.value = this._time;

    // Apparition window during the curved Milky Way voyage (0.34 → 0.90)
    const startP = 0.32;
    const endP = 0.92;
    const u = Math.max(0, Math.min(1, (spaceProgress - startP) / (endP - startP)));

    // Smooth fade-in → commanding full cosmic presence → gentle fade-out as Emerald Planet approaches
    const fadeIn = Math.min(1, u / 0.16);
    const fadeOut = u > 0.84 ? Math.max(0, (1 - u) / 0.16) : 1;
    const opacity = Math.pow(Math.max(fadeIn, 0), 0.75) * fadeOut;

    // Particle assembly crystallizes swiftly from cosmic stardust into sharp full Vishwaroopam
    const assemble = Math.max(0, Math.min(1, (u - 0.02) / 0.42));

    this._uOpacity.value = opacity;
    this._uAssemble.value = assemble;
    this._progress = u;

    // Place very far in the deep cosmos yet scale to fill almost the entire screen adaptively!
    const dist = 240;
    if (camera) {
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
      this.group.position.copy(camera.position).addScaledVector(forward, dist);
      this.group.quaternion.copy(camera.quaternion);

      const fovRad = THREE.MathUtils.degToRad(camera.fov || 56);
      const frustumH = 2 * dist * Math.tan(fovRad * 0.5);
      const frustumW = frustumH * (camera.aspect || 16 / 9);
      // Fill ~91% of viewport height (and gracefully cap within 92% width on narrower screens)
      const targetH = Math.min(frustumH * 0.92, (frustumW * 0.92) / Math.max(0.45, this._aspect));
      const growPulse = 0.94 + Math.min(1, assemble) * 0.06 + Math.sin(this._time * 0.55) * 0.012;
      this.group.scale.setScalar(targetH * growPulse);
    }

    // Feathered luminous cutout veil fades in smoothly once particles coalesce
    if (this._veilMesh && this._veilMesh.material) {
      const veilT = Math.max(0, Math.min(1, (assemble - 0.34) / 0.56));
      this._veilMesh.material.opacity = veilT * veilT * opacity * 0.86;
    }

    // Rotating golden Sudarshan Chakra halo behind crown & Sheshnag canopy
    if (this._haloMesh && this._haloMesh.material) {
      this._haloMesh.rotation.z = this._time * 0.14;
      this._haloMesh.material.opacity = opacity * (0.28 + assemble * 0.42);
    }
    if (this._miniChakra && this._miniChakra.material) {
      this._miniChakra.rotation.z = -this._time * 2.2;
      this._miniChakra.material.opacity = opacity * Math.max(0, (assemble - 0.25) / 0.75) * 0.78;
    }
    if (this._auraMesh && this._auraMesh.material) {
      this._auraMesh.material.opacity = opacity * (0.24 + 0.08 * Math.sin(this._time * 0.9));
    }
  }

  /**
   * True 3D world-anchored cosmic reveal behind the humongous burning Sun!
   * As the camera pulls far back past the Space Express and Sun, Lord Vishnu towers
   * directly behind them across the Milky Way starfield with genuine parallax depth.
   */
  updateWorldAnchored(dt, camera, spaceProgress = 0, visible = false, worldPos = null, worldHeight = 620) {
    this.group.visible = Boolean(visible);
    if (!visible) {
      this._uOpacity.value = 0;
      return;
    }

    this._time += dt;
    this._uTime.value = this._time;

    // Reveal starts gently during solar zoom-out (0.26) and holds steady throughout the entire behind-Sun orbit (0.34 → 0.80)
    const startP = 0.26;
    const endP = 0.90;
    const u = Math.max(0, Math.min(1, (spaceProgress - startP) / (endP - startP)));

    const fadeIn = Math.min(1, u / 0.18);
    const fadeOut = u > 0.82 ? Math.max(0, (1 - u) / 0.18) : 1;
    const opacity = Math.pow(Math.max(fadeIn, 0), 0.72) * fadeOut;
    const assemble = Math.max(0, Math.min(1, u / 0.34));

    this._uOpacity.value = opacity;
    this._uAssemble.value = assemble;
    this._uPointScale.value = 3.25;
    this._progress = u;

    if (worldPos) {
      // Subtle divine rising lift as particles crystallize directly behind the Sun
      const riseOffset = (1 - Math.pow(Math.max(1 - assemble, 0), 2)) * 26;
      this.group.position.set(worldPos.x, worldPos.y + riseOffset, worldPos.z);
    }
    if (camera) {
      // Face smoothly toward the receding camera while staying upright in cosmic space
      this.group.lookAt(camera.position.x, this.group.position.y, camera.position.z);
    }
    const growPulse = 0.96 + assemble * 0.04 + Math.sin(this._time * 0.44) * 0.008;
    this.group.scale.setScalar(worldHeight * growPulse);

    if (this._veilMesh && this._veilMesh.material) {
      const veilT = Math.max(0, Math.min(1, (assemble - 0.2) / 0.52));
      this._veilMesh.material.opacity = veilT * veilT * opacity * 0.94;
    }
    if (this._haloMesh && this._haloMesh.material) {
      this._haloMesh.rotation.z = this._time * 0.12;
      this._haloMesh.material.opacity = opacity * (0.28 + assemble * 0.36);
    }
    if (this._miniChakra && this._miniChakra.material) {
      this._miniChakra.rotation.z = -this._time * 2.2;
      this._miniChakra.material.opacity = opacity * Math.max(0, (assemble - 0.16) / 0.84) * 0.85;
    }
    if (this._auraMesh && this._auraMesh.material) {
      this._auraMesh.material.opacity = opacity * (0.26 + 0.09 * Math.sin(this._time * 0.9));
    }
  }

  dispose() {
    this._disposed = true;
    this.parentGroup.remove(this.group);
    this._geos.forEach((g) => g.dispose());
    this._mats.forEach((m) => m.dispose());
    this._texs.forEach((t) => t.dispose());
  }
}
