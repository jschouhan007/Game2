import * as THREE from 'three';
import {
  ASGARD_SEED,
  clamp,
  distToPolyline2D,
  fbm2D,
  fbm3D,
  lerp,
  mulberry32,
  ridgedFbm2D,
  smoothstep,
  warpedFbm2D,
} from './noise.js';

/**
 * PHASE 1 — ASGARD CONTINENTAL LANDMASS GENERATOR
 * Modular, deterministic, watertight custom BufferGeometry spanning ~1,650m x 1,350m
 * (monumental multi-kilometer aerial scale) with ~640m total vertical thickness.
 *
 * Strictly geological blockout ONLY (NO palace, city, Bifrost, observatory, or waterfalls):
 *  - Upper continental terrain with central elevated Royal Plateau, surrounding district shelves,
 *    towering alpine mountain ranges, deep natural valleys, lake basins & curved river channels.
 *  - Welded fractured vertical cliff wall rim with sedimentary geological strata.
 *  - Welded multi-pronged sculpted rocky underside mass (NOT a single inverted cone).
 *  - Subtle deep-crevice golden & blue-white ancient energy veins.
 *  - Protruding bedrock buttresses, floating peripheral shards & thin blue-white edge atmosphere.
 */

export const ASGARD_CONFIG = {
  baseRadiusX: 780,
  baseRadiusZ: 640,
  cliffTopDrop: -4,
  cliffDepthMin: 74,
  cliffDepthMax: 148,
  undersideMaxDepth: 390,
  radialRings: 84,
  angularSegs: 168,
  cliffLayers: 10,
  undersideRings: 28,
};

// Reserved geographical zones exported for Phase 2 architectural grounding
export const ASGARD_REGIONS = {
  royalPlateau: { x: -24, z: -26, rx: 132, rz: 108, elev: 102 },
  districtShelves: [
    { id: 'east_harbor', x: 245, z: 120, rx: 165, rz: 120, elev: 44 },
    { id: 'south_promenade', x: -12, z: 225, rx: 175, rz: 108, elev: 36 },
    { id: 'west_terraces', x: -290, z: 105, rx: 155, rz: 118, elev: 52 },
    { id: 'northeast_citadel', x: 310, z: -120, rx: 135, rz: 102, elev: 62 },
  ],
  mountainRanges: [
    { x: -160, z: -290, rx: 265, rz: 165, peak: 222 },
    { x: 165, z: -315, rx: 235, rz: 155, peak: 196 },
    { x: -460, z: -145, rx: 185, rz: 150, peak: 172 },
    { x: 465, z: -20, rx: 155, rz: 135, peak: 148 },
    { x: -420, z: 245, rx: 150, rz: 115, peak: 128 },
  ],
  lakeBasins: [
    { id: 'mirror_basin', x: 155, z: 15, rx: 78, rz: 62, floor: 16 },
    { id: 'west_fjord_lake', x: -210, z: 195, rx: 68, rz: 50, floor: 12 },
    { id: 'highland_tarn', x: -30, z: -185, rx: 52, rz: 40, floor: 64 },
  ],
  riverChannels: [
    // Main grand channel curving from central highlands past east district to southeast rim cliff
    [
      [-30, -170],
      [25, -108],
      [98, -56],
      [155, 15],
      [198, 128],
      [268, 255],
      [352, 415],
      [430, 560],
    ],
    // Secondary western gorge curving from central plateau past west basin to southwest rim
    [
      [-92, -32],
      [-175, 22],
      [-212, 118],
      [-210, 195],
      [-255, 315],
      [-335, 455],
      [-405, 575],
    ],
    // Northern highland ravine carving toward the far cliff notch
    [
      [155, -245],
      [215, -310],
      [295, -405],
      [385, -510],
    ],
  ],
  // 7 asymmetric hanging continental roots so the underside NEVER forms one simple cone
  undersideProngs: [
    { x: -18, z: -38, rx: 320, rz: 265, depth: 388 }, // Deep ancient spine root beneath Royal Plateau
    { x: -345, z: -135, rx: 235, rz: 195, depth: 305 },
    { x: 315, z: -105, rx: 225, rz: 190, depth: 282 },
    { x: 185, z: 225, rx: 215, rz: 175, depth: 248 },
    { x: -240, z: 235, rx: 205, rz: 170, depth: 265 },
    { x: 465, z: 75, rx: 145, rz: 135, depth: 195 },
    { x: -495, z: 45, rx: 155, rz: 130, depth: 210 },
  ],
};

/**
 * Highly irregular ancient-continent coastline contour.
 * Produces sweeping peninsulas, jagged natural headlands, and deep fjord indentations.
 */
