import * as THREE from 'three';
import { ASGARD_SEED, mulberry32 } from './noise.js';
import { ASGARD_REGIONS, getAsgardCoastPoint, sampleAsgardHeight } from './AsgardTerrainBuilder.js';

/**
 * PHASE 3 — THE ROYAL PALACE OF ASGARD (CUSTOM HERO ASSET)
 * Faithfully evokes the monumental Thor: Ragnarok golden palace silhouette:
 *  - Ascending organ-pipe cathedral cluster of sweeping fluted golden & stone shafts
 *  - Multi-tier massive retaining foundation anchored solidly into the Royal Plateau
 *  - Interconnected east/west wings, sweeping architectural buttress fins & flying galleries
 *  - Deep vaulted Grand Entrance Hall lined with colossal horned bronze-gold guardian statues
 *  - Subtle glowing tall lancet windows & sunlit golden pinnacle crown catching warm light
 *  - Open ceremonial Royal Courtyard with concentric golden inlaid paving, pools & colonnade
 *  - Landscaped East & West Royal Terrace Gardens with reflecting basins, planters & trees
 *
 * Strictly NO city districts or Bifrost yet (reserved for Phase 4).
 */

function makeBrushedGoldTextures() {
  const size = 256;
  const rng = mulberry32(ASGARD_SEED + 7001);

  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const actx = albedoC.getContext('2d');
  actx.fillStyle = '#d7b46a';
  actx.fillRect(0, 0, size, size);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rctx = roughC.getContext('2d');
  rctx.fillStyle = '#525252';
  rctx.fillRect(0, 0, size, size);

  const bumpC = document.createElement('canvas');
  bumpC.width = size;
  bumpC.height = size;
  const bctx = bumpC.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Fine vertical metallic brushing + subtle panel joints (prevents plastic sheen)
  for (let x = 0; x < size; x += 2) {
    const d = Math.floor((rng() - 0.5) * 28);
    actx.fillStyle = `rgb(${214 + d},${178 + d},${102 + Math.floor(d * 0.6)})`;
    actx.fillRect(x, 0, 2, size);
    const rv = 70 + Math.floor(rng() * 52);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, 0, 2, size);
    const bv = 112 + Math.floor(rng() * 34);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, 0, 2, size);
  }
  // Horizontal carved architectural plate seams
  for (let y = 0; y < size; y += 32) {
    actx.fillStyle = 'rgba(78,56,22,0.34)';
    actx.fillRect(0, y, size, 2);
    bctx.fillStyle = 'rgba(28,28,28,0.65)';
    bctx.fillRect(0, y, size, 2);
    rctx.fillStyle = 'rgba(180,180,180,0.45)';
    rctx.fillRect(0, y, size, 2);
  }

  const albedo = new THREE.CanvasTexture(albedoC);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2, 4);

  const rough = new THREE.CanvasTexture(roughC);
  rough.wrapS = THREE.RepeatWrapping;
  rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(2, 4);

  const bump = new THREE.CanvasTexture(bumpC);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 4);

  return { albedo, rough, bump };
}

function makeCourtyardPavingTex() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d3cbb9';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  // Concentric marble & royal gold rings
  const radii = [248, 224, 186, 152, 114, 78, 42];
  radii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = idx % 2 === 0 ? '#c8bfb0' : '#dbd4c6';
    ctx.fill();
    ctx.lineWidth = idx === 1 || idx === 3 ? 6 : 3;
    ctx.strokeStyle = idx % 2 === 0 ? '#b88f3d' : '#8c723e';
    ctx.stroke();
  });

  // Radial Norse compass rays inlaid in brushed gold
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
    ctx.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
    ctx.lineWidth = i % 2 === 0 ? 4 : 1.5;
    ctx.strokeStyle = i % 2 === 0 ? '#c59d47' : 'rgba(130,104,54,0.55)';
    ctx.stroke();
  }

  // Center emblem star
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 40 : 18;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#cfab57';
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Custom swept fluted organ-pipe shaft geometry — the unmistakable signature of
 * Asgard's Royal Palace in Thor: Ragnarok (broad flaring buttress foot rising cleanly
 * into a faceted vertical golden-and-stone tube with beveled crown cap).
 */
