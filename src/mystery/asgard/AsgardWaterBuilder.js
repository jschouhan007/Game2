import * as THREE from 'three';
import {
  ASGARD_SEED,
  clamp,
  fbm2D,
  lerp,
  mulberry32,
} from './noise.js';
import { ASGARD_REGIONS, getAsgardCoastPoint, sampleAsgardHeight } from './AsgardTerrainBuilder.js';

/**
 * PHASE 2 — ASGARD COMPLETE WATER SYSTEM
 * Separate, modular, deterministic water assembly mounted atop Phase 1 terrain:
 *  - 5 irregular reflective lakes & alpine reservoirs + 2 palace garden water basins
 *  - 6 curved flowing rivers & highland tributaries with animated GLSL rapids/foam
 *  - 14 deterministic cliffside rim waterfalls covering ALL 6 requested types:
 *      A: Massive curtain, B: Parallel cluster, C: Split around rock horn,
 *      D: Narrow vertical plume, E: Cascading stepped terraces, F: Small edge streams
 *  - 3 interior alpine mountain-wall waterfalls tumbling into lakes/valleys
 *  - Continuous atmospheric disappearance into infinite outer space (progressive
 *    strand separation + fbm-modulated organic fade — ZERO flat horizontal cutoff!)
 *  - Unified GPU-efficient mist plumes & wind-drifted falling space droplets
 */

export const ASGARD_LAKE_SPECS = [
  { id: 'mirror_basin', x: 155, z: 15, rx: 74, rz: 58, level: 26.5, colorDeep: '#133a54', colorShallow: '#39869d' },
  { id: 'west_fjord_lake', x: -210, z: 195, rx: 64, rz: 46, level: 22.8, colorDeep: '#123850', colorShallow: '#347d96' },
  { id: 'highland_tarn', x: -30, z: -185, rx: 48, rz: 36, level: 72.5, colorDeep: '#1a4966', colorShallow: '#4c9eb5' },
  { id: 'north_glacier_res', x: 168, z: -222, rx: 38, rz: 28, level: 78.0, colorDeep: '#1d4d6e', colorShallow: '#58adc4' },
  // Royal terrace garden basins reserved cleanly for Phase 3 palace gardens
  { id: 'royal_mirror_east', x: 92, z: 68, rx: 28, rz: 14, level: 48.0, colorDeep: '#18506b', colorShallow: '#4aa4b8', isGarden: true },
  { id: 'royal_mirror_west', x: -132, z: 54, rx: 24, rz: 13, level: 54.0, colorDeep: '#18506b', colorShallow: '#4aa4b8', isGarden: true },
];

const RIVER_DEFS = [
  {
    id: 'grand_eastern',
    pts: ASGARD_REGIONS.riverChannels[0],
    wStart: 12,
    wEnd: 48,
    speed: 0.42,
    yOffset: 2.6,
  },
  {
    id: 'western_gorge',
    pts: ASGARD_REGIONS.riverChannels[1],
    wStart: 11,
    wEnd: 38,
    speed: 0.48,
    yOffset: 2.5,
  },
  {
    id: 'northern_ravine',
    pts: ASGARD_REGIONS.riverChannels[2],
    wStart: 10,
    wEnd: 28,
    speed: 0.56,
    yOffset: 2.8,
  },
  {
    id: 'south_promenade_canal',
    pts: [
      [-10, 128],
      [-6, 195],
      [8, 285],
      [24, 405],
      [42, 545],
      [58, 635],
    ],
    wStart: 9,
    wEnd: 30,
    speed: 0.46,
    yOffset: 2.4,
  },
  {
    id: 'northwest_alpine_brook',
    pts: [
      [-175, -245],
      [-265, -210],
      [-365, -225],
      [-485, -278],
      [-610, -342],
    ],
    wStart: 7,
    wEnd: 24,
    speed: 0.62,
    yOffset: 2.9,
  },
  {
    id: 'east_highland_trib',
    pts: [
      [295, -145],
      [248, -68],
      [195, -12],
      [265, 22],
      [415, 38],
      [585, 58],
      [735, 78],
    ],
    wStart: 7,
    wEnd: 26,
    speed: 0.52,
    yOffset: 2.6,
  },
];

