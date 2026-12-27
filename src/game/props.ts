import * as THREE from 'three';
import {
  createBarkPbrSet,
  createBlossomSprayTexture,
  createPineBoughTexture,
  createPlasterPbrSet,
  createRoofShinglePbrSet,
  createStripedAwningTexture,
  createWoodPbrSet,
  PbrTextureSet,
} from './textures';

export interface SharedPropAssets {
  barkPbr: PbrTextureSet;
  woodPbr: PbrTextureSet;
  plasterPbr: PbrTextureSet;
  marblePbr: PbrTextureSet;
  roofPinkPbr: PbrTextureSet;
  roofRedPbr: PbrTextureSet;
  cobblePbr: PbrTextureSet;
  blossomPinkTex: THREE.CanvasTexture;
  blossomPurpleTex: THREE.CanvasTexture;
  pineBoughTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createHeartGeometry(scale = 0.5, depth = 0.16): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.6 * scale);
  s.bezierCurveTo(0.85 * scale, -0.1 * scale, 1.0 * scale, 0.72 * scale, 0.45 * scale, 0.85 * scale);
  s.bezierCurveTo(0.18 * scale, 0.92 * scale, 0, 0.68 * scale, 0, 0.5 * scale);
  s.bezierCurveTo(0, 0.68 * scale, -0.18 * scale, 0.92 * scale, -0.45 * scale, 0.85 * scale);
  s.bezierCurveTo(-1.0 * scale, 0.72 * scale, -0.85 * scale, -0.1 * scale, 0, -0.6 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.055 * scale,
    bevelSize: 0.045 * scale,
    bevelSegments: 4,
  });
  geo.center();
  return geo;
}

// Softly arched curved leaf/blossom card geometry so alpha-cutout sprays catch volumetric light!
function createCurvedCardGeometry(w: number, h: number, arch = 0.22): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(w, h, 2, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const curve = -arch * ((x / (w * 0.5)) ** 2 + (y / (h * 0.5)) ** 2) * 0.45;
    pos.setZ(i, curve);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeStandardPbrMat(pbr: PbrTextureSet, normalStrength = 0.95, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(normalStrength, normalStrength),
    roughnessMap: pbr.roughnessMap,
    roughness: 1.0,
    ...extra,
  });
}

// Helper for deterministic pseudo-random in model assembly
function prand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// ===== BOTANICAL BLOSSOM TREE: Curved Bark Trunk + Forked Branches + 56 Instanced Painted Blossom Cards! =====
export function createBlossomTree(
  foliageHex = '#ff8ec6',
  scale = 1.0,
  barkPbr?: PbrTextureSet,
  customSprayTex?: THREE.CanvasTexture
): THREE.Group {
  const g = new THREE.Group();
  const ownedBark = barkPbr ?? createBarkPbrSet('#6a4534', 4);
  const sprayTex = customSprayTex ?? createBlossomSprayTexture(foliageHex, 4);
  const trunkMat = makeStandardPbrMat(ownedBark, 1.35, { metalness: 0.0 });

  // 5 organic flared roots gripping the soil
  for (let r = 0; r < 5; r++) {
    const a = (r / 5) * Math.PI * 2 + 0.2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.14, 0.72, Math.sin(a) * 0.14),
      new THREE.Vector3(Math.cos(a) * 0.48, 0.26, Math.sin(a) * 0.48),
      new THREE.Vector3(Math.cos(a) * 0.92, -0.02, Math.sin(a) * 0.92),
    ]);
    const root = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.125, 8, false), trunkMat);
    root.castShadow = true;
    root.receiveShadow = true;
    g.add(root);
  }

  // Tapered organic curved main trunk via CatmullRomCurve3 + TubeGeometry
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(0.08, 0.95, 0.05),
    new THREE.Vector3(-0.08, 2.05, -0.05),
    new THREE.Vector3(0.04, 3.05, 0.03),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.27, 12, false), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Forked primary & secondary boughs reaching naturally into canopy volume
  const branchTips: THREE.Vector3[] = [new THREE.Vector3(0, 4.15, 0)];
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2 + 0.35;
    const startY = 2.0 + (b % 3) * 0.36;
    const reach = 1.45 + (b % 2) * 0.42;
    const mid = new THREE.Vector3(Math.cos(a) * reach * 0.55, startY + 0.65, Math.sin(a) * reach * 0.55);
    const tip = new THREE.Vector3(Math.cos(a) * reach, startY + 1.25 + (b % 2) * 0.25, Math.sin(a) * reach);
    const bCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, startY, 0), mid, tip]);
    const bMesh = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 10, 0.115, 8, false), trunkMat);
    bMesh.castShadow = true;
    g.add(bMesh);
    branchTips.push(tip);

    // Secondary twig fork
    const subA = a + (b % 2 === 0 ? 0.55 : -0.55);
    const subTip = new THREE.Vector3(
      mid.x + Math.cos(subA) * 0.85,
      mid.y + 0.72,
      mid.z + Math.sin(subA) * 0.85
    );
    const subCurve = new THREE.CatmullRomCurve3([mid, subTip]);
    const sMesh = new THREE.Mesh(new THREE.TubeGeometry(subCurve, 6, 0.06, 6, false), trunkMat);
    g.add(sMesh);
    branchTips.push(subTip);
  }

  // Lush canopy of 60 curved alpha-cutout painted blossom spray cards!
  const CARD_COUNT = 60;
  const cardGeo = createCurvedCardGeometry(1.52, 1.42, 0.26);
  const cardMat = new THREE.MeshStandardMaterial({
    map: sprayTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
    emissive: foliageHex,
    emissiveIntensity: 0.08,
  });
  const inst = new THREE.InstancedMesh(cardGeo, cardMat, CARD_COUNT);
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const baseCol = new THREE.Color(foliageHex);
  const tint = new THREE.Color();
  for (let i = 0; i < CARD_COUNT; i++) {
    const anchor = branchTips[i % branchTips.length];
    const seed = i * 7.3 + foliageHex.charCodeAt(1);
    const theta = prand(seed) * Math.PI * 2;
    const rad = 0.22 + prand(seed + 1) * 0.82;
    const yOff = (prand(seed + 2) - 0.32) * 0.95;
    const px = anchor.x + Math.cos(theta) * rad;
    const py = anchor.y + yOff;
    const pz = anchor.z + Math.sin(theta) * rad;
    dummy.position.set(px, py, pz);
    dummy.rotation.set(
      (prand(seed + 3) - 0.5) * 1.15,
      prand(seed + 4) * Math.PI * 2,
      (prand(seed + 5) - 0.5) * 0.95
    );
    const sc = 0.78 + prand(seed + 6) * 0.48;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    // Sunlit warm crown top, slightly deeper cool-tinted underside for lush volumetric shading!
    const heightT = Math.min(1, Math.max(0, (py - 2.6) / 2.2));
    tint.copy(baseCol).offsetHSL(0.015 * (heightT - 0.5), 0.04 * (0.5 - heightT), -0.14 + heightT * 0.28);
    // Keep neutral white mix so painted spray colors stay pure
    tint.lerp(new THREE.Color('#ffffff'), 0.52);
    inst.setColorAt(i, tint);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  g.scale.setScalar(scale);
  return g;
}

