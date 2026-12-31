import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, Moon, Sun, Sunrise, Volume2, VolumeX, Play, Compass, Sparkles } from 'lucide-react';

interface HerGardenOverlayProps {
  onClose: () => void;
}

type GardenMode = 'story' | 'stroll';
type TimePreset = 'day' | 'sunset' | 'night';

const DUR = 20;
const WISH_PRESETS = ['for Jeetu', 'Happy Birthday', 'for you'] as const;

// Exact botanical UV atlas from creative-code-reels/her-garden/src/night/daynight-atlas.json
const ATLAS: Record<
  string,
  {
    day: { u0: number; v0: number; u1: number; v1: number };
    night: { u0: number; v0: number; u1: number; v1: number };
    aspect: number;
  }
> = {
  rose: {
    day: { u0: 0.014322916666666666, v0: 0.011067708333333334, u1: 0.15201822916666666, v1: 0.3229166666666667 },
    night: { u0: 0.18098958333333334, v0: 0.011067708333333334, u1: 0.3186848958333333, v1: 0.3229166666666667 },
    aspect: 0.8831,
  },
  peony: {
    day: { u0: 0.3414713541666667, v0: 0.010416666666666666, u1: 0.4918619791666667, v1: 0.3229166666666667 },
    night: { u0: 0.5081380208333334, v0: 0.010416666666666666, u1: 0.6585286458333334, v1: 0.3229166666666667 },
    aspect: 0.9625,
  },
  tulip: {
    day: { u0: 0.6790364583333334, v0: 0.010416666666666666, u1: 0.8206380208333334, v1: 0.3229166666666667 },
    night: { u0: 0.845703125, v0: 0.010416666666666666, u1: 0.9873046875, v1: 0.3229166666666667 },
    aspect: 0.9062,
  },
  ranunculus: {
    day: { u0: 0.013671875, v0: 0.34375, u1: 0.15266927083333334, v1: 0.65625 },
    night: { u0: 0.18033854166666666, v0: 0.34375, u1: 0.3193359375, v1: 0.65625 },
    aspect: 0.8896,
  },
  marigold: {
    day: { u0: 0.3463541666666667, v0: 0.3444010416666667, u1: 0.4869791666666667, v1: 0.65625 },
    night: { u0: 0.5130208333333334, v0: 0.3444010416666667, u1: 0.6536458333333334, v1: 0.65625 },
    aspect: 0.9019,
  },
  lotus: {
    day: { u0: 0.6735026041666666, v0: 0.34375, u1: 0.826171875, v1: 0.65625 },
    night: { u0: 0.8401692708333334, v0: 0.34375, u1: 0.9928385416666666, v1: 0.65625 },
    aspect: 0.9771,
  },
  lavender: {
    day: { u0: 0.025390625, v0: 0.6770833333333334, u1: 0.14095052083333334, v1: 0.9895833333333334 },
    night: { u0: 0.19205729166666666, v0: 0.6770833333333334, u1: 0.3076171875, v1: 0.9895833333333334 },
    aspect: 0.7396,
  },
  mogra: {
    day: { u0: 0.3430989583333333, v0: 0.6770833333333334, u1: 0.4899088541666667, v1: 0.9895833333333334 },
    night: { u0: 0.509765625, v0: 0.6770833333333334, u1: 0.6565755208333334, v1: 0.9895833333333334 },
    aspect: 0.9396,
  },
  leaves: {
    day: { u0: 0.671875, v0: 0.681640625, u1: 0.8277994791666666, v1: 0.9895833333333334 },
    night: { u0: 0.8385416666666666, v0: 0.681640625, u1: 0.9944661458333334, v1: 0.9895833333333334 },
    aspect: 1.0127,
  },
};

const FLOWER_KINDS: Array<[string, number, [number, number], number]> = [
  ['rose', 0.16, [0.34, 0.5], 0.28],
  ['peony', 0.12, [0.36, 0.52], 0.24],
  ['tulip', 0.12, [0.3, 0.44], 0.26],
  ['ranunculus', 0.1, [0.3, 0.44], 0.24],
  ['marigold', 0.1, [0.3, 0.44], 0.22],
  ['lotus', 0.08, [0.36, 0.5], 0.22],
  ['lavender', 0.12, [0.45, 0.65], 0.12],
  ['mogra', 0.1, [0.32, 0.46], 0.2],
  ['leaves', 0.1, [0.5, 0.75], 0.0],
];

