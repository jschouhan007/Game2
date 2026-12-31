import * as THREE from 'three';
import {
  ASGARD_SEED,
  clamp,
  fbm2D,
  fbm3D,
  lerp,
  mulberry32,
  ridgedFbm2D,
  smoothstep,
} from './noise.js';
import { ASGARD_REGIONS, sampleAsgardHeight, getAsgardCoastPoint } from './AsgardTerrainBuilder.js';

/**
 * PHASE 2 — ASGARD NORDIC MOUNTAIN SYSTEM
 * Adds dramatic craggy Norwegian-inspired peaks, serrated ridges, rock walls,
 * monolith tors, steep talus aprons, and multi-layered weathered stone materials
 * strictly on top of Phase 1's floating continental landmass (never resizing it).
 * Leaves the central Royal Plateau skyline completely open for Phase 3.
 */

function makeDetailedRockTextures() {
  const size = 512;
  const rng = mulberry32(ASGARD_SEED + 2027);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');
  actx.fillStyle = '#cfcdc8';
  actx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Layered tilted mineral striations & weathered rock bands
  for (let y = 0; y < size; y += 2) {
    const warp = Math.sin(y * 0.045) * 14;
    const shade = 178 + Math.floor((rng() - 0.5) * 58 + Math.sin(y * 0.11) * 14);
    const warm = Math.floor((rng() - 0.45) * 14);
    actx.fillStyle = `rgb(${clamp(shade + warm, 110, 240)},${clamp(shade, 110, 238)},${clamp(shade - warm * 0.5, 112, 242)})`;
    actx.fillRect(0, y, size, 2 + (rng() > 0.72 ? 2 : 0));

    const bShade = clamp(96 + Math.floor(rng() * 88 + warp * 1.4), 24, 245);
    bctx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bctx.fillRect(0, y, size, 2);
  }

  // Deep vertical erosion cracks & fissures (stops mountains looking smooth/plastic)
  actx.lineWidth = 1.4;
  bctx.lineWidth = 2.0;
  for (let i = 0; i < 68; i++) {
    let px = rng() * size;
    let py = rng() * size * 0.4;
    const steps = 12 + Math.floor(rng() * 18);
    const dark = 92 + Math.floor(rng() * 44);
    actx.strokeStyle = `rgba(${dark},${dark},${dark + 8},0.34)`;
    bctx.strokeStyle = `rgba(32,32,32,0.52)`;
    actx.beginPath();
    bctx.beginPath();
    actx.moveTo(px, py);
    bctx.moveTo(px, py);
    for (let s = 0; s < steps; s++) {
      px += (rng() - 0.5) * 14;
      py += 8 + rng() * 18;
      actx.lineTo(px, py);
      bctx.lineTo(px, py);
    }
    actx.stroke();
    bctx.stroke();
  }

  // Mineral lichen flecks & micro grit
  for (let i = 0; i < 3600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 1 + rng() * 3.0;
    const h = 1 + rng() * 2.2;
    const v = 135 + Math.floor(rng() * 110);
    actx.fillStyle = `rgba(${v},${v + Math.floor((rng() - 0.5) * 12)},${v},0.16)`;
    actx.fillRect(x, y, w, h);
    const bv = Math.floor(rng() * 255);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bctx.fillRect(x, y, w, h);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(3, 3);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);

  return { albedo, bump };
}

/**
 * Build one custom craggy Nordic mountain massif / horn / ridge BufferGeometry.
 * Supports distinct profiles: 'horn' (tall jagged peak), 'ridge' (serrated wall),
 * 'mesa' (rounded highland plateau), 'monolith' (steep isolated crag).
 */
