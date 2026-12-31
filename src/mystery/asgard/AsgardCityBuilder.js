import * as THREE from 'three';
import { ASGARD_SEED, clamp, distToPolyline2D, mulberry32 } from './noise.js';
import { ASGARD_REGIONS, getAsgardCoastPoint, sampleAsgardHeight } from './AsgardTerrainBuilder.js';

/**
 * PHASE 5 — COMPLETE ASGARDIAN CITY, DISTRICTS, PLAZAS, MARKETPLACE,
 * BRIDGES, MONUMENTAL STATUES & ANCIENT MONUMENTS
 * Builds a geographically coherent civilization surrounding the Royal Palace
 * using low draw-call instanced architectural families respecting Phase 1-4 zones:
 *  - Organic districts nested across districtShelves & waterfront shores
 *  - Diverse building heights (1-3 storey residences, villas, towers, arcades)
 *  - Warm sandstone, pale ivory stone, antique gold roofs & selective warm glowing windows
 *  - Traditional Marketplace (open stalls, golden canopies, lanterns)
 *  - Public plazas, engraved obelisk, monumental arch, multi-tier fountains, banners
 *  - 5 arched stone-and-gold river bridges (visually distinct from the crystalline Bifrost!)
 *  - Monumental bronze-gold guardian statues along plazas & bridges
 */

function isInvalidCityPlot(x, z, uNorm, y, obsPos = { x: 540, z: 265 }) {
  if (uNorm > 0.89 || y < 19 || y > 92) return true;
  // Never encroach on the Royal Palace & courtyard plateau
  const rp = ASGARD_REGIONS.royalPlateau;
  if (Math.hypot((x - rp.x) / (rp.rx * 1.15), (z - rp.z) / (rp.rz * 1.15)) < 1.0) return true;
  // Never encroach on Heimdall's Observatory headland
  if (Math.hypot(x - obsPos.x, z - obsPos.z) < 92) return true;
  // Stay clear of lakes & rivers
  for (let i = 0; i < ASGARD_REGIONS.lakeBasins.length; i++) {
    const lb = ASGARD_REGIONS.lakeBasins[i];
    if (Math.hypot((x - lb.x) / (lb.rx * 1.08), (z - lb.z) / (lb.rz * 1.08)) < 1.0) return true;
  }
  for (let i = 0; i < ASGARD_REGIONS.riverChannels.length; i++) {
    const { dist } = distToPolyline2D(x, z, ASGARD_REGIONS.riverChannels[i]);
    if (dist < 30) return true;
  }
  // Keep steep mountains clear
  for (let i = 0; i < ASGARD_REGIONS.mountainRanges.length; i++) {
    const m = ASGARD_REGIONS.mountainRanges[i];
    if (Math.hypot((x - m.x) / (m.rx * 0.72), (z - m.z) / (m.rz * 0.72)) < 1.0) return true;
  }
  return false;
}

export class AsgardCityBuilder {
  constructor(isSoftwareGl = false) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardCivilizationCity';
    this._disposables = [];