// Deterministic perimeter waterfall sites following geography (NO even circular spacing!)
// Types: 'curtain' (A), 'parallel' (B), 'split' (C), 'narrow' (D), 'cascade' (E), 'stream' (F)
const RIM_WATERFALL_SPECS = [
  // Grand Eastern River mouth — colossal curtain sheet!
  { id: 'grand_east_curtain', theta: 0.90, type: 'curtain', width: 142, drop: 540, speed: 1.05, density: 1.0, mist: 1.0 },
  // Western Gorge mouth — dramatic split waterfall around protruding basalt horn
  { id: 'west_gorge_split', theta: 2.21, type: 'split', width: 108, drop: 500, speed: 1.12, density: 0.95, mist: 0.92 },
  // South Promenade Canal mouth — heroic parallel triple waterfalls framing the southern cliff
  { id: 'south_parallel_tri', theta: 1.48, type: 'parallel', width: 118, drop: 490, speed: 1.08, density: 0.92, mist: 0.88 },
  // Southeast harbor shoulder — massive sweeping curtain waterfall
  { id: 'se_fjord_curtain', theta: 0.42, type: 'curtain', width: 126, drop: 515, speed: 1.02, density: 0.96, mist: 0.95 },
  // Eastern tributary edge — cascading rock-terrace waterfall
  { id: 'east_terrace_cascade', theta: 0.11, type: 'cascade', width: 72, drop: 445, speed: 1.24, density: 0.84, mist: 0.72 },
  // Northern Ravine mouth — tall narrow vertical high-velocity plume
  { id: 'north_ravine_narrow', theta: -0.92, type: 'narrow', width: 42, drop: 470, speed: 1.38, density: 0.92, mist: 0.68 },
  // Northwest Alpine Brook mouth — cascading terraced waterfall
  { id: 'nw_alpine_cascade', theta: -2.62, type: 'cascade', width: 78, drop: 465, speed: 1.18, density: 0.85, mist: 0.76 },
  // Far West Fjord Cliff — majestic parallel twin/quad streams
  { id: 'far_west_parallel', theta: 2.72, type: 'parallel', width: 96, drop: 455, speed: 1.14, density: 0.88, mist: 0.80 },
  // Southwest corner secondary split falls
  { id: 'sw_horn_split', theta: 1.88, type: 'split', width: 66, drop: 425, speed: 1.22, density: 0.78, mist: 0.66 },
  // Northeast citadel cliff — narrow vertical veil
  { id: 'ne_citadel_narrow', theta: -0.34, type: 'narrow', width: 38, drop: 415, speed: 1.35, density: 0.82, mist: 0.56 },
  // Secondary delicate perimeter streams (matching Thor: Ragnarok waterfall-lined rim!)
  { id: 'stream_s_1', theta: 1.16, type: 'stream', width: 24, drop: 375, speed: 1.32, density: 0.66, mist: 0.36 },
  { id: 'stream_s_2', theta: 1.72, type: 'stream', width: 20, drop: 350, speed: 1.40, density: 0.62, mist: 0.32 },
  { id: 'stream_e_1', theta: 0.66, type: 'stream', width: 26, drop: 385, speed: 1.28, density: 0.68, mist: 0.40 },
  { id: 'stream_w_1', theta: 2.48, type: 'stream', width: 22, drop: 360, speed: 1.36, density: 0.64, mist: 0.34 },
  { id: 'stream_nw_1', theta: -2.18, type: 'stream', width: 28, drop: 390, speed: 1.30, density: 0.65, mist: 0.38 },
  { id: 'stream_n_1', theta: -1.42, type: 'stream', width: 24, drop: 365, speed: 1.34, density: 0.62, mist: 0.34 },
];

// 3 Interior alpine mountain waterfalls plunging into lakes/valleys (matching Norwegian ref image 1)
const INTERIOR_FALL_SPECS = [
  { id: 'tarn_upper_fall', x: -58, z: -242, tx: -36, tz: -195, topY: 162, botY: 72, width: 12 },
  { id: 'east_wall_fall', x: 356, z: -48, tx: 298, tz: -36, topY: 136, botY: 42, width: 9 },
  { id: 'west_fjord_fall', x: -332, z: 148, tx: -252, tz: 178, topY: 118, botY: 22.8, width: 10.5 },
];