function buildFlutedShaftGeometry(width, depth, height, flare = 0.42, taperTop = 0.72) {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const ch = Math.min(hw, hd) * 0.36;
  // Crisp chamfered octagonal-rib cross section (catches gleaming sunlit edges!)
  shape.moveTo(-hw + ch, -hd);
  shape.lineTo(hw - ch, -hd);
  shape.lineTo(hw, -hd + ch);
  shape.lineTo(hw, hd - ch);
  shape.lineTo(hw - ch, hd);
  shape.lineTo(-hw + ch, hd);
  shape.lineTo(-hw, hd - ch);
  shape.lineTo(-hw, -hd + ch);
  shape.closePath();

  const steps = 10;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    steps,
    bevelEnabled: true,
    bevelThickness: Math.min(width, depth) * 0.14,
    bevelSize: Math.min(width, depth) * 0.08,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2); // Extrude upward along +Y

  // Graceful outward buttress flare near base + sleek taper toward crown
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const f = Math.max(0, Math.min(1, y / Math.max(1, height)));
    const flareFoot = 1 + Math.pow(1 - f, 2.8) * flare;
    const topTaper = 1 - Math.pow(f, 2.2) * (1 - taperTop);
    const sc = flareFoot * topTaper;
    // Slight inward gothic-futuristic lean on outer flare
    const slopeZ = Math.pow(1 - f, 2.6) * flare * depth * 0.22;
    pos.setXYZ(i, x * sc, y, z * sc + slopeZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build one heroic horned Asgardian warrior guardian statue (inspired by ref image 3) */
function buildGuardianStatue(matBronze, matGold, scale = 1.0) {
  const g = new THREE.Group();

  // Pedestal plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 3.8), matBronze);
  plinth.position.y = 1.6;
  g.add(plinth);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 4.2), matGold);
  trim.position.y = 3.2;
  g.add(trim);

  // Armored legs / greaves
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.4, 5.2, 8), matBronze);
  legs.position.y = 5.9;
  g.add(legs);
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.05, 1.1, 8), matGold);
  waist.position.y = 8.4;
  g.add(waist);

  // Broad heroic cuirass & pauldrons
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.15, 4.4, 8), matBronze);
  torso.position.y = 10.9;
  g.add(torso);
  const chestBand = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 1.9), matGold);
  chestBand.position.y = 11.4;
  g.add(chestBand);
  [-1.95, 1.95].forEach((px) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(1.05, 8, 6), matGold);
    pauldron.position.set(px, 12.6, 0);
    pauldron.scale.set(1.0, 0.72, 0.9);
    g.add(pauldron);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 4.2, 6), matBronze);
    arm.position.set(px * 0.92, 10.3, 0.3);
    g.add(arm);
  });

  // Horned Nordic helm
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.92, 1.95, 8), matGold);
  head.position.y = 14.3;
  g.add(head);
  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.2, 6), matGold);
    horn.position.set(side * 1.12, 15.25, 0.1);
    horn.rotation.z = -side * 1.05;
    horn.rotation.x = 0.25;
    g.add(horn);
  });

  // Tall ceremonial halberd / spear
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 16.5, 6), matGold);
  pole.position.set(2.35, 11.6, 0.85);
  g.add(pole);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.6, 4), matGold);
  blade.position.set(2.35, 20.4, 0.85);
  g.add(blade);

  g.scale.setScalar(scale);
  return g;
}

export class AsgardPalaceBuilder {
  constructor(isSoftwareGl = false) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardRoyalPalaceHero';
    this.uTime = { value: 0 };
    this._disposables = [];

    const rp = ASGARD_REGIONS.royalPlateau;
    const cp = getAsgardCoastPoint(Math.atan2(rp.z, rp.x));
    const u = Math.hypot(rp.x, rp.z) / Math.max(1, Math.hypot(cp.x, cp.z));
    this.baseY = Math.max(96, sampleAsgardHeight(rp.x, rp.z, u));
    this.origin = new THREE.Vector3(rp.x, this.baseY, rp.z);

