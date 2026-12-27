import * as THREE from 'three';
import { WORLDS } from '../data/worlds';
import { ColliderCircle, SaveData, WorldId } from '../types/game';
import {
  createFlowerArch,
  createLanternPost,
  createStarMesh,
} from './props';
import { placeQuaterniusVillageModels } from './externalAssets';
import {
  createBoxRampSurface,
  createCurvedBridgeSurface,
  createCylinderPlatformSurface,
  createEmptyPhysics,
} from './physics';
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
  createDetailedHeartFountain,
  WaterfallSystem,
} from './waterSystem';
import { buildOpenValleyLand } from './openLandBuilder';
import type { BuiltWorld, WorldInteractable } from './worldBuilders';

// Deterministic PRNG for repeatable art-directed placement
function prand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makePbrMat(pbr: PbrTextureSet, normalStrength = 1.15, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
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

// Organic multi-lobed sculpted floating island crag with flat central courtyard,
// gentle outer meadow roll, and craggy slate-granite cliff strata (zero stacked wooden drum!)
function createSculptedFloatingCliff(
  radius: number,
  height: number,
  meadowPbr: PbrTextureSet,
  rockPbr: PbrTextureSet,
  seed = 1
): THREE.Group {
  const g = new THREE.Group();
  const grassMat = makePbrMat(meadowPbr, 1.35, { color: '#6eb35f', metalness: 0.0 });
  const rockMat = makePbrMat(rockPbr, 1.55, { color: '#7d7b79', metalness: 0.02 });
  const ledgeRockMat = makePbrMat(rockPbr, 1.45, { color: '#696868', metalness: 0.03 });

  // Multi-lobed sculpted meadow plateau: dead-flat center (r < 0.72*radius) for exact grounding,
  // gentle natural turf roll & overhanging sculpted lip around the rim
  const topGeo = new THREE.CylinderGeometry(radius, radius * 0.94, 1.45, 64, 5);
  const tPos = topGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const ang = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const rNorm = r / radius;
    const lobe = 1 + Math.sin(ang * 3 + seed) * 0.072 + Math.cos(ang * 5 - seed * 0.7) * 0.044;
    const rimRoll =
      y > 0 && rNorm > 0.78
        ? Math.sin(ang * 6 + seed * 1.4) * 0.14 * ((rNorm - 0.78) / 0.22)
        : 0;
    const edgeDrop =
      y < 0 && rNorm > 0.8
        ? -0.22 + Math.sin(ang * 11 + seed) * 0.26
        : 0;
    tPos.setXYZ(i, x * lobe, y + rimRoll + edgeDrop, z * lobe);
  }
  topGeo.computeVertexNormals();
  const topMesh = new THREE.Mesh(topGeo, grassMat);
  topMesh.position.y = -0.73;
  topMesh.receiveShadow = true;
  topMesh.castShadow = true;
  g.add(topMesh);

  // Craggy slate-granite cliff rim ledges wrapping beneath the meadow overhang (replacing lumpy turf spheres)
  const ledgeGeo = new THREE.DodecahedronGeometry(1.15, 1);
  const lPos = ledgeGeo.attributes.position as THREE.BufferAttribute;
  for (let v = 0; v < lPos.count; v++) {
    const vx = lPos.getX(v);
    const vy = lPos.getY(v);
    const vz = lPos.getZ(v);
    const k = 0.82 + prand(v * 5.7 + seed * 3.1) * 0.34;
    lPos.setXYZ(v, vx * k, vy * (vy > 0 ? 0.65 : 1.15), vz * k);
  }
  ledgeGeo.computeVertexNormals();
  const ledgeCount = 26;
  const ledgeInst = new THREE.InstancedMesh(ledgeGeo, ledgeRockMat, ledgeCount);
  ledgeInst.receiveShadow = true;
  ledgeInst.castShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ledgeCount; i++) {
    const a = (i / ledgeCount) * Math.PI * 2 + prand(i * 2.7 + seed) * 0.16;
    const lobe = 1 + Math.sin(a * 3 + seed) * 0.072 + Math.cos(a * 5 - seed * 0.7) * 0.044;
    const r = radius * lobe * (0.91 + prand(i * 4.3) * 0.07);
    dummy.position.set(Math.cos(a) * r, -1.25 - prand(i + seed) * 0.75, Math.sin(a) * r);
    dummy.scale.set(1.65 + prand(i * 3) * 0.95, 0.85 + prand(i * 5) * 0.65, 1.35 + prand(i * 2) * 0.6);
    dummy.rotation.set(prand(i * 9) * 0.28 - 0.14, -a + prand(i * 6) * 0.5, prand(i * 7) * 0.3 - 0.15);
    dummy.updateMatrix();
    ledgeInst.setMatrixAt(i, dummy.matrix);
  }
  ledgeInst.instanceMatrix.needsUpdate = true;
  ledgeInst.computeBoundingSphere();
  g.add(ledgeInst);

  // Central sculpted faceted cliff underside mass (horizontal geological strata displacement)
  const coreGeo = new THREE.CylinderGeometry(radius * 0.9, radius * 0.11, height, 32, 12);
  const cPos = coreGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const ang = Math.atan2(z, x);
    const t = (y + height * 0.5) / height;
    const strata = 1 + Math.sin(y * 1.45 + seed) * 0.065;
    const jag = 0.82 + Math.sin(ang * 7 + y * 0.45 + seed) * 0.15 + Math.cos(ang * 4 - y * 0.3) * 0.1;
    const lobe = 1 + Math.sin(ang * 3 + seed) * 0.068;
    const taper = t > 0.74 ? 1 : 0.9 + Math.sin(t * Math.PI) * 0.12;
    cPos.setXYZ(i, x * jag * lobe * taper * strata, y, z * jag * lobe * taper * strata);
  }
  coreGeo.computeVertexNormals();
  const coreMesh = new THREE.Mesh(coreGeo, rockMat);
  coreMesh.position.y = -1.35 - height * 0.5;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  g.add(coreMesh);

  // 20 angular granite buttress spires plunging beneath the overhang
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + prand(i + seed * 3) * 0.28;
    const lobe = 1 + Math.sin(a * 3 + seed) * 0.072;
    const r = radius * lobe * (0.58 + prand(i * 11 + seed) * 0.31);
    const h = height * (0.45 + prand(i * 17 + seed) * 0.6);
    const w = 1.7 + prand(i * 23) * 2.1;
    const spireGeo = new THREE.CylinderGeometry(w * 0.88, w * 0.14, h, 6, 5);
    const spPos = spireGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < spPos.count; v++) {
      const vx = spPos.getX(v);
      const vy = spPos.getY(v);
      const vz = spPos.getZ(v);
      const k = 0.8 + prand(v * 3.1 + i * 7.7) * 0.36;
      spPos.setXYZ(v, vx * k, vy, vz * k);
    }
    spireGeo.computeVertexNormals();
    const spire = new THREE.Mesh(spireGeo, i % 2 === 0 ? rockMat : ledgeRockMat);
    spire.position.set(Math.cos(a) * r, -1.35 - h * 0.45, Math.sin(a) * r);
    spire.rotation.y = a;
    g.add(spire);
  }

  return g;
}