// ===== BOTANICAL EVERGREEN PINE: Furrowed Trunk + 48 Radiating Needle Bough Cards! =====
export function createPineTree(
  colorHex = '#3c7a57',
  scale = 1.0,
  barkPbr?: PbrTextureSet,
  customBoughTex?: THREE.CanvasTexture
): THREE.Group {
  const g = new THREE.Group();
  const ownedBark = barkPbr ?? createBarkPbrSet('#5b3b2c', 4);
  const boughTex = customBoughTex ?? createPineBoughTexture(colorHex, 4);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.28, 4.6, 10),
    makeStandardPbrMat(ownedBark, 1.3)
  );
  trunk.position.y = 2.3;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const CARD_COUNT = 48;
  const boughGeo = createCurvedCardGeometry(1.35, 1.75, 0.34);
  boughGeo.translate(0, 0.72, 0); // pivot at stem base
  const boughMat = new THREE.MeshStandardMaterial({
    map: boughTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
  });
  const inst = new THREE.InstancedMesh(boughGeo, boughMat, CARD_COUNT);
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const tiers = [
    { y: 1.55, count: 10, scale: 1.25, pitch: 1.24 },
    { y: 2.35, count: 10, scale: 1.08, pitch: 1.15 },
    { y: 3.12, count: 9, scale: 0.88, pitch: 1.05 },
    { y: 3.82, count: 8, scale: 0.68, pitch: 0.92 },
    { y: 4.42, count: 6, scale: 0.5, pitch: 0.72 },
    { y: 4.88, count: 5, scale: 0.34, pitch: 0.45 },
  ];
  let idx = 0;
  tiers.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.count && idx < CARD_COUNT; i++) {
      const a = (i / tier.count) * Math.PI * 2 + tIdx * 0.42;
      dummy.position.set(Math.cos(a) * 0.12, tier.y, Math.sin(a) * 0.12);
      dummy.rotation.set(0, -a + Math.PI / 2, 0);
      dummy.rotateX(tier.pitch);
      dummy.scale.setScalar(tier.scale * (0.92 + prand(idx * 3.1) * 0.18));
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      col.set('#e8f2e8').lerp(new THREE.Color('#ffffff'), tIdx * 0.16);
      inst.setColorAt(idx, col);
      idx++;
    }
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  g.scale.setScalar(scale);
  return g;
}

