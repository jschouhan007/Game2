import * as THREE from 'three';
import {
  ASGARD_SEED,
  clamp,
  distToPolyline2D,
  fbm2D,
  mulberry32,
} from './noise.js';
import { ASGARD_REGIONS, getAsgardCoastPoint, sampleAsgardHeight } from './AsgardTerrainBuilder.js';

/**
 * PHASE 2 — ASGARD GREEN VALLEYS, FORESTS, MEADOWS & FLORA
 * Populates valleys, rolling hills, lakeshores, terraces, and mountain foothills
 * with varied Nordic conifers, broadleaf groves, occasional golden ornamental trees,
 * natural shrubs, and wildflower patches — while leaving the central Royal Plateau
 * and future city district shelves intentionally clear for Phase 3.
 */

function isReservedOrWet(x, z, uNorm, y, peakList = []) {
  if (uNorm > 0.945) return true;
  if (y < 18.5 || y > 106) return true;

  // Keep central Royal Plateau crown wide open for Phase 3 Royal Palace
  const rp = ASGARD_REGIONS.royalPlateau;
  if (Math.hypot((x - rp.x) / (rp.rx * 0.90), (z - rp.z) / (rp.rz * 0.90)) < 1.0) return true;

  // Keep core centers of future city districts open (allow lush green borders around edges)
  for (let i = 0; i < ASGARD_REGIONS.districtShelves.length; i++) {
    const sh = ASGARD_REGIONS.districtShelves[i];
    if (Math.hypot((x - sh.x) / (sh.rx * 0.56), (z - sh.z) / (sh.rz * 0.56)) < 1.0) return true;
  }

  // Keep inside lake basins completely dry-tree-free
  for (let i = 0; i < ASGARD_REGIONS.lakeBasins.length; i++) {
    const lb = ASGARD_REGIONS.lakeBasins[i];
    if (Math.hypot((x - lb.x) / (lb.rx * 1.08), (z - lb.z) / (lb.rz * 1.08)) < 1.0) return true;
  }

  // Keep rivers clear
  for (let i = 0; i < ASGARD_REGIONS.riverChannels.length; i++) {
    const { dist } = distToPolyline2D(x, z, ASGARD_REGIONS.riverChannels[i]);
    if (dist < 28) return true;
  }

  // Avoid planting inside steep peak cores
  for (let i = 0; i < peakList.length; i++) {
    const p = peakList[i];
    if (Math.hypot((x - p.x) / (p.rx * 0.68), (z - p.z) / (p.rz * 0.68)) < 1.0) return true;
  }

  return false;
}