// High-craft Mochi's Storybook Cottage matching 01_welcome_garden.png!
// Includes REAL 3D layered scalloped roof tile courses, front-right dormer, deep eaves,
// curved Tudor knee-braces, tapered stone chimney, recessed leaded amber windows & flower boxes!
function createHeroMochiCottage(
  plasterPbr: PbrTextureSet,
  woodPbr: PbrTextureSet,
  roofPbr: PbrTextureSet,
  cobblePbr: PbrTextureSet,
  blossomTex: THREE.CanvasTexture,
  greenLeafTex: THREE.CanvasTexture
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = makePbrMat(plasterPbr, 0.9, { color: '#e5d3be' });
  const timberMat = makePbrMat(woodPbr, 1.35, { color: '#4d2c1e' });
  const stoneMat = makePbrMat(cobblePbr, 1.4, { color: '#9c928b' });
  const roofMat = makePbrMat(roofPbr, 1.35, { color: '#d94d88', roughness: 0.58 });
  const roofTileAltMat = new THREE.MeshStandardMaterial({ color: '#df5b93', roughness: 0.52, metalness: 0.04 });
  const roofTileDarkMat = new THREE.MeshStandardMaterial({ color: '#ab2d64', roughness: 0.56, metalness: 0.04 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: '#5a877d', roughness: 0.62, metalness: 0.04 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a246', metalness: 0.86, roughness: 0.24 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#2e2233', metalness: 0.78, roughness: 0.36 });
  // Emissive calibrated for bloom threshold 1.28 so windows glow warmly without white washout
  const windowGlow = new THREE.MeshStandardMaterial({
    color: '#ffe9a8',
    emissive: new THREE.Color('#ffaa38'),
    emissiveIntensity: 1.55,
    roughness: 0.16,
  });

  // Stepped carved stone foundation plinth + corner buttresses
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.72, 5.55), stoneMat);
  plinth.position.y = 0.36;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(7.08, 0.14, 5.72), stoneMat);
  plinthCap.position.y = 0.74;
  g.add(plinthCap);

  // Main plastered cottage body + front gable wall
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.35, 3.1, 4.95), wallMat);
  body.position.y = 2.3;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Front triangular gable extrusion (faces +X/+Z matching reference orientation)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.5, 0);
  gableShape.lineTo(0, 3.15);
  gableShape.lineTo(2.5, 0);
  gableShape.closePath();
  const frontGableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false });
  const frontGable = new THREE.Mesh(frontGableGeo, wallMat);
  frontGable.position.set(0, 3.82, 2.27);
  frontGable.castShadow = true;
  g.add(frontGable);
  const backGable = frontGable.clone();
  backGable.position.z = -2.49;
  g.add(backGable);

  // Full half-timber frame: corner posts, mid rails, vertical studs & diagonal Tudor knee-braces
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.25, 0.28), timberMat);
      post.position.set(sx * 3.15, 2.34, sz * 2.46);
      post.castShadow = true;
      g.add(post);
    }
    // Front curved eaves brace
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), timberMat);
    brace.position.set(sx * 2.75, 3.25, 2.5);
    brace.rotation.z = sx * 0.72;
    g.add(brace);
  }
  const topBeamF = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.22, 0.26), timberMat);
  topBeamF.position.set(0, 3.84, 2.48);
  const topBeamB = topBeamF.clone();
  topBeamB.position.z = -2.48;
  g.add(topBeamF, topBeamB);
  for (const sz of [-2.48, 2.48]) {
    for (const vx of [-1.2, 1.2]) {
      const stud = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.1, 0.18), timberMat);
      stud.position.set(vx, 2.3, sz);
      g.add(stud);
    }
  }

  // Deep overhanging pitched roof base slab (pink scalloped shingle PBR)
  const roofSlopeLen = 4.68;
  const roofLen = 6.2;
  const roofPitch = 0.72;
  const leftSlope = new THREE.Group();
  leftSlope.position.set(0, 7.02, 0);
  leftSlope.rotation.z = roofPitch;
  const lDeck = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen, 0.26, roofLen), roofMat);
  lDeck.position.set(-roofSlopeLen * 0.5, 0, 0);
  lDeck.castShadow = true;
  lDeck.receiveShadow = true;
  leftSlope.add(lDeck);

  const rightSlope = new THREE.Group();
  rightSlope.position.set(0, 7.02, 0);
  rightSlope.rotation.z = -roofPitch;
  const rDeck = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen, 0.26, roofLen), roofMat);
  rDeck.position.set(roofSlopeLen * 0.5, 0, 0);
  rDeck.castShadow = true;
  rDeck.receiveShadow = true;
  rightSlope.add(rDeck);

  // REAL 3D INSTANCED ROOF SHINGLE TILE COURSES across both roof slopes!
  const tileGeo = new THREE.BoxGeometry(0.56, 0.11, 0.44);
  const rows = 9;
  const cols = 12;
  const tileCount = rows * cols;
  const lTiles = new THREE.InstancedMesh(tileGeo, roofTileAltMat, tileCount);
  const rTiles = new THREE.InstancedMesh(tileGeo, roofTileAltMat, tileCount);
  lTiles.castShadow = true;
  lTiles.receiveShadow = true;
  rTiles.castShadow = true;
  rTiles.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  let tIdx = 0;
  for (let row = 0; row < rows; row++) {
    const dist = 0.35 + row * 0.49;
    const stagger = (row % 2) * 0.24;
    for (let col = 0; col < cols; col++) {
      const z = -roofLen * 0.5 + 0.32 + col * 0.48 + stagger - (col === cols - 1 ? stagger : 0);
      dummy.position.set(-dist, 0.18 + (row % 2) * 0.015, z);
      dummy.rotation.set(0, 0, -0.06);
      dummy.scale.set(1, 1, 0.94 + prand(tIdx) * 0.12);
      dummy.updateMatrix();
      lTiles.setMatrixAt(tIdx, dummy.matrix);

      dummy.position.set(dist, 0.18 + (row % 2) * 0.015, z);
      dummy.rotation.set(0, 0, 0.06);
      dummy.updateMatrix();
      rTiles.setMatrixAt(tIdx, dummy.matrix);

      const shade = 0.85 + prand(tIdx * 3.1) * 0.32;
      cTmp.set(prand(tIdx * 7.3) > 0.35 ? '#f56ca5' : '#d64580').multiplyScalar(shade);
      lTiles.setColorAt(tIdx, cTmp);
      rTiles.setColorAt(tIdx, cTmp);
      tIdx++;
    }
  }
  lTiles.instanceMatrix.needsUpdate = true;
  rTiles.instanceMatrix.needsUpdate = true;
  if (lTiles.instanceColor) lTiles.instanceColor.needsUpdate = true;
  if (rTiles.instanceColor) rTiles.instanceColor.needsUpdate = true;
  lTiles.computeBoundingSphere();
  rTiles.computeBoundingSphere();
  leftSlope.add(lTiles);
  rightSlope.add(rTiles);
  g.add(leftSlope, rightSlope);

  // Scalloped timber bargeboard gable trim + heavy rounded ridge beam
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, roofLen + 0.3, 14), roofTileDarkMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = 7.18;
  g.add(ridge);
  for (const bz of [-roofLen * 0.5, roofLen * 0.5]) {
    const bL = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen + 0.25, 0.32, 0.18), timberMat);
    bL.position.set(-1.74, 5.45, bz);
    bL.rotation.z = roofPitch;
    const bR = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen + 0.25, 0.32, 0.18), timberMat);
    bR.position.set(1.74, 5.45, bz);
    bR.rotation.z = -roofPitch;
    g.add(bL, bR);
  }

  // Charming right-side dormer window protruding from the tiled roof (matching 01_welcome_garden.png!)
  const dormer = new THREE.Group();
  dormer.position.set(2.05, 5.15, 0.85);
  dormer.rotation.y = Math.PI / 2;
  const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 1.65), wallMat);
  dBox.castShadow = true;
  dormer.add(dBox);
  const dRoofL = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 1.95), roofTileDarkMat);
  dRoofL.position.set(-0.46, 0.92, 0);
  dRoofL.rotation.z = 0.65;
  const dRoofR = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 1.95), roofTileDarkMat);
  dRoofR.position.set(0.46, 0.92, 0);
  dRoofR.rotation.z = -0.65;
  const dWin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.92, 0.14), windowGlow);
  dWin.position.set(0, 0.05, 0.8);
  const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.08, 0.1), timberMat);
  dFrame.position.set(0, 0.05, 0.78);
  const dMullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.16), timberMat);
  dMullV.position.set(0, 0.05, 0.82);
  dormer.add(dRoofL, dRoofR, dFrame, dWin, dMullV);
  g.add(dormer);

  // Tapered carved stone chimney with stepped cornice crown & terracotta flue pot
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 3.25, 4), stoneMat);
  chimney.rotation.y = Math.PI / 4;
  chimney.position.set(1.55, 6.25, -1.25);
  chimney.castShadow = true;
  const chCrown = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 1.18), stoneMat);
  chCrown.position.set(1.55, 7.9, -1.25);
  const chRim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.95), roofTileDarkMat);
  chRim.position.set(1.55, 8.12, -1.25);
  g.add(chimney, chCrown, chRim);

  // Arched recessed front door + iron strap hinges + brass handle + stone steps
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.28, 0.24), stoneMat);
  doorFrame.position.set(0, 1.88, 2.46);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.02, 0.2), timberMat);
  doorPanel.position.set(0, 1.78, 2.52);
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.2, 20), timberMat);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, 2.75, 2.52);
  const doorRim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.11, 10, 20, Math.PI), stoneMat);
  doorRim.position.set(0, 2.75, 2.55);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), brassMat);
  knob.position.set(0.38, 1.65, 2.66);
  g.add(doorFrame, doorPanel, doorArch, doorRim, knob);
  for (const hy of [1.4, 2.3]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.05), ironMat);
    strap.position.set(-0.25, hy, 2.65);
    g.add(strap);
  }
  // 3 stepped stone porch stairs
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.3 - s * 0.22, 0.24, 0.62), stoneMat);
    st.position.set(0, 0.12 + s * 0.24, 3.2 - s * 0.38);
    st.receiveShadow = true;
    st.castShadow = true;
    g.add(st);
  }

  // Hanging glowing porch lantern
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.58), ironMat);
  bracket.position.set(0.95, 3.12, 2.72);
  const lGlass = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), windowGlow);
  lGlass.scale.set(0.88, 1.28, 0.88);
  lGlass.position.set(0.95, 2.86, 2.94);
  g.add(bracket, lGlass);

  // Helper to build recessed leaded multi-pane windows with sage-teal louvered shutters & flower boxes
  const addWindow = (x: number, y: number, z: number, rotY: number, w = 1.05, h = 1.22, hasBox = true, hasShutters = false) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.14), timberMat);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), windowGlow);
    glass.position.z = 0.02;
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.075, h, 0.2), timberMat);
    mv.position.z = 0.03;
    const mh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.075, 0.2), timberMat);
    mh.position.z = 0.03;
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.14, 0.32), stoneMat);
    sill.position.set(0, -h * 0.5 - 0.1, 0.08);
    wg.add(frame, glass, mv, mh, sill);
    if (hasShutters) {
      const shW = w * 0.36;
      for (const sx of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(shW, h + 0.06, 0.07), shutterMat);
        sh.position.set(sx * (w * 0.5 + 0.14 + shW * 0.5), 0, 0.07);
        sh.rotation.y = -sx * 0.14;
        sh.castShadow = true;
        wg.add(sh);
        // Subtle louver slats
        for (const ly of [-0.32, -0.1, 0.12, 0.34]) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(shW * 0.78, 0.04, 0.09), timberMat);
          slat.position.set(sx * (w * 0.5 + 0.14 + shW * 0.5), ly * h, 0.08);
          slat.rotation.y = -sx * 0.14;
          wg.add(slat);
        }
      }
    }
    if (hasBox) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.24, 0.38), timberMat);
      box.position.set(0, -h * 0.5 - 0.26, 0.22);
      wg.add(box);
      const cardMat = new THREE.MeshStandardMaterial({ map: greenLeafTex, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.78 });
      const bMat = new THREE.MeshStandardMaterial({ map: blossomTex, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.72 });
      const cGeo = new THREE.PlaneGeometry(0.65, 0.58);
      for (const fx of [-w * 0.32, 0, w * 0.32]) {
        const lc = new THREE.Mesh(cGeo, fx === 0 ? bMat : cardMat);
        lc.position.set(fx, -h * 0.5 - 0.05, 0.36);
        wg.add(lc);
      }
    }
    g.add(wg);
  };

  addWindow(-1.85, 2.28, 2.48, 0, 1.08, 1.24, true, true);
  addWindow(1.85, 2.28, 2.48, 0, 1.08, 1.24, true, true);
  // Warm front attic arched window in gable
  addWindow(0, 4.98, 2.49, 0, 1.0, 1.15, false, true);
  // Side bay windows facing the right tea terrace!
  addWindow(3.18, 2.25, 0.85, Math.PI / 2, 1.45, 1.32, true, true);
  addWindow(3.18, 2.25, -1.15, Math.PI / 2, 0.92, 1.15, true, true);
  // Left side cozy window
  addWindow(-3.18, 2.25, 0, -Math.PI / 2, 1.1, 1.18, true, true);

  // Second-floor carved timber balcony & balustrade overlooking the sunlit garden courtyard
  const balcony = new THREE.Group();
  balcony.position.set(0, 4.02, 2.95);
  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.18, 1.05), timberMat);
  bDeck.castShadow = true;
  bDeck.receiveShadow = true;
  balcony.add(bDeck);
  // Diagonal supporting corbel brackets anchored against plaster wall
  for (const bx of [-1.05, 0, 1.05]) {
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), timberMat);
    corbel.position.set(bx, -0.32, -0.2);
    corbel.rotation.x = 0.72;
    corbel.castShadow = true;
    balcony.add(corbel);
  }
  // Top handrail + corner finials + slender vertical balusters
  const railFront = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.1, 0.14), timberMat);
  railFront.position.set(0, 0.86, 0.45);
  railFront.castShadow = true;
  balcony.add(railFront);
  for (const sx of [-1.26, 1.26]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.98, 0.14), timberMat);
    post.position.set(sx, 0.48, 0.45);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), brassMat);
    finial.position.set(sx, 1.02, 0.45);
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.95), timberMat);
    sideRail.position.set(sx, 0.86, -0.02);
    balcony.add(post, finial, sideRail);
  }
  for (let i = -5; i <= 5; i++) {
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.78, 8), shutterMat);
    bal.position.set(i * 0.21, 0.44, 0.45);
    balcony.add(bal);
  }
  // Small draped blossom planter along balcony rail
  const bPlanter = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.2, 0.26), timberMat);
  bPlanter.position.set(0, 0.92, 0.56);
  balcony.add(bPlanter);
  const balCardGeo = new THREE.PlaneGeometry(0.48, 0.42);
  const balLeafMat = new THREE.MeshStandardMaterial({ map: greenLeafTex, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.78 });
  const balBlosMat = new THREE.MeshStandardMaterial({ map: blossomTex, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.72 });
  for (const fx of [-0.32, 0, 0.32]) {
    const fc = new THREE.Mesh(balCardGeo, fx === 0 ? balBlosMat : balLeafMat);
    fc.position.set(fx, 1.12, 0.6);
    balcony.add(fc);
  }
  g.add(balcony);

  return g;
}

