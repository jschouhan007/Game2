import * as THREE from 'three';
import { WORLDS } from '../data/worlds';
import { ColliderCircle, InteractableKind, SaveData, WorldId } from '../types/game';
import { createFriendlyNpc } from './characters';
import {
  createBirthdayCake22,
  createBlossomTree,
  createCarousel,
  createCrystalCluster,
  createFairytaleCastle,
  createFerrisWheel,
  createFlowerArch,
  createLanternPost,
  createMarketStall,
  createMochiCottage,
  createObservatoryLibrary,
  createPineTree,
  createStarMesh,
  createTreasureChest,
  createWindmill,
  SharedPropAssets,
} from './props';
import {
  createBarkPbrSet,
  createBlossomSprayTexture,
  createCobblePbrSet,
  createGrassTuftTexture,
  createMeadowPbrSet,
  createPineBoughTexture,
  createPlasterPbrSet,
  createRockPbrSet,
  createRoofShinglePbrSet,
  createSkyGradientTexture,
  createWaterFlowTexture,
  createWaterNormalTexture,
  createWildflowerTexture,
  createWoodPbrSet,
  PbrTextureSet,
} from './textures';
import {
  createAnimatedPond,
  createDetailedHeartFountain,
  createWaterfallCascade,
  WaterfallSystem,
} from './waterSystem';
import { buildMemoryMeadowsScene } from './memoryMeadowsBuilder';
import {
  createBoxRampSurface,
  createEmptyPhysics,
  WorldPhysics,
} from './physics';
import { buildOpenValleyLand, BuiltOpenLand } from './openLandBuilder';
import { buildWelcomeGardenSlice } from './welcomeGardenBuilder';

export interface WorldInteractable {
  id: string;
  label: string;
  sublabel?: string;
  kind: InteractableKind;
  x: number;
  z: number;
  radius: number;
  mesh: THREE.Object3D;
  collected?: boolean;
  meta?: Record<string, string | number>;
}

export interface BuiltWorld {
  root: THREE.Group;
  colliders: ColliderCircle[];
  interactables: WorldInteractable[];
  islandRadius: number;
  skyMesh: THREE.Mesh;
  physics: WorldPhysics;
  valley?: BuiltOpenLand;
  tick: (dt: number, time: number, save: SaveData, playerX?: number, playerZ?: number, playerWaving?: boolean) => void;
  dispose: () => void;
}

function makeCollectibleOrb(colorHex: string, kind: 'dew' | 'petal' | 'token' | 'clue' | 'firefly'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.45,
    roughness: 0.1,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  let geo: THREE.BufferGeometry;
  if (kind === 'dew') {
    const profile = [
      new THREE.Vector2(0.01, -0.32),
      new THREE.Vector2(0.24, -0.2),
      new THREE.Vector2(0.27, 0.0),
      new THREE.Vector2(0.16, 0.22),
      new THREE.Vector2(0.01, 0.42),
    ];
    geo = new THREE.LatheGeometry(profile, 18);
  } else if (kind === 'petal') {
    geo = new THREE.OctahedronGeometry(0.32, 1);
  } else if (kind === 'token') {
    geo = new THREE.CylinderGeometry(0.28, 0.28, 0.11, 14);
  } else if (kind === 'clue') {
    geo = new THREE.BoxGeometry(0.42, 0.52, 0.12);
  } else {
    geo = new THREE.SphereGeometry(0.18, 12, 12);
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.92;
  if (kind === 'petal') mesh.scale.set(1.25, 0.72, 0.45);
  if (kind === 'token') mesh.rotation.x = Math.PI / 2;
  g.add(mesh);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.58, 22),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.065;
  g.add(halo);
  return g;
}

