import * as THREE from 'three';
import { WORLDS } from '../data/worlds';
import { ColliderCircle, SaveData, WorldId } from '../types/game';
import {
  createFlowerArch,
  createLanternPost,
  createStarMesh,
} from './props';
import {
  applyRealPbrSet,
  instantiateGltfNormalized,
  WELCOME_GARDEN_GLTF,
  WELCOME_GARDEN_PBR,
} from './externalAssets';
import {
  createBarkPbrSet,
  createBlossomSprayTexture,
  createCobblePbrSet,
  createGrassTuftTexture,
  createMeadowPbrSet,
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
  createWaterfallCascade,
  WaterfallSystem,
} from './waterSystem';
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

// Create crossed curved plane pair for 360-degree full floral clusters & grass tufts
function createCrossedCardGeo(w: number, h: number): THREE.BufferGeometry {
  const p1 = new THREE.PlaneGeometry(w, h, 1, 2);
  p1.translate(0, h * 0.46, 0);
  const p2 = p1.clone();
  p2.rotateY(Math.PI / 2);
  const p3 = p1.clone();
  p3.rotateY(Math.PI / 4);

  const parts = [p1, p2, p3];
  const vertCounts = parts.map((p) => p.attributes.position.count);
  const totalVerts = vertCounts.reduce((a, b) => a + b, 0);
  const totalIdx = parts.reduce((a, p) => a + p.index!.count, 0);

  const pos = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const norm = new Float32Array(totalVerts * 3);
  const idx = new Uint16Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  parts.forEach((p) => {
    const pArr = p.attributes.position.array as Float32Array;
    const uArr = p.attributes.uv.array as Float32Array;
    const nArr = p.attributes.normal.array as Float32Array;
    const iArr = p.index!.array;
    pos.set(pArr, vOff * 3);
    uv.set(uArr, vOff * 2);
    norm.set(nArr, vOff * 3);
    for (let k = 0; k < iArr.length; k++) idx[iOff + k] = iArr[k] + vOff;
    vOff += p.attributes.position.count;
    iOff += iArr.length;
    p.dispose();
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return geo;
}

// Organic multi-lobed sculpted floating island crag (zero flat pancake cylinder + cone!)
function createSculptedFloatingCliff(
  radius: number,
  height: number,
  meadowPbr: PbrTextureSet,
  rockPbr: PbrTextureSet,
  seed = 1
): THREE.Group {
  const g = new THREE.Group();
  const grassMat = makePbrMat(meadowPbr, 1.35, { metalness: 0.0 });
  const rockMat = makePbrMat(rockPbr, 1.55, { metalness: 0.02 });

  // Slightly undulating sculpted meadow plateau with beveled natural turf rim
  const topGeo = new THREE.CylinderGeometry(radius, radius * 0.96, 1.35, 56, 4);
  const tPos = topGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const ang = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const lobe = 1 + Math.sin(ang * 3 + seed) * 0.065 + Math.cos(ang * 5 - seed * 0.7) * 0.038;
    const edgeWave = r > radius * 0.85 ? Math.sin(ang * 9 + seed) * 0.14 : 0;
    tPos.setXYZ(i, x * lobe, y + (y < 0 ? edgeWave : 0), z * lobe);
  }
  topGeo.computeVertexNormals();
  const topMesh = new THREE.Mesh(topGeo, grassMat);
  topMesh.position.y = -0.68;
  topMesh.receiveShadow = true;
  topMesh.castShadow = true;
  g.add(topMesh);

  // Overhanging sculpted turf brow clumps hugging the rim edge
  const browGeo = new THREE.IcosahedronGeometry(1.1, 2);
  const browInst = new THREE.InstancedMesh(browGeo, grassMat, 42);
  browInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    const lobe = 1 + Math.sin(a * 3 + seed) * 0.065 + Math.cos(a * 5 - seed * 0.7) * 0.038;
    const r = radius * lobe * 0.95;
    dummy.position.set(Math.cos(a) * r, -0.45 - prand(i + seed) * 0.45, Math.sin(a) * r);
    dummy.scale.set(1.55 + prand(i * 3) * 0.65, 0.58 + prand(i * 5) * 0.42, 1.4);
    dummy.rotation.set(0, -a, prand(i * 7) * 0.25);
    dummy.updateMatrix();
    browInst.setMatrixAt(i, dummy.matrix);
  }
  browInst.instanceMatrix.needsUpdate = true;
  browInst.computeBoundingSphere();
  g.add(browInst);

  // Central sculpted faceted cliff underside mass (vertex-displaced strata!)
  const coreGeo = new THREE.CylinderGeometry(radius * 0.92, radius * 0.14, height, 28, 10);
  const cPos = coreGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const ang = Math.atan2(z, x);
    const t = (y + height * 0.5) / height;
    const jag = 0.84 + Math.sin(ang * 7 + y * 0.55 + seed) * 0.14 + Math.cos(ang * 4 - y * 0.35) * 0.1;
    const lobe = 1 + Math.sin(ang * 3 + seed) * 0.06;
    const taper = t > 0.7 ? 1 : 0.92 + Math.sin(t * Math.PI) * 0.1;
    cPos.setXYZ(i, x * jag * lobe * taper, y, z * jag * lobe * taper);
  }
  coreGeo.computeVertexNormals();
  const coreMesh = new THREE.Mesh(coreGeo, rockMat);
  coreMesh.position.y = -1.25 - height * 0.5;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  g.add(coreMesh);

  // 18 dramatic vertical faceted rock buttress spires plunging beneath the turf brow
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + prand(i + seed * 3) * 0.25;
    const lobe = 1 + Math.sin(a * 3 + seed) * 0.065;
    const r = radius * lobe * (0.62 + prand(i * 11 + seed) * 0.28);
    const h = height * (0.48 + prand(i * 17 + seed) * 0.56);
    const w = 1.9 + prand(i * 23) * 1.9;
    const spireGeo = new THREE.CylinderGeometry(w * 0.82, w * 0.16, h, 7, 4);
    const spPos = spireGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < spPos.count; v++) {
      const vx = spPos.getX(v);
      const vy = spPos.getY(v);
      const vz = spPos.getZ(v);
      const k = 0.86 + prand(v * 3.1 + i * 7.7) * 0.28;
      spPos.setXYZ(v, vx * k, vy, vz * k);
    }
    spireGeo.computeVertexNormals();
    const spire = new THREE.Mesh(spireGeo, rockMat);
    spire.position.set(Math.cos(a) * r, -1.2 - h * 0.45, Math.sin(a) * r);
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
  const wallMat = makePbrMat(plasterPbr, 0.9, { color: '#fff3e4' });
  const timberMat = makePbrMat(woodPbr, 1.35, { color: '#6b3f2b' });
  const stoneMat = makePbrMat(cobblePbr, 1.4, { color: '#cec0b4' });
  const roofMat = makePbrMat(roofPbr, 1.35, { color: '#e8528e', roughness: 0.56 });
  const roofTileAltMat = new THREE.MeshStandardMaterial({ color: '#f272a8', roughness: 0.48, metalness: 0.04 });
  const roofTileDarkMat = new THREE.MeshStandardMaterial({ color: '#c43b74', roughness: 0.52, metalness: 0.04 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e8b658', metalness: 0.86, roughness: 0.22 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#382a3d', metalness: 0.78, roughness: 0.36 });
  // Emissive > 1.0 drives subtle cinema bloom on GPU!
  const windowGlow = new THREE.MeshStandardMaterial({
    color: '#fff1b5',
    emissive: new THREE.Color('#ffaa38'),
    emissiveIntensity: 1.95,
    roughness: 0.14,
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

  // Helper to build recessed leaded multi-pane windows with shutters & flower boxes
  const addWindow = (x: number, y: number, z: number, rotY: number, w = 1.05, h = 1.22, hasBox = true) => {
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

  addWindow(-1.85, 2.28, 2.48, 0, 1.08, 1.24, true);
  addWindow(1.85, 2.28, 2.48, 0, 1.08, 1.24, true);
  // Warm front attic arched window in gable
  addWindow(0, 4.98, 2.49, 0, 1.0, 1.15, false);
  // Side bay windows facing the right tea terrace!
  addWindow(3.18, 2.25, 0.85, Math.PI / 2, 1.45, 1.32, true);
  addWindow(3.18, 2.25, -1.15, Math.PI / 2, 0.92, 1.15, true);
  // Left side cozy window
  addWindow(-3.18, 2.25, 0, -Math.PI / 2, 1.1, 1.18, true);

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
function createTeaTerraceSet(woodPbr: PbrTextureSet): THREE.Group {
  const g = new THREE.Group();
  const clothMat = new THREE.MeshPhysicalMaterial({ color: '#fff8f2', roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#ffeef6') });
  const woodMat = makePbrMat(woodPbr, 1.15);
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e8b658', metalness: 0.85, roughness: 0.22 });
  const cupMat = new THREE.MeshPhysicalMaterial({ color: '#ffd0e6', roughness: 0.16, clearcoat: 1.0 });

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

  // Two cozy wooden café chairs with curved backrests
  for (const side of [-1, 1]) {
    const ch = new THREE.Group();
    ch.position.set(side * 1.72, 0, side * 0.2);
    ch.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.07, 14), woodMat);
    seat.position.y = 0.52;
    seat.castShadow = true;
    ch.add(seat);
    for (const lx of [-0.24, 0.24]) {
      for (const lz of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.52, 6), woodMat);
        leg.position.set(lx, 0.26, lz);
        ch.add(leg);
      }
    }
    const backCurve = new THREE.TorusGeometry(0.34, 0.04, 8, 16, Math.PI);
    const back = new THREE.Mesh(backCurve, woodMat);
    back.position.set(0, 0.95, -0.3);
    back.rotation.z = 0;
    ch.add(back);
    for (const px of [-0.34, 0, 0.34]) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.44, 6), woodMat);
      sp.position.set(px, 0.74, -0.3);
      ch.add(sp);
    }
    g.add(ch);
  }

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