// Gnarled, sprawling hero cherry blossom or emerald oak tree with multi-order curved branches
// and 130+ overlapping feathery painted blossom spray cards (zero spheres/blobs!)
function createHeroBotanicalTree(
  foliageHex: string,
  barkPbr: PbrTextureSet,
  sprayTex: THREE.CanvasTexture,
  scale = 1.0,
  cardCount = 135,
  leanX = 0.0,
  leanZ = 0.0
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = makePbrMat(barkPbr, 1.5, { metalness: 0.0 });

  // Deeply flared grasping roots
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * Math.PI * 2 + 0.15;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.22, 0.88, Math.sin(a) * 0.22),
      new THREE.Vector3(Math.cos(a) * 0.72, 0.34, Math.sin(a) * 0.72),
      new THREE.Vector3(Math.cos(a) * 1.35, -0.05, Math.sin(a) * 1.35),
    ]);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.16, 9, false), trunkMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  // Twisted organic main trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(0.14 + leanX * 0.2, 1.25, 0.08 + leanZ * 0.2),
    new THREE.Vector3(-0.08 + leanX * 0.55, 2.55, -0.06 + leanZ * 0.55),
    new THREE.Vector3(leanX, 3.65, leanZ),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 20, 0.36, 14, false), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 6 sprawling primary boughs + 12 secondary fine branches
  const anchors: THREE.Vector3[] = [];
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2 + 0.3;
    const startY = 2.6 + (b % 3) * 0.34;
    const spread = 2.35 + (b % 2) * 0.75;
    const mid = new THREE.Vector3(
      leanX * 0.7 + Math.cos(a) * spread * 0.58,
      startY + 0.92,
      leanZ * 0.7 + Math.sin(a) * spread * 0.58
    );
    const tip = new THREE.Vector3(
      leanX + Math.cos(a) * spread,
      startY + 1.65 + (b % 2) * 0.38,
      leanZ + Math.sin(a) * spread
    );
    const bCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(leanX * 0.55, startY, leanZ * 0.55), mid, tip]);
    const bm = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 12, 0.145, 9, false), trunkMat);
    bm.castShadow = true;
    g.add(bm);
    anchors.push(mid.clone().add(new THREE.Vector3(0, 0.45, 0)), tip);

    for (const side of [-1, 1]) {
      const sa = a + side * 0.62;
      const st = new THREE.Vector3(mid.x + Math.cos(sa) * 1.15, mid.y + 0.85, mid.z + Math.sin(sa) * 1.15);
      const sc = new THREE.CatmullRomCurve3([mid, st]);
      const sm = new THREE.Mesh(new THREE.TubeGeometry(sc, 7, 0.075, 7, false), trunkMat);
      g.add(sm);
      anchors.push(st);
    }
  }
  anchors.push(new THREE.Vector3(leanX, 5.2, leanZ));

  // Dense volumetric canopy of curved alpha-cutout painted blossom/leaf spray cards
  const cardGeo = createCurvedCardGeo(1.92, 1.82, 0.32);
  const cardMat = new THREE.MeshStandardMaterial({
    map: sprayTex,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.74,
    metalness: 0.0,
    emissive: foliageHex,
    emissiveIntensity: 0.08,
  });
  const inst = new THREE.InstancedMesh(cardGeo, cardMat, cardCount);
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const baseCol = new THREE.Color(foliageHex);
  const tint = new THREE.Color();
  for (let i = 0; i < cardCount; i++) {
    const anchor = anchors[i % anchors.length];
    const seed = i * 9.7 + foliageHex.charCodeAt(2);
    const th = prand(seed) * Math.PI * 2;
    const rr = 0.2 + prand(seed + 1) * 1.15;
    const px = anchor.x + Math.cos(th) * rr;
    const py = anchor.y + (prand(seed + 2) - 0.36) * 1.2;
    const pz = anchor.z + Math.sin(th) * rr;
    dummy.position.set(px, py, pz);
    dummy.rotation.set(
      (prand(seed + 3) - 0.5) * 1.15,
      prand(seed + 4) * Math.PI * 2,
      (prand(seed + 5) - 0.5) * 0.9
    );
    dummy.scale.setScalar(0.8 + prand(seed + 6) * 0.52);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    const hT = Math.min(1, Math.max(0, (py - 3.0) / 3.0));
    tint.copy(baseCol).offsetHSL(0.02 * (hT - 0.5), 0.03, -0.15 + hT * 0.28);
    tint.lerp(new THREE.Color('#ffffff'), 0.58);
    inst.setColorAt(i, tint);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  g.scale.setScalar(scale);
  return g;
}