// Sculpted mossy boulder using vertex-displaced icosahedron + stratified rock PBR set
function createMossyBoulder(rockPbr: PbrTextureSet, scale = 1.0, seed = 1): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(0.85, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const wobble = 1 + Math.sin(vx * 3.1 + seed) * 0.14 + Math.cos(vz * 2.7 + seed * 1.7) * 0.12;
    pos.setXYZ(i, vx * wobble, vy * wobble * 0.66, vz * wobble);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    normalMap: rockPbr.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: rockPbr.roughnessMap,
    roughness: 1.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(scale);
  mesh.position.y = 0.34 * scale;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeFloatingIslandBase(
  radius: number,
  meadowPbr: PbrTextureSet,
  rockPbr: PbrTextureSet,
  cobblePbr: PbrTextureSet,
  woodPbr: PbrTextureSet,
  waterFlowTex: THREE.Texture,
  cloudColor: string
): {
  group: THREE.Group;
  clouds: THREE.Group;
  waterfalls: WaterfallSystem[];
  wisteria: THREE.Mesh[];
} {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    map: meadowPbr.map,
    normalMap: meadowPbr.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: meadowPbr.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    normalMap: rockPbr.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: rockPbr.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
  });
  const bridgeMat = new THREE.MeshStandardMaterial({
    map: cobblePbr.map,
    normalMap: cobblePbr.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: cobblePbr.roughnessMap,
    roughness: 1.0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPbr.map,
    normalMap: woodPbr.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: woodPbr.roughnessMap,
    roughness: 1.0,
  });

  // Main grassy top slab with beveled overhanging moss rim collar
  const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.97, 1.42, 48), topMat);
  top.position.y = -0.71;
  top.receiveShadow = true;
  g.add(top);

  const mossRim = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.12, 0.36, 10, 48), topMat);
  mossRim.rotation.x = Math.PI / 2;
  mossRim.position.y = -0.22;
  mossRim.receiveShadow = true;
  g.add(mossRim);

  // Rocky underside tapering cone + jagged hanging crags
  const under = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.96, radius * 0.65, 22), rockMat);
  under.rotation.x = Math.PI;
  under.position.y = -1.4 - (radius * 0.65) / 2;
  g.add(under);

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const dist = radius * (0.56 + (i % 3) * 0.12);
    const crag = new THREE.Mesh(
      new THREE.ConeGeometry(3.2 + (i % 2) * 1.4, 7.2 + (i % 3) * 3.5, 8),
      rockMat
    );
    crag.rotation.x = Math.PI;
    crag.position.set(Math.cos(a) * dist, -4.5 - (i % 2) * 2.1, Math.sin(a) * dist);
    g.add(crag);
  }

  // Dual-layer animated waterfall cascades with tumbling droplets & plunge mist
  const waterfalls: WaterfallSystem[] = [];
  for (const angle of [0.95, -0.85, Math.PI - 0.35]) {
    const wf = createWaterfallCascade(3.1, 19.4, waterFlowTex);
    wf.group.position.set(Math.cos(angle) * (radius - 0.08), -9.6, Math.sin(angle) * (radius - 0.08));
    wf.group.lookAt(0, -9.6, 0);
    g.add(wf.group);
    waterfalls.push(wf);
  }

  // Hanging lush wisteria / ivy vines draping around the floating cliff rim
  const wisteria: THREE.Mesh[] = [];
  const wisteriaColors = ['#b478ff', '#d699ff', '#5fa86e', '#ff9ec7'];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.12;
    const len = 1.6 + (i % 3) * 1.15;
    const vine = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, len, 7),
      new THREE.MeshStandardMaterial({ color: wisteriaColors[i % wisteriaColors.length], roughness: 0.78 })
    );
    vine.rotation.x = Math.PI;
    vine.position.set(Math.cos(a) * (radius + 0.18), -len / 2 - 0.15, Math.sin(a) * (radius + 0.18));
    g.add(vine);
    wisteria.push(vine);
  }

  // Connected split-rail wooden fence hugging the terrace edge (leaving north bridge open!)
  const fenceCount = 24;
  const fencePosts: { x: number; z: number; skipped: boolean }[] = [];
  for (let i = 0; i < fenceCount; i++) {
    const a = (i / fenceCount) * Math.PI * 2;
    const skipped = Math.sin(a) < -0.82;
    const fx = Math.cos(a) * (radius - 0.58);
    const fz = Math.sin(a) * (radius - 0.58);
    fencePosts.push({ x: fx, z: fz, skipped });
    if (skipped) continue;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.02, 8), woodMat);
    post.position.set(fx, 0.5, fz);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 6), woodMat);
    cap.position.set(fx, 1.03, fz);
    g.add(post, cap);
  }
  for (let i = 0; i < fenceCount; i++) {
    const p1 = fencePosts[i];
    const p2 = fencePosts[(i + 1) % fenceCount];
    if (p1.skipped || p2.skipped) continue;
    const dx = p2.x - p1.x;
    const dz = p2.z - p1.z;
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(dx, dz);
    for (const ry of [0.42, 0.78]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, len), woodMat);
      rail.position.set((p1.x + p2.x) * 0.5, ry, (p1.z + p2.z) * 0.5);
      rail.rotation.y = ang;
      rail.castShadow = true;
      g.add(rail);
    }
  }

  // Detailed cobblestone arched sky-bridges stretching toward distant islets
  const addSkyBridge = (angle: number) => {
    const bg = new THREE.Group();
    bg.rotation.y = angle;
    const span = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.48, 21), bridgeMat);
    span.position.set(0, 0.4, -(radius + 9.5));
    span.rotation.x = 0.075;
    bg.add(span);
    const archUnder = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.72, 10, 24, Math.PI), rockMat);
    archUnder.rotation.y = Math.PI / 2;
    archUnder.position.set(0, -4.6, -(radius + 9.5));
    bg.add(archUnder);
    for (const sx of [-1.55, 1.55]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 21), bridgeMat);
      rail.position.set(sx, 1.0, -(radius + 9.5));
      rail.rotation.x = 0.075;
      bg.add(rail);
    }
    for (const zOff of [radius + 3.5, radius + 12.2]) {
      for (const sx of [-1.55, 1.55]) {
        const lamp = createLanternPost('#ffd87a');
        lamp.scale.setScalar(0.75);
        lamp.position.set(sx, 0.65, -zOff);
        bg.add(lamp);
      }
    }
    g.add(bg);
  };
  addSkyBridge(0);
  addSkyBridge(Math.PI * 0.52);
  addSkyBridge(-Math.PI * 0.52);

  // Distant floating islets using stratified rock PBR
  const capMat = new THREE.MeshStandardMaterial({ color: '#78b87a', roughness: 0.85 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.25;
    const d = radius + 25 + (i % 3) * 11;
    const h = -4 + (i % 3) * 6.5;
    const ig = new THREE.Group();
    ig.position.set(Math.cos(a) * d, h, Math.sin(a) * d);
    const ir = 4.5 + (i % 3) * 2.4;
    const base = new THREE.Mesh(new THREE.ConeGeometry(ir, ir * 1.48, 8), rockMat);
    base.rotation.x = Math.PI;
    base.position.y = -ir * 0.74;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(ir, ir * 0.95, 1.05, 12), capMat);
    cap.position.y = 0.2;
    ig.add(base, cap);
    const miniTree = new THREE.Mesh(
      new THREE.IcosahedronGeometry(ir * 0.34, 1),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#ff96c8' : '#7ac982', roughness: 0.8 })
    );
    miniTree.position.set(0, ir * 0.58, 0);
    ig.add(miniTree);
    g.add(ig);
  }

  // Sea of drifting fluffy layered clouds below
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: cloudColor, roughness: 0.94, metalness: 0.0 });
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    const d = 14 + (i % 4) * 15 + ((i * 7) % 10);
    const cg = new THREE.Group();
    cg.position.set(Math.cos(a) * d, -14.5 - (i % 3) * 4.2, Math.sin(a) * d);
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(3.8 + (j % 2) * 1.5, 1), cloudMat);
      puff.scale.set(1.42, 0.52, 1.2);
      puff.position.set((j - 1) * 3.4, (j % 2) * 0.8, 0);
      cg.add(puff);
    }
    clouds.add(cg);
  }
  g.add(clouds);

  return { group: g, clouds, waterfalls, wisteria };
}

