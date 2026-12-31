import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SkipForward, Volume2, VolumeX, Sparkles } from 'lucide-react';
import hanumanArtUrl from '../assets/images/hanuman_ji_sacred_1798709239453.jpg';
import { HanumanAudio } from '../mystery/HanumanAudio.js';

interface HanumanIntroOverlayProps {
  onComplete: () => void;
}

type IntroPhase = 'comet' | 'assemble' | 'scan' | 'reveal' | 'wishes' | 'exiting';

const TOTAL_DURATION = 17.6;
const EXIT_DURATION = 0.95;

// Sacred timing milestones (seconds)
const T_COMET_IMPACT = 1.25;
const T_BUILD_FROM = 1.65;
const T_BUILD_TO = 5.95;
const T_HALO_IN = 4.9;
const T_SCAN_START = 5.35;
const T_SCAN_END = 8.45;
const T_FOCUS_START = 8.1;
const T_FOCUS_PEAK = 9.85;
const T_FOCUS_END = 11.45;
const T_REVEAL_START = 8.35;
const T_REVEAL_END = 10.75;
const T_WISH_0_START = 10.1; // जय श्री राम
const T_WISH_1_START = 12.25; // Happy Birthday Jeetu
const T_WISH_2_START = 14.45; // May Lord Hanuman Bless You Always
const T_FADE_START = 16.65;

const MURTI_H = 4.65;
const MURTI_W = MURTI_H * 0.75; // 3:4 painting
const MURTI_Y = 0.42;
const CORE_POS = new THREE.Vector3(0, MURTI_Y - 1.98, 0);
const WISH_CENTER_Y = -2.28;

const PHASE_CAPTIONS: Record<IntroPhase, string> = {
  comet: 'A Sacred Light Descends',
  assemble: 'Invoking Lord Hanuman',
  scan: 'Ram Naam · Divine Radiance',
  reveal: 'Blessings Illuminate',
  wishes: 'Jai Shri Ram · Happy Birthday Jeetu',
  exiting: 'Entering Marigold Village',
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|mesa offscreen/i.test(renderer)) {
        return true;
      }
    }
  } catch {
    // ignore probe errors
  }
  return false;
}

