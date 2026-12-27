import * as THREE from 'three';
import { WORLDS } from '../data/worlds';
import { ColliderCircle, InteractableKind, SaveData, WorldId } from '../types/game';
import { createFriendlyNpc } from './characters';
import { placeQuaterniusVillageModels } from './externalAssets';
import {
  createBoxRampSurface,
  createCylinderPlatformSurface,
  createEmptyPhysics,
  createRotatedBridgeSurface,
} from './physics';
import { createFlowerArch, createStarMesh, createWindmill } from './props';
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
import { WaterfallSystem } from './waterSystem';
import { buildOpenValleyLand } from './openLandBuilder';
import type { BuiltWorld, WorldInteractable } from './worldBuilders';

// Deterministic PRNG for repeatable, organic art-directed placement (zero uniform grids)
function prand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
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

function createCurvedCardGeo(w: number, h: number, arch = 0.28): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(w, h, 3, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, -arch * ((x / (w * 0.5)) ** 2 + (y / (h * 0.5)) ** 2) * 0.45);
  }
  geo.computeVertexNormals();
  return geo;
}

// World-space macro variation shader to eliminate visible tiling patchwork on large meadow surfaces
function attachMacroTerrainBlend(
  mat: THREE.MeshStandardMaterial,
  warmTint: THREE.Color,
  coolMossTint: THREE.Color,
  edgeSoilTint: THREE.Color,
  islandRadius: number
) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWarmTint = { value: warmTint };
    shader.uniforms.uCoolTint = { value: coolMossTint };
    shader.uniforms.uEdgeTint = { value: edgeSoilTint };
    shader.uniforms.uIslandR = { value: islandRadius };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vTerrainWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uWarmTint;
         uniform vec3 uCoolTint;
         uniform vec3 uEdgeTint;
         uniform float uIslandR;
         varying vec3 vTerrainWorldPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float n1 = sin(vTerrainWorldPos.x * 0.14 + vTerrainWorldPos.z * 0.11) * 0.5 + 0.5;
         float n2 = cos(vTerrainWorldPos.x * 0.27 - vTerrainWorldPos.z * 0.23) * 0.5 + 0.5;
         float macro = clamp(n1 * 0.6 + n2 * 0.4, 0.0, 1.0);
         vec3 meadowVar = mix(uCoolTint, uWarmTint, macro);
         float rEdge = length(vTerrainWorldPos.xz) / max(1.0, uIslandR);
         float soilMask = smoothstep(0.76, 1.01, rEdge);
         // Subtle damp mossy darkening near pond basin at (-10.5, 5.5)
         float dPond = length(vTerrainWorldPos.xz - vec2(-10.5, 5.5));
         float pondRim = 1.0 - smoothstep(3.6, 6.2, dPond);
         vec3 blended = mix(meadowVar, uEdgeTint, soilMask * 0.68);
         blended = mix(blended, uCoolTint * 0.78, pondRim * 0.55);
         diffuseColor.rgb *= blended;`
      );
  };
}

interface SharedIslandMats {
  heroGrassMat: THREE.MeshStandardMaterial;
  isletGrassMat: THREE.MeshStandardMaterial;
  graniteMat: THREE.MeshStandardMaterial;
  basaltMat: THREE.MeshStandardMaterial;
  rootMat: THREE.MeshStandardMaterial;
  vineMat: THREE.MeshStandardMaterial;
}

// ===== PRIORITY 1: NATURAL ROCKY FANTASY FLOATING ISLAND (ZERO stacked wood/cylinders!) =====
function createNaturalRockyIsland(
  radius: number,
  cliffHeight: number,
  mats: SharedIslandMats,
  seed = 1,
  isHero = true
): { group: THREE.Group; vines: THREE.Mesh[] } {
  const g = new THREE.Group();
  const vines: THREE.Mesh[] = [];

  const grassMat = isHero ? mats.heroGrassMat : mats.isletGrassMat;
  const graniteMat = mats.graniteMat;
  const basaltMat = mats.basaltMat;
  const rootMat = mats.rootMat;

  // Multi-lobed organic turf plateau: dead-flat playable interior (r < 0.74*radius),
  // gently rolling meadow rim & overhanging moss-turf lip that drapes over the stone face
  const topSegs = isHero ? 72 : 36;
  const topGeo = new THREE.CylinderGeometry(radius, radius * 0.91, 1.65, topSegs, isHero ? 6 : 3);
  const tPos = topGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const ang = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const rNorm = r / radius;
    const lobe =
      1 +
      Math.sin(ang * 3 + seed * 1.1) * 0.075 +
      Math.cos(ang * 5 - seed * 0.7) * 0.048 +
      Math.sin(ang * 9 + seed * 2.3) * 0.022;
    const rimRoll =
      y > 0 && rNorm > 0.78
        ? Math.sin(ang * 7 + seed) * 0.16 * ((rNorm - 0.78) / 0.22)
        : 0;
    const overhangDrop =
      y < 0 && rNorm > 0.72
        ? -0.35 + Math.sin(ang * 10 + seed * 1.9) * 0.34 + Math.cos(ang * 17 - seed) * 0.14
        : 0;
    tPos.setXYZ(i, x * lobe, y + rimRoll + overhangDrop, z * lobe);
  }
  topGeo.computeVertexNormals();
  const topMesh = new THREE.Mesh(topGeo, grassMat);
  topMesh.position.y = -0.825;
  topMesh.receiveShadow = true;
  topMesh.castShadow = isHero;
  g.add(topMesh);

  // Layered rocky cliff collar ledges hugging directly underneath the turf overhang
  const ledgeGeo = new THREE.DodecahedronGeometry(1.18, 1);
  const lPos = ledgeGeo.attributes.position as THREE.BufferAttribute;
  for (let v = 0; v < lPos.count; v++) {
    const vx = lPos.getX(v);
    const vy = lPos.getY(v);
    const vz = lPos.getZ(v);
    const k = 0.76 + prand(v * 5.3 + seed * 2.9) * 0.42;
    lPos.setXYZ(v, vx * k, vy * (vy > 0 ? 0.58 : 1.25), vz * k);
  }
  ledgeGeo.computeVertexNormals();
  const ledgeCount = isHero ? 34 : 14;
  const ledgeInst = new THREE.InstancedMesh(ledgeGeo, basaltMat, ledgeCount);
  ledgeInst.receiveShadow = isHero;
  ledgeInst.castShadow = isHero;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ledgeCount; i++) {
    const a = (i / ledgeCount) * Math.PI * 2 + prand(i * 3.1 + seed) * 0.18;
    const lobe =
      1 +
      Math.sin(a * 3 + seed * 1.1) * 0.075 +
      Math.cos(a * 5 - seed * 0.7) * 0.048 +
      Math.sin(a * 9 + seed * 2.3) * 0.022;
    const rr = radius * lobe * (0.87 + prand(i * 4.7 + seed) * 0.1);
    dummy.position.set(Math.cos(a) * rr, -1.45 - prand(i + seed) * 1.05, Math.sin(a) * rr);
    dummy.scale.set(
      (isHero ? 1.8 : 1.2) + prand(i * 2.7 + seed) * 1.15,
      (isHero ? 0.95 : 0.75) + prand(i * 5.1) * 0.8,
      (isHero ? 1.45 : 1.0) + prand(i * 3.9) * 0.72
    );
    dummy.rotation.set((prand(i * 9) - 0.5) * 0.36, -a + prand(i * 6) * 0.55, (prand(i * 7) - 0.5) * 0.34);
    dummy.updateMatrix();
    ledgeInst.setMatrixAt(i, dummy.matrix);
  }
  ledgeInst.instanceMatrix.needsUpdate = true;
  ledgeInst.computeBoundingSphere();
  g.add(ledgeInst);

  // Stratified sculpted main rocky underside (multi-band horizontal geological erosion + vertical crags!)
  const radSegs = isHero ? 38 : 20;
  const hSegs = isHero ? 14 : 8;
  const coreGeo = new THREE.CylinderGeometry(radius * 0.89, radius * 0.09, cliffHeight, radSegs, hSegs);
  const cPos = coreGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const ang = Math.atan2(z, x);
    const t = (y + cliffHeight * 0.5) / cliffHeight; // 0 bottom tip -> 1 upper rim
    const strata = 1 + Math.sin(y * 1.25 + seed * 1.7) * 0.085 + Math.cos(y * 2.9 - seed) * 0.04;
    const flute = 0.8 + Math.sin(ang * 7 + y * 0.38 + seed) * 0.16 + Math.cos(ang * 4 - y * 0.25) * 0.11;
    const lobe = 1 + Math.sin(ang * 3 + seed * 1.1) * 0.072;
    const bulge = t > 0.72 ? 1.0 : 0.88 + Math.sin(t * Math.PI) * 0.18;
    const tipSkew = (1 - t) * 0.85 * Math.sin(seed * 2.1);
    cPos.setXYZ(
      i,
      x * strata * flute * lobe * bulge + tipSkew,
      y,
      z * strata * flute * lobe * bulge + (1 - t) * 0.6 * Math.cos(seed * 1.4)
    );
  }
  coreGeo.computeVertexNormals();
  const coreMesh = new THREE.Mesh(coreGeo, graniteMat);
  coreMesh.position.y = -1.52 - cliffHeight * 0.5;
  coreMesh.castShadow = isHero;
  coreMesh.receiveShadow = isHero;
  g.add(coreMesh);

  // Secondary jutting fractured stone buttresses & weathered rock protrusions
  const spireCount = isHero ? 22 : 9;
  for (let i = 0; i < spireCount; i++) {
    const a = (i / spireCount) * Math.PI * 2 + prand(i + seed * 4.1) * 0.3;
    const lobe = 1 + Math.sin(a * 3 + seed * 1.1) * 0.075;
    const r = radius * lobe * (0.54 + prand(i * 11 + seed) * 0.33);
    const h = cliffHeight * (0.42 + prand(i * 17 + seed) * 0.58);
    const w = (isHero ? 1.85 : 1.1) + prand(i * 23 + seed) * (isHero ? 2.1 : 1.2);
    const sGeo = new THREE.CylinderGeometry(w * 0.9, w * 0.15, h, 7, 5);
    const sPos = sGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < sPos.count; v++) {
      const vx = sPos.getX(v);
      const vy = sPos.getY(v);
      const vz = sPos.getZ(v);
      const k = 0.74 + prand(v * 3.7 + i * 7.3 + seed) * 0.44;
      const strataK = 1 + Math.sin(vy * 1.6 + i) * 0.08;
      sPos.setXYZ(v, vx * k * strataK, vy, vz * k * strataK);
    }
    sGeo.computeVertexNormals();
    const spire = new THREE.Mesh(sGeo, i % 2 === 0 ? graniteMat : basaltMat);
    spire.position.set(Math.cos(a) * r, -1.55 - h * 0.44, Math.sin(a) * r);
    spire.rotation.set((prand(i * 5) - 0.5) * 0.16, a, (prand(i * 8) - 0.5) * 0.16);
    g.add(spire);
  }

  // Hanging exposed tree roots curving out of the eroded stone rim
  if (isHero) {
    for (let r = 0; r < 14; r++) {
      const a = (r / 14) * Math.PI * 2 + prand(r * 2.3 + seed) * 0.25;
      const lobe = 1 + Math.sin(a * 3 + seed * 1.1) * 0.075;
      const edgeR = radius * lobe * 0.94;
      const drop = 2.6 + prand(r * 7.1 + seed) * 3.2;
      const sx = Math.cos(a) * edgeR;
      const sz = Math.sin(a) * edgeR;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.97, -0.8, sz * 0.97),
        new THREE.Vector3(sx * 1.04, -0.8 - drop * 0.45, sz * 1.04),
        new THREE.Vector3(
          sx * (0.98 + prand(r * 3.3) * 0.08),
          -0.8 - drop,
          sz * (0.98 + prand(r * 3.3) * 0.08)
        ),
      ]);
      const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.14 + prand(r) * 0.08, 6, false), rootMat);
      g.add(rootMesh);
    }
  }

  // Draping alpha-cutout mossy vine curtains spilling down the rock wall (shared vineMat)
  const vineCardGeo = createCurvedCardGeo(1.75, 2.85, 0.26);
  const vineCount = isHero ? 20 : 6;
  for (let i = 0; i < vineCount; i++) {
    const a = (i / vineCount) * Math.PI * 2 + prand(i * 4.1 + seed) * 0.2;
    const lobe = 1 + Math.sin(a * 3 + seed * 1.1) * 0.075;
    const rr = radius * lobe * 0.98;
    const v = new THREE.Mesh(vineCardGeo, mats.vineMat);
    v.position.set(Math.cos(a) * rr, -1.65 - prand(i * 6.3) * 1.1, Math.sin(a) * rr);
    v.scale.set(0.85 + prand(i * 2.1) * 0.55, 0.78 + prand(i * 5.5) * 0.65, 1);
    v.lookAt(Math.cos(a) * (rr + 8), v.position.y, Math.sin(a) * (rr + 8));
    g.add(v);
    vines.push(v);
  }

  return { group: g, vines };
}

// ===== PRIORITY 2: DETAILED MEMORY BLOSSOM TREE (Natural gnarled trunk, multi-order boughs, LOD canopy cards) =====
function createDetailedMemoryTree(
  barkPbr: PbrTextureSet,
  purpleSprayTex: THREE.CanvasTexture,
  pinkSprayTex: THREE.CanvasTexture,
  scale = 1.0,
  seed = 1,
  isDistantLod = false
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = makePbrMat(barkPbr, 1.5, { color: '#7a5c49', metalness: 0.0 });

  // Buttressed gnarled roots gripping the stone plaza edge
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * Math.PI * 2 + prand(r + seed) * 0.24;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.24, 0.92, Math.sin(a) * 0.24),
      new THREE.Vector3(Math.cos(a) * 0.85, 0.36, Math.sin(a) * 0.85),
      new THREE.Vector3(Math.cos(a) * 1.55, -0.04, Math.sin(a) * 1.55),
    ]);
    const rm = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.175, 9, false), trunkMat);
    rm.castShadow = true;
    rm.receiveShadow = true;
    g.add(rm);
  }

  // Sculpted twisted trunk
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(0.18, 1.25, 0.08),
    new THREE.Vector3(-0.14, 2.55, -0.1),
    new THREE.Vector3(0.08, 3.85, 0.06),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 22, 0.38, 14, false), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 7 sweeping primary boughs + 14 secondary branches for natural airy silhouette
  const anchors: THREE.Vector3[] = [];
  for (let b = 0; b < 7; b++) {
    const a = (b / 7) * Math.PI * 2 + prand(b * 3.1 + seed) * 0.32;
    const startY = 2.55 + (b % 3) * 0.42;
    const spread = 2.25 + prand(b * 5.7 + seed) * 1.05;
    const mid = new THREE.Vector3(Math.cos(a) * spread * 0.56, startY + 0.95, Math.sin(a) * spread * 0.56);
    const tip = new THREE.Vector3(Math.cos(a) * spread, startY + 1.58 + prand(b * 7.1) * 0.65, Math.sin(a) * spread);
    const bMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, startY, 0), mid, tip]), 12, 0.145, 9, false),
      trunkMat
    );
    bMesh.castShadow = true;
    g.add(bMesh);
    anchors.push(mid.clone().add(new THREE.Vector3(0, 0.48, 0)), tip);

    for (const side of [-1, 1]) {
      const sa = a + side * (0.48 + prand(b * 2.1 + side) * 0.25);
      const st = new THREE.Vector3(
        mid.x + Math.cos(sa) * (1.05 + prand(b * 4.3 + side) * 0.4),
        mid.y + 0.72 + prand(b * 6.7) * 0.48,
        mid.z + Math.sin(sa) * (1.05 + prand(b * 4.3 + side) * 0.4)
      );
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([mid, st]), 7, 0.072, 7, false), trunkMat));
      anchors.push(st);
    }
  }
  anchors.push(new THREE.Vector3(0, 5.45, 0));

  // Twin-tone blossom canopy (125 lilac-purple + 50 rose-pink highlight sprays)
  const addCanopyLayer = (tex: THREE.CanvasTexture, count: number, palette: string[], seedOff: number) => {
    const cardGeo = createCurvedCardGeo(1.88, 1.76, 0.34);
    const cardMat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.76,
      metalness: 0.0,
    });
    const inst = new THREE.InstancedMesh(cardGeo, cardMat, count);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const anchor = anchors[(i + seedOff) % anchors.length];
      const sd = i * 9.3 + seed * 11 + seedOff;
      const th = prand(sd) * Math.PI * 2;
      const rr = 0.25 + prand(sd + 1) * 1.15;
      const px = anchor.x + Math.cos(th) * rr;
      const py = anchor.y + (prand(sd + 2) - 0.38) * 1.25;
      const pz = anchor.z + Math.sin(th) * rr;
      dummy.position.set(px, py, pz);
      dummy.rotation.set(
        (prand(sd + 3) - 0.5) * 1.2,
        prand(sd + 4) * Math.PI * 2,
        (prand(sd + 5) - 0.5) * 1.0
      );
      dummy.scale.setScalar(0.74 + prand(sd + 6) * 0.56);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      const hT = Math.min(1, Math.max(0, (py - 3.2) / 3.0));
      col.set(palette[i % palette.length]).multiplyScalar(0.76 + hT * 0.32);
      inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  };

  addCanopyLayer(purpleSprayTex, isDistantLod ? 42 : 125, ['#e4ccff', '#c99eff', '#d8b5ff', '#b988e8'], 0);
  addCanopyLayer(pinkSprayTex, isDistantLod ? 18 : 50, ['#ffd6e8', '#ffa8d2', '#f7c0dc'], 5);

  g.scale.setScalar(scale);
  return g;
}

// ===== PRIORITY 2: NATURAL ASYMMETRIC ALPINE PINE (curved trunk + woody branches + irregular needle sprays) =====
function createNaturalPineTree(
  barkPbr: PbrTextureSet,
  pineBoughTex: THREE.CanvasTexture,
  scale = 1.0,
  seed = 1,
  isDistantLod = false
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = makePbrMat(barkPbr, 1.45, { color: '#6b4e3c' });

  // Slightly bowed natural trunk + flared root buttresses
  const leanX = (prand(seed * 3.1) - 0.5) * 0.32;
  const leanZ = (prand(seed * 5.7) - 0.5) * 0.32;
  const height = 5.6 + prand(seed * 7.3) * 1.8;
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.35, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.72, height * 0.72, leanZ * 0.72),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 14, 0.22, 10, false), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + seed;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.14, 0.52, Math.sin(a) * 0.14),
      new THREE.Vector3(Math.cos(a) * 0.78, -0.03, Math.sin(a) * 0.78),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(rc, 6, 0.085, 6, false), trunkMat));
  }

  // Asymmetric organic branching skeleton (no identical cone rings!)
  const boughGeo = createCurvedCardGeo(1.42, 1.78, 0.36);
  boughGeo.translate(0, 0.65, 0);
  const boughMat = new THREE.MeshStandardMaterial({
    map: pineBoughTex,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0,
  });

  const placements: { pos: THREE.Vector3; rot: THREE.Euler; s: number; shade: number }[] = [];
  const branchCount = isDistantLod ? 14 : 26;
  for (let i = 0; i < branchCount; i++) {
    const tH = 0.28 + (i / branchCount) * 0.69;
    const trunkPt = tCurve.getPointAt(Math.min(0.99, tH));
    const goldenAngle = i * 2.39996 + seed * 1.9;
    const reach = (1.95 * (1 - tH * 0.74) + 0.35) * (0.76 + prand(i * 4.3 + seed) * 0.46);
    const droop = -0.35 * (1 - tH) + 0.18 * tH;
    const tip = new THREE.Vector3(
      trunkPt.x + Math.cos(goldenAngle) * reach,
      trunkPt.y + droop * reach + (prand(i * 6.1) - 0.5) * 0.25,
      trunkPt.z + Math.sin(goldenAngle) * reach
    );
    if (i % 2 === 0 && tH < 0.8) {
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([trunkPt, tip]), 5, 0.055 * (1.15 - tH * 0.6), 5, false), trunkMat));
    }

    // 2-3 slightly varied overlapping needle sprays per limb for lush irregular silhouette
    const spraysPer = tH < 0.75 ? 3 : 2;
    for (let k = 0; k < spraysPer; k++) {
      const f = 0.38 + (k / spraysPer) * 0.58;
      const p = trunkPt.clone().lerp(tip, f);
      p.y += (prand(i * 11 + k * 3 + seed) - 0.45) * 0.22;
      placements.push({
        pos: p,
        rot: new THREE.Euler(
          0.95 - tH * 0.48 + (prand(i * 7 + k) - 0.5) * 0.35,
          -goldenAngle + Math.PI / 2 + (prand(i * 5 + k) - 0.5) * 0.65,
          (prand(i * 9 + k) - 0.5) * 0.4
        ),
        s: (1.05 - tH * 0.58) * (0.78 + prand(i * 13 + k + seed) * 0.44),
        shade: 0.68 + tH * 0.36 + (prand(i * 3 + k) - 0.5) * 0.14,
      });
    }
  }
  // Natural leader crown tufts at apex
  const topPt = tCurve.getPointAt(1.0);
  for (let c = 0; c < 4; c++) {
    placements.push({
      pos: topPt.clone().add(new THREE.Vector3((prand(c + seed) - 0.5) * 0.18, 0.15 + c * 0.14, (prand(c * 2 + seed) - 0.5) * 0.18)),
      rot: new THREE.Euler(0.28, (c / 4) * Math.PI * 2 + seed, 0),
      s: 0.42 + prand(c * 3) * 0.14,
      shade: 1.05,
    });
  }

  const inst = new THREE.InstancedMesh(boughGeo, boughMat, placements.length);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  placements.forEach((pl, idx) => {
    dummy.position.copy(pl.pos);
    dummy.rotation.copy(pl.rot);
    dummy.scale.setScalar(pl.s);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    col.set('#d5e8cd').multiplyScalar(pl.shade);
    inst.setColorAt(idx, col);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  g.scale.setScalar(scale);
  return g;
}

// ===== PRIORITY 3: NATURAL SWAYING GOLDEN WHEAT CLUMPS (replacing 48 identical sticks!) =====
function createGoldenWheatField(radius: number): { group: THREE.Group; swayUniform: { value: number } } {
  const g = new THREE.Group();
  const swayUniform = { value: 0 };

  // Build curved ribbon wheat stalk + subtle arching golden grain ear
  const bladeGeo = new THREE.PlaneGeometry(0.11, 1.02, 1, 5);
  bladeGeo.translate(0, 0.51, 0);
  const bPos = bladeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const y = bPos.getY(i);
    const x = bPos.getX(i);
    const t = y / 1.02;
    // Taper to pointed awn tip and gracefully bend outward
    bPos.setX(i, x * (1.0 - t * 0.55 + Math.sin(t * Math.PI) * 0.65));
    bPos.setZ(i, t * t * 0.34);
  }
  bladeGeo.computeVertexNormals();

  const wheatMat = new THREE.MeshStandardMaterial({
    color: '#d8b454',
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  wheatMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWheatTime = swayUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWheatTime;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
         vec4 iw = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         float bend = sin(uWheatTime * 1.65 + iw.x * 0.34 + iw.z * 0.28) * 0.14
                    + cos(uWheatTime * 2.4 + iw.x * 0.65) * 0.05;
         float ht = clamp(position.y, 0.0, 1.1);
         transformed.x += bend * ht * ht;
         transformed.z += bend * 0.45 * ht * ht;
         #endif`
      );
  };

  // Cluster golden wheat organically into natural wind-swept patches (avoiding plaza, pond, windmill, paths!)
  const patchCenters: [number, number, number][] = [
    [6.4, 5.2, 4.4],
    [11.2, 1.8, 3.8],
    [4.6, -11.4, 3.6],
    [-4.2, 11.4, 3.5],
    [-12.2, -3.2, 3.2],
    [9.4, 10.6, 2.8],
    [-3.6, -10.4, 3.0],
  ];
  const stalkData: { x: number; z: number; h: number; w: number; rotY: number; lean: number; tone: string }[] = [];
  const tones = ['#cfb04f', '#dec05c', '#c2a246', '#e6cb6d', '#b8a052'];
  let sd = 17;
  for (const [cx, cz, spread] of patchCenters) {
    const clumpCount = 10;
    for (let c = 0; c < clumpCount; c++) {
      sd++;
      const ca = prand(sd * 3.1) * Math.PI * 2;
      const cr = Math.sqrt(prand(sd * 7.3)) * spread;
      const gx = cx + Math.cos(ca) * cr;
      const gz = cz + Math.sin(ca) * cr;
      if (Math.hypot(gx, gz) > radius - 2.3) continue;
      if (Math.hypot(gx + 10.5, gz - 5.5) < 5.6) continue; // clear pond
      if (Math.hypot(gx - 11.5, gz + 5.8) < 3.6) continue; // clear windmill
      if (Math.hypot(gx, gz + 2.5) < 5.4) continue; // clear central plaza
      if (Math.abs(gx) < 2.2 && gz > 0 && gz < 16.5) continue; // clear main path
      for (let b = 0; b < 7; b++) {
        sd++;
        const ba = prand(sd * 2.9) * Math.PI * 2;
        const br = prand(sd * 5.3) * 0.42;
        stalkData.push({
          x: gx + Math.cos(ba) * br,
          z: gz + Math.sin(ba) * br,
          h: 0.72 + prand(sd * 4.1) * 0.56,
          w: 0.8 + prand(sd * 6.7) * 0.5,
          rotY: prand(sd * 9.3) * Math.PI * 2,
          lean: (prand(sd * 11.1) - 0.5) * 0.24,
          tone: tones[Math.floor(prand(sd * 13.3) * tones.length)],
        });
      }
    }
  }

  const inst = new THREE.InstancedMesh(bladeGeo, wheatMat, stalkData.length);
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  stalkData.forEach((st, idx) => {
    dummy.position.set(st.x, 0.0, st.z);
    dummy.rotation.set(st.lean, st.rotY, st.lean * 0.5);
    dummy.scale.set(st.w, st.h, st.w);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    col.set(st.tone);
    inst.setColorAt(idx, col);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  return { group: g, swayUniform };
}

// ===== PRIORITY 6: NATURAL ORGANIC POND WITH SHORELINE, REFLECTIONS, RIPPLES, LILY PADS & REEDS =====
function createMeadowNaturalPond(
  baseRadius: number,
  waterNormalTex: THREE.Texture,
  rockPbr: PbrTextureSet,
  woodPbr: PbrTextureSet
): { group: THREE.Group; update: (dt: number, time: number) => void } {
  const g = new THREE.Group();
  const timeUniform = { value: 0 };

  // Scalloped irregular organic pond contour helper
  const makePondShape = (rScale: number) => {
    const s = new THREE.Shape();
    const segs = 40;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const lobe = 1 + Math.sin(a * 3 + 0.7) * 0.14 + Math.cos(a * 5 - 0.5) * 0.075;
      const x = Math.cos(a) * baseRadius * lobe * rScale;
      const y = Math.sin(a) * baseRadius * lobe * rScale;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    return s;
  };

  // Damp recessed sandy-earth shoreline rim blending smoothly into grass
  const bankGeo = new THREE.ShapeGeometry(makePondShape(1.13));
  const bankMat = new THREE.MeshStandardMaterial({
    color: '#736851',
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const bank = new THREE.Mesh(bankGeo, bankMat);
  bank.rotation.x = -Math.PI / 2;
  bank.position.y = 0.028;
  bank.receiveShadow = true;
  g.add(bank);

  // Dark teal pond bed visible softly through translucent water
  const bedGeo = new THREE.ShapeGeometry(makePondShape(0.99));
  const bed = new THREE.Mesh(bedGeo, new THREE.MeshStandardMaterial({ color: '#1b3d4a', roughness: 0.95 }));
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.036;
  g.add(bed);

  // Reflective animated ripple + sky Fresnel + subtle caustic water surface
  const waterGeo = new THREE.ShapeGeometry(makePondShape(0.995));
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#3c8eb8',
    emissive: '#103c5c',
    emissiveIntensity: 0.18,
    normalMap: waterNormalTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.06,
    metalness: 0.25,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.86,
  });
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uPondTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uPondTime;\nvarying vec2 vPondUv;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vPondUv = position.xy;
         float d = length(position.xy);
         transformed.z += sin(d * 6.5 - uPondTime * 2.2) * 0.012 + cos(position.x * 4.1 + uPondTime * 1.4) * 0.008;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uPondTime;\nvarying vec2 vPondUv;`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float rd = length(vPondUv);
         float ripple = smoothstep(0.08, 0.0, abs(fract(rd * 0.85 - uPondTime * 0.28) - 0.5) * 0.22);
         float caustic = pow(max(0.0, sin(vPondUv.x * 3.8 + uPondTime * 1.1) * sin(vPondUv.y * 3.8 - uPondTime * 0.9)), 2.0);
         totalEmissiveRadiance += vec3(0.32, 0.62, 0.82) * (caustic * 0.2 + ripple * 0.16);`
      );
  };
  const surface = new THREE.Mesh(waterGeo, waterMat);
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.068;
  surface.receiveShadow = true;
  g.add(surface);

  // Varied river stones partially embedded along the scalloped bank
  const stoneMat = makePbrMat(rockPbr, 1.35, { color: '#7a7976', roughness: 0.72 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + prand(i * 3.3) * 0.22;
    const lobe = 1 + Math.sin(a * 3 + 0.7) * 0.14 + Math.cos(a * 5 - 0.5) * 0.075;
    const rr = baseRadius * lobe * (0.98 + prand(i * 5.7) * 0.12);
    const pGeo = new THREE.DodecahedronGeometry(0.28 + prand(i * 7.1) * 0.26, 1);
    const peb = new THREE.Mesh(pGeo, stoneMat);
    peb.scale.set(1.2 + prand(i * 2.1) * 0.5, 0.45 + prand(i * 4.3) * 0.22, 0.9 + prand(i * 6.5) * 0.4);
    peb.position.set(Math.cos(a) * rr, 0.06, Math.sin(a) * rr);
    peb.rotation.set(0, prand(i) * Math.PI, 0);
    peb.castShadow = true;
    peb.receiveShadow = true;
    g.add(peb);
  }

  // Clustered lily pads & layered lotus blossoms floating gently on the pond
  const padMat = new THREE.MeshStandardMaterial({ color: '#47824f', roughness: 0.68, side: THREE.DoubleSide });
  const petalMat = new THREE.MeshStandardMaterial({ color: '#f0b6d0', roughness: 0.48 });
  const creamPetalMat = new THREE.MeshStandardMaterial({ color: '#ede3d6', roughness: 0.5 });
  const lilies: THREE.Group[] = [];
  const lilySpots: [number, number, number, boolean][] = [
    [-1.4, 0.9, 0.52, true],
    [-2.0, 1.5, 0.38, false],
    [1.2, 1.8, 0.48, true],
    [1.8, 1.1, 0.34, false],
    [-0.4, -1.9, 0.46, false],
    [0.5, -1.5, 0.56, true],
    [-1.8, -1.2, 0.36, false],
  ];
  lilySpots.forEach(([lx, lz, sz, hasBloom], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.09, lz);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(sz, 18, 0.25, Math.PI * 1.82), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.rotation.z = idx * 1.1;
    lg.add(pad);
    if (hasBloom) {
      const matUse = idx === 2 ? creamPetalMat : petalMat;
      for (let p = 0; p < 7; p++) {
        const pt = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 5), matUse);
        pt.scale.set(0.68, 0.42, 1.55);
        const pa = (p / 7) * Math.PI * 2;
        pt.position.set(Math.cos(pa) * 0.11, 0.06, Math.sin(pa) * 0.11);
        pt.rotation.y = -pa;
        pt.rotation.x = 0.35;
        lg.add(pt);
      }
      const stamen = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), new THREE.MeshBasicMaterial({ color: '#e6c25a' }));
      stamen.position.y = 0.08;
      lg.add(stamen);
    }
    g.add(lg);
    lilies.push(lg);
  });

  // Swaying shoreline reeds & cattails around the wet bank
  const reedMat = new THREE.MeshStandardMaterial({ color: '#4d7341', roughness: 0.85 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: '#5c3c28', roughness: 0.9 });
  const reeds: THREE.Group[] = [];
  for (let i = 0; i < 16; i++) {
    const a = 0.2 + prand(i * 4.3) * 1.9 + (i > 7 ? Math.PI : 0);
    const lobe = 1 + Math.sin(a * 3 + 0.7) * 0.14 + Math.cos(a * 5 - 0.5) * 0.075;
    const rr = baseRadius * lobe * (0.94 + prand(i * 2.9) * 0.12);
    const rg = new THREE.Group();
    rg.position.set(Math.cos(a) * rr, 0.0, Math.sin(a) * rr);
    const rh = 0.85 + prand(i * 7.7) * 0.7;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, rh, 5), reedMat);
    stem.position.y = rh * 0.5;
    rg.add(stem);
    if (i % 3 === 0) {
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 4, 6), cattailMat);
      head.position.y = rh * 0.86;
      rg.add(head);
    }
    g.add(rg);
    reeds.push(rg);
  }

  // Crafted plank wooden fishing pier with pilings plunging into pond water
  const woodMat = makePbrMat(woodPbr, 1.25, { color: '#9c7356' });
  const pier = new THREE.Group();
  pier.position.set(2.8, 0, -2.2);
  pier.rotation.y = -0.68;
  for (let p = 0; p < 10; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.36), woodMat);
    plank.position.set(0, 0.24, -1.6 + p * 0.39);
    plank.castShadow = true;
    plank.receiveShadow = true;
    pier.add(plank);
  }
  for (const sx of [-0.88, 0.88]) {
    for (const sz of [-1.45, 0.25, 1.7]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, sz > 0 ? 0.65 : 1.05, 8), woodMat);
      post.position.set(sx, sz > 0 ? 0.24 : 0.45, sz);
      post.castShadow = true;
      pier.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 1.8), woodMat);
    rail.position.set(sx, 0.82, -0.6);
    pier.add(rail);
  }
  g.add(pier);

  return {
    group: g,
    update(dt: number, time: number) {
      timeUniform.value = time;
      waterNormalTex.offset.x += dt * 0.09;
      waterNormalTex.offset.y += dt * 0.06;
      lilies.forEach((lg, idx) => {
        lg.position.y = 0.09 + Math.sin(time * 1.7 + idx * 1.4) * 0.015;
        lg.rotation.y = Math.sin(time * 0.42 + idx) * 0.14;
      });
      reeds.forEach((rg, idx) => {
        rg.rotation.z = Math.sin(time * 1.55 + idx * 0.9) * 0.065;
      });
    },
  };
}