    this.palaceRoot = new THREE.Group();
    this.palaceRoot.position.copy(this.origin);
    this.group.add(this.palaceRoot);

    this._initMaterials();
    this._buildMonumentalFoundation();
    this._buildCentralOrganPipeTower();
    this._buildWingsAndGalleries();
    this._buildGrandEntranceHall();
    this._buildRoyalCourtyardAndApproach();
    this._buildRoyalGardens();
    this._buildWarmGlowAccents();
  }

  _initMaterials() {
    const { albedo, rough, bump } = makeBrushedGoldTextures();
    const paveTex = makeCourtyardPavingTex();
    this._disposables.push(albedo, rough, bump, paveTex);

    this.mats = {
      polishedGold: new THREE.MeshStandardMaterial({
        color: '#e5be6e',
        map: albedo,
        roughnessMap: rough,
        bumpMap: bump,
        bumpScale: 0.45,
        metalness: 0.88,
        roughness: 0.24,
      }),
      brushedGold: new THREE.MeshStandardMaterial({
        color: '#cfa352',
        map: albedo,
        roughnessMap: rough,
        bumpMap: bump,
        bumpScale: 0.65,
        metalness: 0.82,
        roughness: 0.36,
      }),
      antiqueGold: new THREE.MeshStandardMaterial({
        color: '#9e7c3e',
        map: albedo,
        bumpMap: bump,
        bumpScale: 0.8,
        metalness: 0.72,
        roughness: 0.48,
      }),
      darkBronze: new THREE.MeshStandardMaterial({
        color: '#46392c',
        bumpMap: bump,
        bumpScale: 0.7,
        metalness: 0.68,
        roughness: 0.56,
      }),
      ivoryStone: new THREE.MeshStandardMaterial({
        color: '#d4ccb9',
        bumpMap: bump,
        bumpScale: 1.0,
        metalness: 0.06,
        roughness: 0.82,
      }),
      slateStone: new THREE.MeshStandardMaterial({
        color: '#4c4f5a',
        bumpMap: bump,
        bumpScale: 1.2,
        metalness: 0.12,
        roughness: 0.86,
      }),
      courtyardFloor: new THREE.MeshStandardMaterial({
        map: paveTex,
        roughness: 0.58,
        metalness: 0.24,
      }),
      windowGlow: new THREE.MeshStandardMaterial({
        color: '#ffe8a8',
        emissive: '#ffbe55',
        emissiveIntensity: 1.85,
        roughness: 0.18,
        metalness: 0.3,
      }),
      windowSubtle: new THREE.MeshStandardMaterial({
        color: '#c69e54',
        emissive: '#f5b858',
        emissiveIntensity: 0.55,
        roughness: 0.24,
        metalness: 0.5,
      }),
      poolWater: new THREE.MeshStandardMaterial({
        color: '#2c7ea1',
        emissive: '#0e3248',
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.45,
        transparent: true,
        opacity: 0.86,
      }),
      foliageGold: new THREE.MeshStandardMaterial({ color: '#cfa144', roughness: 0.78, flatShading: true }),
      foliageGreen: new THREE.MeshStandardMaterial({ color: '#3b6c39', roughness: 0.82, flatShading: true }),
    };

    Object.values(this.mats).forEach((m) => this._disposables.push(m));
  }

  _buildMonumentalFoundation() {
    const fg = new THREE.Group();
    fg.name = 'PalaceFoundation';

    // 3 colossal stepped retaining plinths sunk deeply (-36m) into the plateau so nothing ever floats!
    const tiers = [
      { rx: 118, rz: 98, h: 42, y: -16, mat: this.mats.slateStone, trim: this.mats.antiqueGold },
      { rx: 94, rz: 78, h: 20, y: 12, mat: this.mats.ivoryStone, trim: this.mats.brushedGold },
      { rx: 72, rz: 58, h: 16, y: 26, mat: this.mats.slateStone, trim: this.mats.polishedGold },
    ];
    tiers.forEach((t) => {
      const geo = new THREE.CylinderGeometry(t.rx * 0.96, t.rx * 1.04, t.h, 16);
      geo.scale(1, 1, t.rz / t.rx);
      const mesh = new THREE.Mesh(geo, t.mat);
      mesh.position.y = t.y;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      fg.add(mesh);

      const bandGeo = new THREE.CylinderGeometry(t.rx * 0.985, t.rx * 0.985, 2.6, 16);
      bandGeo.scale(1, 1, t.rz / t.rx);
      const band = new THREE.Mesh(bandGeo, t.trim);
      band.position.y = t.y + t.h * 0.48;
      fg.add(band);
      this._disposables.push(geo, bandGeo);
    });

    // Instanced heavy architectural buttress pilasters gripping the lower retaining wall
    const pilasterGeo = new THREE.BoxGeometry(5.5, 42, 8.5);
    const pilCount = 24;
    const pilasters = new THREE.InstancedMesh(pilasterGeo, this.mats.darkBronze, pilCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pilCount; i++) {
      const ang = (i / pilCount) * Math.PI * 2;
      const px = Math.cos(ang) * 112;
      const pz = Math.sin(ang) * 92;
      dummy.position.set(px, -4, pz);
      dummy.rotation.set(0, -ang + Math.PI / 2, 0);
      dummy.updateMatrix();
      pilasters.setMatrixAt(i, dummy.matrix);
    }
    pilasters.instanceMatrix.needsUpdate = true;
    fg.add(pilasters);
    this._disposables.push(pilasterGeo);

    this.palaceRoot.add(fg);
  }

  _buildCentralOrganPipeTower() {
    const tg = new THREE.Group();
    tg.name = 'PalaceOrganPipeCluster';

    // Core structural anchor drum rising behind/inside the golden organ pipes
    const coreGeo = new THREE.CylinderGeometry(20, 32, 130, 12);
    const core = new THREE.Mesh(coreGeo, this.mats.darkBronze);
    core.position.set(0, 88, -10);
    core.castShadow = true;
    tg.add(core);
    this._disposables.push(coreGeo);

    // Signature Thor: Ragnarok ascending organ-pipe shafts!
    // Every shaft is carefully placed to form an iconic sweeping asymmetric pyramid pinnacle.
    const shafts = [
      // Hero Central Pinnacle Cluster
      { x: 0, z: -8, w: 9.2, d: 10.5, h: 212, flare: 0.45, mat: 'polishedGold', win: true },
      { x: -6.5, z: -6, w: 7.5, d: 8.6, h: 192, flare: 0.42, mat: 'brushedGold', win: true },
      { x: 6.5, z: -6.5, w: 7.5, d: 8.8, h: 186, flare: 0.42, mat: 'polishedGold', win: true },
      { x: -13.5, z: -4, w: 7.2, d: 8.5, h: 168, flare: 0.48, mat: 'polishedGold', win: false },
      { x: 13.5, z: -5, w: 7.2, d: 8.5, h: 162, flare: 0.46, mat: 'brushedGold', win: false },

      // Ascending Inner Shoulder Ranks
      { x: -20.5, z: -2, w: 7.0, d: 8.4, h: 146, flare: 0.50, mat: 'ivoryStone', win: true },
      { x: 20.5, z: -3, w: 6.8, d: 8.2, h: 138, flare: 0.50, mat: 'brushedGold', win: true },
      { x: -27.5, z: 0, w: 6.8, d: 8.2, h: 124, flare: 0.52, mat: 'brushedGold', win: false },
      { x: 27.5, z: -1, w: 6.8, d: 8.0, h: 118, flare: 0.52, mat: 'antiqueGold', win: false },
      { x: -34.5, z: 2, w: 6.4, d: 7.8, h: 104, flare: 0.52, mat: 'antiqueGold', win: false },
      { x: 34.5, z: 1, w: 6.4, d: 7.6, h: 98, flare: 0.54, mat: 'slateStone', win: false },
      { x: -41.5, z: 4, w: 6.2, d: 7.5, h: 86, flare: 0.55, mat: 'darkBronze', win: false },
      { x: 41.5, z: 3, w: 6.0, d: 7.4, h: 80, flare: 0.55, mat: 'brushedGold', win: false },

      // Forward Sculpted Golden Buttress Pipes (creating sweeping front silhouette!)
      { x: -4.2, z: 4, w: 5.8, d: 7.2, h: 174, flare: 0.58, mat: 'polishedGold', win: true },
      { x: 4.2, z: 4, w: 5.8, d: 7.2, h: 170, flare: 0.58, mat: 'polishedGold', win: true },
      { x: -11.5, z: 6, w: 5.6, d: 7.0, h: 148, flare: 0.60, mat: 'brushedGold', win: false },
      { x: 11.5, z: 6, w: 5.6, d: 7.0, h: 142, flare: 0.60, mat: 'polishedGold', win: false },
      { x: -18.5, z: 9, w: 5.2, d: 6.6, h: 122, flare: 0.62, mat: 'antiqueGold', win: false },
      { x: 18.5, z: 9, w: 5.2, d: 6.6, h: 116, flare: 0.62, mat: 'brushedGold', win: false },

      // Dramatic Back Spine Pipes (ensures majestic 360° silhouette from mountain rear too!)
      { x: 0, z: -22, w: 10.5, d: 11.5, h: 196, flare: 0.45, mat: 'brushedGold', win: false },
      { x: -10, z: -20, w: 8.4, d: 9.6, h: 164, flare: 0.48, mat: 'ivoryStone', win: false },
      { x: 10, z: -20, w: 8.4, d: 9.6, h: 168, flare: 0.48, mat: 'antiqueGold', win: false },
      { x: -21, z: -18, w: 7.8, d: 8.8, h: 132, flare: 0.52, mat: 'darkBronze', win: false },
      { x: 21, z: -18, w: 7.8, d: 8.8, h: 136, flare: 0.52, mat: 'brushedGold', win: false },
      { x: -32, z: -14, w: 7.2, d: 8.2, h: 102, flare: 0.54, mat: 'antiqueGold', win: false },
      { x: 32, z: -14, w: 7.2, d: 8.2, h: 108, flare: 0.54, mat: 'slateStone', win: false },

      // Lower sweeping eastern cascade tail (matches iconic asymmetrical right slope of ref image 1!)
      { x: 49, z: 0, w: 6.2, d: 7.4, h: 72, flare: 0.56, mat: 'antiqueGold', win: false },
      { x: 56, z: -2, w: 5.8, d: 7.0, h: 58, flare: 0.58, mat: 'darkBronze', win: false },
      { x: 63, z: -4, w: 5.4, d: 6.4, h: 46, flare: 0.60, mat: 'antiqueGold', win: false },
      { x: -49, z: 2, w: 6.0, d: 7.0, h: 68, flare: 0.56, mat: 'antiqueGold', win: false },
    ];

    const ringGeo = new THREE.TorusGeometry(4.4, 0.55, 6, 12);
    ringGeo.rotateX(Math.PI / 2);
    this._disposables.push(ringGeo);

    shafts.forEach((s) => {
      const geo = buildFlutedShaftGeometry(s.w, s.d, s.h, s.flare, 0.72);
      const mesh = new THREE.Mesh(geo, this.mats[s.mat]);
      mesh.position.set(s.x, 30, s.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tg.add(mesh);
      this._disposables.push(geo);

      // Ornate collar bands & subtle vertical lancet light strips on key shafts
      if (s.h > 135) {
        const crownCollar = new THREE.Mesh(ringGeo, this.mats.polishedGold);
        crownCollar.position.set(s.x, 30 + s.h * 0.88, s.z);
        crownCollar.scale.setScalar(s.w / 10.5);
        tg.add(crownCollar);
      }
      if (s.win) {
        const slitH = s.h * 0.44;
        const slitGeo = new THREE.BoxGeometry(s.w * 0.22, slitH, 0.9);
        const slit = new THREE.Mesh(slitGeo, s.h > 175 ? this.mats.windowGlow : this.mats.windowSubtle);
        slit.position.set(s.x, 30 + s.h * 0.46, s.z + s.d * 0.46);
        tg.add(slit);
        this._disposables.push(slitGeo);
      }
    });

    // Ornate Hero Crown Finial atop the very highest spire
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.2, 16, 8), this.mats.polishedGold);
    crownBase.position.set(0, 248, -8);
    tg.add(crownBase);
    const finialTip = new THREE.Mesh(new THREE.ConeGeometry(2.6, 26, 8), this.mats.polishedGold);
    finialTip.position.set(0, 268, -8);
    tg.add(finialTip);
    // Floating delicate golden solar halo crest ring framing the crown
    const halo = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.48, 8, 24), this.mats.windowGlow);
    halo.position.set(0, 256, -8);
    halo.rotation.y = Math.PI * 0.15;
    tg.add(halo);
    this._crownHalo = halo;
    this._disposables.push(crownBase.geometry, finialTip.geometry, halo.geometry);

    this.palaceRoot.add(tg);
  }

  _buildWingsAndGalleries() {
    const wg = new THREE.Group();
    wg.name = 'PalaceWingsAndGalleries';

    // Flanking architectural wings sweeping out onto the upper terrace
    [-1, 1].forEach((side) => {
      const wing = new THREE.Group();
      wing.position.set(side * 66, 26, 8);

      const hallGeo = new THREE.BoxGeometry(44, 34, 36);
      const hall = new THREE.Mesh(hallGeo, this.mats.ivoryStone);
      hall.position.y = 17;
      hall.castShadow = true;
      hall.receiveShadow = true;
      wing.add(hall);

      const roofGeo = new THREE.ConeGeometry(29, 26, 4);
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, this.mats.brushedGold);
      roof.scale.set(1.22, 1, 0.96);
      roof.position.y = 46;
      wing.add(roof);

      // Corner spire tower on outer end of each wing
      const spireGeo = buildFlutedShaftGeometry(11, 11, 78, 0.42, 0.56);
      const spire = new THREE.Mesh(spireGeo, this.mats.polishedGold);
      spire.position.set(side * 22, 0, -4);
      spire.castShadow = true;
      wing.add(spire);

      // Tall arched windows along wing face
      for (let w = -12; w <= 12; w += 8) {
        const winGeo = new THREE.BoxGeometry(3.2, 16, 1.4);
        const win = new THREE.Mesh(winGeo, this.mats.windowSubtle);
        win.position.set(w, 18, 18.2);
        wing.add(win);
        this._disposables.push(winGeo);
      }

      // Elevated arched sky-bridge connecting wing to lower organ-pipe flank
      const bridgeGeo = new THREE.BoxGeometry(28, 4.5, 10);
      const bridge = new THREE.Mesh(bridgeGeo, this.mats.antiqueGold);
      bridge.position.set(-side * 24, 24, -10);
      wing.add(bridge);

      this._disposables.push(hallGeo, roofGeo, spireGeo, bridgeGeo);
      wg.add(wing);
    });

    this.palaceRoot.add(wg);
  }

  _buildGrandEntranceHall() {
    const eg = new THREE.Group();
    eg.name = 'PalaceGrandEntrance';
    eg.position.set(0, 26, 36);

    // Monumental Vaulted Portico Arch (evoking ref image 3!)
    const archGeo = new THREE.TorusGeometry(20, 4.8, 10, 24, Math.PI);
    const arch = new THREE.Mesh(archGeo, this.mats.polishedGold);
    arch.position.set(0, 22, 0);
    eg.add(arch);

    const archOuterGeo = new THREE.TorusGeometry(25.5, 3.2, 8, 24, Math.PI);
    const archOuter = new THREE.Mesh(archOuterGeo, this.mats.darkBronze);
    archOuter.position.set(0, 22, 2.2);
    eg.add(archOuter);

    // Deep recessed interior hall glowing gently with warm golden sanctuary light
    const hallDepthGeo = new THREE.BoxGeometry(36, 42, 24);
    const hallBack = new THREE.Mesh(hallDepthGeo, this.mats.darkBronze);
    hallBack.position.set(0, 20, -14);
    eg.add(hallBack);

    const glowBackdropGeo = new THREE.PlaneGeometry(24, 34);
    const glowBackdrop = new THREE.Mesh(glowBackdropGeo, this.mats.windowGlow);
    glowBackdrop.position.set(0, 18, -2.5);
    eg.add(glowBackdrop);

    // Monumental parted double golden doors framed inside the deep recess
    [-9.5, 9.5].forEach((dx) => {
      const doorGeo = new THREE.BoxGeometry(9.2, 32, 2.6);
      const door = new THREE.Mesh(doorGeo, this.mats.brushedGold);
      door.position.set(dx, 16, 0.5);
      door.rotation.y = dx < 0 ? 0.34 : -0.34;
      eg.add(door);
      this._disposables.push(doorGeo);
    });

    // Colossal fluted colonnade pillars framing the portico
    const colGeo = new THREE.CylinderGeometry(2.6, 3.2, 38, 10);
    [-25, -18, 18, 25].forEach((px) => {
      const col = new THREE.Mesh(colGeo, this.mats.ivoryStone);
      col.position.set(px, 19, 4.5);
      col.castShadow = true;
      eg.add(col);
      const capGeo = new THREE.CylinderGeometry(3.8, 2.8, 3.4, 10);
      const cap = new THREE.Mesh(capGeo, this.mats.polishedGold);
      cap.position.set(px, 38, 4.5);
      eg.add(cap);
      this._disposables.push(capGeo);
    });

    // Flanking Colossal Horned Warrior Guardian Statues!
    [-16, 16].forEach((sx, idx) => {
      const gStat = buildGuardianStatue(this.mats.darkBronze, this.mats.polishedGold, 1.38);
      gStat.position.set(sx, 0, 14);
      gStat.rotation.y = idx === 0 ? 0.25 : -0.25;
      eg.add(gStat);
    });

    this._disposables.push(archGeo, archOuterGeo, hallDepthGeo, glowBackdropGeo, colGeo);
    this.palaceRoot.add(eg);
  }

  _buildRoyalCourtyardAndApproach() {
    const cg = new THREE.Group();
    cg.name = 'PalaceRoyalCourtyard';

    // Grand broad stone staircase sweeping down from portico (+Z) to the open courtyard
    for (let i = 0; i < 6; i++) {
      const w = 54 + i * 8;
      const stepGeo = new THREE.BoxGeometry(w, 4.2, 8.5);
      const step = new THREE.Mesh(stepGeo, i % 2 === 0 ? this.mats.ivoryStone : this.mats.antiqueGold);
      step.position.set(0, 24 - i * 3.8, 48 + i * 7.2);
      step.receiveShadow = true;
      cg.add(step);
      this._disposables.push(stepGeo);
    }

    // Elaborate paved circular ceremonial plaza (concentric golden sunburst paving!)
    const plazaGeo = new THREE.CylinderGeometry(58, 64, 12, 32);
    const plaza = new THREE.Mesh(plazaGeo, [this.mats.slateStone, this.mats.courtyardFloor, this.mats.slateStone]);
    plaza.position.set(0, -1, 108);
    plaza.receiveShadow = true;
    cg.add(plaza);
    this._disposables.push(plazaGeo);

    // Outer courtyard golden parapet rim & paired guardian statues along ceremonial avenue
    const rimGeo = new THREE.TorusGeometry(57.5, 1.4, 8, 48);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, this.mats.brushedGold);
    rim.position.set(0, 5.2, 108);
    cg.add(rim);
    this._disposables.push(rimGeo);

    // Twin reflecting pools framing the grand ceremonial axis
    [-28, 28].forEach((px) => {
      const basinGeo = new THREE.BoxGeometry(16, 2.2, 38);
      const basin = new THREE.Mesh(basinGeo, this.mats.antiqueGold);
      basin.position.set(px, 5.0, 108);
      cg.add(basin);

      const waterGeo = new THREE.PlaneGeometry(13.5, 35.5);
      waterGeo.rotateX(-Math.PI / 2);
      const water = new THREE.Mesh(waterGeo, this.mats.poolWater);
      water.position.set(px, 6.2, 108);
      cg.add(water);
      this._disposables.push(basinGeo, waterGeo);
    });

    // Guard colonnade lining the grand approach causeway south toward future city
    [88, 118, 146].forEach((rz) => {
      [-17, 17].forEach((rx) => {
        const st = buildGuardianStatue(this.mats.darkBronze, this.mats.brushedGold, 0.78);
        st.position.set(rx, 4.8, rz);
        st.rotation.y = rx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        cg.add(st);
      });
    });

    // Grand sloped approach ramp descending gracefully onto the southern promenade shelf
    const rampGeo = new THREE.BoxGeometry(28, 6, 78);
    const ramp = new THREE.Mesh(rampGeo, this.mats.ivoryStone);
    ramp.position.set(0, -14, 178);
    ramp.rotation.x = 0.28;
    cg.add(ramp);
    this._disposables.push(rampGeo);

    this.palaceRoot.add(cg);
  }

  _buildRoyalGardens() {
    const gg = new THREE.Group();
    gg.name = 'PalaceRoyalGardens';

    // Flanking landscaped terrace gardens with reflecting pools, golden planters & sculpted trees
    [-1, 1].forEach((side) => {
      const garden = new THREE.Group();
      garden.position.set(side * 96, 2, 48);

      // Stepped stone garden terrace anchored into plateau flank
      const padGeo = new THREE.CylinderGeometry(32, 38, 22, 12);
      const pad = new THREE.Mesh(padGeo, this.mats.ivoryStone);
      pad.position.y = -4;
      garden.add(pad);

      // Circular golden fountain centerpiece
      const rimGeo = new THREE.TorusGeometry(9.5, 1.1, 8, 20);
      rimGeo.rotateX(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, this.mats.brushedGold);
      rim.position.y = 7.4;
      garden.add(rim);

      const waterGeo = new THREE.CircleGeometry(9.0, 20);
      waterGeo.rotateX(-Math.PI / 2);
      const water = new THREE.Mesh(waterGeo, this.mats.poolWater);
      water.position.y = 7.6;
      garden.add(water);

      const spoutGeo = new THREE.ConeGeometry(2.2, 7.5, 8);
      const spout = new THREE.Mesh(spoutGeo, this.mats.polishedGold);
      spout.position.y = 10.5;
      garden.add(spout);

      // Ring of ornamental golden & emerald sanctuary trees in golden planters
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.3;
        const tx = Math.cos(ang) * 21;
        const tz = Math.sin(ang) * 21;

        const planterGeo = new THREE.CylinderGeometry(3.2, 2.4, 2.8, 8);
        const planter = new THREE.Mesh(planterGeo, this.mats.antiqueGold);
        planter.position.set(tx, 7.8, tz);
        garden.add(planter);

        const trunkGeo = new THREE.CylinderGeometry(0.45, 0.72, 6.2, 6);
        const trunk = new THREE.Mesh(trunkGeo, this.mats.darkBronze);
        trunk.position.set(tx, 11.4, tz);
        garden.add(trunk);

        const crownGeo = new THREE.IcosahedronGeometry(4.2 + (i % 2) * 1.1, 0);
        const crown = new THREE.Mesh(crownGeo, i % 2 === 0 ? this.mats.foliageGold : this.mats.foliageGreen);
        crown.position.set(tx, 15.8, tz);
        crown.scale.set(1.15, 0.85, 1.15);
        garden.add(crown);

        this._disposables.push(planterGeo, trunkGeo, crownGeo);
      }

      this._disposables.push(padGeo, rimGeo, waterGeo, spoutGeo);
      gg.add(garden);
    });

    this.palaceRoot.add(gg);
  }

  _buildWarmGlowAccents() {
    // Soft warm local radiance illuminating the palace entrance hall & pinnacle crown
    const hallGlow = new THREE.PointLight('#ffca74', 2400, 190, 1.4);
    hallGlow.position.set(0, 56, 56);
    this.palaceRoot.add(hallGlow);

    const crownGlow = new THREE.PointLight('#ffda8c', 1800, 220, 1.5);
    crownGlow.position.set(0, 256, 12);
    this.palaceRoot.add(crownGlow);
  }

  update(t) {
    this.uTime.value = t;
    if (this._crownHalo) {
      this._crownHalo.rotation.y = t * 0.25;
      this._crownHalo.rotation.x = Math.sin(t * 0.32) * 0.14;
    }
  }

  dispose() {
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
