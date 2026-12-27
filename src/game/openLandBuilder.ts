import * as THREE from 'three';
import { ColliderCircle } from '../types/game';
import { createBoxRampSurface, RiverZone, WalkSurface } from './physics';
import {
  createBlossomTree,
  createLanternPost,
  createMarketStall,
  createPineTree,
} from './props';
import {
  createPlasterPbrSet,
  createRoofShinglePbrSet,
  PbrTextureSet,
} from './textures';
import { createWaterfallCascade, WaterfallSystem } from './waterSystem';
import type { WorldInteractable } from './worldBuilders';

export interface OpenLandPalette {
  meadowMain: string;
  meadowWarm: string;
  meadowCool: string;
  riverBankSand: string;
  pathEarth: string;
  rockColor: string;
  snowColor: string;
  riverColor: string;
  riverEmissive: string;
  cloudTint: string;
  flowerColors: string[];
  blossomHex: string;
  pineHex: string;
  isNight?: boolean;
}

export interface OpenLandResources {
  meadowPbr: PbrTextureSet;
  rockPbr: PbrTextureSet;
  cobblePbr: PbrTextureSet;
  woodPbr: PbrTextureSet;
  barkPbr: PbrTextureSet;
  plasterPbr: PbrTextureSet;
  roofRedPbr?: PbrTextureSet;
  roofPinkPbr?: PbrTextureSet;
  waterNormalTex: THREE.Texture;
  waterFlowTex: THREE.Texture;
  blossomTex: THREE.CanvasTexture;
  pineBoughTex: THREE.CanvasTexture;
  grassTuftTex: THREE.CanvasTexture;
  wildflowerTex: THREE.CanvasTexture;
  shadowTex?: THREE.Texture;
  anisotropy: number;
}

export interface OpenLandRowboat {
  group: THREE.Group;
  t: number;
  dir: 1 | -1;
  active: boolean;
  yaw: number;
  position: THREE.Vector3;
  dockPos: THREE.Vector3;
}

export interface BuiltOpenLand {
  group: THREE.Group;
  playableRadius: number;
  terrainHeight: (x: number, z: number) => number;
  riverZones: RiverZone[];
  bridgeSurfaces: WalkSurface[];
  colliders: ColliderCircle[];
  interactables: WorldInteractable[];
  riverCurve: THREE.CatmullRomCurve3;
  distToRiver: (x: number, z: number) => number;
  kidsCenter: { x: number; z: number };
  benchSeat: { x: number; y: number; z: number; yaw: number };
  rowboat: OpenLandRowboat;
  triggerFishFeed: (x: number, z: number) => void;
  setNightFactor: (factor: number) => void;
  tick: (dt: number, time: number, playerX: number, playerZ: number, playerWaving: boolean) => void;
  dispose: () => void;
}

// Deterministic seeded pseudo-random for organic art-directed scatter
function prand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function makePbrMat(
  pbr: PbrTextureSet,
  normalStrength = 1.2,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(normalStrength, normalStrength),
    roughnessMap: pbr.roughnessMap,
    roughness: 1.0,
    ...extra,
  });
}

// Shared river centerline winding around the flat central hero zone (r < 22m stays 100% dry!)
const RIVER_CONTROL_POINTS = [
  new THREE.Vector3(-24, 0, -60), // NW mountain waterfall plunge pool
  new THREE.Vector3(-8, 0, -35),  // North scenic bend behind landmarks
  new THREE.Vector3(21, 0, -22),  // NE curve near village entrance
  new THREE.Vector3(27, 0, 2),    // East river crossing (Village Bridge)
  new THREE.Vector3(19, 0, 24),   // SE curve beside Kids Green
  new THREE.Vector3(-3, 0, 29),   // South foreground curve (South Bridge)
  new THREE.Vector3(-28, 0, 35),  // SW curve alongside Farm Fields
  new THREE.Vector3(-54, 0, 60),  // SW misty exit through mountains
];

export const VALLEY_PLAYABLE_RADIUS = 53;
export const VALLEY_RIVER_HALF_WIDTH = 3.85;
export const VALLEY_WATER_Y = -0.14;

function buildRiverSampler() {
  const curve = new THREE.CatmullRomCurve3(RIVER_CONTROL_POINTS, false, 'catmullrom', 0.48);
  const SAMPLES = 120;
  const pts: { x: number; z: number }[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const p = curve.getPointAt(i / SAMPLES);
    pts.push({ x: p.x, z: p.z });
  }

  const distToRiver = (x: number, z: number): number => {
    let bestD2 = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i].x;
      const az = pts[i].z;
      const bx = pts[i + 1].x;
      const bz = pts[i + 1].z;
      const abx = bx - ax;
      const abz = bz - az;
      const ab2 = abx * abx + abz * abz;
      const t = ab2 > 0.0001 ? THREE.MathUtils.clamp(((x - ax) * abx + (z - az) * abz) / ab2, 0, 1) : 0;
      const dx = x - (ax + abx * t);
      const dz = z - (az + abz * t);
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) bestD2 = d2;
    }
    return Math.sqrt(bestD2);
  };

  return { curve, pts, distToRiver };
}

// Fast smooth analytical distance to a line segment (for dirt paths)
function distToSegment(x: number, z: number, ax: number, az: number, bx: number, bz: number): number {
  const abx = bx - ax;
  const abz = bz - az;
  const ab2 = abx * abx + abz * abz;
  const t = ab2 > 0.0001 ? THREE.MathUtils.clamp(((x - ax) * abx + (z - az) * abz) / ab2, 0, 1) : 0;
  return Math.hypot(x - (ax + abx * t), z - (az + abz * t));
}

function createMountainNoise(x: number, z: number): number {
  const a = Math.sin(x * 0.055 + 0.4) * Math.cos(z * 0.048 - 0.7);
  const b = Math.sin(x * 0.11 - z * 0.09 + 1.2) * 0.52;
  const c = Math.cos(x * 0.21 + z * 0.18 + 2.4) * 0.24;
  return a + b + c;
}

// Deterministic valley height function used for BOTH terrain vertices and live physics
function makeTerrainHeightFn(distToRiver: (x: number, z: number) => number) {
  return (x: number, z: number): number => {
    const r = Math.hypot(x, z);
    const rd = distToRiver(x, z);

    // Keep central landmark area (r < 22m), farm terrace, and village square smoothly level
    const centerFlat = 1 - smoothstep(18, 28, r);
    const farmFlat = 1 - smoothstep(12, 18, Math.hypot((x + 35) * 0.9, z * 0.78));
    const villageFlat = 1 - smoothstep(12, 18, Math.hypot((x - 42) * 0.85, (z - 2) * 0.72));
    const flatMask = Math.min(1, Math.max(centerFlat, farmFlat, villageFlat));

    // Gentle rolling meadow swells outside flat hubs
    const rolling = (Math.sin(x * 0.085) * Math.cos(z * 0.075) * 0.65 + Math.sin(x * 0.045 - z * 0.055) * 0.5) * (1 - flatMask);

    // Scenic mountain ring encircling the valley (leave narrow river valley exits at NW waterfall & SW gap)
    const angle = Math.atan2(z, x);
    const swExitMask = 1 - Math.exp(-Math.pow(((angle - 2.32 + Math.PI * 3) % (Math.PI * 2)) - Math.PI, 2) * 6.5);
    const ringStart = 55;
    const mT = smoothstep(ringStart, 118, r);
    const ridgeNoise = 0.62 + Math.abs(createMountainNoise(x, z)) * 0.72;
    const peakWave = 0.78 + Math.sin(angle * 7.0 + 0.5) * 0.24 + Math.cos(angle * 11.0 - 1.1) * 0.16;
    const mountainH = mT * mT * (30 + 18 * ridgeNoise * peakWave) * (0.38 + 0.62 * swExitMask);

    // Tall rock cliff behind the NW mountain waterfall at (-24, -60)
    const dCliff = Math.hypot((x + 26) * 0.78, z + 67);
    const cliffH = Math.max(0, (1 - smoothstep(6, 20, dCliff)) * 24);

    // Smoothly carved river channel dipping down to -0.88m below the ground plane
    const riverCarve = (1 - smoothstep(VALLEY_RIVER_HALF_WIDTH * 0.68, VALLEY_RIVER_HALF_WIDTH + 3.0, rd)) * 0.94;
    // Slight bank slope soften around flat edges
    const baseY = rolling * smoothstep(20, 46, r) + mountainH + cliffH;
    return baseY - riverCarve * (1 - smoothstep(62, 74, r));
  };
}

// ===== ARCHED STONE & TIMBER RIVER BRIDGE (aligned perpendicular to river curve!) =====
function createRiverBridge(
  name: string,
  center: THREE.Vector3,
  tangent: THREE.Vector3,
  cobblePbr: PbrTextureSet,
  woodPbr: PbrTextureSet,
  rockPbr: PbrTextureSet,
  length = 12.2,
  width = 3.85
): { group: THREE.Group; surface: WalkSurface } {
  const g = new THREE.Group();
  g.name = name;
  // River tangent direction in XZ; bridge runs perpendicular to the river!
  const riverYaw = Math.atan2(tangent.x, tangent.z);
  const bridgeYaw = riverYaw + Math.PI / 2;
  g.position.set(center.x, 0, center.z);
  g.rotation.y = bridgeYaw;

  const cobbleMat = makePbrMat(cobblePbr, 1.3, { color: '#dfd0c2' });
  const woodMat = makePbrMat(woodPbr, 1.2, { color: '#8f6244' });
  const stoneMat = makePbrMat(rockPbr, 1.35, { color: '#8c8885' });

  const ARCH_RISE = 1.08;
  const BASE_Y = 0.08;
  const SEGMENTS = 14;
  const segLen = length / SEGMENTS;

  for (let i = 0; i < SEGMENTS; i++) {
    const t = (i + 0.5) / SEGMENTS;
    const zLocal = (t - 0.5) * length;
    const y = BASE_Y + Math.sin(t * Math.PI) * ARCH_RISE;
    const slope = (Math.cos(t * Math.PI) * Math.PI * ARCH_RISE) / length;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, segLen + 0.14), i % 2 === 0 ? cobbleMat : woodMat);
    plank.position.set(0, y - 0.08, zLocal);
    plank.rotation.x = -Math.atan(slope);
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);

    // Side stone curb & timber railing posts
    for (const sx of [-width * 0.48, width * 0.48]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, segLen + 0.14), stoneMat);
      curb.position.set(sx, y + 0.08, zLocal);
      curb.rotation.x = -Math.atan(slope);
      curb.castShadow = true;
      g.add(curb);
      if (i % 3 === 0) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.92, 0.2), woodMat);
        post.position.set(sx, y + 0.48, zLocal);
        post.castShadow = true;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), stoneMat);
        cap.position.set(sx, y + 0.98, zLocal);
        g.add(post, cap);
      }
    }
  }

  // Smooth curved timber handrails hugging the arch
  for (const sx of [-width * 0.48, width * 0.48]) {
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      railPts.push(new THREE.Vector3(sx, BASE_Y + Math.sin(t * Math.PI) * ARCH_RISE + 0.85, (t - 0.5) * length));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 18, 0.065, 8, false), woodMat);
    railMesh.castShadow = true;
    g.add(railMesh);
  }

  // Graceful stone arch rib & bank abutments plunging beneath the water surface
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.75, -length * 0.48),
    new THREE.Vector3(0, BASE_Y + ARCH_RISE - 0.35, 0),
    new THREE.Vector3(0, -0.75, length * 0.48),
  ]);
  const archRib = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 22, 0.42, 8, false), stoneMat);
  g.add(archRib);

  for (const sz of [-length * 0.48, length * 0.48]) {
    const abut = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 1.35, 1.15), stoneMat);
    abut.position.set(0, -0.45, sz);
    abut.castShadow = true;
    abut.receiveShadow = true;
    g.add(abut);
    for (const sx of [-width * 0.48, width * 0.48]) {
      const lamp = createLanternPost('#ffcf6b');
      lamp.scale.setScalar(0.72);
      lamp.position.set(sx, 0.14, sz);
      g.add(lamp);
    }
  }

  // Exact physics deck matching arched curve so Jeetu & Mochi walk smoothly above the river!
  const cosY = Math.cos(bridgeYaw);
  const sinY = Math.sin(bridgeYaw);
  const halfW = width * 0.5;
  const halfL = length * 0.5;
  const toLocal = (x: number, z: number) => {
    const dx = x - center.x;
    const dz = z - center.z;
    return {
      lx: dx * cosY - dz * sinY,
      lz: dx * sinY + dz * cosY,
    };
  };
  const toWorld = (lx: number, lz: number) => ({
    x: center.x + lx * cosY + lz * sinY,
    z: center.z - lx * sinY + lz * cosY,
  });

  const surface: WalkSurface = {
    name,
    kind: 'bridge',
    sample(x, z) {
      const { lx, lz } = toLocal(x, z);
      if (Math.abs(lx) > halfW || Math.abs(lz) > halfL + 0.25) return null;
      const t = THREE.MathUtils.clamp((lz + halfL) / length, 0, 1);
      const y = BASE_Y + Math.sin(t * Math.PI) * ARCH_RISE;
      const dYdLz = (Math.cos(t * Math.PI) * Math.PI * ARCH_RISE) / length;
      return {
        y,
        gradX: sinY * dYdLz,
        gradZ: cosY * dYdLz,
      };
    },
    clampInside(x, z) {
      const { lx, lz } = toLocal(x, z);
      if (Math.abs(lz) > halfL || Math.abs(lx) > halfW + 0.45) return null;
      const cLx = THREE.MathUtils.clamp(lx, -halfW + 0.34, halfW - 0.34);
      return toWorld(cLx, lz);
    },
  };

  return { group: g, surface };
}