// Lush layered flower mound using multi-plane painted floral sprays (zero pebble flowers!)
function addFlowerGardenBorders(
  parent: THREE.Group,
  flowerTex: THREE.CanvasTexture,
  grassTex: THREE.CanvasTexture,
  spots: { x: number; z: number; spread: number; count: number; palette: string[] }[]
): { swayUniform: { value: number } } {
  const swayUniform = { value: 0 };
  const fGeo = createCrossedCardGeo(1.05, 0.96);
  const fMat = new THREE.MeshStandardMaterial({
    map: flowerTex,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  fMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = swayUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
         vec4 instW = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         transformed.x += sin(uWindTime * 1.9 + instW.x * 0.45 + instW.z * 0.35) * 0.1 * uv.y * uv.y;
         #endif`
      );
  };

  const totalF = spots.reduce((s, sp) => s + sp.count, 0);
  const fInst = new THREE.InstancedMesh(fGeo, fMat, totalF);
  fInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let idx = 0;
  spots.forEach((sp, sIdx) => {
    for (let i = 0; i < sp.count; i++) {
      const a = prand(idx * 5.3 + sIdx) * Math.PI * 2;
      const r = Math.sqrt(prand(idx * 7.1 + sIdx)) * sp.spread;
      dummy.position.set(sp.x + Math.cos(a) * r, -0.04, sp.z + Math.sin(a) * r);
      dummy.rotation.set(0, prand(idx * 3.7) * Math.PI * 2, 0);
      const sc = 0.72 + prand(idx * 11.3) * 0.68;
      dummy.scale.set(sc, sc * (0.85 + prand(idx * 13.7) * 0.4), sc);
      dummy.updateMatrix();
      fInst.setMatrixAt(idx, dummy.matrix);
      col.set(sp.palette[i % sp.palette.length]);
      fInst.setColorAt(idx, col);
      idx++;
    }
  });
  fInst.instanceMatrix.needsUpdate = true;
  if (fInst.instanceColor) fInst.instanceColor.needsUpdate = true;
  fInst.computeBoundingSphere();
  parent.add(fInst);

  // Soft grass tuft filler around garden borders
  const gGeo = createCrossedCardGeo(0.76, 0.62);
  const gMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.85 });
  const gInst = new THREE.InstancedMesh(gGeo, gMat, 160);
  for (let i = 0; i < 160; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = 6.2 + Math.sqrt((i + 0.5) / 160) * 12.2;
    dummy.position.set(Math.cos(a) * r, -0.02, Math.sin(a) * r);
    dummy.rotation.set(0, i * 1.3, 0);
    dummy.scale.setScalar(0.75 + prand(i * 4.1) * 0.55);
    dummy.updateMatrix();
    gInst.setMatrixAt(i, dummy.matrix);
  }
  gInst.instanceMatrix.needsUpdate = true;
  gInst.computeBoundingSphere();
  parent.add(gInst);

  return { swayUniform };
}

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