/** Draw a soft radial glowing disc texture for sprites and flares. */
function createGlowTexture(innerHex: string, midHex: string, size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, innerHex);
  grad.addColorStop(0.28, midHex);
  grad.addColorStop(0.65, 'rgba(255,152,54,0.12)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Paint a rotating Ram Naam celestial calligraphy ring texture. */
function createRamNaamRingTexture(
  count: number,
  radiusRatio: number,
  fontPx: number,
  withBlueDisc: boolean,
  size = 1024
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * radiusRatio;

  ctx.clearRect(0, 0, size, size);

  if (withBlueDisc) {
    // Luminous divine sapphire ring aura
    const ringGrad = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.18);
    ringGrad.addColorStop(0.0, 'rgba(18, 46, 112, 0.0)');
    ringGrad.addColorStop(0.38, 'rgba(24, 64, 152, 0.34)');
    ringGrad.addColorStop(0.55, 'rgba(42, 92, 198, 0.42)');
    ringGrad.addColorStop(0.75, 'rgba(20, 52, 128, 0.22)');
    ringGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine antique gold concentric hairline borders
  ctx.strokeStyle = 'rgba(255, 206, 118, 0.52)';
  ctx.lineWidth = withBlueDisc ? 2.6 : 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.09, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 196, 98, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
  ctx.stroke();

  // Small sacred lotus bead dots between glyphs
  for (let i = 0; i < count; i++) {
    const midAngle = ((i + 0.5) / count) * Math.PI * 2;
    const dx = cx + Math.cos(midAngle) * r;
    const dy = cy + Math.sin(midAngle) * r;
    ctx.fillStyle = 'rgba(255, 212, 124, 0.72)';
    ctx.beginPath();
    ctx.arc(dx, dy, withBlueDisc ? 4.2 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Repeating radiant Devanagari "राम" glyphs
  ctx.save();
  ctx.font = `700 ${fontPx}px "Noto Sans Devanagari", "Nirmala UI", "Mangal", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    ctx.rotate(angle + Math.PI / 2);
    ctx.shadowColor = withBlueDisc ? 'rgba(255, 184, 72, 0.92)' : 'rgba(255, 148, 42, 0.72)';
    ctx.shadowBlur = withBlueDisc ? 18 : 12;
    ctx.fillStyle = withBlueDisc ? '#ffe2a0' : '#ffcf7a';
    ctx.fillText('राम', 0, 2);
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Paint a glowing traditional earthen temple diya sprite. */
function createDiyaTexture(size = 160): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size * 0.56;

  // Ambient flame halo
  const halo = ctx.createRadialGradient(cx, cy - size * 0.16, 2, cx, cy - size * 0.12, size * 0.44);
  halo.addColorStop(0.0, 'rgba(255, 244, 188, 0.95)');
  halo.addColorStop(0.22, 'rgba(255, 178, 64, 0.52)');
  halo.addColorStop(0.55, 'rgba(255, 112, 24, 0.18)');
  halo.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Flame teardrop
  ctx.save();
  ctx.translate(cx, cy - size * 0.16);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.095, -size * 0.02, 0, size * 0.065);
  ctx.quadraticCurveTo(-size * 0.095, -size * 0.02, 0, -size * 0.2);
  const fg = ctx.createLinearGradient(0, -size * 0.2, 0, size * 0.07);
  fg.addColorStop(0.0, '#fffce0');
  fg.addColorStop(0.5, '#ffd052');
  fg.addColorStop(1.0, '#ff6a14');
  ctx.fillStyle = fg;
  ctx.fill();
  ctx.restore();

  // Earthen terracotta saucer
  const bowl = ctx.createLinearGradient(cx - 32, cy, cx + 32, cy + 28);
  bowl.addColorStop(0.0, '#8d3a1a');
  bowl.addColorStop(0.5, '#c45c28');
  bowl.addColorStop(1.0, '#6a2610');
  ctx.fillStyle = bowl;
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.26, cy + size * 0.02);
  ctx.quadraticCurveTo(cx, cy + size * 0.26, cx + size * 0.26, cy + size * 0.02);
  ctx.quadraticCurveTo(cx, cy + size * 0.08, cx - size * 0.26, cy + size * 0.02);
  ctx.fill();

  // Glowing golden ghee rim
  ctx.fillStyle = '#ffcb68';
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.025, size * 0.22, size * 0.048, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Paint a delicate marigold petal texture. */
function createPetalTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.42);
  ctx.bezierCurveTo(size * 0.34, -size * 0.32, size * 0.3, size * 0.28, 0, size * 0.42);
  ctx.bezierCurveTo(-size * 0.3, size * 0.28, -size * 0.34, -size * 0.32, 0, -size * 0.42);
  const g = ctx.createLinearGradient(0, -size * 0.42, 0, size * 0.42);
  g.addColorStop(0.0, '#ffd447');
  g.addColorStop(0.5, '#ff8e1a');
  g.addColorStop(1.0, '#d9480f');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface SampledMurti {
  positions: Float32Array;
  starts: Float32Array;
  ctrls: Float32Array;
  times: Float32Array;
  colors: Float32Array;
  seeds: Float32Array;
  count: number;
}

/** Sample pixels from the sacred Hanumanji painting into bottom-up curved Bezier particle arrays. */
function sampleMurtiImage(img: HTMLImageElement, targetBudget: number): SampledMurti {
  const W = 360;
  const H = Math.round(W * (img.height / img.width));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;

  // Gather candidate bright pixels weighted by luminance
  const cands: number[] = [];
  const weights: number[] = [];
  let totalW = 0;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      const lum = r * 0.299 + g * 0.587 + b * 0.114;
      if (lum > 0.085) {
        cands.push(x, y, r, g, b);
        const w = 0.28 + Math.pow(lum, 1.25) * 1.45;
        weights.push(w);
        totalW += w;
      }
    }
  }

  const candCount = weights.length;
  const count = Math.min(targetBudget, Math.max(8000, candCount * 2));
  const positions = new Float32Array(count * 3);
  const starts = new Float32Array(count * 3);
  const ctrls = new Float32Array(count * 3);
  const times = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  // Prefix sum for crisp brightness-weighted importance sampling
  const cdf = new Float32Array(candCount);
  let acc = 0;
  for (let k = 0; k < candCount; k++) {
    acc += weights[k] / totalW;
    cdf[k] = acc;
  }

  const gold = new THREE.Color(1.0, 0.72, 0.34);

  for (let n = 0; n < count; n++) {
    // Binary search weighted pixel
    const u = Math.random();
    let lo = 0;
    let hi = candCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < u) lo = mid + 1;
      else hi = mid;
    }

    const px = cands[lo * 5];
    const py = cands[lo * 5 + 1];
    const pr = cands[lo * 5 + 2];
    const pg = cands[lo * 5 + 3];
    const pb = cands[lo * 5 + 4];

    // Sub-pixel jitter for velvety density matching PlaneGeometry(MURTI_W, MURTI_H)
    const tx = ((px + (Math.random() - 0.5)) / W - 0.5) * MURTI_W;
    const ty = (0.5 - (py + (Math.random() - 0.5)) / H) * MURTI_H + MURTI_Y;
    const lum = pr * 0.299 + pg * 0.587 + pb * 0.114;
    const tz = (lum - 0.45) * 0.22 + (Math.random() - 0.5) * 0.08;

    positions[n * 3] = tx;
    positions[n * 3 + 1] = ty;
    positions[n * 3 + 2] = tz;

    // Launch tightly out of the glowing core under the lotus seat
    const spread = 0.28;
    starts[n * 3] = CORE_POS.x + (Math.random() - 0.5) * spread;
    starts[n * 3 + 1] = CORE_POS.y + (Math.random() - 0.5) * spread * 0.6;
    starts[n * 3 + 2] = CORE_POS.z + (Math.random() - 0.5) * spread;

    // Graceful outward sweeping Bezier arc control point
    const side = tx >= 0 ? 1 : -1;
    ctrls[n * 3] = (CORE_POS.x + tx) * 0.5 + side * (0.45 + Math.random() * 1.45);
    ctrls[n * 3 + 1] = (CORE_POS.y + ty) * 0.5 + 0.35 + Math.random() * 1.25;
    ctrls[n * 3 + 2] = 0.5 + (Math.random() - 0.3) * 1.9;

    // Bottom-up launch key (0 = lotus pedestal, 1 = crown)
    const key = clamp01(1.0 - py / H);
    const launch = T_BUILD_FROM + (T_BUILD_TO - T_BUILD_FROM) * (key * 0.84 + Math.random() * 0.16);
    const flight = 0.56 + Math.random() * 0.48;
    times[n * 2] = launch;
    times[n * 2 + 1] = flight;

    // Vivid true painted colour gently lifted so additive blending glows cleanly
    const boost = 1.08 + lum * 0.16;
    colors[n * 3] = Math.min(1.0, pr * boost * 0.92 + gold.r * 0.08);
    colors[n * 3 + 1] = Math.min(1.0, pg * boost * 0.92 + gold.g * 0.08);
    colors[n * 3 + 2] = Math.min(1.0, pb * boost * 0.92 + gold.b * 0.08);

    seeds[n] = Math.random();
  }

  return { positions, starts, ctrls, times, colors, seeds, count };
}

/** Sample a wish phrase rendered on an offscreen canvas into a fixed-length golden point cloud. */
function sampleTextPhrase(
  text: string,
  font: string,
  worldWidth: number,
  worldHeight: number,
  count: number,
  centerY: number
): Float32Array {
  const W = 1280;
  const H = 220;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.fillText(text, W / 2, H / 2 + 4);

  const data = ctx.getImageData(0, 0, W, H).data;
  const pts: number[] = [];
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const a = data[(y * W + x) * 4 + 3];
      if (a > 90) {
        pts.push(x, y);
      }
    }
  }

  const out = new Float32Array(count * 3);
  const avail = Math.max(1, pts.length / 2);

  for (let i = 0; i < count; i++) {
    const pick = pts.length > 0 ? Math.floor(Math.random() * avail) : 0;
    const px = pts.length > 0 ? pts[pick * 2] : W / 2;
    const py = pts.length > 0 ? pts[pick * 2 + 1] : H / 2;

    out[i * 3] = ((px + (Math.random() - 0.5) * 2.0) / W - 0.5) * worldWidth;
    out[i * 3 + 1] = (0.5 - (py + (Math.random() - 0.5) * 2.0) / H) * worldHeight + centerY;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
  }

  return out;
}

export function HanumanIntroOverlay({ onComplete }: HanumanIntroOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HanumanAudio | null>(null);
  const exitingRef = useRef(false);
  const completedRef = useRef(false);
  const exitStartRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<IntroPhase>('comet');
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(1);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    audioRef.current?.dispose();
    audioRef.current = null;
    onCompleteRef.current();
  }, []);

  const triggerSkip = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    exitStartRef.current = performance.now() * 0.001;
    setPhase('exiting');
    audioRef.current?.fadeOut(0.75);
  }, []);

  const unlockAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const ok = audio.unlock();
    if (ok) {
      setAudioUnlocked(true);
    } else {
      // Some browsers resolve resume() asynchronously on the next microtask
      setTimeout(() => {
        if (audioRef.current?.isUnlocked()) {
          setAudioUnlocked(true);
        }
      }, 80);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.isUnlocked()) {
      audio.unlock();
      audio.setMuted(false);
      setMuted(false);
      setTimeout(() => {
        if (audioRef.current?.isUnlocked()) setAudioUnlocked(true);
      }, 60);
      return;
    }
    const next = !muted;
    audio.setMuted(next);
    setMuted(next);
  }, [muted]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const audio = new HanumanAudio();
    audioRef.current = audio;
    // Try gentle autoplay immediately (browsers that allow it start right away)
    if (audio.unlock()) {
      setAudioUnlocked(true);
    }

    // Unlock audio gracefully on first pointer/key gesture anywhere
    const handleFirstGesture = () => {
      if (audioRef.current && !audioRef.current.isUnlocked()) {
        const ok = audioRef.current.unlock();
        if (ok) setAudioUnlocked(true);
        else {
          setTimeout(() => {
            if (audioRef.current?.isUnlocked()) setAudioUnlocked(true);
          }, 80);
        }
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });

    let disposed = false;
    let rafId = 0;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const isSoftware = detectSoftwareWebGL(renderer.getContext());
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.setClearColor(0x04030a, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      finishOnce();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);

    const camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 100);
    const getBaseZ = (asp: number) => (asp < 0.7 ? 11.4 : asp < 1.0 ? 9.8 : asp < 1.3 ? 8.8 : 8.05);
    let baseZ = getBaseZ(aspect);
    camera.position.set(0, 0.05, baseZ);

    // Track disposable GPU assets
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // ─── Deep Cosmic Backdrop Dome ─────────────────────────────────────────
    const bgGeo = new THREE.PlaneGeometry(34, 24);
    const bgMat = new THREE.ShaderMaterial({
      uniforms: {
        uGlow: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uGlow;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 c = vUv - vec2(0.5, 0.54);
          float d = length(c * vec2(1.15, 1.0));
          vec3 edge = vec3(0.012, 0.008, 0.032);
          vec3 mid = vec3(0.038, 0.024, 0.088);
          vec3 core = vec3(0.18, 0.095, 0.028);
          vec3 col = mix(mid, edge, smoothstep(0.0, 0.72, d));
          float aura = exp(-d * d * 6.8) * (0.28 + 0.72 * uGlow) * (0.94 + 0.06 * sin(uTime * 1.4));
          col += core * aura;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.position.z = -9;
    scene.add(bgMesh);
    geometries.push(bgGeo);
    materials.push(bgMat);

    // ─── Background Twinkling Starfield ────────────────────────────────────
    const starCount = isSoftware ? 750 : 2000;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const starPhase = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 26;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 18;
      starPos[i * 3 + 2] = -2.5 - Math.random() * 6.2;
      const tint = Math.random();
      if (tint < 0.55) {
        starCol[i * 3] = 1.0;
        starCol[i * 3 + 1] = 0.88;
        starCol[i * 3 + 2] = 0.68;
      } else if (tint < 0.85) {
        starCol[i * 3] = 0.76;
        starCol[i * 3 + 1] = 0.86;
        starCol[i * 3 + 2] = 1.0;
      } else {
        starCol[i * 3] = 1.0;
        starCol[i * 3 + 1] = 0.72;
        starCol[i * 3 + 2] = 0.36;
      }
      starPhase[i] = Math.random() * Math.PI * 2;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aCol', new THREE.BufferAttribute(starCol, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
    const starMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0.0 }, uRatio: { value: Math.min(window.devicePixelRatio || 1, 2) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aCol;
        attribute float aPhase;
        uniform float uTime;
        uniform float uRatio;
        varying vec3 vCol;
        varying float vAlpha;
        void main() {
          vCol = aCol;
          vAlpha = 0.25 + 0.55 * (0.5 + 0.5 * sin(uTime * (1.2 + aPhase * 0.25) + aPhase * 6.2831));
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (1.6 + fract(aPhase * 7.13) * 2.2) * uRatio;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vCol;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float s = pow(1.0 - d, 2.2);
          gl_FragColor = vec4(vCol, s * vAlpha);
        }
      `,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
    geometries.push(starGeo);
    materials.push(starMat);

    // ─── Falling Golden Comet & Impact Core ────────────────────────────────
    const cometCount = isSoftware ? 1800 : 4800;
    const cometSeed = new Float32Array(cometCount * 3);
    const cometPos = new Float32Array(cometCount * 3);
    for (let i = 0; i < cometCount; i++) {
      cometSeed[i * 3] = Math.random(); // lag along tail
      cometSeed[i * 3 + 1] = (Math.random() - 0.5) * 2.0;
      cometSeed[i * 3 + 2] = Math.random() * Math.PI * 2;
    }
    const cometGeo = new THREE.BufferGeometry();
    cometGeo.setAttribute('position', new THREE.BufferAttribute(cometPos, 3));
    cometGeo.setAttribute('aSeed', new THREE.BufferAttribute(cometSeed, 3));
    const cometMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0.0 },
        uStart: { value: new THREE.Vector3(-4.6, 4.4, 0.35) },
        uTarget: { value: CORE_POS.clone() },
        uRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aSeed;
        uniform float uTime;
        uniform vec3 uStart;
        uniform vec3 uTarget;
        uniform float uRatio;
        varying float vFade;
        varying float vHead;
        void main() {
          float p = clamp(uTime / ${T_COMET_IMPACT.toFixed(2)}, 0.0, 1.35);
          float h = clamp(p, 0.0, 1.0);
          float headProg = h * h;
          float tailLag = aSeed.x * 0.42;
          float t = clamp(headProg - tailLag, 0.0, 1.0);

          vec3 base = mix(uStart, uTarget, t);
          base.x += sin(t * 3.14159) * 0.55;
          base.y += sin(t * 3.14159) * 0.25;

          float r = (0.04 + aSeed.x * 0.38) * (0.35 + 0.65 * abs(aSeed.y));
          float ang = aSeed.z + uTime * 3.0;
          vec3 offset = vec3(cos(ang) * r, sin(ang) * r, sin(ang * 0.7) * r * 0.5);
          vec3 pos = base + offset;

          float alive = (1.0 - smoothstep(0.95, 1.28, p)) * smoothstep(0.0, 0.06, p);
          vHead = 1.0 - aSeed.x;
          vFade = alive * pow(1.0 - aSeed.x, 1.55);

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = (2.0 + vHead * 5.2) * uRatio * (6.0 / max(1.5, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vFade;
        varying float vHead;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float s = pow(1.0 - d, 2.0);
          vec3 col = mix(vec3(1.0, 0.52, 0.14), vec3(1.0, 0.94, 0.74), vHead);
          gl_FragColor = vec4(col, s * vFade);
        }
      `,
    });
    const comet = new THREE.Points(cometGeo, cometMat);
    scene.add(comet);
    geometries.push(cometGeo);
    materials.push(cometMat);

    // Glowing core orb at impact + expanding shockwave ring
    const glowTex = createGlowTexture('rgba(255,250,224,1)', 'rgba(255,190,82,0.85)', 128);
    textures.push(glowTex);

    const coreMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const coreSprite = new THREE.Sprite(coreMat);
    coreSprite.position.copy(CORE_POS);
    coreSprite.scale.set(0.2, 0.2, 1);
    scene.add(coreSprite);
    materials.push(coreMat);

    // Shockwave ring on impact
    const waveGeo = new THREE.RingGeometry(0.86, 1.0, 64);
    const waveMat = new THREE.MeshBasicMaterial({
      color: 0xffc668,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.copy(CORE_POS);
    scene.add(waveMesh);
    geometries.push(waveGeo);
    materials.push(waveMat);

    // ─── Warm Crown Corona Behind Murti ────────────────────────────────────
    const coronaTex = createGlowTexture('rgba(255,212,118,0.85)', 'rgba(255,126,30,0.42)', 256);
    textures.push(coronaTex);
    const coronaMat = new THREE.SpriteMaterial({
      map: coronaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const coronaSprite = new THREE.Sprite(coronaMat);
    coronaSprite.position.set(0, MURTI_Y + 0.55, -0.55);
    coronaSprite.scale.set(5.4, 5.4, 1);
    scene.add(coronaSprite);
    materials.push(coronaMat);

    // ─── Part 2: Rotating Ram Naam Cosmic Halo ─────────────────────────────
    const innerRingTex = createRamNaamRingTexture(12, 0.42, 48, true, 1024);
    const outerRingTex = createRamNaamRingTexture(18, 0.44, 30, false, 1024);
    textures.push(innerRingTex, outerRingTex);

    const haloGeo = new THREE.PlaneGeometry(4.5, 4.5);
    const haloInnerMat = new THREE.MeshBasicMaterial({
      map: innerRingTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const haloInner = new THREE.Mesh(haloGeo, haloInnerMat);
    haloInner.position.set(0, MURTI_Y + 0.58, -0.35);
    scene.add(haloInner);

    const haloOuterGeo = new THREE.PlaneGeometry(5.95, 5.95);
    const haloOuterMat = new THREE.MeshBasicMaterial({
      map: outerRingTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const haloOuter = new THREE.Mesh(haloOuterGeo, haloOuterMat);
    haloOuter.position.set(0, MURTI_Y + 0.58, -0.52);
    scene.add(haloOuter);
    geometries.push(haloGeo, haloOuterGeo);
    materials.push(haloInnerMat, haloOuterMat);

    // ─── Rising Diyas (Earthen Oil Lamps) ──────────────────────────────────
    const diyaTex = createDiyaTexture(160);
    textures.push(diyaTex);
    const diyaCount = isSoftware ? 8 : 14;
    const diyas: { sprite: THREE.Sprite; xBase: number; y: number; z: number; speed: number; phase: number; scale: number }[] = [];
    for (let i = 0; i < diyaCount; i++) {
      const mat = new THREE.SpriteMaterial({
        map: diyaTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      });
      materials.push(mat);
      const sp = new THREE.Sprite(mat);
      const side = i % 2 === 0 ? -1 : 1;
      const xBase = side * (2.3 + Math.random() * 2.9);
      const y = -3.4 + Math.random() * 6.8;
      const z = -1.1 + Math.random() * 2.2;
      const scale = 0.42 + Math.random() * 0.28;
      sp.position.set(xBase, y, z);
      sp.scale.set(scale, scale, 1);
      scene.add(sp);
      diyas.push({
        sprite: sp,
        xBase,
        y,
        z,
        speed: 0.24 + Math.random() * 0.2,
        phase: Math.random() * Math.PI * 2,
        scale,
      });
    }

    // ─── Drifting Marigold Petals ──────────────────────────────────────────
    const petalTex = createPetalTexture(64);
    textures.push(petalTex);
    const petalCount = isSoftware ? 24 : 48;
    const petals: {
      mesh: THREE.Mesh;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      phase: number;
      rx: number;
      ry: number;
    }[] = [];
    const petalGeo = new THREE.PlaneGeometry(0.18, 0.18);
    geometries.push(petalGeo);
    const petalColors = [0xffb703, 0xfb8500, 0xff9e00, 0xe85d04];
    for (let i = 0; i < petalCount; i++) {
      const pMat = new THREE.MeshBasicMaterial({
        map: petalTex,
        color: petalColors[i % petalColors.length],
        transparent: true,
        depthWrite: false,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      materials.push(pMat);
      const m = new THREE.Mesh(petalGeo, pMat);
      const x = (Math.random() - 0.5) * 9.5;
      const y = -3.5 + Math.random() * 7.8;
      const z = -0.8 + Math.random() * 3.0;
      m.position.set(x, y, z);
      scene.add(m);
      petals.push({
        mesh: m,
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * 0.18,
        vy: 0.26 + Math.random() * 0.26,
        phase: Math.random() * Math.PI * 2,
        rx: (Math.random() - 0.5) * 2.2,
        ry: (Math.random() - 0.5) * 2.4,
      });
    }

    // ─── Interactive Cursor Spark Trail Ring Buffer ────────────────────────
    const TRAIL_MAX = 180;
    const trailPos = new Float32Array(TRAIL_MAX * 3);
    const trailLife = new Float32Array(TRAIL_MAX);
    const trailVel = new Float32Array(TRAIL_MAX * 3);
    for (let i = 0; i < TRAIL_MAX; i++) trailLife[i] = 0;

    const trailGeo = new THREE.BufferGeometry();
    const trailPosAttr = new THREE.BufferAttribute(trailPos, 3);
    const trailLifeAttr = new THREE.BufferAttribute(trailLife, 1);
    trailGeo.setAttribute('position', trailPosAttr);
    trailGeo.setAttribute('aLife', trailLifeAttr);
    const trailMat = new THREE.ShaderMaterial({
      uniforms: { uRatio: { value: Math.min(window.devicePixelRatio || 1, 2) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aLife;
        uniform float uRatio;
        varying float vLife;
        void main() {
          vLife = aLife;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (2.8 + aLife * 8.5) * uRatio * (6.0 / max(1.5, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vLife;
        void main() {
          if (vLife <= 0.01) discard;
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float s = pow(1.0 - d, 2.2);
          vec3 col = mix(vec3(1.0, 0.52, 0.14), vec3(1.0, 0.94, 0.7), vLife);
          gl_FragColor = vec4(col, s * vLife * 0.85);
        }
      `,
    });
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    scene.add(trailPoints);
    geometries.push(trailGeo);
    materials.push(trailMat);

    let trailCursor = 0;
    const pointerTarget = { nx: 0, ny: 0 };
    const pointerSmooth = { nx: 0, ny: 0 };
    const rayVec = new THREE.Vector3();

    const spawnTrailSparks = (clientX: number, clientY: number, burst = 2) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      pointerTarget.nx = nx;
      pointerTarget.ny = ny;

      rayVec.set(nx, ny, 0.5).unproject(camera);
      const dir = rayVec.sub(camera.position).normalize();
      const dist = (1.6 - camera.position.z) / dir.z;
      const wx = camera.position.x + dir.x * dist;
      const wy = camera.position.y + dir.y * dist;
      const wz = 1.6;

      for (let k = 0; k < burst; k++) {
        const i = trailCursor;
        trailCursor = (trailCursor + 1) % TRAIL_MAX;
        trailPos[i * 3] = wx + (Math.random() - 0.5) * 0.14;
        trailPos[i * 3 + 1] = wy + (Math.random() - 0.5) * 0.14;
        trailPos[i * 3 + 2] = wz + (Math.random() - 0.5) * 0.18;
        trailVel[i * 3] = (Math.random() - 0.5) * 0.55;
        trailVel[i * 3 + 1] = 0.25 + Math.random() * 0.55;
        trailVel[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
        trailLife[i] = 0.85 + Math.random() * 0.25;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      spawnTrailSparks(e.clientX, e.clientY, isSoftware ? 1 : 2);
    };
    const onPointerDown = (e: PointerEvent) => {
      spawnTrailSparks(e.clientX, e.clientY, isSoftware ? 3 : 6);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    // ─── Dynamic Refs populated once artwork & fonts load ──────────────────
    let murtiMat: THREE.ShaderMaterial | null = null;
    let paintingMat: THREE.ShaderMaterial | null = null;
    let wishMat: THREE.ShaderMaterial | null = null;
    let wishGeo: THREE.BufferGeometry | null = null;
    let wishBuffers: Float32Array[] = [];
    let currentWishPair = -1;
    let assetsReady = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => {
      if (!disposed) finishOnce();
    };
    img.onload = async () => {
      if (disposed) return;

      // Refresh Ram Naam calligraphy rings after Devanagari font settles (capped so boot never hangs)
      try {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise<void>((res) => setTimeout(res, 900)),
          ]);
        }
      } catch {
        // fallback cleanly to system Devanagari
      }
      if (disposed) return;

      // Re-bake Ram Naam rings with guaranteed loaded Noto Sans Devanagari glyphs
      const freshInner = createRamNaamRingTexture(12, 0.42, 48, true, 1024);
      const freshOuter = createRamNaamRingTexture(18, 0.44, 30, false, 1024);
      haloInnerMat.map = freshInner;
      haloInnerMat.needsUpdate = true;
      haloOuterMat.map = freshOuter;
      haloOuterMat.needsUpdate = true;
      textures.push(freshInner, freshOuter);

      // Build Part 1 + Part 2 Murti Particle Cloud
      const budget = isSoftware ? 28000 : 92000;
      const sampled = sampleMurtiImage(img, budget);
      const murtiGeo = new THREE.BufferGeometry();
      murtiGeo.setAttribute('position', new THREE.BufferAttribute(sampled.positions, 3));
      murtiGeo.setAttribute('aStart', new THREE.BufferAttribute(sampled.starts, 3));
      murtiGeo.setAttribute('aCtrl', new THREE.BufferAttribute(sampled.ctrls, 3));
      murtiGeo.setAttribute('aTime', new THREE.BufferAttribute(sampled.times, 2));
      murtiGeo.setAttribute('aCol', new THREE.BufferAttribute(sampled.colors, 3));
      murtiGeo.setAttribute('aSeed', new THREE.BufferAttribute(sampled.seeds, 1));
      geometries.push(murtiGeo);

      murtiMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0.0 },
          uScanY: { value: -2.6 },
          uScanMix: { value: 0.0 },
          uOpacity: { value: 1.0 },
          uRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          attribute vec3 aStart;
          attribute vec3 aCtrl;
          attribute vec2 aTime;
          attribute vec3 aCol;
          attribute float aSeed;

          uniform float uTime;
          uniform float uScanY;
          uniform float uScanMix;
          uniform float uOpacity;
          uniform float uRatio;

          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            float launch = aTime.x;
            float dur = aTime.y;
            float elapsed = uTime - launch;
            float t = clamp(elapsed / dur, 0.0, 1.0);
            // Smoothstep bezier progress
            float e = t * t * (3.0 - 2.0 * t);

            vec3 p0 = aStart;
            vec3 p1 = aCtrl;
            vec3 p2 = position;
            float inv = 1.0 - e;
            vec3 pos = inv * inv * p0 + 2.0 * inv * e * p1 + e * e * p2;

            // Gentle living stardust breathing once landed
            float landed = smoothstep(0.9, 1.0, t);
            float breath = sin(uTime * 1.9 + aSeed * 18.0) * 0.014 * landed;
            pos.x += cos(uTime * 1.3 + aSeed * 13.0) * 0.008 * landed;
            pos.y += breath;

            // Landing golden spark spike
            float flash = exp(-max(0.0, elapsed - dur) * 3.0) * step(dur, elapsed);
            // Traveling bright shimmer while flying
            float inFlight = smoothstep(0.0, 0.12, t) * (1.0 - landed);

            // Part 2 Saffron Colour-Scan Reveal Wave
            vec3 goldDust = vec3(1.0, 0.72, 0.32);
            float belowWave = smoothstep(uScanY + 0.12, uScanY - 0.55, position.y) * uScanMix;
            float waveDist = (position.y - uScanY) / 0.24;
            float waveEdge = exp(-(waveDist * waveDist)) * uScanMix;

            vec3 scannedCol = mix(goldDust, aCol, belowWave);
            scannedCol += vec3(1.0, 0.48, 0.14) * waveEdge * 1.15;
            scannedCol += vec3(1.0, 0.9, 0.65) * (flash * 0.85 + inFlight * 0.35 + waveEdge * 0.55);

            vColor = scannedCol;
            float visible = step(0.0, elapsed);
            vAlpha = visible * (0.68 + flash * 0.35 + inFlight * 0.3 + waveEdge * 0.42) * uOpacity;

            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            float baseSize = mix(2.3, 3.15, aSeed) + flash * 2.4 + waveEdge * 2.5 + inFlight * 1.1;
            gl_PointSize = baseSize * uRatio * (7.2 / max(2.0, -mv.z));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            if (d > 1.0) discard;
            float s = pow(1.0 - d, 2.1);
            gl_FragColor = vec4(vColor, s * vAlpha);
          }
        `,
      });
      const murtiPoints = new THREE.Points(murtiGeo, murtiMat);
      scene.add(murtiPoints);
      materials.push(murtiMat);

      // Build Part 2 Luminous Full Painting Reveal Plane (exact alignment with particles)
      const paintTex = new THREE.Texture(img);
      paintTex.colorSpace = THREE.SRGBColorSpace;
      paintTex.needsUpdate = true;
      textures.push(paintTex);

      const paintGeo = new THREE.PlaneGeometry(MURTI_W, MURTI_H);
      paintingMat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: paintTex },
          uReveal: { value: 0.0 },
        },
        transparent: true,
        depthWrite: false,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform float uReveal;
          varying vec2 vUv;
          void main() {
            vec3 tex = texture2D(uMap, vUv).rgb;
            float lum = dot(tex, vec3(0.299, 0.587, 0.114));
            // Seamless removal of pitch-black background so zero box seam appears
            float mask = smoothstep(0.025, 0.13, lum);
            vec3 boosted = tex * 1.12;
            gl_FragColor = vec4(boosted, mask * uReveal);
          }
        `,
      });
      const paintMesh = new THREE.Mesh(paintGeo, paintingMat);
      paintMesh.position.set(0, MURTI_Y, -0.06);
      scene.add(paintMesh);
      geometries.push(paintGeo);
      materials.push(paintingMat);

      // Build Morphing Golden Particle Wish Cloud (3 sacred birthday blessings)
      const wishBudget = isSoftware ? 6200 : 16500;
      const w0 = sampleTextPhrase(
        'जय श्री राम',
        '700 132px "Noto Sans Devanagari", "Nirmala UI", "Mangal", serif',
        5.8,
        1.0,
        wishBudget,
        WISH_CENTER_Y
      );
      const w1 = sampleTextPhrase(
        'Happy Birthday Jeetu',
        '700 106px "Cormorant Garamond", "Fraunces", Georgia, serif',
        6.2,
        1.02,
        wishBudget,
        WISH_CENTER_Y
      );
      const w2 = sampleTextPhrase(
        'May Hanuman ji bless & protect you always!',
        '600 60px "Cormorant Garamond", "Fraunces", Georgia, serif',
        7.1,
        0.92,
        wishBudget,
        WISH_CENTER_Y
      );
      wishBuffers = [w0, w1, w2];

      const wishSeeds = new Float32Array(wishBudget);
      for (let i = 0; i < wishBudget; i++) wishSeeds[i] = Math.random();

      wishGeo = new THREE.BufferGeometry();
      wishGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(w0), 3));
      wishGeo.setAttribute('aTarget', new THREE.BufferAttribute(new Float32Array(w1), 3));
      wishGeo.setAttribute('aSeed', new THREE.BufferAttribute(wishSeeds, 1));
      geometries.push(wishGeo);

      wishMat = new THREE.ShaderMaterial({
        uniforms: {
          uMorph: { value: 0.0 },
          uOpacity: { value: 0.0 },
          uTime: { value: 0.0 },
          uRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          attribute vec3 aTarget;
          attribute float aSeed;
          uniform float uMorph;
          uniform float uOpacity;
          uniform float uTime;
          uniform float uRatio;
          varying float vGlow;
          varying float vSeed;
          void main() {
            float m = uMorph * uMorph * (3.0 - 2.0 * uMorph);
            vec3 pos = mix(position, aTarget, m);

            // Graceful swirling golden scatter mid-transition
            float swirl = sin(m * 3.1415926);
            pos.x += sin(aSeed * 25.0 + uTime * 2.2) * 0.24 * swirl;
            pos.y += cos(aSeed * 19.0 + uTime * 1.8) * 0.32 * swirl;
            pos.z += sin(aSeed * 31.0) * 0.45 * swirl;

            // Gentle living sparkle breathing
            pos.y += sin(uTime * 2.0 + aSeed * 14.0) * 0.012;

            vGlow = 0.72 + 0.28 * sin(uTime * 3.4 + aSeed * 24.0) + swirl * 0.45;
            vSeed = aSeed;

            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = (2.15 + aSeed * 1.6 + swirl * 1.6) * uRatio * (6.8 / max(2.0, -mv.z));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uOpacity;
          varying float vGlow;
          varying float vSeed;
          void main() {
            if (uOpacity <= 0.005) discard;
            float d = length(gl_PointCoord - 0.5) * 2.0;
            if (d > 1.0) discard;
            float s = pow(1.0 - d, 2.0);
            vec3 col = mix(vec3(1.0, 0.72, 0.26), vec3(1.0, 0.94, 0.74), vSeed * 0.75);
            gl_FragColor = vec4(col, s * vGlow * uOpacity);
          }
        `,
      });
      const wishPoints = new THREE.Points(wishGeo, wishMat);
      scene.add(wishPoints);
      materials.push(wishMat);

      assetsReady = true;
    };
    img.src = hanumanArtUrl;

    // ─── Resize Handling ───────────────────────────────────────────────────
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = w / Math.max(1, h);
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      baseZ = getBaseZ(asp);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // ─── Audio Cue Flags ───────────────────────────────────────────────────
    const cues = {
      bellImpact: false,
      shankhScan: false,
      fluteReveal: false,
      wish0: false,
      wish1: false,
      wish2: false,
    };

    // ─── Animation Loop ────────────────────────────────────────────────────
    const startSec = performance.now() * 0.001;
    let lastSec = startSec;
    let lastPhase: IntroPhase = 'comet';
    let lastUiUpdate = 0;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const nowSec = performance.now() * 0.001;
      const dt = Math.min(0.05, Math.max(0.001, nowSec - lastSec));
      lastSec = nowSec;
      const t = nowSec - startSec;

      // Handle smooth exit fade when Skip clicked or sequence ends
      if (exitingRef.current) {
        const exT = nowSec - (exitStartRef.current ?? nowSec);
        const fade = 1 - smoothstep(0, EXIT_DURATION, exT);
        setOverlayOpacity(fade);
        if (exT >= EXIT_DURATION) {
          finishOnce();
          return;
        }
      } else if (t >= T_FADE_START) {
        const fade = 1 - smoothstep(T_FADE_START, TOTAL_DURATION, t);
        setOverlayOpacity(fade);
        if (t >= TOTAL_DURATION) {
          finishOnce();
          return;
        }
      }

      // Sync audio cues (safe even if muted/locked — triggers only when unlocked)
      if (audio.isUnlocked()) {
        if (!cues.bellImpact && t >= T_COMET_IMPACT - 0.05) {
          cues.bellImpact = true;
          audio.playTempleBell(1.0);
        }
        if (!cues.shankhScan && t >= T_SCAN_START) {
          cues.shankhScan = true;
          audio.playShankh(3.4);
          audio.playGlowChime(1.0);
        }
        if (!cues.fluteReveal && t >= T_REVEAL_START + 0.1) {
          cues.fluteReveal = true;
          audio.playFlutePhrase(0);
        }
        if (!cues.wish0 && t >= T_WISH_0_START) {
          cues.wish0 = true;
          audio.playTempleBell(0.62);
        }
        if (!cues.wish1 && t >= T_WISH_1_START) {
          cues.wish1 = true;
          audio.playGlowChime(1.12);
          audio.playFlutePhrase(2);
        }
        if (!cues.wish2 && t >= T_WISH_2_START) {
          cues.wish2 = true;
          audio.playGlowChime(1.25);
          audio.playFlutePhrase(1);
        }
      }

      // Update phase caption & progress quietly
      const nextPhase: IntroPhase = exitingRef.current
        ? 'exiting'
        : t < T_BUILD_FROM
        ? 'comet'
        : t < T_SCAN_START
        ? 'assemble'
        : t < T_REVEAL_START
        ? 'scan'
        : t < T_WISH_0_START
        ? 'reveal'
        : 'wishes';

      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setPhase(nextPhase);
      }
      if (nowSec - lastUiUpdate > 0.08) {
        lastUiUpdate = nowSec;
        setProgress(clamp01(t / TOTAL_DURATION));
      }

      // 1. Background & Stars
      bgMat.uniforms.uTime.value = t;
      bgMat.uniforms.uGlow.value = smoothstep(T_COMET_IMPACT, T_SCAN_END, t);
      starMat.uniforms.uTime.value = t;
      stars.rotation.z = t * 0.008;

      // 2. Comet & Impact Core + Shockwave
      cometMat.uniforms.uTime.value = t;
      const impactPulse =
        t >= T_COMET_IMPACT - 0.1
          ? Math.exp(-Math.max(0, t - T_COMET_IMPACT) * 1.45)
          : 0;
      const coreGlow =
        smoothstep(T_COMET_IMPACT - 0.12, T_COMET_IMPACT + 0.05, t) *
        (0.55 + impactPulse * 1.1) *
        (1.0 - smoothstep(T_BUILD_TO - 0.5, T_BUILD_TO + 1.4, t));
      coreMat.opacity = clamp01(coreGlow);
      const coreScale = 0.75 + impactPulse * 2.4 + Math.sin(t * 6.0) * 0.08;
      coreSprite.scale.set(coreScale, coreScale, 1);

      const waveProg = clamp01((t - T_COMET_IMPACT) / 1.35);
      if (waveProg > 0 && waveProg < 1) {
        const ws = 0.15 + waveProg * 4.4;
        waveMesh.scale.set(ws, ws, 1);
        waveMat.opacity = (1 - waveProg) * (1 - waveProg) * 0.75;
      } else {
        waveMat.opacity = 0;
      }

      // 3. Murti Particles + Saffron Colour-Scan Wave (Part 2)
      if (assetsReady && murtiMat && paintingMat) {
        murtiMat.uniforms.uTime.value = t;
        const scanProg = smoothstep(T_SCAN_START, T_SCAN_END, t);
        murtiMat.uniforms.uScanY.value = -2.2 + scanProg * 5.2;
        murtiMat.uniforms.uScanMix.value = smoothstep(T_SCAN_START - 0.2, T_SCAN_START + 0.3, t);

        const revealProg = smoothstep(T_REVEAL_START, T_REVEAL_END, t);
        paintingMat.uniforms.uReveal.value = revealProg;
        // Fade raw additive dust slightly into a serene sparkling halo over the oil painting
        murtiMat.uniforms.uOpacity.value = 1.0 - revealProg * 0.74;
      }

      // 4. Part 2: Rotating Ram Naam Cosmic Halo & Warm Corona
      const haloAlpha = smoothstep(T_HALO_IN, T_HALO_IN + 1.8, t);
      haloInnerMat.opacity = haloAlpha * 0.78 * (0.94 + 0.06 * Math.sin(t * 1.6));
      haloOuterMat.opacity = haloAlpha * 0.56 * (0.94 + 0.06 * Math.cos(t * 1.2));
      haloInner.rotation.z = t * 0.12;
      haloOuter.rotation.z = -t * 0.075;
      coronaMat.opacity = smoothstep(T_HALO_IN - 0.6, T_REVEAL_END, t) * 0.44 * (0.92 + 0.08 * Math.sin(t * 1.4));

      // 5. Morphing Golden Particle Wishes (जय श्री राम → Happy Birthday Jeetu → Blessings)
      if (assetsReady && wishMat && wishGeo && wishBuffers.length === 3) {
        wishMat.uniforms.uTime.value = t;
        const wishIn = smoothstep(T_WISH_0_START - 0.2, T_WISH_0_START + 0.55, t);
        wishMat.uniforms.uOpacity.value = wishIn * (1.0 - smoothstep(T_FADE_START, TOTAL_DURATION, t));

        if (t >= T_WISH_0_START - 0.5 && t < T_WISH_1_START + 0.5) {
          if (currentWishPair !== 0) {
            currentWishPair = 0;
            (wishGeo.getAttribute('position') as THREE.BufferAttribute).copyArray(wishBuffers[0]).needsUpdate = true;
            (wishGeo.getAttribute('aTarget') as THREE.BufferAttribute).copyArray(wishBuffers[1]).needsUpdate = true;
          }
          wishMat.uniforms.uMorph.value = smoothstep(T_WISH_1_START - 0.45, T_WISH_1_START + 0.45, t);
        } else if (t >= T_WISH_1_START + 0.5) {
          if (currentWishPair !== 1) {
            currentWishPair = 1;
            (wishGeo.getAttribute('position') as THREE.BufferAttribute).copyArray(wishBuffers[1]).needsUpdate = true;
            (wishGeo.getAttribute('aTarget') as THREE.BufferAttribute).copyArray(wishBuffers[2]).needsUpdate = true;
          }
          wishMat.uniforms.uMorph.value = smoothstep(T_WISH_2_START - 0.45, T_WISH_2_START + 0.45, t);
        }
      }

      // 6. Rising Diyas & Marigold Petals
      const ambientFade = smoothstep(T_BUILD_FROM + 0.8, T_BUILD_FROM + 2.8, t);
      for (let i = 0; i < diyas.length; i++) {
        const d = diyas[i];
        d.y += d.speed * dt;
        if (d.y > 4.2) d.y = -3.6;
        d.sprite.position.set(
          d.xBase + Math.sin(t * 0.7 + d.phase) * 0.22,
          d.y,
          d.z
        );
        const flicker = 0.86 + 0.14 * Math.sin(t * 11.0 + d.phase * 5.0);
        const edgeFade = smoothstep(-3.6, -2.2, d.y) * (1 - smoothstep(2.9, 4.2, d.y));
        (d.sprite.material as THREE.SpriteMaterial).opacity = ambientFade * edgeFade * 0.78 * flicker;
        const s = d.scale * (0.95 + 0.06 * flicker);
        d.sprite.scale.set(s, s, 1);
      }

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.y -= p.vy * dt;
        p.x += p.vx * dt + Math.sin(t * 1.1 + p.phase) * 0.12 * dt;
        if (p.y < -3.8) {
          p.y = 4.2;
          p.x = (Math.random() - 0.5) * 9.5;
        }
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        const edgeFade = smoothstep(-3.8, -2.4, p.y) * (1 - smoothstep(3.0, 4.2, p.y));
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = ambientFade * edgeFade * 0.74;
      }

      // 7. Interactive Cursor Spark Trail
      let anyTrail = false;
      for (let i = 0; i < TRAIL_MAX; i++) {
        if (trailLife[i] > 0) {
          anyTrail = true;
          trailLife[i] = Math.max(0, trailLife[i] - dt * 1.18);
          trailPos[i * 3] += trailVel[i * 3] * dt;
          trailPos[i * 3 + 1] += trailVel[i * 3 + 1] * dt;
          trailPos[i * 3 + 2] += trailVel[i * 3 + 2] * dt;
        }
      }
      if (anyTrail) {
        trailPosAttr.needsUpdate = true;
        trailLifeAttr.needsUpdate = true;
      }

      // 8. Part 2 Camera Glide (`focusFace`) + Smooth Interactive Parallax
      pointerSmooth.nx += (pointerTarget.nx - pointerSmooth.nx) * Math.min(1, dt * 4.5);
      pointerSmooth.ny += (pointerTarget.ny - pointerSmooth.ny) * Math.min(1, dt * 4.5);

      const pushIn =
        smoothstep(T_FOCUS_START, T_FOCUS_PEAK, t) *
        (1 - smoothstep(T_FOCUS_PEAK, T_FOCUS_END, t));
      const targetCamX = pointerSmooth.nx * 0.42;
      const targetCamY = 0.05 + pushIn * 0.88 + pointerSmooth.ny * 0.24;
      const targetCamZ = baseZ - pushIn * 2.05;

      camera.position.x = targetCamX;
      camera.position.y = targetCamY;
      camera.position.z = targetCamZ;
      camera.lookAt(pointerSmooth.nx * 0.08, 0.08 + pushIn * 0.78, 0);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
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
    };
  }, [finishOnce]);

  return (
    <div
      className="fixed inset-0 z-[100] overflow-hidden bg-[#04030a] transition-opacity duration-75 select-none"
      style={{ opacity: overlayOpacity }}
    >
      {/* Full-viewport 3D Cosmic WebGL Canvas */}
      <div ref={containerRef} className="h-full w-full" />

      {/* Top Controls: Quiet, Sacred Hairline Chrome (zero backdrop-filter over WebGL) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute devotional audio' : 'Mute devotional audio'}
            className="flex cursor-pointer items-center gap-2 border border-[#ffb857]/35 bg-[#090616]/85 px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#ffe2a8] transition hover:border-[#ffb857]/75 hover:bg-[#1a1128]"
          >
            {muted || !audioUnlocked ? (
              <VolumeX className="h-3.5 w-3.5 text-[#ffb857]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#ffb857]" />
            )}
            <span className="hidden sm:inline">
              {!audioUnlocked ? 'Sound' : muted ? 'Muted' : 'Sound On'}
            </span>
          </button>

          {!audioUnlocked && (
            <button
              type="button"
              onClick={unlockAudio}
              className="flex cursor-pointer items-center gap-1.5 border border-[#ffb857]/30 bg-[#090616]/80 px-3 py-2 text-[10px] font-medium tracking-[0.14em] text-[#f6d598] transition hover:border-[#ffb857]/70 hover:text-white"
            >
              <Sparkles className="h-3 w-3 text-[#ffb857]" />
              <span>Tap for bell &amp; flute</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={triggerSkip}
          className="pointer-events-auto flex cursor-pointer items-center gap-2 border border-[#ffb857]/35 bg-[#090616]/85 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#ffe2a8] transition hover:border-[#ffb857]/80 hover:bg-[#1a1128]"
        >
          <span>Skip</span>
          <SkipForward className="h-3.5 w-3.5 text-[#ffb857]" />
        </button>
      </div>

      {/* Bottom Whisper Caption & Razor-Thin Golden Timeline */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex flex-col items-center px-6 pb-6 sm:pb-7">
        <p className="text-center text-[10px] font-medium uppercase tracking-[0.28em] text-[#f7d99c]/75 sm:text-[11px]">
          {PHASE_CAPTIONS[phase]}
        </p>
        <div className="mt-2.5 h-[1px] w-44 overflow-hidden bg-[#ffb857]/20 sm:w-56">
          <div
            className="h-full bg-[#ffb857] transition-all duration-100"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default HanumanIntroOverlay;