// ===== PRIORITY 6: DETAILED STONE-ARCHED SKY-BRIDGE (no flat wooden slabs!) =====
function createDetailedStoneSkyBridge(
  cobblePbr: PbrTextureSet,
  rockPbr: PbrTextureSet,
  angle: number,
  radius: number
): THREE.Group {
  const bg = new THREE.Group();
  bg.rotation.y = angle;
  const deckMat = makePbrMat(cobblePbr, 1.35, { color: '#cbbcae' });
  const stoneMat = makePbrMat(rockPbr, 1.45, { color: '#8a8683' });

  const spanLen = 21;
  const startZ = -radius + 0.6;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = startZ - t * spanLen;
    const y = Math.sin(t * Math.PI) * 1.45 + t * 1.65;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.46, spanLen / steps + 0.2), deckMat);
    seg.position.set(0, y, z);
    seg.rotation.x = Math.cos(t * Math.PI) * 0.12 + 0.07;
    seg.castShadow = true;
    seg.receiveShadow = true;
    bg.add(seg);

    for (const sx of [-1.62, 1.62]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, spanLen / steps + 0.18), stoneMat);
      curb.position.set(sx, y + 0.44, z);
      curb.castShadow = true;
      bg.add(curb);
      if (i % 4 === 0) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.05, 0.36), stoneMat);
        post.position.set(sx, y + 0.66, z);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), deckMat);
        cap.position.set(sx, y + 1.22, z);
        bg.add(post, cap);
      }
    }
  }

  // Structural masonry arch curving cleanly underneath the bridge span
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.6, startZ + 0.4),
    new THREE.Vector3(0, 0.8, startZ - spanLen * 0.5),
    new THREE.Vector3(0, 0.2, startZ - spanLen),
  ]);
  const archTube = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.72, 10, false), stoneMat);
  bg.add(archTube);

  return bg;
}