// ===== MOCHI'S STORYBOOK COTTAGE (Full PBR Plaster, Shingles, Wood, Cobble & Hanging Lantern!) =====
export function createMochiCottage(
  anisotropy = 4,
  assets?: Partial<SharedPropAssets>
): THREE.Group {
  const g = new THREE.Group();
  const plasterPbr = assets?.plasterPbr ?? createPlasterPbrSet('#fff4e8', anisotropy, false);
  const woodPbr = assets?.woodPbr ?? createWoodPbrSet('#7b4d38', anisotropy);
  const roofPbr = assets?.roofPinkPbr ?? createRoofShinglePbrSet('#d94d8c', '#f584b4', anisotropy);
  const stonePbr = assets?.cobblePbr;

  const wallMat = makeStandardPbrMat(plasterPbr, 0.8);
  const timberMat = makeStandardPbrMat(woodPbr, 1.15);
  const roofMat = makeStandardPbrMat(roofPbr, 1.25, { roughness: 0.65 });
  const stoneMat = stonePbr
    ? makeStandardPbrMat(stonePbr, 1.1)
    : new THREE.MeshStandardMaterial({ color: '#c8bbb4', roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#3b3042', metalness: 0.78, roughness: 0.35 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.86, roughness: 0.2 });
  const windowGlow = new THREE.MeshStandardMaterial({
    color: '#fff1c2',
    emissive: '#ffb84d',
    emissiveIntensity: 1.75,
    roughness: 0.14,
  });

  // Stepped cobblestone foundation + corner quoins
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.05, 0.6, 4.92), stoneMat);
  base.position.y = 0.3;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.9, 4.4), wallMat);
  body.position.y = 1.95;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Corner timber posts + horizontal beam + diagonal Tudor braces
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 0.24), timberMat);
      post.position.set(sx * 2.74, 1.95, sz * 2.19);
      g.add(post);
    }
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), timberMat);
    brace.position.set(sx * 2.38, 2.86, 2.22);
    brace.rotation.z = sx * 0.72;
    g.add(brace);
  }
  const midBeam = new THREE.Mesh(new THREE.BoxGeometry(5.65, 0.18, 4.48), timberMat);
  midBeam.position.y = 3.28;
  g.add(midBeam);

  // Beveled pitched scalloped-shingle roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.45, 0);
  roofShape.lineTo(0, 2.75);
  roofShape.lineTo(3.45, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 5.38,
    bevelEnabled: true,
    bevelSize: 0.11,
    bevelThickness: 0.11,
    bevelSegments: 3,
  });
  roofGeo.translate(0, 0, -2.69);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 3.28;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Ornate brass roof ridge & timber bargeboards
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 5.58, 12), brassMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = 6.12;
  g.add(ridge);

  // Detailed stone chimney + terracotta chimney pot
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.2, 0.84), stoneMat);
  chimney.position.set(1.65, 4.85, -0.75);
  chimney.castShadow = true;
  g.add(chimney);
  const chCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.2, 1.12), stoneMat);
  chCap.position.set(1.65, 5.98, -0.75);
  g.add(chCap);
  const chPot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.42, 12), new THREE.MeshStandardMaterial({ color: '#c96f52', roughness: 0.72 }));
  chPot.position.set(1.65, 6.26, -0.75);
  g.add(chPot);

  // Arched plank front door with wrought-iron strap hinges, brass knocker & porch steps
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.98, 0.18), timberMat);
  door.position.set(0, 1.5, 2.22);
  g.add(door);
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.59, 0.59, 0.18, 18), timberMat);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, 2.48, 2.22);
  g.add(doorArch);
  for (const hy of [1.25, 2.05]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.04), ironMat);
    hinge.position.set(-0.26, hy, 2.33);
    g.add(hinge);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), brassMat);
  knob.position.set(0.38, 1.44, 2.35);
  g.add(knob);
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 1.05), stoneMat);
  step1.position.set(0, 0.11, 2.62);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.72), stoneMat);
  step2.position.set(0, 0.34, 2.46);
  g.add(step1, step2);

  // Hanging wrought-iron porch lantern
  const lBracket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.52), ironMat);
  lBracket.position.set(0.84, 2.65, 2.44);
  const lGlass = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), windowGlow);
  lGlass.scale.set(0.9, 1.25, 0.9);
  lGlass.position.set(0.84, 2.44, 2.62);
  g.add(lBracket, lGlass);

  // Glowing paned windows with shutters & overflowing flower boxes
  const flowerColors = ['#ff85b3', '#ffd166', '#c7a9f2'];
  for (const wx of [-1.62, 1.62]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.16, 0.12), timberMat);
    frame.position.set(wx, 1.96, 2.18);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.94, 0.14), windowGlow);
    win.position.set(wx, 1.96, 2.2);
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.98, 0.17), timberMat);
    mullV.position.set(wx, 1.96, 2.22);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.065, 0.17), timberMat);
    mullH.position.set(wx, 1.96, 2.22);
    g.add(frame, win, mullV, mullH);
    // Hinged pastel shutters
    const shutterMat = new THREE.MeshStandardMaterial({ color: '#7ea89a', roughness: 0.72 });
    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.12, 0.06), shutterMat);
      sh.position.set(wx + side * 0.74, 1.96, 2.23);
      g.add(sh);
    }
    // Window flower box + tiny painted blossoms
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 0.36), timberMat);
    box.position.set(wx, 1.32, 2.38);
    g.add(box);
    for (let f = -1.5; f <= 1.5; f += 0.75) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: '#4d9c5a', roughness: 0.8 }));
      leaf.position.set(wx + f * 0.28, 1.48, 2.38);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 6), new THREE.MeshStandardMaterial({ color: flowerColors[Math.abs(Math.round(f * 2)) % 3], roughness: 0.65 }));
      fl.position.set(wx + f * 0.28, 1.57, 2.41);
      g.add(leaf, fl);
    }
  }

  // Round gable attic window with framed cross panes
  const gableWin = new THREE.Mesh(new THREE.CircleGeometry(0.52, 20), windowGlow);
  gableWin.position.set(0, 4.3, 2.81);
  const gableRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.065, 10, 22), timberMat);
  gableRing.position.set(0, 4.3, 2.81);
  g.add(gableWin, gableRing);

  return g;
}

