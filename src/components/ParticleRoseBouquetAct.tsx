import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface ParticleRoseBouquetActProps {
  muted: boolean;
  onComplete: () => void;
}

const DURATION = 30;
const DOME_C = new THREE.Vector3(0, 1.35, -2.4);
const DOME_R = 3.55;
const BUNDLE = new THREE.Vector3(0.05, -2.75, -1.2);
const STEM_END_Y = -7.0;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

const D = Math.PI / 180;
const sphDir = (polar: number, az: number) =>
  new THREE.Vector3(
    Math.sin(polar * D) * Math.cos(az * D),
    Math.sin(polar * D) * Math.sin(az * D),
    Math.cos(polar * D)
  );

function buildLayout() {
  const R = rng(2026);
  const j = (a: number) => (R() - 0.5) * 2 * a;
  const RINGS: Array<[number, number, number]> = [
    [0, 1, 0.68],
    [23, 6, 0.63],
    [45, 11, 0.6],
    [66, 13, 0.57],
  ];
  const spec: Array<{ p: number; a: number; size: number; appear: number; bloom: number; dur: number; final: number }> = [];
  let n = 0;
  const TOTAL = 31;
  RINGS.forEach(([p, count, size], ri) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 360 + ri * 17 + 90;
      const order = n / (TOTAL - 1);
      const appear = n === 0 ? 0.35 : 1.2 + order * 13.5 + j(0.4);
      const bloom = 15.8 + ri * 1.25 + R() * 1.6;
      const half = (ri === 2 && i % 4 === 1) || (ri === 3 && i % 5 === 2);
      spec.push({ p, a, size, appear, bloom, dur: 5.5 - ri * 0.35 + j(0.45), final: half ? 0.62 : 1.0 });
      n++;
    }
  });
  // 5 delicate tucked-in buds
  [
    [34, 60],
    [34, 240],
    [56, 150],
    [56, 330],
    [76, 90],
  ].forEach(([p, a], i) => {
    spec.push({
      p,
      a,
      size: 0.4,
      appear: [3.0, 4.4, 11.0, 12.6, 14.2][i],
      bloom: 20.5 + i * 0.5,
      dur: 3.0,
      final: [0.2, 0.32, 0.25, 0.42, 0.22][i],
    });
  });

  const ROSES = spec.map((s, id) => {
    const d = sphDir(s.p + j(3), s.a + j(4)).normalize();
    const head = DOME_C.clone().addScaledVector(d, DOME_R * (s.size < 0.45 ? 0.95 : 1));
    const axis = d.clone().add(new THREE.Vector3(j(0.18), j(0.12) + 0.06, j(0.08))).normalize();
    return { id, ...s, size: s.size * (1 + j(0.06)), head, axis, spin: R() * Math.PI * 2, tone: 0.86 + R() * 0.26 };
  });

  const nearestRose = (pos: THREE.Vector3) => {
    let best = -1;
    let bd = 1e9;
    ROSES.forEach((r) => {
      const d = r.head.distanceToSquared(pos);
      if (d < bd) {
        bd = d;
        best = r.id;
      }
    });
    return best;
  };

  const LEAVES: Array<{
    base: THREE.Vector3;
    dirv: THREE.Vector3;
    normal: THREE.Vector3;
    size: number;
    appear: number;
    seed: number;
    rose: number;
  }> = [];
  const L = rng(77);
  const gaps: Array<[number, number]> = [
    ...Array.from({ length: 6 }, (_, i) => [12, i * 60 + 30] as [number, number]),
    ...Array.from({ length: 10 }, (_, i) => [34, i * 36 + 8] as [number, number]),
    ...Array.from({ length: 12 }, (_, i) => [56, i * 30 + 20] as [number, number]),
    ...Array.from({ length: 12 }, (_, i) => [77, i * 30 + 5] as [number, number]),
  ];
  gaps.forEach(([p, a]) => {
    const d = sphDir(p + (L() - 0.5) * 6, a + (L() - 0.5) * 10).normalize();
    const base = DOME_C.clone().addScaledVector(d, DOME_R * (p > 70 ? 0.93 : 0.84));
    const out = new THREE.Vector3(d.x, d.y, 0);
    if (out.lengthSq() < 1e-4) out.set(Math.cos(a * D), Math.sin(a * D), 0);
    out.normalize();
    const tip = out.clone().multiplyScalar(0.8).addScaledVector(d, 0.55).normalize();
    LEAVES.push({
      base,
      dirv: tip,
      normal: d,
      size: p > 70 ? 0.85 + L() * 0.25 : p < 20 ? 0.4 + L() * 0.1 : 0.5 + L() * 0.18,
      appear: 5.2 + L() * 9 + (p > 60 ? 2 : 0),
      seed: L(),
      rose: nearestRose(base),
    });
  });

  // Collar of larger leaves tucked beneath the dome
  for (let i = 0; i < 7; i++) {
    const a = (205 + i * 21) * D;
    const base = new THREE.Vector3(BUNDLE.x + Math.cos(a) * 0.35, BUNDLE.y + 0.55, BUNDLE.z + Math.sin(a) * 0.35);
    const dirv = new THREE.Vector3(Math.cos(a) * 0.78, -0.58, Math.sin(a) * 0.52).normalize();
    const normal = new THREE.Vector3(Math.cos(a) * 0.35, 0.65, 0.65).normalize();
    LEAVES.push({ base, dirv, normal, size: 1.05 + L() * 0.22, appear: 11.5 + i * 0.45, seed: L(), rose: -1 });
  }

  return { ROSES, LEAVES };
}