export function buildWelcomeGardenSlice(save: SaveData, anisotropy: number): BuiltWorld {
  const cfg = WORLDS.welcome_garden;
  const root = new THREE.Group();
  const colliders: ColliderCircle[] = [];
  const interactables: WorldInteractable[] = [];
  const disposables: { dispose: () => void }[] = [];
  const waterfalls: WaterfallSystem[] = [];
  const swayTrees: THREE.Group[] = [];

  // Rich bright azure-lavender fantasy sky dome (matching 01_welcome_garden.png!)
  const skyTex = createSkyGradientTexture('#4fa8ff', '#d6d4ff', false);
  disposables.push(skyTex);
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(210, 32, 20),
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
  const grassTuftTex = createGrassTuftTexture('#468c42', '#9ee06e', anisotropy);
  const flowerCardTex = createWildflowerTexture(anisotropy);

  disposables.push(
    meadowPbr, cobblePbr, rockPbr, barkPbr, woodPbr, plasterPbr, marblePbr,
    roofPinkPbr, waterNormalTex, waterFlowTex, blossomPinkTex, emeraldOakTex,
    grassTuftTex, flowerCardTex
  );

  // ===== 1. ORGANIC SCULPTED FLOATING ISLAND =====
  const mainIsland = createSculptedFloatingCliff(cfg.islandRadius, 15.5, meadowPbr, rockPbr, 3);
  root.add(mainIsland);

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

  // Curved entry stone staircase climbing from front-left cliff up through the flower arch (matching 01_welcome_garden.png!)
  for (let s = 0; s < 6; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.96), plazaMat);
    step.position.set(-9.6 - s * 0.45, -0.15 - s * 0.46, 9.8 + s * 0.72);
    step.rotation.y = 0.55;
    step.castShadow = true;
    step.receiveShadow = true;
    root.add(step);
  }

  // ===== 2. CONNECTED SPLIT-RAIL TERRACE BALUSTRADE & FRONT WATERFALL =====
  const woodMat = makePbrMat(woodPbr, 1.25);
  const railPts: [number, number][] = [
    [-6.5, 11.2], [-2.5, 12.6], [1.8, 12.8], [5.8, 11.6], [9.5, 9.2], [12.5, 5.2], [13.5, 0.5], [12.2, -4.5],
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

  // Front cascading waterfall plunging dramatically from the stone lip right beneath the railing!
  const frontWaterfall = createWaterfallCascade(4.2, 22, waterFlowTex);
  frontWaterfall.group.position.set(3.2, -10.6, 13.6);
  frontWaterfall.group.rotation.y = 0.22;
  root.add(frontWaterfall.group);
  waterfalls.push(frontWaterfall);

  // ===== 3. HERO MOCHI COTTAGE (Center Focal Landmark matching 01_welcome_garden.png!) =====
  const cottage = createHeroMochiCottage(plasterPbr, woodPbr, roofPinkPbr, cobblePbr, blossomPinkTex, emeraldOakTex);
  cottage.position.set(-1.5, 0, -5.2);
  cottage.rotation.y = 0.26;
  root.add(cottage);
  colliders.push({ x: -1.5, z: -5.2, radius: 4.15 });

  // Soft billowing chimney smoke drifting upward
  const smokeMat = new THREE.MeshBasicMaterial({ color: '#f8fbff', transparent: true, opacity: 0.44, depthWrite: false });
  const smokePuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.42 + i * 0.14, 12, 10), smokeMat);
    sp.position.set(0.3, 8.2 + i * 0.9, -6.6);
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

  // ===== 8. NORTH TRAVEL GATE & SWEEPING CURVED SKY-BRIDGE =====
  const skyBridge = createCurvedSkyBridge(cobblePbr, rockPbr, woodPbr);
  root.add(skyBridge);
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

  // ===== 9. BACKGROUND FLOATING ISLANDS & TALL WATERFALL (Authentic Depth Layers!) =====
  const bgLeft = createSculptedFloatingCliff(11.5, 22, meadowPbr, rockPbr, 9);
  bgLeft.position.set(-28, 10.5, -34);
  const bgLeftFall = createWaterfallCascade(5.2, 28, waterFlowTex);
  bgLeftFall.group.position.set(-24, -1.5, -24.5);
  bgLeftFall.group.rotation.y = 0.3;
  root.add(bgLeft, bgLeftFall.group);
  waterfalls.push(bgLeftFall);

  const bgRight = createSculptedFloatingCliff(9.8, 18, meadowPbr, rockPbr, 15);
  bgRight.position.set(27, 8.8, -28);
  const bgRightTree = createHeroBotanicalTree('#80c44b', barkPbr, emeraldOakTex, 1.0, 55, 0, 0);
  bgRightTree.position.set(26, 9.0, -26);
  root.add(bgRight, bgRightTree);

  // ===== 10. OVERFLOWING FLOWER GARDENS & HANGING IVY CURTAINS =====
  const flowerPalette = ['#ff85c0', '#ffafd4', '#fff5f8', '#c99eff', '#ffcf6b', '#ff8e7a'];
  const gardenFlora = addFlowerGardenBorders(root, flowerCardTex, grassTuftTex, [
    { x: -10.5, z: 6.5, spread: 4.4, count: 65, palette: flowerPalette },
    { x: -5.5, z: 11.2, spread: 3.8, count: 55, palette: flowerPalette },
    { x: 6.8, z: 8.6, spread: 3.2, count: 40, palette: flowerPalette },
    { x: 1.5, z: -1.6, spread: 2.2, count: 24, palette: flowerPalette },
    { x: -5.8, z: -2.2, spread: 2.4, count: 28, palette: flowerPalette },
    { x: 12.2, z: -0.5, spread: 2.8, count: 32, palette: flowerPalette },
  ]);

  // Cascading ivy curtains draping straight off the front cliff edge!
  const ivyCardGeo = createCurvedCardGeo(1.75, 2.8, 0.25);
  const ivyMat = new THREE.MeshStandardMaterial({ map: emeraldOakTex, alphaTest: 0.28, side: THREE.DoubleSide, roughness: 0.8 });
  const ivyDrapeList: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const a = -0.3 + (i / 16) * Math.PI * 1.3;
    const rx = Math.cos(a) * (cfg.islandRadius - 0.5);
    const rz = Math.sin(a) * (cfg.islandRadius - 0.5);
    const ivy = new THREE.Mesh(ivyCardGeo, ivyMat);
    ivy.position.set(rx, -1.6 - (i % 3) * 0.55, rz);
    ivy.lookAt(rx * 2, -1.6, rz * 2);
    root.add(ivy);
    ivyDrapeList.push(ivy);
  }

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

  // Glowing decorative garden lantern posts
  for (const [lx, lz] of [[-5.6, 7.6], [1.6, 8.2], [4.2, -2.5]]) {
    const l = createLanternPost('#ffd27a');
    l.position.set(lx, 0, lz);
    root.add(l);
  }

  // ===== 11B. VERIFIED CC0 POLY HAVEN 2K PBR UPGRADE & REAL glTF 3D MODELS =====
  let isDisposed = false;
  const externalGroup = new THREE.Group();
  externalGroup.name = 'jeetu_cc0_gltf_layer';
  root.add(externalGroup);

  // Swap real 2K CC0 Poly Haven PBR texture sets (Diffuse + Normal GL + Roughness)
  // onto every matching material in the scene while keeping procedural fallback until loaded.
  const upgradedMats = new Set<THREE.MeshStandardMaterial>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => {
      const sm = m as THREE.MeshStandardMaterial;
      if (!sm.isMeshStandardMaterial || upgradedMats.has(sm)) return;
      if (sm.map === meadowPbr.map) {
        upgradedMats.add(sm);
        void applyRealPbrSet(sm, WELCOME_GARDEN_PBR.grassGround, 6, 6, anisotropy, {
          normalScale: 1.15,
          tintHex: '#92df7d',
          isDisposed: () => isDisposed,
        });
      } else if (sm.map === cobblePbr.map) {
        upgradedMats.add(sm);
        void applyRealPbrSet(sm, WELCOME_GARDEN_PBR.cobblestone, 4, 4, anisotropy, {
          normalScale: 1.25,
          tintHex: '#f5e7dc',
          isDisposed: () => isDisposed,
        });
      } else if (sm.map === rockPbr.map) {
        upgradedMats.add(sm);
        void applyRealPbrSet(sm, WELCOME_GARDEN_PBR.cliffSide, 3, 2, anisotropy, {
          normalScale: 1.35,
          tintHex: '#c7b8b2',
          isDisposed: () => isDisposed,
        });
      } else if (sm.map === marblePbr.map) {
        upgradedMats.add(sm);
        void applyRealPbrSet(sm, WELCOME_GARDEN_PBR.marble, 2, 2, anisotropy, {
          normalScale: 0.72,
          tintHex: '#faf2ec',
          isDisposed: () => isDisposed,
        });
      } else if (sm.map === roofPinkPbr.map) {
        upgradedMats.add(sm);
        void applyRealPbrSet(sm, WELCOME_GARDEN_PBR.clayRoofTiles, 3, 3, anisotropy, {
          normalScale: 1.25,
          tintHex: '#f26ba2',
          isDisposed: () => isDisposed,
        });
      } else if (sm.map === plasterPbr.map) {
        upgradedMats.add(sm);
        void applyRealPbrSet(sm, WELCOME_GARDEN_PBR.clayPlaster, 2, 2, anisotropy, {
          normalScale: 0.75,
          tintHex: '#fff6ea',
          isDisposed: () => isDisposed,
        });
      } else if (sm.map === barkPbr.map) {
        upgradedMats.add(sm);
        void applyRealPbrSet(sm, WELCOME_GARDEN_PBR.barkBrown, 2, 4, anisotropy, {
          normalScale: 1.35,
          tintHex: '#ab8068',
          isDisposed: () => isDisposed,
        });
      } else if (sm.map === woodPbr.map) {
        upgradedMats.add(sm);
        void applyRealPbrSet(sm, WELCOME_GARDEN_PBR.woodPlanks, 2, 2, anisotropy, {
          normalScale: 1.1,
          tintHex: '#c99b7b',
          isDisposed: () => isDisposed,
        });
      }
    });
  });

  // Stream & ground all 9 real CC0 Poly Haven glTF 3D models organically in Welcome Garden
  const placeGltfBatch = async (
    url: string,
    placements: { x: number; y?: number; z: number; h: number; rotY?: number; tint?: string; emissive?: string; emissiveIntensity?: number }[]
  ) => {
    for (const pl of placements) {
      if (isDisposed) return;
      try {
        const inst = await instantiateGltfNormalized(url, pl.h, {
          anisotropy,
          castShadow: pl.h >= 0.45,
          receiveShadow: true,
          tintHex: pl.tint,
          emissiveHex: pl.emissive,
          emissiveIntensity: pl.emissiveIntensity,
        });
        if (isDisposed) return;
        inst.position.set(pl.x, pl.y ?? 0, pl.z);
        inst.rotation.y = pl.rotY ?? 0;
        externalGroup.add(inst);
      } catch (err) {
        console.warn('[JEETU Assets] Could not place glTF asset:', url, err);
      }
    }
  };

  // Real 3D ornate round garden coffee table (overlook lounge beside tea terrace)
  void placeGltfBatch(WELCOME_GARDEN_GLTF.coffeeTableRound, [
    { x: 8.8, z: 5.8, h: 0.78, rotY: 0.5 },
  ]);

  // Real 3D ceramic planters flanking cottage steps & entry arch
  void placeGltfBatch(WELCOME_GARDEN_GLTF.ceramicPot, [
    { x: -3.2, z: -2.0, h: 0.76, rotY: 0.4 },
    { x: 0.85, z: -1.1, h: 0.72, rotY: 1.9 },
    { x: -7.1, z: 9.2, h: 0.68, rotY: 0.8 },
    { x: 5.4, z: 0.1, h: 0.66, rotY: 2.3 },
  ]);

  // Real 3D ornate brass pots beside tea terrace & Welcome Star Shrine
  void placeGltfBatch(WELCOME_GARDEN_GLTF.brassPot, [
    { x: 8.3, z: 2.9, h: 0.56, rotY: 0.6 },
    { x: 10.1, z: 4.15, h: 0.62, rotY: -0.5 },
    { x: -4.9, z: 6.1, h: 0.5, rotY: 1.1 },
  ]);

  // Real 3D ornate brass diya lanterns glowing warm gold at cottage porch, steps & fountain
  void placeGltfBatch(WELCOME_GARDEN_GLTF.brassLantern, [
    { x: -0.65, y: 0.08, z: -1.9, h: 0.42, rotY: 0.2, emissive: '#ffbb4a', emissiveIntensity: 1.65 },
    { x: 1.25, y: 0.08, z: -1.3, h: 0.42, rotY: -0.4, emissive: '#ffbb4a', emissiveIntensity: 1.65 },
    { x: 8.8, y: 0.78, z: 5.8, h: 0.28, rotY: 0.5, emissive: '#ffbb4a', emissiveIntensity: 1.8 },
    { x: -6.9, y: 0.04, z: 6.8, h: 0.4, rotY: 0.9, emissive: '#ffbb4a', emissiveIntensity: 1.6 },
    { x: 2.5, y: 0.04, z: 10.8, h: 0.38, rotY: 1.4, emissive: '#ffbb4a', emissiveIntensity: 1.6 },
  ]);

  // Real 3D mossy rock clusters anchoring the waterfall edge, stairs & garden borders
  void placeGltfBatch(WELCOME_GARDEN_GLTF.rockMossSet, [
    { x: 0.8, z: 12.1, h: 0.85, rotY: 0.4 },
    { x: 5.4, z: 10.8, h: 0.92, rotY: 1.8 },
    { x: -11.4, z: 4.8, h: 1.05, rotY: 2.5 },
    { x: -12.8, z: -3.2, h: 1.18, rotY: 0.9 },
    { x: 11.8, z: -3.4, h: 1.1, rotY: 1.2 },
    { x: -6.2, z: -9.8, h: 0.95, rotY: 2.1 },
  ]);

  // Real 3D lush ferns nestled under trees, behind rocks & beside stone stairs
  void placeGltfBatch(WELCOME_GARDEN_GLTF.fern, [
    { x: 8.6, z: -3.2, h: 0.88, rotY: 0.3 },
    { x: 10.9, z: -3.8, h: 0.96, rotY: 2.0 },
    { x: -6.8, z: -8.6, h: 0.82, rotY: 1.1 },
    { x: -10.8, z: 5.8, h: 0.78, rotY: 2.7 },
    { x: -4.2, z: 10.6, h: 0.74, rotY: 0.6 },
    { x: 4.2, z: 10.2, h: 0.8, rotY: 1.5 },
    { x: 11.6, z: 0.2, h: 0.82, rotY: 3.1 },
  ]);

  // Real 3D velvety moss cushions hugging boulders, fountain base & shaded roots
  void placeGltfBatch(WELCOME_GARDEN_GLTF.moss, [
    { x: -5.4, z: 4.2, h: 0.28, rotY: 0.4 },
    { x: -1.1, z: 5.8, h: 0.26, rotY: 1.6 },
    { x: -10.2, z: 4.6, h: 0.34, rotY: 2.2 },
    { x: 9.4, z: -4.1, h: 0.36, rotY: 0.8 },
    { x: 2.2, z: 11.8, h: 0.32, rotY: 1.3 },
    { x: 6.2, z: 9.8, h: 0.3, rotY: 2.8 },
  ]);

  // Real 3D wildflowers (Empodium & Ursinia) woven organically along garden borders & terrace edges
  void placeGltfBatch(WELCOME_GARDEN_GLTF.flowerEmpodium, [
    { x: -9.8, z: 6.4, h: 0.46, rotY: 0.5 },
    { x: -7.8, z: 9.8, h: 0.5, rotY: 1.4, tint: '#ffc6e0' },
    { x: -5.6, z: 10.8, h: 0.48, rotY: 2.2 },
    { x: 5.8, z: 9.2, h: 0.46, rotY: 0.9, tint: '#ffe3ec' },
    { x: 7.4, z: 7.8, h: 0.52, rotY: 1.9 },
    { x: -5.2, z: -2.0, h: 0.44, rotY: 2.6, tint: '#ffbfd9' },
    { x: 2.4, z: -1.4, h: 0.44, rotY: 0.3 },
    { x: 11.4, z: 0.9, h: 0.48, rotY: 1.7, tint: '#e4ccff' },
  ]);
  void placeGltfBatch(WELCOME_GARDEN_GLTF.flowerUrsinia, [
    { x: -10.6, z: 7.2, h: 0.52, rotY: 0.8 },
    { x: -6.4, z: 10.6, h: 0.54, rotY: 1.7, tint: '#ff9ec8' },
    { x: -2.1, z: 11.8, h: 0.5, rotY: 2.6 },
    { x: 6.6, z: 8.6, h: 0.54, rotY: 0.2, tint: '#ffd6eb' },
    { x: 11.2, z: -0.9, h: 0.52, rotY: 1.2 },
    { x: 1.8, z: -2.2, h: 0.46, rotY: 2.9, tint: '#ffb5d8' },
    { x: -6.1, z: -1.4, h: 0.48, rotY: 0.6 },
    { x: -11.9, z: 3.1, h: 0.54, rotY: 2.0 },
  ]);

  // ===== 11C. ADDITIONAL NO-REGISTRATION CC0 GARDEN FURNITURE, LANTERNS & BOTANICALS =====
  // Real 3D painted wooden garden benches facing Heart Fountain & front waterfall overlook
  void placeGltfBatch(WELCOME_GARDEN_GLTF.woodenBench, [
    { x: -6.4, z: 5.2, h: 0.92, rotY: 1.35 },
    { x: 1.8, z: 10.6, h: 0.92, rotY: 3.05 },
  ]);
  colliders.push({ x: -6.4, z: 5.2, radius: 0.95 }, { x: 1.8, z: 10.6, radius: 0.95 });

  // Real 3D outdoor café table & chair set beside the right cherry blossom terrace
  void placeGltfBatch(WELCOME_GARDEN_GLTF.outdoorTableSet, [
    { x: 8.4, z: -0.4, h: 0.95, rotY: -0.45 },
  ]);
  colliders.push({ x: 8.4, z: -0.4, radius: 1.25 });

  // Real 3D cottage wooden lanterns softly glowing near entry stairs, porch & sky-bridge arch
  void placeGltfBatch(WELCOME_GARDEN_GLTF.woodenLantern, [
    { x: -8.9, z: 10.1, h: 0.56, rotY: 0.6, emissive: '#ffbc52', emissiveIntensity: 1.45 },
    { x: -3.6, z: -1.7, h: 0.54, rotY: 0.25, emissive: '#ffbc52', emissiveIntensity: 1.45 },
    { x: -2.8, z: -13.1, h: 0.56, rotY: -0.4, emissive: '#ffbc52', emissiveIntensity: 1.45 },
  ]);

  // Real 3D wooden planter boxes, potted plants, watering can, bucket & ceramic vase
  void placeGltfBatch(WELCOME_GARDEN_GLTF.planterBox, [
    { x: -2.8, z: -2.55, h: 0.58, rotY: 0.26 },
    { x: 1.9, z: -1.45, h: 0.58, rotY: 0.26 },
    { x: 4.9, z: 10.2, h: 0.56, rotY: -0.58 },
  ]);
  void placeGltfBatch(WELCOME_GARDEN_GLTF.pottedPlant, [
    { x: -0.95, z: -2.05, h: 0.92, rotY: 0.4 },
    { x: 3.1, z: -2.5, h: 0.98, rotY: 1.8 },
    { x: 6.2, z: -0.4, h: 0.88, rotY: 2.5 },
  ]);
  void placeGltfBatch(WELCOME_GARDEN_GLTF.wateringCan, [
    { x: -4.45, z: -2.8, h: 0.42, rotY: 0.9 },
  ]);
  void placeGltfBatch(WELCOME_GARDEN_GLTF.woodenBucket, [
    { x: -1.05, z: 5.55, h: 0.48, rotY: 1.2 },
  ]);
  void placeGltfBatch(WELCOME_GARDEN_GLTF.ceramicVase, [
    { x: 8.8, y: 0.78, z: 5.8, h: 0.34, rotY: 0.5 },
    { x: 11.4, y: 0.9, z: 3.55, h: 0.36, rotY: 2.0 },
  ]);

  // Real 3D sunburst gazanias, lilac-blue periwinkle & branching rooibos garden shrubs
  void placeGltfBatch(WELCOME_GARDEN_GLTF.flowerGazania, [
    { x: -10.1, z: 4.9, h: 0.46, rotY: 0.3 },
    { x: -4.8, z: 11.3, h: 0.5, rotY: 1.9 },
    { x: 3.6, z: 10.9, h: 0.48, rotY: 2.8, tint: '#ffd6e6' },
    { x: 8.9, z: 7.4, h: 0.5, rotY: 0.7 },
    { x: 12.1, z: 1.8, h: 0.48, rotY: 1.6 },
    { x: -7.2, z: -3.6, h: 0.46, rotY: 2.4, tint: '#ffe0ee' },
  ]);
  void placeGltfBatch(WELCOME_GARDEN_GLTF.periwinkle, [
    { x: -11.4, z: 6.8, h: 0.52, rotY: 0.6 },
    { x: -7.1, z: 10.8, h: 0.5, rotY: 1.5 },
    { x: 0.1, z: 12.2, h: 0.52, rotY: 2.3 },
    { x: 7.2, z: 9.1, h: 0.54, rotY: 0.9 },
    { x: 11.8, z: -1.8, h: 0.52, rotY: 2.7 },
    { x: -5.8, z: -8.2, h: 0.5, rotY: 1.2 },
  ]);
  void placeGltfBatch(WELCOME_GARDEN_GLTF.shrubRooibos, [
    { x: -12.6, z: 1.8, h: 1.22, rotY: 0.5 },
    { x: -9.8, z: -7.2, h: 1.32, rotY: 1.7 },
    { x: 4.8, z: -9.8, h: 1.25, rotY: 2.4 },
    { x: 12.4, z: -4.2, h: 1.18, rotY: 0.9 },
    { x: 10.4, z: 6.8, h: 1.05, rotY: 3.0 },
  ]);

  // ===== 12. BILLOWY LILAC-CREAM CLOUD SEA =====
  const clouds = new THREE.Group();
  const cloudBrightMat = new THREE.MeshStandardMaterial({ color: '#fff8ff', roughness: 0.92, metalness: 0.0 });
  const cloudShadowMat = new THREE.MeshStandardMaterial({ color: '#c4c8f0', roughness: 0.95, metalness: 0.0 });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const d = 18 + (i % 4) * 16 + prand(i * 5) * 12;
    const cg = new THREE.Group();
    cg.position.set(Math.cos(a) * d, -14.5 - (i % 3) * 4.5, Math.sin(a) * d);
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(4.2 + (j % 2) * 1.9, 2),
        j === 0 ? cloudShadowMat : cloudBrightMat
      );
      puff.scale.set(1.45, 0.56, 1.25);
      puff.position.set((j - 1.5) * 3.8, (j % 2) * 1.1, (prand(i + j) - 0.5) * 2.5);
      cg.add(puff);
    }
    clouds.add(cg);
  }
  root.add(clouds);

  // Drifting sunlit cherry blossom petals swirling across the garden
  const PETAL_COUNT = 160;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(PETAL_COUNT * 3);
  for (let i = 0; i < PETAL_COUNT; i++) {
    const a = prand(i * 3.1) * Math.PI * 2;
    const r = Math.sqrt(prand(i * 7.3)) * cfg.islandRadius * 1.1;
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

  return {
    root,
    colliders,
    interactables,
    islandRadius: cfg.islandRadius - 1.5,
    skyMesh,
    tick(dt: number, time: number, currentSave: SaveData) {
      waterFlowTex.offset.y += dt * 1.05;
      gardenFlora.swayUniform.value = time;
      fountain.update(dt, time, !!currentSave.collectedItems['wg_fountain']);
      waterfalls.forEach((wf) => wf.update(dt, time));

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
      ivyDrapeList.forEach((ivy, i) => {
        ivy.rotation.z = Math.sin(time * 1.35 + i * 0.7) * 0.055;
      });

      clouds.rotation.y += dt * 0.008;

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