export function createFlowerArch(
  colorHex = '#ff98c8',
  barkPbr?: PbrTextureSet,
  sprayTex?: THREE.CanvasTexture
): THREE.Group {
  const g = new THREE.Group();
  const ownedBark = barkPbr ?? createBarkPbrSet('#7b553f', 4);
  const woodMat = makeStandardPbrMat(ownedBark, 1.15);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.17, 12, 32, Math.PI), woodMat);
  arch.position.y = 2.15;
  arch.castShadow = true;
  g.add(arch);
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 12), woodMat);
    post.position.set(sx * 2.35, 1.1, 0);
    post.castShadow = true;
    g.add(post);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.28, 12), new THREE.MeshStandardMaterial({ color: '#dcd0c8', roughness: 0.78 }));
    base.position.set(sx * 2.35, 0.14, 0);
    g.add(base);
  }
  const tex = sprayTex ?? createBlossomSprayTexture(colorHex, 4);
  const cardGeo = createCurvedCardGeometry(1.05, 1.05, 0.18);
  const cardMat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.7,
    emissive: colorHex,
    emissiveIntensity: 0.1,
  });
  for (let i = 0; i <= 14; i++) {
    const t = (i / 14) * Math.PI;
    const card = new THREE.Mesh(cardGeo, cardMat);
    card.position.set(Math.cos(t) * 2.35, 2.15 + Math.sin(t) * 2.35, i % 2 === 0 ? 0.18 : -0.18);
    card.rotation.set((i % 3 - 1) * 0.35, i * 0.48, t - Math.PI / 2);
    g.add(card);
  }
  return g;
}

export function createLanternPost(glowHex = '#ffcf6b'): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#3b2e44', metalness: 0.76, roughness: 0.34 });
  const baseProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.22, 0.14),
    new THREE.Vector2(0.14, 0.28),
    new THREE.Vector2(0.09, 0.45),
    new THREE.Vector2(0.07, 2.65),
    new THREE.Vector2(0.11, 2.74),
    new THREE.Vector2(0.01, 2.86),
  ];
  const post = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 12), poleMat);
  post.castShadow = true;
  g.add(post);

  // Decorative wrought-iron scroll arm
  const armCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 2.48, 0),
    new THREE.Vector3(0.26, 2.86, 0),
    new THREE.Vector3(0.48, 2.62, 0)
  );
  g.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.032, 6, false), poleMat));

  // Glass lantern cage with glowing warm inner core
  const lamp = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.21, 1),
    new THREE.MeshPhysicalMaterial({ color: glowHex, emissive: glowHex, emissiveIntensity: 2.1, roughness: 0.15, clearcoat: 1.0 })
  );
  lamp.scale.set(0.85, 1.3, 0.85);
  lamp.position.set(0.48, 2.34, 0);
  g.add(lamp);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.18, 6), poleMat);
  cap.position.set(0.48, 2.58, 0);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.08, 6), poleMat);
  rim.position.set(0.48, 2.08, 0);
  g.add(cap, rim);
  return g;
}

export function createStarMesh(colorHex = '#ffd166', scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const spikes = 5;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 0.58 : 0.26;
    const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.065, bevelSize: 0.05, bevelSegments: 4 });
  geo.center();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.35,
    metalness: 0.68,
    roughness: 0.16,
    clearcoat: 1.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  g.add(mesh);
  g.scale.setScalar(scale);
  return g;
}

