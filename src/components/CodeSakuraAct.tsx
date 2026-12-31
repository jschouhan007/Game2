import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface CodeSakuraActProps {
  muted: boolean;
  onComplete: () => void;
}

const DURATION = 22;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const r = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|mesa offscreen/i.test(r)) return true;
    }
  } catch {
    // ignore
  }
  return false;
}

function createBlossomSpriteTexture(size = 96): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Soft radiant pink halo
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.5);
  halo.addColorStop(0.0, 'rgba(255, 240, 248, 0.96)');
  halo.addColorStop(0.32, 'rgba(255, 178, 212, 0.72)');
  halo.addColorStop(0.7, 'rgba(255, 118, 172, 0.25)');
  halo.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Five delicate sakura petals
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 224, 238, 0.88)';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.16, size * 0.1, size * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPetalTexture(size = 64): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.translate(size / 2, size / 2);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.4);
  ctx.bezierCurveTo(size * 0.34, -size * 0.28, size * 0.28, size * 0.28, 0, size * 0.4);
  ctx.bezierCurveTo(-size * 0.28, size * 0.28, -size * 0.34, -size * 0.28, 0, -size * 0.4);
  const g = ctx.createLinearGradient(0, -size * 0.4, 0, size * 0.4);
  g.addColorStop(0.0, '#fff2f8');
  g.addColorStop(0.55, '#ffb7d5');
  g.addColorStop(1.0, '#f071a5');
  ctx.fillStyle = g;
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function playSakuraChime(ctx: AudioContext, master: GainNode, notes: number[]) {
  const now = ctx.currentTime;
  notes.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const st = now + idx * 0.14;
    osc.frequency.setValueAtTime(f, st);
    g.gain.setValueAtTime(0.0001, st);
    g.gain.linearRampToValueAtTime(0.04, st + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, st + 1.8);
    osc.connect(g).connect(master);
    osc.start(st);
    osc.stop(st + 1.9);
  });
}

const STAGE_LABELS = ['Skeleton', 'Wood', 'Blossoms', 'Petals'];