/** Merged multi-tier Nordic conifer crown + trunk builder for low draw-call instancing */
function buildConiferCrownGeo() {
  const parts = [
    { r: 1.0, h: 2.2, y: 1.4 },
    { r: 0.78, h: 2.0, y: 2.7 },
    { r: 0.52, h: 1.8, y: 3.9 },
  ];
  const positions = [];
  const normals = [];
  const indices = [];
  let offset = 0;
  for (const p of parts) {
    const g = new THREE.ConeGeometry(p.r, p.h, 7, 1);
    g.translate(0, p.y, 0);
    const nonIdx = g.toNonIndexed();
    nonIdx.computeVertexNormals();
    const pa = nonIdx.attributes.position.array;
    const na = nonIdx.attributes.normal.array;
    for (let i = 0; i < pa.length; i++) {
      positions.push(pa[i]);
      normals.push(na[i]);
    }
    for (let i = 0; i < pa.length / 3; i++) {
      indices.push(offset + i);
    }
    offset += pa.length / 3;
    g.dispose();
    nonIdx.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/** Organic clustered broadleaf crown geometry */
function buildBroadleafCrownGeo() {
  const clusters = [
    { x: 0, y: 2.8, z: 0, sx: 1.35, sy: 1.15, sz: 1.25 },
    { x: 0.78, y: 2.4, z: 0.35, sx: 0.92, sy: 0.85, sz: 0.88 },
    { x: -0.72, y: 2.5, z: -0.32, sx: 0.88, sy: 0.82, sz: 0.92 },
    { x: 0.12, y: 3.55, z: -0.22, sx: 0.82, sy: 0.78, sz: 0.80 },
  ];
  const positions = [];
  const normals = [];
  const indices = [];
  let offset = 0;
  for (const c of clusters) {
    const g = new THREE.IcosahedronGeometry(1.0, 0);
    g.scale(c.sx, c.sy, c.sz);
    g.translate(c.x, c.y, c.z);
    const nonIdx = g.toNonIndexed();
    nonIdx.computeVertexNormals();
    const pa = nonIdx.attributes.position.array;
    const na = nonIdx.attributes.normal.array;
    for (let i = 0; i < pa.length; i++) {
      positions.push(pa[i]);
      normals.push(na[i]);
    }
    for (let i = 0; i < pa.length / 3; i++) {
      indices.push(offset + i);
    }
    offset += pa.length / 3;
    g.dispose();
    nonIdx.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

export class AsgardVegetationBuilder {
  constructor(isSoftwareGl = false, mountainPeaks = []) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardGreenValleysAndForests';
    this._disposables = [];

    this._buildForestsAndFlora(mountainPeaks);
  }

  _buildForestsAndFlora(mountainPeaks) {
    const rng = mulberry32(ASGARD_SEED + 4409);

    const coniferCount = this.isSoftwareGl ? 620 : 1480;
    const broadleafCount = this.isSoftwareGl ? 280 : 680;
    const ornamentalCount = this.isSoftwareGl ? 26 : 64;
    const shrubCount = this.isSoftwareGl ? 320 : 780;
    const flowerCount = this.isSoftwareGl ? 260 : 640;

    // Shared geometries
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.34, 2.2, 6);
    trunkGeo.translate(0, 1.0, 0);
    const coniferGeo = buildConiferCrownGeo();
    const broadleafGeo = buildBroadleafCrownGeo();
    const shrubGeo = new THREE.IcosahedronGeometry(1.0, 0);
    shrubGeo.scale(1.25, 0.68, 1.15);
    shrubGeo.translate(0, 0.35, 0);
    const flowerGeo = new THREE.OctahedronGeometry(0.65, 0);
    flowerGeo.scale(1.8, 0.38, 1.8);
    flowerGeo.translate(0, 0.22, 0);

    // Shared materials
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2b', roughness: 0.94, metalness: 0.0 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.84, metalness: 0.02, flatShading: true });
    const flowerMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, metalness: 0.0, flatShading: true });

    this._disposables.push(trunkGeo, coniferGeo, broadleafGeo, shrubGeo, flowerGeo, trunkMat, foliageMat, flowerMat);

    // Instanced batches
    const maxTrunks = coniferCount + broadleafCount + ornamentalCount;
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrunks);
    const coniferInst = new THREE.InstancedMesh(coniferGeo, foliageMat, coniferCount);
    const broadleafInst = new THREE.InstancedMesh(broadleafGeo, foliageMat, broadleafCount);
    const ornamentalInst = new THREE.InstancedMesh(broadleafGeo, foliageMat, ornamentalCount);
    const shrubInst = new THREE.InstancedMesh(shrubGeo, foliageMat, shrubCount);
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);

    coniferInst.castShadow = !this.isSoftwareGl;
    coniferInst.receiveShadow = true;
    broadleafInst.castShadow = !this.isSoftwareGl;
    broadleafInst.receiveShadow = true;
    ornamentalInst.receiveShadow = true;
    shrubInst.receiveShadow = true;

    const coniferPalette = [
      new THREE.Color('#1f442c'),
      new THREE.Color('#275436'),
      new THREE.Color('#306238'),
      new THREE.Color('#1a392b'),
      new THREE.Color('#3d6a3e'),
    ];
    const broadleafPalette = [
      new THREE.Color('#47783c'),
      new THREE.Color('#5a8e43'),
      new THREE.Color('#6f9c46'),
      new THREE.Color('#3c683a'),
      new THREE.Color('#809c44'),
    ];
    const ornamentalPalette = [
      new THREE.Color('#d6a847'), // Nordic golden birch / amber canopy
      new THREE.Color('#e3bc65'),
      new THREE.Color('#ebe0d6'), // Silver-white alpine blossom
      new THREE.Color('#c8823c'), // Warm autumn copper
    ];
    const flowerPalette = [
      new THREE.Color('#f4d86b'),
      new THREE.Color('#eef4ff'),
      new THREE.Color('#95c5f8'),
      new THREE.Color('#c6a4ee'),
      new THREE.Color('#f0a2b8'),
    ];

    const dummy = new THREE.Object3D();
    let tIdx = 0;
    let cIdx = 0;
    let bIdx = 0;
    let oIdx = 0;
    let sIdx = 0;
    let fIdx = 0;

    // 1. Place forests naturally clustered using FBM grove masks (matches Nordic ref image 1!)
    const totalTreeTries = (coniferCount + broadleafCount) * 7;
    for (let i = 0; i < totalTreeTries && (cIdx < coniferCount || bIdx < broadleafCount); i++) {
      const theta = rng() * Math.PI * 2;
      const cp = getAsgardCoastPoint(theta);
      const rad = Math.sqrt(rng()) * 0.92;
      const x = cp.x * rad;
      const z = cp.z * rad;

      // Grove density mask creates organic meadows & clearings between thick forests
      const grove = fbm2D(x * 0.0085, z * 0.0085, 3, 2.0, 0.5, ASGARD_SEED + 4493);
      if (grove < -0.14 && rng() > 0.25) continue;

      const u = Math.hypot(x, z) / Math.max(1, Math.hypot(cp.x, cp.z));
      const y = sampleAsgardHeight(x, z, u);
      if (isReservedOrWet(x, z, u, y, mountainPeaks)) continue;

      // Higher elevation favors conifers; lush lower valleys mix broadleaf + conifers
      const isConifer = cIdx < coniferCount && (bIdx >= broadleafCount || y > 46 || rng() < 0.66);
      const hScale = isConifer ? (2.6 + rng() * 4.2) : (2.2 + rng() * 3.1);
      const wScale = hScale * (0.78 + rng() * 0.44);
      const yaw = rng() * Math.PI * 2;

      dummy.position.set(x, y - 0.8, z);
      dummy.rotation.set((rng() - 0.5) * 0.06, yaw, (rng() - 0.5) * 0.06);
      dummy.scale.set(wScale, hScale, wScale);
      dummy.updateMatrix();

      if (tIdx < maxTrunks) {
        trunkInst.setMatrixAt(tIdx++, dummy.matrix);
      }

      if (isConifer) {
        coniferInst.setMatrixAt(cIdx, dummy.matrix);
        const col = coniferPalette[Math.floor(rng() * coniferPalette.length)];
        coniferInst.setColorAt(cIdx, col);
        cIdx++;
      } else {
        broadleafInst.setMatrixAt(bIdx, dummy.matrix);
        const col = broadleafPalette[Math.floor(rng() * broadleafPalette.length)];
        broadleafInst.setColorAt(bIdx, col);
        bIdx++;
      }
    }

    // 2. Distinctive ornamental golden / blossom trees framing lakeshores & Royal Plateau terraces
    const rp = ASGARD_REGIONS.royalPlateau;
    for (let i = 0; i < ornamentalCount * 10 && oIdx < ornamentalCount; i++) {
      let x;
      let z;
      if (i % 2 === 0) {
        const ang = rng() * Math.PI * 2;
        const ring = 1.05 + rng() * 0.34;
        x = rp.x + Math.cos(ang) * rp.rx * ring;
        z = rp.z + Math.sin(ang) * rp.rz * ring;
      } else {
        const lb = ASGARD_REGIONS.lakeBasins[Math.floor(rng() * ASGARD_REGIONS.lakeBasins.length)];
        const ang = rng() * Math.PI * 2;
        const ring = 1.15 + rng() * 0.42;
        x = lb.x + Math.cos(ang) * lb.rx * ring;
        z = lb.z + Math.sin(ang) * lb.rz * ring;
      }
      const cp = getAsgardCoastPoint(Math.atan2(z, x));
      const u = Math.hypot(x, z) / Math.max(1, Math.hypot(cp.x, cp.z));
      const y = sampleAsgardHeight(x, z, u);
      if (u > 0.92 || y < 19 || y > 98) continue;

      const s = 3.2 + rng() * 2.8;
      dummy.position.set(x, y - 0.6, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s * (0.95 + rng() * 0.25), s, s * (0.95 + rng() * 0.25));
      dummy.updateMatrix();
      if (tIdx < maxTrunks) trunkInst.setMatrixAt(tIdx++, dummy.matrix);
      ornamentalInst.setMatrixAt(oIdx, dummy.matrix);
      ornamentalInst.setColorAt(oIdx, ornamentalPalette[Math.floor(rng() * ornamentalPalette.length)]);
      oIdx++;
    }

    // 3. Natural shrubs & lakeside wild vegetation
    for (let i = 0; i < shrubCount * 6 && sIdx < shrubCount; i++) {
      const theta = rng() * Math.PI * 2;
      const cp = getAsgardCoastPoint(theta);
      const rad = Math.sqrt(rng()) * 0.94;
      const x = cp.x * rad;
      const z = cp.z * rad;
      const u = Math.hypot(x, z) / Math.max(1, Math.hypot(cp.x, cp.z));
      const y = sampleAsgardHeight(x, z, u);
      if (isReservedOrWet(x, z, u, y, mountainPeaks)) continue;
      const s = 2.0 + rng() * 3.8;
      dummy.position.set(x, y - 0.4, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s * (0.7 + rng() * 0.45), s);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(sIdx, dummy.matrix);
      shrubInst.setColorAt(sIdx, broadleafPalette[Math.floor(rng() * broadleafPalette.length)]);
      sIdx++;
    }

    // 4. Mountain meadow wildflower patches (sunlit yellow, crisp white, alpine blue, lavender)
    for (let i = 0; i < flowerCount * 8 && fIdx < flowerCount; i++) {
      const theta = rng() * Math.PI * 2;
      const cp = getAsgardCoastPoint(theta);
      const rad = Math.sqrt(rng()) * 0.88;
      const x = cp.x * rad;
      const z = cp.z * rad;
      const u = Math.hypot(x, z) / Math.max(1, Math.hypot(cp.x, cp.z));
      const y = sampleAsgardHeight(x, z, u);
      if (isReservedOrWet(x, z, u, y, mountainPeaks)) continue;
      const meadowMask = fbm2D(x * 0.011 + 4.1, z * 0.011 - 2.3, 2, 2.0, 0.5, ASGARD_SEED + 4621);
      if (meadowMask < 0.05) continue;

      const s = 2.4 + rng() * 4.5;
      dummy.position.set(x, y + 0.1, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, 1.4, s * (0.7 + rng() * 0.6));
      dummy.updateMatrix();
      flowerInst.setMatrixAt(fIdx, dummy.matrix);
      flowerInst.setColorAt(fIdx, flowerPalette[Math.floor(rng() * flowerPalette.length)]);
      fIdx++;
    }

    trunkInst.count = tIdx;
    coniferInst.count = cIdx;
    broadleafInst.count = bIdx;
    ornamentalInst.count = oIdx;
    shrubInst.count = sIdx;
    flowerInst.count = fIdx;

    [trunkInst, coniferInst, broadleafInst, ornamentalInst, shrubInst, flowerInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.group.add(inst);
    });
  }

  dispose() {
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