// Lush instanced grass tufts (crossed curved painted cards) + stem-and-petal wildflowers!
function addLushFloraGroundCover(
  parent: THREE.Group,
  radius: number,
  grassTex: THREE.CanvasTexture,
  flowerTex: THREE.CanvasTexture,
  flowerColors: string[],
  excludeCenterR = 5.4
): { swayUniform: { value: number } } {
  const swayUniform = { value: 0 };

  // Build crossed-plane grass tuft geometry so it looks full from EVERY camera angle
  const p1 = new THREE.PlaneGeometry(0.68, 0.58, 1, 2);
  p1.translate(0, 0.29, 0);
  const p2 = p1.clone();
  p2.rotateY(Math.PI / 2);

  const mergeCardPair = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => {
    const posA = a.attributes.position.array as Float32Array;
    const posB = b.attributes.position.array as Float32Array;
    const uvA = a.attributes.uv.array as Float32Array;
    const uvB = b.attributes.uv.array as Float32Array;
    const normA = a.attributes.normal.array as Float32Array;
    const normB = b.attributes.normal.array as Float32Array;
    const idxA = a.index!.array;
    const idxB = b.index!.array;
    const out = new THREE.BufferGeometry();
    const pos = new Float32Array(posA.length + posB.length);
    pos.set(posA, 0);
    pos.set(posB, posA.length);
    const uv = new Float32Array(uvA.length + uvB.length);
    uv.set(uvA, 0);
    uv.set(uvB, uvA.length);
    const norm = new Float32Array(normA.length + normB.length);
    norm.set(normA, 0);
    norm.set(normB, normA.length);
    const vertOff = posA.length / 3;
    const idx = new Uint16Array(idxA.length + idxB.length);
    idx.set(idxA, 0);
    for (let i = 0; i < idxB.length; i++) idx[idxA.length + i] = idxB[i] + vertOff;
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    a.dispose();
    b.dispose();
    return out;
  };

  const tuftGeo = mergeCardPair(p1, p2);
  const attachWindVertexShader = (mat: THREE.MeshStandardMaterial, amp: number) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = swayUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           #ifdef USE_INSTANCING
           vec4 instW = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
           float gust = sin(uWindTime * 1.9 + instW.x * 0.45 + instW.z * 0.32) * ${amp.toFixed(3)};
           transformed.x += gust * uv.y * uv.y;
           #endif`
        );
    };
  };

  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  attachWindVertexShader(grassMat, 0.14);

  const GRASS_COUNT = 220;
  const grassInst = new THREE.InstancedMesh(tuftGeo, grassMat, GRASS_COUNT);
  grassInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < GRASS_COUNT; i++) {
    const a = ((i * 2.39996) % (Math.PI * 2));
    const r = excludeCenterR + Math.sqrt((i + 0.5) / GRASS_COUNT) * (radius - excludeCenterR - 1.3);
    const gx = Math.cos(a) * r;
    const gz = Math.sin(a) * r;
    dummy.position.set(gx, 0.0, gz);
    dummy.rotation.set(0, i * 1.17, 0);
    const s = 0.72 + ((i * 17) % 10) * 0.065;
    dummy.scale.set(s, s * (0.85 + ((i * 7) % 5) * 0.09), s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    col.set('#d8f0d8').lerp(new THREE.Color('#ffffff'), ((i * 13) % 10) / 10);
    grassInst.setColorAt(i, col);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  parent.add(grassInst);

  // Painted wildflower cluster cards (per-instance pastel petal tinting!)
  const f1 = new THREE.PlaneGeometry(0.64, 0.62, 1, 2);
  f1.translate(0, 0.31, 0);
  const f2 = f1.clone();
  f2.rotateY(Math.PI / 2);
  const flowerGeo = mergeCardPair(f1, f2);
  const flowerMat = new THREE.MeshStandardMaterial({
    map: flowerTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.7,
  });
  attachWindVertexShader(flowerMat, 0.11);

  const FLOWER_COUNT = 160;
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWER_COUNT);
  for (let i = 0; i < FLOWER_COUNT; i++) {
    const a = ((i * 2.39996 + 1.1) % (Math.PI * 2));
    const r = excludeCenterR + Math.sqrt((i + 0.3) / FLOWER_COUNT) * (radius - excludeCenterR - 1.5);
    dummy.position.set(Math.cos(a) * r, 0.0, Math.sin(a) * r);
    dummy.rotation.set(0, i * 0.91, 0);
    const s = 0.75 + ((i * 23) % 10) * 0.06;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
    col.set(flowerColors[i % flowerColors.length]);
    flowerInst.setColorAt(i, col);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  flowerInst.computeBoundingSphere();
  parent.add(flowerInst);

  return { swayUniform };
}

function addAmbientParticles(parent: THREE.Group, count: number, radius: number, colorHex: string, size = 0.24): THREE.Points {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = Math.sqrt((i + 0.5) / count) * radius * 1.05;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 0.8 + ((i * 19) % 100) * 0.11;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: colorHex, size, transparent: true, opacity: 0.85, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  parent.add(pts);
  return pts;
}

function addStonePlaza(parent: THREE.Group, cobblePbr: PbrTextureSet, radius: number, y = 0.03) {
  const mat = new THREE.MeshStandardMaterial({
    map: cobblePbr.map,
    normalMap: cobblePbr.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: cobblePbr.roughnessMap,
    roughness: 1.0,
  });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -1;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.06, 40), mat);
  disc.position.y = y;
  disc.receiveShadow = true;
  parent.add(disc);
}

function addSteppingPath(parent: THREE.Group, cobblePbr: PbrTextureSet, from: [number, number], to: [number, number], steps = 7) {
  const mat = new THREE.MeshStandardMaterial({
    map: cobblePbr.map,
    normalMap: cobblePbr.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: cobblePbr.roughnessMap,
    roughness: 1.0,
  });
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = THREE.MathUtils.lerp(from[0], to[0], t);
    const z = THREE.MathUtils.lerp(from[1], to[1], t);
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.09, 14), mat);
    stone.position.set(x, 0.04, z);
    stone.receiveShadow = true;
    parent.add(stone);
  }
}