export function getAsgardCoastPoint(theta) {
  const ct = Math.cos(theta);
  const st = Math.sin(theta);

  // Sample 2D noise on unit circle so seam at 0 / 2π is 100% continuous & watertight
  const nx = ct * 1.45;
  const nz = st * 1.45;
  const macro = fbm2D(nx + 4.2, nz - 2.7, 4, 2.0, 0.52, ASGARD_SEED + 11);
  const meso = fbm2D(nx * 2.7 - 1.5, nz * 2.7 + 3.4, 3, 2.1, 0.5, ASGARD_SEED + 47);
  const micro = fbm2D(nx * 6.2 + 7.1, nz * 6.2 - 5.3, 2, 2.2, 0.48, ASGARD_SEED + 101);

  // Deliberate continental peninsulas & fjord bays (asymmetric across all quadrants)
  const peninsulaA = Math.exp(-Math.pow(Math.atan2(Math.sin(theta - 0.52), Math.cos(theta - 0.52)), 2) / 0.16) * 0.24;
  const peninsulaB = Math.exp(-Math.pow(Math.atan2(Math.sin(theta - 2.48), Math.cos(theta - 2.48)), 2) / 0.19) * 0.26;
  const peninsulaC = Math.exp(-Math.pow(Math.atan2(Math.sin(theta + 1.12), Math.cos(theta + 1.12)), 2) / 0.13) * 0.19;
  const fjordA = -Math.exp(-Math.pow(Math.atan2(Math.sin(theta - 1.38), Math.cos(theta - 1.38)), 2) / 0.065) * 0.22;
  const fjordB = -Math.exp(-Math.pow(Math.atan2(Math.sin(theta + 0.35), Math.cos(theta + 0.35)), 2) / 0.055) * 0.19;
  const fjordC = -Math.exp(-Math.pow(Math.atan2(Math.sin(theta + 2.28), Math.cos(theta + 2.28)), 2) / 0.08) * 0.21;
  const fjordD = -Math.exp(-Math.pow(Math.atan2(Math.sin(theta - 3.05), Math.cos(theta - 3.05)), 2) / 0.06) * 0.16;

  const mult = clamp(
    0.92 + macro * 0.22 + meso * 0.11 + micro * 0.045 + peninsulaA + peninsulaB + peninsulaC + fjordA + fjordB + fjordC + fjordD,
    0.60,
    1.36
  );
  return {
    x: ct * ASGARD_CONFIG.baseRadiusX * mult,
    z: st * ASGARD_CONFIG.baseRadiusZ * mult,
    mult,
  };
}

/**
 * Deterministic elevation field for Asgard's upper surface.
 * @param {number} x World X
 * @param {number} z World Z
 * @param {number} uNorm Normalized radial distance 0 (center) .. 1 (coastline edge)
 */
export function sampleAsgardHeight(x, z, uNorm = 0.5) {
  // Base gently undulating ancient highland sheet
  const warp = warpedFbm2D(x * 0.0021, z * 0.0021, 5, 0.58, ASGARD_SEED + 211);
  const meso = fbm2D(x * 0.0056, z * 0.0056, 4, 2.05, 0.5, ASGARD_SEED + 307);
  const ridge = ridgedFbm2D(x * 0.0038, z * 0.0038, 5, 2.15, 0.53, ASGARD_SEED + 419);
  const micro = fbm2D(x * 0.017, z * 0.017, 2, 2.1, 0.5, ASGARD_SEED + 523);

  let h = 22 + warp * 24 + meso * 11 + micro * 2.8;

  // 1. Mountain ranges (dramatic jagged alpine peaks inspired by reference images 1 & 3)
  for (let i = 0; i < ASGARD_REGIONS.mountainRanges.length; i++) {
    const m = ASGARD_REGIONS.mountainRanges[i];
    const dx = (x - m.x) / m.rx;
    const dz = (z - m.z) / m.rz;
    const d2 = dx * dx + dz * dz;
    if (d2 < 2.2) {
      const env = Math.exp(-d2 * 1.45);
      const sharp = Math.pow(Math.max(0.02, ridge), 1.45);
      const peakLift = env * (m.peak * (0.42 + sharp * 0.88) + Math.abs(meso) * 28);
      h = Math.max(h, 24 + peakLift);
    }
  }

  // 2. Surrounding lower city district plateaus (gentle terraced shelves ready for Phase 2)
  for (let i = 0; i < ASGARD_REGIONS.districtShelves.length; i++) {
    const sh = ASGARD_REGIONS.districtShelves[i];
    const dx = (x - sh.x) / sh.rx;
    const dz = (z - sh.z) / sh.rz;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 1.35) {
      const blend = 1 - smoothstep(0.62, 1.28, d);
      const terrace = sh.elev + meso * 4.5 + micro * 1.2;
      h = lerp(h, terrace, blend * 0.78);
    }
  }

  // 3. Dominant Central Elevated Royal Plateau (reserved for future Royal Palace)
  {
    const rp = ASGARD_REGIONS.royalPlateau;
    const dx = (x - rp.x) / rp.rx;
    const dz = (z - rp.z) / rp.rz;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 1.65) {
      // Steep heroic flank rising into a crisp flat-topped majestic plateau terrace
      const plateauMask = 1 - smoothstep(0.58, 1.32, d);
      const outerRamp = 1 - smoothstep(0.88, 1.65, d);
      const royalTop = rp.elev + micro * 1.6 + Math.max(0, meso) * 2.2;
      const flanked = lerp(h, Math.max(h, rp.elev * 0.56 + warp * 12), outerRamp * 0.45);
      h = lerp(flanked, royalTop, plateauMask * 0.94);
    }
  }

  // 4. Natural Lake Basins (carved sunken depressions ready for future water planes)
  for (let i = 0; i < ASGARD_REGIONS.lakeBasins.length; i++) {
    const lb = ASGARD_REGIONS.lakeBasins[i];
    const dx = (x - lb.x) / lb.rx;
    const dz = (z - lb.z) / lb.rz;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 1.25) {
      const sink = 1 - smoothstep(0.45, 1.2, d);
      h = lerp(h, lb.floor + micro * 1.1, sink * 0.88);
    }
  }

  // 5. Curved River Channels carving cleanly toward the outer rim cliffs
  for (let i = 0; i < ASGARD_REGIONS.riverChannels.length; i++) {
    const { dist, t } = distToPolyline2D(x, z, ASGARD_REGIONS.riverChannels[i]);
    const width = lerp(18, 42, t);
    if (dist < width * 2.1) {
      const bank = 1 - smoothstep(width * 0.35, width * 1.9, dist);
      const bed = lerp(38, 6, t) + micro * 1.0;
      h = lerp(h, Math.min(h, bed), bank * 0.86);
    }
  }

  // 6. Peripheral rim drop into natural cliff lip (never a sharp cookie-cutter razor shelf)
  const rimT = smoothstep(0.76, 1.0, uNorm);
  const rimNoise = fbm2D(x * 0.0085, z * 0.0085, 3, 2.0, 0.5, ASGARD_SEED + 709) * 14;
  const edgeTarget = Math.min(h, 24 + rimNoise);
  h = lerp(h, edgeTarget, rimT * 0.72);
  // Subtle crisp rocky lip right at coastline
  h = lerp(h, 6 + rimNoise * 0.55, smoothstep(0.93, 1.0, uNorm));

  return h;
}