function buildPeakGeometry(spec, seedOffset, isSoftwareGl) {
  const segs = isSoftwareGl ? 18 : spec.segs || 26;
  const rings = isSoftwareGl ? 12 : spec.rings || 16;
  const positions = [];
  const uvs = [];
  const indices = [];

  const rx = spec.rx;
  const rz = spec.rz;
  const height = spec.height;
  const profile = spec.profile || 'horn';
  const tiltX = spec.tiltX || 0;
  const tiltZ = spec.tiltZ || 0;
  const ridgeAngle = spec.ridgeAngle || 0;
  const cosA = Math.cos(ridgeAngle);
  const sinA = Math.sin(ridgeAngle);

  // Apex vertex
  const apexWarpX = fbm2D(seedOffset * 0.13, 1.7, 2, 2.0, 0.5, ASGARD_SEED + seedOffset) * rx * 0.14;
  const apexWarpZ = fbm2D(2.9, seedOffset * 0.19, 2, 2.0, 0.5, ASGARD_SEED + seedOffset + 31) * rz * 0.14;
  const apexY = profile === 'mesa' ? height * 0.86 : height;
  positions.push(apexWarpX, apexY, apexWarpZ);
  uvs.push(0.5, 0.5);

  const stride = segs + 1;
  for (let r = 1; r <= rings; r++) {
    const f = r / rings; // 0 = summit, 1 = anchored skirt base
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const ct = Math.cos(th);
      const st = Math.sin(th);

      // Irregular rocky lobe outline sampled on unit circle for zero seam
      const edgeNoise = fbm2D(ct * 1.9 + seedOffset * 0.17, st * 1.9 - seedOffset * 0.11, 3, 2.05, 0.52, ASGARD_SEED + seedOffset + 77);
      const ridgeCrest = Math.pow(Math.abs(ct * cosA + st * sinA), 1.6);
      const lobeScale = 0.82 + edgeNoise * 0.28 + (profile === 'ridge' ? ridgeCrest * 0.34 : 0);

      let lx = ct * rx * f * lobeScale;
      let lz = st * rz * f * lobeScale;

      // Slight dramatic Nordic glacial lean on jagged horns
      const leanMask = Math.pow(1 - f, 1.2);
      lx += tiltX * height * 0.22 * leanMask;
      lz += tiltZ * height * 0.22 * leanMask;

      // Profile falloff curve
      let yNorm;
      if (profile === 'mesa') {
        yNorm = 1.0 - Math.pow(smoothstep(0.24, 1.0, f), 1.35);
      } else if (profile === 'ridge') {
        const across = Math.abs(lx * -sinA + lz * cosA) / Math.max(1, Math.min(rx, rz));
        yNorm = Math.pow(1 - f, 1.18) * (0.72 + 0.35 * (1 - clamp(across, 0, 1)));
      } else if (profile === 'monolith') {
        yNorm = 1.0 - Math.pow(smoothstep(0.08, 0.96, f), 2.15);
      } else {
        // Sharp alpine horn with sweeping concave lower slopes
        yNorm = Math.pow(1 - f, 1.48);
      }

      // Multi-frequency ridged crags, ribs & erosion flutes
      const rNoise = ridgedFbm2D(lx * 0.022 + seedOffset, lz * 0.022 - seedOffset * 0.7, 4, 2.15, 0.52, ASGARD_SEED + seedOffset + 151);
      const fine = fbm3D(lx * 0.045, f * 3.5, lz * 0.045, 3, 2.05, 0.5, ASGARD_SEED + seedOffset + 233);
      const stepLedge = Math.sin(yNorm * 14.0 + rNoise * 3.2) * 3.5 * Math.sin(f * Math.PI);

      // Anchor skirt well below terrain so peaks never float on sloped ground
      let y = yNorm * height + (rNoise * height * 0.22 + fine * 9.5 + stepLedge) * smoothstep(0.04, 0.36, f) * (1 - smoothstep(0.84, 1.0, f));
      if (f > 0.88) {
        y = lerp(y, -28, smoothstep(0.88, 1.0, f));
      } else {
        y += f * -8;
      }

      // Shift apex smoothly into ring 1
      lx += apexWarpX * (1 - f) * 0.75;
      lz += apexWarpZ * (1 - f) * 0.75;

      positions.push(lx, y, lz);
      uvs.push(0.5 + (lx / Math.max(1, rx * 2.1)), 0.5 + (lz / Math.max(1, rz * 2.1)));
    }
  }

  for (let j = 0; j < segs; j++) {
    indices.push(0, 1 + j + 1, 1 + j);
  }
  for (let r = 1; r < rings; r++) {
    const r0 = 1 + (r - 1) * stride;
    const r1 = 1 + r * stride;
    for (let j = 0; j < segs; j++) {
      const a = r0 + j;
      const b = r0 + j + 1;
      const c = r1 + j;
      const d = r1 + j + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Layered multi-stone vertex colors matching ref images 1 & 2
  const posAttr = geo.attributes.position;
  const nrmAttr = geo.attributes.normal;
  const colors = new Float32Array(posAttr.count * 3);

  const cDarkBedrock = new THREE.Color('#2c303a');
  const cWarmGrey = new THREE.Color('#66625c');
  const cWeatheredBrown = new THREE.Color('#5f5143');
  const cPaleMineral = new THREE.Color('#8e9197');
  const cMoss = new THREE.Color('#395638');
  const cSnow = new THREE.Color('#dfe8f4');
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const ly = posAttr.getY(i);
    const lz = posAttr.getZ(i);
    const ny = clamp(nrmAttr.getY(i), 0, 1);
    const slope = 1 - ny;
    const hNorm = clamp(ly / Math.max(1, height), 0, 1);

    const band = Math.sin(ly * 0.14 + fbm2D(lx * 0.03, lz * 0.03, 2, 2.0, 0.5, ASGARD_SEED + seedOffset + 41) * 4.5) * 0.5 + 0.5;
    const patch = fbm2D(lx * 0.025 + seedOffset, lz * 0.025, 3, 2.0, 0.5, ASGARD_SEED + seedOffset + 91);

    // Base rock strata mix
    tmp.copy(cDarkBedrock).lerp(cWarmGrey, band * 0.72 + 0.15);
    if (patch > 0.08) tmp.lerp(cWeatheredBrown, smoothstep(0.08, 0.52, patch) * 0.48);
    if (band > 0.74) tmp.lerp(cPaleMineral, smoothstep(0.74, 0.96, band) * 0.42);

    // Moss clinging to lower flatter ledges & talus shoulders
    const mossMask = (1 - smoothstep(0.18, 0.54, hNorm)) * (1 - smoothstep(0.24, 0.56, slope)) * clamp(0.6 + patch * 0.7, 0, 1);
    if (mossMask > 0) {
      tmp.lerp(cMoss, mossMask * 0.85);
    }

    // Subtle Nordic snow patches & dusted alpine crests (only on high peaks & gentle faces)
    const snowCap = spec.snowLevel ?? 0.66;
    if (snowCap < 0.98) {
      const snowNoise = patch * 0.16;
      const snowMask = smoothstep(snowCap - snowNoise, snowCap + 0.18, hNorm) * (1 - smoothstep(0.42, 0.78, slope));
      if (snowMask > 0) {
        tmp.lerp(cSnow, snowMask * (spec.snowStrength ?? 0.90));
      }
    }

    // Darken deep vertical crevices for crisp sculptural relief
    const creviceAO = clamp(0.68 + hNorm * 0.25 + ny * 0.16, 0.58, 1.04);
    colors[i * 3] = clamp(tmp.r * creviceAO, 0, 1);
    colors[i * 3 + 1] = clamp(tmp.g * creviceAO, 0, 1);
    colors[i * 3 + 2] = clamp(tmp.b * creviceAO, 0, 1);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingSphere();
  return geo;
}

// Deterministic, asymmetric Nordic peak placement (keeps Royal Plateau crown unobstructed!)
const MOUNTAIN_PEAK_SPECS = [
  // Grand Northern Alpine Backdrop (dramatic snow-dusted twin horns behind future Royal Palace)
  { id: 'crown_peak_nw', x: -175, z: -315, rx: 128, rz: 102, height: 224, profile: 'horn', tiltX: 0.24, tiltZ: 0.18, snowLevel: 0.52, snowStrength: 0.94 },
  { id: 'crown_spire_n', x: -45, z: -368, rx: 108, rz: 92, height: 196, profile: 'horn', tiltX: -0.18, tiltZ: 0.22, snowLevel: 0.58, snowStrength: 0.92 },
  { id: 'north_wall_ridge', x: -292, z: -278, rx: 142, rz: 82, height: 178, profile: 'ridge', ridgeAngle: 0.58, snowLevel: 0.60, snowStrength: 0.88 },
  { id: 'east_horn_ne', x: 148, z: -332, rx: 118, rz: 96, height: 198, profile: 'horn', tiltX: -0.25, tiltZ: 0.15, snowLevel: 0.56, snowStrength: 0.90 },
  { id: 'glacier_saddle_ne', x: 268, z: -288, rx: 132, rz: 88, height: 162, profile: 'ridge', ridgeAngle: -0.45, snowLevel: 0.62, snowStrength: 0.84 },
  { id: 'far_north_sentinel', x: 52, z: -425, rx: 88, rz: 74, height: 158, profile: 'monolith', snowLevel: 0.64, snowStrength: 0.82 },

  // Western Fjord Range (rugged steep rock walls overlooking the western lake & waterfalls)
  { id: 'west_fjord_titan', x: -475, z: -152, rx: 124, rz: 106, height: 186, profile: 'horn', tiltX: 0.28, tiltZ: -0.1, snowLevel: 0.60, snowStrength: 0.86 },
  { id: 'west_wall_mid', x: -435, z: -38, rx: 112, rz: 74, height: 146, profile: 'ridge', ridgeAngle: 1.24, snowLevel: 0.72, snowStrength: 0.76 },
  { id: 'west_highland_tor', x: -372, z: -205, rx: 92, rz: 82, height: 132, profile: 'mesa', snowLevel: 0.84, snowStrength: 0.58 },
  { id: 'southwest_crag', x: -445, z: 235, rx: 108, rz: 90, height: 136, profile: 'horn', tiltX: 0.15, tiltZ: -0.2, snowLevel: 0.74, snowStrength: 0.70 },
  { id: 'southwest_shoulder', x: -368, z: 305, rx: 96, rz: 66, height: 104, profile: 'ridge', ridgeAngle: 0.85, snowLevel: 0.99 },

  // Eastern Border Massifs (lower framing ridges preserving wide harbor views & grand river exit)
  { id: 'east_bastion_peak', x: 468, z: -32, rx: 114, rz: 92, height: 152, profile: 'horn', tiltX: -0.22, tiltZ: 0.12, snowLevel: 0.70, snowStrength: 0.78 },
  { id: 'east_ridge_north', x: 422, z: -162, rx: 118, rz: 72, height: 128, profile: 'ridge', ridgeAngle: -0.82, snowLevel: 0.78, snowStrength: 0.68 },
  { id: 'east_mesa_south', x: 462, z: 128, rx: 88, rz: 74, height: 84, profile: 'mesa', snowLevel: 0.99 },

  // Distant Southern Coastal Crags (low framed headlands giving dramatic edge waterfall silhouettes!)
  { id: 'south_crag_west', x: -205, z: 378, rx: 72, rz: 64, height: 82, profile: 'monolith', snowLevel: 0.99 },
  { id: 'south_crag_east', x: 162, z: 356, rx: 84, rz: 68, height: 76, profile: 'mesa', snowLevel: 0.99 },
];

export class AsgardMountainsBuilder {
  constructor(isSoftwareGl = false) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardNordicMountains';
    this.peaks = [];
    this._disposables = [];

    const { albedo, bump } = makeDetailedRockTextures();
    this._disposables.push(albedo, bump);

    this.mountainMat = new THREE.MeshStandardMaterial({
      map: albedo,
      bumpMap: bump,
      bumpScale: 7.5,
      vertexColors: true,
      roughness: 0.91,
      metalness: 0.05,
    });
    this._disposables.push(this.mountainMat);

    this._buildMountainMassifs();
    this._buildTalusAndCliffBoulders();
  }

  _buildMountainMassifs() {
    MOUNTAIN_PEAK_SPECS.forEach((spec, idx) => {
      const theta = Math.atan2(spec.z, spec.x);
      const cp = getAsgardCoastPoint(theta);
      const uNorm = clamp(Math.hypot(spec.x, spec.z) / Math.max(1, Math.hypot(cp.x, cp.z)), 0, 0.96);
      const baseH = sampleAsgardHeight(spec.x, spec.z, uNorm);

      // Blend peak elevation onto existing Phase 1 ridge height so mountains rise naturally without doubling excessively
      const geo = buildPeakGeometry(spec, (idx + 1) * 97, this.isSoftwareGl);
      const mesh = new THREE.Mesh(geo, this.mountainMat);
      mesh.name = `AsgardMountain_${spec.id}`;
      // Sink base slightly into Phase 1 surface for seamless geological grounding
      const anchorY = Math.max(12, baseH - 22);
      mesh.position.set(spec.x, anchorY, spec.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this._disposables.push(geo);

      this.peaks.push({
        id: spec.id,
        x: spec.x,
        z: spec.z,
        baseY: anchorY,
        summitY: anchorY + spec.height,
        rx: spec.rx,
        rz: spec.rz,
      });
    });
  }

  _buildTalusAndCliffBoulders() {
    const rng = mulberry32(ASGARD_SEED + 3109);
    const count = this.isSoftwareGl ? 95 : 220;

    // Faceted fractured rock boulder template
    const boulderGeo = new THREE.DodecahedronGeometry(1, 1);
    const bp = boulderGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const vx = bp.getX(i);
      const vy = bp.getY(i);
      const vz = bp.getZ(i);
      const n = fbm3D(vx * 1.8, vy * 1.8, vz * 1.8, 3, 2.0, 0.5, ASGARD_SEED + 3211);
      const sc = 0.78 + n * 0.34;
      bp.setXYZ(i, vx * sc, vy * (0.68 + Math.abs(n) * 0.32), vz * sc);
    }
    boulderGeo.computeVertexNormals();

    const boulderMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.94,
      metalness: 0.04,
      flatShading: true,
    });
    const inst = new THREE.InstancedMesh(boulderGeo, boulderMat, count);
    inst.name = 'AsgardTalusBoulders';
    inst.receiveShadow = true;
    inst.castShadow = true;

    const palette = [
      new THREE.Color('#474a54'),
      new THREE.Color('#64605a'),
      new THREE.Color('#5a4e42'),
      new THREE.Color('#777a80'),
      new THREE.Color('#3b4c3a'),
    ];
    const dummy = new THREE.Object3D();
    const rp = ASGARD_REGIONS.royalPlateau;
    let placed = 0;

    for (let tries = 0; tries < count * 8 && placed < count; tries++) {
      // Cluster 75% around mountain aprons & 25% along cliff rims/riverbanks
      let x;
      let z;
      if (tries % 4 !== 0) {
        const peak = MOUNTAIN_PEAK_SPECS[Math.floor(rng() * MOUNTAIN_PEAK_SPECS.length)];
        const ang = rng() * Math.PI * 2;
        const rad = 0.58 + rng() * 0.62;
        x = peak.x + Math.cos(ang) * peak.rx * rad;
        z = peak.z + Math.sin(ang) * peak.rz * rad;
      } else {
        const ang = rng() * Math.PI * 2;
        const cp = getAsgardCoastPoint(ang);
        const rad = 0.80 + rng() * 0.16;
        x = cp.x * rad;
        z = cp.z * rad;
      }

      // Keep royal plateau crown clear
      if (Math.hypot((x - rp.x) / (rp.rx * 0.92), (z - rp.z) / (rp.rz * 0.92)) < 1.0) continue;

      const cp = getAsgardCoastPoint(Math.atan2(z, x));
      const u = Math.hypot(x, z) / Math.max(1, Math.hypot(cp.x, cp.z));
      if (u > 0.97) continue;

      const y = sampleAsgardHeight(x, z, u);
      const sx = 5.5 + rng() * 14.5;
      const sy = 3.5 + rng() * 10.5;
      const sz = 5.5 + rng() * 14.5;

      dummy.position.set(x, y + sy * 0.18, z);
      dummy.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);
      inst.setColorAt(placed, palette[Math.floor(rng() * palette.length)]);
      placed++;
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.group.add(inst);
    this._disposables.push(boulderGeo, boulderMat);
  }

  dispose() {
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