export function createWindmill(
  plasterPbr?: PbrTextureSet,
  woodPbr?: PbrTextureSet,
  roofPbr?: PbrTextureSet
): { group: THREE.Group; blades: THREE.Group } {
  const g = new THREE.Group();
  const wallMat = plasterPbr ? makeStandardPbrMat(plasterPbr, 0.9) : new THREE.MeshStandardMaterial({ color: '#f7ecdc', roughness: 0.84 });
  const timberMat = woodPbr ? makeStandardPbrMat(woodPbr, 1.15) : new THREE.MeshStandardMaterial({ color: '#6b4738', roughness: 0.78 });
  const roofMat = roofPbr ? makeStandardPbrMat(roofPbr, 1.15, { roughness: 0.62 }) : new THREE.MeshStandardMaterial({ color: '#b84f4b', roughness: 0.58 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.28, 0.75, 20), new THREE.MeshStandardMaterial({ color: '#c4b6ac', roughness: 0.88 }));
  base.position.y = 0.375;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 2.0, 5.15, 22), wallMat);
  tower.position.y = 2.95;
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.68, 2.0, 22), roofMat);
  roof.position.y = 6.45;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.6, 0.3), timberMat);
  door.position.set(0, 1.1, 1.88);
  g.add(door);

  const win = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 16),
    new THREE.MeshStandardMaterial({ color: '#ffe8a8', emissive: '#ffbb4d', emissiveIntensity: 1.55 })
  );
  win.position.set(0, 3.22, 1.64);
  g.add(win);

  const blades = new THREE.Group();
  blades.position.set(0, 5.05, 1.58);
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fff8ec', roughness: 0.68, side: THREE.DoubleSide });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.52, 16), timberMat);
  hub.rotation.x = Math.PI / 2;
  const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.82, roughness: 0.22 }));
  hubCap.position.z = 0.28;
  blades.add(hub, hubCap);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.0, 0.1), timberMat);
    beam.position.y = 2.0;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.8, 0.04), sailMat);
    sail.position.set(0.5, 2.34, 0.04);
    arm.add(beam, sail);
    for (let r = 0; r < 4; r++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.065), timberMat);
      bar.position.set(0.5, 1.2 + r * 0.72, 0.065);
      arm.add(bar);
    }
    blades.add(arm);
  }
  g.add(blades);
  return { group: g, blades };
}

export function createFerrisWheel(): { group: THREE.Group; wheel: THREE.Group; gondolas: THREE.Group[] } {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#fff0f6', metalness: 0.42, roughness: 0.32 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.82, roughness: 0.2 });

  for (const sx of [-1, 1]) {
    const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 8.6, 12), frameMat);
    leg1.position.set(sx * 1.45, 3.9, -1.65);
    leg1.rotation.x = 0.26;
    const leg2 = leg1.clone();
    leg2.position.z = 1.65;
    leg2.rotation.x = -0.26;
    g.add(leg1, leg2);
  }

  const wheel = new THREE.Group();
  wheel.position.set(0, 7.0, 0);
  const rimL = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.15, 12, 48), goldMat);
  rimL.position.z = -0.7;
  const rimR = rimL.clone();
  rimR.position.z = 0.7;
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 10, 36), frameMat);
  wheel.add(rimL, rimR, innerRim);

  const gondolas: THREE.Group[] = [];
  const gondolaColors = ['#ff85b3', '#a68eff', '#7fd4ff', '#ffd166', '#8be3b5'];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 9.6, 8), frameMat);
    spoke.rotation.z = a;
    wheel.add(spoke);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: '#fff2b0' }));
    bulb.position.set(Math.cos(a) * 4.8, Math.sin(a) * 4.8, 0.88);
    wheel.add(bulb);

    const podPivot = new THREE.Group();
    podPivot.position.set(Math.cos(a) * 4.8, Math.sin(a) * 4.8, 0);
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.62, 0.78, 16),
      new THREE.MeshPhysicalMaterial({ color: gondolaColors[i % gondolaColors.length], roughness: 0.35, clearcoat: 0.55 })
    );
    pod.position.y = -0.35;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.36, 16), goldMat);
    canopy.position.y = 0.28;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), goldMat);
    rod.position.y = 0.08;
    podPivot.add(pod, canopy, rod);
    wheel.add(podPivot);
    gondolas.push(podPivot);
  }
  g.add(wheel);
  return { group: g, wheel, gondolas };
}