// Cozy draped white tablecloth tea table & curved wrought-iron café chairs
function createTeaTerraceSet(_woodPbr: PbrTextureSet): THREE.Group {
  const g = new THREE.Group();
  const clothMat = new THREE.MeshPhysicalMaterial({ color: '#ede3da', roughness: 0.84, sheen: 0.55, sheenColor: new THREE.Color('#ffebf3') });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a246', metalness: 0.85, roughness: 0.24 });
  const cupMat = new THREE.MeshPhysicalMaterial({ color: '#f0b8d4', roughness: 0.18, clearcoat: 1.0 });

  // Draped round tablecloth skirt profile
  const clothProfile = [
    new THREE.Vector2(0.01, 0.88),
    new THREE.Vector2(1.18, 0.88),
    new THREE.Vector2(1.24, 0.78),
    new THREE.Vector2(1.3, 0.42),
    new THREE.Vector2(1.36, 0.12),
    new THREE.Vector2(1.02, 0.08),
  ];
  const cloth = new THREE.Mesh(new THREE.LatheGeometry(clothProfile, 28), clothMat);
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  g.add(cloth);

  // Brass teapot & porcelain teacups
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), brassMat);
  teapot.scale.set(1.0, 0.82, 1.0);
  teapot.position.set(0, 1.02, 0);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.2, 8), brassMat);
  spout.position.set(0.2, 1.04, 0);
  spout.rotation.z = -0.7;
  g.add(teapot, spout);
  for (const [cx, cz] of [[-0.45, 0.35], [0.45, -0.35]]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.11, 12), cupMat);
    cup.position.set(cx, 0.94, cz);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.025, 14), clothMat);
    saucer.position.set(cx, 0.89, cz);
    g.add(cup, saucer);
  }

  // Procedural café chairs removed — replaced by real Poly Haven painted_wooden_chair_01 glTF models!

  // Iconic spotted red mushroom stool nearby (matching right corner of 01_welcome_garden.png!)
  const mGroup = new THREE.Group();
  mGroup.position.set(3.2, 0, 0.55);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.65, 14), clothMat);
  stem.position.y = 0.325;
  stem.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshPhysicalMaterial({ color: '#e64d47', roughness: 0.38, clearcoat: 0.5 })
  );
  cap.position.y = 0.58;
  cap.castShadow = true;
  mGroup.add(stem, cap);
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), clothMat);
    spot.scale.set(1, 0.35, 1);
    spot.position.set(Math.cos(a) * 0.34, 0.88 + (s % 2) * 0.1, Math.sin(a) * 0.34);
    mGroup.add(spot);
  }
  g.add(mGroup);

  return g;
}