function petalShape(u: number) {
  const x = 2.0 * Math.pow(Math.max(u, 0), 1.3) - 1.0;
  return Math.sqrt(Math.max(0.0, 1.0 - Math.pow(Math.abs(x), 2.4)));
}

function basisFromAxis(axis: THREE.Vector3) {
  const up = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const t1 = new THREE.Vector3().crossVectors(up, axis).normalize();
  const t2 = new THREE.Vector3().crossVectors(axis, t1).normalize();
  return { t1, t2 };
}

function stemCurve(r: { head: THREE.Vector3; id: number }) {
  const spread = ((r.id % 5) - 2) * 0.14;
  const end = new THREE.Vector3(
    BUNDLE.x + (r.head.x - BUNDLE.x) * -0.18 + spread,
    STEM_END_Y + (r.id % 4) * 0.28,
    BUNDLE.z + (r.head.z - BUNDLE.z) * -0.12
  );
  const mid = new THREE.Vector3(
    BUNDLE.x + (r.id % 3 - 1) * 0.18,
    BUNDLE.y + (r.id % 5) * 0.08,
    BUNDLE.z + ((r.id * 7) % 3 - 1) * 0.12
  );
  return new THREE.CatmullRomCurve3([r.head.clone(), mid, end]);
}

// Gentle warm romantic acoustic chord swell via Web Audio
function playRomanticPadChord(ctx: AudioContext, master: GainNode, notes: number[], dur: number) {
  const now = ctx.currentTime;
  notes.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    const st = now + idx * 0.18;
    osc.frequency.setValueAtTime(f, st);
    g.gain.setValueAtTime(0.0001, st);
    g.gain.linearRampToValueAtTime(0.036, st + 0.85);
    g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
    osc.connect(g).connect(master);
    osc.start(st);
    osc.stop(st + dur + 0.08);
  });
}