export function createCarousel(): { group: THREE.Group; platform: THREE.Group; horses: THREE.Group[] } {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.92, 0.5, 36), new THREE.MeshStandardMaterial({ color: '#fff4e8', roughness: 0.6 }));
  base.position.y = 0.25;
  base.receiveShadow = true;
  g.add(base);

  const platform = new THREE.Group();
  platform.position.y = 0.5;
  g.add(platform);

  const tentTex = createStripedAwningTexture('#fff6f0', '#a970e3');
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.92, 2.48, 32), new THREE.MeshStandardMaterial({ map: tentTex, roughness: 0.56 }));
  canopy.position.y = 4.05;
  canopy.castShadow = true;
  g.add(canopy);

  const fascia = new THREE.Mesh(new THREE.TorusGeometry(3.88, 0.14, 10, 36), new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.82, roughness: 0.22 }));
  fascia.rotation.x = Math.PI / 2;
  fascia.position.y = 2.86;
  g.add(fascia);
  for (let b = 0; b < 16; b++) {
    const ba = (b / 16) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffe899' }));
    bulb.position.set(Math.cos(ba) * 3.98, 2.86, Math.sin(ba) * 3.98);
    g.add(bulb);
  }

  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 3.3, 18), new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.78, roughness: 0.2 }));
  center.position.y = 1.65;
  platform.add(center);

  const horses: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.95, 8), new THREE.MeshStandardMaterial({ color: '#f5c66c', metalness: 0.8, roughness: 0.2 }));
    pole.position.set(Math.cos(a) * 2.55, 1.48, Math.sin(a) * 2.55);
    platform.add(pole);

    const horseGroup = new THREE.Group();
    horseGroup.position.set(Math.cos(a) * 2.55, 1.2, Math.sin(a) * 2.55);
    horseGroup.rotation.y = -a;
    const hMat = new THREE.MeshPhysicalMaterial({ color: i % 2 === 0 ? '#ffd0e4' : '#ffffff', roughness: 0.35, clearcoat: 0.55 });
    const hBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 8, 12), hMat);
    hBody.rotation.x = Math.PI / 2;
    const hNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.38, 10), hMat);
    hNeck.position.set(0, 0.22, 0.3);
    hNeck.rotation.x = 0.45;
    const hHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hMat);
    hHead.position.set(0, 0.38, 0.44);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.28), new THREE.MeshStandardMaterial({ color: '#a970e3', roughness: 0.55 }));
    saddle.position.y = 0.22;
    horseGroup.add(hBody, hNeck, hHead, saddle);
    platform.add(horseGroup);
    horses.push(horseGroup);
  }
  return { group: g, platform, horses };
}

export function createMarketStall(stripeColor: string, woodPbr?: PbrTextureSet): THREE.Group {
  const g = new THREE.Group();
  const ownedWood = woodPbr ?? createWoodPbrSet('#8a583f');
  const woodMat = makeStandardPbrMat(ownedWood, 1.15);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.35, 1.05, 1.55), woodMat);
  counter.position.y = 0.525;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.12, 1.72), new THREE.MeshStandardMaterial({ color: '#f5e4d2', roughness: 0.68 }));
  counterTop.position.y = 1.08;
  g.add(counterTop);

  for (const sx of [-1.48, 1.48]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.68, 0.15), woodMat);
    p.position.set(sx, 1.34, -0.58);
    const p2 = p.clone();
    p2.position.z = 0.58;
    g.add(p, p2);
  }
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(3.72, 0.2, 2.25),
    new THREE.MeshStandardMaterial({ map: createStripedAwningTexture(stripeColor, '#fff8f0'), roughness: 0.64 })
  );
  awning.position.set(0, 2.68, 0.12);
  awning.rotation.x = 0.18;
  awning.castShadow = true;
  g.add(awning);
  return g;
}

export function createObservatoryLibrary(marblePbr?: PbrTextureSet): { group: THREE.Group; armillary: THREE.Group } {
  const g = new THREE.Group();
  const stoneMat = marblePbr ? makeStandardPbrMat(marblePbr, 0.9, { roughness: 0.55 }) : new THREE.MeshStandardMaterial({ color: '#f3eaf6', roughness: 0.6 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.85, roughness: 0.18 });
  const glowWin = new THREE.MeshStandardMaterial({ color: '#ffe5a3', emissive: '#ffbc52', emissiveIntensity: 1.65, roughness: 0.16 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.75, 6.22, 0.82, 36), stoneMat);
  base.position.y = 0.41;
  base.receiveShadow = true;
  g.add(base);

  const hall = new THREE.Mesh(new THREE.CylinderGeometry(4.95, 5.15, 4.25, 32), stoneMat);
  hall.position.y = 2.86;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Classical veined marble columns with base plinth & flared capital
  const colProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.3, 0.22),
    new THREE.Vector2(0.22, 0.35),
    new THREE.Vector2(0.2, 3.55),
    new THREE.Vector2(0.32, 3.76),
    new THREE.Vector2(0.34, 3.92),
    new THREE.Vector2(0.01, 3.92),
  ];
  const colGeo = new THREE.LatheGeometry(colProfile, 16);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const col = new THREE.Mesh(colGeo, stoneMat);
    col.position.set(Math.cos(a) * 5.28, 0.82, Math.sin(a) * 5.28);
    col.castShadow = true;
    g.add(col);
  }

  const cornice = new THREE.Mesh(new THREE.TorusGeometry(5.25, 0.2, 10, 40), goldMat);
  cornice.rotation.x = Math.PI / 2;
  cornice.position.y = 4.88;
  g.add(cornice);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.55, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#7ea4ff', roughness: 0.1, metalness: 0.14, clearcoat: 1.0, transparent: true, opacity: 0.64, depthWrite: false })
  );
  dome.position.y = 4.9;
  g.add(dome);

  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.095, 10, 36, Math.PI), goldMat);
    rib.position.y = 4.9;
    rib.rotation.y = (i / 8) * Math.PI;
    g.add(rib);
  }

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.45, 0.26), glowWin);
    win.position.set(Math.cos(a) * 5.02, 2.68, Math.sin(a) * 5.02);
    win.lookAt(0, 2.68, 0);
    g.add(win);
  }

  const armillary = new THREE.Group();
  armillary.position.set(0, 6.42, 4.5);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.94 - i * 0.24, 0.11, 12, 40), goldMat);
    ring.rotation.set(i * 0.9, i * 1.1, 0);
    armillary.add(ring);
  }
  armillary.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 1), glowWin));
  g.add(armillary);
  return { group: g, armillary };
}