// ===== COLORFUL SWIMMING RIVER FISH (koi / trout with wagging forked tail!) =====
interface SwimmingFish {
  group: THREE.Group;
  tailPivot: THREE.Group;
  t: number;
  speed: number;
  dir: 1 | -1;
  lateral: number;
  baseDepth: number;
  phase: number;
  leapTimer: number;
}

function createFishMesh(bodyHex: string, finHex: string, scale = 1.0): { group: THREE.Group; tailPivot: THREE.Group } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex,
    roughness: 0.28,
    metalness: 0.14,
    clearcoat: 0.85,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: finHex,
    roughness: 0.42,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });

  // Streamlined fish body oriented along +Z
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bodyMat);
  body.scale.set(0.62, 0.82, 2.05);
  g.add(body);

  // Dorsal fin
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), finMat);
  dorsal.scale.set(0.28, 1.0, 1.35);
  dorsal.rotation.x = -0.35;
  dorsal.position.set(0, 0.15, -0.02);
  g.add(dorsal);

  // Side pectoral fins
  for (const sx of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), finMat);
    pec.rotation.x = -Math.PI * 0.45;
    pec.rotation.z = sx * 0.42;
    pec.position.set(sx * 0.13, -0.03, 0.08);
    g.add(pec);
  }

  // Articulated forked tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.28);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 4), finMat);
  tail.scale.set(0.25, 1.0, 1.05);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -0.11;
  tailPivot.add(tail);
  g.add(tailPivot);

  // Tiny glossy dark eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1a22' });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eye.position.set(sx * 0.078, 0.04, 0.21);
    g.add(eye);
  }

  g.scale.setScalar(scale);
  return { group: g, tailPivot };
}

// ===== SOARING VALLEY BIRDS (flapping articulated wings gliding over mountains & village!) =====
interface FlyingBird {
  group: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  centerX: number;
  centerZ: number;
  radius: number;
  altitude: number;
  speed: number;
  angle: number;
  flapFreq: number;
  phase: number;
}

function createBirdMesh(bodyHex: string, wingHex: string, scale = 1.0): { group: THREE.Group; wingL: THREE.Group; wingR: THREE.Group } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.72 });
  const wingMat = new THREE.MeshStandardMaterial({ color: wingHex, roughness: 0.68, side: THREE.DoubleSide });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bodyMat);
  body.scale.set(0.75, 0.72, 2.05);
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bodyMat);
  head.position.set(0, 0.06, 0.34);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 5), new THREE.MeshStandardMaterial({ color: '#f2b84b', roughness: 0.5 }));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.04, 0.45);
  g.add(head, beak);

  const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.32), wingMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0.02, -0.4);
  g.add(tail);

  const makeWing = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.08, 0.06, 0.05);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.032, 0.28), wingMat);
    inner.position.set(side * 0.28, 0, -0.02);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 4), wingMat);
    tip.rotation.z = side * -Math.PI / 2;
    tip.scale.set(0.32, 1.0, 1.1);
    tip.position.set(side * 0.72, 0.01, -0.08);
    pivot.add(inner, tip);
    return pivot;
  };
  const wingL = makeWing(-1);
  const wingR = makeWing(1);
  g.add(wingL, wingR);

  g.scale.setScalar(scale);
  return { group: g, wingL, wingR };
}

// ===== COZY VILLAGE HUT (varied plaster, shingle/thatch roof, shutters, flower box, chimney) =====
function createVillageHut(
  plasterMat: THREE.Material,
  woodMat: THREE.Material,
  roofMat: THREE.Material,
  stoneMat: THREE.Material,
  width = 4.2,
  depth = 3.6,
  height = 2.45,
  roundHut = false
): { group: THREE.Group; chimneyTop: THREE.Vector3; windowMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#fff2c2',
    emissive: '#ffbc5e',
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#6b4430', roughness: 0.85 });

  let chimneyTop = new THREE.Vector3(width * 0.26, height + 2.1, -depth * 0.18);

  if (roundHut) {
    const r = width * 0.46;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.22, r + 0.3, 0.45, 16), stoneMat);
    base.position.y = 0.22;
    base.receiveShadow = true;
    base.castShadow = true;
    g.add(base);

    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, height, 18), plasterMat);
    wall.position.y = height * 0.5 + 0.32;
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(r + 0.72, 2.55, 18), roofMat);
    roof.position.y = height + 1.48;
    roof.castShadow = true;
    g.add(roof);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.58, 0.18), doorMat);
    door.position.set(0, 1.12, r * 0.99);
    g.add(door);

    for (const ang of [-0.95, 0.95]) {
      const win = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), windowMat);
      win.position.set(Math.sin(ang) * (r + 0.02), 1.65, Math.cos(ang) * (r + 0.02));
      win.rotation.y = ang;
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 6, 14), woodMat);
      frame.position.copy(win.position);
      frame.rotation.y = ang;
      g.add(win, frame);
    }

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.6, 8), stoneMat);
    chimney.position.set(r * 0.42, height + 1.75, -r * 0.32);
    chimney.castShadow = true;
    g.add(chimney);
    chimneyTop = new THREE.Vector3(r * 0.42, height + 2.65, -r * 0.32);
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(width + 0.42, 0.45, depth + 0.42), stoneMat);
    base.position.y = 0.22;
    base.receiveShadow = true;
    base.castShadow = true;
    g.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), plasterMat);
    body.position.y = height * 0.5 + 0.32;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Timber corner posts & top beam
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, height + 0.08, 0.2), woodMat);
        post.position.set(sx * width * 0.5, height * 0.5 + 0.32, sz * depth * 0.5);
        g.add(post);
      }
    }

    // Beveled pitched shingle roof
    const shape = new THREE.Shape();
    shape.moveTo(-width * 0.64, 0);
    shape.lineTo(0, 2.05);
    shape.lineTo(width * 0.64, 0);
    shape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(shape, {
      depth: depth + 0.85,
      bevelEnabled: true,
      bevelSize: 0.09,
      bevelThickness: 0.09,
      bevelSegments: 2,
    });
    rGeo.translate(0, 0, -(depth + 0.85) * 0.5);
    const roof = new THREE.Mesh(rGeo, roofMat);
    roof.position.y = height + 0.26;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    // Plank door & stoop
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.62, 0.14), doorMat);
    door.position.set(0, 1.15, depth * 0.5 + 0.02);
    const stoop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 0.65), stoneMat);
    stoop.position.set(0, 0.09, depth * 0.5 + 0.34);
    g.add(door, stoop);

    // Glowing paned windows & flower box
    for (const sx of [-1, 1]) {
      const wx = sx * width * 0.3;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.1), windowMat);
      win.position.set(wx, 1.62, depth * 0.5 + 0.02);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.86, 0.08), woodMat);
      frame.position.set(wx, 1.62, depth * 0.5);
      const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.2, 0.26), woodMat);
      flowerBox.position.set(wx, 1.16, depth * 0.5 + 0.16);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 7, 6),
        new THREE.MeshStandardMaterial({ color: sx < 0 ? '#ff85b3' : '#ffd166', roughness: 0.7 })
      );
      bloom.position.set(wx, 1.32, depth * 0.5 + 0.18);
      g.add(frame, win, flowerBox, bloom);
    }

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.85, 0.68), stoneMat);
    chimney.position.set(width * 0.26, height + 1.4, -depth * 0.18);
    chimney.castShadow = true;
    g.add(chimney);
  }

  return { group: g, chimneyTop, windowMat };
}

// ===== WOODEN WISHING WELL (village centerpiece) =====
function createWishingWell(stoneMat: THREE.Material, woodMat: THREE.Material, roofMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 0.95, 16, 1, false), stoneMat);
  wall.position.y = 0.47;
  wall.castShadow = true;
  wall.receiveShadow = true;
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 16),
    new THREE.MeshPhysicalMaterial({ color: '#45a8d6', roughness: 0.08, clearcoat: 1.0 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.85;
  g.add(wall, water);

  for (const sx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), woodMat);
    post.position.set(sx, 1.65, 0);
    post.castShadow = true;
    g.add(post);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.1, 8), woodMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = 2.05;
  g.add(beam);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.25, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.15;
  roof.castShadow = true;
  g.add(roof);

  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.3, 10), woodMat);
  bucket.position.y = 1.48;
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), new THREE.MeshStandardMaterial({ color: '#c8b28c', roughness: 0.9 }));
  rope.position.y = 1.78;
  g.add(bucket, rope);
  return g;
}

// ===== COZY FARM BARN & FARM PROPS =====
function createFarmBarn(woodMat: THREE.Material, roofMat: THREE.Material, stoneMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const redWall = new THREE.MeshStandardMaterial({ color: '#b54942', roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f2e8da', roughness: 0.7 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 5.4), stoneMat);
  base.position.y = 0.22;
  base.receiveShadow = true;
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 5.0), redWall);
  body.position.y = 2.0;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(base, body);

  // Gambrel barn roof
  const rShape = new THREE.Shape();
  rShape.moveTo(-3.9, 0);
  rShape.lineTo(-2.4, 1.95);
  rShape.lineTo(0, 2.95);
  rShape.lineTo(2.4, 1.95);
  rShape.lineTo(3.9, 0);
  rShape.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rShape, {
    depth: 5.75,
    bevelEnabled: true,
    bevelSize: 0.1,
    bevelThickness: 0.1,
    bevelSegments: 2,
  });
  rGeo.translate(0, 0, -2.875);
  const roof = new THREE.Mesh(rGeo, roofMat);
  roof.position.y = 3.72;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // White cross-braced barn double doors & hayloft door
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.55, 0.14), woodMat);
  door.position.set(0, 1.48, 2.52);
  g.add(door);
  for (const sx of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.18), trimMat);
    brace.position.set(sx * 0.56, 1.48, 2.54);
    brace.rotation.z = sx * 0.42;
    g.add(brace);
  }
  const loft = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.14), woodMat);
  loft.position.set(0, 4.45, 2.92);
  const loftFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.38, 0.1), trimMat);
  loftFrame.position.set(0, 4.45, 2.9);
  g.add(loftFrame, loft);

  return g;
}

function createScarecrow(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#7a5236', roughness: 0.88 });
  const shirt = new THREE.MeshStandardMaterial({ color: '#5886b8', roughness: 0.82 });
  const straw = new THREE.MeshStandardMaterial({ color: '#e6c25e', roughness: 0.9 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.25, 8), wood);
  post.position.y = 1.12;
  post.castShadow = true;
  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.65, 8), wood);
  cross.rotation.z = Math.PI / 2;
  cross.position.y = 1.56;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.82, 8), shirt);
  torso.position.y = 1.32;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: '#dec392', roughness: 0.88 }));
  head.position.y = 1.98;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 14), straw);
  brim.position.y = 2.18;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 10), straw);
  crown.position.y = 2.38;
  g.add(post, cross, torso, head, brim, crown);
  return g;
}

// ===== STYLIZED ARTICULATED VILLAGE KID (playing tag, catch, or flying a kite!) =====
interface KidRig {
  group: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  head: THREE.Group;
  animate: (time: number, runSpeed: number, wave: boolean, jumpY?: number) => void;
}