function makeCollectibleOrb(colorHex: string, kind: 'clue' | 'note'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 1.55,
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  const geo = kind === 'clue' ? new THREE.OctahedronGeometry(0.3, 1) : new THREE.BoxGeometry(0.4, 0.5, 0.12);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.92;
  g.add(mesh);
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.56, 20),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.065;
  g.add(halo);
  return g;
}

export function buildMemoryMeadowsScene(
  save: SaveData,
  shadowTex: THREE.Texture,
  anisotropy: number
): BuiltWorld {
  const cfg = WORLDS.memory_meadows;
  const root = new THREE.Group();
  root.name = 'memory_meadows_root';
  const colliders: ColliderCircle[] = [];
  const interactables: WorldInteractable[] = [];
  const disposables: { dispose: () => void }[] = [];
  const waterfalls: WaterfallSystem[] = [];
  const swayTrees: THREE.Group[] = [];
  const hangingVines: THREE.Mesh[] = [];

  // Rich golden-afternoon sky dome enveloping the whole valley
  const skyTex = createSkyGradientTexture('#4a92e0', '#efd4be', false);
  disposables.push(skyTex);
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(260, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  root.add(skyMesh);

  // Seamless procedural PBR texture suite
  const meadowPbr = createMeadowPbrSet('#9cb458', '#d2c268', '#6b874b', '#ffd166', anisotropy, 26);
  const cobblePbr = createCobblePbrSet(anisotropy, '#cfbeaa');
  const rockPbr = createRockPbrSet('#7c7d82', anisotropy);
  const barkPbr = createBarkPbrSet('#6a4b38', anisotropy);
  const woodPbr = createWoodPbrSet('#825c42', anisotropy);
  const plasterPbr = createPlasterPbrSet('#dfd0bc', anisotropy, false);
  const roofRedPbr = createRoofShinglePbrSet('#a84742', '#cc6b5c', anisotropy);
  const waterNormalTex = createWaterNormalTexture(anisotropy);
  const waterFlowTex = createWaterFlowTexture(anisotropy);
  const blossomPurpleTex = createBlossomSprayTexture('#c47aff', anisotropy);
  const blossomPinkTex = createBlossomSprayTexture('#ff92c8', anisotropy);
  const pineBoughTex = createPineBoughTexture('#437049', anisotropy);
  const vineTex = createBlossomSprayTexture('#629656', anisotropy);
  const grassTuftTex = createGrassTuftTexture('#6b874b', '#d2c268', anisotropy);
  const wildflowerTex = createWildflowerTexture(anisotropy);

  disposables.push(
    meadowPbr, cobblePbr, rockPbr, barkPbr, woodPbr, plasterPbr, roofRedPbr,
    waterNormalTex, waterFlowTex, blossomPurpleTex, blossomPinkTex, pineBoughTex, vineTex,
    grassTuftTex, wildflowerTex
  );

  // ===== 1. CONTINUOUS BIG OPEN GOLDEN VALLEY LAND =====
  const valley = buildOpenValleyLand(
    {
      meadowMain: '#9db45a',
      meadowWarm: '#d4be68',
      meadowCool: '#6d8d4f',
      riverBankSand: '#dbc59c',
      pathEarth: '#c2a680',
      rockColor: '#84807e',
      snowColor: '#f5f2ed',
      riverColor: '#45a6d4',
      riverEmissive: '#145c8a',
      cloudTint: '#fff5ec',
      flowerColors: ['#ffd166', '#ff92c8', '#d8b4ff', '#fff7e0'],
      blossomHex: '#c47aff',
      pineHex: '#437049',
    },
    {
      meadowPbr,
      rockPbr,
      cobblePbr,
      woodPbr,
      barkPbr,
      plasterPbr,
      roofRedPbr,
      waterNormalTex,
      waterFlowTex,
      blossomTex: blossomPurpleTex,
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

  // Natural mossy stone-cobble central plaza & curving stepping stone walkways
  const plazaMat = makePbrMat(cobblePbr, 1.38, { color: '#cfc0ad' });
  plazaMat.polygonOffset = true;
  plazaMat.polygonOffsetFactor = -1;
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.45, 0.08, 36), plazaMat);
  plaza.position.set(0, 0.032, 0);
  plaza.receiveShadow = true;
  root.add(plaza);

  const addOrganicPath = (pts: [number, number][], width = 0.78) => {
    for (let i = 0; i < pts.length; i++) {
      const [px, pz] = pts[i];
      const stGeo = new THREE.CylinderGeometry(
        width * (0.85 + prand(i * 3.1) * 0.25),
        width * (0.95 + prand(i * 4.3) * 0.22),
        0.075,
        9
      );
      const st = new THREE.Mesh(stGeo, plazaMat);
      st.position.set(px + (prand(i * 5.7) - 0.5) * 0.24, 0.025, pz + (prand(i * 7.1) - 0.5) * 0.24);
      st.rotation.y = prand(i * 9.3) * Math.PI;
      st.receiveShadow = true;
      root.add(st);
    }
  };
  addOrganicPath([[0, 14.5], [-0.4, 12.2], [0.2, 9.8], [-0.2, 7.6], [0, 5.4]], 0.92);
  addOrganicPath([[-1.8, -1.6], [-4.1, -3.5], [-6.2, -5.8], [-8.1, -8.1], [-9.4, -9.8]], 0.76);
  addOrganicPath([[2.5, -1.2], [4.8, -2.5], [7.2, -3.7], [9.4, -4.8]], 0.76);
  addOrganicPath([[0, -5.4], [-0.3, -8.4], [0.2, -11.4], [-0.2, -14.2], [0, -16.8]], 0.88);

  // ===== 2. HERO MEMORY TREE & NATURAL ASYMMETRIC ALPINE PINES =====
  const memTree = createDetailedMemoryTree(barkPbr, blossomPurpleTex, blossomPinkTex, 1.38, 12);
  memTree.name = 'mm_memory_tree_hero';
  memTree.position.set(0, 0, -2.5);
  root.add(memTree);
  swayTrees.push(memTree);
  colliders.push({ x: 0, z: -2.5, radius: 1.55 });
  interactables.push({
    id: 'mm_memory_tree',
    label: 'Memory Tree',
    sublabel: 'Play Memory Match',
    kind: 'memory_tree',
    x: 0,
    z: -2.5,
    radius: 4.1,
    mesh: memTree,
  });

  // Asymmetric natural pine trees (zero geometric cone stacks!)
  const pinePlacements: [number, number, number, number][] = [
    [-14.4, -1.2, 1.15, 2],
    [15.2, 1.8, 1.24, 5],
    [6.8, -14.6, 1.08, 9],
    [-6.6, 13.6, 0.96, 14],
    [13.4, -11.4, 0.92, 19],
  ];
  pinePlacements.forEach(([x, z, sc, sd], idx) => {
    const pt = createNaturalPineTree(barkPbr, pineBoughTex, sc, sd);
    pt.name = `mm_natural_pine_${idx + 1}`;
    pt.position.set(x, 0, z);
    root.add(pt);
    swayTrees.push(pt);
    colliders.push({ x, z, radius: 1.0 });
  });

  // ===== 3. GOLDEN WINDMILL & NATURAL WHEAT PATCHES =====
  const wm = createWindmill(plasterPbr, woodPbr, roofRedPbr);
  wm.group.name = 'mm_old_windmill';
  wm.group.position.set(11.5, 0, -5.8);
  wm.group.rotation.y = -0.65;
  root.add(wm.group);
  colliders.push({ x: 11.5, z: -5.8, radius: 2.35 });
  interactables.push({
    id: 'mm_windmill',
    label: 'Old Windmill',
    sublabel: 'Restart the sails',
    kind: 'windmill',
    x: 11.5,
    z: -5.8,
    radius: 4.1,
    mesh: wm.group,
  });

  const wheatField = createGoldenWheatField(cfg.islandRadius);
  wheatField.group.name = 'mm_golden_wheat_field';
  root.add(wheatField.group);

  // ===== 4. NATURAL SCALLOPED POND, SHORELINE, LILY PADS, REEDS & PIER =====
  const pond = createMeadowNaturalPond(4.35, waterNormalTex, rockPbr, woodPbr);
  pond.group.name = 'mm_natural_pond';
  pond.group.position.set(-10.5, 0, 5.5);
  root.add(pond.group);

  // ===== 5. NPC, LOOKOUT, COLLECTIBLES & TRAVEL GATE (100% preserved gameplay!) =====
  const keeper = createFriendlyNpc('#835899', '#e5b860', '#e0b796', shadowTex);
  keeper.position.set(-6.5, 0, -1.5);
  keeper.rotation.y = 0.8;
  root.add(keeper);
  colliders.push({ x: -6.5, z: -1.5, radius: 0.9 });
  interactables.push({
    id: 'mm_npc_keeper',
    label: 'Talk to Memory Keeper',
    kind: 'npc',
    x: -6.5,
    z: -1.5,
    radius: 2.8,
    mesh: keeper,
    meta: { npcKey: 'memory_keeper' },
  });

  const addCollectible = (
    id: string,
    label: string,
    kind: InteractableKind,
    orbKind: 'clue' | 'note',
    colorHex: string,
    x: number,
    z: number,
    sublabel?: string
  ) => {
    const already = !!save.collectedItems[id];
    const mesh = makeCollectibleOrb(colorHex, orbKind);
    mesh.position.set(x, 0, z);
    mesh.visible = !already;
    root.add(mesh);
    interactables.push({ id, label, sublabel, kind, x, z, radius: 2.35, mesh, collected: already });
  };
  addCollectible('mm_frag_1', 'Memory Fragment', 'memory_fragment', 'clue', '#ffd166', -11.2, -5.8, '1 / 3');
  addCollectible('mm_frag_2', 'Memory Fragment', 'memory_fragment', 'clue', '#ffd166', 9.2, 6.2, '2 / 3');
  addCollectible('mm_frag_3', 'Memory Fragment', 'memory_fragment', 'clue', '#ffd166', 2.5, 9.8, '3 / 3');
  addCollectible('mm_secret_frame', 'Hidden Keepsake Frame', 'secret_note', 'note', '#f5b9ff', 0, -6.6, 'Secret');

  const lookout = createFlowerArch('#e5ab4b', barkPbr, blossomPinkTex);
  lookout.position.set(-10, 0, -10.5);
  lookout.rotation.y = 0.65;
  lookout.scale.setScalar(0.88);
  root.add(lookout);
  interactables.push({
    id: 'mm_lookout',
    label: 'Golden Lookout',
    sublabel: 'Admire the horizon',
    kind: 'lookout',
    x: -10,
    z: -10.5,
    radius: 3.1,
    mesh: lookout,
  });

  const travelGate = createFlowerArch(WORLDS.heartwood_forest.accentHex, barkPbr, blossomPurpleTex);
  travelGate.position.set(0, 0, -18);
  root.add(travelGate);
  interactables.push({
    id: 'portal_heartwood_forest',
    label: 'Travel to Heartwood Forest',
    sublabel: WORLDS.heartwood_forest.name,
    kind: 'portal',
    x: 0,
    z: -18,
    radius: 3.1,
    mesh: travelGate,
    meta: { targetWorld: 'heartwood_forest' },
  });

  // Subtle floating golden pollen motes drifting above the meadow
  const MOTE_COUNT = 130;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(MOTE_COUNT * 3);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const a = prand(i * 3.7) * Math.PI * 2;
    const r = Math.sqrt(prand(i * 6.9)) * 28;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = 0.7 + prand(i * 9.1) * 9.5;
    motePos[i * 3 + 2] = Math.sin(a) * r;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: '#ffdf88', size: 0.22, transparent: true, opacity: 0.75, depthWrite: false })
  );
  root.add(motes);

  // ===== 7. OPTIONAL QUATERNIUS MEDIEVAL VILLAGE MEGAKIT (CC0) MODELS =====
  let isDisposed = false;
  const clonedExternalMaterials: THREE.Material[] = [];
  const externalGroup = new THREE.Group();
  externalGroup.name = 'quaternius_medieval_village_layer';
  root.add(externalGroup);

  void placeQuaterniusVillageModels(
    'memory_meadows',
    externalGroup,
    anisotropy,
    () => isDisposed
  );

  const physics = createEmptyPhysics();
  physics.terrainHeight = valley.terrainHeight;
  physics.riverZones = valley.riverZones;
  physics.surfaces.push(
    createCylinderPlatformSurface('mm_central_plaza', 0, 0, 5.3, 0.072),
    // Wooden fishing pier deck extending out over pond at (-10.5, 5.5) + local pier offset (2.8, -2.2), rot -0.68
    createBoxRampSurface('mm_fishing_pier', 'pier', -7.7, 3.3, 1.95, 3.9, -0.68, 0.28, 0.28, true),
    ...valley.bridgeSurfaces
  );
  // Keep pond water un-walkable except when crossing the wooden pier deck above it
  physics.waterZones.push({ cx: -10.5, cz: 5.5, radius: 4.05, waterY: 0.1 });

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
      waterFlowTex.offset.y += dt * 1.0;
      wheatField.swayUniform.value = time;
      const spinning = !!currentSave.collectedItems['mm_windmill'];
      wm.blades.rotation.z -= dt * (spinning ? 1.85 : 0.14);
      pond.update(dt, time);
      waterfalls.forEach((wf) => wf.update(dt, time));
      valley.tick(dt, time, playerX, playerZ, playerWaving);

      swayTrees.forEach((t, i) => {
        t.rotation.z = Math.sin(time * 0.85 + i * 1.4) * 0.014;
        t.rotation.x = Math.cos(time * 0.72 + i * 1.1) * 0.008;
      });
      hangingVines.forEach((v, i) => {
        v.rotation.z = Math.sin(time * 1.3 + i * 0.7) * 0.05;
      });

      const attr = motes.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + Math.sin(time * 1.2 + i) * dt * 0.25;
        if (y > 10.5) y = 0.8;
        if (y < 0.6) y = 10.2;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;

      interactables.forEach((it, i) => {
        if (['memory_fragment', 'secret_note'].includes(it.kind)) {
          it.mesh.visible = !currentSave.collectedItems[it.id];
          if (it.mesh.visible && it.mesh.children[0]) {
            it.mesh.children[0].position.y = 0.92 + Math.sin(time * 2.4 + i) * 0.14;
            it.mesh.children[0].rotation.y += dt * 1.3;
          }
        }
      });
    },
    dispose() {
      isDisposed = true;
      disposables.forEach((d) => d.dispose());
      clonedExternalMaterials.forEach((m) => m.dispose());
      root.traverse((obj) => {
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          if (cur === externalGroup) return;
          cur = cur.parent;
        }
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