function createLakeShaderMaterial(uTime, spec) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uDeep: { value: new THREE.Color(spec.colorDeep) },
      uShallow: { value: new THREE.Color(spec.colorShallow) },
      uSunDir: { value: new THREE.Vector3(0.68, 0.62, 0.40).normalize() },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vEdge;
      attribute float aEdge;
      void main() {
        vUv = uv;
        vEdge = aEdge;
        vec3 p = position;
        // Very gentle living surface ripples
        p.y += sin(p.x * 0.14 + uTime * 1.45) * 0.18 + cos(p.z * 0.17 - uTime * 1.2) * 0.16;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vEdge;

      float hash21(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 p = vWorldPos.xz * 0.085;
        float n1 = vnoise(p + vec2(uTime * 0.24, -uTime * 0.18));
        float n2 = vnoise(p * 2.1 + vec2(-uTime * 0.31, uTime * 0.26));
        float ripple = (n1 * 0.6 + n2 * 0.4) - 0.5;

        // Perturbed pseudo-normal for convincing mountain/sky Fresnel reflection & solar glint
        vec3 n = normalize(vec3(ripple * 0.22, 1.0, (n2 - 0.5) * 0.22));
        vec3 vDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(n, vDir), 0.0), 3.2);

        vec3 skyRefl = mix(vec3(0.32, 0.48, 0.72), vec3(0.76, 0.88, 1.0), clamp(0.45 + n.x * 0.8, 0.0, 1.0));
        vec3 baseCol = mix(uDeep, uShallow, smoothstep(0.38, 0.96, vEdge));
        vec3 col = mix(baseCol, skyRefl, fresnel * 0.62 + 0.08);

        // Solar specular sparkle
        vec3 h = normalize(uSunDir + vDir);
        float spec = pow(max(dot(n, h), 0.0), 64.0) * 0.95;
        col += vec3(1.0, 0.96, 0.88) * spec;

        // Soft shoreline foam feathering
        float foam = smoothstep(0.76, 0.96, vEdge) * smoothstep(0.42, 0.72, n1 + n2 * 0.45);
        col = mix(col, vec3(0.88, 0.94, 0.99), foam * 0.55);

        float alpha = mix(0.84, 0.38, smoothstep(0.72, 1.0, vEdge));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function createRiverShaderMaterial(uTime, speed = 0.45) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uSpeed: { value: speed },
      uSunDir: { value: new THREE.Vector3(0.68, 0.62, 0.40).normalize() },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float flow = uTime * uSpeed;
        vec2 uv1 = vec2(vUv.x * 3.8, vUv.y * 8.5 - flow * 3.2);
        vec2 uv2 = vec2(vUv.x * 7.2 + sin(vUv.y * 12.0 - flow * 2.0) * 0.25, vUv.y * 14.0 - flow * 4.8);
        float n1 = vnoise(uv1);
        float n2 = vnoise(uv2);
        float streaks = vnoise(vec2(vUv.x * 16.0, vUv.y * 4.5 - flow * 5.2));

        // Across-river gradient (softly transparent mossy edges, deeper cerulean core)
        float center = 1.0 - abs(vUv.x * 2.0 - 1.0);
        float edgeFade = smoothstep(0.0, 0.26, center);

        vec3 deep = vec3(0.09, 0.28, 0.44);
        vec3 mid = vec3(0.24, 0.56, 0.72);
        vec3 foamCol = vec3(0.86, 0.94, 1.0);

        vec3 col = mix(mid, deep, smoothstep(0.18, 0.78, center));
        float foam = smoothstep(0.62, 0.90, n1 * 0.5 + n2 * 0.35 + streaks * 0.35);
        float bankFoam = smoothstep(0.32, 0.06, center) * smoothstep(0.35, 0.72, n2);
        col = mix(col, foamCol, clamp(foam * 0.65 + bankFoam * 0.45, 0.0, 0.85));

        // End-of-river white crest foam plunging toward edge waterfall
        float lipFoam = smoothstep(0.86, 0.99, vUv.y) * (0.45 + streaks * 0.55);
        col = mix(col, foamCol, clamp(lipFoam, 0.0, 0.9));

        vec3 vDir = normalize(cameraPosition - vWorldPos);
        float spec = pow(max(dot(normalize(vec3((n2 - 0.5) * 0.3, 1.0, (n1 - 0.5) * 0.3)), normalize(uSunDir + vDir)), 0.0), 38.0);
        col += vec3(0.95, 0.98, 1.0) * spec * 0.65;

        float alpha = edgeFade * mix(0.68, 0.88, clamp(foam * 0.5 + lipFoam * 0.5, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL shader for Asgard's waterfalls dissolving continuously into outer space!
 * No bottom cutoff line: strands break apart downward, shimmer with mist, and disperse
 * organically at staggered noise-modulated lengths into the cosmic void.
 */
function createWaterfallShaderMaterial(uTime, { speed = 1.0, density = 0.88, isVeil = false, isInterior = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uSpeed: { value: speed },
      uDensity: { value: density },
      uIsVeil: { value: isVeil ? 1.0 : 0.0 },
      uIsInterior: { value: isInterior ? 1.0 : 0.0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: isVeil ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uIsVeil;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv; // vUv.y = 0 at cliff lip, 1 deep into cosmic void
        vec3 p = position;
        // Subtle wind-driven billow & turbulent flutter increasing as water falls free into space
        float freeFall = smoothstep(0.08, 0.95, uv.y);
        float sway = sin(uv.y * 9.0 - uTime * uSpeed * 3.1 + uv.x * 14.0) * freeFall;
        p += normal * (sway * (uIsVeil > 0.5 ? 5.5 : 2.8) + freeFall * (uIsVeil > 0.5 ? 7.5 : 2.2));
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uDensity;
      uniform float uIsVeil;
      uniform float uIsInterior;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float s = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += vnoise(p) * a;
          p = p * 2.08 + vec2(3.1, 1.7);
          a *= 0.5;
        }
        return s;
      }

      void main() {
        float t = uTime * uSpeed;
        float y = vUv.y; // 0 = rock lip, 1 = deep space void
        float x = vUv.x;

        // Multi-frequency rushing vertical water filaments (accelerate slightly downward)
        float stretch = mix(3.4, 1.5, y);
        float s1 = fbm(vec2(x * 11.0, y * stretch - t * 2.6));
        float s2 = fbm(vec2(x * 23.0 + s1 * 0.45, y * (stretch * 1.4) - t * 3.8));
        float fine = vnoise(vec2(x * 42.0, y * 10.0 - t * 5.2));

        // Progressive strand separation — sheet fractures into delicate ribbons in outer space!
        float strandBreak = smoothstep(0.06, 0.88, y);
        float filament = mix(0.65 + s1 * 0.35, smoothstep(0.24 + strandBreak * 0.32, 0.82, s1 * 0.58 + s2 * 0.42), strandBreak);

        // Staggered organic length modulation (NO straight horizontal cutoff line!)
        float reach = 0.52 + fbm(vec2(x * 5.2 + 2.7, 1.3)) * 0.48;
        float spaceFade = uIsInterior > 0.5
          ? (1.0 - smoothstep(0.84, 1.0, y))
          : pow(clamp(1.0 - smoothstep(reach * 0.32, reach, y), 0.0, 1.0), 1.65);

        // Soft feathered horizontal edges so sheets never look like hard paper rectangles
        float sideFade = smoothstep(0.0, 0.14, x) * smoothstep(1.0, 0.86, x);

        // Upper white foaming crest pouring right off the cliff lip
        float lipFoam = exp(-y * 14.0) * (0.72 + s2 * 0.42);
        // Subtle lower shimmering backlit mist glow tinted by cosmic indigo-cyan
        vec3 colTop = vec3(0.84, 0.94, 1.0);
        vec3 colMid = vec3(0.42, 0.72, 0.94);
        vec3 colVoid = vec3(0.56, 0.66, 0.96);

        vec3 col = mix(colTop, colMid, smoothstep(0.05, 0.48, y));
        col = mix(col, colVoid, smoothstep(0.42, 0.95, y));
        col = mix(col, vec3(0.96, 0.99, 1.0), clamp(lipFoam * 0.82 + fine * 0.22 * (1.0 - y), 0.0, 1.0));

        // Subtle directional rim sparkle
        vec3 vDir = normalize(cameraPosition - vWorldPos);
        float rim = pow(1.0 - abs(dot(normalize(vNormalW), vDir)), 1.6);
        col += vec3(0.48, 0.72, 1.0) * rim * 0.24 * (1.0 - y * 0.5);

        float baseAlpha = uIsVeil > 0.5 ? 0.22 : (uIsInterior > 0.5 ? 0.68 : 0.62);
        float alpha = baseAlpha * uDensity * filament * sideFade * spaceFade * (0.72 + lipFoam * 0.55 + fine * 0.18);
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
  });
}

function makeSoftMistTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(235, 246, 255, 0.92)');
  g.addColorStop(0.35, 'rgba(182, 218, 250, 0.52)');
  g.addColorStop(0.72, 'rgba(130, 168, 232, 0.14)');
  g.addColorStop(1.0, 'rgba(110, 130, 210, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class AsgardWaterBuilder {
  constructor(isSoftwareGl = false) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardWaterAndWaterfallSystem';
    this.uTime = { value: 0 };
    this.waterfallSites = [];
    this.lakeSpecs = ASGARD_LAKE_SPECS;
    this._dropletData = null;
    this._mistSprites = null;
    this._disposables = [];

    this._buildLakes();
    this._buildRivers();
    this._buildRimWaterfalls();
    this._buildInteriorMountainWaterfalls();
    this._buildMistAndSpaceDroplets();
  }

  _buildLakes() {
    ASGARD_LAKE_SPECS.forEach((spec) => {
      const segs = 40;
      const rings = 10;
      const pos = [];
      const uvs = [];
      const edgeAttr = [];
      const idx = [];

      pos.push(spec.x, spec.level, spec.z);
      uvs.push(0.5, 0.5);
      edgeAttr.push(0);

      const stride = segs + 1;
      for (let r = 1; r <= rings; r++) {
        const f = r / rings;
        for (let j = 0; j <= segs; j++) {
          const th = (j / segs) * Math.PI * 2;
          const ct = Math.cos(th);
          const st = Math.sin(th);
          // Irregular natural fjord shoreline (never circular!)
          const n = fbm2D(ct * 1.8 + spec.x * 0.03, st * 1.8 + spec.z * 0.03, 3, 2.0, 0.5, ASGARD_SEED + 5101);
          const lobe = 0.84 + n * 0.28;
          const x = spec.x + ct * spec.rx * f * lobe;
          const z = spec.z + st * spec.rz * f * lobe;
          pos.push(x, spec.level, z);
          uvs.push(0.5 + ct * f * 0.5, 0.5 + st * f * 0.5);
          edgeAttr.push(f);
        }
      }

      for (let j = 0; j < segs; j++) {
        idx.push(0, 1 + j + 1, 1 + j);
      }
      for (let r = 1; r < rings; r++) {
        const r0 = 1 + (r - 1) * stride;
        const r1 = 1 + r * stride;
        for (let j = 0; j < segs; j++) {
          idx.push(r0 + j, r0 + j + 1, r1 + j + 1);
          idx.push(r0 + j, r1 + j + 1, r1 + j);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(edgeAttr, 1));
      geo.setIndex(idx);
      geo.computeVertexNormals();

      const mat = createLakeShaderMaterial(this.uTime, spec);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `AsgardLake_${spec.id}`;
      mesh.renderOrder = 2;
      this.group.add(mesh);
      this._disposables.push(geo, mat);
    });
  }

  _buildRivers() {
    RIVER_DEFS.forEach((def) => {
      const curvePts = def.pts.map(([x, z]) => {
        const cp = getAsgardCoastPoint(Math.atan2(z, x));
        const u = clamp(Math.hypot(x, z) / Math.max(1, Math.hypot(cp.x, cp.z)), 0, 1.0);
        const h = sampleAsgardHeight(x, z, Math.min(1.0, u));
        return new THREE.Vector3(x, Math.max(8.5, h + def.yOffset), z);
      });
      const curve = new THREE.CatmullRomCurve3(curvePts);
      const segs = 56;
      const pos = [];
      const uvs = [];
      const idx = [];
      const up = new THREE.Vector3(0, 1, 0);

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(Math.min(0.999, Math.max(0.001, t)));
        const side = new THREE.Vector3().crossVectors(tan, up).normalize();
        const halfW = lerp(def.wStart, def.wEnd, Math.pow(t, 0.85)) * 0.5;
        // Clamp softly along terrain elevation to hug riverbeds without hovering
        const l = p.clone().addScaledVector(side, -halfW);
        const r = p.clone().addScaledVector(side, halfW);
        pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
        uvs.push(0, t, 1, t);
      }

      for (let i = 0; i < segs; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx.push(a, b, d, a, d, c);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();

      const mat = createRiverShaderMaterial(this.uTime, def.speed);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `AsgardRiver_${def.id}`;
      mesh.renderOrder = 3;
      this.group.add(mesh);
      this._disposables.push(geo, mat);
    });
  }

  /**
   * Build one single curved falling curtain ribbon geometry anchored along the cliff rim.
   * Sweeps outward slightly at the lip (realistic ballistic throw) before falling straight down.
   */
  _makeWaterfallCurtainGeo(centerTheta, angWidth, drop, lipOffset = 4, curveOut = 28, verticalSegs = 18, acrossSegs = 10) {
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let v = 0; v <= verticalSegs; v++) {
      const f = v / verticalSegs; // 0 = rock lip, 1 = deep space
      // Ballistic outward arc near lip transitioning to vertical free-fall + gentle spread
      const outPush = lipOffset + (1 - Math.exp(-f * 4.2)) * curveOut + Math.pow(f, 1.4) * 14;
      const spread = 1.0 + f * 0.16;

      for (let u = 0; u <= acrossSegs; u++) {
        const s = u / acrossSegs - 0.5;
        const th = centerTheta + s * angWidth * spread;
        const cp = getAsgardCoastPoint(th);
        const lipY = sampleAsgardHeight(cp.x, cp.z, 1.0) + 1.8;
        const radialLen = Math.hypot(cp.x, cp.z) || 1;
        const nx = cp.x / radialLen;
        const nz = cp.z / radialLen;

        const x = cp.x + nx * outPush;
        const z = cp.z + nz * outPush;
        const y = lipY - Math.pow(f, 1.04) * drop;
        pos.push(x, y, z);
        uvs.push(u / acrossSegs, f);
      }
    }

    const stride = acrossSegs + 1;
    for (let v = 0; v < verticalSegs; v++) {
      for (let u = 0; u < acrossSegs; u++) {
        const a = v * stride + u;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, d, a, d, b);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  _buildRimWaterfalls() {
    const vSegs = this.isSoftwareGl ? 12 : 18;
    const hSegs = this.isSoftwareGl ? 7 : 10;

    // Reusable rock wedge material for split waterfalls
    const rockMat = new THREE.MeshStandardMaterial({ color: '#393c47', roughness: 0.94, flatShading: true });
    this._disposables.push(rockMat);

    RIM_WATERFALL_SPECS.forEach((spec) => {
      const cp = getAsgardCoastPoint(spec.theta);
      const rApprox = Math.hypot(cp.x, cp.z) || 700;
      const baseAngW = spec.width / rApprox;
      const lipY = sampleAsgardHeight(cp.x, cp.z, 1.0) + 1.8;

      const addPlume = (th, angW, drop, speed, density, lipOut = 5, curveOut = 26) => {
        // Inner turbulent core curtain
        const coreGeo = this._makeWaterfallCurtainGeo(th, angW, drop, lipOut, curveOut, vSegs, hSegs);
        const coreMat = createWaterfallShaderMaterial(this.uTime, { speed, density, isVeil: false });
        const core = new THREE.Mesh(coreGeo, coreMat);
        core.renderOrder = 4;
        this.group.add(core);
        this._disposables.push(coreGeo, coreMat);

        // Outer soft billowing spray veil (creates atmospheric depth & glow!)
        const veilGeo = this._makeWaterfallCurtainGeo(th, angW * 1.18, drop * 1.08, lipOut + 7, curveOut + 14, Math.max(8, vSegs - 4), Math.max(5, hSegs - 2));
        const veilMat = createWaterfallShaderMaterial(this.uTime, { speed: speed * 0.88, density: density * 0.9, isVeil: true });
        const veil = new THREE.Mesh(veilGeo, veilMat);
        veil.renderOrder = 5;
        this.group.add(veil);
        this._disposables.push(veilGeo, veilMat);
      };

      if (spec.type === 'curtain') {
        addPlume(spec.theta, baseAngW, spec.drop, spec.speed, spec.density, 5, 32);
      } else if (spec.type === 'parallel') {
        // 3 distinct parallel plunging ribbons side by side
        const offsets = [-0.36, 0.0, 0.36];
        const widths = [0.27, 0.34, 0.25];
        offsets.forEach((off, i) => {
          addPlume(spec.theta + off * baseAngW, baseAngW * widths[i], spec.drop * (0.9 + (i === 1 ? 0.14 : 0.0)), spec.speed + i * 0.06, spec.density, 4 + i * 2, 24 + (i === 1 ? 8 : 0));
        });
      } else if (spec.type === 'split') {
        // Twin branching plumes wrapping a central protruding dark basalt horn
        addPlume(spec.theta - baseAngW * 0.29, baseAngW * 0.42, spec.drop * 1.02, spec.speed, spec.density, 6, 28);
        addPlume(spec.theta + baseAngW * 0.29, baseAngW * 0.39, spec.drop * 0.94, spec.speed * 1.05, spec.density * 0.94, 5, 25);
        const wedgeGeo = new THREE.DodecahedronGeometry(spec.width * 0.18, 0);
        wedgeGeo.scale(0.85, 2.6, 0.95);
        const wedge = new THREE.Mesh(wedgeGeo, rockMat);
        wedge.position.set(cp.x * 1.015, lipY - 24, cp.z * 1.015);
        this.group.add(wedge);
        this._disposables.push(wedgeGeo);
      } else if (spec.type === 'cascade') {
        // Stepped rock-terrace plunge spilling down ledges before plunging into space
        addPlume(spec.theta, baseAngW * 0.85, spec.drop * 0.18, spec.speed * 1.15, spec.density * 1.05, 2, 16);
        addPlume(spec.theta + baseAngW * 0.04, baseAngW * 1.02, spec.drop, spec.speed, spec.density * 0.92, 14, 34);
        const ledgeGeo = new THREE.DodecahedronGeometry(spec.width * 0.34, 0);
        ledgeGeo.scale(1.6, 0.34, 0.8);
        const ledge = new THREE.Mesh(ledgeGeo, rockMat);
        ledge.position.set(cp.x * 1.024, lipY - spec.drop * 0.14, cp.z * 1.024);
        ledge.rotation.y = -spec.theta + Math.PI / 2;
        this.group.add(ledge);
        this._disposables.push(ledgeGeo);
      } else {
        // Narrow vertical plume (D) or delicate edge stream (F)
        addPlume(spec.theta, baseAngW, spec.drop, spec.speed, spec.density, 4, spec.type === 'narrow' ? 20 : 14);
      }

      this.waterfallSites.push({
        id: spec.id,
        type: spec.type,
        x: cp.x,
        y: lipY,
        z: cp.z,
        theta: spec.theta,
        width: spec.width,
        drop: spec.drop,
        mist: spec.mist,
      });
    });
  }

  _buildInteriorMountainWaterfalls() {
    INTERIOR_FALL_SPECS.forEach((f) => {
      const pos = [];
      const uvs = [];
      const idx = [];
      const vSegs = 12;
      const dx = f.tx - f.x;
      const dz = f.tz - f.z;
      const perp = new THREE.Vector3(-dz, 0, dx).normalize();

      for (let i = 0; i <= vSegs; i++) {
        const t = i / vSegs;
        const px = lerp(f.x, f.tx, Math.pow(t, 0.86));
        const pz = lerp(f.z, f.tz, Math.pow(t, 0.86));
        const py = lerp(f.topY, f.botY, Math.pow(t, 1.38));
        const hw = lerp(f.width * 0.38, f.width * 0.82, t);
        pos.push(
          px - perp.x * hw, py, pz - perp.z * hw,
          px + perp.x * hw, py, pz + perp.z * hw
        );
        uvs.push(0, t, 1, t);
      }
      for (let i = 0; i < vSegs; i++) {
        const a = i * 2;
        idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();

      const mat = createWaterfallShaderMaterial(this.uTime, { speed: 1.15, density: 0.92, isInterior: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `AsgardInteriorFall_${f.id}`;
      mesh.renderOrder = 4;
      this.group.add(mesh);
      this._disposables.push(geo, mat);
    });
  }

  _buildMistAndSpaceDroplets() {
    const rng = mulberry32(ASGARD_SEED + 5897);
    const mistTex = makeSoftMistTex();
    this._disposables.push(mistTex);

    // 1. Unified wind-drifted falling droplets dispersing into infinite outer space
    const dropletCount = this.isSoftwareGl ? 1350 : 3200;
    const dPos = new Float32Array(dropletCount * 3);
    const dCol = new Float32Array(dropletCount * 3);
    const dMeta = new Float32Array(dropletCount * 4); // siteIdx, phase, driftSpeed, spreadScale

    for (let i = 0; i < dropletCount; i++) {
      // Weight particle density toward larger waterfalls
      let site = this.waterfallSites[Math.floor(rng() * this.waterfallSites.length)];
      if (rng() < 0.65) {
        const majorSites = this.waterfallSites.filter((s) => s.mist >= 0.72);
        site = majorSites[Math.floor(rng() * majorSites.length)] || site;
      }
      const sIdx = this.waterfallSites.indexOf(site);
      dMeta[i * 4 + 0] = sIdx;
      dMeta[i * 4 + 1] = rng();
      dMeta[i * 4 + 2] = 0.08 + rng() * 0.14;
      dMeta[i * 4 + 3] = (rng() - 0.5) * 1.15;

      dCol[i * 3 + 0] = 0.72 + rng() * 0.25;
      dCol[i * 3 + 1] = 0.86 + rng() * 0.14;
      dCol[i * 3 + 2] = 0.96 + rng() * 0.04;
    }

    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dropGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    const dropMat = new THREE.PointsMaterial({
      size: 6.2,
      map: mistTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const drops = new THREE.Points(dropGeo, dropMat);
    drops.name = 'AsgardSpaceDroplets';
    drops.frustumCulled = false;
    drops.renderOrder = 6;
    this.group.add(drops);
    this._dropletData = { geo: dropGeo, pos: dPos, meta: dMeta, count: dropletCount };
    this._disposables.push(dropGeo, dropMat);

    // 2. Unified soft atmospheric mist plumes around cliff lips & lower chasm
    const mistCount = this.isSoftwareGl ? 220 : 480;
    const mPos = new Float32Array(mistCount * 3);
    const mBase = [];
    for (let i = 0; i < mistCount; i++) {
      const site = this.waterfallSites[i % this.waterfallSites.length];
      const rad = Math.hypot(site.x, site.z) || 1;
      const nx = site.x / rad;
      const nz = site.z / rad;
      const tx = -nz;
      const tz = nx;
      const depth = rng() * site.drop * 0.72;
      const spreadSide = (rng() - 0.5) * (site.width * (0.8 + (depth / site.drop) * 0.9));
      const out = 16 + (depth / site.drop) * 58 + rng() * 34;
      const bx = site.x + nx * out + tx * spreadSide;
      const by = site.y - depth;
      const bz = site.z + nz * out + tz * spreadSide;
      mPos[i * 3] = bx;
      mPos[i * 3 + 1] = by;
      mPos[i * 3 + 2] = bz;
      mBase.push({ bx, by, bz, phase: rng() * Math.PI * 2, amp: 8 + rng() * 14, spd: 0.25 + rng() * 0.35 });
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const mistMat = new THREE.PointsMaterial({
      size: this.isSoftwareGl ? 115 : 138,
      map: mistTex,
      color: '#b8d7f5',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
    });
    const mistPts = new THREE.Points(mistGeo, mistMat);
    mistPts.name = 'AsgardWaterfallMistClouds';
    mistPts.frustumCulled = false;
    mistPts.renderOrder = 6;
    this.group.add(mistPts);
    this._mistSprites = { geo: mistGeo, pos: mPos, base: mBase };
    this._disposables.push(mistGeo, mistMat);
  }

  update(t, dt) {
    this.uTime.value = t;
    const safeDt = Math.min(0.06, dt || 0.016);

    // Animate falling space droplets drifting gently outward into cosmos
    if (this._dropletData) {
      const { geo, pos, meta, count } = this._dropletData;
      for (let i = 0; i < count; i++) {
        const sIdx = meta[i * 4 + 0];
        const site = this.waterfallSites[sIdx];
        if (!site) continue;
        let phase = meta[i * 4 + 1] + meta[i * 4 + 2] * safeDt;
        if (phase > 1) phase -= 1;
        meta[i * 4 + 1] = phase;

        const rad = Math.hypot(site.x, site.z) || 1;
        const nx = site.x / rad;
        const nz = site.z / rad;
        const tx = -nz;
        const tz = nx;

        const spread = meta[i * 4 + 3];
        const dropDist = Math.pow(phase, 1.32) * site.drop * 1.16;
        const outPush = 12 + phase * 68 + Math.sin(t * 0.4 + i) * 4.5;
        const lateral = spread * (site.width * (0.55 + phase * 1.05)) + Math.sin(t * 0.35 + phase * 5.0) * 6.0;

        pos[i * 3 + 0] = site.x + nx * outPush + tx * lateral;
        pos[i * 3 + 1] = site.y - dropDist;
        pos[i * 3 + 2] = site.z + nz * outPush + tz * lateral;
      }
      geo.attributes.position.needsUpdate = true;
    }

    // Slow environmental wind drift on layered cliff mist
    if (this._mistSprites) {
      const { geo, pos, base } = this._mistSprites;
      for (let i = 0; i < base.length; i++) {
        const b = base[i];
        pos[i * 3 + 0] = b.bx + Math.sin(t * b.spd + b.phase) * b.amp;
        pos[i * 3 + 1] = b.by + Math.cos(t * b.spd * 0.7 + b.phase) * (b.amp * 0.45);
        pos[i * 3 + 2] = b.bz + Math.cos(t * b.spd * 0.8 + b.phase) * b.amp;
      }
      geo.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