/** Generate procedural high-detail surface rock/strata grain canvas texture (SRGB albedo + linear bump) */
function makeGeologicalTextures() {
  const size = 512;
  const rng = mulberry32(ASGARD_SEED + 991);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');
  actx.fillStyle = '#cfcfcf';
  actx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle horizontal sedimentary strata striations
  for (let y = 0; y < size; y += 3) {
    const shade = 185 + Math.floor((rng() - 0.5) * 44);
    actx.fillStyle = `rgb(${shade},${shade},${shade + 2})`;
    actx.fillRect(0, y, size, 2 + (y % 4 === 0 ? 2 : 0));
    const bShade = 104 + Math.floor(rng() * 54);
    bctx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bctx.fillRect(0, y, size, 2);
  }

  // Fine fractured mineral speckle & fissures
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.8 + rng() * 2.6;
    const v = 165 + Math.floor(rng() * 80);
    actx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    actx.fillRect(x, y, r, r);
    const bv = Math.floor(rng() * 255);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.18)`;
    bctx.fillRect(x, y, r * 1.4, r);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(6, 6);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(6, 6);

  return { albedo, bump };
}

export class AsgardTerrainBuilder {
  constructor(isSoftwareGl = false) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardContinentalLandmass';
    this.veinUniforms = { uTime: { value: 0 } };
    this._disposables = [];

    const { albedo, bump } = makeGeologicalTextures();
    this._disposables.push(albedo, bump);

    this.textures = { albedo, bump };
    this.rockMat = new THREE.MeshStandardMaterial({
      map: albedo,
      bumpMap: bump,
      bumpScale: 4.5,
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.06,
      flatShading: false,
    });
    this.cliffMat = new THREE.MeshStandardMaterial({
      map: albedo,
      bumpMap: bump,
      bumpScale: 8.5,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.09,
    });
    this._disposables.push(this.rockMat, this.cliffMat);

    // Precompute shared watertight perimeter contour so top, cliff skirt & underside weld perfectly
    this._buildLandmass();
    this._buildCliffButtressesAndShards();
    this._buildSubtleEnergyVeins();
    this._buildAtmosphericRim();
  }

  _buildLandmass() {
    const radialRings = this.isSoftwareGl ? 60 : ASGARD_CONFIG.radialRings;
    const angularSegs = this.isSoftwareGl ? 120 : ASGARD_CONFIG.angularSegs;
    const cliffLayers = this.isSoftwareGl ? 8 : ASGARD_CONFIG.cliffLayers;
    const undersideRings = this.isSoftwareGl ? 20 : ASGARD_CONFIG.undersideRings;

    // 1. Shared perimeter contour
    const coast = [];
    for (let j = 0; j <= angularSegs; j++) {
      const theta = (j / angularSegs) * Math.PI * 2;
      const pt = getAsgardCoastPoint(theta);
      const h = sampleAsgardHeight(pt.x, pt.z, 1.0);
      coast.push({ theta, x: pt.x, z: pt.z, y: h, mult: pt.mult });
    }

    // ---- PART A: Upper Continental Terrain BufferGeometry ----
    const topVerts = [];
    const topUVs = [];
    const topIdx = [];

    // Ring 0..radialRings (exact center vertex at index 0)
    const cx = 0;
    const cz = 0;
    const cy = sampleAsgardHeight(cx, cz, 0);
    topVerts.push(cx, cy, cz);
    topUVs.push(0.5, 0.5);

    for (let r = 1; r <= radialRings; r++) {
      const u = Math.pow(r / radialRings, 1.02);
      for (let j = 0; j <= angularSegs; j++) {
        const c = coast[j];
        const x = c.x * u;
        const z = c.z * u;
        const y = r === radialRings ? c.y : sampleAsgardHeight(x, z, u);
        topVerts.push(x, y, z);
        topUVs.push(0.5 + (x / 1600), 0.5 + (z / 1600));
      }
    }

    const ringStride = angularSegs + 1;
    // Center fan
    for (let j = 0; j < angularSegs; j++) {
      topIdx.push(0, 1 + j + 1, 1 + j);
    }
    // Outer quads
    for (let r = 1; r < radialRings; r++) {
      const r0 = 1 + (r - 1) * ringStride;
      const r1 = 1 + r * ringStride;
      for (let j = 0; j < angularSegs; j++) {
        const a = r0 + j;
        const b = r0 + j + 1;
        const c = r1 + j;
        const d = r1 + j + 1;
        topIdx.push(a, b, d);
        topIdx.push(a, d, c);
      }
    }

    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topVerts, 3));
    topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUVs, 2));
    topGeo.setIndex(topIdx);
    topGeo.computeVertexNormals();

    // Rich biome vertex colors driven by height, slope & geological strata
    const topPos = topGeo.attributes.position;
    const topNrm = topGeo.attributes.normal;
    const topCols = new Float32Array(topPos.count * 3);
    const colGrassDeep = new THREE.Color('#27472f');
    const colGrassSun = new THREE.Color('#4a7241');
    const colValleyMoss = new THREE.Color('#2d5646');
    const colLimestone = new THREE.Color('#7f7a6d');
    const colSlate = new THREE.Color('#464a56');
    const colRoyalGoldStone = new THREE.Color('#8e856d');
    const colSnow = new THREE.Color('#dde8f6');
    const colRiverBed = new THREE.Color('#2c4452');
    const tmp = new THREE.Color();

    for (let i = 0; i < topPos.count; i++) {
      const x = topPos.getX(i);
      const y = topPos.getY(i);
      const z = topPos.getZ(i);
      const ny = clamp(topNrm.getY(i), 0, 1);
      const slope = 1.0 - ny;
      const patch = fbm2D(x * 0.008, z * 0.008, 3, 2.0, 0.5, ASGARD_SEED + 881);

      // Base highland greens blended with mossy valleys
      tmp.copy(colGrassDeep).lerp(colGrassSun, clamp(0.45 + patch * 0.48, 0, 1));
      if (y < 24) {
        tmp.lerp(colRiverBed, smoothstep(22, 6, y) * 0.65);
      } else if (y < 46) {
        tmp.lerp(colValleyMoss, smoothstep(46, 26, y) * 0.45);
      }

      // Exposed bedrock on steeper cliff faces & plateau walls
      const rockMask = smoothstep(0.18, 0.42, slope);
      if (rockMask > 0) {
        const rockCol = patch > 0 ? colLimestone : colSlate;
        tmp.lerp(rockCol, rockMask * 0.92);
      }

      // Subtle warm golden-limestone stone tint reserved for the central royal plateau crown
      const rp = ASGARD_REGIONS.royalPlateau;
      const rd = Math.hypot((x - rp.x) / rp.rx, (z - rp.z) / rp.rz);
      if (rd < 0.95 && y > 86) {
        const crown = (1 - smoothstep(0.45, 0.92, rd)) * (1 - rockMask * 0.5);
        tmp.lerp(colRoyalGoldStone, crown * 0.55);
      }

      // Alpine snow peaks on highest jagged ridges (matching reference images 1 & 3)
      const snowStart = 128 + patch * 22;
      const snowMask = smoothstep(snowStart, snowStart + 42, y) * (1 - smoothstep(0.55, 0.85, slope));
      if (snowMask > 0) {
        tmp.lerp(colSnow, snowMask * 0.94);
      }

      // Darken outer cliff lip subtly for cosmic rim contrast
      const cR = Math.hypot(x / ASGARD_CONFIG.baseRadiusX, z / ASGARD_CONFIG.baseRadiusZ);
      tmp.lerp(colSlate, smoothstep(0.84, 1.04, cR) * 0.55);

      topCols[i * 3] = tmp.r;
      topCols[i * 3 + 1] = tmp.g;
      topCols[i * 3 + 2] = tmp.b;
    }
    topGeo.setAttribute('color', new THREE.BufferAttribute(topCols, 3));
    topGeo.computeBoundingSphere();

    const topMesh = new THREE.Mesh(topGeo, this.rockMat);
    topMesh.name = 'AsgardUpperTerrain';
    topMesh.receiveShadow = true;
    topMesh.castShadow = true;
    this.group.add(topMesh);
    this._disposables.push(topGeo);

    // ---- PART B: Welded Fractured Cliff Wall Skirt (with sedimentary strata!) ----
    const cliffVerts = [];
    const cliffUVs = [];
    const cliffCols = [];
    const cliffIdx = [];
    const cliffBottomRing = [];

    const colMossLip = new THREE.Color('#39543d');
    const colStrataA = new THREE.Color('#5a5b62');
    const colStrataB = new THREE.Color('#3a3b48');
    const colStrataWarm = new THREE.Color('#665c52');
    const colDeepBasalt = new THREE.Color('#191b28');

    for (let l = 0; l <= cliffLayers; l++) {
      const f = l / cliffLayers; // 0 = upper welded rim, 1 = bottom cliff lip
      for (let j = 0; j <= angularSegs; j++) {
        const c = coast[j];
        const depthNoise = fbm2D(Math.cos(c.theta) * 2.4 + 1.2, Math.sin(c.theta) * 2.4 - 0.8, 4, 2.1, 0.5, ASGARD_SEED + 613);
        const totalDepth = lerp(ASGARD_CONFIG.cliffDepthMin, ASGARD_CONFIG.cliffDepthMax, clamp(0.5 + depthNoise * 0.55, 0, 1));

        // Strata ledges & fractured vertical ribs (zero distortion at l=0 for watertight weld!)
        const rib = fbm3D(c.x * 0.008, f * 3.8, c.z * 0.008, 4, 2.0, 0.5, ASGARD_SEED + 733);
        const strataLedge = Math.sin(f * Math.PI * 6.5 + depthNoise * 2.4) * 14.0 * Math.sin(f * Math.PI);
        const taper = 1.0 - Math.pow(f, 1.55) * 0.14;
        const radScale = l === 0 ? 1.0 : taper + (rib * 0.065 + strataLedge / 760) * smoothstep(0.0, 0.16, f);

        const x = c.x * radScale;
        const z = c.z * radScale;
        const y = l === 0 ? c.y : lerp(c.y, -totalDepth, Math.pow(f, 0.94));

        cliffVerts.push(x, y, z);
        cliffUVs.push((j / angularSegs) * 14, f * 2.5);

        // Strata coloring progressing from mossy lip to dark indigo-charcoal basalt
        const band = Math.sin(f * 19.0 + depthNoise * 3.5) * 0.5 + 0.5;
        tmp.copy(colStrataA).lerp(colStrataB, band);
        if (f < 0.18) tmp.lerp(colMossLip, (1 - f / 0.18) * 0.85);
        else if (f > 0.25 && f < 0.6) tmp.lerp(colStrataWarm, Math.sin((f - 0.25) / 0.35 * Math.PI) * 0.28);
        tmp.lerp(colDeepBasalt, smoothstep(0.45, 1.0, f) * 0.88);

        cliffCols.push(tmp.r, tmp.g, tmp.b);
        if (l === cliffLayers) {
          cliffBottomRing.push({ x, y, z, theta: c.theta, baseDepth: totalDepth });
        }
      }
    }

    for (let l = 0; l < cliffLayers; l++) {
      const r0 = l * ringStride;
      const r1 = (l + 1) * ringStride;
      for (let j = 0; j < angularSegs; j++) {
        const a = r0 + j;
        const b = r0 + j + 1;
        const c = r1 + j;
        const d = r1 + j + 1;
        // Outward-facing winding
        cliffIdx.push(a, c, d);
        cliffIdx.push(a, d, b);
      }
    }

    const cliffGeo = new THREE.BufferGeometry();
    cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cliffVerts, 3));
    cliffGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cliffUVs, 2));
    cliffGeo.setAttribute('color', new THREE.Float32BufferAttribute(cliffCols, 3));
    cliffGeo.setIndex(cliffIdx);
    cliffGeo.computeVertexNormals();
    cliffGeo.computeBoundingSphere();

    const cliffMesh = new THREE.Mesh(cliffGeo, this.cliffMat);
    cliffMesh.name = 'AsgardCliffWalls';
    cliffMesh.castShadow = true;
    cliffMesh.receiveShadow = true;
    this.group.add(cliffMesh);
    this._disposables.push(cliffGeo);

    // ---- PART C: Sculpted Multi-Pronged Rocky Underside Mass (watertight!) ----
    const underVerts = [];
    const underUVs = [];
    const underCols = [];
    const underIdx = [];

    const colUnderMid = new THREE.Color('#1d2030');
    const colUnderAbyss = new THREE.Color('#0c0d18');
    const colUnderCrest = new THREE.Color('#2d2e3d');

    const evalUnderDepth = (x, z, edgeDepth, u) => {
      // Combine 7 asymmetric continental roots so underside has colossal natural hanging spires
      let rootDepth = edgeDepth * (1 - u * 0.15);
      for (let i = 0; i < ASGARD_REGIONS.undersideProngs.length; i++) {
        const pr = ASGARD_REGIONS.undersideProngs[i];
        const d2 = Math.pow((x - pr.x) / pr.rx, 2) + Math.pow((z - pr.z) / pr.rz, 2);
        if (d2 < 2.1) {
          const prongEnv = Math.exp(-d2 * 1.65);
          rootDepth = Math.max(rootDepth, edgeDepth * 0.5 + pr.depth * prongEnv);
        }
      }
      const crag = ridgedFbm2D(x * 0.0048, z * 0.0048, 4, 2.2, 0.54, ASGARD_SEED + 821);
      const frac = fbm2D(x * 0.011, z * 0.011, 3, 2.1, 0.5, ASGARD_SEED + 947);
      const depthAdd = (crag * 125 + frac * 42) * smoothstep(0.0, 0.25, u);
      return -(rootDepth + depthAdd);
    };

    // Ring 0 = exact cliffBottomRing (watertight weld!), ring undersideRings = inner center cluster
    for (let r = 0; r <= undersideRings; r++) {
      const u = r / undersideRings; // 0 = outer cliff lip, 1 = deep inner core
      const radPull = 1.0 - Math.pow(u, 1.08);
      for (let j = 0; j <= angularSegs; j++) {
        const cb = cliffBottomRing[j];
        if (r === 0) {
          underVerts.push(cb.x, cb.y, cb.z);
          underUVs.push((j / angularSegs) * 10, 0);
          underCols.push(colDeepBasalt.r, colDeepBasalt.g, colDeepBasalt.b);
        } else {
          const x = cb.x * radPull;
          const z = cb.z * radPull;
          const yRaw = evalUnderDepth(x, z, cb.baseDepth, u);
          const cav = fbm3D(x * 0.007, yRaw * 0.009, z * 0.007, 3, 2.0, 0.5, ASGARD_SEED + 1009);
          const px = x + cav * 22 * u * (1 - u);
          const pz = z + cav * 22 * u * (1 - u);
          const y = r === undersideRings ? evalUnderDepth(0, 0, cb.baseDepth, 1.0) : yRaw;

          underVerts.push(r === undersideRings ? 0 : px, y, r === undersideRings ? 0 : pz);
          underUVs.push((j / angularSegs) * 10, u * 5);

          const depthNorm = clamp(-y / ASGARD_CONFIG.undersideMaxDepth, 0, 1);
          const ridgeTone = clamp(0.5 + cav * 0.5, 0, 1);
          tmp.copy(colUnderMid).lerp(colUnderCrest, ridgeTone * 0.55);
          tmp.lerp(colUnderAbyss, smoothstep(0.28, 0.96, depthNorm));
          underCols.push(tmp.r, tmp.g, tmp.b);
        }
      }
    }

    for (let r = 0; r < undersideRings; r++) {
      const r0 = r * ringStride;
      const r1 = (r + 1) * ringStride;
      for (let j = 0; j < angularSegs; j++) {
        const a = r0 + j;
        const b = r0 + j + 1;
        const c = r1 + j;
        const d = r1 + j + 1;
        // Downward-facing normals
        underIdx.push(a, c, d);
        underIdx.push(a, d, b);
      }
    }

    const underGeo = new THREE.BufferGeometry();
    underGeo.setAttribute('position', new THREE.Float32BufferAttribute(underVerts, 3));
    underGeo.setAttribute('uv', new THREE.Float32BufferAttribute(underUVs, 2));
    underGeo.setAttribute('color', new THREE.Float32BufferAttribute(underCols, 3));
    underGeo.setIndex(underIdx);
    underGeo.computeVertexNormals();
    underGeo.computeBoundingSphere();

    const underMesh = new THREE.Mesh(underGeo, this.cliffMat);
    underMesh.name = 'AsgardUndersideBedrock';
    underMesh.castShadow = false;
    underMesh.receiveShadow = true;
    this.group.add(underMesh);
    this._disposables.push(underGeo);
  }

  /** Instanced fractured cliff buttresses & floating satellite monolith shards for monumental scale */
  _buildCliffButtressesAndShards() {
    const rng = mulberry32(ASGARD_SEED + 1237);

    // Build a jagged fractured rock geometry (shared across buttresses & floating shards)
    const shardGeo = new THREE.IcosahedronGeometry(1, 2);
    const sp = shardGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const y = sp.getY(i);
      const z = sp.getZ(i);
      const n = fbm3D(x * 1.9 + 2.3, y * 1.4 - 1.1, z * 1.9 + 0.7, 3, 2.0, 0.52, ASGARD_SEED + 1301);
      const disp = 0.78 + n * 0.36;
      // Taper bottom into angular rock spire
      const yScale = y < 0 ? 1.55 : 0.72;
      sp.setXYZ(i, x * disp, y * disp * yScale, z * disp);
    }
    shardGeo.computeVertexNormals();

    const shardMat = new THREE.MeshStandardMaterial({
      color: '#2e3040',
      roughness: 0.92,
      metalness: 0.08,
      bumpMap: this.textures.bump,
      bumpScale: 3.5,
      flatShading: true,
    });
    this._disposables.push(shardGeo, shardMat);

    // Hanging bedrock spires tucked under cliff perimeter
    const buttressCount = this.isSoftwareGl ? 38 : 68;
    const buttresses = new THREE.InstancedMesh(shardGeo, shardMat, buttressCount);
    buttresses.name = 'AsgardBedrockButtresses';
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();

    for (let i = 0; i < buttressCount; i++) {
      const theta = (i / buttressCount) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const cp = getAsgardCoastPoint(theta);
      const radialIn = 0.45 + rng() * 0.48;
      const bx = cp.x * radialIn;
      const bz = cp.z * radialIn;
      const by = -95 - rng() * 190;
      const sx = 24 + rng() * 54;
      const sy = 55 + rng() * 125;
      const sz = 22 + rng() * 52;
      dummy.position.set(bx, by, bz);
      dummy.rotation.set((rng() - 0.5) * 0.25, rng() * Math.PI * 2, (rng() - 0.5) * 0.25);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      buttresses.setMatrixAt(i, dummy.matrix);
      const v = 0.65 + rng() * 0.45;
      tint.setRGB(0.20 * v, 0.21 * v, 0.29 * v);
      buttresses.setColorAt(i, tint);
    }
    buttresses.instanceMatrix.needsUpdate = true;
    if (buttresses.instanceColor) buttresses.instanceColor.needsUpdate = true;
    buttresses.computeBoundingSphere();
    this.group.add(buttresses);

    // Small detached satellite ancient rock shards drifting subtly around lower perimeter
    const satCount = this.isSoftwareGl ? 24 : 46;
    const satellites = new THREE.InstancedMesh(shardGeo, shardMat, satCount);
    satellites.name = 'AsgardFloatingShards';
    for (let i = 0; i < satCount; i++) {
      const theta = rng() * Math.PI * 2;
      const cp = getAsgardCoastPoint(theta);
      const distMult = 1.04 + rng() * 0.34;
      const sx = 4 + rng() * 18;
      const sy = 7 + rng() * 26;
      const sz = 4 + rng() * 16;
      dummy.position.set(cp.x * distMult, -60 - rng() * 280, cp.z * distMult);
      dummy.rotation.set(rng() * 0.6, rng() * Math.PI * 2, rng() * 0.6);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      satellites.setMatrixAt(i, dummy.matrix);
      const v = 0.6 + rng() * 0.5;
      tint.setRGB(0.25 * v, 0.26 * v, 0.35 * v);
      satellites.setColorAt(i, tint);
    }
    satellites.instanceMatrix.needsUpdate = true;
    if (satellites.instanceColor) satellites.instanceColor.needsUpdate = true;
    satellites.computeBoundingSphere();
    this.group.add(satellites);
    this._satellites = satellites;
  }

  /**
   * Extremely restrained golden & blue-white ancient energy veins
   * nested solely inside deep geological crevices beneath the continent.
   */
  _buildSubtleEnergyVeins() {
    const rng = mulberry32(ASGARD_SEED + 1777);
    const veinCount = this.isSoftwareGl ? 12 : 20;
    const veinMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.veinUniforms.uTime,
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute vec3 aColor;
        varying float vPhase;
        varying vec3 vColor;
        varying vec2 vUv;
        void main() {
          vPhase = aPhase;
          vColor = aColor;
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying float vPhase;
        varying vec3 vColor;
        varying vec2 vUv;
        void main() {
          float edge = sin(vUv.x * 3.14159265);
          float across = pow(max(0.0, sin(vUv.y * 3.14159265)), 2.8);
          float pulse = 0.45 + 0.35 * sin(uTime * 0.65 + vPhase);
          float alpha = edge * across * pulse * 0.42;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
    });
    this._disposables.push(veinMat);

    const verts = [];
    const uvs = [];
    const phases = [];
    const colors = [];
    const idx = [];
    let vOff = 0;

    const gold = new THREE.Color('#ffcb70');
    const ice = new THREE.Color('#88c8ff');

    for (let v = 0; v < veinCount; v++) {
      const pr = ASGARD_REGIONS.undersideProngs[v % ASGARD_REGIONS.undersideProngs.length];
      const ang = rng() * Math.PI * 2;
      const rad = 0.45 + rng() * 0.55;
      const cx = pr.x + Math.cos(ang) * pr.rx * rad;
      const cz = pr.z + Math.sin(ang) * pr.rz * rad;
      const topY = -88 - rng() * 75;
      const len = 55 + rng() * 110;
      const width = 3.2 + rng() * 4.5;
      const isGold = v % 3 !== 0;
      const col = isGold ? gold : ice;
      const ph = rng() * Math.PI * 2;

      const outX = Math.cos(ang);
      const outZ = Math.sin(ang);
      const tanX = -outZ;
      const tanZ = outX;

      const segs = 6;
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const wiggle = Math.sin(f * 5.2 + ph) * 18;
        const px = cx + tanX * wiggle + outX * (18 * Math.sin(f * Math.PI));
        const pz = cz + tanZ * wiggle + outZ * (18 * Math.sin(f * Math.PI));
        const py = topY - f * len;
        verts.push(px - tanX * width, py, pz - tanZ * width);
        verts.push(px + tanX * width, py, pz + tanZ * width);
        uvs.push(f, 0, f, 1);
        phases.push(ph, ph);
        colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
      }
      for (let s = 0; s < segs; s++) {
        const a = vOff + s * 2;
        idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
      vOff += (segs + 1) * 2;
    }

    const vGeo = new THREE.BufferGeometry();
    vGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    vGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    vGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
    vGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    vGeo.setIndex(idx);
    vGeo.computeBoundingSphere();
    const veins = new THREE.Mesh(vGeo, veinMat);
    veins.name = 'AsgardAncientEnergyVeins';
    this.group.add(veins);
    this._disposables.push(vGeo);
  }

  /**
   * Restrained pale blue-white atmospheric halo hugging ONLY the upper continental horizon edge
   * (matches reference image 1 — zero Earth-like blue sky!).
   */
  _buildAtmosphericRim() {
    const segs = 128;
    const verts = [];
    const uvs = [];
    const idx = [];
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const p = getAsgardCoastPoint(th);
      const yLow = sampleAsgardHeight(p.x, p.z, 1.0) - 18;
      // Inner lip sits softly at the rim; outer flare rises gently above mountain horizon
      verts.push(p.x * 0.94, yLow, p.z * 0.94);
      verts.push(p.x * 1.08, yLow + 165, p.z * 1.08);
      uvs.push(j / segs, 0, j / segs, 1);
    }
    for (let j = 0; j < segs; j++) {
      const a = j * 2;
      idx.push(a, a + 2, a + 3, a, a + 3, a + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeBoundingSphere();

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          float fadeUp = pow(max(0.0, 1.0 - vUv.y), 1.85);
          float baseIn = smoothstep(0.0, 0.22, vUv.y);
          float alpha = baseIn * fadeUp * 0.34;
          vec3 rimCol = mix(vec3(0.46, 0.72, 0.98), vec3(0.76, 0.89, 1.0), vUv.y);
          gl_FragColor = vec4(rimCol, alpha);
        }
      `,
    });
    const halo = new THREE.Mesh(geo, mat);
    halo.name = 'AsgardAtmosphericEdgeHalo';
    halo.renderOrder = 2;
    this.group.add(halo);
    this._disposables.push(geo, mat);

    // Subtle thin glowing soft disc mist directly across upper mountain crest horizon (very faint!)
    const rimCapGeo = new THREE.RingGeometry(180, 900, 96);
    rimCapGeo.rotateX(-Math.PI / 2);
    const rimCapMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec3 vP;
        void main() {
          vP = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vP;
        void main() {
          float r = length(vP.xz);
          float ring = smoothstep(320.0, 640.0, r) * (1.0 - smoothstep(690.0, 895.0, r));
          float alpha = ring * 0.14;
          gl_FragColor = vec4(0.54, 0.78, 1.0, alpha);
        }
      `,
    });
    const rimCap = new THREE.Mesh(rimCapGeo, rimCapMat);
    rimCap.position.y = 42;
    this.group.add(rimCap);
    this._disposables.push(rimCapGeo, rimCapMat);
  }

  getSurfaceHeight(x, z) {
    const theta = Math.atan2(z, x);
    const cp = getAsgardCoastPoint(theta);
    const coastDist = Math.hypot(cp.x, cp.z) || 1;
    const u = Math.hypot(x, z) / coastDist;
    if (u > 1.0) return null;
    return sampleAsgardHeight(x, z, u);
  }

  update(t) {
    this.veinUniforms.uTime.value = t;
    if (this._satellites) {
      this._satellites.position.y = Math.sin(t * 0.25) * 4.5;
    }
  }

  dispose() {
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