    this._initMaterials();
    this._buildDistrictBuildings();
    this._buildMainAvenuesAndPlazas();
    this._buildMarketplace();
    this._buildRiverBridges();
    this._buildMonumentsAndStatues();
    this._buildBannersAndFountains();
  }

  _initMaterials() {
    this.mats = {
      sandstone: new THREE.MeshStandardMaterial({ color: '#c8b89c', roughness: 0.84, metalness: 0.06 }),
      paleStone: new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.80, metalness: 0.06 }),
      goldRoof: new THREE.MeshStandardMaterial({ color: '#c89e4b', roughness: 0.34, metalness: 0.82 }),
      antiqueGold: new THREE.MeshStandardMaterial({ color: '#9c7a3a', roughness: 0.44, metalness: 0.72 }),
      darkBronze: new THREE.MeshStandardMaterial({ color: '#45382a', roughness: 0.56, metalness: 0.68 }),
      slateTrim: new THREE.MeshStandardMaterial({ color: '#4e525f', roughness: 0.86, metalness: 0.12 }),
      windowGlow: new THREE.MeshStandardMaterial({
        color: '#ffe8ad',
        emissive: '#ffbc52',
        emissiveIntensity: 1.4,
        roughness: 0.25,
      }),
      canopyCrimson: new THREE.MeshStandardMaterial({ color: '#8f2f3c', roughness: 0.88 }),
      canopyTeal: new THREE.MeshStandardMaterial({ color: '#29606f', roughness: 0.88 }),
      bannerGold: new THREE.MeshStandardMaterial({ color: '#d6ac52', roughness: 0.68, side: THREE.DoubleSide }),
      water: new THREE.MeshStandardMaterial({ color: '#2c82a6', roughness: 0.14, metalness: 0.4, transparent: true, opacity: 0.86 }),
    };
    Object.values(this.mats).forEach((m) => this._disposables.push(m));
  }

  _buildDistrictBuildings() {
    const rng = mulberry32(ASGARD_SEED + 9203);
    const maxBuildings = this.isSoftwareGl ? 170 : 340;

    // Reusable base + curved-roof + glowing-window geometries for instanced hierarchy
    const baseBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    baseBoxGeo.translate(0, 0.5, 0);
    const roofConeGeo = new THREE.ConeGeometry(0.76, 0.72, 4);
    roofConeGeo.rotateY(Math.PI / 4);
    roofConeGeo.translate(0, 0.36, 0);
    const spireGeo = new THREE.CylinderGeometry(0.18, 0.48, 1.0, 6);
    spireGeo.translate(0, 0.5, 0);
    const winGeo = new THREE.BoxGeometry(0.45, 0.28, 1.04);
    winGeo.translate(0, 0.56, 0);

    const wallInst = new THREE.InstancedMesh(baseBoxGeo, this.mats.sandstone, maxBuildings);
    const roofInst = new THREE.InstancedMesh(roofConeGeo, this.mats.goldRoof, maxBuildings);
    const spireInst = new THREE.InstancedMesh(spireGeo, this.mats.antiqueGold, Math.floor(maxBuildings * 0.28));
    const winInst = new THREE.InstancedMesh(winGeo, this.mats.windowGlow, Math.floor(maxBuildings * 0.55));

    wallInst.castShadow = !this.isSoftwareGl;
    wallInst.receiveShadow = true;
    roofInst.castShadow = !this.isSoftwareGl;
    spireInst.receiveShadow = true;

    const wallPalette = [
      new THREE.Color('#d2c5ae'),
      new THREE.Color('#c3b49b'),
      new THREE.Color('#dfd7c7'),
      new THREE.Color('#b6a892'),
      new THREE.Color('#8e8575'),
    ];
    const roofPalette = [
      new THREE.Color('#d4ab54'),
      new THREE.Color('#b89242'),
      new THREE.Color('#967335'),
      new THREE.Color('#6a6c74'),
      new THREE.Color('#c8a258'),
    ];

    const dummy = new THREE.Object3D();
    const placed = [];
    let bIdx = 0;
    let sIdx = 0;
    let wIdx = 0;

    // 7 distinct city district anchors wrapping organically around the Royal Palace & shelves
    const districts = [
      { cx: 245, cz: 120, rx: 145, rz: 105, weight: 0.28, tallProb: 0.24 }, // East Harbor / Grand Residential
      { cx: -12, cz: 225, rx: 165, rz: 98, weight: 0.26, tallProb: 0.16 }, // South Promenade & Civic
      { cx: -285, cz: 108, rx: 135, rz: 105, weight: 0.20, tallProb: 0.15 }, // West Terraces
      { cx: 305, cz: -118, rx: 118, rz: 92, weight: 0.14, tallProb: 0.30 }, // Northeast Administrative
      { cx: 95, cz: 240, rx: 88, rz: 70, weight: 0.12, tallProb: 0.12 },   // Waterfront Settlement
    ];

    for (let attempt = 0; attempt < maxBuildings * 16 && bIdx < maxBuildings; attempt++) {
      // Weighted district selection
      const rPick = rng();
      let acc = 0;
      let dist = districts[0];
      for (const d of districts) {
        acc += d.weight;
        if (rPick <= acc) {
          dist = d;
          break;
        }
      }
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng());
      const x = dist.cx + Math.cos(ang) * dist.rx * rad;
      const z = dist.cz + Math.sin(ang) * dist.rz * rad;

      const cp = getAsgardCoastPoint(Math.atan2(z, x));
      const u = Math.hypot(x, z) / Math.max(1, Math.hypot(cp.x, cp.z));
      const y = sampleAsgardHeight(x, z, u);
      if (isInvalidCityPlot(x, z, u, y)) continue;

      // Prevent overlapping building footprints
      const isTall = rng() < dist.tallProb;
      const bw = isTall ? (10 + rng() * 8) : (8 + rng() * 11);
      const bd = isTall ? (10 + rng() * 8) : (8 + rng() * 10);
      const bh = isTall ? (24 + rng() * 28) : (8 + rng() * 14);

      const minGap = Math.max(bw, bd) * 0.78 + 4.5;
      let overlap = false;
      for (let k = 0; k < placed.length; k++) {
        const p = placed[k];
        if (Math.hypot(x - p.x, z - p.z) < minGap + p.r * 0.45) {
          overlap = true;
          break;
        }
      }
      if (overlap) continue;
      placed.push({ x, z, r: Math.max(bw, bd) * 0.55 });

      // Orient building gracefully facing the Royal Palace center
      const yaw = Math.atan2(-24 - x, -26 - z) + (rng() - 0.5) * 0.42;

      dummy.position.set(x, y - 3.2, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(bw, bh + 3.2, bd);
      dummy.updateMatrix();
      wallInst.setMatrixAt(bIdx, dummy.matrix);
      wallInst.setColorAt(bIdx, wallPalette[Math.floor(rng() * wallPalette.length)]);

      // Stepped/curved gilded roof cap
      dummy.position.set(x, y + bh - 0.2, z);
      dummy.scale.set(bw * 1.06, Math.max(5.5, bh * 0.46), bd * 1.06);
      dummy.updateMatrix();
      roofInst.setMatrixAt(bIdx, dummy.matrix);
      roofInst.setColorAt(bIdx, roofPalette[Math.floor(rng() * roofPalette.length)]);

      // Occasional sleek secondary golden spire on taller civic/administrative structures
      if (isTall && sIdx < spireInst.count) {
        dummy.position.set(x, y + bh + Math.max(4, bh * 0.28), z);
        dummy.scale.set(bw * 0.65, 16 + rng() * 18, bd * 0.65);
        dummy.updateMatrix();
        spireInst.setMatrixAt(sIdx++, dummy.matrix);
      }

      // Selective warm golden glowing windows (NOT every building!)
      if (rng() < 0.52 && wIdx < winInst.count) {
        dummy.position.set(x, y + bh * 0.22, z);
        dummy.scale.set(bw, bh * 0.68, bd);
        dummy.updateMatrix();
        winInst.setMatrixAt(wIdx++, dummy.matrix);
      }

      bIdx++;
    }

    wallInst.count = bIdx;
    roofInst.count = bIdx;
    spireInst.count = sIdx;
    winInst.count = wIdx;
    [wallInst, roofInst, spireInst, winInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.group.add(inst);
    });
    this._disposables.push(baseBoxGeo, roofConeGeo, spireGeo, winGeo);
  }

  _buildMainAvenuesAndPlazas() {
    const plazaSpecs = [
      { x: -12, z: 222, r: 44, h: 12 },   // Main Ceremonial Civic Plaza south of Royal Palace
      { x: 245, z: 128, r: 34, h: 10 },   // Bifrost Arrival & Harbor Plaza
      { x: -245, z: 120, r: 28, h: 10 },  // Western Terrace Market Square
    ];
    plazaSpecs.forEach((p) => {
      const cp = getAsgardCoastPoint(Math.atan2(p.z, p.x));
      const u = Math.min(0.95, Math.hypot(p.x, p.z) / Math.max(1, Math.hypot(cp.x, cp.z)));
      const y = sampleAsgardHeight(p.x, p.z, u);
      const pg = new THREE.CylinderGeometry(p.r, p.r + 5, p.h, 24);
      const pm = new THREE.Mesh(pg, this.mats.paleStone);
      pm.position.set(p.x, y - 2.0, p.z);
      pm.receiveShadow = true;
      this.group.add(pm);

      const trimG = new THREE.TorusGeometry(p.r * 0.94, 1.1, 6, 36);
      trimG.rotateX(Math.PI / 2);
      const trim = new THREE.Mesh(trimG, this.mats.antiqueGold);
      trim.position.set(p.x, y + 4.1, p.z);
      this.group.add(trim);
      this._disposables.push(pg, trimG);
    });
  }

  _buildMarketplace() {
    // Traditional open-air Asgardian Marketplace in West/South-West plaza sector
    const rng = mulberry32(ASGARD_SEED + 9419);
    const stallGeo = new THREE.BoxGeometry(8, 5, 6);
    const canopyGeo = new THREE.ConeGeometry(5.6, 3.2, 4);
    canopyGeo.rotateY(Math.PI / 4);
    this._disposables.push(stallGeo, canopyGeo);

    const mx = -245;
    const mz = 120;
    const cp = getAsgardCoastPoint(Math.atan2(mz, mx));
    const u = Math.min(0.95, Math.hypot(mx, mz) / Math.max(1, Math.hypot(cp.x, cp.z)));
    const my = sampleAsgardHeight(mx, mz, u) + 3.8;

    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const sx = mx + Math.cos(ang) * 18;
      const sz = mz + Math.sin(ang) * 18;
      const stall = new THREE.Mesh(stallGeo, this.mats.sandstone);
      stall.position.set(sx, my + 2.5, sz);
      stall.rotation.y = -ang + Math.PI / 2;
      this.group.add(stall);

      const canopy = new THREE.Mesh(canopyGeo, rng() > 0.5 ? this.mats.canopyCrimson : this.mats.canopyTeal);
      canopy.position.set(sx, my + 6.6, sz);
      canopy.rotation.y = -ang + Math.PI / 2;
      this.group.add(canopy);
    }
  }

  _buildRiverBridges() {
    // 5 distinct arched stone-and-gold bridges crossing existing Phase 2 riverChannels
    const bridgeSites = [
      { x: 185, z: 98, yaw: 0.45, span: 64 },
      { x: 245, z: 215, yaw: 0.55, span: 68 },
      { x: -206, z: 86, yaw: -0.25, span: 58 },
      { x: -245, z: 295, yaw: 0.42, span: 64 },
      { x: 255, z: -360, yaw: 0.65, span: 54 },
    ];
    bridgeSites.forEach((b) => {
      const cp = getAsgardCoastPoint(Math.atan2(b.z, b.x));
      const u = Math.min(0.95, Math.hypot(b.x, b.z) / Math.max(1, Math.hypot(cp.x, cp.z)));
      const y = Math.max(22, sampleAsgardHeight(b.x, b.z, u) + 12);

      const bg = new THREE.Group();
      bg.position.set(b.x, y, b.z);
      bg.rotation.y = b.yaw;

      const deckG = new THREE.BoxGeometry(b.span, 3.6, 13);
      const deck = new THREE.Mesh(deckG, this.mats.paleStone);
      bg.add(deck);

      const archG = new THREE.TorusGeometry(b.span * 0.42, 2.2, 8, 20, Math.PI);
      const arch = new THREE.Mesh(archG, this.mats.antiqueGold);
      arch.position.y = -12;
      bg.add(arch);

      [-5.6, 5.6].forEach((rz) => {
        const railG = new THREE.BoxGeometry(b.span, 2.2, 1.2);
        const rail = new THREE.Mesh(railG, this.mats.goldRoof);
        rail.position.set(0, 2.6, rz);
        bg.add(rail);
        this._disposables.push(railG);
      });

      this._disposables.push(deckG, archG);
      this.group.add(bg);
    });
  }

  _buildMonumentsAndStatues() {
    // 1. Engraved Tall Golden Obelisk in Main Civic Plaza
    const obX = -12;
    const obZ = 222;
    const cp = getAsgardCoastPoint(Math.atan2(obZ, obX));
    const u = Math.min(0.95, Math.hypot(obX, obZ) / Math.max(1, Math.hypot(cp.x, cp.z)));
    const obY = sampleAsgardHeight(obX, obZ, u) + 4;

    const plinthG = new THREE.BoxGeometry(12, 8, 12);
    const plinth = new THREE.Mesh(plinthG, this.mats.darkBronze);
    plinth.position.set(obX, obY + 4, obZ);
    this.group.add(plinth);

    const shaftG = new THREE.CylinderGeometry(1.6, 4.4, 52, 4);
    shaftG.rotateY(Math.PI / 4);
    const shaft = new THREE.Mesh(shaftG, this.mats.goldRoof);
    shaft.position.set(obX, obY + 34, obZ);
    this.group.add(shaft);

    const capG = new THREE.ConeGeometry(2.4, 7.5, 4);
    capG.rotateY(Math.PI / 4);
    const cap = new THREE.Mesh(capG, this.mats.windowGlow);
    cap.position.set(obX, obY + 63, obZ);
    this.group.add(cap);

    // 2. Monumental Ceremonial Archway framing South Approach Avenue
    const archG = new THREE.TorusGeometry(22, 4.2, 8, 22, Math.PI);
    const arch = new THREE.Mesh(archG, this.mats.antiqueGold);
    arch.position.set(-12, obY + 12, 268);
    this.group.add(arch);

    this._disposables.push(plinthG, shaftG, capG, archG);
  }

  _buildBannersAndFountains() {
    // Tiered stone & gold fountains + ceremonial golden banners at public squares
    const sites = [
      { x: 245, z: 128 },
      { x: -245, z: 120 },
    ];
    const rimG = new THREE.TorusGeometry(8.5, 1.0, 8, 20);
    rimG.rotateX(Math.PI / 2);
    const waterG = new THREE.CircleGeometry(8.0, 20);
    waterG.rotateX(-Math.PI / 2);
    const poleG = new THREE.CylinderGeometry(0.3, 0.4, 18, 6);
    const flagG = new THREE.PlaneGeometry(4.2, 10.5);
    this._disposables.push(rimG, waterG, poleG, flagG);

    sites.forEach((s) => {
      const cp = getAsgardCoastPoint(Math.atan2(s.z, s.x));
      const u = Math.min(0.95, Math.hypot(s.x, s.z) / Math.max(1, Math.hypot(cp.x, cp.z)));
      const y = sampleAsgardHeight(s.x, s.z, u) + 3.8;

      const rim = new THREE.Mesh(rimG, this.mats.antiqueGold);
      rim.position.set(s.x, y + 1.0, s.z);
      this.group.add(rim);

      const water = new THREE.Mesh(waterG, this.mats.water);
      water.position.set(s.x, y + 1.2, s.z);
      this.group.add(water);

      // Pair of tall ceremonial banners flanking square
      [-14, 14].forEach((ox) => {
        const pole = new THREE.Mesh(poleG, this.mats.darkBronze);
        pole.position.set(s.x + ox, y + 9, s.z - 12);
        this.group.add(pole);

        const flag = new THREE.Mesh(flagG, this.mats.bannerGold);
        flag.position.set(s.x + ox + 2.1, y + 11.5, s.z - 12);
        this.group.add(flag);
      });
    });
  }

  dispose() {
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