// Terrain & Winding Path math from her-garden/src/world/terrain.js
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function noise2(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, oct = 4): number {
  let s = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * noise2(x * f, y * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
}

const sm = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const ease = (x: number) => x * x * (3 - 2 * x);

const PATH_POINTS = [
  [0, 34],
  [-2.5, 24],
  [-4, 13],
  [-1.5, 3],
  [2.5, -7],
  [4, -18],
  [1.5, -29],
  [-3, -39],
  [-4.5, -50],
  [-1, -61],
  [3, -72],
  [2, -84],
].map(([x, z]) => new THREE.Vector3(x, 0, z));

const PATH = new THREE.CatmullRomCurve3(PATH_POINTS, false, 'catmullrom', 0.5);
const FAST_SAMPLES = PATH.getSpacedPoints(80);

function distToPathFast(x: number, z: number): number {
  let b = 1e9;
  for (let i = 0; i < FAST_SAMPLES.length; i++) {
    const p = FAST_SAMPLES[i];
    const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
    if (d < b) b = d;
  }
  return Math.sqrt(b);
}

function heightAt(x: number, z: number): number {
  return (fbm(x * 0.035, z * 0.035) - 0.5) * 0.9 + (noise2(x * 0.4, z * 0.4) - 0.5) * 0.06;
}

const DRIFT_PALETTE = [
  '#d8321e',
  '#ee7aa0',
  '#8a6ad2',
  '#f3d24a',
  '#f1eef6',
  '#5a7fe0',
  '#e85a8a',
  '#f2922a',
].map((h) => new THREE.Color(h));

function driftAt(x: number, z: number) {
  const amount = THREE.MathUtils.smoothstep(fbm(x * 0.05, z * 0.05 + 4), 0.3, 0.6);
  const cx = Math.floor((x + 6 * noise2(z * 0.07, 5)) / 9);
  const cz = Math.floor((z + 6 * noise2(x * 0.07, 9)) / 9);
  const h = Math.sin(cx * 127.1 + cz * 311.7) * 43758.5453;
  return { amount, idx: Math.floor((h - Math.floor(h)) * DRIFT_PALETTE.length) };
}

function groundColor(x: number, z: number, out = new THREE.Color()) {
  const n = fbm(x * 0.12 + 7, z * 0.12);
  out.setRGB(0.16 + 0.1 * n, 0.32 + 0.12 * n, 0.08 + 0.04 * n, THREE.SRGBColorSpace);
  const far = THREE.MathUtils.smoothstep(distToPathFast(x, z), 20, 88);
  if (far > 0) {
    const d = driftAt(x, z);
    out.lerp(DRIFT_PALETTE[d.idx], (0.25 + 0.42 * d.amount) * far);
  }
  return out;
}

function todAt(t: number) {
  return {
    dusk: sm(5.5, 9.5, t) * (1 - sm(10.5, 13.5, t)),
    night: sm(10, 14, t),
    bloom: Math.max(0, t - 12.8),
  };
}

// Reel camera choreography from her-garden/src/night/Reel.jsx
const P0 = 0.19;
const P1 = 0.282;
const STOP = 16.5;
const ARC_R = 3.0;
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();

function walkPose(t: number, pos: THREE.Vector3, look: THREE.Vector3, fwd = new THREE.Vector3()) {
  const u = Math.min(Math.max(t / STOP, 0), 1);
  const p = P0 + (P1 - P0) * (u * (2 - u));
  const a = PATH.getPointAt(p, _a);
  const dir = PATH.getPointAt(Math.min(p + 0.03, 1), _b).sub(a).setY(0).normalize();
  const yaw = -0.12 + 0.3 * sm(10.5, 16, t);
  fwd.set(
    dir.x * Math.cos(yaw) - dir.z * Math.sin(yaw),
    0,
    dir.x * Math.sin(yaw) + dir.z * Math.cos(yaw)
  );
  const eye = heightAt(a.x, a.z) + 0.85 + Math.sin(t * 0.8) * 0.02;
  const tilt = -0.3 + 0.75 * sm(14, 17.5, t);
  pos.set(a.x, eye, a.z);
  look.set(a.x + fwd.x * 6, eye + tilt, a.z + fwd.z * 6);
  return fwd;
}

const ARCS: Array<{ t0: number; t1: number; amp: number; at: number; C?: THREE.Vector3; r0?: THREE.Vector3 }> = [
  { t0: 4.4, t1: 9.8, amp: 0.85, at: 7.1 },
  { t0: 10.4, t1: 15.2, amp: -0.9, at: 12.8 },
];

function arcCentre(arc: (typeof ARCS)[number], out = new THREE.Vector3()) {
  const p = new THREE.Vector3();
  const l = new THREE.Vector3();
  const f = walkPose(arc.at, p, l);
  return out
    .copy(p)
    .addScaledVector(f, ARC_R)
    .setY(heightAt(p.x + f.x * ARC_R, p.z + f.z * ARC_R));
}

function camPose(t: number, pos: THREE.Vector3, look: THREE.Vector3, fwd = new THREE.Vector3()) {
  walkPose(t, pos, look, fwd);
  const ax = pos.x;
  const ay = pos.y;
  const az = pos.z;

  for (const arc of ARCS) {
    const w = ease(sm(arc.t0, arc.t0 + 2.2, t) * (1 - sm(arc.t1 - 2.2, arc.t1, t)));
    if (w <= 0) continue;
    if (!arc.C || !arc.r0) {
      arc.C = arcCentre(arc);
      const p0 = new THREE.Vector3();
      const l0 = new THREE.Vector3();
      walkPose(arc.at, p0, l0);
      arc.r0 = p0.sub(arc.C).setY(0);
    }
    const ang = arc.amp * ((2 * (t - arc.t0)) / (arc.t1 - arc.t0) - 1);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const r = arc.r0;
    const ox = arc.C.x + r.x * c - r.z * s;
    const oz = arc.C.z + r.x * s + r.z * c;
    pos.set(pos.x + (ox - pos.x) * w, pos.y + 0.12 * w, pos.z + (oz - pos.z) * w);
    look.lerp(_c.set(arc.C.x, arc.C.y + 0.55, arc.C.z), w);
  }

  // Opening aerial spiral down into the blooming valley
  const e = ease(sm(0, 4.6, t));
  if (e < 1) {
    const k = 1 - e;
    const th = 1.35 * k * k;
    const bx = -fwd.x * 26 * k;
    const bz = -fwd.z * 26 * k;
    const c = Math.cos(th);
    const s = Math.sin(th);
    pos.set(
      ax + bx * c - bz * s,
      ay + 17 * k * (2 - k) * 0.5 + 8.5 * k * k,
      az + bx * s + bz * c
    );
    const hl = _b.set(ax + fwd.x * 70, ay - 9, az + fwd.z * 70);
    look.lerpVectors(hl, look, ease(e));
  }
  return fwd;
}

const windGLSL = /* glsl */ `
  uniform float uTime, uPointerOn, uWindStrength;
  uniform vec3 uPointer;
  float gustAt(vec2 p, float t) {
    return 0.6 + 0.4 * sin(t * 0.21 + p.x * 0.013) + 0.55 * pow(max(0.5 + 0.5 * sin(t * 0.37 - p.x * 0.05 - p.y * 0.035), 0.0), 6.0);
  }
  vec2 windAt(vec2 p, float k, float flex, float t) {
    float g = gustAt(p, t) * uWindStrength;
    float w = sin(t * 1.3 + p.x * 0.35 + p.y * 0.21) * 0.6 + sin(t * 2.3 + p.x * 0.9 - p.y * 0.6) * 0.25 + sin(t * 0.7 - p.y * 0.12) * 0.5;
    vec2 d = vec2(0.85, 0.35) * (w * 0.55 + 0.45) * g + vec2(-0.3, 0.8) * sin(t * 1.9 + p.x * 1.7) * 0.18;
    return d * flex * k * k;
  }
  vec2 pointerPush(vec2 p, float k, float flex) {
    vec2 dv = p - uPointer.xz;
    float d = length(dv);
    float f = uPointerOn * smoothstep(2.6, 0.0, d);
    return (d > 1e-3 ? dv / d : vec2(0.0)) * f * 0.55 * k * k * flex;
  }
`;

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|mesa offscreen/i.test(renderer)) return true;
    }
  } catch {
    // ignore
  }
  return false;
}

const BUTTERFLY_PATTERNS = [
  { base: '#ff9e2c', edge: '#2d1c10', vein: '#5c2c0e', spots: '#fff1cc' },
  { base: '#5aa7ff', edge: '#142048', vein: '#23428c', spots: '#e6f4ff' },
  { base: '#f7a1c4', edge: '#4a1b34', vein: '#8c2d5c', spots: '#fff0f6' },
  { base: '#ffd966', edge: '#4a3310', vein: '#805717', spots: '#fff9e6' },
];

function createWingTexture(p: (typeof BUTTERFLY_PATTERNS)[number]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const shape = new Path2D();
  shape.moveTo(4, 66);
  shape.bezierCurveTo(18, 22, 68, 4, 118, 16);
  shape.bezierCurveTo(124, 52, 80, 62, 70, 66);
  shape.bezierCurveTo(108, 78, 104, 122, 70, 124);
  shape.bezierCurveTo(40, 126, 18, 92, 4, 66);
  shape.closePath();
  g.save();
  g.clip(shape);
  const grd = g.createRadialGradient(10, 64, 4, 10, 64, 130);
  grd.addColorStop(0, p.vein);
  grd.addColorStop(0.25, p.base);
  grd.addColorStop(0.8, p.base);
  grd.addColorStop(1, p.edge);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = p.vein;
  g.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.moveTo(6, 64);
    const a = -1.2 + i * 0.4;
    g.quadraticCurveTo(
      50 + Math.cos(a) * 20,
      64 + Math.sin(a) * 30,
      6 + Math.cos(a) * 120,
      64 + Math.sin(a) * 70
    );
    g.stroke();
  }
  g.lineWidth = 9;
  g.strokeStyle = p.edge;
  g.stroke(shape);
  g.fillStyle = p.spots;
  for (const [x, y, r] of [
    [104, 26, 5],
    [92, 16, 4],
    [112, 40, 4],
    [80, 108, 5],
    [94, 98, 3],
  ]) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Gentle procedural meadow breeze & evening cricket ambience for Her Garden. */
class GardenAmbience {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  cricketGain: GainNode | null = null;
  breezeGain: GainNode | null = null;
  muted = false;
  unlocked = false;

  unlock() {
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return false;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.6;
        this.master.connect(this.ctx.destination);

        // Soft breeze (filtered noise)
        const len = this.ctx.sampleRate * 3;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.02 * w) / 1.02;
          data[i] = last * 3.0;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 520;
        this.breezeGain = this.ctx.createGain();
        this.breezeGain.gain.value = 0.04;
        src.connect(lp).connect(this.breezeGain).connect(this.master);
        src.start();

        // Soft evening cricket shimmer modulated by uNight
        const cr = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();
        cr.type = 'sine';
        cr.frequency.value = 4120;
        lfo.frequency.value = 14.5;
        lfoG.gain.value = 0.5;
        this.cricketGain = this.ctx.createGain();
        this.cricketGain.gain.value = 0.0;
        lfo.connect(lfoG).connect(this.cricketGain.gain);
        cr.connect(this.cricketGain).connect(this.master);
        cr.start();
        lfo.start();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = this.ctx.state === 'running';
      return this.unlocked;
    } catch {
      return false;
    }
  }

  setNight(n: number) {
    if (!this.ctx || !this.cricketGain || !this.breezeGain) return;
    const now = this.ctx.currentTime;
    this.cricketGain.gain.setTargetAtTime(n * 0.008, now, 0.25);
    this.breezeGain.gain.setTargetAtTime(0.03 + (1 - n) * 0.025, now, 0.25);
  }

  playSparkleChime() {
    if (!this.ctx || !this.master || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0002, t);
      g.gain.linearRampToValueAtTime(0.038, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0002, t + 1.3);
      osc.connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + 1.35);
    });
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.08);
    }
  }

  dispose() {
    if (this.ctx) {
      try {
        this.ctx.close().catch(() => {});
      } catch {
        // ignore
      }
      this.ctx = null;
    }
  }
}