function createVillageKid(shirtHex: string, shortsHex: string, hairHex: string, skinHex: string, shadowTex?: THREE.Texture): KidRig {
  const group = new THREE.Group();
  if (shadowTex) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 1.0),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.025;
    group.add(sh);
  }

  const body = new THREE.Group();
  group.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.58 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.68 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: shortsHex, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#4c3240', roughness: 0.5 });

  const makeLeg = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx, 0.44, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 5, 8), skinMat);
    leg.position.y = -0.18;
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), shoeMat);
    shoe.scale.set(0.85, 0.65, 1.3);
    shoe.position.set(0, -0.36, 0.04);
    p.add(leg, shoe);
    return p;
  };
  const leftLeg = makeLeg(-0.095);
  const rightLeg = makeLeg(0.095);
  body.add(leftLeg, rightLeg);

  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 12), shortsMat);
  shorts.position.y = 0.52;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.42, 12), shirtMat);
  torso.position.y = 0.8;
  torso.castShadow = true;
  body.add(shorts, torso);

  const makeArm = (sx: number) => {
    const p = new THREE.Group();
    p.position.set(sx, 0.96, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.26, 5, 8), skinMat);
    arm.position.y = -0.16;
    p.add(arm);
    return p;
  };
  const leftArm = makeArm(-0.2);
  const rightArm = makeArm(0.2);
  body.add(leftArm, rightArm);

  const head = new THREE.Group();
  head.position.set(0, 1.2, 0);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), skinMat);
  face.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hair.position.set(0, 0.03, -0.02);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#241a22' });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
  eL.position.set(-0.064, 0.01, 0.172);
  const eR = eL.clone();
  eR.position.x = 0.064;
  head.add(face, hair, eL, eR);
  body.add(head);

  return {
    group,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    head,
    animate(time, runSpeed, wave, jumpY = 0) {
      if (runSpeed > 0.1) {
        const phase = time * (5.5 + runSpeed * 1.4);
        leftLeg.rotation.x = Math.sin(phase) * 0.72;
        rightLeg.rotation.x = -Math.sin(phase) * 0.72;
        leftArm.rotation.x = -Math.sin(phase) * 0.65;
        leftArm.rotation.z = -0.2;
        if (!wave) {
          rightArm.rotation.x = Math.sin(phase) * 0.65;
          rightArm.rotation.z = 0.2;
        }
        body.position.y = Math.abs(Math.sin(phase)) * 0.09 + jumpY;
      } else {
        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, 0.18);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, 0.18);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0, 0.18);
        leftArm.rotation.z = -0.18 + Math.sin(time * 2.2) * 0.05;
        if (!wave) {
          rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, 0, 0.18);
          rightArm.rotation.z = 0.18 - Math.sin(time * 2.2) * 0.05;
        }
        body.position.y = Math.sin(time * 2.6) * 0.02 + jumpY;
      }
      if (wave) {
        rightArm.rotation.x = -0.2;
        rightArm.rotation.z = 2.4 + Math.sin(time * 10.5) * 0.28;
      }
    },
  };
}

// Module-scope reusable scratch objects (zero GC allocations inside render loop!)
const _tmpDummy = new THREE.Object3D();
const _tmpPt = new THREE.Vector3();
const _tmpTan = new THREE.Vector3();
const _tmpColor = new THREE.Color();