export function CodeSakuraAct({ muted, onComplete }: CodeSakuraActProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const audioGainRef = useRef<GainNode | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [stageIdx, setStageIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [captionOpacity, setCaptionOpacity] = useState(0);

  useEffect(() => {
    if (audioGainRef.current) {
      audioGainRef.current.gain.value = muted ? 0 : 0.7;
    }
  }, [muted]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    let audioCtx: AudioContext | null = null;
    let masterGain: GainNode | null = null;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = mutedRef.current ? 0 : 0.7;
        masterGain.connect(audioCtx.destination);
        audioGainRef.current = masterGain;
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      }
    } catch {
      // silent fallback
    }
    const unlock = () => {
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { passive: true });

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const isSoftware = detectSoftwareWebGL(renderer.getContext());
    const pxRatio = Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2);
    renderer.setPixelRatio(pxRatio);
    const W = container.clientWidth || window.innerWidth;
    const H = container.clientHeight || window.innerHeight;
    renderer.setSize(W, H);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onCompleteRef.current();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040308);
    scene.fog = new THREE.Fog(0x040308, 18, 46);

    const cam = new THREE.PerspectiveCamera(42, W / Math.max(1, H), 0.05, 160);
    const hemi = new THREE.HemisphereLight(0xffe6f0, 0x1a1210, 0.25);
    const key = new THREE.DirectionalLight(0xfff0e6, 0.0);
    key.position.set(6, 10, 5);
    const rim = new THREE.DirectionalLight(0xff9cc6, 0.0);
    rim.position.set(-6, 5, -8);
    scene.add(hemi, key, rim);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // ─── Recursive Seeded Cherry-Blossom Tree (`grow()`) ───────────────────
    const R = rng(1717);
    const MAX_DEPTH = isSoftware ? 7 : 8;
    const BR: Array<{ pts: THREE.Vector3[]; ss: number[]; r0: number; r1: number; depth: number }> = [];
    const TIPS: Array<{ p: THREE.Vector3; s: number }> = [];
    let SMAX = 0;

    function grow(p: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, depth: number, s0: number) {
      const steps = depth < 2 ? 10 : depth < 5 ? 6 : 3;
      const pts: THREE.Vector3[] = [p.clone()];
      const ss_: number[] = [s0];
      let cur = p.clone();
      const dir = d.clone();
      for (let i = 1; i <= steps; i++) {
        const wig = depth < 2 ? 0.16 : 0.32;
        dir.add(V((R() - 0.5) * wig, (R() - 0.5) * wig, (R() - 0.5) * wig));
        if (depth < 2) dir.add(V(Math.sin(i * 0.8 + depth) * 0.17, 0.04, Math.cos(i * 0.6) * 0.1));
        else if (depth < 6) {
          const horiz = V(dir.x, 0, dir.z);
          if (horiz.lengthSq() > 1e-4) dir.add(horiz.normalize().multiplyScalar(0.06));
          dir.add(V(0, 0.03, 0));
        } else {
          dir.add(V(0, -0.038, 0));
        }
        dir.normalize();
        cur = cur.clone().add(dir.clone().multiplyScalar(len / steps));
        pts.push(cur);
        ss_.push(s0 + (len * i) / steps);
      }
      const s1 = s0 + len;
      SMAX = Math.max(SMAX, s1);
      BR.push({ pts, ss: ss_, r0: rad, r1: rad * 0.68, depth });
      if (depth >= MAX_DEPTH || rad < 0.012) {
        TIPS.push({ p: cur, s: s1 });
        return;
      }
      const n = depth === 0 ? 3 : depth < 3 ? 3 : R() < 0.36 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const randV = V(R() - 0.5, R() - 0.5, R() - 0.5);
        const axis = randV.cross(dir);
        if (axis.lengthSq() < 1e-4) axis.set(1, 0, 0);
        axis.normalize();
        const ang = (depth === 0 ? 0.55 : 0.42) + R() * 0.45;
        const nd = dir.clone().applyAxisAngle(axis, ang).applyAxisAngle(dir, i * 2.1 + R());
        if (depth < 4) nd.y = Math.max(nd.y, 0.12);
        nd.normalize();
        grow(cur, nd, len * (0.7 + R() * 0.12), rad * (0.62 + R() * 0.08), depth + 1, s1);
      }
    }
    grow(V(0, 0, 0), V(0.05, 1, 0.02).normalize(), 1.95, 0.24, 0, 0);

    const U = {
      uTime: { value: 0 },
      uGrow: { value: 0 },
      uWood: { value: 0 },
      uBloom: { value: 0 },
      uPx: { value: pxRatio * H },
    };

    // Stage 1: Glowing Emerald Digital Skeleton (`LineSegments`)
    const linePos: number[] = [];
    const lineS: number[] = [];
    for (const br of BR) {
      for (let i = 0; i < br.pts.length - 1; i++) {
        const a = br.pts[i];
        const b = br.pts[i + 1];
        linePos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        lineS.push(br.ss[i] / SMAX, br.ss[i + 1] / SMAX);
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
    lineGeo.setAttribute('aS', new THREE.Float32BufferAttribute(lineS, 1));
    geometries.push(lineGeo);

    const lineMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: U,
      vertexShader: /* glsl */ `
        attribute float aS;
        varying float vS;
        void main() {
          vS = aS;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uGrow, uWood;
        varying float vS;
        void main() {
          if (vS > uGrow) discard;
          float tip = exp(-pow(max(0.0, (uGrow - vS) * 14.0), 2.0));
          float fade = 1.0 - smoothstep(0.0, 0.9, uWood);
          vec3 col = mix(vec3(0.18, 0.95, 0.48), vec3(0.85, 1.0, 0.88), tip);
          gl_FragColor = vec4(col, (0.52 + tip * 0.6) * fade);
        }
      `,
    });
    const skeletonLines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(skeletonLines);
    materials.push(lineMat);

    // Stage 2: Solid Sculpted Wood Trunk & Branches (smooth cylinders along main graph)
    const woodGroup = new THREE.Group();
    const woodMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: U,
      vertexShader: /* glsl */ `
        attribute float aS;
        varying vec3 vNorm;
        varying float vS;
        void main() {
          vS = aS;
          vNorm = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uWood;
        varying vec3 vNorm;
        varying float vS;
        void main() {
          float vis = smoothstep(vS - 0.08, vS + 0.05, uWood);
          if (vis < 0.05) discard;
          float ndl = max(0.0, dot(normalize(vNorm), normalize(vec3(0.5, 0.8, 0.4))));
          float rim = pow(max(0.0, 1.0 - abs(vNorm.z)), 2.2);
          vec3 bark = vec3(0.24, 0.14, 0.12) * (0.42 + 0.85 * ndl) + vec3(0.95, 0.56, 0.72) * rim * 0.25;
          // Delicate glowing green seam right as code turns into living wood
          float seam = exp(-pow((uWood - vS) * 10.0, 2.0));
          bark += vec3(0.35, 1.0, 0.55) * seam * 0.8;
          gl_FragColor = vec4(bark, vis);
        }
      `,
    });
    materials.push(woodMat);

    const wPos: number[] = [];
    const wNorm: number[] = [];
    const wS: number[] = [];
    const wIdx: number[] = [];
    let vOff = 0;
    const upRef = V(0, 1, 0);
    const xRef = V(1, 0, 0);

    for (const br of BR) {
      if (br.depth > 5) continue;
      const segs = br.depth < 2 ? 7 : 5;
      const rings = br.pts.length;
      for (let i = 0; i < rings; i++) {
        const p = br.pts[i];
        const tan = (
          i < rings - 1 ? br.pts[i + 1].clone().sub(p) : p.clone().sub(br.pts[i - 1])
        ).normalize();
        const ref = Math.abs(tan.y) < 0.9 ? upRef : xRef;
        const uAxis = ref.clone().cross(tan).normalize();
        const vAxis = tan.clone().cross(uAxis).normalize();
        const tFrac = i / Math.max(1, rings - 1);
        const rad = lerp(br.r0, br.r1, tFrac);
        const sNorm = br.ss[i] / SMAX;
        for (let j = 0; j < segs; j++) {
          const ang = (j / segs) * Math.PI * 2;
          const n = uAxis.clone().multiplyScalar(Math.cos(ang)).addScaledVector(vAxis, Math.sin(ang));
          wPos.push(p.x + n.x * rad, p.y + n.y * rad, p.z + n.z * rad);
          wNorm.push(n.x, n.y, n.z);
          wS.push(sNorm);
        }
      }
      for (let i = 0; i < rings - 1; i++) {
        for (let j = 0; j < segs; j++) {
          const jn = (j + 1) % segs;
          const a = vOff + i * segs + j;
          const b = vOff + i * segs + jn;
          const c = vOff + (i + 1) * segs + j;
          const d = vOff + (i + 1) * segs + jn;
          wIdx.push(a, b, d, a, d, c);
        }
      }
      vOff += rings * segs;
    }
    const woodGeo = new THREE.BufferGeometry();
    woodGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
    woodGeo.setAttribute('normal', new THREE.Float32BufferAttribute(wNorm, 3));
    woodGeo.setAttribute('aS', new THREE.Float32BufferAttribute(wS, 1));
    woodGeo.setIndex(wIdx);
    geometries.push(woodGeo);
    woodGroup.add(new THREE.Mesh(woodGeo, woodMat));
    scene.add(woodGroup);

    // Stage 3: Glowing Pink Sakura Blossoms
    const blossomTex = createBlossomSpriteTexture(96);
    textures.push(blossomTex);
    const blossomsPerTip = isSoftware ? 4 : 8;
    const bCount = TIPS.length * blossomsPerTip;
    const bPos = new Float32Array(bCount * 3);
    const bS = new Float32Array(bCount);
    const bCol = new Float32Array(bCount * 3);
    const bSeed = new Float32Array(bCount);
    let bi = 0;
    const pal = [
      new THREE.Color('#ffd6e8'),
      new THREE.Color('#ff9fc8'),
      new THREE.Color('#ff7eb6'),
      new THREE.Color('#fff0f6'),
    ];
    for (const tip of TIPS) {
      for (let k = 0; k < blossomsPerTip; k++) {
        bPos[bi * 3] = tip.p.x + (R() - 0.5) * 0.58;
        bPos[bi * 3 + 1] = tip.p.y + (R() - 0.5) * 0.45;
        bPos[bi * 3 + 2] = tip.p.z + (R() - 0.5) * 0.58;
        bS[bi] = clamp((tip.s / SMAX) * 0.85 + R() * 0.15, 0.25, 1.0);
        const col = pal[Math.floor(R() * pal.length)];
        bCol[bi * 3] = col.r;
        bCol[bi * 3 + 1] = col.g;
        bCol[bi * 3 + 2] = col.b;
        bSeed[bi] = R();
        bi++;
      }
    }
    const blGeo = new THREE.BufferGeometry();
    blGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    blGeo.setAttribute('aS', new THREE.BufferAttribute(bS, 1));
    blGeo.setAttribute('aCol', new THREE.BufferAttribute(bCol, 3));
    blGeo.setAttribute('aSeed', new THREE.BufferAttribute(bSeed, 1));
    geometries.push(blGeo);

    const blMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U, uMap: { value: blossomTex } },
      vertexShader: /* glsl */ `
        uniform float uBloom, uTime, uPx;
        attribute float aS, aSeed;
        attribute vec3 aCol;
        varying vec3 vCol;
        varying float vA;
        void main() {
          float pop = smoothstep(aS * 0.65, aS * 0.65 + 0.35, uBloom);
          vec3 p = position;
          p.x += sin(uTime * 1.1 + aSeed * 18.0) * 0.04 * pop;
          p.y += cos(uTime * 0.9 + aSeed * 14.0) * 0.03 * pop;
          vCol = aCol * (0.95 + 0.25 * sin(uTime * 2.2 + aSeed * 30.0));
          vA = pop * (0.72 + 0.28 * aSeed);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (0.34 + aSeed * 0.36) * pop * uPx / max(1.8, -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec3 vCol;
        varying float vA;
        void main() {
          if (vA <= 0.01) discard;
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(t.rgb * vCol, t.a * vA);
        }
      `,
    });
    const blossomPts = new THREE.Points(blGeo, blMat);
    blossomPts.frustumCulled = false;
    scene.add(blossomPts);
    materials.push(blMat);

    // Stage 4: Falling Swirling Sakura Petals
    const petalTex = createPetalTexture(64);
    textures.push(petalTex);
    const petalCount = isSoftware ? 260 : 620;
    const pGeo = new THREE.PlaneGeometry(0.14, 0.14);
    const pMat = new THREE.MeshBasicMaterial({
      map: petalTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      opacity: 0.9,
    });
    geometries.push(pGeo);
    materials.push(pMat);
    const petals = new THREE.InstancedMesh(pGeo, pMat, petalCount);
    petals.frustumCulled = false;
    scene.add(petals);
    const PD = Array.from({ length: petalCount }, () => {
      const tip = TIPS[Math.floor(R() * Math.max(1, TIPS.length))]?.p || V(0, 4, 0);
      return {
        x: tip.x + (R() - 0.5) * 2.2,
        y: tip.y + (R() - 0.5) * 1.2,
        z: tip.z + (R() - 0.5) * 2.2,
        sp: 0.45 + R() * 0.65,
        sw: 0.35 + R() * 0.7,
        ph: R() * Math.PI * 2,
        o: R() * 7.0,
        rx: R() * 3,
        ry: R() * 3,
      };
    });
    const dummy = new THREE.Object3D();

    // Base Ground Ring & Wireframe/Solid Stones from original code-sakura
    const rockGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const rockM = new THREE.MeshStandardMaterial({ color: 0x55565c, roughness: 0.95, flatShading: true, transparent: true, opacity: 0 });
    const rockW = new THREE.MeshBasicMaterial({
      color: 0x6dff8a,
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    geometries.push(rockGeo);
    materials.push(rockM, rockW);
    for (let i = 0; i < 14; i++) {
      const a = R() * Math.PI * 2;
      const r = 0.55 + R() * 1.5;
      const sx = 0.65 + R() * 0.75;
      const sy = 0.4 + R() * 0.35;
      const m = new THREE.Mesh(rockGeo, rockM);
      m.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r);
      m.scale.set(sx, sy, sx);
      m.rotation.set(R() * 3, R() * 3, R() * 3);
      scene.add(m);
      const w = new THREE.Mesh(rockGeo, rockW);
      w.position.copy(m.position);
      w.scale.copy(m.scale);
      w.rotation.copy(m.rotation);
      scene.add(w);
    }

    const groundGeo = new THREE.CircleGeometry(10, 64);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x100b10, roughness: 1, transparent: true, opacity: 0 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const ringGeo = new THREE.RingGeometry(2.0, 2.08, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x6dff8a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    scene.add(ring);
    geometries.push(groundGeo, ringGeo);
    materials.push(groundMat, ringMat);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      cam.aspect = w / Math.max(1, h);
      cam.updateProjectionMatrix();
      renderer.setSize(w, h);
      U.uPx.value = pxRatio * h;
    };
    window.addEventListener('resize', onResize);

    const startMs = performance.now();
    let lastStage = -1;
    let lastUi = 0;
    let c1 = false;
    let c2 = false;
    let c3 = false;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const nowMs = performance.now();
      const t = (nowMs - startMs) / 1000;
      if (t >= DURATION) {
        onCompleteRef.current();
        return;
      }

      U.uTime.value = t;
      const grow_ = ss(0.35, 6.2, t);
      const wood = ss(5.6, 9.8, t);
      const blo = ss(9.2, 15.2, t);
      U.uGrow.value = grow_ * 1.03;
      U.uWood.value = wood * 1.05;
      U.uBloom.value = blo * 1.15;

      // Audio cues synced to Code Sakura stages
      if (audioCtx && masterGain && audioCtx.state === 'running' && !mutedRef.current) {
        if (!c1 && t > 0.6) {
          c1 = true;
          playSakuraChime(audioCtx, masterGain, [392.0, 493.88, 587.33]);
        }
        if (!c2 && t > 9.3) {
          c2 = true;
          playSakuraChime(audioCtx, masterGain, [523.25, 659.25, 783.99, 1046.5]);
        }
        if (!c3 && t > 14.2) {
          c3 = true;
          playSakuraChime(audioCtx, masterGain, [783.99, 987.77, 1174.66, 1318.5]);
        }
      }

      // Smooth orbit rising under the blossoming crown
      const aspect = cam.aspect;
      const baseR = aspect < 0.85 ? 14.5 : 11.4;
      const th = 0.45 + t * 0.16;
      const rad = lerp(baseR, baseR + 2.0, ss(0, 10, t)) - 3.6 * Math.pow(ss(14.5, 21.0, t), 1.3);
      const hy = lerp(1.6, 3.8, ss(0, 11, t)) + 0.3 * ss(14.5, 21.0, t);
      const tgtY = lerp(1.8, 3.3, ss(0.5, 8, t)) + 0.8 * ss(14.5, 21.0, t);
      cam.position.set(Math.cos(th) * rad, hy, Math.sin(th) * rad);
      cam.lookAt(0, tgtY, 0);

      hemi.intensity = lerp(0.18, 1.15, wood);
      key.intensity = 2.2 * wood;
      rim.intensity = 1.65 * ss(8.2, 11.5, t);
      rockW.opacity = ss(0, 0.7, t) * (1 - wood) * 0.7;
      rockM.opacity = wood;
      groundMat.opacity = wood * 0.88;
      ringMat.opacity = ss(0, 0.9, t) * (1 - ss(5.2, 7.6, t)) * 0.6;
      ring.scale.setScalar(1 + t * 0.085);

      const pa = ss(13.0, 14.8, t);
      for (let i = 0; i < PD.length; i++) {
        const p = PD[i];
        const age = ((t - 12.8) * p.sp + p.o) % 7.0;
        const fall = Math.max(0, age);
        const y = p.y - fall * 0.95;
        const wx = Math.sin(t * 0.9 + p.ph) * p.sw + fall * 0.55;
        const wz = Math.cos(t * 0.7 + p.ph) * p.sw * 0.6;
        dummy.position.set(p.x + wx, Math.max(0.06, y), p.z + wz);
        dummy.rotation.set(p.rx + t * 2.0 * p.sp, p.ry + t * 1.4, t * 1.6 + p.ph);
        const vis = pa * (y > 0.06 && t > 12.8 ? 1 : 0);
        dummy.scale.setScalar(vis);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;

      const st = t < 5.6 ? 0 : t < 9.2 ? 1 : t < 13.8 ? 2 : 3;
      if (st !== lastStage) {
        lastStage = st;
        setStageIdx(st);
      }
      if (nowMs - lastUi > 90) {
        lastUi = nowMs;
        setProgress(clamp(t / DURATION, 0, 1));
        const cIn = clamp((t - 1.2) / 1.6, 0, 1);
        const cOut = clamp((DURATION - 0.6 - t) / 1.4, 0, 1);
        setCaptionOpacity(Math.min(cIn, cOut));
      }

      renderer.render(scene, cam);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', unlock);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((tex) => tex.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      if (audioCtx) {
        try {
          audioCtx.close().catch(() => {});
        } catch {
          // ignore
        }
      }
      audioGainRef.current = null;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#040308] select-none">
      <div ref={containerRef} className="h-full w-full" />

      {/* Stage Indicators & Birthday Dedication */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-8 flex flex-col items-center px-6 text-center transition-opacity duration-300"
        style={{ opacity: captionOpacity }}
      >
        <div className="mb-2 flex items-center gap-4 text-[10px] font-medium uppercase tracking-[0.2em]">
          {STAGE_LABELS.map((lbl, i) => (
            <span
              key={lbl}
              className={
                i < stageIdx
                  ? 'text-[#8bff9e]'
                  : i === stageIdx
                  ? 'text-white'
                  : 'text-[#6c7080]'
              }
            >
              {lbl}
            </span>
          ))}
        </div>
        <p className="font-['Cormorant_Garamond',Georgia,serif] text-2xl font-medium italic tracking-wide text-[#ffd6e8] sm:text-3xl">
          Happy Birthday Jeetu · May Every Season Bloom
        </p>
        <div className="mt-3 h-[1px] w-48 overflow-hidden bg-[#ff8fb8]/25">
          <div className="h-full bg-[#ff8fb8]" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}

export default CodeSakuraAct;