export function HerGardenOverlay({ onClose }: HerGardenOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<GardenAmbience | null>(null);

  const [mode, setMode] = useState<GardenMode>('story');
  const [timePreset, setTimePreset] = useState<TimePreset>('day');
  const [wishText, setWishText] = useState<string>('for Jeetu');
  const [muted, setMuted] = useState(false);
  const [clockLabel, setClockLabel] = useState('17:40  ☀');
  const [povOpacity, setPovOpacity] = useState(0);
  const [loadingAtlas, setLoadingAtlas] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  const modeRef = useRef<GardenMode>('story');
  modeRef.current = mode;
  const timePresetRef = useRef<TimePreset>('day');
  timePresetRef.current = timePreset;
  const wishRef = useRef<string>('for Jeetu');
  wishRef.current = wishText;
  const rebuildWishFnRef = useRef<((txt: string) => void) | null>(null);

  const handleClose = useCallback(() => {
    setFadeOut(true);
    setTimeout(() => {
      audioRef.current?.dispose();
      audioRef.current = null;
      onClose();
    }, 320);
  }, [onClose]);

  const toggleMute = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (!a.unlocked) a.unlock();
    const next = !muted;
    a.setMuted(next);
    setMuted(next);
  }, [muted]);

  useEffect(() => {
    rebuildWishFnRef.current?.(wishText);
  }, [wishText]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Reset arc caches cleanly each time the garden opens
    ARCS.forEach((a) => {
      delete a.C;
      delete a.r0;
    });

    const audio = new GardenAmbience();
    audioRef.current = audio;
    audio.unlock();
    const unlockOnGesture = () => {
      audio.unlock();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isSoftware = detectSoftwareWebGL(renderer.getContext());
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      handleClose();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    const fogColor = new THREE.Color('#e9c59a');
    scene.fog = new THREE.Fog(fogColor, 18, 220);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(48, width / Math.max(1, height), 0.1, 450);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // Shared Time-of-Day & Wind uniforms
    const SUN_DAY = new THREE.Vector3(-0.5, 0.2, -0.84).normalize();
    const SUN_SET = new THREE.Vector3(-0.56, -0.05, -0.83).normalize();
    const MOON = new THREE.Vector3(0.42, 0.3, -0.86).normalize();
    const FOG_DAY = new THREE.Color('#e9c59a');
    const FOG_DUSK = new THREE.Color('#e0957f');
    const FOG_NIGHT = new THREE.Color('#131b30');

    const uTime = { value: 0 };
    const uDusk = { value: 0 };
    const uNight = { value: 0 };
    const uSun = { value: SUN_DAY.clone() };
    const uMoon = { value: MOON.clone() };
    const uFog = { value: fogColor };
    const uPointer = { value: new THREE.Vector3(0, -100, 0) };
    const uPointerOn = { value: 0 };
    const uWindStrength = { value: 1 };
    const uCam = { value: new THREE.Vector3() };

    // Lights for butterflies & depth
    const hemi = new THREE.HemisphereLight('#fff2d6', '#35522a', 1.15);
    const sunLight = new THREE.DirectionalLight('#ffdca8', 1.55);
    sunLight.position.copy(SUN_DAY).multiplyScalar(40);
    scene.add(hemi, sunLight);

    // ─── Sky Dome (Golden Hour → Sunset → Moonlit Starry Night + Rising Moon) ───
    const skyGeo = new THREE.SphereGeometry(280, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uDusk,
        uNight,
        uSun,
        uMoon,
        uTime,
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uDusk, uNight, uTime;
        uniform vec3 uSun, uMoon;
        varying vec3 vDir;
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);

          // Golden hour palette
          vec3 dayZen = vec3(0.28, 0.56, 0.88);
          vec3 dayHor = vec3(0.98, 0.82, 0.58);
          vec3 dayCol = mix(dayHor, dayZen, pow(max(h, 0.0), 0.55));

          // Deep sunset palette
          vec3 duskZen = vec3(0.18, 0.22, 0.48);
          vec3 duskHor = vec3(0.98, 0.48, 0.34);
          vec3 duskCol = mix(duskHor, duskZen, pow(max(h, 0.0), 0.45));

          // Velvet moonlit night palette
          vec3 nightZen = vec3(0.025, 0.045, 0.12);
          vec3 nightHor = vec3(0.09, 0.13, 0.26);
          vec3 nightCol = mix(nightHor, nightZen, pow(max(h, 0.0), 0.5));

          vec3 col = mix(dayCol, duskCol, uDusk);
          col = mix(col, nightCol, uNight);

          // Soft sun glow & disc during day/sunset
          float sunDot = max(dot(d, normalize(uSun)), 0.0);
          float sunGlow = pow(sunDot, 10.0) * 0.55 + pow(sunDot, 120.0) * 1.4;
          vec3 sunTint = mix(vec3(1.0, 0.9, 0.65), vec3(1.0, 0.55, 0.28), uDusk);
          col += sunTint * sunGlow * (1.0 - uNight);

          // Luminous rising moon + serene halo at night
          float moonDot = max(dot(d, normalize(uMoon)), 0.0);
          float moonHalo = pow(moonDot, 18.0) * 0.35 + pow(moonDot, 220.0) * 0.85;
          float moonDisc = smoothstep(0.9982, 0.9992, moonDot);
          col += vec3(0.66, 0.78, 1.0) * moonHalo * uNight;
          col = mix(col, vec3(1.0, 0.98, 0.92), moonDisc * uNight);

          // Crisp twinkling stars above the horizon at night
          if (uNight > 0.05 && d.y > 0.03) {
            vec2 sp = floor((d.xz / (d.y + 0.15)) * 165.0);
            float rnd = hash(sp);
            if (rnd > 0.992) {
              float tw = 0.55 + 0.45 * sin(uTime * (2.2 + rnd * 5.0) + rnd * 60.0);
              col += vec3(0.9, 0.94, 1.0) * tw * uNight * smoothstep(0.03, 0.28, d.y) * 1.1;
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    scene.add(sky);
    geometries.push(skyGeo);
    materials.push(skyMat);

    // ─── Rolling Meadow Terrain ────────────────────────────────────────────
    const segs = isSoftware ? 96 : 160;
    const terrainGeo = new THREE.PlaneGeometry(520, 520, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate(0, 0, -25);
    const tp = terrainGeo.attributes.position;
    const tCol = new Float32Array(tp.count * 3);
    const tmpC = new THREE.Color();
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const z = tp.getZ(i);
      tp.setY(i, heightAt(x, z));
      groundColor(x, z, tmpC).toArray(tCol, i * 3);
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.ShaderMaterial({
      uniforms: { uDusk, uNight, uFog },
      vertexShader: /* glsl */ `
        attribute vec3 color;
        varying vec3 vCol;
        varying float vDepth;
        void main() {
          vCol = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uDusk, uNight;
        uniform vec3 uFog;
        varying vec3 vCol;
        varying float vDepth;
        void main() {
          vec3 col = vCol * mix(vec3(1.06, 0.98, 0.86), vec3(0.95, 0.66, 0.56), uDusk);
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
          vec3 moon = mix(col, vec3(l), 0.4) * vec3(0.22, 0.28, 0.42);
          col = mix(col, moon, uNight);
          float f = smoothstep(18.0, 215.0, vDepth);
          col = mix(col, uFog, f);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    scene.add(terrain);
    geometries.push(terrainGeo);
    materials.push(terrainMat);

    // ─── Real Tufted Grass (`RealGrass.jsx`) ───────────────────────────────
    const bladeBudget = isSoftware ? 18000 : 72000;
    const gSeg = 6;
    const gPos: number[] = [];
    const gIdx: number[] = [];
    for (let i = 0; i <= gSeg; i++) {
      const k = i / gSeg;
      gPos.push(-0.5, k, 0, 0.5, k, 0);
    }
    for (let i = 0; i < gSeg; i++) {
      gIdx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const grassGeo = new THREE.InstancedBufferGeometry();
    grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
    grassGeo.setIndex(gIdx);

    const Rg = rng(77177);
    const aRoot = new Float32Array(bladeBudget * 4);
    const aShape = new Float32Array(bladeBudget * 4);
    const pa = new THREE.Vector3();
    const pb = new THREE.Vector3();
    let n = 0;
    while (n < bladeBudget) {
      const u = 0.12 + Rg() * 0.2;
      PATH.getPointAt(u, pa);
      PATH.getTangentAt(u, pb);
      const side = (Rg() - 0.5) * 18;
      const tx = pa.x - pb.z * side;
      const tz = pa.z + pb.x * side;
      const tuftH = 0.22 + Math.pow(Rg(), 1.3) * 0.38;
      const kind = Rg();
      const m = 6 + Math.floor(Rg() * 11);
      for (let j = 0; j < m && n < bladeBudget; j++, n++) {
        const ang = Rg() * Math.PI * 2;
        const rr = Math.sqrt(Rg()) * 0.08;
        const x = tx + Math.cos(ang) * rr;
        const z = tz + Math.sin(ang) * rr;
        const h = tuftH * (0.55 + Rg() * 0.6) * (Rg() < 0.04 ? 1.6 : 1);
        aRoot.set([x, heightAt(x, z) - 0.01, z, ang + (Rg() - 0.5) * 0.9], n * 4);
        aShape.set(
          [h, 0.008 + Rg() * 0.011, 0.15 + Rg() * 0.55, kind < 0.12 ? 3.5 + Rg() * 0.5 : Math.floor(kind * 3.4) + Rg() * 0.6],
          n * 4
        );
      }
    }
    grassGeo.setAttribute('aRoot', new THREE.InstancedBufferAttribute(aRoot, 4));
    grassGeo.setAttribute('aShape', new THREE.InstancedBufferAttribute(aShape, 4));
    grassGeo.instanceCount = n;

    const grassMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uTime, uPointer, uPointerOn, uWindStrength, uSun, uFog, uDusk, uNight },
      vertexShader: /* glsl */ `
        ${windGLSL}
        uniform vec3 uSun;
        attribute vec4 aRoot, aShape;
        varying float vK, vKind, vLight, vBack, vFog;
        void main() {
          float k = position.y, h = aShape.x, lean = aShape.z;
          float fwd = lean * k * k * h, up = h * k * (1.0 - 0.3 * lean * k);
          float wdt = aShape.y * pow(max(1.0 - k, 1e-4), 0.6) * (k > 0.999 ? 0.0 : 1.0);
          float c = cos(aRoot.w), s = sin(aRoot.w);
          vec3 dir = vec3(c, 0.0, s), side = vec3(-s, 0.0, c);
          vec3 wp = aRoot.xyz + side * position.x * wdt + dir * fwd + vec3(0.0, up, 0.0);
          vec2 off = windAt(aRoot.xz, k, 0.45 * h, uTime) + pointerPush(aRoot.xz, k, 0.85 * h);
          wp.xz += off; wp.y -= dot(off, off) * 0.4;
          vec3 nrm = normalize(cross(side, normalize(dir * 2.0 * lean * k * h + vec3(0.0, h, 0.0))));
          vLight = 0.35 + 0.65 * abs(dot(nrm, uSun));
          vec3 vd = normalize(wp - cameraPosition);
          vBack = pow(max(dot(vd, uSun), 1e-4), 4.0);
          vK = k; vKind = aShape.w;
          vec4 mv = viewMatrix * vec4(wp, 1.0);
          vFog = smoothstep(18.0, 220.0, -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uFog;
        uniform float uDusk, uNight;
        varying float vK, vKind, vLight, vBack, vFog;
        void main() {
          float f = floor(vKind), v = fract(vKind);
          vec3 mid = f < 0.5 ? vec3(0.27, 0.52, 0.14) : f < 1.5 ? vec3(0.45, 0.58, 0.18) : f < 2.5 ? vec3(0.2, 0.46, 0.25) : f < 3.5 ? vec3(0.36, 0.54, 0.17) : vec3(0.68, 0.58, 0.34);
          mid *= 0.86 + 0.28 * v;
          vec3 tip = mix(mid * 1.28, vec3(0.82, 0.75, 0.44), f > 3.5 ? 0.5 : 0.18);
          vec3 root = vec3(0.08, 0.14, 0.05);
          vec3 col = mix(root, mid, smoothstep(0.0, 0.45, vK));
          col = mix(col, tip, smoothstep(0.55, 1.0, vK));
          col *= mix(0.34, 1.0, pow(max(vK, 1e-4), 0.55)) * (0.45 + 0.7 * vLight) * vec3(1.06, 0.96, 0.82);
          col += vec3(0.45, 0.52, 0.12) * vBack * vK * 0.55 * (1.0 - uNight);
          col = mix(col, col * vec3(1.02, 0.7, 0.62) * 0.82, uDusk);
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
          vec3 moon = mix(col, vec3(l), 0.42) * vec3(0.2, 0.27, 0.42);
          col = mix(col, moon, uNight);
          col = mix(col, uFog, vFog);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.frustumCulled = false;
    scene.add(grass);
    geometries.push(grassGeo);
    materials.push(grassMat);

    // ─── Day / Night Twin Botanical Flowers (`DayNightFlowers.jsx`) ────────
    const loader = new THREE.TextureLoader();
    loader.load(
      '/her-garden/daynight-atlas.png',
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        textures.push(tex);

        const HERO = 18;
        const count = (isSoftware ? 680 : 950) + HERO * 2;
        const fg = new THREE.InstancedBufferGeometry();
        fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
        fg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
        fg.setIndex([0, 1, 2, 0, 2, 3]);

        const iPos = new Float32Array(count * 4);
        const iA = new Float32Array(count * 4);
        const iB = new Float32Array(count * 4);
        const iK = new Float32Array(count * 4);
        const R = rng(4242);
        const tot = FLOWER_KINDS.reduce((s, k) => s + k[1], 0);
        const rect = (r: { u0: number; v0: number; u1: number; v1: number }) => [
          r.u0,
          1 - r.v1,
          r.u1 - r.u0,
          r.v1 - r.v0,
        ];

        const c0 = arcCentre(ARCS[0]);
        const c1 = arcCentre(ARCS[1]);
        const fa = new THREE.Vector3();
        const fb = new THREE.Vector3();

        for (let i = 0; i < count; i++) {
          let pick = R() * tot;
          let k = 0;
          while (k < FLOWER_KINDS.length - 1 && pick > FLOWER_KINDS[k][1]) {
            pick -= FLOWER_KINDS[k][1];
            k++;
          }
          const [name, , [s0, s1], lift] = FLOWER_KINDS[k];
          const at = ATLAS[name];
          let x: number;
          let z: number;
          let big = 1;
          if (i < HERO * 2) {
            const C = i < HERO ? c0 : c1;
            const an = R() * Math.PI * 2;
            const rr = Math.sqrt(R()) * 0.78;
            x = C.x + Math.cos(an) * rr;
            z = C.z + Math.sin(an) * rr;
            big = 1.24;
          } else {
            const u = 0.165 + R() * (0.305 - 0.165);
            PATH.getPointAt(u, fa);
            PATH.getTangentAt(u, fb);
            const side = (R() < 0.5 ? -1 : 1) * (0.48 + Math.pow(R(), 1.7) * 6.8);
            x = fa.x - fb.z * side + (R() - 0.5) * 0.5;
            z = fa.z + fb.x * side + (R() - 0.5) * 0.5;
          }
          iPos.set([x, heightAt(x, z) + lift * (0.55 + R() * 0.8), z, (s0 + R() * (s1 - s0)) * big], i * 4);
          iA.set(rect(at.day), i * 4);
          iB.set(rect(at.night), i * 4);
          iK.set([at.aspect, R(), name === 'leaves' ? 0.6 : 1.0, R() < 0.5 ? -1 : 1], i * 4);
        }

        fg.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 4));
        fg.setAttribute('iA', new THREE.InstancedBufferAttribute(iA, 4));
        fg.setAttribute('iB', new THREE.InstancedBufferAttribute(iB, 4));
        fg.setAttribute('iK', new THREE.InstancedBufferAttribute(iK, 4));
        fg.instanceCount = count;

        const fm = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: true,
          side: THREE.DoubleSide,
          uniforms: { uTime, uPointer, uPointerOn, uWindStrength, uMap: { value: tex }, uNight, uDusk, uFog },
          vertexShader: /* glsl */ `
            ${windGLSL}
            uniform float uNight;
            attribute vec4 iPos, iA, iB, iK;
            varying vec2 vA, vB;
            varying float vT, vGlow, vDepth;
            void main() {
              vT = smoothstep(0.0, 1.0, (uNight - 0.12 - iK.y * 0.42) / 0.32);
              vGlow = iK.z;
              float s = iPos.w;
              vec3 root = iPos.xyz;
              vec3 toCam = cameraPosition - root; toCam.y = 0.0; toCam = normalize(toCam);
              vec3 right = vec3(toCam.z, 0.0, -toCam.x);
              float x = position.x * iK.w;
              vec3 p = root + right * x * s * iK.x + vec3(0.0, position.y * s, 0.0);
              p.xz += windAt(root.xz, position.y, 0.1, uTime) + pointerPush(root.xz, position.y, 0.25);
              vA = vec2(iA.x + uv.x * iA.z, iA.y + uv.y * iA.w);
              vB = vec2(iB.x + uv.x * iB.z, iB.y + uv.y * iB.w);
              vec4 mv = viewMatrix * vec4(p, 1.0);
              vDepth = -mv.z;
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: /* glsl */ `
            uniform sampler2D uMap;
            uniform float uNight, uDusk;
            uniform vec3 uFog;
            varying vec2 vA, vB;
            varying float vT, vGlow, vDepth;
            void main() {
              vec4 d = texture2D(uMap, vA);
              vec4 n = texture2D(uMap, vB);
              vec4 c = mix(d, n, vT);
              if (c.a < 0.38) discard;
              vec3 day = d.rgb * vec3(1.06, 0.98, 0.88) * mix(1.0, 0.82, uDusk);
              vec3 night = n.rgb * (1.05 + uNight * 1.45 * vGlow);
              vec3 col = mix(day, night, vT);
              col = mix(col, uFog, smoothstep(18.0, 220.0, vDepth) * (1.0 - uNight * 0.65));
              gl_FragColor = vec4(col, 1.0);
            }
          `,
        });

        const flowerMesh = new THREE.Mesh(fg, fm);
        flowerMesh.frustumCulled = false;
        scene.add(flowerMesh);
        geometries.push(fg);
        materials.push(fm);
        setLoadingAtlas(false);
      },
      undefined,
      () => {
        if (!disposed) setLoadingAtlas(false);
      }
    );

    // ─── Sunlit Pollen & Drifting Pastel Petals (`Atmosphere.jsx`) ─────────
    const pollenCount = isSoftware ? 600 : 1400;
    const polP = new Float32Array(pollenCount * 3);
    const polS = new Float32Array(pollenCount);
    const Rp = rng(8);
    for (let i = 0; i < pollenCount; i++) {
      polP.set([Rp() * 30, Rp() * 10, Rp() * 30], i * 3);
      polS[i] = Rp();
    }
    const polGeo = new THREE.BufferGeometry();
    polGeo.setAttribute('position', new THREE.BufferAttribute(polP, 3));
    polGeo.setAttribute('aSeed', new THREE.BufferAttribute(polS, 1));
    const polMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uCam, uTime, uNight, uPx: { value: Math.min(window.devicePixelRatio || 1, 2) } },
      vertexShader: /* glsl */ `
        uniform vec3 uCam; uniform float uTime, uPx;
        attribute float aSeed;
        varying float vA;
        void main() {
          vec3 p = position + vec3(uTime * (0.22 + aSeed * 0.3), sin(uTime * 0.4 + aSeed * 30.0) * 0.55, uTime * 0.1);
          p = mod(p - uCam + vec3(15.0, 1.0, 15.0), vec3(30.0, 10.0, 30.0)) + uCam - vec3(15.0, 1.0, 15.0);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.1 + aSeed * 2.2) * uPx * 22.0 / max(1.0, -mv.z);
          vA = (0.35 + 0.65 * pow(max(0.5 + 0.5 * sin(uTime * (0.8 + aSeed) + aSeed * 50.0), 0.0), 2.0)) * smoothstep(28.0, 3.5, -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vA * mix(0.52, 0.22, uNight);
          gl_FragColor = vec4(vec3(1.0, 0.9, 0.58) * a, a);
        }
      `,
    });
    const pollen = new THREE.Points(polGeo, polMat);
    pollen.frustumCulled = false;
    scene.add(pollen);
    geometries.push(polGeo);
    materials.push(polMat);

    // Drifting Petals
    const petalCount = isSoftware ? 64 : 140;
    const basePetal = new THREE.PlaneGeometry(0.08, 0.052, 2, 1);
    const bpPos = basePetal.attributes.position;
    for (let i = 0; i < bpPos.count; i++) bpPos.setZ(i, Math.abs(bpPos.getX(i)) * 0.4);
    const pInst = new THREE.InstancedBufferGeometry();
    pInst.setIndex(basePetal.getIndex()!.clone());
    pInst.setAttribute('position', basePetal.getAttribute('position').clone());
    const pSeed = new Float32Array(petalCount * 4);
    const pCol = new Float32Array(petalCount * 3);
    const petalPal = ['#ffd3e4', '#ffffff', '#f6a8c4', '#fff1c0'].map((h) => new THREE.Color(h));
    const Rpt = rng(21);
    for (let i = 0; i < petalCount; i++) {
      pSeed.set([Rpt() * 30, Rpt() * 12, Rpt() * 30, Rpt()], i * 4);
      const cc = petalPal[i % petalPal.length];
      pCol.set([cc.r, cc.g, cc.b], i * 3);
    }
    pInst.setAttribute('aSeed', new THREE.InstancedBufferAttribute(pSeed, 4));
    pInst.setAttribute('aCol', new THREE.InstancedBufferAttribute(pCol, 3));
    pInst.instanceCount = petalCount;
    const pMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uCam, uTime, uNight },
      vertexShader: /* glsl */ `
        uniform vec3 uCam; uniform float uTime;
        attribute vec4 aSeed; attribute vec3 aCol;
        varying vec3 vCol;
        mat3 rot(vec3 a){ float cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y),cz=cos(a.z),sz=sin(a.z);
          return mat3(cy*cz, cy*sz, -sy, sx*sy*cz-cx*sz, sx*sy*sz+cx*cz, sx*cy, cx*sy*cz+sx*sz, cx*sy*sz-sx*cz, cx*cy); }
        void main() {
          float t = uTime;
          vec3 c = aSeed.xyz + vec3(t * (0.55 + aSeed.w * 0.45), -t * (0.25 + aSeed.w * 0.2), t * 0.25);
          c.x += sin(t * 0.9 + aSeed.w * 20.0) * 0.8;
          c = mod(c - uCam + vec3(15.0, 2.0, 15.0), vec3(30.0, 12.0, 30.0)) + uCam - vec3(15.0, 2.0, 15.0);
          vec3 p = rot(vec3(t * 1.7 + aSeed.w * 9.0, t * 1.1 + aSeed.w * 4.0, t * 0.7)) * position;
          vCol = aCol * (0.78 + 0.22 * sin(t * 2.0 + aSeed.w * 30.0));
          gl_Position = projectionMatrix * viewMatrix * vec4(c + p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying vec3 vCol;
        void main() {
          gl_FragColor = vec4(mix(vCol, vCol * vec3(0.45, 0.52, 0.82), uNight), 1.0);
        }
      `,
    });
    const petals = new THREE.Mesh(pInst, pMat);
    petals.frustumCulled = false;
    scene.add(petals);
    geometries.push(basePetal, pInst);
    materials.push(pMat);

    // ─── Butterflies (`Butterflies.jsx`) ───────────────────────────────────
    const bCount = isSoftware ? 8 : 16;
    const wingGeo = new THREE.PlaneGeometry(1, 1);
    wingGeo.translate(0.5, 0, 0);
    wingGeo.rotateX(Math.PI / 2);
    geometries.push(wingGeo);
    const wingMats = BUTTERFLY_PATTERNS.map((pat) => {
      const tex = createWingTexture(pat);
      textures.push(tex);
      const m = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: '#ffffff',
        emissiveIntensity: 0.48,
        transparent: true,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 0.6,
      });
      materials.push(m);
      return m;
    });
    const bodyGeo = new THREE.CapsuleGeometry(0.035, 0.3, 4, 6);
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.8 });
    geometries.push(bodyGeo);
    materials.push(bodyMat);

    const butterflies: Array<{
      root: THREE.Group;
      lw: THREE.Group;
      rw: THREE.Group;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      target: THREE.Vector3;
      phase: number;
      freq: number;
      speed: number;
    }> = [];
    const Rb = rng(901);
    for (let i = 0; i < bCount; i++) {
      const home = PATH.getPointAt(0.18 + (i / bCount) * 0.14);
      const root = new THREE.Group();
      const lw = new THREE.Group();
      const rw = new THREE.Group();
      const lMesh = new THREE.Mesh(wingGeo, wingMats[i % wingMats.length]);
      lMesh.scale.set(0.5, 1, 0.5);
      lw.add(lMesh);
      const rMesh = new THREE.Mesh(wingGeo, wingMats[i % wingMats.length]);
      rMesh.scale.set(-0.5, 1, 0.5);
      rw.add(rMesh);
      const bMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bMesh.rotation.x = Math.PI / 2;
      root.add(lw, rw, bMesh);
      const sz = 0.11 + Rb() * 0.06;
      root.scale.setScalar(sz * 1.15);
      const startPos = new THREE.Vector3(
        home.x + (Rb() - 0.5) * 6,
        heightAt(home.x, home.z) + 0.9 + Rb() * 0.8,
        home.z + (Rb() - 0.5) * 6
      );
      root.position.copy(startPos);
      scene.add(root);
      butterflies.push({
        root,
        lw,
        rw,
        pos: startPos,
        vel: new THREE.Vector3(Rb() - 0.5, 0, Rb() - 0.5),
        target: startPos.clone().add(new THREE.Vector3((Rb() - 0.5) * 4, 0.2, (Rb() - 0.5) * 4)),
        phase: Rb() * 10,
        freq: 8 + Rb() * 5,
        speed: 0.72 + Rb() * 0.55,
      });
    }

    // ─── Firefly Hearts & Trailing Cursive Sky Writing (`FireflyHearts.jsx`) ─
    const GHOSTS = 5;
    const MAX_TEXT = isSoftware ? 2600 : 5800;
    const HEART_PTS = 56;
    const HEARTS: Array<[number, number, number, number, number]> = [
      [-1.25, 2.75, 6.6, 0.3, 0],
      [0.65, 3.35, 7.4, 0.32, 1],
      [-1.55, 0.65, 6.2, 0.24, 2],
      [1.55, 0.85, 6.6, 0.26, 3],
      [0.15, 3.7, 8.2, 0.24, 4],
      [-0.65, 0.15, 5.6, 0.19, 5],
      [0.95, 0.2, 5.9, 0.2, 6],
      [-2.0, 1.85, 7.8, 0.22, 7],
    ];
    const totalFireflyVerts = (MAX_TEXT + HEARTS.length * HEART_PTS) * GHOSTS;
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(totalFireflyVerts * 3), 3));
    ffGeo.setAttribute('aCenter', new THREE.BufferAttribute(new Float32Array(totalFireflyVerts * 3), 3));
    ffGeo.setAttribute('aOff', new THREE.BufferAttribute(new Float32Array(totalFireflyVerts * 3), 3));
    ffGeo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(totalFireflyVerts * 4), 4));
    ffGeo.setAttribute('aTime', new THREE.BufferAttribute(new Float32Array(totalFireflyVerts * 3), 3));
    ffGeo.setDrawRange(0, 0);

    const ffMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uT: { value: 0 },
        uNight,
        uPx: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uR: { value: new THREE.Vector3(1, 0, 0) },
      },
      vertexShader: /* glsl */ `
        uniform float uT, uNight, uPx;
        uniform vec3 uR;
        attribute vec3 aCenter, aOff, aTime;
        attribute vec4 aS;
        varying float vA, vHeart;
        vec3 at(float t) {
          vec3 s = aS.xyz;
          vec3 wander = position + vec3(
            sin(t * (0.3 + s.x * 0.4) + s.y * 40.0) * 0.6,
            sin(t * (0.5 + s.z * 0.5) + s.x * 20.0) * 0.25,
            cos(t * (0.35 + s.y * 0.3) + s.z * 30.0) * 0.6
          );
          float g = smoothstep(0.0, 1.0, (t - aTime.x) / (1.5 + s.y * 0.6));
          float pulse = 1.0 + 0.07 * sin(t * 3.4 + aS.w * aTime.y) * aS.w;
          vec3 tgt = aCenter + aOff * pulse + vec3(0.0, 1.0, 0.0) * max(0.0, t - aTime.y) * 0.16 * aS.w
                   + vec3(sin(t * 2.1 + s.x * 50.0), sin(t * 1.7 + s.y * 50.0), 0.0) * 0.008;
          float a = s.z * 6.2832 + g * 4.0;
          vec3 curl = (uR * cos(a) + vec3(0.0, 1.0, 0.0) * sin(a)) * sin(g * 3.1416) * (0.5 + s.x * 0.6);
          return mix(wander, tgt, g) + curl;
        }
        void main() {
          float k = aTime.z;
          float t = uT - k * 0.035;
          vec4 mv = viewMatrix * vec4(at(t), 1.0);
          float g = smoothstep(0.0, 1.0, (uT - aTime.x) / 1.6);
          float flying = sin(g * 3.1416);
          float blink = mix(pow(max(0.0, sin(uT * (1.3 + aS.x * 1.5) + aS.z * 60.0)), 3.0), 0.85 + 0.15 * sin(uT * 4.0 + aS.x * 30.0), g);
          float wake = smoothstep(0.28 + aS.y * 0.35, 0.55 + aS.y * 0.35, uNight);
          vA = wake * (0.14 + 0.86 * blink) * (k < 0.5 ? 1.0 : flying * pow(1.0 - k / ${GHOSTS}.0, 2.0) * 0.72) * smoothstep(0.6, 2.0, -mv.z);
          vHeart = aS.w;
          gl_PointSize = min((k < 0.5 ? 3.8 + aS.w * 0.9 : 2.5) * uPx * 7.2 / max(0.8, -mv.z) * (1.0 + 0.38 * (1.0 - g)), 13.0 * uPx);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vA, vHeart;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.0, d);
          core *= core;
          vec3 col = mix(vec3(1.0, 0.84, 0.46), vec3(1.0, 0.52, 0.66), vHeart);
          gl_FragColor = vec4(col * core * vA * 1.85, core * vA);
        }
      `,
    });
    const fireflies = new THREE.Points(ffGeo, ffMat);
    fireflies.frustumCulled = false;
    scene.add(fireflies);
    geometries.push(ffGeo);
    materials.push(ffMat);

    const buildFireflyMessage = async (text: string) => {
      try {
        if (document.fonts?.load) {
          await Promise.race([
            document.fonts.load('220px "Great Vibes"'),
            new Promise<void>((r) => setTimeout(r, 800)),
          ]);
        }
      } catch {
        // fallback cleanly
      }
      if (disposed) return;

      const E = new THREE.Vector3();
      const L = new THREE.Vector3();
      const F = camPose(DUR, E, L);
      const Rvec = new THREE.Vector3(-F.z, 0, F.x).normalize();
      const Uvec = new THREE.Vector3(0, 1, 0);
      ffMat.uniforms.uR.value.copy(Rvec);
      const C = E.clone().addScaledVector(F, 7.0).addScaledVector(Uvec, 1.65);

      const cv = document.createElement('canvas');
      cv.width = 1400;
      cv.height = 420;
      const cx = cv.getContext('2d')!;
      cx.clearRect(0, 0, cv.width, cv.height);
      cx.font = '210px "Great Vibes", "Cormorant Garamond", cursive, serif';
      cx.textAlign = 'center';
      cx.textBaseline = 'alphabetic';
      cx.fillStyle = '#fff';
      cx.fillText(text, 700, 275);
      const measuredW = Math.max(200, cx.measureText(text).width);
      const scale = Math.min(3.3, 3.1) / measuredW;
      const img = cx.getImageData(0, 0, cv.width, cv.height).data;
      const Rn = rng(2024);
      const pts: Array<[number, number]> = [];
      for (let y = 0; y < cv.height; y += 3) {
        for (let x = 0; x < cv.width; x += 3) {
          if (img[(y * cv.width + x) * 4 + 3] > 140) {
            pts.push([x + (Rn() - 0.5) * 1.8, y + (Rn() - 0.5) * 1.8]);
          }
        }
      }
      while (pts.length > MAX_TEXT) {
        pts.splice(Math.floor(Rn() * pts.length), 1);
      }

      const items: Array<[THREE.Vector3, THREE.Vector3, number, number, number]> = [];
      for (const [x, y] of pts) {
        const off = new THREE.Vector3()
          .addScaledVector(Rvec, (x - 700) * scale)
          .addScaledVector(Uvec, -(y - 210) * scale);
        items.push([
          C,
          off,
          0,
          14.8 + ((x - 700 + measuredW / 2) / measuredW) * 1.9 + Rn() * 0.32,
          99,
        ]);
      }
      for (const [r, u, d, sz, ord] of HEARTS) {
        const hc = E.clone()
          .addScaledVector(F, d)
          .addScaledVector(Rvec, r)
          .addScaledVector(Uvec, u);
        const t0 = 13.0 + ord * 0.38;
        for (let i = 0; i < HEART_PTS; i++) {
          const a = (i / HEART_PTS) * Math.PI * 2;
          const hx = 16 * Math.sin(a) ** 3;
          const hy =
            13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
          const off = new THREE.Vector3()
            .addScaledVector(Rvec, (hx / 17) * sz)
            .addScaledVector(Uvec, (hy / 17) * sz);
          items.push([hc, off, 1, t0 + Rn() * 0.45, t0 + 2.2]);
        }
      }

      const P = ffGeo.attributes.position.array as Float32Array;
      const Cn = ffGeo.attributes.aCenter.array as Float32Array;
      const O = ffGeo.attributes.aOff.array as Float32Array;
      const S = ffGeo.attributes.aS.array as Float32Array;
      const T = ffGeo.attributes.aTime.array as Float32Array;

      let v = 0;
      for (const [c, off, kind, gs, rs] of items) {
        const sx = Rn();
        const sy = Rn();
        const sz = Rn();
        const st = E.clone()
          .addScaledVector(F, 2.5 + Rn() * 10)
          .addScaledVector(Rvec, (Rn() - 0.5) * 11);
        st.y = heightAt(st.x, st.z) + 0.25 + Math.pow(Rn(), 1.6) * 1.8;
        for (let k = 0; k < GHOSTS; k++, v++) {
          P.set([st.x, st.y, st.z], v * 3);
          Cn.set([c.x, c.y, c.z], v * 3);
          O.set([off.x, off.y, off.z], v * 3);
          S.set([sx, sy, sz, kind], v * 4);
          T.set([gs, rs, k], v * 3);
        }
      }
      ffGeo.attributes.position.needsUpdate = true;
      ffGeo.attributes.aCenter.needsUpdate = true;
      ffGeo.attributes.aOff.needsUpdate = true;
      ffGeo.attributes.aS.needsUpdate = true;
      ffGeo.attributes.aTime.needsUpdate = true;
      ffGeo.setDrawRange(0, v);
    };

    rebuildWishFnRef.current = (txt: string) => {
      void buildFireflyMessage(txt);
    };
    void buildFireflyMessage(wishRef.current);

    // ─── Moon orientation aligned nicely to end-of-walk view ───────────────
    const fwEnd = camPose(DUR, new THREE.Vector3(), new THREE.Vector3());
    const moonYaw = 0.22;
    const fx = fwEnd.x * Math.cos(moonYaw) - fwEnd.z * Math.sin(moonYaw);
    const fz = fwEnd.x * Math.sin(moonYaw) + fwEnd.z * Math.cos(moonYaw);

    // ─── Interactive Pointer Push & Free Stroll Controls ───────────────────
    let strollU = 0.23;
    let strollYaw = 0;
    let strollPitch = -0.05;
    let dragging = false;
    let lastPx = 0;
    let lastPy = 0;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hitVec = new THREE.Vector3();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(groundPlane, hitVec)) {
        uPointer.value.copy(hitVec);
        uPointerOn.value = 1;
      }
      if (dragging && modeRef.current === 'stroll') {
        const dx = e.clientX - lastPx;
        const dy = e.clientY - lastPy;
        lastPx = e.clientX;
        lastPy = e.clientY;
        strollYaw -= dx * 0.004;
        strollPitch = Math.max(-0.45, Math.min(0.65, strollPitch - dy * 0.003));
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPx = e.clientX;
      lastPy = e.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (modeRef.current === 'stroll') {
        strollU = Math.min(0.305, Math.max(0.165, strollU + e.deltaY * 0.00012));
      }
    };
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', onResize);

    // ─── Animation Loop ────────────────────────────────────────────────────
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    const camFwd = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    let storyTime = 0;
    let lastMs = performance.now();
    let lastUi = 0;
    let lastPov = -1;
    let chimedNight = false;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const nowMs = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      uTime.value += dt;
      uPointerOn.value = Math.max(0, uPointerOn.value - dt * 0.7);

      let duskVal = 0;
      let nightVal = 0;
      let clockMin = 17 * 60 + 40;

      if (modeRef.current === 'story') {
        storyTime += dt;
        if (storyTime > DUR + 1.8) {
          storyTime = 0;
          chimedNight = false;
        }
        const t = Math.min(storyTime, DUR);
        const td = todAt(t);
        duskVal = td.dusk;
        nightVal = td.night;
        clockMin = 17 * 60 + 40 + Math.round(sm(0, DUR, t) * 230);

        const el = 0.05 + 0.44 * sm(10, 17, t);
        uMoon.value.set(fx * Math.cos(el), Math.sin(el), fz * Math.cos(el)).normalize();
        uSun.value.copy(SUN_DAY).lerp(SUN_SET, sm(4, 11, t)).lerp(uMoon.value, nightVal).normalize();

        camPose(t, camPos, camLook, camFwd);
        camera.position.copy(camPos);
        camera.lookAt(camLook);
        ffMat.uniforms.uT.value = t;

        if (!chimedNight && t >= 14.9) {
          chimedNight = true;
          audio.playSparkleChime();
        }
        const nextPov = sm(0.05, 0.5, t) * (1 - sm(4.8, 5.8, t));
        if (Math.abs(nextPov - lastPov) > 0.025) {
          lastPov = nextPov;
          setPovOpacity(nextPov);
        }
      } else {
        // Free Stroll mode — instant time preset transitions & gentle walk
        const targetDusk = timePresetRef.current === 'sunset' ? 1 : 0;
        const targetNight = timePresetRef.current === 'night' ? 1 : 0;
        uDusk.value += (targetDusk - uDusk.value) * Math.min(1, dt * 2.5);
        uNight.value += (targetNight - uNight.value) * Math.min(1, dt * 2.5);
        duskVal = uDusk.value;
        nightVal = uNight.value;
        clockMin = timePresetRef.current === 'day' ? 17 * 60 + 45 : timePresetRef.current === 'sunset' ? 19 * 60 + 5 : 21 * 60 + 25;

        const el = 0.36;
        uMoon.value.set(fx * Math.cos(el), Math.sin(el), fz * Math.cos(el)).normalize();
        uSun.value.copy(SUN_DAY).lerp(SUN_SET, duskVal).lerp(uMoon.value, nightVal).normalize();

        const p = PATH.getPointAt(strollU, _a);
        const dir = PATH.getPointAt(Math.min(0.99, strollU + 0.02), _b).sub(p).setY(0).normalize();
        const yaw = Math.atan2(dir.x, dir.z) + strollYaw;
        const fx2 = Math.sin(yaw);
        const fz2 = Math.cos(yaw);
        const eye = heightAt(p.x, p.z) + 0.92 + Math.sin(uTime.value * 0.9) * 0.02;
        camera.position.set(p.x, eye, p.z);
        camera.lookAt(p.x + fx2 * 6, eye + strollPitch * 3.5, p.z + fz2 * 6);
        ffMat.uniforms.uT.value = nightVal > 0.3 ? 18.0 : 8.0;
        if (lastPov !== 0) {
          lastPov = 0;
          setPovOpacity(0);
        }
      }

      if (modeRef.current === 'story') {
        uDusk.value = duskVal;
        uNight.value = nightVal;
      }

      // Sync atmospheric fog & sun light smoothly
      fogColor.copy(FOG_DAY).lerp(FOG_DUSK, uDusk.value).lerp(FOG_NIGHT, uNight.value);
      if (scene.fog) scene.fog.color.copy(fogColor);
      sunLight.position.copy(uSun.value).multiplyScalar(40);
      sunLight.intensity = 1.55 * (1 - uNight.value * 0.72);
      sunLight.color.set('#ffdca8').lerp(new THREE.Color('#ff8e5c'), uDusk.value).lerp(new THREE.Color('#7b9cff'), uNight.value);
      hemi.intensity = 1.15 * (1 - uNight.value * 0.58);
      uCam.value.copy(camera.position);
      audio.setNight(uNight.value);

      // Update butterflies fluttering over blooms
      const bt = uTime.value;
      for (let i = 0; i < butterflies.length; i++) {
        const bf = butterflies[i];
        if (bf.pos.distanceTo(bf.target) < 0.7) {
          bf.target.set(
            camera.position.x + (Math.random() - 0.5) * 11,
            heightAt(bf.pos.x, bf.pos.z) + 0.65 + Math.random() * 1.15,
            camera.position.z - 2 + (Math.random() - 0.5) * 11
          );
        }
        tmpDir.copy(bf.target).sub(bf.pos).normalize().multiplyScalar(bf.speed);
        tmpDir.x += Math.sin(bt * 2.1 + bf.phase) * 0.32;
        tmpDir.y += Math.sin(bt * 3.0 + bf.phase * 1.7) * 0.28;
        tmpDir.z += Math.cos(bt * 1.8 + bf.phase) * 0.32;
        bf.vel.lerp(tmpDir, 1 - Math.exp(-dt * 2.4));
        bf.pos.addScaledVector(bf.vel, dt);
        bf.phase += dt * bf.freq;
        bf.root.position.copy(bf.pos);
        bf.root.position.y += Math.sin(bf.phase) * 0.025;
        bf.root.rotation.set(-bf.vel.y * 0.25, Math.atan2(bf.vel.x, bf.vel.z), 0, 'YXZ');
        bf.lw.rotation.z = 0.25 + 1.05 * (0.5 + 0.5 * Math.sin(bf.phase));
        bf.rw.rotation.z = -bf.lw.rotation.z;
      }

      if (nowMs - lastUi > 160) {
        lastUi = nowMs;
        const hh = String(Math.floor(clockMin / 60)).padStart(2, '0');
        const mm = String(clockMin % 60).padStart(2, '0');
        setClockLabel(`${hh}:${mm}  ${uNight.value > 0.38 ? '☾' : '☀'}`);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', unlockOnGesture);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((tex) => tex.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      audio.dispose();
      audioRef.current = null;
      rebuildWishFnRef.current = null;
    };
  }, [handleClose]);

  return (
    <div
      className={`fixed inset-0 z-[90] overflow-hidden bg-[#0c1428] transition-opacity duration-300 select-none ${
        fadeOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Opening poetic POV title from Her Garden (fades automatically into sunset) */}
      {mode === 'story' && povOpacity > 0.02 && (
        <div
          className="pointer-events-none fixed inset-x-0 top-16 flex flex-col items-center px-6 text-center text-white sm:top-20"
          style={{
            opacity: povOpacity,
            textShadow: '0 2px 22px rgba(60,20,0,0.48), 0 1px 4px rgba(0,0,0,0.35)',
          }}
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.42em] opacity-90">
            POV
          </span>
          <h2 className="mt-2 font-['Cormorant_Garamond',Georgia,serif] text-4xl font-semibold leading-tight sm:text-5xl">
            a birthday garden…
          </h2>
          <p className="mt-1 font-['Cormorant_Garamond',Georgia,serif] text-2xl italic font-medium sm:text-3xl">
            that never wilts
          </p>
        </div>
      )}

      {/* Top Controls (crisp hairline surfaces, zero backdrop-filter over WebGL) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6 sm:py-5">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="flex cursor-pointer items-center gap-1.5 border border-[#fff2d6]/40 bg-[#101624]/82 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#fff6e6] transition hover:border-[#ffb857] hover:bg-[#1e263b]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#ffb857]" />
            <span>Back to Game</span>
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute garden sound' : 'Mute garden sound'}
            className="flex cursor-pointer items-center gap-1.5 border border-[#fff2d6]/30 bg-[#101624]/78 px-3 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#fff6e6] transition hover:border-[#ffb857]"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#ffb857]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#ffb857]" />
            )}
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {/* Mode Toggle: Auto Story vs Free Stroll */}
          <div className="flex border border-[#fff2d6]/30 bg-[#101624]/82 p-0.5">
            <button
              type="button"
              onClick={() => setMode('story')}
              className={`flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition ${
                mode === 'story' ? 'bg-[#ffb857] text-[#17120a]' : 'text-[#f8ebd2] hover:text-white'
              }`}
            >
              <Play className="h-3 w-3" />
              <span>Story</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('stroll')}
              className={`flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition ${
                mode === 'stroll' ? 'bg-[#ffb857] text-[#17120a]' : 'text-[#f8ebd2] hover:text-white'
              }`}
            >
              <Compass className="h-3 w-3" />
              <span>Stroll</span>
            </button>
          </div>

          {/* Time Preset Controls (active in Free Stroll) */}
          {mode === 'stroll' && (
            <div className="flex border border-[#fff2d6]/30 bg-[#101624]/82 p-0.5">
              {(
                [
                  { id: 'day', Icon: Sun, label: 'Day' },
                  { id: 'sunset', Icon: Sunrise, label: 'Sunset' },
                  { id: 'night', Icon: Moon, label: 'Night' },
                ] as const
              ).map(({ id, Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTimePreset(id)}
                  title={label}
                  className={`flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition ${
                    timePreset === id ? 'bg-[#ffb857] text-[#17120a]' : 'text-[#f8ebd2] hover:text-white'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Whisper Clock & Firefly Sky Message Selector */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex flex-col items-center gap-2.5 px-4 pb-5 sm:pb-6">
        <div className="text-[11px] font-semibold tracking-[0.28em] text-[#fff4dd]/85" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.45)' }}>
          {clockLabel}
          {loadingAtlas ? '  ·  Blooming…' : ''}
        </div>
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 border border-[#fff2d6]/25 bg-[#101624]/78 p-1">
          <Sparkles className="mx-1.5 h-3 w-3 text-[#ffb857]" />
          {WISH_PRESETS.map((txt) => (
            <button
              key={txt}
              type="button"
              onClick={() => setWishText(txt)}
              className={`cursor-pointer px-2.5 py-1 text-[10px] font-medium tracking-wider transition ${
                wishText === txt
                  ? 'bg-[#ffb857] text-[#17120a]'
                  : 'text-[#f6e8ce] hover:text-white'
              }`}
            >
              {txt}
            </button>
          ))}
        </div>
        {mode === 'stroll' && (
          <p className="text-[10px] tracking-[0.18em] text-[#fff4dd]/65 uppercase">
            Scroll to walk · Drag to look · Sweep cursor to part flowers
          </p>
        )}
      </div>
    </div>
  );
}

export default HerGardenOverlay;