// Sweeping curved ascending stone sky-bridge connecting behind Mochi's cottage to upper-left island!
function createCurvedSkyBridge(cobblePbr: PbrTextureSet, rockPbr: PbrTextureSet, woodPbr: PbrTextureSet): THREE.Group {
  const g = new THREE.Group();
  const deckMat = makePbrMat(cobblePbr, 1.3);
  const archMat = makePbrMat(rockPbr, 1.4, { color: '#dfd2c8' });
  const woodMat = makePbrMat(woodPbr, 1.2);

  const steps = 22;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, 0.05, -14.8),
    new THREE.Vector3(-9.5, 2.2, -19.5),
    new THREE.Vector3(-15.5, 5.4, -24.5),
    new THREE.Vector3(-22.0, 9.2, -29.0),
  ]);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const pt = curve.getPointAt(t);
    const tang = curve.getTangentAt(t);
    const yaw = Math.atan2(tang.x, tang.z);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.42, 1.65), deckMat);
    seg.position.copy(pt);
    seg.rotation.y = yaw;
    seg.castShadow = true;
    seg.receiveShadow = true;
    g.add(seg);

    // Side parapet posts & curved rails
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    for (const sx of [-1.62, 1.62]) {
      const pPos = pt.clone().addScaledVector(right, sx);
      if (i % 2 === 0) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 0.24), woodMat);
        post.position.set(pPos.x, pPos.y + 0.6, pPos.z);
        g.add(post);
      }
      if (i < steps) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 1.75), woodMat);
        rail.position.set(pPos.x, pPos.y + 1.02, pPos.z);
        rail.rotation.y = yaw;
        rail.rotation.x = -0.26;
        g.add(rail);
      }
    }
    if (i % 6 === 3) {
      const lamp = createLanternPost('#ffd87a');
      lamp.scale.setScalar(0.75);
      const lPos = pt.clone().addScaledVector(right, -1.62);
      lamp.position.set(lPos.x, lPos.y + 0.35, lPos.z);
      g.add(lamp);
    }
  }

  // Sweeping structural stone arch spine underneath bridge
  const underCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, -1.2, -14.8),
    new THREE.Vector3(-12.5, 1.0, -22.2),
    new THREE.Vector3(-22.0, 8.0, -29.0),
  ]);
  const underArch = new THREE.Mesh(new THREE.TubeGeometry(underCurve, 24, 0.68, 10, false), archMat);
  g.add(underArch);

  return g;
}

function createWelcomeGardenSkyBridgeCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, 0.05, -14.8),
    new THREE.Vector3(-9.5, 2.2, -19.5),
    new THREE.Vector3(-15.5, 5.4, -24.5),
    new THREE.Vector3(-22.0, 9.2, -29.0),
  ]);
}

// Flat crossed-card flower border helper removed — Welcome Garden now uses exclusively
// real downloaded Poly Haven 3D glTF botanical models!

function makeCollectibleOrb(colorHex: string, kind: 'dew' | 'petal' | 'clue'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 1.85,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  let geo: THREE.BufferGeometry;
  if (kind === 'dew') {
    geo = new THREE.LatheGeometry([
      new THREE.Vector2(0.01, -0.32),
      new THREE.Vector2(0.24, -0.2),
      new THREE.Vector2(0.27, 0.0),
      new THREE.Vector2(0.16, 0.22),
      new THREE.Vector2(0.01, 0.42),
    ], 18);
  } else if (kind === 'petal') {
    geo = new THREE.OctahedronGeometry(0.32, 1);
  } else {
    geo = new THREE.BoxGeometry(0.42, 0.52, 0.12);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.92;
  if (kind === 'petal') mesh.scale.set(1.25, 0.72, 0.45);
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

export function buildWelcomeGardenSlice(save: SaveData, anisotropy: number, shadowTex?: THREE.Texture): BuiltWorld {
  const cfg = WORLDS.welcome_garden;
  const root = new THREE.Group();
  const colliders: ColliderCircle[] = [];
  const interactables: WorldInteractable[] = [];
  const disposables: { dispose: () => void }[] = [];
  const waterfalls: WaterfallSystem[] = [];
  const swayTrees: THREE.Group[] = [];

  // Rich bright azure-lavender fantasy sky dome enveloping the entire valley
  const skyTex = createSkyGradientTexture('#4fa8ff', '#d6e4ff', false);
  disposables.push(skyTex);
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(260, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  root.add(skyMesh);

  // Seamless PBR Texture Suite
  const meadowPbr = createMeadowPbrSet('#5fb055', '#96dc6d', '#3e7d3c', '#ff9ec8', anisotropy, 17);
  const cobblePbr = createCobblePbrSet(anisotropy, '#e8d6c8');
  const rockPbr = createRockPbrSet('#8a7775', anisotropy);
  const barkPbr = createBarkPbrSet('#6b422d', anisotropy);
  const woodPbr = createWoodPbrSet('#8c5a3e', anisotropy);
  const plasterPbr = createPlasterPbrSet('#fff4e6', anisotropy, false);
  const marblePbr = createPlasterPbrSet('#f7efe9', anisotropy, true);
  const roofPinkPbr = createRoofShinglePbrSet('#d94180', '#f57fb2', anisotropy);
  const waterNormalTex = createWaterNormalTexture(anisotropy);
  const waterFlowTex = createWaterFlowTexture(anisotropy);
  const blossomPinkTex = createBlossomSprayTexture('#ff85c0', anisotropy);
  const emeraldOakTex = createBlossomSprayTexture('#7cc44d', anisotropy);
  const pineBoughTex = createPineBoughTexture('#3d7a52', anisotropy);
  const grassTuftTex = createGrassTuftTexture('#3e7d3c', '#96dc6d', anisotropy);
  const wildflowerTex = createWildflowerTexture(anisotropy);

  disposables.push(
    meadowPbr, cobblePbr, rockPbr, barkPbr, woodPbr, plasterPbr, marblePbr,
    roofPinkPbr, waterNormalTex, waterFlowTex, blossomPinkTex, emeraldOakTex,
    pineBoughTex, grassTuftTex, wildflowerTex
  );

  // ===== 1. CONTINUOUS BIG OPEN VALLEY LAND (river, fish, mountains, birds, farms, village huts, kids playing!) =====
  const valley = buildOpenValleyLand(
    {
      meadowMain: '#68b65c',
      meadowWarm: '#96d872',
      meadowCool: '#468c48',
      riverBankSand: '#d9c49d',
      pathEarth: '#c8ab86',
      rockColor: '#8a8286',
      snowColor: '#f4f7ff',
      riverColor: '#48b6e6',
      riverEmissive: '#166ea8',
      cloudTint: '#fff8fc',
      flowerColors: ['#ff8ec6', '#ffd166', '#d8b4ff', '#ffffff'],
      blossomHex: '#ff85c0',
      pineHex: '#3f7d52',
    },
    {
      meadowPbr,
      rockPbr,
      cobblePbr,
      woodPbr,
      barkPbr,
      plasterPbr,
      roofPinkPbr,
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

  // Cobblestone courtyard terrace fanning from left archway across cottage & fountain to right tea terrace
  const plazaMat = makePbrMat(cobblePbr, 1.45);
  plazaMat.polygonOffset = true;
  plazaMat.polygonOffsetFactor = -1;
  const courtyard = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 0.08, 42), plazaMat);
  courtyard.position.set(-1.8, 0.04, 1.2);
  courtyard.receiveShadow = true;
  root.add(courtyard);

  const terraceRight = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.08, 34), plazaMat);
  terraceRight.position.set(6.8, 0.04, 1.8);
  terraceRight.receiveShadow = true;
  root.add(terraceRight);

  // Low garden split-rail border hugging the sunlit courtyard terrace
  const woodMat = makePbrMat(woodPbr, 1.25);
  const railPts: [number, number][] = [
    [-6.5, 11.2], [-2.5, 12.6], [1.8, 12.8], [5.8, 11.6], [9.5, 9.2], [12.5, 5.2],
  ];
  for (let i = 0; i < railPts.length; i++) {
    const [px, pz] = railPts[i];
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.15, 10), woodMat);
    post.position.set(px, 0.55, pz);
    post.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), woodMat);
    finial.position.set(px, 1.18, pz);
    root.add(post, finial);
    if (i < railPts.length - 1) {
      const [nx, nz] = railPts[i + 1];
      const len = Math.hypot(nx - px, nz - pz);
      const ang = Math.atan2(nx - px, nz - pz);
      for (const ry of [0.46, 0.88]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, len), woodMat);
        bar.position.set((px + nx) * 0.5, ry, (pz + nz) * 0.5);
        bar.rotation.y = ang;
        bar.castShadow = true;
        root.add(bar);
      }
    }
  }

  // ===== 3. HERO MOCHI COTTAGE (Center Focal Landmark matching 01_welcome_garden.png!) =====
  const cottage = createHeroMochiCottage(plasterPbr, woodPbr, roofPinkPbr, cobblePbr, blossomPinkTex, emeraldOakTex);
  cottage.position.set(-1.5, 0, -5.2);
  cottage.rotation.y = 0.26;
  root.add(cottage);
  colliders.push({ x: -1.5, z: -5.2, radius: 4.15 });

  // Subtle airy chimney smoke whisper drifting high above the roofline
  const smokeMat = new THREE.MeshBasicMaterial({ color: '#f8fbff', transparent: true, opacity: 0.2, depthWrite: false });
  const smokePuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.3 + i * 0.1, 10, 8), smokeMat);
    sp.position.set(0.3, 8.6 + i * 0.9, -6.6);
    root.add(sp);
    smokePuffs.push(sp);
  }

  // ===== 4. HERO SPRAWLING CHERRY BLOSSOM TREE (Right) & EMERALD BACKDROP OAKS =====
  const sakuraHero = createHeroBotanicalTree('#ff82bd', barkPbr, blossomPinkTex, 1.38, 165, 0.55, 0.12);
  sakuraHero.position.set(9.8, 0, -4.6);
  root.add(sakuraHero);
  swayTrees.push(sakuraHero);
  colliders.push({ x: 9.8, z: -4.6, radius: 1.35 });

  const rearOakA = createHeroBotanicalTree('#78bf42', barkPbr, emeraldOakTex, 1.18, 95, -0.2, 0);
  rearOakA.position.set(-7.6, 0, -10.8);
  const rearOakB = createHeroBotanicalTree('#84cc4a', barkPbr, emeraldOakTex, 1.24, 95, 0.25, -0.1);
  rearOakB.position.set(3.2, 0, -12.6);
  const leftGardenTree = createHeroBotanicalTree('#86c94f', barkPbr, emeraldOakTex, 0.92, 70, 0, 0);
  leftGardenTree.position.set(-14.2, 0, 1.2);
  root.add(rearOakA, rearOakB, leftGardenTree);
  swayTrees.push(rearOakA, rearOakB, leftGardenTree);
  colliders.push({ x: -7.6, z: -10.8, radius: 1.15 }, { x: 3.2, z: -12.6, radius: 1.2 });

  // ===== 5. COZY TEA TERRACE & MUSHROOM STOOL (Right of Cottage) =====
  const teaSet = createTeaTerraceSet(woodPbr);
  teaSet.position.set(6.5, 0, 1.4);
  teaSet.rotation.y = -0.35;
  root.add(teaSet);
  colliders.push({ x: 6.5, z: 1.4, radius: 1.35 });

  // ===== 6. FRONT-LEFT ORNATE FLOWER ARCH (Entry Landmark) =====
  const entryArch = createFlowerArch('#ff80bc', barkPbr, blossomPinkTex);
  entryArch.position.set(-8.6, 0, 8.2);
  entryArch.rotation.y = 0.62;
  entryArch.scale.setScalar(1.25);
  root.add(entryArch);

  // ===== 7. BALLISTIC-DROPLET HEART FOUNTAIN (Sunlit Courtyard Interactable) =====
  const fountain = createDetailedHeartFountain(marblePbr, waterNormalTex, waterFlowTex);
  fountain.group.position.set(-3.2, 0, 4.4);
  fountain.group.scale.setScalar(0.86);
  root.add(fountain.group);
  disposables.push(fountain);
  colliders.push({ x: -3.2, z: 4.4, radius: 2.65 });
  interactables.push({
    id: 'wg_fountain',
    label: 'Heart Fountain',
    sublabel: 'Activate with Dew Drops',
    kind: 'fountain',
    x: -3.2,
    z: 4.4,
    radius: 4.1,
    mesh: fountain.group,
  });

  // ===== 8. NORTH TRAVEL GATE (leading toward Memory Meadows across the valley!) =====
  const travelArch = createFlowerArch(WORLDS.memory_meadows.accentHex, barkPbr, blossomPinkTex);
  travelArch.position.set(-4.5, 0, -14.8);
  travelArch.rotation.y = 0.72;
  root.add(travelArch);
  interactables.push({
    id: 'portal_memory_meadows',
    label: 'Travel to Memory Meadows',
    sublabel: WORLDS.memory_meadows.name,
    kind: 'portal',
    x: -4.5,
    z: -14.8,
    radius: 3.1,
    mesh: travelArch,
    meta: { targetWorld: 'memory_meadows' },
  });

  // ===== 11. INTERACTABLES & COLLECTIBLES (100% preserved existing gameplay!) =====
  const addOrb = (
    id: string,
    label: string,
    kind: 'dew_drop' | 'petal' | 'secret_note',
    colorHex: string,
    x: number,
    z: number,
    meta?: Record<string, string | number>,
    sublabel?: string
  ) => {
    const already = !!save.collectedItems[id];
    const orbKind = kind === 'dew_drop' ? 'dew' : kind === 'petal' ? 'petal' : 'clue';
    const mesh = makeCollectibleOrb(colorHex, orbKind);
    mesh.position.set(x, 0, z);
    mesh.visible = !already;
    root.add(mesh);
    interactables.push({ id, label, sublabel, kind, x, z, radius: 2.35, mesh, collected: already, meta });
  };

  addOrb('wg_dew_1', 'Collect Dew Drop', 'dew_drop', '#6ad8ff', -11.5, 1.5, undefined, '1 / 3');
  addOrb('wg_dew_2', 'Collect Dew Drop', 'dew_drop', '#6ad8ff', 4.6, 8.8, undefined, '2 / 3');
  addOrb('wg_dew_3', 'Collect Dew Drop', 'dew_drop', '#6ad8ff', 10.6, -1.8, undefined, '3 / 3');
  addOrb('petal_1', 'Memory Petal #1', 'petal', '#ff8dc7', -8.8, -6.5, { petalNum: 1 }, 'Reason #1');
  addOrb('wg_secret_note', 'Tucked Fountain Note', 'secret_note', '#ffd166', -5.8, 3.2, undefined, 'Secret Keepsake');

  // Welcome Star Shrine beside terrace overlook
  const shrineBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.72, 0.9, 16),
    makePbrMat(marblePbr, 0.85)
  );
  shrineBase.position.set(11.4, 0.45, 2.8);
  shrineBase.castShadow = true;
  root.add(shrineBase);
  const starMesh = createStarMesh('#ffd166', 1.18);
  starMesh.position.set(11.4, 2.32, 2.8);
  root.add(starMesh);
  colliders.push({ x: 11.4, z: 2.8, radius: 1.65 });
  interactables.push({
    id: 'wg_star_shrine',
    label: 'Welcome Star Shrine',
    sublabel: 'Claim Welcome Star',
    kind: 'star_shrine',
    x: 11.4,
    z: 2.8,
    radius: 3.3,
    mesh: starMesh,
  });

  // Procedural courtyard lantern posts replaced below by real Poly Haven street_lamp_01 / street_lamp_02 glTF models!

  // ===== 11B. OPTIONAL QUATERNIUS MEDIEVAL VILLAGE MEGAKIT (CC0) MODELS =====
  let isDisposed = false;
  const externalGroup = new THREE.Group();
  externalGroup.name = 'quaternius_medieval_village_layer';
  root.add(externalGroup);

  void placeQuaterniusVillageModels(
    'welcome_garden',
    externalGroup,
    anisotropy,
    () => isDisposed
  );

  // Drifting sunlit cherry blossom petals swirling across the garden valley
  const PETAL_COUNT = 160;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(PETAL_COUNT * 3);
  for (let i = 0; i < PETAL_COUNT; i++) {
    const a = prand(i * 3.1) * Math.PI * 2;
    const r = Math.sqrt(prand(i * 7.3)) * 28;
    pPos[i * 3] = Math.cos(a) * r;
    pPos[i * 3 + 1] = 0.8 + prand(i * 11.7) * 12;
    pPos[i * 3 + 2] = Math.sin(a) * r;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const petalPts = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: '#ffb5d8', size: 0.28, transparent: true, opacity: 0.9, depthWrite: false })
  );
  root.add(petalPts);

  const physics = createEmptyPhysics();
  physics.terrainHeight = valley.terrainHeight;
  physics.riverZones = valley.riverZones;
  physics.surfaces.push(
    createCylinderPlatformSurface('wg_courtyard', -1.8, 1.2, 8.2, 0.08),
    createCylinderPlatformSurface('wg_tea_terrace', 6.8, 1.8, 5.6, 0.08),
    ...valley.bridgeSurfaces
  );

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
      waterFlowTex.offset.y += dt * 1.05;
      fountain.update(dt, time, !!currentSave.collectedItems['wg_fountain']);
      waterfalls.forEach((wf) => wf.update(dt, time));
      valley.tick(dt, time, playerX, playerZ, playerWaving);

      // Chimney smoke curl
      smokePuffs.forEach((sp, i) => {
        const cycle = (time * 0.45 + i * 0.26) % 1.55;
        sp.position.y = 8.2 + cycle * 3.2;
        sp.position.x = 0.3 + cycle * 0.85 + Math.sin(time * 1.4 + i) * 0.32;
        sp.scale.setScalar(0.55 + cycle * 0.85);
      });

      // Gentle wind sway
      swayTrees.forEach((t, i) => {
        t.rotation.z = Math.sin(time * 0.95 + i * 1.3) * 0.018;
        t.rotation.x = Math.cos(time * 0.78 + i * 0.9) * 0.01;
      });

      const attr = petalPts.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - dt * 0.55;
        let x = attr.getX(i) + Math.sin(time * 0.9 + i) * dt * 0.35;
        if (y < 0.3) {
          y = 12.2;
          x = (prand(i * 19 + Math.floor(time)) - 0.5) * 28;
        }
        attr.setY(i, y);
        attr.setX(i, x);
      }
      attr.needsUpdate = true;

      starMesh.rotation.y += dt * 1.15;
      starMesh.position.y = 2.32 + Math.sin(time * 2.2) * 0.14;
      starMesh.visible = !currentSave.heartStars.includes('welcome_garden');

      interactables.forEach((it, i) => {
        if (['dew_drop', 'petal', 'secret_note'].includes(it.kind)) {
          it.mesh.visible = !currentSave.collectedItems[it.id];
          if (it.mesh.visible && it.mesh.children[0]) {
            it.mesh.children[0].position.y = 0.92 + Math.sin(time * 2.5 + i) * 0.16;
            it.mesh.children[0].rotation.y += dt * 1.5;
          }
        }
      });
    },
    dispose() {
      isDisposed = true;
      disposables.forEach((d) => d.dispose());
      root.traverse((obj) => {
        if (obj === externalGroup) return;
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