export function ParticleRoseBouquetAct({ muted, onComplete }: ParticleRoseBouquetActProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const audioGainRef = useRef<GainNode | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [progress, setProgress] = useState(0);
  const [captionOpacity, setCaptionOpacity] = useState(0);

  useEffect(() => {
    if (audioGainRef.current) {
      audioGainRef.current.gain.value = muted ? 0 : 0.72;
    }
  }, [muted]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    // Gentle optional harp/pad audio
    let audioCtx: AudioContext | null = null;
    let masterGain: GainNode | null = null;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = mutedRef.current ? 0 : 0.72;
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
    renderer.setClearColor(0x060205, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onCompleteRef.current();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, W / Math.max(1, H), 0.1, 80);
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const density = isSoftware ? 0.22 : 0.56; // Lush ~205k particles on GPU, crisp ~80k on software WebGL
    const { ROSES, LEAVES } = buildLayout();

    // Soft velvet burgundy vignette backdrop
    const bgGeo = new THREE.PlaneGeometry(40, 32);
    const bgMat = new THREE.ShaderMaterial({
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float d = length((vUv - vec2(0.5, 0.52)) * vec2(1.15, 1.0));
          vec3 core = vec3(0.11, 0.018, 0.036);
          vec3 edge = vec3(0.015, 0.005, 0.012);
          gl_FragColor = vec4(mix(core, edge, smoothstep(0.0, 0.72, d)), 1.0);
        }
      `,
    });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.position.z = -14;
    scene.add(bgMesh);
    geometries.push(bgGeo);
    materials.push(bgMat);

    // ─── Build Parametric Rose Particle Cloud (36 Roses × 22 Petals) ───────
    const R = rng(1337);
    const estRosePts = Math.ceil(ROSES.length * 10200 * density) + 4096;
    const pos = new Float32Array(estRosePts * 3);
    const aRoseA = new Float32Array(estRosePts * 4);
    const aRoseB = new Float32Array(estRosePts * 4);
    const aRoseT = new Float32Array(estRosePts * 4);
    const aPetal = new Float32Array(estRosePts * 4);
    const aPetal2 = new Float32Array(estRosePts * 4);
    const aUV = new Float32Array(estRosePts * 4);

    let o = 0;
    const GOLDEN = 2.399963229728653;
    ROSES.forEach((r) => {
      const { t1 } = basisFromAxis(r.axis);
      const nPetals = 22;
      const ptsPerPetal = Math.max(48, Math.round(390 * density));
      const nSepal = Math.max(60, Math.round(900 * density));
      const nHip = Math.max(30, Math.round(450 * density));

      const put = (
        p: { theta: number; k: number; L: number; W: number; r0: number; jit: number },
        u: number,
        v: number,
        type: number
      ) => {
        if (o >= estRosePts) return;
        pos[o * 3] = r.head.x;
        pos[o * 3 + 1] = r.head.y;
        pos[o * 3 + 2] = r.head.z;
        aRoseA[o * 4] = r.head.x;
        aRoseA[o * 4 + 1] = r.head.y;
        aRoseA[o * 4 + 2] = r.head.z;
        aRoseA[o * 4 + 3] = r.size;
        aRoseB[o * 4] = r.axis.x;
        aRoseB[o * 4 + 1] = r.axis.y;
        aRoseB[o * 4 + 2] = r.axis.z;
        aRoseB[o * 4 + 3] = r.spin;
        aRoseT[o * 4] = r.appear;
        aRoseT[o * 4 + 1] = r.bloom;
        aRoseT[o * 4 + 2] = r.dur;
        aRoseT[o * 4 + 3] = r.final;
        aPetal[o * 4] = p.theta;
        aPetal[o * 4 + 1] = p.k;
        aPetal[o * 4 + 2] = p.L;
        aPetal[o * 4 + 3] = p.W;
        aPetal2[o * 4] = p.r0;
        aPetal2[o * 4 + 1] = p.jit;
        aPetal2[o * 4 + 2] = type;
        aPetal2[o * 4 + 3] = r.id;
        aUV[o * 4] = u;
        aUV[o * 4 + 1] = v;
        aUV[o * 4 + 2] = R();
        aUV[o * 4 + 3] = t1.x * 0.5 + 0.5;
        o++;
      };

      for (let pi = 0; pi < nPetals; pi++) {
        const k = pi / (nPetals - 1);
        const p = {
          theta: pi * GOLDEN + r.spin,
          k,
          L: 0.62 + 0.74 * k,
          W: 0.44 + 0.48 * Math.pow(k, 0.75),
          r0: 0.04 + 0.34 * Math.pow(k, 1.35),
          jit: (R() - 0.5) * 9.0,
        };
        for (let c = 0; c < ptsPerPetal; c++) {
          let u: number;
          let v: number;
          if (c % 9 === 0) {
            u = 0.08 + R() * 0.92;
            v = (R() < 0.5 ? -1 : 1) * (0.95 + R() * 0.05);
            if (R() < 0.3) {
              u = 0.94 + R() * 0.06;
              v = R() * 2 - 1;
            }
          } else {
            let tries = 0;
            do {
              u = R();
              tries++;
            } while (tries < 6 && R() > petalShape(u) + 0.05);
            v = R() * 2 - 1;
          }
          put(p, u, v, 0);
        }
      }

      for (let s = 0; s < 5; s++) {
        const sp = { theta: (s / 5) * Math.PI * 2 + r.spin + 0.4, k: 0.5, L: 1.0 + R() * 0.2, W: 0.26, r0: 0.27, jit: 0 };
        const each = Math.ceil(nSepal / 5);
        for (let c = 0; c < each; c++) put(sp, Math.sqrt(R()), R() * 2 - 1, 1);
      }
      const hip = { theta: 0, k: 0, L: 0, W: 0, r0: 0, jit: 0 };
      for (let c = 0; c < nHip; c++) put(hip, R(), R(), 2);
    });

    const roseGeo = new THREE.BufferGeometry();
    roseGeo.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, o * 3), 3));
    roseGeo.setAttribute('aRoseA', new THREE.BufferAttribute(aRoseA.slice(0, o * 4), 4));
    roseGeo.setAttribute('aRoseB', new THREE.BufferAttribute(aRoseB.slice(0, o * 4), 4));
    roseGeo.setAttribute('aRoseT', new THREE.BufferAttribute(aRoseT.slice(0, o * 4), 4));
    roseGeo.setAttribute('aPetal', new THREE.BufferAttribute(aPetal.slice(0, o * 4), 4));
    roseGeo.setAttribute('aPetal2', new THREE.BufferAttribute(aPetal2.slice(0, o * 4), 4));
    roseGeo.setAttribute('aUV', new THREE.BufferAttribute(aUV.slice(0, o * 4), 4));
    geometries.push(roseGeo);

    const commonGLSL = /* glsl */ `
      uniform float uT, uWind, uSize, uPxScale;
      uniform vec3 uDomeC;
      float easeOut(float x) { return 1.0 - pow(max(0.0, 1.0 - x), 3.0); }
      float gust(float t) { return 0.72 + 0.28 * sin(t * 0.43) + 0.35 * pow(max(0.0, 0.5 + 0.5 * sin(t * 0.21 + 1.4)), 4.0); }
      vec3 windOffset(float id, float t) {
        float x = sin(t * 0.83 + id * 1.37) * 0.55 + sin(t * 1.71 + id * 0.53) * 0.22 + sin(t * 0.31 + id * 2.1) * 0.35 + sin(t * 2.9 + id) * 0.05;
        float z = sin(t * 0.67 + id * 0.91 + 1.0) * 0.45 + sin(t * 1.43 + id * 1.9) * 0.18 + sin(t * 0.27 + id * 0.7) * 0.25;
        return vec3(x, 0.12 * x * z - 0.05 * abs(x), z) * 0.055 * gust(t);
      }
      vec3 headNow(vec3 head, float appear, float t) {
        float k = smoothstep(0.0, 1.0, clamp((t - appear) / 7.5, 0.0, 1.0));
        return mix(uDomeC + (head - uDomeC) * 0.5, head, k);
      }
    `;

    const roseMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uT: { value: 0 },
        uWind: { value: 1.0 },
        uSize: { value: 0.088 },
        uPxScale: { value: (H * pxRatio) / (2 * Math.tan((40 * Math.PI) / 360)) },
        uDomeC: { value: DOME_C.clone() },
      },
      vertexShader: /* glsl */ `
        ${commonGLSL}
        attribute vec4 aRoseA, aRoseB, aRoseT, aPetal, aPetal2, aUV;
        varying vec3 vColor;
        float shapeP(float u) { float x = 2.0 * pow(max(u, 0.0), 1.3) - 1.0; return sqrt(max(0.0, 1.0 - pow(abs(x), 2.4))); }
        float shapeS(float u) { return pow(max(0.0, sin(3.14159265 * pow(max(u, 0.0), 0.5))), 1.2) * (1.0 - 0.35 * u); }
        vec3 petal(float u, float v, float theta, float r0, float L, float W, float phi, float bend, float wrap, float cup, float roll, float sep) {
          float rho = 0.0, y = 0.0;
          float du = u / 6.0;
          for (int i = 0; i < 6; i++) {
            float s = (float(i) + 0.5) * du;
            float a = phi + bend * pow(max(s, 0.0), 1.5);
            rho += sin(a) * L * du;
            y += cos(a) * L * du;
          }
          float aU = phi + bend * pow(max(u, 0.0), 1.5);
          rho += r0;
          float w = W * (sep > 0.5 ? shapeS(u) : shapeP(u));
          float Rw = max(rho, 0.04) / max(wrap, 0.05);
          float al = clamp(v * w / Rw, -2.9, 2.9);
          float ang = theta + al;
          vec2 ec = vec2(cos(ang), sin(ang));
          float off = cup * w * v * v * (0.4 + 0.6 * u) - roll * w * (smoothstep(0.45, 1.0, u) * pow(max(abs(v), 0.0), 2.5) + 0.45 * smoothstep(0.8, 1.0, u));
          return vec3(cos(theta) * (rho - Rw) + ec.x * Rw - cos(aU) * ec.x * off, y + sin(aU) * off, sin(theta) * (rho - Rw) + ec.y * Rw - cos(aU) * ec.y * off);
        }
        vec3 redRamp(float x) {
          x = clamp(x, 0.0, 1.0);
          vec3 c0 = vec3(0.18, 0.015, 0.035);
          vec3 c1 = vec3(0.38, 0.025, 0.065);
          vec3 c2 = vec3(0.58, 0.045, 0.095);
          vec3 c3 = vec3(0.78, 0.08, 0.13);
          vec3 c4 = vec3(0.90, 0.12, 0.15);
          vec3 c5 = vec3(1.0, 0.30, 0.28);
          if (x < 0.2) return mix(c0, c1, x / 0.2);
          if (x < 0.42) return mix(c1, c2, (x - 0.2) / 0.22);
          if (x < 0.64) return mix(c2, c3, (x - 0.42) / 0.22);
          if (x < 0.84) return mix(c3, c4, (x - 0.64) / 0.2);
          return mix(c4, c5, (x - 0.84) / 0.16);
        }
        void main() {
          float id = aPetal2.w, type = aPetal2.z;
          float appear = aRoseT.x, bloomT = aRoseT.y, dur = aRoseT.z, fin = aRoseT.w;
          float t = uT;
          float asmb = clamp((t - appear - aUV.z * 1.6) / 1.1, 0.0, 1.0);
          if (asmb <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec3(0.0); return; }
          float grow = clamp((t - appear) / max(2.0, bloomT - appear), 0.0, 1.0);
          float scale = aRoseA.w * mix(0.34, 1.0, 1.0 - pow(max(0.0, 1.0 - grow), 2.0));
          float bp = clamp((t - bloomT) / dur, 0.0, 1.0);
          float bloom = fin * (0.5 - 0.5 * cos(3.14159265 * bp));
          bloom += 0.012 * fin * sin(t * 0.9 + id * 1.7) * smoothstep(23.0, 27.0, t);
          float gw = uWind * gust(t);
          float k = aPetal.y, u = aUV.x, v = aUV.y;
          const float DEG = 0.01745329;
          vec3 l, lu, lv;
          if (type < 1.5) {
            float phi, bend, wrap, cup, roll;
            if (type < 0.5) {
              float b = clamp((bloom - (1.0 - k) * 0.42) / 0.58, 0.0, 1.0);
              float e = b * b * (3.0 - 2.0 * b);
              float flutter = gw * (0.012 + 0.068 * k * u * u) * sin(t * 2.6 + aUV.w * 6.0 + k * 9.0 + id);
              phi = mix(3.0 + 12.0 * k, 12.0 + 64.0 * pow(max(k, 0.0), 1.3) + aPetal2.y, e) * DEG + flutter;
              bend = mix(-(10.0 + 44.0 * k), -14.0 + 52.0 * k, e) * DEG;
              wrap = mix(1.0, 0.95 - 0.5 * k, e);
              cup = mix(0.28, 0.14, e);
              roll = mix(0.04, 0.32 * k + 0.08, e);
            } else {
              float se = bloom;
              phi = mix(18.0, 102.0, se) * DEG;
              bend = mix(-22.0, 28.0, se) * DEG;
              wrap = 0.42; cup = 0.1; roll = 0.05;
            }
            l = petal(u, v, aPetal.x, aPetal2.x, aPetal.z, aPetal.w, phi, bend, wrap, cup, roll, type);
            lu = petal(min(1.0, u + 0.03), v, aPetal.x, aPetal2.x, aPetal.z, aPetal.w, phi, bend, wrap, cup, roll, type) - l;
            lv = petal(u, clamp(v + 0.05, -1.0, 1.0), aPetal.x, aPetal2.x, aPetal.z, aPetal.w, phi, bend, wrap, cup, roll, type) - l;
          } else {
            float th = u * 6.283185;
            float yy = -0.32 * v;
            float rr = mix(0.28, 0.08, v);
            l = vec3(cos(th) * rr, yy, sin(th) * rr);
            lu = vec3(-sin(th), 0.0, cos(th));
            lv = vec3(0.0, -1.0, 0.0);
          }

          vec3 ax = normalize(aRoseB.xyz);
          vec3 up = abs(ax.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
          vec3 t1 = normalize(cross(up, ax));
          vec3 t2 = cross(ax, t1);
          vec3 localW = (t1 * l.x + ax * l.y + t2 * l.z) * scale;
          vec3 N = normalize(cross(t1 * lu.x + ax * lu.y + t2 * lu.z, t1 * lv.x + ax * lv.y + t2 * lv.z));

          vec3 head = headNow(aRoseA.xyz, appear, t) + windOffset(id, t) * uWind;
          vec3 world = head + localW;
          float e = easeOut(asmb);
          vec3 scatter = head + localW * (1.35 + 0.85 * aUV.w) + vec3(0.0, 0.25, 0.0);
          vec3 pos = mix(scatter, world, e);

          float tone = 0.86 + 0.26 * fract(sin(id * 12.9898) * 43758.5453);
          vec3 base;
          float ao = 1.0;
          if (type < 0.5) {
            float c = 0.14 + 0.56 * u * (0.5 + 0.5 * k) + 0.2 * smoothstep(0.86, 1.0, abs(v)) + 0.14 * smoothstep(0.88, 1.0, u);
            base = redRamp(c * tone);
            ao = mix(0.35, 1.0, smoothstep(0.0, 0.75, u)) * mix(0.55, 1.0, k);
          } else if (type < 1.5) {
            base = mix(vec3(0.05, 0.17, 0.06), vec3(0.24, 0.42, 0.14), u);
            base = mix(base, vec3(0.42, 0.08, 0.05), smoothstep(0.86, 1.0, u));
          } else {
            base = vec3(0.12, 0.3, 0.1);
          }
          vec3 V = normalize(cameraPosition - pos);
          if (dot(N, V) < 0.0) N = -N;
          vec3 L1 = normalize(vec3(-0.5, 0.75, 0.62));
          vec3 L2 = normalize(vec3(0.75, -0.25, 0.5));
          float diff = max(dot(N, L1), 0.0);
          float fill = max(dot(N, L2), 0.0);
          float rim = pow(max(0.0, 1.0 - abs(dot(N, V))), 3.0);
          vColor = base * (0.34 + 1.2 * diff) * ao + base * fill * 0.35 + vec3(0.85, 0.12, 0.14) * rim * 0.28 * ao + (1.0 - e) * vec3(0.45, 0.08, 0.1);

          vec4 mv = viewMatrix * vec4(pos, 1.0);
          gl_PointSize = max(1.0, uSize * (0.8 + 0.5 * fract(aUV.z * 7.31)) * uPxScale / max(1.2, -mv.z) * mix(0.4, 1.0, e));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.26, d);
          float hl = 1.0 + 0.25 * smoothstep(0.3, 0.0, length(c - vec2(-0.12, -0.12)));
          gl_FragColor = vec4(vColor * hl, a);
        }
      `,
    });
    const rosePoints = new THREE.Points(roseGeo, roseMat);
    rosePoints.frustumCulled = false;
    scene.add(rosePoints);
    materials.push(roseMat);

    // ─── Foliage: Leaves, Stems & Thorns ───────────────────────────────────
    const fPos: number[] = [];
    const fBase: number[] = [];
    const fNorm: number[] = [];
    const fRose: number[] = [];
    const fInfo: number[] = [];
    const fParam: number[] = [];
    const Rf = rng(4242);

    const pushF = (p: THREE.Vector3, base: THREE.Vector3, n: THREE.Vector3, rose: number[], info: number[], param: number[]) => {
      fPos.push(p.x, p.y, p.z);
      fBase.push(base.x, base.y, base.z);
      fNorm.push(n.x, n.y, n.z);
      fRose.push(rose[0], rose[1], rose[2], rose[3]);
      fInfo.push(info[0], info[1], info[2], info[3]);
      fParam.push(param[0], param[1], param[2], param[3]);
    };

    const roseInfo = (id: number) => (id < 0 ? [0, 0, 0, -1] : [ROSES[id].head.x, ROSES[id].head.y, ROSES[id].head.z, ROSES[id].appear]);

    LEAVES.forEach((lf) => {
      const N = lf.normal.clone().normalize();
      const Dv = lf.dirv.clone().addScaledVector(N, -lf.dirv.dot(N)).normalize();
      const S = N.clone().cross(Dv).normalize();
      const Ll = 0.95 * lf.size;
      const Wl = 0.36 * lf.size;
      const fold = 0.35 + Rf() * 0.2;
      const curl = 0.2 + Rf() * 0.25;
      const cnt = Math.max(80, Math.round(1450 * lf.size * lf.size * density));
      for (let c = 0; c < cnt; c++) {
        let u: number;
        let v: number;
        if (c % 10 === 0) {
          u = Rf();
          v = (Rf() - 0.5) * 0.06;
        } else {
          let tries = 0;
          do {
            u = Rf();
            tries++;
          } while (tries < 6 && Rf() > Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.max(u, 0), 0.72))), 0.9) + 0.03);
          v = Rf() * 2 - 1;
        }
        const w = Wl * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.max(u, 0), 0.72))), 0.9) * (1 + 0.05 * Math.sin(u * 40));
        const p = lf.base
          .clone()
          .addScaledVector(Dv, u * Ll)
          .addScaledVector(S, v * w)
          .addScaledVector(N, fold * Math.abs(v) * w * 0.4 - curl * u * u * Ll * 0.25);
        pushF(p, lf.base, N, roseInfo(lf.rose), [0, lf.rose, lf.appear, lf.seed], [u, v, lf.rose < 0 ? 1 : 0.12, Rf()]);
      }
    });

    ROSES.forEach((r) => {
      const path = stemCurve(r);
      const cnt = Math.max(90, Math.round(580 * density));
      const rad = 0.045;
      const up = new THREE.Vector3(0, 0, 1);
      for (let c = 0; c < cnt; c++) {
        const s = Rf();
        const P = path.getPointAt(s);
        const T = path.getTangentAt(s);
        const A = T.clone().cross(up);
        if (A.lengthSq() < 1e-4) A.set(1, 0, 0);
        A.normalize();
        const B = T.clone().cross(A).normalize();
        const ang = Rf() * Math.PI * 2;
        const nrm = A.clone().multiplyScalar(Math.cos(ang)).addScaledVector(B, Math.sin(ang));
        const p = P.clone().addScaledVector(nrm, rad);
        pushF(p, r.head, nrm, roseInfo(r.id), [1, r.id, r.appear, Rf()], [s, Math.sin(ang), 0, Rf()]);
      }
    });

    const folGeo = new THREE.BufferGeometry();
    folGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    folGeo.setAttribute('aBase', new THREE.Float32BufferAttribute(fBase, 3));
    folGeo.setAttribute('aNormal', new THREE.Float32BufferAttribute(fNorm, 3));
    folGeo.setAttribute('aRose', new THREE.Float32BufferAttribute(fRose, 4));
    folGeo.setAttribute('aInfo', new THREE.Float32BufferAttribute(fInfo, 4));
    folGeo.setAttribute('aParam', new THREE.Float32BufferAttribute(fParam, 4));
    geometries.push(folGeo);

    const folMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uT: { value: 0 },
        uWind: { value: 1.0 },
        uSize: { value: 0.088 },
        uPxScale: { value: (H * pxRatio) / (2 * Math.tan((40 * Math.PI) / 360)) },
        uDomeC: { value: DOME_C.clone() },
      },
      vertexShader: /* glsl */ `
        ${commonGLSL}
        attribute vec3 aBase, aNormal;
        attribute vec4 aRose, aInfo, aParam;
        varying vec3 vColor;
        void main() {
          float kind = aInfo.x, rid = aInfo.y, appear = aInfo.z, seed = aInfo.w;
          float t = uT;
          float gw = uWind * gust(t);
          vec3 delta = vec3(0.0);
          if (aRose.w >= 0.0) delta = (headNow(aRose.xyz, aRose.w, t) - aRose.xyz) + windOffset(rid, t) * uWind;
          vec3 p = position;
          vec3 base;
          float vis = 1.0;
          float u = aParam.x, v = aParam.y;
          if (kind < 0.5) {
            float g = easeOut(clamp((t - appear) / 3.5, 0.0, 1.0));
            float asmb = clamp((t - appear - aParam.w * 1.2) / 1.0, 0.0, 1.0);
            vis = asmb;
            p = aBase + (position - aBase) * mix(0.12, 1.0, g);
            p += aNormal * sin(t * 2.2 + seed * 6.28 + u * 1.7) * 0.07 * u * u * (0.25 + gw) * (0.6 + seed);
            p += aParam.z < 0.5 ? delta * 0.85 : vec3(sin(t * 0.7 + seed * 5.0), 0.0, 0.0) * 0.03 * u * uWind;
            vec3 em = vec3(0.05, 0.3, 0.13), fo = vec3(0.03, 0.18, 0.08), sa = vec3(0.28, 0.44, 0.3);
            base = mix(mix(fo, em, smoothstep(0.0, 0.6, seed)), sa, 0.25 * smoothstep(0.6, 1.0, seed));
            float vein = abs(v) < 0.05 ? 1.0 : step(fract(u * 7.0 - abs(v) * 1.8), 0.07) * step(0.12, abs(v)) * step(abs(v), 0.88);
            base = mix(base, base * 1.65 + vec3(0.04, 0.07, 0.04), vein * 0.55);
            base *= mix(1.0, 0.62, smoothstep(0.88, 1.0, abs(v)));
            p = mix(p + aNormal * 0.35 + vec3(0.0, 0.2, 0.0), p, easeOut(asmb));
          } else {
            float s = aParam.x;
            float grow = clamp((t - appear - 0.8) / 6.0, 0.0, 1.0);
            vis = step(s, grow * 1.02);
            p = position + delta * pow(max(0.0, 1.0 - s), 1.6);
            base = mix(vec3(0.12, 0.28, 0.11), vec3(0.26, 0.48, 0.19), 0.5 + 0.5 * aParam.y);
          }
          if (vis <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec3(0.0); return; }
          vec3 N = normalize(aNormal);
          vec3 V = normalize(cameraPosition - p);
          if (dot(N, V) < 0.0) N = -N;
          float diff = max(dot(N, normalize(vec3(-0.5, 0.75, 0.62))), 0.0);
          float spec = pow(max(dot(N, normalize(normalize(vec3(-0.5, 0.75, 0.62)) + V)), 0.0), 24.0);
          vColor = base * (0.36 + 1.1 * diff) + vec3(0.16, 0.25, 0.16) * spec * 0.32;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_PointSize = max(1.0, uSize * (kind < 0.5 ? 0.96 : 0.82) * (0.8 + 0.4 * aParam.w) * uPxScale / max(1.2, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vColor, smoothstep(0.5, 0.26, d));
        }
      `,
    });
    const folPoints = new THREE.Points(folGeo, folMat);
    folPoints.frustumCulled = false;
    scene.add(folPoints);
    materials.push(folMat);

    // ─── Floating Rose-Gold Stardust ───────────────────────────────────────
    const dustCount = isSoftware ? 400 : 1200;
    const dPos = new Float32Array(dustCount * 3);
    const dSeed = new Float32Array(dustCount);
    const Rd = rng(99);
    for (let i = 0; i < dustCount; i++) {
      dPos[i * 3] = (Rd() - 0.5) * 16;
      dPos[i * 3 + 1] = (Rd() - 0.5) * 14;
      dPos[i * 3 + 2] = (Rd() - 0.5) * 14 - 2;
      dSeed[i] = Rd();
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dustGeo.setAttribute('seed', new THREE.BufferAttribute(dSeed, 1));
    geometries.push(dustGeo);

    const dustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uT: { value: 0 },
        uDust: { value: 1.0 },
        uPxScale: { value: pxRatio },
      },
      vertexShader: /* glsl */ `
        uniform float uT, uDust, uPxScale;
        attribute float seed;
        varying float vA, vS;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + 8.0 + uT * (0.08 + seed * 0.14), 16.0) - 8.0;
          p.x += sin(uT * 0.24 + seed * 40.0) * 0.45;
          p.z += cos(uT * 0.2 + seed * 23.0) * 0.35;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.2 + seed * 2.5) * uPxScale * (18.0 / max(2.0, -mv.z));
          vA = uDust * (0.2 + 0.8 * pow(max(0.0, 0.5 + 0.5 * sin(uT * (0.65 + seed) + seed * 60.0)), 2.0));
          vS = seed;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vA, vS;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d) * vA * 0.5;
          gl_FragColor = vec4(mix(vec3(0.95, 0.28, 0.32), vec3(1.0, 0.78, 0.62), vS) * a, a);
        }
      `,
    });
    const dustPts = new THREE.Points(dustGeo, dustMat);
    dustPts.frustumCulled = false;
    scene.add(dustPts);
    materials.push(dustMat);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const pxS = (h * pxRatio) / (2 * Math.tan((40 * Math.PI) / 360));
      roseMat.uniforms.uPxScale.value = pxS;
      folMat.uniforms.uPxScale.value = pxS;
    };
    window.addEventListener('resize', onResize);

    const startMs = performance.now();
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

      // Romantic audio cues synced to bloom stages
      if (audioCtx && masterGain && audioCtx.state === 'running' && !mutedRef.current) {
        if (!c1 && t > 1.2) {
          c1 = true;
          playRomanticPadChord(audioCtx, masterGain, [261.63, 329.63, 392.0, 493.88], 5.5);
        }
        if (!c2 && t > 15.8) {
          c2 = true;
          playRomanticPadChord(audioCtx, masterGain, [293.66, 369.99, 440.0, 587.33], 6.5);
        }
        if (!c3 && t > 22.8) {
          c3 = true;
          playRomanticPadChord(audioCtx, masterGain, [329.63, 392.0, 493.88, 659.25], 6.8);
        }
      }

      roseMat.uniforms.uT.value = t;
      folMat.uniforms.uT.value = t;
      dustMat.uniforms.uT.value = t;

      // Smooth cinematic orbit rising over the blooming dome
      const aspect = camera.aspect;
      const baseDist = aspect < 0.85 ? 14.5 : aspect < 1.2 ? 12.2 : 10.6;
      const orbitAng = -0.35 + t * 0.048 + Math.sin(t * 0.25) * 0.08;
      const pullIn = Math.sin(Math.min(1, t / DURATION) * Math.PI) * 1.1;
      const dist = baseDist - pullIn;
      const camY = 0.2 + (t / DURATION) * 1.65 + Math.sin(t * 0.35) * 0.18;
      camera.position.set(
        DOME_C.x + Math.sin(orbitAng) * dist,
        camY,
        DOME_C.z + Math.cos(orbitAng) * dist
      );
      camera.lookAt(DOME_C.x, DOME_C.y - 0.35, DOME_C.z);

      if (nowMs - lastUi > 90) {
        lastUi = nowMs;
        setProgress(Math.min(1, t / DURATION));
        const capIn = Math.min(1, Math.max(0, (t - 1.5) / 1.8));
        const capOut = Math.min(1, Math.max(0, (DURATION - 0.8 - t) / 1.4));
        setCaptionOpacity(Math.min(capIn, capOut));
      }

      renderer.render(scene, camera);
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
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#060205] select-none">
      <div ref={containerRef} className="h-full w-full" />

      {/* Quiet Birthday Dedication */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-10 flex flex-col items-center px-6 text-center transition-opacity duration-300"
        style={{ opacity: captionOpacity }}
      >
        <p className="font-['Cormorant_Garamond',Georgia,serif] text-2xl font-medium italic tracking-wide text-[#ffd6dc] sm:text-3xl">
          For Jeetu · 36 Blooms That Never Fade
        </p>
        <div className="mt-3 h-[1px] w-48 overflow-hidden bg-[#ff5e78]/25">
          <div className="h-full bg-[#ff6b86]" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}

export default ParticleRoseBouquetAct;