export function buildWorldScene(
  worldId: WorldId,
  save: SaveData,
  shadowTex: THREE.Texture,
  anisotropy: number
): BuiltWorld {
  if (worldId === 'welcome_garden') {
    return buildWelcomeGardenSlice(save, anisotropy, shadowTex);
  }
  if (worldId === 'memory_meadows') {
    return buildMemoryMeadowsScene(save, shadowTex, anisotropy);
  }
  const cfg = WORLDS[worldId];
  const root = new THREE.Group();
  const colliders: ColliderCircle[] = [];
  const interactables: WorldInteractable[] = [];
  const disposables: { dispose: () => void }[] = [];

  // Sky dome matched to biome
  const skyTex = createSkyGradientTexture(cfg.skyTop, cfg.skyBottom, cfg.isNight);
  disposables.push(skyTex);
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(260, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  root.add(skyMesh);

  // Full per-biome seamless PBR texture registry
  const grassPalette: Record<WorldId, [string, string, string, string, string, string]> = {
    welcome_garden: ['#69b36e', '#9ad984', '#4a8a52', '#8c7a7c', '#fff4fc', '#ff9ec8'],
    memory_meadows: ['#cbb657', '#ebd878', '#8ead52', '#8f7d6e', '#fff5eb', '#ffd166'],
    heartwood_forest: ['#395875', '#5d6ca6', '#263d54', '#574e70', '#a99ed6', '#d89eff'],
    giggle_village: ['#7cc486', '#aae0a6', '#5c9c68', '#8e7c8a', '#ffeef7', '#ff92bd'],
    starlight_library: ['#4c4b85', '#736eb2', '#373463', '#59507a', '#b6aee6', '#a8c2ff'],
    treasure_cavern: ['#414068', '#5e568a', '#2e2a4d', '#4d4169', '#8a7cc4', '#b88cff'],
    birthday_kingdom: ['#74bc82', '#a8dfa8', '#599668', '#948394', '#fff0f7', '#ff9cd0'],
  };
  const [gBase, gLight, gDark, rockHex, cloudHex, accentBloom] = grassPalette[worldId];

  const meadowPbr = createMeadowPbrSet(gBase, gLight, gDark, accentBloom, anisotropy, worldId.length * 13);
  const cobblePbr = createCobblePbrSet(anisotropy, cfg.isNight ? '#b9b2c8' : '#e2d4c8');
  const rockPbr = createRockPbrSet(rockHex, anisotropy);
  const barkPbr = createBarkPbrSet(cfg.isNight ? '#4d3b4d' : '#6c4736', anisotropy);
  const woodPbr = createWoodPbrSet('#82523c', anisotropy);
  const plasterPbr = createPlasterPbrSet('#fff5ea', anisotropy, false);
  const marblePbr = createPlasterPbrSet('#f5edf4', anisotropy, true);
  const roofPinkPbr = createRoofShinglePbrSet('#d94d8c', '#f584b4', anisotropy);
  const roofRedPbr = createRoofShinglePbrSet('#b84f4b', '#db7a65', anisotropy);
  const waterNormalTex = createWaterNormalTexture(anisotropy);
  const waterFlowTex = createWaterFlowTexture(anisotropy);

  const blossomPinkTex = createBlossomSprayTexture('#ff8ec6', anisotropy);
  const blossomPurpleTex = createBlossomSprayTexture('#c47aff', anisotropy);
  const pineBoughTex = createPineBoughTexture(cfg.isNight ? '#396b59' : '#407c55', anisotropy);
  const grassTuftTex = createGrassTuftTexture(gDark, gLight, anisotropy);
  const wildflowerTex = createWildflowerTexture(anisotropy);

  const sharedAssets: SharedPropAssets = {
    barkPbr,
    woodPbr,
    plasterPbr,
    marblePbr,
    roofPinkPbr,
    roofRedPbr,
    cobblePbr,
    blossomPinkTex,
    blossomPurpleTex,
    pineBoughTex,
    dispose() {
      barkPbr.dispose();
      woodPbr.dispose();
      plasterPbr.dispose();
      marblePbr.dispose();
      roofPinkPbr.dispose();
      roofRedPbr.dispose();
      cobblePbr.dispose();
      blossomPinkTex.dispose();
      blossomPurpleTex.dispose();
      pineBoughTex.dispose();
    },
  };
  disposables.push(meadowPbr, rockPbr, waterNormalTex, waterFlowTex, grassTuftTex, wildflowerTex, sharedAssets);

  const valley = buildOpenValleyLand(
    {
      meadowMain: gBase,
      meadowWarm: gLight,
      meadowCool: gDark,
      riverBankSand: cfg.isNight ? '#6d6d82' : '#d9c49d',
      pathEarth: cfg.isNight ? '#5c5870' : '#c6aa84',
      rockColor: rockHex,
      snowColor: cfg.isNight ? '#c8d0eb' : '#f4f6ff',
      riverColor: cfg.isNight ? '#3c6ea8' : '#45b2e0',
      riverEmissive: cfg.isNight ? '#1b3d6e' : '#146aa3',
      cloudTint: cloudHex,
      flowerColors: [accentBloom, '#ffd166', '#d8b4ff', '#ffffff'],
      blossomHex: accentBloom,
      pineHex: cfg.isNight ? '#325a52' : '#3f7c54',
      isNight: cfg.isNight,
    },
    {
      meadowPbr,
      rockPbr,
      cobblePbr,
      woodPbr,
      barkPbr,
      plasterPbr,
      roofPinkPbr,
      roofRedPbr,
      waterNormalTex,
      waterFlowTex,
      blossomTex: blossomPinkTex,
      pineBoughTex,
      grassTuftTex,
      wildflowerTex,
      shadowTex,
      anisotropy,
    }
  );
  root.add(valley.group);
  colliders.push(...valley.colliders);
  disposables.push(valley);

  // Ambient floating particles (petals / fireflies / starlight)
  const particleColor = worldId === 'heartwood_forest' ? '#ffd5f7'
    : worldId === 'starlight_library' ? '#ffe89c'
    : worldId === 'treasure_cavern' ? '#c99eff'
    : '#ffb8da';
  const ambientPts = addAmbientParticles(root, 140, 28, particleColor, worldId === 'heartwood_forest' ? 0.34 : 0.25);

  const physics: WorldPhysics = createEmptyPhysics();
  physics.terrainHeight = valley.terrainHeight;
  physics.riverZones = valley.riverZones;
  physics.surfaces.push(...valley.bridgeSurfaces);
  const tickHandlers: Array<(dt: number, time: number, save: SaveData) => void> = [];
  const swayTrees: THREE.Group[] = [];
  const swayWheat: THREE.Group[] = [];
  let floraWindUniform: { value: number } | null = null;

  const registerCollectible = (
    id: string,
    label: string,
    kind: InteractableKind,
    orbKind: 'dew' | 'petal' | 'token' | 'clue' | 'firefly',
    colorHex: string,
    x: number,
    z: number,
    meta?: Record<string, string | number>,
    sublabel?: string
  ) => {
    const already = !!save.collectedItems[id];
    const mesh = makeCollectibleOrb(colorHex, orbKind);
    mesh.position.set(x, 0, z);
    mesh.visible = !already;
    root.add(mesh);
    interactables.push({ id, label, sublabel, kind, x, z, radius: 2.35, mesh, collected: already, meta });
  };

  const addTravelGate = (x: number, z: number, label: string, targetWorld: WorldId) => {
    const arch = createFlowerArch(WORLDS[targetWorld].accentHex, barkPbr, targetWorld === 'heartwood_forest' || targetWorld === 'starlight_library' ? blossomPurpleTex : blossomPinkTex);
    arch.position.set(x, 0, z);
    root.add(arch);
    interactables.push({
      id: `portal_${targetWorld}`,
      label,
      sublabel: WORLDS[targetWorld].name,
      kind: 'portal',
      x,
      z,
      radius: 3.1,
      mesh: arch,
      meta: { targetWorld },
    });
  };

  // Scatter sculpted mossy boulders around island perimeter for natural grounding
  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2 + 0.45;
    if (Math.sin(a) < -0.78) continue;
    const dist = cfg.islandRadius - 2.9 - (b % 2) * 1.4;
    const boulder = createMossyBoulder(rockPbr, 0.72 + (b % 3) * 0.34, b * 3.1);
    boulder.position.set(Math.cos(a) * dist, 0.3 * (0.72 + (b % 3) * 0.34), Math.sin(a) * dist);
    root.add(boulder);
  }

  // ===== BUILD EACH REALM (welcome_garden & memory_meadows use dedicated builders) =====
  if (worldId === 'heartwood_forest') {
    addStonePlaza(root, cobblePbr, 5.2);
    addSteppingPath(root, cobblePbr, [0, 17], [0, 3], 7);

    const heartTree = createBlossomTree('#ff82c4', 2.2, barkPbr, blossomPinkTex);
    heartTree.position.set(0, 0, -4.5);
    root.add(heartTree);
    swayTrees.push(heartTree);
    const heartGlow = createStarMesh('#ffcf78', 1.12);
    heartGlow.position.set(0, 2.2, -3.1);
    root.add(heartGlow);
    colliders.push({ x: 0, z: -4.5, radius: 2.3 });
    interactables.push({
      id: 'hf_root_puzzle',
      label: 'Heartwood Root Shrine',
      sublabel: 'Align the Root Pattern',
      kind: 'root_puzzle',
      x: 0,
      z: -1.8,
      radius: 3.6,
      mesh: heartGlow,
    });

    const pond = createAnimatedPond(5.2, '#54b8ff', '#1e69b5', waterNormalTex, rockPbr);
    pond.group.position.set(-9.8, 0, 3.5);
    root.add(pond.group);
    physics.waterZones.push({ cx: -9.8, cz: 3.5, radius: 4.55, waterY: 0.1 });

    const deerGlow = new THREE.Group();
    const deerMat = new THREE.MeshBasicMaterial({ color: '#d9f4ff', transparent: true, opacity: 0.82 });
    const dBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.15, 8, 12), deerMat);
    dBody.rotation.z = Math.PI / 2;
    dBody.position.y = 1.25;
    const dNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 10), deerMat);
    dNeck.position.set(0.62, 1.75, 0);
    dNeck.rotation.z = -0.35;
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), deerMat);
    dHead.position.set(0.84, 2.2, 0);
    deerGlow.add(dBody, dNeck, dHead);
    deerGlow.position.set(-9.8, 0, 3.5);
    root.add(deerGlow);

    const pondCrystalA = createCrystalCluster('#b26bff', 0.72);
    pondCrystalA.position.set(-14.6, 0, 2.2);
    const pondCrystalB = createCrystalCluster('#7fd8ff', 0.65);
    pondCrystalB.position.set(-5.8, 0, 7.6);
    root.add(pondCrystalA, pondCrystalB);

    for (let i = 0; i < 21; i++) {
      const pNum = i + 2;
      const ring = i < 9 ? 9.2 : 15.8;
      const a = (i < 9 ? i / 9 : (i - 9) / 12) * Math.PI * 2 + (i < 9 ? 0.25 : 0.08);
      registerCollectible(`petal_${pNum}`, `Memory Petal #${pNum}`, 'petal', 'petal', i % 2 === 0 ? '#ff99dd' : '#c6a2ff', Math.cos(a) * ring, Math.sin(a) * ring, { petalNum: pNum }, `Reason #${pNum}`);
    }

    registerCollectible('hf_fireflies', 'Free the Fireflies', 'firefly', 'firefly', '#ffe878', -13.5, 9.5, undefined, 'Side Quest');
    registerCollectible('hf_secret_grove', 'Hidden Root Grove Note', 'secret_note', 'clue', '#c9a6ff', 0, -10.5, undefined, 'Secret');

    for (const [lx, lz] of [[-5, 6], [5, 6], [-6.5, -9], [6.5, -9], [10.5, 2]]) {
      const l = createLanternPost('#e5a3ff');
      l.position.set(lx, 0, lz);
      root.add(l);
    }
    for (const [tx, tz] of [[-16, -6], [16, -8], [-15, 11], [15, 10], [11, -15]]) {
      const t = createBlossomTree('#f58ac4', 1.18, barkPbr, blossomPinkTex);
      t.position.set(tx, 0, tz);
      root.add(t);
      swayTrees.push(t);
      colliders.push({ x: tx, z: tz, radius: 1.0 });
    }

    floraWindUniform = addLushFloraGroundCover(root, cfg.islandRadius, grassTuftTex, wildflowerTex, ['#d48aff', '#ff99d4', '#86d9ff', '#ffe28a']).swayUniform;
    addTravelGate(0, -19.5, 'Travel to Giggle Village', 'giggle_village');

    tickHandlers.push((dt, time) => {
      heartGlow.rotation.y += dt * 0.9;
      heartGlow.position.y = 2.2 + Math.sin(time * 2.0) * 0.12;
      deerGlow.position.y = Math.sin(time * 1.4) * 0.14;
      deerGlow.rotation.y = Math.sin(time * 0.45) * 0.35;
      pond.update(dt, time);
    });
  } else if (worldId === 'giggle_village') {
    addStonePlaza(root, cobblePbr, 9.8);
    addSteppingPath(root, cobblePbr, [0, 15], [0, 6], 5);

    const ferris = createFerrisWheel();
    ferris.group.position.set(-10.5, 0, -8.5);
    ferris.group.rotation.y = 0.52;
    root.add(ferris.group);
    colliders.push({ x: -10.5, z: -8.5, radius: 3.4 });

    const carousel = createCarousel();
    carousel.group.position.set(8.8, 0, -6.8);
    root.add(carousel.group);
    colliders.push({ x: 8.8, z: -6.8, radius: 3.6 });

    const flagColors = ['#ff85b3', '#ffd166', '#9d8eff', '#7fd4ff', '#8be3b5'];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.62, 4),
        new THREE.MeshBasicMaterial({ color: flagColors[i % flagColors.length] })
      );
      flag.rotation.x = Math.PI;
      flag.position.set(THREE.MathUtils.lerp(-8.2, 6.8, t), 6.2 - Math.sin(t * Math.PI) * 1.15, THREE.MathUtils.lerp(-6.2, -5.8, t));
      root.add(flag);
    }

    const stallQuiz = createMarketStall('#ff78a8', woodPbr);
    stallQuiz.position.set(-9.5, 0, 5.2);
    stallQuiz.rotation.y = 0.9;
    root.add(stallQuiz);
    colliders.push({ x: -9.5, z: 5.2, radius: 2.0 });
    interactables.push({
      id: 'gv_quiz_stand',
      label: 'Friendship Quiz Booth',
      sublabel: 'Play 8 fun questions',
      kind: 'quiz_stand',
      x: -7.5,
      z: 6.2,
      radius: 3.3,
      mesh: stallQuiz,
    });

    const stallBalloon = createMarketStall('#8b78ff', woodPbr);
    stallBalloon.position.set(9.5, 0, 5.2);
    stallBalloon.rotation.y = -0.9;
    root.add(stallBalloon);
    colliders.push({ x: 9.5, z: 5.2, radius: 2.0 });
    interactables.push({
      id: 'gv_balloon_booth',
      label: 'Balloon Pop Carnival',
      sublabel: 'Relaxed, no timer!',
      kind: 'balloon_booth',
      x: 7.5,
      z: 6.2,
      radius: 3.3,
      mesh: stallBalloon,
    });

    const npcConfigs: [string, string, string, string, string, number, number, string][] = [
      ['gv_npc_1', 'Village Host', '#ff8cb5', '#ffd166', '#ecc09f', 0, -1.8, 'village_host'],
      ['gv_npc_2', 'Café Barista', '#7eb896', '#fff2e6', '#d8a684', -4.2, -5.8, 'cafe_barista'],
      ['gv_npc_3', 'Carnival Clown', '#a78bfa', '#ff7aa8', '#f4cdb2', 4.0, -2.5, 'carnival_pal'],
    ];
    npcConfigs.forEach(([id, label, coat, hat, skin, x, z, key]) => {
      const npc = createFriendlyNpc(coat, hat, skin, shadowTex);
      npc.position.set(x, 0, z);
      root.add(npc);
      colliders.push({ x, z, radius: 0.9 });
      interactables.push({ id, label, kind: 'npc', x, z, radius: 2.8, mesh: npc, meta: { npcKey: key } });
    });

    registerCollectible('gv_secret_rooftop', 'Hidden Snack Note', 'secret_note', 'clue', '#ffd166', -13.5, 3.2, undefined, 'Secret');

    for (const [lx, lz] of [[-4, 10], [4, 10], [-6, -2], [6, -2]]) {
      const l = createLanternPost('#ffcf6b');
      l.position.set(lx, 0, lz);
      root.add(l);
    }
    for (const [tx, tz] of [[-15.5, -1], [15.5, -1], [0, -14.5]]) {
      const t = createBlossomTree('#ff94c8', 1.15, barkPbr, blossomPinkTex);
      t.position.set(tx, 0, tz);
      root.add(t);
      swayTrees.push(t);
      colliders.push({ x: tx, z: tz, radius: 1.0 });
    }

    floraWindUniform = addLushFloraGroundCover(root, cfg.islandRadius, grassTuftTex, wildflowerTex, ['#ff8cb5', '#ffe17d', '#a98eff', '#9ce6b8'], 10.2).swayUniform;
    addTravelGate(0, -18, 'Travel to Starlight Library', 'starlight_library');

    tickHandlers.push((dt, time) => {
      ferris.wheel.rotation.z += dt * 0.25;
      ferris.gondolas.forEach((gondola) => {
        gondola.rotation.z = -ferris.wheel.rotation.z;
      });
      carousel.platform.rotation.y += dt * 0.45;
      carousel.horses.forEach((h, i) => {
        h.position.y = 1.2 + Math.sin(time * 2.8 + i * 1.05) * 0.24;
      });
    });
  } else if (worldId === 'starlight_library') {
    addStonePlaza(root, cobblePbr, 9.0);
    addSteppingPath(root, cobblePbr, [0, 15], [0, 6], 5);

    const obs = createObservatoryLibrary(marblePbr);
    obs.group.position.set(0, 0, -6.5);
    root.add(obs.group);
    colliders.push({ x: 0, z: -6.5, radius: 5.5 });

    const teleDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.6, 0.55, 22),
      new THREE.MeshStandardMaterial({ map: marblePbr.map, normalMap: marblePbr.normalMap, roughness: 0.6 })
    );
    teleDeck.position.set(11.5, 0.28, 3.5);
    root.add(teleDeck);
    const scope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 3.1, 14),
      new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.85, roughness: 0.2 })
    );
    scope.position.set(11.5, 2.2, 3.5);
    scope.rotation.z = -0.65;
    scope.rotation.y = 0.4;
    root.add(scope);
    interactables.push({
      id: 'sl_constellation',
      label: 'Star Telescope',
      sublabel: 'Constellation Puzzle',
      kind: 'constellation',
      x: 11.5,
      z: 3.5,
      radius: 3.6,
      mesh: scope,
    });

    const floatingBooks: THREE.Mesh[] = [];
    const bookColors = ['#ff85b3', '#9db5ff', '#ffd166', '#b88aff', '#8be3b5'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.16, 0.85),
        new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.5 })
      );
      b.position.set(Math.cos(a) * 8.2, 2.8 + (i % 3) * 0.65, -2.5 + Math.sin(a) * 8.2);
      root.add(b);
      floatingBooks.push(b);
    }

    const lib = createFriendlyNpc('#5c63a8', '#ffd166', '#f2cfb5', shadowTex);
    lib.position.set(0, 0, 1.5);
    root.add(lib);
    colliders.push({ x: 0, z: 1.5, radius: 0.9 });
    interactables.push({
      id: 'sl_npc_librarian',
      label: 'Talk to Librarian',
      kind: 'npc',
      x: 0,
      z: 1.5,
      radius: 2.9,
      mesh: lib,
      meta: { npcKey: 'librarian' },
    });

    registerCollectible('sl_book_puzzle', 'Floating Book Order', 'book_puzzle', 'clue', '#a5c0ff', -9.2, 3.8, undefined, 'Puzzle 1');
    registerCollectible('sl_clue_phrase', 'Secret Letter Lock', 'clue_phrase', 'clue', '#ffd166', -5.2, 8.2, undefined, 'Puzzle 3');
    registerCollectible('sl_secret_nook', 'False Bookshelf Note', 'secret_note', 'clue', '#e2b8ff', -12.5, -6.5, undefined, 'Secret');

    for (const [lx, lz] of [[-5, 6], [5, 6], [-8, -2], [8, -2]]) {
      const l = createLanternPost('#b7d2ff');
      l.position.set(lx, 0, lz);
      root.add(l);
    }

    floraWindUniform = addLushFloraGroundCover(root, cfg.islandRadius, grassTuftTex, wildflowerTex, ['#a5b9ff', '#d5a6ff', '#ffe29c'], 9.4).swayUniform;
    addTravelGate(0, -18.5, 'Travel to Treasure Cavern', 'treasure_cavern');

    tickHandlers.push((dt, time) => {
      obs.armillary.rotation.y += dt * 0.48;
      obs.armillary.rotation.x += dt * 0.16;
      floatingBooks.forEach((b, i) => {
        b.position.y = 2.8 + Math.sin(time * 1.4 + i) * 0.42;
        b.rotation.y += dt * 0.4;
      });
    });
  } else if (worldId === 'treasure_cavern') {
    addStonePlaza(root, cobblePbr, 6.5);
    addSteppingPath(root, cobblePbr, [0, 16], [0, 2], 6);

    const backRock = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 2.35, 16, 28, Math.PI),
      new THREE.MeshStandardMaterial({ map: rockPbr.map, normalMap: rockPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: rockPbr.roughnessMap, roughness: 1.0 })
    );
    backRock.position.set(0, 0.2, -9.5);
    backRock.castShadow = true;
    root.add(backRock);

    const mineWood = new THREE.MeshStandardMaterial({ map: woodPbr.map, normalMap: woodPbr.normalMap, roughnessMap: woodPbr.roughnessMap, roughness: 1.0 });
    for (const sx of [-2.3, 2.3]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.4, 0.42), mineWood);
      beam.position.set(sx, 2.2, -8.9);
      root.add(beam);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.46, 0.46), mineWood);
    lintel.position.set(0, 4.3, -8.9);
    root.add(lintel);

    const cavePool = createAnimatedPond(4.4, '#58c9ff', '#238ad6', waterNormalTex, rockPbr);
    cavePool.group.position.set(0, 0, 1.8);
    root.add(cavePool.group);

    const crystalSpots: [number, number, string, number][] = [
      [-9.5, -8.2, '#b26bff', 1.45],
      [9.5, -8.2, '#9a78ff', 1.35],
      [-13.5, 4.2, '#75d8ff', 1.05],
      [13.5, 5.2, '#d478ff', 1.15],
      [0, -14.2, '#9c6bff', 1.55],
    ];
    crystalSpots.forEach(([x, z, c, s]) => {
      const cr = createCrystalCluster(c, s);
      cr.position.set(x, 0, z);
      root.add(cr);
      colliders.push({ x, z, radius: 1.5 * s });
    });

    const vaultChest = createTreasureChest(woodPbr);
    vaultChest.position.set(0, 0, -7.8);
    root.add(vaultChest);
    colliders.push({ x: 0, z: -7.8, radius: 1.4 });
    interactables.push({
      id: 'tc_crystal_puzzle',
      label: 'Crystal Vault Mechanism',
      sublabel: 'Align the Mirror Crystals',
      kind: 'crystal_puzzle',
      x: 0,
      z: -6.2,
      radius: 3.4,
      mesh: vaultChest,
    });

    const scratchChest = createTreasureChest(woodPbr);
    scratchChest.position.set(-10.2, 0, 8.8);
    scratchChest.scale.setScalar(0.85);
    root.add(scratchChest);
    interactables.push({
      id: 'tc_scratch_chest',
      label: 'Keepsake Chest',
      sublabel: 'Scratch-to-Reveal Card',
      kind: 'scratch_chest',
      x: -10.2,
      z: 8.8,
      radius: 3.1,
      mesh: scratchChest,
    });

    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.15;
      const r = i % 2 === 0 ? 12.8 : 7.8;
      registerCollectible(`token_${i}`, `Secret Token #${i}`, 'secret_token', 'token', '#ffd166', Math.cos(a) * r, Math.sin(a) * r + 1.0, { tokenNum: i }, `${i} / 12`);
    }

    registerCollectible('tc_clue_1', 'Clue Fragment', 'clue_fragment', 'clue', '#7fdfff', -5.2, 1.5, undefined, '1 / 3');
    registerCollectible('tc_clue_2', 'Clue Fragment', 'clue_fragment', 'clue', '#7fdfff', 5.2, 1.5, undefined, '2 / 3');
    registerCollectible('tc_clue_3', 'Clue Fragment', 'clue_fragment', 'clue', '#7fdfff', 8.5, -3.5, undefined, '3 / 3');
    registerCollectible('tc_secret_alcove', 'Hidden Alcove Note', 'secret_note', 'clue', '#e6a8ff', -14.2, -3.2, undefined, 'Secret');

    for (const [lx, lz] of [[-4, -6], [4, -6], [-3, 9], [3, 9]]) {
      const l = createLanternPost('#ffb866');
      l.position.set(lx, 0, lz);
      root.add(l);
    }
    for (const [px, pz] of [[-15, 0], [15, -2], [11, 13]]) {
      const p = createPineTree('#3f6b58', 1.18, barkPbr, pineBoughTex);
      p.position.set(px, 0, pz);
      root.add(p);
      swayTrees.push(p);
      colliders.push({ x: px, z: pz, radius: 1.0 });
    }

    floraWindUniform = addLushFloraGroundCover(root, cfg.islandRadius, grassTuftTex, wildflowerTex, ['#b699ff', '#7fd8ff', '#e0a8ff'], 7.2).swayUniform;
    addTravelGate(0, -19.5, 'Enter Birthday Kingdom', 'birthday_kingdom');

    tickHandlers.push((dt, time) => {
      cavePool.update(dt, time);
    });
  } else {
    // ===== BIRTHDAY KINGDOM (FINALE REALM) =====
    addStonePlaza(root, cobblePbr, 10.5);
    addSteppingPath(root, cobblePbr, [0, 17], [0, 4], 6);

    const castle = createFairytaleCastle(plasterPbr, roofPinkPbr);
    castle.group.position.set(0, 0, -11.5);
    root.add(castle.group);
    colliders.push({ x: 0, z: -11.5, radius: 5.8 });

    const starColors = ['#f28bb2', '#f5b951', '#d58cff', '#ff8ea1', '#a5b9ff', '#b87dff'];
    const courtGroup = new THREE.Group();
    const courtStars: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const sx = Math.cos(a) * 6.5;
      const sz = Math.sin(a) * 6.5 + 1.5;
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.58, 1.1, 14),
        new THREE.MeshStandardMaterial({ map: marblePbr.map, normalMap: marblePbr.normalMap, roughness: 0.52 })
      );
      ped.position.set(sx, 0.55, sz);
      courtGroup.add(ped);
      const st = createStarMesh(starColors[i], 0.68);
      st.position.set(sx, 1.85, sz);
      courtGroup.add(st);
      courtStars.push(st);
    }
    root.add(courtGroup);

    const cake = createBirthdayCake22();
    cake.group.position.set(0, 0, 1.5);
    root.add(cake.group);
    colliders.push({ x: 0, z: 1.5, radius: 3.1 });
    interactables.push({
      id: 'bk_cake_plaza',
      label: 'Birthday Cake & 22 Candles',
      sublabel: 'Open the Grand Finale!',
      kind: 'cake_plaza',
      x: 0,
      z: 1.5,
      radius: 4.8,
      mesh: cake.group,
    });

    const guardian = createFriendlyNpc('#e56da6', '#ffd166', '#f2cfb5', shadowTex);
    guardian.position.set(-4.5, 0, 8.2);
    guardian.rotation.y = 0.5;
    root.add(guardian);
    colliders.push({ x: -4.5, z: 8.2, radius: 0.9 });
    interactables.push({
      id: 'bk_npc_guardian',
      label: 'Talk to Castle Guardian',
      kind: 'npc',
      x: -4.5,
      z: 8.2,
      radius: 2.9,
      mesh: guardian,
      meta: { npcKey: 'castle_guardian' },
    });

    const fwStand = createLanternPost('#ffd166');
    fwStand.position.set(9.8, 0, 8.5);
    root.add(fwStand);
    interactables.push({
      id: 'bk_fireworks',
      label: 'Fireworks Balcony',
      sublabel: 'Launch celebration sparks!',
      kind: 'fireworks_balcony',
      x: 9.8,
      z: 8.5,
      radius: 3.0,
      mesh: fwStand,
    });

    for (const [tx, tz] of [[-13.5, -5.5], [13.5, -5.5], [-14.2, 6.5], [14.2, 6.5]]) {
      const t = createBlossomTree('#ff8ec6', 1.38, barkPbr, blossomPinkTex);
      t.position.set(tx, 0, tz);
      root.add(t);
      swayTrees.push(t);
      colliders.push({ x: tx, z: tz, radius: 1.15 });
    }

    const sunburst = new THREE.Mesh(
      new THREE.CircleGeometry(15.5, 40),
      new THREE.MeshBasicMaterial({ color: '#ffe59c', transparent: true, opacity: 0.36, fog: false })
    );
    sunburst.position.set(0, 10.5, -24);
    root.add(sunburst);

    const stairMat = new THREE.MeshStandardMaterial({ map: marblePbr.map, normalMap: marblePbr.normalMap, roughness: 0.62 });
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.25, 0.9), stairMat);
      step.position.set(0, s * 0.2, -3.5 - s * 0.85);
      step.receiveShadow = true;
      root.add(step);
    }
    physics.surfaces.push(
      createBoxRampSurface('bk_grand_stairs', 'stairs', 0, -5.2, 5.8, 4.3, 0, 0.95, 0.12)
    );

    floraWindUniform = addLushFloraGroundCover(root, cfg.islandRadius, grassTuftTex, wildflowerTex, ['#ff99cc', '#ffd166', '#d8b4ff', '#fff5fa'], 10.8).swayUniform;

    tickHandlers.push((dt, time, s) => {
      sunburst.scale.setScalar(1 + Math.sin(time * 0.9) * 0.04);
      castle.flags.forEach((f, idx) => {
        f.rotation.y = Math.sin(time * 4.2 + idx * 0.9) * 0.24;
      });
      courtStars.forEach((st, idx) => {
        st.rotation.y += dt * 1.1;
        st.position.y = 1.85 + Math.sin(time * 2.2 + idx) * 0.14;
        st.visible = s.heartStars.length > idx;
      });
      cake.flames.forEach((flame, idx) => {
        flame.visible = idx < s.litCandles;
        if (flame.visible) {
          flame.scale.set(
            0.9 + Math.sin(time * 10 + idx) * 0.12,
            0.88 + Math.sin(time * 12 + idx * 1.7) * 0.22,
            0.9 + Math.cos(time * 10 + idx) * 0.12
          );
        }
      });
    });
  }

  interactables.push(...valley.interactables);

  return {
    root,
    colliders,
    interactables,
    islandRadius: valley.playableRadius,
    skyMesh,
    physics,
    valley,
    tick(dt: number, time: number, currentSave: SaveData, playerX = 0, playerZ = 0, playerWaving = false) {
      waterFlowTex.offset.y += dt * 0.92;
      if (floraWindUniform) floraWindUniform.value = time;

      valley.tick(dt, time, playerX, playerZ, playerWaving);

      // Gentle botanical breeze sway
      swayTrees.forEach((t, i) => {
        t.rotation.z = Math.sin(time * 1.05 + i * 1.3) * 0.02;
        t.rotation.x = Math.cos(time * 0.85 + i * 0.9) * 0.011;
      });
      swayWheat.forEach((w, i) => {
        w.rotation.z = Math.sin(time * 2.2 + i * 0.52) * 0.14;
      });

      const posAttr = ambientPts.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i);
        let x = posAttr.getX(i);
        y += Math.sin(time * 0.8 + i) * dt * 0.45 - (cfg.isNight ? -0.15 : 0.35) * dt;
        x += Math.cos(time * 0.5 + i * 0.7) * dt * 0.18;
        if (y < 0.4) y = 11.5;
        if (y > 12.2) y = 0.8;
        posAttr.setY(i, y);
        posAttr.setX(i, x);
      }
      posAttr.needsUpdate = true;

      interactables.forEach((it, i) => {
        if (['dew_drop', 'petal', 'memory_fragment', 'secret_token', 'clue_fragment', 'firefly', 'secret_note'].includes(it.kind)) {
          it.mesh.visible = !currentSave.collectedItems[it.id];
          if (it.mesh.visible && it.mesh.children[0]) {
            it.mesh.children[0].position.y = 0.92 + Math.sin(time * 2.6 + i) * 0.16;
            it.mesh.children[0].rotation.y += dt * 1.5;
          }
        }
      });

      tickHandlers.forEach((fn) => fn(dt, time, currentSave));
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    },
  };
}