export function createCrystalCluster(colorHex = '#b26bff', scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.85,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  });
  const configs: [number, number, number, number, number, number][] = [
    [0, 1.4, 0, 0.58, 3.0, 0.08],
    [0.62, 0.92, 0.28, 0.38, 2.0, -0.35],
    [-0.58, 0.8, -0.22, 0.4, 1.75, 0.4],
    [0.28, 0.65, -0.52, 0.3, 1.4, 0.25],
    [-0.25, 0.55, 0.5, 0.24, 1.15, -0.28],
    [0.42, 0.45, 0.52, 0.2, 0.95, -0.52],
  ];
  configs.forEach(([x, y, z, r, h, rz]) => {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat);
    shard.position.set(x, y, z);
    shard.rotation.z = rz;
    shard.castShadow = true;
    g.add(shard);
  });
  g.scale.setScalar(scale);
  return g;
}

export function createTreasureChest(woodPbr?: PbrTextureSet): THREE.Group {
  const g = new THREE.Group();
  const ownedWood = woodPbr ?? createWoodPbrSet('#7a3f28');
  const wood = makeStandardPbrMat(ownedWood, 1.2);
  const gold = new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.88, roughness: 0.18 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.76, 0.98), wood);
  box.position.y = 0.38;
  box.castShadow = true;
  g.add(box);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 1.48, 18, 1, false, 0, Math.PI), wood);
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.76;
  g.add(lid);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.18), gold);
  lock.position.set(0, 0.68, 0.52);
  g.add(lock);
  for (const sx of [-0.54, 0.54]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 1.04), gold);
    strap.position.set(sx, 0.4, 0);
    g.add(strap);
  }
  return g;
}