export function buildOpenValleyLand(
  palette: OpenLandPalette,
  res: OpenLandResources
): BuiltOpenLand {
  const group = new THREE.Group();
  group.name = 'open_valley_land';
  const colliders: ColliderCircle[] = [];
  const bridgeSurfaces: WalkSurface[] = [];
  const disposables: { dispose: () => void }[] = [];
  const waterfalls: WaterfallSystem[] = [];
  const swayTrees: THREE.Group[] = [];

  const { curve: riverCurve, pts: riverPts, distToRiver } = buildRiverSampler();
  const terrainHeight = makeTerrainHeightFn(distToRiver);
  const riverZones: RiverZone[] = [
    { points: riverPts, halfWidth: VALLEY_RIVER_HALF_WIDTH - 0.15, waterY: VALLEY_WATER_Y },
  ];

  // ===== 1. CONTINUOUS 280m × 280m SCULPTED VALLEY TERRAIN (with vertex blending + PBR normals!) =====
  const TERRAIN_SIZE = 280;
  const TERRAIN_SEGS = 128;
  const terrainGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGS, TERRAIN_SEGS);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const colMain = new THREE.Color(palette.meadowMain);
  const colWarm = new THREE.Color(palette.meadowWarm);
  const colCool = new THREE.Color(palette.meadowCool);
  const colSand = new THREE.Color(palette.riverBankSand);
  const colPath = new THREE.Color(palette.pathEarth);
  const colRock = new THREE.Color(palette.rockColor);
  const colSnow = new THREE.Color(palette.snowColor);

  // Scenic walking paths (packed earth/cobble trails linking plaza, farm, bridges, village & playground)
  const paths: [number, number, number, number, number][] = [
    [-26, 2, -6, 2, 1.9],     // Central Plaza -> Farm Fields
    [4, 2, 26, 2, 2.0],       // Central Plaza -> East Village Bridge
    [27, 2, 42, 2, 2.0],      // East Bridge -> Village Square
    [42, 2, 41, 15, 1.7],     // Village Square -> Kids Playground
    [-2, 4, -2.5, 29, 2.0],   // Central Plaza -> South Scenic Bridge
    [-2.5, 29, -2, 44, 1.8],  // South Bridge -> South Meadow
    [-6, -8, -8, -35, 1.8],   // Central Plaza -> North Bend
  ];

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = terrainHeight(x, z);
    posAttr.setY(i, y);

    const macro = Math.sin(x * 0.08 + z * 0.06) * 0.5 + 0.5;
    _tmpColor.copy(colCool).lerp(colWarm, macro * 0.55).lerp(colMain, 0.35);

    // Sandy pebble riverbank blend
    const rd = distToRiver(x, z);
    const bankMask = 1 - smoothstep(VALLEY_RIVER_HALF_WIDTH - 0.8, VALLEY_RIVER_HALF_WIDTH + 3.4, rd);
    if (bankMask > 0.01) {
      _tmpColor.lerp(colSand, bankMask * 0.88);
    }

    // Subtle packed-earth country roads
    if (y > -0.15 && y < 3.5) {
      let minPathD = 999;
      for (const [ax, az, bx, bz, pw] of paths) {
        minPathD = Math.min(minPathD, distToSegment(x, z, ax, az, bx, bz) - pw);
      }
      const pathMask = 1 - smoothstep(-0.3, 1.6, minPathD);
      if (pathMask > 0.01) _tmpColor.lerp(colPath, pathMask * 0.72);
    }

    // Mountain rock slopes & snow caps
    const rockMask = smoothstep(5.5, 14.5, y);
    if (rockMask > 0.01) _tmpColor.lerp(colRock, rockMask * 0.92);
    const snowMask = smoothstep(23.5, 31.5, y + Math.sin(x * 0.14) * 2.2);
    if (snowMask > 0.01) _tmpColor.lerp(colSnow, snowMask * 0.9);

    colors[i * 3] = _tmpColor.r;
    colors[i * 3 + 1] = _tmpColor.g;
    colors[i * 3 + 2] = _tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  // Tile seamless PBR maps finely across 280m landscape
  const terrainMap = res.meadowPbr.map.clone();
  const terrainNormal = res.meadowPbr.normalMap.clone();
  const terrainRough = res.meadowPbr.roughnessMap.clone();
  terrainMap.needsUpdate = terrainNormal.needsUpdate = terrainRough.needsUpdate = true;
  terrainMap.repeat.set(32, 32);
  terrainNormal.repeat.set(32, 32);
  terrainRough.repeat.set(32, 32);
  terrainMap.anisotropy = terrainNormal.anisotropy = terrainRough.anisotropy = res.anisotropy;
  disposables.push(terrainMap, terrainNormal, terrainRough);

  const terrainMat = new THREE.MeshStandardMaterial({
    map: terrainMap,
    normalMap: terrainNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: terrainRough,
    roughness: 0.96,
    metalness: 0.0,
    vertexColors: true,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'valley_terrain_mesh';
  group.add(terrainMesh);

  // ===== 2. FLOWING ANIMATED RIVER RIBBON + FOAMY MOUNTAIN WATERFALL =====
  const riverSegs = 96;
  const riverVerts: number[] = [];
  const riverUvs: number[] = [];
  const riverIdx: number[] = [];
  const riverHalfW = VALLEY_RIVER_HALF_WIDTH + 1.05; // tucked gently under grassy banks

  for (let i = 0; i <= riverSegs; i++) {
    const t = i / riverSegs;
    const p = riverCurve.getPointAt(t);
    const tg = riverCurve.getTangentAt(t);
    const nx = -tg.z;
    const nz = tg.x;
    const nl = Math.hypot(nx, nz) || 1;
    const px = (nx / nl) * riverHalfW;
    const pz = (nz / nl) * riverHalfW;
    riverVerts.push(p.x - px, VALLEY_WATER_Y, p.z - pz);
    riverVerts.push(p.x + px, VALLEY_WATER_Y, p.z + pz);
    riverUvs.push(0, t * 18);
    riverUvs.push(1, t * 18);
    if (i < riverSegs) {
      const a = i * 2;
      riverIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverVerts, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(riverUvs, 2));
  riverGeo.setIndex(riverIdx);
  riverGeo.computeVertexNormals();

  const riverTimeUniform = { value: 0 };
  const riverFlowClone = res.waterFlowTex.clone();
  riverFlowClone.needsUpdate = true;
  riverFlowClone.wrapS = riverFlowClone.wrapT = THREE.RepeatWrapping;
  riverFlowClone.repeat.set(1.5, 1.0);
  disposables.push(riverFlowClone);

  const riverMat = new THREE.MeshPhysicalMaterial({
    color: palette.riverColor,
    emissive: palette.riverEmissive,
    emissiveIntensity: 0.24,
    map: riverFlowClone,
    normalMap: res.waterNormalTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.72, // clear enough to admire the swimming colorful fish beneath!
  });
  riverMat.onBeforeCompile = (shader) => {
    shader.uniforms.uRiverTime = riverTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uRiverTime;\nvarying vec2 vRiverUv;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vRiverUv = uv;
         transformed.y += sin(uv.y * 5.0 - uRiverTime * 3.1) * 0.025 + cos(uv.x * 6.0 + uRiverTime * 2.1) * 0.014;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uRiverTime;\nvarying vec2 vRiverUv;`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float bankFoam = smoothstep(0.14, 0.0, vRiverUv.x) + smoothstep(0.86, 1.0, vRiverUv.x);
         float streak = pow(max(0.0, sin(vRiverUv.x * 16.0 + sin(vRiverUv.y * 2.5 - uRiverTime * 2.4)) * sin(vRiverUv.y * 7.5 - uRiverTime * 3.2)), 3.0);
         totalEmissiveRadiance += vec3(0.75, 0.94, 1.0) * (bankFoam * 0.24 + streak * 0.34);`
      );
  };
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.receiveShadow = true;
  riverMesh.name = 'valley_flowing_river';
  group.add(riverMesh);

  // NW mountain waterfall pouring into river headwaters
  const mountainFall = createWaterfallCascade(7.8, 25, res.waterFlowTex);
  mountainFall.group.position.set(-24.5, 11.4, -60.5);
  mountainFall.group.rotation.y = 0.35;
  group.add(mountainFall.group);
  waterfalls.push(mountainFall);

  // Scattered mossy river boulders & swaying reeds along both banks
  const rockMat = makePbrMat(res.rockPbr, 1.35, { color: palette.rockColor });
  const reedMat = new THREE.MeshStandardMaterial({ color: '#4d7f46', roughness: 0.85 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: '#61402b', roughness: 0.9 });
  const riverReedGroups: THREE.Group[] = [];
  for (let i = 0; i < 48; i++) {
    const t = 0.06 + (i / 48) * 0.88;
    const p = riverCurve.getPointAt(t);
    const tg = riverCurve.getTangentAt(t);
    const side = i % 2 === 0 ? 1 : -1;
    const nx = -tg.z * side;
    const nz = tg.x * side;
    const nl = Math.hypot(nx, nz) || 1;
    const dist = VALLEY_RIVER_HALF_WIDTH + 0.3 + prand(i * 4.1) * 1.4;
    const bx = p.x + (nx / nl) * dist;
    const bz = p.z + (nz / nl) * dist;
    if (Math.abs(bx) > 58 || Math.abs(bz) > 58) continue;

    if (i % 3 !== 0) {
      const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + prand(i * 3.1) * 0.42, 1), rockMat);
      pebble.scale.set(1.25, 0.56, 0.95);
      pebble.position.set(bx, terrainHeight(bx, bz) + 0.14, bz);
      pebble.rotation.y = prand(i * 7.2) * Math.PI;
      pebble.castShadow = true;
      pebble.receiveShadow = true;
      group.add(pebble);
    } else {
      const rg = new THREE.Group();
      rg.position.set(bx, Math.max(-0.22, terrainHeight(bx, bz)), bz);
      for (let k = 0; k < 3; k++) {
        const h = 0.85 + prand(i + k * 5.3) * 0.65;
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, h, 5), reedMat);
        st.position.set((k - 1) * 0.14, h * 0.5, (k % 2) * 0.12);
        rg.add(st);
        if (k === 1) {
          const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.18, 4, 6), cattailMat);
          head.position.set(0, h * 0.88, 0.12);
          rg.add(head);
        }
      }
      group.add(rg);
      riverReedGroups.push(rg);
    }
  }

  // ===== 3. 3 ARCHED STONE & TIMBER FOOTBRIDGES OVER THE RIVER =====
  for (const [bName, tBridge] of [
    ['river_bridge_north', 0.21],
    ['river_bridge_east_village', 0.47],
    ['river_bridge_south', 0.69],
  ] as const) {
    const bp = riverCurve.getPointAt(tBridge);
    const bt = riverCurve.getTangentAt(tBridge);
    const br = createRiverBridge(bName, bp, bt, res.cobblePbr, res.woodPbr, res.rockPbr, 11.8, 3.85);
    group.add(br.group);
    bridgeSurfaces.push(br.surface);
  }

  // ===== 4. 24 COLORFUL SWIMMING FISH IN THE RIVER =====
  const fishPalette: [string, string][] = [
    ['#ff884d', '#ffd6a5'],
    ['#ffd166', '#fff2b2'],
    ['#ff6b81', '#ffccd5'],
    ['#f8f9fa', '#ff7b54'],
    ['#54c7c7', '#c7f9f9'],
  ];
  const fishes: SwimmingFish[] = [];
  for (let i = 0; i < 24; i++) {
    const [bCol, fCol] = fishPalette[i % fishPalette.length];
    const built = createFishMesh(bCol, fCol, 0.78 + prand(i * 6.3) * 0.52);
    group.add(built.group);
    fishes.push({
      group: built.group,
      tailPivot: built.tailPivot,
      t: 0.08 + prand(i * 11.1) * 0.84,
      speed: 0.012 + prand(i * 3.9) * 0.011,
      dir: i % 2 === 0 ? 1 : -1,
      lateral: (prand(i * 9.7) - 0.5) * 4.4,
      baseDepth: VALLEY_WATER_Y - 0.14 - prand(i * 5.2) * 0.12,
      phase: prand(i * 2.7) * Math.PI * 2,
      leapTimer: 3 + prand(i * 13.7) * 9,
    });
  }

  // ===== 5. 18 SOARING BIRDS FLYING OVER THE VALLEY =====
  const birdColors: [string, string][] = [
    ['#f4f2ee', '#d8dbe2'],
    ['#4a5c7a', '#6d82a3'],
    ['#c97b63', '#e8aa92'],
    ['#3d4454', '#eef1f6'],
  ];
  const birds: FlyingBird[] = [];
  for (let i = 0; i < 18; i++) {
    const flock = i % 3;
    const [bCol, wCol] = birdColors[i % birdColors.length];
    const b = createBirdMesh(bCol, wCol, 0.9 + prand(i * 4.3) * 0.48);
    group.add(b.group);
    birds.push({
      group: b.group,
      wingL: b.wingL,
      wingR: b.wingR,
      centerX: flock === 0 ? -12 : flock === 1 ? 26 : 0,
      centerZ: flock === 0 ? -14 : flock === 1 ? 8 : -28,
      radius: 18 + flock * 8 + prand(i * 7.1) * 14,
      altitude: 16 + flock * 5.5 + prand(i * 8.3) * 8,
      speed: 0.2 + prand(i * 2.9) * 0.14,
      angle: prand(i * 5.5) * Math.PI * 2,
      flapFreq: 6.2 + prand(i * 3.3) * 2.6,
      phase: prand(i * 9.1) * Math.PI * 2,
    });
  }

  // ===== 6. DEDICATED FARM FIELDS ZONE (West Meadow: x ∈ [-46, -24], z ∈ [-15, 14]) =====
  const farmGroup = new THREE.Group();
  farmGroup.name = 'valley_farm_fields';
  const woodMat = makePbrMat(res.woodPbr, 1.2, { color: '#8f6344' });
  const roofRedPbr = res.roofRedPbr ?? createRoofShinglePbrSet('#a84642', '#cc6b5c', res.anisotropy);
  const roofRedMat = makePbrMat(roofRedPbr, 1.2);
  if (!res.roofRedPbr) disposables.push(roofRedPbr);

  const barn = createFarmBarn(woodMat, roofRedMat, rockMat);
  barn.position.set(-41, terrainHeight(-41, -7), -7);
  barn.rotation.y = 0.65;
  farmGroup.add(barn);
  colliders.push({ x: -41, z: -7, radius: 3.9 });

  const soilMat = new THREE.MeshStandardMaterial({ color: '#6b4d38', roughness: 0.96 });
  const wheatMat = new THREE.MeshStandardMaterial({ color: '#e5be58', roughness: 0.85, side: THREE.DoubleSide });
  const cabbageMat = new THREE.MeshStandardMaterial({ color: '#5fa352', roughness: 0.78 });
  const pumpkinMat = new THREE.MeshStandardMaterial({ color: '#e87d32', roughness: 0.62 });
  const farmWheatBlades: THREE.Mesh[] = [];

  const cropPlots: { x: number; z: number; w: number; l: number; type: 'wheat' | 'cabbage' | 'pumpkin' }[] = [
    { x: -33, z: -8, w: 7.5, l: 6.2, type: 'wheat' },
    { x: -33, z: 0.2, w: 7.5, l: 5.8, type: 'wheat' },
    { x: -33, z: 8.2, w: 7.5, l: 5.4, type: 'cabbage' },
    { x: -41, z: 5.5, w: 6.2, l: 6.2, type: 'pumpkin' },
  ];

  // Instanced wheat stalks inside the two farm wheat plots for silky performance
  const wheatBladeGeo = new THREE.PlaneGeometry(0.18, 0.95);
  wheatBladeGeo.translate(0, 0.45, 0);
  const wheatInst = new THREE.InstancedMesh(wheatBladeGeo, wheatMat, 260);
  wheatInst.castShadow = true;
  let wheatIdx = 0;

  for (const plot of cropPlots) {
    const gy = terrainHeight(plot.x, plot.z);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(plot.w, 0.16, plot.l), soilMat);
    bed.position.set(plot.x, gy + 0.05, plot.z);
    bed.receiveShadow = true;
    farmGroup.add(bed);

    // Timber border rails around crop plot
    for (const sz of [-plot.l * 0.5, plot.l * 0.5]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(plot.w + 0.2, 0.22, 0.18), woodMat);
      b.position.set(plot.x, gy + 0.12, plot.z + sz);
      farmGroup.add(b);
    }

    // Furrowed mounded rows
    for (let r = -2; r <= 2; r++) {
      const rz = plot.z + r * (plot.l / 5.4);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(plot.w - 0.4, 0.12, 0.48), soilMat);
      ridge.position.set(plot.x, gy + 0.14, rz);
      ridge.receiveShadow = true;
      farmGroup.add(ridge);

      if (plot.type === 'wheat') {
        for (let s = 0; s < 26 && wheatIdx < 260; s++) {
          const sx = plot.x - plot.w * 0.44 + (s / 25) * plot.w * 0.88 + (prand(wheatIdx * 3.1) - 0.5) * 0.25;
          const sz = rz + (prand(wheatIdx * 5.7) - 0.5) * 0.34;
          _tmpDummy.position.set(sx, gy + 0.12, sz);
          _tmpDummy.rotation.set(0, prand(wheatIdx * 2.3) * Math.PI, (prand(wheatIdx * 4.9) - 0.5) * 0.18);
          const sc = 0.78 + prand(wheatIdx * 7.1) * 0.42;
          _tmpDummy.scale.set(sc, sc, sc);
          _tmpDummy.updateMatrix();
          wheatInst.setMatrixAt(wheatIdx, _tmpDummy.matrix);
          wheatIdx++;
        }
      } else if (plot.type === 'cabbage') {
        for (let c = 0; c < 6; c++) {
          const cx = plot.x - plot.w * 0.38 + (c / 5) * plot.w * 0.76;
          const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (c % 2) * 0.06, 1), cabbageMat);
          head.scale.set(1.15, 0.78, 1.15);
          head.position.set(cx, gy + 0.28, rz);
          head.castShadow = true;
          farmGroup.add(head);
        }
      } else {
        for (let p = 0; p < 4; p++) {
          const px = plot.x - plot.w * 0.36 + (p / 3) * plot.w * 0.72 + (prand(p + r * 3) - 0.5) * 0.3;
          const pk = new THREE.Mesh(new THREE.SphereGeometry(0.36 + (p % 2) * 0.08, 10, 8), pumpkinMat);
          pk.scale.set(1.18, 0.78, 1.18);
          pk.position.set(px, gy + 0.34, rz);
          pk.castShadow = true;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.18, 5), reedMat);
          stem.position.set(px, gy + 0.62, rz);
          farmGroup.add(pk, stem);
        }
      }
    }
  }
  wheatInst.count = wheatIdx;
  wheatInst.instanceMatrix.needsUpdate = true;
  wheatInst.computeBoundingSphere();
  farmGroup.add(wheatInst);
  farmWheatBlades.push(wheatInst);

  // Cute scarecrow guarding the wheat field + golden hay bales
  const scarecrow = createScarecrow();
  scarecrow.position.set(-29.2, terrainHeight(-29.2, -3.5), -3.5);
  scarecrow.rotation.y = 1.25;
  farmGroup.add(scarecrow);

  const hayMat = new THREE.MeshStandardMaterial({ color: '#e6c465', roughness: 0.92 });
  for (const [hx, hz, hy, rot] of [
    [-37.5, -1.6, 0.5, 0.2],
    [-36.3, -1.2, 0.5, -0.4],
    [-36.9, -1.4, 1.38, 0.5],
  ] as const) {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.96, 12), hayMat);
    bale.rotation.z = Math.PI / 2;
    bale.rotation.y = rot;
    bale.position.set(hx, terrainHeight(hx, hz) + hy, hz);
    bale.castShadow = true;
    farmGroup.add(bale);
  }

  // Farm wooden split-rail fence (leaving open entrance facing central plaza!)
  const farmFencePts: [number, number][] = [
    [-26.5, -12.5], [-46, -12.5], [-46, 12.2], [-26.5, 12.2],
  ];
  const addFenceLine = (parent: THREE.Group, ax: number, az: number, bx: number, bz: number, steps: number) => {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const fx = ax + (bx - ax) * t;
      const fz = az + (bz - az) * t;
      const gy = terrainHeight(fx, fz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.05, 7), woodMat);
      post.position.set(fx, gy + 0.5, fz);
      post.castShadow = true;
      parent.add(post);
      if (i < steps) {
        const nx = ax + (bx - ax) * ((i + 1) / steps);
        const nz = az + (bz - az) * ((i + 1) / steps);
        const len = Math.hypot(nx - fx, nz - fz);
        const ang = Math.atan2(nx - fx, nz - fz);
        for (const ry of [0.38, 0.78]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, len), woodMat);
          rail.position.set((fx + nx) * 0.5, gy + ry, (fz + nz) * 0.5);
          rail.rotation.y = ang;
          parent.add(rail);
        }
      }
    }
  };
  addFenceLine(farmGroup, farmFencePts[0][0], farmFencePts[0][1], farmFencePts[1][0], farmFencePts[1][1], 6);
  addFenceLine(farmGroup, farmFencePts[1][0], farmFencePts[1][1], farmFencePts[2][0], farmFencePts[2][1], 7);
  addFenceLine(farmGroup, farmFencePts[2][0], farmFencePts[2][1], farmFencePts[3][0], farmFencePts[3][1], 6);
  group.add(farmGroup);

  // ===== 7. COZY VILLAGE HUTS ZONE (East across East Bridge: x ∈ [34, 52], z ∈ [-14, 10]) =====
  const villageGroup = new THREE.Group();
  villageGroup.name = 'valley_village_huts';
  const plasterMat = makePbrMat(res.plasterPbr, 0.85, { color: '#f7ecdf' });
  const warmRoofGold = createRoofShinglePbrSet('#c48c46', '#e6b86a', res.anisotropy);
  const warmRoofSage = createRoofShinglePbrSet('#4e8268', '#74ad8e', res.anisotropy);
  const warmRoofRose = res.roofPinkPbr ?? createRoofShinglePbrSet('#cf5a8a', '#f28bb2', res.anisotropy);
  const warmRoofBlue = createRoofShinglePbrSet('#566d9e', '#7c96cc', res.anisotropy);
  disposables.push(warmRoofGold, warmRoofSage, warmRoofBlue);
  if (!res.roofPinkPbr) disposables.push(warmRoofRose);

  // Village cobblestone square
  const vSquareMat = makePbrMat(res.cobblePbr, 1.35, { color: '#e0d4c8' });
  vSquareMat.polygonOffset = true;
  vSquareMat.polygonOffsetFactor = -1;
  const vSquare = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.8, 0.08, 32), vSquareMat);
  vSquare.position.set(42, terrainHeight(42, 2) + 0.04, 2);
  vSquare.receiveShadow = true;
  villageGroup.add(vSquare);

  // Wishing well in the middle of village square
  const well = createWishingWell(rockMat, woodMat, makePbrMat(warmRoofBlue, 1.1));
  well.position.set(41.5, terrainHeight(41.5, 2), 2);
  villageGroup.add(well);
  colliders.push({ x: 41.5, z: 2, radius: 1.45 });

  // 5 varied storybook huts with drifting chimney smoke
  const hutSmokePuffs: { mesh: THREE.Mesh; origin: THREE.Vector3; offset: number }[] = [];
  const smokeMat = new THREE.MeshBasicMaterial({ color: '#f6f8ff', transparent: true, opacity: 0.22, depthWrite: false });
  const hutSpecs: { x: number; z: number; yaw: number; w: number; d: number; h: number; roof: PbrTextureSet; round: boolean }[] = [
    { x: 42.5, z: -7.5, yaw: -0.15, w: 4.4, d: 3.6, h: 2.45, roof: roofRedPbr, round: false },
    { x: 49.5, z: -2.2, yaw: -1.35, w: 4.2, d: 3.6, h: 2.35, roof: warmRoofGold, round: true },
    { x: 49.0, z: 6.2, yaw: -2.15, w: 4.3, d: 3.5, h: 2.5, roof: warmRoofSage, round: false },
    { x: 35.8, z: -9.8, yaw: 0.55, w: 4.1, d: 3.5, h: 2.35, roof: warmRoofRose, round: true },
    { x: 46.2, z: -13.2, yaw: -0.55, w: 4.2, d: 3.4, h: 2.4, roof: warmRoofBlue, round: false },
  ];

  const nightWindowMats: THREE.MeshStandardMaterial[] = [];
  const lanternGlowMats: THREE.MeshStandardMaterial[] = [];
  const lanternPointLights: THREE.PointLight[] = [];
  hutSpecs.forEach((hs, idx) => {
    const gy = terrainHeight(hs.x, hs.z);
    const hut = createVillageHut(plasterMat, woodMat, makePbrMat(hs.roof, 1.15), rockMat, hs.w, hs.d, hs.h, hs.round);
    hut.group.position.set(hs.x, gy, hs.z);
    hut.group.rotation.y = hs.yaw;
    villageGroup.add(hut.group);
    nightWindowMats.push(hut.windowMat);
    colliders.push({ x: hs.x, z: hs.z, radius: hs.w * 0.55 });

    // Subtle rising smoke puffs from 3 huts
    if (idx < 3) {
      const worldCh = hut.chimneyTop.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), hs.yaw).add(new THREE.Vector3(hs.x, gy, hs.z));
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.28 + s * 0.08, 8, 7), smokeMat);
        sp.position.copy(worldCh);
        villageGroup.add(sp);
        hutSmokePuffs.push({ mesh: sp, origin: worldCh, offset: s * 0.55 + idx * 0.35 });
      }
    }
  });

  // Colorful village market stall & street lanterns
  const stall = createMarketStall('#ff8cb6', res.woodPbr);
  stall.position.set(36.2, terrainHeight(36.2, 6.2), 6.2);
  stall.rotation.y = 0.85;
  villageGroup.add(stall);
  colliders.push({ x: 36.2, z: 6.2, radius: 1.5 });

  for (const [lx, lz] of [[34.5, -1.5], [46.5, 1.8], [41.5, 9.8], [34.2, 13.5]]) {
    const lp = createLanternPost('#ffd478');
    lp.position.set(lx, terrainHeight(lx, lz), lz);
    lp.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m && m.emissive && m.emissiveIntensity > 0.4) {
          lanternGlowMats.push(m);
        }
      }
    });
    villageGroup.add(lp);
  }
  // Soft village warm pool light that brightens at dusk/night
  const villageLampLight = new THREE.PointLight('#ffca75', palette.isNight ? 3.8 : 0.0, 26, 1.4);
  villageLampLight.position.set(41.5, terrainHeight(41.5, 2) + 4.2, 2);
  villageGroup.add(villageLampLight);
  lanternPointLights.push(villageLampLight);
  group.add(villageGroup);

  // ===== 8. KIDS PLAYING IN THE SUNNY VILLAGE GREEN (tag, catch ball, kite flying!) =====
  const kidsGroup = new THREE.Group();
  kidsGroup.name = 'valley_kids_playing';
  const playX = 41.2;
  const playZ = 15.8;

  // 3 kids joyfully chasing each other in a looping circle (playing tag!)
  const tagColors: [string, string, string, string][] = [
    ['#ff6b8b', '#4d6fa8', '#4f3326', '#f2cfb5'],
    ['#ffd166', '#568c64', '#2e221b', '#e6b892'],
    ['#54c7c7', '#8c569e', '#75462a', '#d8a682'],
  ];
  const tagKids: { rig: KidRig; offset: number }[] = tagColors.map(([sh, pt, hr, sk], idx) => {
    const rig = createVillageKid(sh, pt, hr, sk, res.shadowTex);
    kidsGroup.add(rig.group);
    return { rig, offset: (idx / 3) * Math.PI * 2 };
  });

  // 2 kids tossing a colorful bouncing ball back and forth
  const catchKidA = createVillageKid('#a58aff', '#485b8c', '#3c291e', '#f0cab0', res.shadowTex);
  const catchKidB = createVillageKid('#ff9666', '#587856', '#693c28', '#e3b38d', res.shadowTex);
  catchKidA.group.position.set(playX - 5.2, terrainHeight(playX - 5.2, playZ + 3.2), playZ + 3.2);
  catchKidB.group.position.set(playX - 0.6, terrainHeight(playX - 0.6, playZ + 3.8), playZ + 3.8);
  catchKidA.group.lookAt(catchKidB.group.position);
  catchKidB.group.lookAt(catchKidA.group.position);
  kidsGroup.add(catchKidA.group, catchKidB.group);

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#ff699e', roughness: 0.35 })
  );
  ball.castShadow = true;
  kidsGroup.add(ball);

  // 1 kid flying a bright bobbing diamond kite high in the breeze!
  const kiteKid = createVillageKid('#72d687', '#4e5d8c', '#452b22', '#e8be9e', res.shadowTex);
  const kx = playX + 4.8;
  const kz = playZ + 2.8;
  const kgy = terrainHeight(kx, kz);
  kiteKid.group.position.set(kx, kgy, kz);
  kiteKid.group.rotation.y = -0.8;
  kidsGroup.add(kiteKid.group);

  const kiteGroup = new THREE.Group();
  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, 0.72);
  kiteShape.lineTo(0.46, 0.08);
  kiteShape.lineTo(0, -0.58);
  kiteShape.lineTo(-0.46, 0.08);
  kiteShape.closePath();
  const kiteMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(kiteShape),
    new THREE.MeshStandardMaterial({ color: '#ff85b3', emissive: '#ff528e', emissiveIntensity: 0.14, side: THREE.DoubleSide, roughness: 0.6 })
  );
  const kiteTail = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 1.8),
    new THREE.MeshStandardMaterial({ color: '#ffd166', side: THREE.DoubleSide, roughness: 0.7 })
  );
  kiteTail.position.set(0, -1.4, 0);
  kiteGroup.add(kiteMesh, kiteTail);
  kiteGroup.position.set(kx - 4.2, kgy + 7.5, kz - 2.4);
  kidsGroup.add(kiteGroup);

  const stringGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(kx, kgy + 1.0, kz),
    kiteGroup.position.clone(),
  ]);
  const kiteString = new THREE.Line(
    stringGeo,
    new THREE.LineBasicMaterial({ color: '#fff8ec', transparent: true, opacity: 0.72 })
  );
  kidsGroup.add(kiteString);
  group.add(kidsGroup);

  // ===== 9. SCENIC FOREST GROVES, BLOSSOM TREES & INSTANCED FOOTHILL PINES =====
  const heroTrees: [number, number, number, 'blossom' | 'pine'][] = [
    [-25, 16, 1.15, 'blossom'],
    [-23, -18, 1.25, 'blossom'],
    [16, -34, 1.2, 'blossom'],
    [33, -14, 1.08, 'blossom'],
    [51, 14, 1.12, 'blossom'],
    [14, 38, 1.22, 'blossom'],
    [-16, 40, 1.18, 'pine'],
    [-44, 18, 1.3, 'pine'],
    [-48, -19, 1.35, 'pine'],
    [36, 26, 1.16, 'pine'],
  ];
  heroTrees.forEach(([tx, tz, sc, kind]) => {
    const t = kind === 'blossom'
      ? createBlossomTree(palette.blossomHex, sc, res.barkPbr, res.blossomTex)
      : createPineTree(palette.pineHex, sc, res.barkPbr, res.pineBoughTex);
    t.position.set(tx, terrainHeight(tx, tz), tz);
    group.add(t);
    swayTrees.push(t);
    colliders.push({ x: tx, z: tz, radius: 1.05 });
  });

  // Instanced distant foothill pine forest blanketing lower mountain slopes (150 trees in just 2 draw calls!)
  const FOOTHILL_COUNT = 150;
  const fhTrunkGeo = new THREE.CylinderGeometry(0.18, 0.36, 3.6, 6);
  fhTrunkGeo.translate(0, 1.8, 0);
  const fhCrownGeo = new THREE.ConeGeometry(2.1, 6.2, 7);
  fhCrownGeo.translate(0, 5.2, 0);
  const fhTrunkInst = new THREE.InstancedMesh(fhTrunkGeo, makePbrMat(res.barkPbr, 0.8), FOOTHILL_COUNT);
  const fhCrownInst = new THREE.InstancedMesh(
    fhCrownGeo,
    new THREE.MeshStandardMaterial({ color: palette.pineHex, roughness: 0.88 }),
    FOOTHILL_COUNT
  );
  let fhIdx = 0;
  for (let i = 0; i < 240 && fhIdx < FOOTHILL_COUNT; i++) {
    const a = prand(i * 4.7) * Math.PI * 2;
    const rad = 52 + prand(i * 8.3) * 44;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad;
    const ty = terrainHeight(tx, tz);
    if (ty < 0.2 || ty > 17.5 || distToRiver(tx, tz) < VALLEY_RIVER_HALF_WIDTH + 3.5) continue;
    const sc = 0.82 + prand(i * 3.9) * 0.72;
    _tmpDummy.position.set(tx, ty - 0.15, tz);
    _tmpDummy.rotation.set(0, prand(i * 6.1) * Math.PI * 2, 0);
    _tmpDummy.scale.set(sc, sc * (0.9 + prand(i * 2.7) * 0.25), sc);
    _tmpDummy.updateMatrix();
    fhTrunkInst.setMatrixAt(fhIdx, _tmpDummy.matrix);
    fhCrownInst.setMatrixAt(fhIdx, _tmpDummy.matrix);
    _tmpColor.set(palette.pineHex).offsetHSL((prand(i * 5.3) - 0.5) * 0.04, 0, (prand(i * 9.7) - 0.5) * 0.14);
    fhCrownInst.setColorAt(fhIdx, _tmpColor);
    fhIdx++;
  }
  fhTrunkInst.count = fhIdx;
  fhCrownInst.count = fhIdx;
  fhTrunkInst.instanceMatrix.needsUpdate = true;
  fhCrownInst.instanceMatrix.needsUpdate = true;
  if (fhCrownInst.instanceColor) fhCrownInst.instanceColor.needsUpdate = true;
  fhTrunkInst.computeBoundingSphere();
  fhCrownInst.computeBoundingSphere();
  group.add(fhTrunkInst, fhCrownInst);

  // ===== 10. LUSH SWAYING GRASS TUFTS & WILDFLOWERS ACROSS THE VALLEY =====
  const grassCardA = new THREE.PlaneGeometry(0.72, 0.62, 1, 1);
  grassCardA.translate(0, 0.3, 0);
  const grassWindUniform = { value: 0 };
  const tuftMat = new THREE.MeshStandardMaterial({
    map: res.grassTuftTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.84,
  });
  tuftMat.onBeforeCompile = (shader) => {
    shader.uniforms.uValleyWind = grassWindUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uValleyWind;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.x += sin(uValleyWind * 2.1 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.25) * 0.09 * uv.y;`
      );
  };
  const tuftInst = new THREE.InstancedMesh(grassCardA, tuftMat, 420);
  const flowerCardGeo = new THREE.PlaneGeometry(0.56, 0.56);
  flowerCardGeo.translate(0, 0.26, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    map: res.wildflowerTex,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  const flowerInst = new THREE.InstancedMesh(flowerCardGeo, flowerMat, 220);

  let gCount = 0;
  let fCount = 0;
  for (let i = 0; i < 650 && gCount < 420; i++) {
    const a = prand(i * 3.17) * Math.PI * 2;
    const rad = 18 + Math.sqrt(prand(i * 7.89)) * 38;
    const gx = Math.cos(a) * rad;
    const gz = Math.sin(a) * rad;
    if (distToRiver(gx, gz) < VALLEY_RIVER_HALF_WIDTH + 1.4) continue;
    // Skip tilled farm beds and village cobblestone square
    if (gx > -45 && gx < -28 && gz > -12 && gz < 12) continue;
    if (Math.hypot(gx - 42, gz - 2) < 9.5) continue;
    const gy = terrainHeight(gx, gz);
    if (gy < -0.1 || gy > 6.5) continue;

    _tmpDummy.position.set(gx, gy, gz);
    _tmpDummy.rotation.set(0, prand(i * 11.3) * Math.PI * 2, 0);
    _tmpDummy.scale.setScalar(0.85 + prand(i * 5.1) * 0.65);
    _tmpDummy.updateMatrix();
    tuftInst.setMatrixAt(gCount, _tmpDummy.matrix);
    gCount++;

    if (fCount < 220 && i % 2 === 0) {
      _tmpDummy.scale.setScalar(0.75 + prand(i * 13.7) * 0.55);
      _tmpDummy.updateMatrix();
      flowerInst.setMatrixAt(fCount, _tmpDummy.matrix);
      _tmpColor.set(palette.flowerColors[fCount % palette.flowerColors.length]);
      flowerInst.setColorAt(fCount, _tmpColor);
      fCount++;
    }
  }
  tuftInst.count = gCount;
  flowerInst.count = fCount;
  tuftInst.instanceMatrix.needsUpdate = true;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  tuftInst.computeBoundingSphere();
  flowerInst.computeBoundingSphere();
  group.add(tuftInst, flowerInst);

  // ===== 11. SOFT DRIFTING HIGH SKY CLOUDS (above the mountains, never underneath!) =====
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: palette.cloudTint,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: palette.isNight ? 0.42 : 0.88,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + prand(i * 4.1) * 0.28;
    const dist = 62 + (i % 3) * 32;
    const cg = new THREE.Group();
    cg.position.set(Math.cos(a) * dist, 42 + (i % 3) * 9, Math.sin(a) * dist);
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(5.5 + (j % 2) * 2.2, 1), cloudMat);
      puff.scale.set(1.65, 0.46, 1.15);
      puff.position.set((j - 1) * 5.2, (j % 2) * 1.1, 0);
      cg.add(puff);
    }
    clouds.add(cg);
  }
  group.add(clouds);

  // ===== 12. GRAZING SHEEP & SPOTTED DAIRY COWS (Farm Pasture) =====
  interface FarmAnimal {
    group: THREE.Group;
    headPivot: THREE.Group;
    legs: THREE.Mesh[];
    homeX: number;
    homeZ: number;
    radius: number;
    angle: number;
    speed: number;
    grazePhase: number;
  }
  const farmAnimals: FarmAnimal[] = [];
  const createSheepMesh = (woolHex: string): { group: THREE.Group; headPivot: THREE.Group; legs: THREE.Mesh[] } => {
    const g = new THREE.Group();
    const woolMat = new THREE.MeshStandardMaterial({ color: woolHex, roughness: 0.94 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#3b322e', roughness: 0.72 });
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 1), woolMat);
    body.scale.set(1.0, 0.86, 1.28);
    body.position.y = 0.68;
    body.castShadow = true;
    g.add(body);
    for (const [px, py, pz] of [[0.22, 0.88, 0.16], [-0.24, 0.86, -0.18], [0, 0.95, -0.05]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 7), woolMat);
      puff.position.set(px, py, pz);
      g.add(puff);
    }
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.82, 0.6);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.42), skinMat);
    head.position.set(0, -0.05, 0.18);
    head.castShadow = true;
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.1), skinMat);
    earL.position.set(-0.22, 0.02, 0.1);
    earL.rotation.z = -0.35;
    const earR = earL.clone();
    earR.position.x = 0.22;
    earR.rotation.z = 0.35;
    headPivot.add(head, earL, earR);
    g.add(headPivot);

    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.24, 0.34], [0.24, 0.34], [-0.24, -0.34], [0.24, -0.34]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.52, 6), skinMat);
      leg.position.set(lx, 0.26, lz);
      leg.castShadow = true;
      g.add(leg);
      legs.push(leg);
    }
    return { group: g, headPivot, legs };
  };

  const createCowMesh = (spotHex: string): { group: THREE.Group; headPivot: THREE.Group; legs: THREE.Mesh[] } => {
    const g = new THREE.Group();
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f6f2eb', roughness: 0.78 });
    const spotMat = new THREE.MeshStandardMaterial({ color: spotHex, roughness: 0.82 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: '#f2bfc4', roughness: 0.65 });
    const hornMat = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 1.85), whiteMat);
    body.position.y = 1.05;
    body.castShadow = true;
    g.add(body);
    const spot1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.44, 0.65), spotMat);
    spot1.position.set(0, 1.15, 0.28);
    const spot2 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.36, 0.52), spotMat);
    spot2.position.set(0, 0.92, -0.52);
    g.add(spot1, spot2);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.25, 0.92);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.64), whiteMat);
    head.position.set(0, 0, 0.26);
    head.castShadow = true;
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.24), muzzleMat);
    muzzle.position.set(0, -0.11, 0.56);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 6), hornMat);
    hornL.position.set(-0.26, 0.3, 0.2);
    hornL.rotation.z = 0.45;
    const hornR = hornL.clone();
    hornR.position.x = 0.26;
    hornR.rotation.z = -0.45;
    headPivot.add(head, muzzle, hornL, hornR);
    g.add(headPivot);

    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [[-0.32, 0.62], [0.32, 0.62], [-0.32, -0.62], [0.32, -0.62]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.72, 7), whiteMat);
      leg.position.set(lx, 0.36, lz);
      leg.castShadow = true;
      g.add(leg);
      legs.push(leg);
    }
    return { group: g, headPivot, legs };
  };

  [
    { x: -39.5, z: 16.5, r: 3.1, sp: 0.22, col: '#f5f0e6' },
    { x: -35.2, z: 18.2, r: 2.6, sp: -0.18, col: '#ebe4d6' },
    { x: -31.0, z: 16.0, r: 2.4, sp: 0.25, col: '#fcfaf5' },
    { x: -43.5, z: 14.8, r: 2.2, sp: 0.16, col: '#e3d9c8' },
  ].forEach((sc, i) => {
    const sh = createSheepMesh(sc.col);
    sh.group.position.set(sc.x, terrainHeight(sc.x, sc.z), sc.z);
    group.add(sh.group);
    farmAnimals.push({
      group: sh.group, headPivot: sh.headPivot, legs: sh.legs,
      homeX: sc.x, homeZ: sc.z, radius: sc.r, angle: i * 1.4, speed: sc.sp, grazePhase: i * 2.1,
    });
  });
  [
    { x: -44.2, z: -15.5, r: 2.8, sp: 0.12, spot: '#3a2e28' },
    { x: -37.2, z: -16.8, r: 3.2, sp: -0.1, spot: '#8a5136' },
  ].forEach((cc, i) => {
    const cw = createCowMesh(cc.spot);
    cw.group.position.set(cc.x, terrainHeight(cc.x, cc.z), cc.z);
    group.add(cw.group);
    farmAnimals.push({
      group: cw.group, headPivot: cw.headPivot, legs: cw.legs,
      homeX: cc.x, homeZ: cc.z, radius: cc.r, angle: i * 2.3, speed: cc.sp, grazePhase: i * 3.1,
    });
  });

  // ===== 13. FLUTTERING BUTTERFLIES & BUSY BEES OVER FLOWERS =====
  interface CritterFlyer {
    group: THREE.Group;
    wingL: THREE.Mesh;
    wingR: THREE.Mesh;
    cx: number;
    cz: number;
    cy: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
    isBee: boolean;
  }
  const critters: CritterFlyer[] = [];
  const bfCenters: [number, number, string, boolean][] = [
    [-12, 8, '#ff85c0', false],
    [-15, -6, '#ffd166', false],
    [12, 11, '#7ce0ff', false],
    [15, -9, '#ff9f6e', false],
    [-28, 3, '#f7d154', true],
    [-31, 9, '#f7d154', true],
    [39, 5, '#e89bff', false],
    [43, 13, '#ffdf6b', true],
    [4, -14, '#ffa3c7', false],
    [-4, 14, '#88f0c8', false],
  ];
  bfCenters.forEach(([cx, cz, col, isBee], i) => {
    const cg = new THREE.Group();
    const wGeo = new THREE.PlaneGeometry(isBee ? 0.14 : 0.24, isBee ? 0.1 : 0.28);
    wGeo.translate(isBee ? 0.06 : 0.12, 0, 0);
    const wMat = new THREE.MeshBasicMaterial({
      color: isBee ? '#fff8dd' : col,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isBee ? 0.8 : 0.95,
    });
    const wingL = new THREE.Mesh(wGeo, wMat);
    const wingR = new THREE.Mesh(wGeo, wMat);
    wingR.rotation.y = Math.PI;
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(isBee ? 0.045 : 0.025, isBee ? 0.09 : 0.12, 3, 5),
      new THREE.MeshBasicMaterial({ color: isBee ? '#2e2112' : '#4a3040' })
    );
    body.rotation.x = Math.PI / 2;
    cg.add(body, wingL, wingR);
    group.add(cg);
    critters.push({
      group: cg, wingL, wingR, cx, cz,
      cy: terrainHeight(cx, cz) + (isBee ? 1.15 : 1.45),
      rx: 1.6 + prand(i * 3.3) * 1.4,
      rz: 1.4 + prand(i * 5.7) * 1.3,
      speed: isBee ? 1.55 : 0.95 + prand(i * 2.1) * 0.45,
      phase: i * 1.7,
      isBee,
    });
  });

  // ===== 14. EXPANDING WATER RIPPLE RING POOL (Fish Leaps & Feeding!) =====
  interface WaterRipple {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    age: number;
    maxAge: number;
    active: boolean;
  }
  const ripples: WaterRipple[] = [];
  const rippleGeo = new THREE.RingGeometry(0.18, 0.34, 24);
  rippleGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#e8fbff',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(rippleGeo, mat);
    mesh.position.y = VALLEY_WATER_Y + 0.04;
    mesh.visible = false;
    group.add(mesh);
    ripples.push({ mesh, mat, age: 0, maxAge: 1.6, active: false });
  }
  let nextRippleIdx = 0;
  const spawnRipple = (rx: number, rz: number, scale = 1.0) => {
    const r = ripples[nextRippleIdx];
    nextRippleIdx = (nextRippleIdx + 1) % ripples.length;
    r.active = true;
    r.age = 0;
    r.maxAge = 1.35 + scale * 0.45;
    r.mesh.position.set(rx, VALLEY_WATER_Y + 0.045, rz);
    r.mesh.scale.setScalar(scale * 0.65);
    r.mat.opacity = 0.78;
    r.mesh.visible = true;
  };

  // Bread crumbs tossed into the river when feeding fish
  const crumbs: { mesh: THREE.Mesh; life: number; vx: number; vz: number }[] = [];
  const crumbGeo = new THREE.DodecahedronGeometry(0.09, 0);
  const crumbMat = new THREE.MeshStandardMaterial({ color: '#e6be7e', roughness: 0.9 });
  let feedTargetT: number | null = null;
  let feedActiveTimer = 0;

  // ===== 15. WORKING WOODEN WATERWHEEL (beside East Village Bridge) =====
  const wwAnchor = riverCurve.getPointAt(0.425);
  const wwTan = riverCurve.getTangentAt(0.425);
  const wwNormX = -wwTan.z;
  const wwNormZ = wwTan.x;
  const wwLen = Math.hypot(wwNormX, wwNormZ) || 1;
  const wwX = wwAnchor.x + (wwNormX / wwLen) * (VALLEY_RIVER_HALF_WIDTH + 0.55);
  const wwZ = wwAnchor.z + (wwNormZ / wwLen) * (VALLEY_RIVER_HALF_WIDTH + 0.55);
  const wheelHouse = new THREE.Group();
  wheelHouse.position.set(wwX, terrainHeight(wwX, wwZ), wwZ);
  wheelHouse.rotation.y = Math.atan2(wwTan.x, wwTan.z);
  const millBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.35, 3.0), plasterMat);
  millBody.position.set(1.55, 1.15, 0);
  millBody.castShadow = true;
  millBody.receiveShadow = true;
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.75, 4), makePbrMat(warmRoofGold, 1.1));
  millRoof.rotation.y = Math.PI / 4;
  millRoof.position.set(1.55, 3.1, 0);
  millRoof.castShadow = true;
  wheelHouse.add(millBody, millRoof);
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(-0.08, 0.95, 0);
  const wheelRimGeo = new THREE.TorusGeometry(1.72, 0.14, 8, 22);
  wheelRimGeo.rotateY(Math.PI / 2);
  const wheelRimL = new THREE.Mesh(wheelRimGeo, woodMat);
  wheelRimL.position.x = -0.34;
  const wheelRimR = new THREE.Mesh(wheelRimGeo, woodMat);
  wheelRimR.position.x = 0.34;
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 10), woodMat);
  wheelHub.rotation.z = Math.PI / 2;
  wheelPivot.add(wheelRimL, wheelRimR, wheelHub);
  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2;
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.42), woodMat);
    paddle.position.set(0, Math.sin(a) * 1.74, Math.cos(a) * 1.74);
    paddle.rotation.x = -a;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.35, 0.11), woodMat);
    spoke.rotation.x = a;
    wheelPivot.add(paddle, spoke);
  }
  wheelHouse.add(wheelPivot);
  group.add(wheelHouse);
  colliders.push({ x: wwX + 1.1, z: wwZ, radius: 1.9 });

  // ===== 16. SHALLOW STEPPING-STONE CROSSING (SW River Bend) =====
  const ssPoint = riverCurve.getPointAt(0.79);
  const ssTan = riverCurve.getTangentAt(0.79);
  const ssPerpX = -ssTan.z;
  const ssPerpZ = ssTan.x;
  const ssLen = Math.hypot(ssPerpX, ssPerpZ) || 1;
  const sUx = ssPerpX / ssLen;
  const sUz = ssPerpZ / ssLen;
  const steppingYaw = Math.atan2(sUx, sUz);
  const steppingCount = 7;
  for (let i = 0; i < steppingCount; i++) {
    const frac = (i / (steppingCount - 1)) * 2 - 1;
    const sx = ssPoint.x + sUx * frac * (VALLEY_RIVER_HALF_WIDTH + 0.35);
    const sz = ssPoint.z + sUz * frac * (VALLEY_RIVER_HALF_WIDTH + 0.35);
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78 + (i % 2) * 0.12, 0.9, 0.42, 9),
      rockMat
    );
    stone.position.set(sx + (i % 2 ? 0.18 : -0.18), VALLEY_WATER_Y - 0.04, sz);
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);
  }
  bridgeSurfaces.push(
    createBoxRampSurface(
      'river_stepping_stones',
      'pier',
      ssPoint.x,
      ssPoint.z,
      2.2,
      VALLEY_RIVER_HALF_WIDTH * 2 + 2.6,
      steppingYaw,
      VALLEY_WATER_Y + 0.18,
      VALLEY_WATER_Y + 0.18,
      false
    )
  );

  // ===== 17. WOODEN DIRECTIONAL SIGNPOSTS =====
  const createSignpost = (x: number, z: number, yaw: number, planks: [number, string][]) => {
    const sg = new THREE.Group();
    const gy = terrainHeight(x, z);
    sg.position.set(x, gy, z);
    sg.rotation.y = yaw;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.15, 7), woodMat);
    post.position.y = 1.08;
    post.castShadow = true;
    sg.add(post);
    planks.forEach(([py, hex], idx) => {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.24, 0.07),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78 })
      );
      board.position.set(idx % 2 === 0 ? 0.34 : -0.34, py, 0.1);
      board.rotation.y = idx % 2 === 0 ? 0.14 : -0.18;
      board.castShadow = true;
      sg.add(board);
    });
    group.add(sg);
    colliders.push({ x, z, radius: 0.32 });
  };
  createSignpost(7.2, 5.2, 0.25, [[1.78, '#c88c4e'], [1.46, '#6d9b72']]);
  createSignpost(-10.5, 4.2, -0.4, [[1.76, '#b8764a'], [1.44, '#d9b25a']]);
  createSignpost(20.2, 5.4, 0.8, [[1.8, '#e3966e'], [1.48, '#6c8ab5']]);
  createSignpost(36.5, 9.6, -0.65, [[1.74, '#ff8cb6'], [1.42, '#70b872']]);

  // ===== 18. INTERACTIVE ACTIVITIES: ROWBOAT, BENCH, FEED FISH, FARM HARVEST =====
  const interactables: WorldInteractable[] = [];

  // Docked Wooden Rowboat on the river right south of the East Village Bridge
  const boatDockT = 0.505;
  const boatDockPt = riverCurve.getPointAt(boatDockT);
  const boatDockTan = riverCurve.getTangentAt(boatDockT);
  const rowboatGroup = new THREE.Group();
  const hullMat = makePbrMat(res.woodPbr, 1.1, { color: '#9c6642' });
  const trimBoatMat = new THREE.MeshStandardMaterial({ color: '#d6a46c', roughness: 0.72 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 3.05), hullMat);
  hull.position.y = 0.16;
  hull.castShadow = true;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.92, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.0, 0.9, 0.55);
  bow.position.set(0, 0.18, 1.85);
  const seatMid = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.36), trimBoatMat);
  seatMid.position.set(0, 0.34, 0);
  const oarGeo = new THREE.CylinderGeometry(0.035, 0.04, 1.8, 6);
  const oarL = new THREE.Mesh(oarGeo, trimBoatMat);
  oarL.position.set(-0.78, 0.36, 0.1);
  oarL.rotation.z = Math.PI / 2.2;
  const oarR = oarL.clone();
  oarR.position.x = 0.78;
  oarR.rotation.z = -Math.PI / 2.2;
  rowboatGroup.add(hull, bow, seatMid, oarL, oarR);
  const boatYaw = Math.atan2(boatDockTan.x, boatDockTan.z);
  rowboatGroup.position.set(boatDockPt.x, VALLEY_WATER_Y + 0.04, boatDockPt.z);
  rowboatGroup.rotation.y = boatYaw;
  group.add(rowboatGroup);

  const rowboat: OpenLandRowboat = {
    group: rowboatGroup,
    t: boatDockT,
    dir: 1,
    active: false,
    yaw: boatYaw,
    position: rowboatGroup.position,
    dockPos: boatDockPt.clone(),
  };

  // Rowboat mooring post & interactable on the west bank near the dock
  const dockAnchorX = boatDockPt.x - 4.4;
  const dockAnchorZ = boatDockPt.z + 0.4;
  const moorPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.25, 8), woodMat);
  moorPost.position.set(dockAnchorX, terrainHeight(dockAnchorX, dockAnchorZ) + 0.55, dockAnchorZ);
  group.add(moorPost);
  interactables.push({
    id: 'valley_rowboat',
    label: 'Wooden Rowboat',
    sublabel: 'Press E to glide down the river',
    kind: 'rowboat',
    x: dockAnchorX,
    z: dockAnchorZ,
    radius: 3.1,
    mesh: moorPost,
  });

  // Fish-Feeding Pier Marker just north of East Village Bridge
  const feedPt = riverCurve.getPointAt(0.455);
  const feedX = feedPt.x - 4.55;
  const feedZ = feedPt.z - 0.6;
  const breadBucket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.46, 10), woodMat);
  breadBucket.position.set(feedX, terrainHeight(feedX, feedZ) + 0.24, feedZ);
  breadBucket.castShadow = true;
  group.add(breadBucket);
  interactables.push({
    id: 'valley_feed_fish',
    label: 'Feed River Fish',
    sublabel: 'Press E to toss bread crumbs',
    kind: 'feed_fish',
    x: feedX,
    z: feedZ,
    radius: 2.9,
    mesh: breadBucket,
  });

  // Cozy Village Bench & Picnic Blanket overlooking the Village Green & Kids
  const benchX = 35.8;
  const benchZ = 14.5;
  const benchY = terrainHeight(benchX, benchZ);
  const benchGroup = new THREE.Group();
  benchGroup.position.set(benchX, benchY, benchZ);
  benchGroup.rotation.y = 0.95;
  const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.56), woodMat);
  seatPlank.position.y = 0.48;
  seatPlank.castShadow = true;
  const backPlank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.09), woodMat);
  backPlank.position.set(0, 0.85, -0.25);
  backPlank.rotation.x = -0.14;
  for (const sx of [-0.82, 0.82]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.48), rockMat);
    leg.position.set(sx, 0.24, 0);
    benchGroup.add(leg);
  }
  benchGroup.add(seatPlank, backPlank);
  // Checkered picnic blanket beside bench
  const blanket = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.0),
    new THREE.MeshStandardMaterial({ color: '#e8788f', roughness: 0.95 })
  );
  blanket.rotation.x = -Math.PI / 2;
  blanket.position.set(2.3, 0.04, 0.2);
  benchGroup.add(blanket);
  group.add(benchGroup);
  colliders.push({ x: benchX, z: benchZ, radius: 0.95 });
  const benchSeat = { x: benchX, y: benchY + 0.56, z: benchZ, yaw: 0.95 };
  interactables.push({
    id: 'valley_bench',
    label: 'Cozy Garden Bench',
    sublabel: 'Press E to sit & watch the kids play',
    kind: 'bench',
    x: benchX,
    z: benchZ,
    radius: 2.6,
    mesh: benchGroup,
  });

  // Farm Harvest Basket next to Pumpkin Patch
  const harvX = -36.8;
  const harvZ = 5.4;
  const harvBasket = new THREE.Group();
  harvBasket.position.set(harvX, terrainHeight(harvX, harvZ), harvZ);
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.52, 12), woodMat);
  basket.position.y = 0.26;
  basket.castShadow = true;
  const miniPumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), pumpkinMat);
  miniPumpkin.scale.set(1.15, 0.78, 1.15);
  miniPumpkin.position.set(0, 0.58, 0);
  harvBasket.add(basket, miniPumpkin);
  group.add(harvBasket);
  interactables.push({
    id: 'valley_farm_harvest',
    label: 'Harvest Basket',
    sublabel: 'Press E to gather fresh pumpkins & wheat',
    kind: 'farm_harvest',
    x: harvX,
    z: harvZ,
    radius: 2.8,
    mesh: harvBasket,
  });

  // ===== 19. EVENING FIREFLIES (fade smoothly in at Sunset & Night!) =====
  const FF_COUNT = 68;
  const ffPositions = new Float32Array(FF_COUNT * 3);
  const ffSeeds: { bx: number; by: number; bz: number; ph: number; sp: number }[] = [];
  for (let i = 0; i < FF_COUNT; i++) {
    const a = prand(i * 6.7) * Math.PI * 2;
    const rad = 10 + prand(i * 3.9) * 38;
    const bx = Math.cos(a) * rad;
    const bz = Math.sin(a) * rad;
    const by = terrainHeight(bx, bz) + 0.8 + prand(i * 8.1) * 2.4;
    ffPositions[i * 3] = bx;
    ffPositions[i * 3 + 1] = by;
    ffPositions[i * 3 + 2] = bz;
    ffSeeds.push({ bx, by, bz, ph: prand(i * 4.9) * Math.PI * 2, sp: 0.7 + prand(i * 2.3) * 0.8 });
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const ffMat = new THREE.PointsMaterial({
    color: '#ffe87a',
    size: 0.34,
    transparent: true,
    opacity: palette.isNight ? 0.92 : 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflyPoints = new THREE.Points(ffGeo, ffMat);
  fireflyPoints.visible = !!palette.isNight;
  group.add(fireflyPoints);

  let currentNightFactor = palette.isNight ? 1 : 0;
  const setNightFactor = (factor: number) => {
    currentNightFactor = THREE.MathUtils.clamp(factor, 0, 1);
    const winIntensity = 0.65 + currentNightFactor * 2.1;
    nightWindowMats.forEach((m) => {
      m.emissiveIntensity = winIntensity;
    });
    lanternGlowMats.forEach((m) => {
      m.emissiveIntensity = 0.7 + currentNightFactor * 2.2;
    });
    lanternPointLights.forEach((pl) => {
      pl.intensity = currentNightFactor * 5.2;
    });
    cloudMat.opacity = THREE.MathUtils.lerp(0.88, 0.38, currentNightFactor);
    ffMat.opacity = THREE.MathUtils.clamp((currentNightFactor - 0.15) * 1.15, 0, 0.95);
    fireflyPoints.visible = ffMat.opacity > 0.02;
  };
  setNightFactor(currentNightFactor);

  // Trigger bread-crumb toss & excited fish rush
  const triggerFishFeed = (tx: number, tz: number) => {
    // Snap feed spot onto nearest river curve parameter
    let bestT = 0.455;
    let bestD2 = Infinity;
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const p = riverCurve.getPointAt(t);
      const d2 = (p.x - tx) ** 2 + (p.z - tz) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestT = t;
      }
    }
    const spot = riverCurve.getPointAt(bestT);
    feedTargetT = bestT;
    feedActiveTimer = 7.5;
    spawnRipple(spot.x, spot.z, 1.45);
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(crumbGeo, crumbMat);
      c.position.set(
        spot.x + (Math.random() - 0.5) * 2.2,
        VALLEY_WATER_Y + 0.05,
        spot.z + (Math.random() - 0.5) * 2.2
      );
      group.add(c);
      crumbs.push({
        mesh: c,
        life: 6.5,
        vx: (Math.random() - 0.5) * 0.25,
        vz: (Math.random() - 0.5) * 0.25,
      });
    }
  };

  let ballKickBoost = 0;

  // Disposable dummy plaster fallback isn't needed since res.plasterPbr is passed in
  const _plasterUnused = createPlasterPbrSet;
  void _plasterUnused;

  return {
    group,
    playableRadius: VALLEY_PLAYABLE_RADIUS,
    terrainHeight,
    riverZones,
    bridgeSurfaces,
    colliders,
    interactables,
    riverCurve,
    distToRiver,
    kidsCenter: { x: playX, z: playZ },
    benchSeat,
    rowboat,
    triggerFishFeed,
    setNightFactor,
    tick(dt: number, time: number, playerX: number, playerZ: number, playerWaving: boolean) {
      riverTimeUniform.value = time;
      grassWindUniform.value = time;
      riverFlowClone.offset.y -= dt * 0.85;
      waterfalls.forEach((wf) => wf.update(dt, time));

      // Spin the working wooden waterwheel by the east bridge
      wheelPivot.rotation.x += dt * 0.92;

      // Gentle breeze across trees, river reeds & farm wheat
      swayTrees.forEach((t, i) => {
        t.rotation.z = Math.sin(time * 0.9 + i * 1.3) * 0.014;
      });
      riverReedGroups.forEach((rg, i) => {
        rg.rotation.z = Math.sin(time * 1.65 + i * 0.9) * 0.075;
      });
      farmWheatBlades.forEach((w) => {
        w.rotation.z = Math.sin(time * 1.9) * 0.012;
      });

      // Animate bread crumbs drifting gently downstream
      if (feedActiveTimer > 0) {
        feedActiveTimer = Math.max(0, feedActiveTimer - dt);
        if (feedActiveTimer === 0) feedTargetT = null;
      }
      for (let i = crumbs.length - 1; i >= 0; i--) {
        const cr = crumbs[i];
        cr.life -= dt;
        cr.mesh.position.x += cr.vx * dt;
        cr.mesh.position.z += cr.vz * dt;
        cr.mesh.position.y = VALLEY_WATER_Y + 0.05 + Math.sin(time * 4 + i) * 0.025;
        if (cr.life <= 0) {
          group.remove(cr.mesh);
          crumbs.splice(i, 1);
        }
      }

      // Animate 24 colorful swimming river fish (+ excited rush to feed spot + leap ripples!)
      for (let fi = 0; fi < fishes.length; fi++) {
        const f = fishes[fi];
        if (feedTargetT !== null && fi % 3 === 0) {
          const diff = feedTargetT - f.t;
          if (Math.abs(diff) > 0.018) {
            f.dir = diff > 0 ? 1 : -1;
            f.t += f.dir * f.speed * 3.1 * dt;
          } else if (f.leapTimer > 0.45) {
            f.leapTimer = 0.25 + prand(fi + time) * 0.4;
          }
        } else {
          f.t += f.dir * f.speed * dt;
        }
        if (f.t > 0.94) {
          f.t = 0.94;
          f.dir = -1;
        } else if (f.t < 0.06) {
          f.t = 0.06;
          f.dir = 1;
        }
        riverCurve.getPointAt(f.t, _tmpPt);
        riverCurve.getTangentAt(f.t, _tmpTan);
        const nx = -_tmpTan.z;
        const nz = _tmpTan.x;
        const nl = Math.hypot(nx, nz) || 1;
        const wobble = Math.sin(time * 1.2 + f.phase) * 0.45;
        const fx = _tmpPt.x + (nx / nl) * (f.lateral + wobble);
        const fz = _tmpPt.z + (nz / nl) * (f.lateral + wobble);

        // Occasional joyful surface leap with expanding ripple ring!
        const prevLeap = f.leapTimer;
        f.leapTimer -= dt;
        let leapOffset = 0;
        let pitch = 0;
        if (prevLeap > 0 && f.leapTimer <= 0) {
          spawnRipple(fx, fz, 0.95);
        }
        if (f.leapTimer <= 0 && f.leapTimer > -0.75) {
          const lt = -f.leapTimer / 0.75;
          leapOffset = Math.sin(lt * Math.PI) * 0.65;
          pitch = -Math.cos(lt * Math.PI) * 0.55;
        } else if (f.leapTimer <= -0.75) {
          spawnRipple(fx, fz, 0.78);
          f.leapTimer = 6 + prand(f.phase + time) * 8;
        }

        f.group.position.set(fx, f.baseDepth + leapOffset, fz);
        const headingYaw = Math.atan2(_tmpTan.x * f.dir, _tmpTan.z * f.dir);
        f.group.rotation.set(pitch, headingYaw, 0);
        f.tailPivot.rotation.y = Math.sin(time * (leapOffset > 0.05 ? 16 : 9.5) + f.phase) * 0.48;
      }

      // Animate expanding water ripple rings
      for (const r of ripples) {
        if (!r.active) continue;
        r.age += dt;
        const p = r.age / r.maxAge;
        if (p >= 1) {
          r.active = false;
          r.mesh.visible = false;
        } else {
          r.mesh.scale.setScalar(0.65 + p * 3.1);
          r.mat.opacity = (1 - p) * 0.72;
        }
      }

      // Gentle bobbing for docked wooden rowboat
      if (!rowboat.active) {
        rowboat.group.position.y = VALLEY_WATER_Y + 0.04 + Math.sin(time * 2.1) * 0.045;
        rowboat.group.rotation.z = Math.sin(time * 1.4) * 0.03;
      }

      // Animate grazing sheep & cows in the farm pasture
      for (const an of farmAnimals) {
        an.angle += an.speed * dt;
        const ax = an.homeX + Math.cos(an.angle) * an.radius;
        const az = an.homeZ + Math.sin(an.angle) * an.radius;
        an.group.position.set(ax, terrainHeight(ax, az), az);
        const vx = -Math.sin(an.angle) * Math.sign(an.speed);
        const vz = Math.cos(an.angle) * Math.sign(an.speed);
        an.group.rotation.y = Math.atan2(vx, vz);
        const walkPhase = time * 4.5 + an.grazePhase;
        an.legs.forEach((leg, li) => {
          leg.rotation.x = Math.sin(walkPhase + (li % 2 ? Math.PI : 0)) * 0.16;
        });
        // Periodically lower head to nibble grass
        const grazeCycle = Math.sin(time * 0.65 + an.grazePhase);
        an.headPivot.rotation.x = grazeCycle > 0.25 ? 0.45 + Math.sin(time * 5.0) * 0.08 : 0.04;
      }

      // Animate butterflies & bees in lively figure-8 paths
      for (const cr of critters) {
        const t = time * cr.speed + cr.phase;
        const x = cr.cx + Math.sin(t) * cr.rx;
        const z = cr.cz + Math.sin(t * 2) * cr.rz * 0.65;
        const y = cr.cy + Math.sin(t * 2.4) * 0.35;
        cr.group.position.set(x, y, z);
        const vx = Math.cos(t) * cr.rx;
        const vz = Math.cos(t * 2) * 2 * cr.rz * 0.65;
        cr.group.rotation.y = Math.atan2(vx, vz);
        const flap = Math.sin(time * (cr.isBee ? 38 : 16) + cr.phase) * 0.75;
        cr.wingL.rotation.z = flap;
        cr.wingR.rotation.z = -flap;
      }

      // Animate evening fireflies floating softly
      if (fireflyPoints.visible) {
        const pos = ffGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < FF_COUNT; i++) {
          const s = ffSeeds[i];
          pos.setXYZ(
            i,
            s.bx + Math.sin(time * s.sp + s.ph) * 0.9,
            s.by + Math.cos(time * s.sp * 1.3 + s.ph) * 0.55,
            s.bz + Math.cos(time * s.sp * 0.8 + s.ph) * 0.9
          );
        }
        pos.needsUpdate = true;
      }

      // Animate 18 soaring valley birds circling above river, farms, village & mountains
      for (const b of birds) {
        b.angle += b.speed * dt;
        const bx = b.centerX + Math.cos(b.angle) * b.radius;
        const bz = b.centerZ + Math.sin(b.angle) * b.radius;
        const by = b.altitude + Math.sin(time * 0.75 + b.phase) * 1.8;
        b.group.position.set(bx, by, bz);
        // Tangent heading along circle
        const vx = -Math.sin(b.angle);
        const vz = Math.cos(b.angle);
        b.group.rotation.set(0, Math.atan2(vx, vz), 0.24);
        // Alternate gentle flap bursts with soaring glide
        const glideCycle = Math.sin(time * 0.9 + b.phase);
        const flap = glideCycle > -0.15 ? Math.sin(time * b.flapFreq + b.phase) * 0.58 : 0.12;
        b.wingL.rotation.z = flap;
        b.wingR.rotation.z = -flap;
      }

      // Village hut rising chimney smoke puffs
      for (const sp of hutSmokePuffs) {
        const cyc = (time * 0.42 + sp.offset) % 1.8;
        sp.mesh.position.set(
          sp.origin.x + cyc * 0.75 + Math.sin(time * 1.3 + sp.offset) * 0.22,
          sp.origin.y + cyc * 2.5,
          sp.origin.z + cyc * 0.35
        );
        sp.mesh.scale.setScalar(0.55 + cyc * 0.85);
      }

      // Kids playing tag in a joyful circle!
      const playerNearKids = Math.hypot(playerX - playX, playerZ - playZ) < 10.5;
      tagKids.forEach((tk) => {
        const ang = time * 1.05 + tk.offset;
        const kx = playX + Math.cos(ang) * 3.8;
        const kz = playZ + Math.sin(ang) * 2.9;
        tk.rig.group.position.set(kx, terrainHeight(kx, kz), kz);
        const yaw = Math.atan2(-Math.sin(ang), Math.cos(ang));
        tk.rig.group.rotation.y = yaw;
        tk.rig.animate(time + tk.offset, 4.2, playerNearKids && playerWaving);
      });

      // 2 kids playing catch (+ Jeetu can kick the ball higher by running close!)
      const ballPhase = (Math.sin(time * 1.9) + 1) * 0.5;
      const distToBall = Math.hypot(playerX - ball.position.x, playerZ - ball.position.z);
      if (distToBall < 1.95 && ballKickBoost < 0.4) {
        ballKickBoost = 2.6;
      }
      ballKickBoost = Math.max(0, ballKickBoost - dt * 2.1);
      const bArc = Math.sin(ballPhase * Math.PI) * (2.15 + ballKickBoost);
      ball.position.lerpVectors(catchKidA.group.position, catchKidB.group.position, ballPhase);
      ball.position.y += 0.95 + bArc;
      catchKidA.animate(time, 0, playerNearKids && playerWaving, ballPhase < 0.14 ? 0.18 : 0);
      catchKidB.animate(time + 1.2, 0, playerNearKids && playerWaving, ballPhase > 0.86 ? 0.18 : 0);

      // Kid flying a bobbing diamond kite in the breeze
      kiteGroup.position.set(
        kx - 4.2 + Math.sin(time * 1.1) * 1.1,
        kgy + 7.4 + Math.sin(time * 1.8) * 0.65,
        kz - 2.4 + Math.cos(time * 0.9) * 0.8
      );
      kiteGroup.rotation.z = Math.sin(time * 2.4) * 0.18;
      kiteTail.rotation.z = Math.sin(time * 4.8) * 0.25;
      const strPos = stringGeo.attributes.position as THREE.BufferAttribute;
      strPos.setXYZ(0, kx + 0.16, kgy + 1.02, kz);
      strPos.setXYZ(1, kiteGroup.position.x, kiteGroup.position.y - 0.1, kiteGroup.position.z);
      strPos.needsUpdate = true;
      kiteKid.animate(time + 0.5, 0, true);

      // Drift sky clouds peacefully across horizon
      clouds.rotation.y += dt * 0.0045;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

// Keep unused helper export imported cleanly for future stair extensions
export { createBoxRampSurface };