export function createFairytaleCastle(
  plasterPbr?: PbrTextureSet,
  roofPbr?: PbrTextureSet
): { group: THREE.Group; flags: THREE.Mesh[] } {
  const g = new THREE.Group();
  const wallMat = plasterPbr ? makeStandardPbrMat(plasterPbr, 0.85, { roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: '#fff5f2', roughness: 0.64 });
  const roofMat = roofPbr ? makeStandardPbrMat(roofPbr, 1.15, { roughness: 0.48 }) : new THREE.MeshStandardMaterial({ color: '#d94d8c', roughness: 0.48 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.85, roughness: 0.18 });
  const gateGlow = new THREE.MeshStandardMaterial({ color: '#ffe8a3', emissive: '#ffbc4a', emissiveIntensity: 1.75, roughness: 0.16 });
  const flags: THREE.Mesh[] = [];

  const keep = new THREE.Mesh(new THREE.BoxGeometry(8.9, 5.5, 6.0), wallMat);
  keep.position.y = 2.75;
  keep.castShadow = true;
  keep.receiveShadow = true;
  g.add(keep);

  // Full crenelated battlements around keep top
  for (let i = -3; i <= 3; i++) {
    const merlonF = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.42), wallMat);
    merlonF.position.set(i * 1.15, 5.75, 2.82);
    g.add(merlonF);
    const merlonB = merlonF.clone();
    merlonB.position.z = -2.82;
    g.add(merlonB);
  }

  // Carved golden portal arch frame
  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.24, 12, 24, Math.PI), goldMat);
  archFrame.position.set(0, 1.65, 3.0);
  g.add(archFrame);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.42, 24), gateGlow);
  arch.rotation.x = Math.PI / 2;
  arch.position.set(0, 1.65, 2.95);
  const doorRect = new THREE.Mesh(new THREE.BoxGeometry(3.04, 1.65, 0.42), gateGlow);
  doorRect.position.set(0, 0.85, 2.95);
  g.add(arch, doorRect);

  // Bell-curved fairytale turret spire profile via LatheGeometry
  const spireProfile = [
    new THREE.Vector2(0.01, 3.6),
    new THREE.Vector2(0.14, 2.95),
    new THREE.Vector2(0.45, 2.05),
    new THREE.Vector2(0.92, 0.85),
    new THREE.Vector2(1.36, 0.0),
    new THREE.Vector2(0.01, 0.0),
  ];
  const spireGeo = new THREE.LatheGeometry(spireProfile, 24);

  const towers: [number, number, number, number][] = [
    [0, -0.4, 1.65, 10.6],
    [-4.3, 2.0, 1.18, 7.8],
    [4.3, 2.0, 1.18, 7.8],
    [-4.7, -2.1, 1.28, 8.9],
    [4.7, -2.1, 1.28, 8.9],
    [-2.25, -0.8, 0.98, 9.2],
    [2.25, -0.8, 0.98, 9.2],
  ];
  towers.forEach(([x, z, r, h]) => {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, h, 24), wallMat);
    cyl.position.set(x, h / 2, z);
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    g.add(cyl);

    const corbel = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.14, r * 0.94, 0.46, 24), wallMat);
    corbel.position.set(x, h - 0.1, z);
    g.add(corbel);

    const spire = new THREE.Mesh(spireGeo, roofMat);
    spire.scale.set(r, r * 1.08, r);
    spire.position.set(x, h + 0.08, z);
    spire.castShadow = true;
    g.add(spire);

    const tw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.12), gateGlow);
    tw.position.set(x, h * 0.65, z + r * 0.96);
    g.add(tw);

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.05, 8), goldMat);
    finial.position.set(x, h + r * 3.85, z);
    g.add(finial);

    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.36, 0.05), roofMat);
    flag.position.set(x + 0.54, h + r * 4.05, z);
    g.add(flag);
    flags.push(flag);
  });

  for (const bx of [-3.0, 3.0]) {
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.55, 0.08), roofMat);
    banner.position.set(bx, 3.15, 3.08);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 0.1), goldMat);
    stripe.position.set(bx, 3.22, 3.11);
    g.add(banner, stripe);
  }
  return { group: g, flags };
}

export function createBirthdayCake22(): { group: THREE.Group; flames: THREE.Mesh[] } {
  const g = new THREE.Group();
  const platter = new THREE.Mesh(
    new THREE.CylinderGeometry(3.25, 3.52, 0.36, 40),
    new THREE.MeshStandardMaterial({ color: '#f5b951', metalness: 0.85, roughness: 0.18 })
  );
  platter.position.y = 0.18;
  platter.receiveShadow = true;
  g.add(platter);

  const frostingMat = new THREE.MeshStandardMaterial({ color: '#fff9f2', roughness: 0.58 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: '#ffc2d9', roughness: 0.52 });
  const berryMat = new THREE.MeshPhysicalMaterial({ color: '#e6396b', roughness: 0.25, clearcoat: 0.85 });

  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.65, 1.28, 36), frostingMat);
  tier1.position.y = 0.96;
  tier1.castShadow = true;
  g.add(tier1);
  const pearl1 = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.11, 10, 40), pinkMat);
  pearl1.rotation.x = Math.PI / 2;
  pearl1.position.y = 1.6;
  g.add(pearl1);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), berryMat);
    berry.position.set(Math.cos(a) * 2.28, 1.68, Math.sin(a) * 2.28);
    g.add(berry);
  }

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 1.94, 1.18, 36), pinkMat);
  tier2.position.y = 2.16;
  tier2.castShadow = true;
  g.add(tier2);
  const pearl2 = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.1, 10, 36), frostingMat);
  pearl2.rotation.x = Math.PI / 2;
  pearl2.position.y = 2.75;
  g.add(pearl2);

  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.95, 32), frostingMat);
  tier3.position.y = 3.2;
  tier3.castShadow = true;
  g.add(tier3);

  const flames: THREE.Mesh[] = [];
  const candleMat1 = new THREE.MeshStandardMaterial({ color: '#ff8eb8', roughness: 0.42 });
  const candleMat2 = new THREE.MeshStandardMaterial({ color: '#ffe07a', roughness: 0.42 });

  const addCandle = (x: number, y: number, z: number, idx: number) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.44, 12), idx % 2 === 0 ? candleMat1 : candleMat2);
    c.position.set(x, y + 0.22, z);
    g.add(c);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.088, 0.26, 10),
      new THREE.MeshBasicMaterial({ color: '#ffd966' })
    );
    flame.position.set(x, y + 0.54, z);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    core.position.y = -0.04;
    flame.add(core);
    flame.visible = false;
    g.add(flame);
    flames.push(flame);
  };

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    addCandle(Math.cos(a) * 1.58, 2.75, Math.sin(a) * 1.58, i);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addCandle(Math.cos(a) * 0.74, 3.68, Math.sin(a) * 0.74, i + 14);
  }

  return { group: g, flames };
}
