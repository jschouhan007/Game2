import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { LITTLE_TOKYO_MAP, LITTLE_TOKYO_TOTAL } from './littleTokyoCatalog.js';
import { isClearForTree, CITY_NAMES } from './worldClearance.js';

/**
 * CITY 3: LITTLE TOKYO (Japanese Spring Suburban City)
 * - Lush spring green lawns everywhere with fallen pink sakura petal drifts
 * - ZERO white or colorless buildings — every building is richly painted,
 *   multi-toned Japanese architecture (machiya shophouses, konbini, sento
 *   bathhouse, amusement parlour, apartments, yatai ramen stalls, vermilion
 *   torii gates & Shinto shrine hall) grounded strictly flush via world Box3!
 * - Zero buried parts, zero trees on roads/bridges/rails, solid colliders on
 *   all walls, buildings, trees, benches, vending machines & sign pillars.
 */

export const TOKYO_BOUNDS = {
  x0: -280,
  x1: -136,
  z0: -135,
  z1: 65,
  centerX: -208,
  centerZ: -35,
  mainStreetZ: 30,     // Aligns straight with Jeetu's World main lane & Sakura Crossing Bridge!
  northAveZ: -54,      // Residential & Sento boulevard
  connectorZ: -112,    // Joins Friendship Highway directly to Jaiuu's World (City 2)
  westStreetX: -256,
  shrineAxisX: -208,   // Aligned straight up to the Torii Gates & Shinto Shrine Hall
  eastCrossingX: -164, // East avenue framing Little Tokyo East Tram Station
};

const BUILDING_SLUGS = new Set([
  'corner-shophouse-ad15c2',
  'two-storey-shophouse-183790',
  'three-storey-shophouse-2f6378',
  'wide-shophouse-089f20',
  'convenience-store-c30e1d',
  'amusement-parlour-7eb45f',
  'bathhouse-4ac41a',
  'apartment-block-6445af',
  'alley-bar-hut-3e41f8',
  'ramen-yatai-stall-53974b',
  'small-shrine-hall-cb8b25',
  'torii-gate-402f30',
  'tiled-roof-section-6f1121',
  'concrete-block-wall-02c715',
]);

// Skip pale/white flat GLB ground tiles in favor of our lush spring grass lawns & dark asphalt
const SKIP_GLB_SLUGS = new Set([
  'asphalt-road-tile-f6593c',
  'pavement-tile-8a9740',
  'alley-concrete-tile-56117b',
]);

export class LittleTokyoBuilder {
  constructor(venue, scene) {
    this.v = venue;
    this.scene = scene || venue.scene;
    this.root = venue.root;

    this.group = new THREE.Group();
    this.group.name = 'LittleTokyoCity';
    this.root.add(this.group);

    this.loader = new GLTFLoader();
    this.loader.setCrossOrigin('anonymous');

    this.cache = new Map();
    this.inflight = new Map();
    this.failed = new Set();
    this.queue = [];
    this.activeLoads = 0;
    this.maxConcurrent = 6;
    this.maxAniso = 4;
    this.disposed = false;

    this.loadedCount = 0;
    this.plannedCount = 0;
    this.addedColliders = [];
    this.lanterns = [];
    this.npcs = [];
    this.supportSlabs = []; // Exact slab bounds for flush non-buried grounding!
    this.sakuraPoints = null;
    this._petalVel = null;
    this._time = 0;

    this._initSharedMaterials();
    this._buildProceduralBase();
    this._buildSignageAndLandmarks();
    this._buildSakuraPetals();
    this._buildStyledCityArchitecture();
    this._buildSakuraGrovesAndDrifts();
    this._schedulePolyforkProps();
  }

  setMaxAnisotropy(n) {
    this.maxAniso = Math.max(1, Math.min(8, n || 4));
  }

  _initSharedMaterials() {
    this.glassMat = new THREE.MeshStandardMaterial({
      color: 0x3b6982,
      roughness: 0.14,
      metalness: 0.52,
    });
    this.warmWinMat = new THREE.MeshStandardMaterial({
      color: 0xe6be7a,
      roughness: 0.35,
      metalness: 0.12,
    });
    this.darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b3220, roughness: 0.78 });
    this.cedarMat = new THREE.MeshStandardMaterial({ color: 0x8f5b38, roughness: 0.74 });
    this.kawaraMat = new THREE.MeshStandardMaterial({ color: 0x2d3a49, roughness: 0.62, metalness: 0.22 });
    this.bronzeRoofMat = new THREE.MeshStandardMaterial({ color: 0x3d4945, roughness: 0.58, metalness: 0.28 });
    this.stonePlinthMat = new THREE.MeshStandardMaterial({ color: 0x76746c, roughness: 0.88 });
    this.goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd9a638, roughness: 0.32, metalness: 0.76 });
    this.vermilionMat = new THREE.MeshStandardMaterial({ color: 0xc83226, roughness: 0.42, metalness: 0.12 });
    this.indigoMat = new THREE.MeshStandardMaterial({ color: 0x24426b, roughness: 0.75 });
    this.crimsonMat = new THREE.MeshStandardMaterial({ color: 0xa62d26, roughness: 0.72 });
    this.emeraldMat = new THREE.MeshStandardMaterial({ color: 0x2b6e52, roughness: 0.62 });
    this.lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xf77957 });
    this.acMat = new THREE.MeshStandardMaterial({ color: 0x9ca4ab, roughness: 0.52, metalness: 0.35 });
    this.flowerPinkMat = new THREE.MeshStandardMaterial({ color: 0xe87b9c, roughness: 0.8 });
    this.flowerGoldMat = new THREE.MeshStandardMaterial({ color: 0xeab838, roughness: 0.8 });
    this.foliageMat = new THREE.MeshStandardMaterial({ color: 0x3d7a3e, roughness: 0.86 });
    this.sakuraPinkMats = [
      new THREE.MeshStandardMaterial({ color: 0xf6a6bd, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0xf28fab, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0xf9c2d1, roughness: 0.82 }),
    ];
    this.barkMat = new THREE.MeshStandardMaterial({ color: 0x4f3524, roughness: 0.92 });
  }

  _registerSlab(cx, cz, w, d, topY) {
    this.supportSlabs.push({
      x0: cx - w * 0.5,
      x1: cx + w * 0.5,
      z0: cz - d * 0.5,
      z1: cz + d * 0.5,
      topY,
    });
  }

  /** Returns the exact top surface Y of the highest slab supporting (x, z). */
  _getSupportTopY(x, z) {
    let top = 0.0;
    for (let i = 0; i < this.supportSlabs.length; i++) {
      const s = this.supportSlabs[i];
      if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.topY > top) {
        top = s.topY;
      }
    }
    return top;
  }

  /**
   * Aligns ANY object (procedural group or GLB holder) strictly flush on top of
   * the slab at (x, z) using its exact post-transform world Box3 — ZERO buried parts!
   */
  _groundObjectFlush(obj, x, z, extraOffset = 0.005) {
    obj.position.set(x, 0, z);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (!Number.isFinite(box.min.y)) return;
    const supportY = this._getSupportTopY(x, z);
    obj.position.y += supportY - box.min.y + extraOffset;
    obj.updateMatrixWorld(true);
  }

  _box(w, h, d, mat, x, y, z, shadow = false, recordSlab = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = shadow;
    this.group.add(m);
    if (recordSlab) {
      this._registerSlab(x, z, w, d, y + h * 0.5);
    }
    return m;
  }

  _makeSpringGrassMat() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    // Vibrant lush Japanese spring lawn base!
    ctx.fillStyle = '#4e913e';
    ctx.fillRect(0, 0, 512, 512);
    // Soft rolling meadow patches
    for (let i = 0; i < 60; i++) {
      const gx = Math.random() * 512;
      const gy = Math.random() * 512;
      const r = 24 + Math.random() * 56;
      const tone = i % 3 === 0 ? 'rgba(104, 174, 72, 0.28)' : i % 3 === 1 ? 'rgba(60, 122, 46, 0.24)' : 'rgba(130, 188, 86, 0.22)';
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp turf blades & clover flecks
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const g = 118 + Math.floor(Math.random() * 72);
      const r = Math.floor(g * (0.42 + Math.random() * 0.14));
      const b = Math.floor(g * (0.30 + Math.random() * 0.10));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 2, 3 + Math.random() * 2);
    }
    // Delicate scattered tiny white clover & pink fallen petal specks
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(248, 179, 200, 0.7)' : 'rgba(235, 245, 222, 0.45)';
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 512, 1.5 + Math.random() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 12);
    tex.anisotropy = this.maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0.0 });
  }

  _makeRoadStripeMat() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3d434b';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) {
      const g = 52 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${g},${g + 3},${g + 8})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 2);
    tex.anisotropy = this.maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.04 });
  }

  _makeWarmSidewalkMat() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    // Warm sandstone-slate paving (NEVER blinding white!)
    ctx.fillStyle = '#9d9589';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#70695f';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    // Subtle Japanese golden tactile safety strip edge
    ctx.fillStyle = '#c8a54a';
    ctx.fillRect(0, 232, 256, 12);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 1);
    tex.anisotropy = this.maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
  }

  _makeSignCanvas(title, subtitle, bg = '#1e2c3a', fg = '#faf7f0', accent = '#d44235') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 148);
    ctx.fillStyle = fg;
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 74);
    ctx.fillStyle = '#f6c7c1';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(subtitle, 256, 122);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  }

  _buildProceduralBase() {
    const { x0, x1, z0, z1, mainStreetZ, northAveZ, connectorZ, westStreetX, shrineAxisX, eastCrossingX } = TOKYO_BOUNDS;
    const W = x1 - x0;
    const D = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;

    // 1. Lush vibrant spring grass lawn covering ALL of Little Tokyo & East Park greenbelt!
    const grassMat = this._makeSpringGrassMat();
    this._box(W + 24, 0.16, D + 24, grassMat, cx + 2, -0.07, cz, false, true);

    const asphaltMat = this._makeRoadStripeMat();
    const walkMat = this._makeWarmSidewalkMat();
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.8 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x6f6e68, roughness: 0.88 });
    const pathStoneMat = new THREE.MeshStandardMaterial({ color: 0x8f887d, roughness: 0.9 });
    const warmCobbleMat = new THREE.MeshStandardMaterial({ color: 0x8c7b68, roughness: 0.9 });

    // 2. East-West Avenues (Sakura Dori z=30, Tori Ave z=-54, Connector St z=-112)
    for (const az of [mainStreetZ, northAveZ, connectorZ]) {
      const roadW = az === mainStreetZ ? 12 : 10;
      this._box(W + 2, 0.05, roadW, asphaltMat, cx, 0.012, az, false, true);
      this._box(W + 2, 0.12, 3.0, walkMat, cx, 0.03, az - roadW * 0.5 - 1.5, false, true);
      this._box(W + 2, 0.12, 3.0, walkMat, cx, 0.03, az + roadW * 0.5 + 1.5, false, true);
      for (let x = x0 + 6; x < x1 - 4; x += 8) {
        this._box(3.8, 0.016, 0.24, lineMat, x, 0.042, az);
      }
    }

    // 3. North-South Streets (West Alley x=-256, Shrine Axis x=-208, East Crossing x=-164)
    for (const sx of [westStreetX, shrineAxisX, eastCrossingX]) {
      const roadW = sx === eastCrossingX ? 11 : 9.5;
      this._box(roadW, 0.05, D - 18, asphaltMat, sx, 0.016, cz - 2, false, true);
      this._box(2.8, 0.12, D - 18, walkMat, sx - roadW * 0.5 - 1.4, 0.03, cz - 2, false, true);
      this._box(2.8, 0.12, D - 18, walkMat, sx + roadW * 0.5 + 1.4, 0.03, cz - 2, false, true);
      for (let z = z0 + 18; z < z1 - 12; z += 8) {
        this._box(0.24, 0.016, 3.8, lineMat, sx, 0.045, z);
      }
    }

    // 4. Crisp white zebra crosswalks at every major intersection
    for (const sx of [westStreetX, shrineAxisX, eastCrossingX]) {
      for (const az of [mainStreetZ, northAveZ, connectorZ]) {
        for (let k = -4; k <= 4; k += 1.6) {
          this._box(0.75, 0.018, 2.8, lineMat, sx + k, 0.046, az + 7.2);
          this._box(0.75, 0.018, 2.8, lineMat, sx + k, 0.046, az - 7.2);
          this._box(2.8, 0.018, 0.75, lineMat, sx + 7.4, 0.046, az + k);
          this._box(2.8, 0.018, 0.75, lineMat, sx - 7.4, 0.046, az + k);
        }
      }
    }

    // 5. Warm cobblestone walkway down Yatai Alley (leaving rich green lawns visible around!)
    this._box(96, 0.08, 7.6, warmCobbleMat, -210, 0.025, 49.0, false, true);
    this._box(96, 0.14, 0.34, curbMat, -210, 0.06, 45.2);
    this._box(96, 0.14, 0.34, curbMat, -210, 0.06, 52.8);

    // 6. Shrine stone stepping path (sando) bordered by lush emerald moss lawns — NOT pale gravel!
    this._box(6.4, 0.12, 34, pathStoneMat, shrineAxisX, 0.03, -83, false, true);
    for (let sz = -68; sz >= -98; sz -= 2.4) {
      this._box(4.4, 0.05, 1.5, curbMat, shrineAxisX, 0.08, sz);
    }
    // Stepping stone path into the East Zen Pond garden
    for (let sx = -214; sx >= -236; sx -= 2.4) {
      this._box(1.5, 0.06, 1.4, pathStoneMat, sx, 0.04, -84);
    }

    // 7. Quiet Zen Koi Pond framed by mossy granite boulders
    const pondMat = new THREE.MeshStandardMaterial({
      color: 0x267e96,
      roughness: 0.12,
      metalness: 0.28,
    });
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.18, 28), pondMat);
    pond.position.set(-246, 0.05, -84);
    pond.receiveShadow = true;
    this.group.add(pond);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7.35, 0.45, 10, 32), curbMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-246, 0.14, -84);
    this.group.add(rim);
    // Floating lily pads on the pond
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const r = 2.6 + (i % 3) * 1.4;
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45 + (i % 2) * 0.2, 0.45, 0.03, 10),
        this.foliageMat
      );
      pad.position.set(-246 + Math.cos(a) * r, 0.15, -84 + Math.sin(a) * r);
      this.group.add(pad);
    }

    // 8. Little Tokyo East Plaza Express Train Walkway Banner (connects cleanly to Outer East Station)
    const platMat = new THREE.MeshStandardMaterial({ color: 0xa49b8e, roughness: 0.85 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2c4a63, roughness: 0.55, metalness: 0.35 });
    this._box(12.5, 0.08, 4.2, platMat, -133, 0.025, 12, false, true);
    this._box(0.28, 3.6, 0.28, this.goldTrimMat, -138, 1.8, 9.6, true);
    this._box(0.28, 3.6, 0.28, this.goldTrimMat, -138, 1.8, 14.4, true);
    this._box(0.42, 0.3, 5.4, canopyMat, -138, 3.7, 12, true);
    const stopSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.25),
      this._makeSignCanvas(
        'TO EXPRESS TRAIN →',
        `${CITY_NAMES.city1.toUpperCase()} · ${CITY_NAMES.city2.toUpperCase()}`
      )
    );
    stopSign.rotation.y = Math.PI / 2;
    stopSign.position.set(-137.75, 3.15, 12);
    this.group.add(stopSign);
    const stopSignB = stopSign.clone();
    stopSignB.rotation.y = -Math.PI / 2;
    stopSignB.position.x = -138.25;
    this.group.add(stopSignB);
    this._addTrunkCollider(-138, 9.6, 0.24, 3.6, 'sign_post');
    this._addTrunkCollider(-138, 14.4, 0.24, 3.6, 'sign_post');
  }

  _buildSignageAndLandmarks() {
    // East Entry Welcome Arch facing Sakura Crossing Bridge (-140, z=30)
    const darkRoof = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.62, metalness: 0.28 });
    this._box(0.75, 7.6, 0.75, this.vermilionMat, -140, 3.8, 22.8, true);
    this._box(0.75, 7.6, 0.75, this.vermilionMat, -140, 3.8, 37.2, true);
    this._box(1.1, 0.9, 16.6, this.vermilionMat, -140, 7.2, 30, true);
    this._box(1.6, 0.6, 17.8, darkRoof, -140, 7.9, 30, true);
    this._addTrunkCollider(-140, 22.8, 0.48, 7.6, 'arch_pillar');
    this._addTrunkCollider(-140, 37.2, 0.48, 7.6, 'arch_pillar');

    const welcomeMat = this._makeSignCanvas('LITTLE TOKYO · さくら通り', 'SPRING SAKURA · SHRINE · YATAI ALLEY');
    const sF = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.0), welcomeMat);
    sF.rotation.y = Math.PI / 2;
    sF.position.set(-139.4, 7.2, 30);
    this.group.add(sF);
    const sB = sF.clone();
    sB.rotation.y = -Math.PI / 2;
    sB.position.x = -140.6;
    this.group.add(sB);

    // Hanging vermilion lanterns along Yatai Alley (gentle spring breeze sway)
    const cordMat = new THREE.MeshStandardMaterial({ color: 0x2b2824, roughness: 0.9 });
    const lanternMat = new THREE.MeshStandardMaterial({ color: 0xf4684f, roughness: 0.46 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e2124, roughness: 0.7 });
    for (let x = -246; x <= -178; x += 6.8) {
      this._box(0.05, 0.05, 9.2, cordMat, x, 4.15, 48.0);
      for (const lz of [45.2, 48.0, 50.8]) {
        const lg = new THREE.Group();
        lg.position.set(x, 4.12, lz);
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), lanternMat);
        body.scale.set(0.95, 1.3, 0.95);
        body.position.y = -0.45;
        const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.1, 10), capMat);
        cTop.position.y = -0.05;
        const cBot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.1, 10), capMat);
        cBot.position.y = -0.86;
        lg.add(body, cTop, cBot);
        this.group.add(lg);
        this.lanterns.push({ group: lg, phase: x * 0.4 + lz });
      }
    }
  }

  /**
   * Builds richly painted, multi-toned procedural Japanese buildings replacing EVERY
   * white or colorless GLB building in Little Tokyo!
   */
  _createStyledMachiya(w, h, d, pal, storeys = 2, opts = {}) {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.74 });
    const trimMat = new THREE.MeshStandardMaterial({ color: pal.trim, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.56, metalness: 0.2 });
    const awningMat = new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.7 });

    // Granite foundation plinth (prevents wall bottoms from ever looking sunk or bare)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.42, d + 0.3), this.stonePlinthMat);
    plinth.position.y = 0.21;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    g.add(plinth);

    // Main body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = 0.42 + h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Timber corner pilasters & horizontal fascia belt between floors
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, h, 0.26), trimMat);
        post.position.set(sx * (w * 0.5 - 0.08), 0.42 + h * 0.5, sz * (d * 0.5 - 0.08));
        g.add(post);
      }
    }
    for (let fl = 1; fl < storeys; fl++) {
      const fy = 0.42 + (h / storeys) * fl;
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.24, d + 0.32), trimMat);
      band.position.y = fy;
      g.add(band);
      // Small mid-eave overhanging awning roof along front
      const midEave = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.16, 1.05), roofMat);
      midEave.position.set(0, fy + 0.06, d * 0.5 + 0.44);
      midEave.rotation.x = 0.22;
      midEave.castShadow = true;
      g.add(midEave);
    }

    // Storefront glass bay & wooden sliding lattice door on ground floor front (+Z)
    const doorW = Math.min(2.6, w * 0.38);
    const door = new THREE.Mesh(new THREE.BoxGeometry(doorW, 2.35, 0.14), this.warmWinMat);
    door.position.set(-w * 0.18, 0.42 + 1.18, d * 0.5 + 0.05);
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.22, 2.52, 0.12), trimMat);
    doorFrame.position.set(-w * 0.18, 0.42 + 1.26, d * 0.5 + 0.01);
    const winW = Math.min(2.4, w * 0.34);
    const shopWin = new THREE.Mesh(new THREE.BoxGeometry(winW, 1.7, 0.14), this.glassMat);
    shopWin.position.set(w * 0.22, 0.42 + 1.35, d * 0.5 + 0.05);
    g.add(doorFrame, door, shopWin);

    // Colorful fabric awning + hanging noren curtains
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.12, 1.25), awningMat);
    awning.position.set(0, 0.42 + 2.75, d * 0.5 + 0.58);
    awning.rotation.x = 0.32;
    awning.castShadow = true;
    g.add(awning);
    const norenCount = Math.max(3, Math.floor(doorW / 0.62));
    for (let i = 0; i < norenCount; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.06), awningMat);
      panel.position.set(-w * 0.18 - doorW * 0.5 + 0.32 + i * (doorW / norenCount), 0.42 + 2.25, d * 0.5 + 0.22);
      g.add(panel);
    }

    // Glowing paper lantern flanking doorway
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), this.lanternGlowMat);
    lan.scale.set(0.9, 1.35, 0.9);
    lan.position.set(-w * 0.18 + doorW * 0.5 + 0.42, 0.42 + 2.2, d * 0.5 + 0.38);
    g.add(lan);

    // Upper floor mullioned windows + flower planter boxes + side AC units
    const winCols = Math.max(2, Math.floor(w / 2.2));
    for (let fl = 1; fl < storeys; fl++) {
      const wy = 0.42 + (h / storeys) * fl + (h / storeys) * 0.5;
      for (let c = 0; c < winCols; c++) {
        const wx = -w * 0.5 + ((c + 0.5) / winCols) * w;
        const pane = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.25, 0.12), fl === 1 && c % 2 === 0 ? this.warmWinMat : this.glassMat);
        pane.position.set(wx, wy, d * 0.5 + 0.04);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.42, 0.09), trimMat);
        frame.position.set(wx, wy, d * 0.5 + 0.01);
        g.add(frame, pane);

        // Window flower box on front sills
        if (c === 0 || c === winCols - 1) {
          const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.28), this.darkWoodMat);
          box.position.set(wx, wy - 0.72, d * 0.5 + 0.18);
          const flowers = new THREE.Mesh(
            new THREE.BoxGeometry(1.0, 0.2, 0.22),
            c % 2 === 0 ? this.flowerPinkMat : this.flowerGoldMat
          );
          flowers.position.set(wx, wy - 0.54, d * 0.5 + 0.18);
          g.add(box, flowers);
        }
        // Back wall windows too so buildings look crisp from every angle!
        const bPane = pane.clone();
        bPane.position.z = -d * 0.5 - 0.04;
        g.add(bPane);
      }
      // Balcony railing for apartments / 3-storey shophouses
      if (opts.balcony) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 0.85, 0.12), trimMat);
        rail.position.set(0, wy - 0.45, d * 0.5 + 0.56);
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.18, 0.65), this.stonePlinthMat);
        ledge.position.set(0, wy - 0.9, d * 0.5 + 0.34);
        g.add(ledge, rail);
      }
    }

    // Outdoor AC condenser mounted on side wall
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.82), this.acMat);
    ac.position.set(w * 0.5 + 0.16, 1.8, -0.4);
    g.add(ac);

    // Pitched Japanese kawara tiled roof + ridge beam
    const rY = 0.42 + h;
    if (opts.flatRoof) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.36, d + 0.5), roofMat);
      slab.position.y = rY + 0.18;
      slab.castShadow = true;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.62, 0.52, d + 0.62), trimMat);
      parapet.position.y = rY + 0.4;
      g.add(slab, parapet);
    } else {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, opts.roofH || 2.35, 4), roofMat);
      roof.position.y = rY + (opts.roofH || 2.35) * 0.5 - 0.08;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(w / Math.max(w, d) * 1.12, 1, d / Math.max(w, d) * 1.12);
      roof.castShadow = true;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.28, 0.38), this.goldTrimMat);
      ridge.position.y = rY + (opts.roofH || 2.35) - 0.14;
      g.add(roof, ridge);
    }

    // Crisp colored storefront signboard fascia
    if (opts.signText) {
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(w * 0.82, 4.4), 0.78),
        this._makeSignCanvas(opts.signText, opts.signSub || 'LITTLE TOKYO', pal.signBg || '#1f3042', '#fff8ec', pal.accentHex || '#e5a938')
      );
      board.position.set(0, 0.42 + 3.45, d * 0.5 + 0.16);
      g.add(board);
    }

    return g;
  }

  _createKonbini(w = 7.4, d = 6.2, variant = 0) {
    const g = new THREE.Group();
    const cream = new THREE.MeshStandardMaterial({ color: variant === 0 ? 0xefe3c8 : 0xe9d8c0, roughness: 0.72 });
    const stripeA = new THREE.MeshStandardMaterial({ color: variant === 0 ? 0x1e7d4b : 0x26599c, roughness: 0.55 });
    const stripeB = new THREE.MeshStandardMaterial({ color: variant === 0 ? 0xe66b22 : 0xd93830, roughness: 0.55 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), this.stonePlinthMat);
    plinth.position.y = 0.175;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.8, d), cream);
    body.position.y = 0.35 + 1.9;
    body.castShadow = true;
    body.receiveShadow = true;
    const fasciaA = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.55, d + 0.45), stripeA);
    fasciaA.position.y = 3.95;
    const fasciaB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.48, 0.28, d + 0.48), stripeB);
    fasciaB.position.y = 3.55;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 1.0, 2.25, 0.14), this.glassMat);
    glass.position.set(0, 0.35 + 1.15, d * 0.5 + 0.05);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.28, 0.16), this.warmWinMat);
    door.position.set(0, 0.35 + 1.14, d * 0.5 + 0.06);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.28, d + 0.52), this.kawaraMat);
    roofCap.position.y = 4.35;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 0.92),
      this._makeSignCanvas(variant === 0 ? 'SAKURA MART 24H' : 'TOKYO KONBINI', 'BENTO · MATCHA · BAKERY', variant === 0 ? '#185c38' : '#1e3f6e', '#fff8ec', '#f2a438')
    );
    sign.position.set(0, 3.82, d * 0.5 + 0.27);
    g.add(plinth, body, fasciaA, fasciaB, glass, door, roofCap, sign);
    return g;
  }

  _createSentoBathhouse() {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.2, 8.8), new THREE.MeshStandardMaterial({ color: 0xa67449, roughness: 0.78 }));
    wall.position.y = 0.4 + 2.6;
    wall.castShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.4, 9.2), this.stonePlinthMat);
    base.position.y = 0.2;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.2, 4), new THREE.MeshStandardMaterial({ color: 0x265e54, roughness: 0.52, metalness: 0.24 }));
    roof.position.y = 5.6 + 1.5;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.06, 1, 0.85);
    roof.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.34, 0.45), this.goldTrimMat);
    ridge.position.y = 8.65;
    // Entrance porch gable
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 2.2), this.emeraldMat);
    porchRoof.position.set(0, 3.65, 5.2);
    porchRoof.rotation.x = 0.22;
    const noren = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 0.1), this.indigoMat);
    noren.position.set(0, 2.85, 4.55);
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.5, 0.14), this.warmWinMat);
    door.position.set(0, 1.65, 4.44);
    // Tall brick bathhouse chimney
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 11.5, 10), new THREE.MeshStandardMaterial({ color: 0x8d4536, roughness: 0.82 }));
    chim.position.set(4.5, 5.9, -2.8);
    chim.castShadow = true;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.05),
      this._makeSignCanvas('SAKURA SENTO · 銭湯', 'HOT SPRING BATHHOUSE', '#1f4944', '#fff8ec', '#e5b84b')
    );
    sign.position.set(0, 4.55, 4.52);
    g.add(base, wall, roof, ridge, porchRoof, noren, door, chim, sign);
    return g;
  }

  _createShrineHall() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.72, 7.6), this.stonePlinthMat);
    base.position.y = 0.36;
    base.castShadow = true;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(9.0, 4.2, 6.2), new THREE.MeshStandardMaterial({ color: 0xa45435, roughness: 0.68 }));
    hall.position.y = 0.72 + 2.1;
    hall.castShadow = true;
    // Vermilion front pillars
    for (const px of [-4.2, -1.8, 1.8, 4.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 4.2, 10), this.vermilionMat);
      col.position.set(px, 2.82, 3.35);
      col.castShadow = true;
      g.add(col);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.2, 4), this.kawaraMat);
    roof.position.y = 4.92 + 1.5;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.18, 1, 0.88);
    roof.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 0.44), this.goldTrimMat);
    ridge.position.y = 7.95;
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.9),
      this._makeSignCanvas('さくら神社', 'SAKURA SHRINE', '#231c1a', '#f6d586', '#c83226')
    );
    plaque.position.set(0, 4.5, 3.6);
    g.add(base, hall, roof, ridge, plaque);
    return g;
  }

  _createToriiGate(scale = 1.0) {
    const g = new THREE.Group();
    for (const sx of [-2.4, 2.4]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.76), this.stonePlinthMat);
      plinth.position.set(sx, 0.28, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 12), this.vermilionMat);
      pillar.position.set(sx, 3.16, 0);
      pillar.castShadow = true;
      g.add(plinth, pillar);
    }
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.38, 0.32), this.vermilionMat);
    nuki.position.y = 4.55;
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.48, 0.72), this.vermilionMat);
    kasagi.position.y = 5.72;
    kasagi.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.26, 0.86), this.kawaraMat);
    cap.position.y = 6.02;
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.2), this.goldTrimMat);
    tablet.position.set(0, 5.1, 0);
    g.add(nuki, kasagi, cap, tablet);
    g.scale.setScalar(scale);
    return g;
  }

  _createYataiStall(isBar = false, variant = 0) {
    const g = new THREE.Group();
    const w = isBar ? 5.6 : 4.0;
    const d = isBar ? 4.2 : 2.8;
    const h = isBar ? 3.2 : 2.6;
    const woodColors = [0x8b522f, 0x6f4329, 0x9c6238, 0x7c4a32];
    const awningColors = [0xb82e26, 0x24426b, 0x2b6e52, 0xc97b24];
    const wallMat = new THREE.MeshStandardMaterial({ color: woodColors[variant % woodColors.length], roughness: 0.78 });
    const awnMat = new THREE.MeshStandardMaterial({ color: awningColors[variant % awningColors.length], roughness: 0.72 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.24, d + 0.2), this.stonePlinthMat);
    base.position.y = 0.12;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w, isBar ? h : 1.05, d), wallMat);
    counter.position.y = 0.24 + (isBar ? h * 0.5 : 0.525);
    counter.castShadow = true;
    g.add(base, counter);

    if (!isBar) {
      for (const sx of [-w * 0.45, w * 0.45]) {
        for (const sz of [-d * 0.42, d * 0.42]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 0.14), this.darkWoodMat);
          p.position.set(sx, 1.2 + 0.9, sz);
          g.add(p);
        }
      }
    } else {
      const win = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 1.4, 0.12), this.warmWinMat);
      win.position.set(0, 1.75, d * 0.5 + 0.04);
      g.add(win);
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.28, d + 0.9), this.kawaraMat);
    roof.position.y = 0.24 + h + 0.14;
    roof.rotation.x = 0.08;
    roof.castShadow = true;
    const noren = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.58, 0.08), awnMat);
    noren.position.set(0, 0.24 + h - 0.28, d * 0.5 + 0.26);
    g.add(roof, noren);

    for (const lx of [-w * 0.34, w * 0.34]) {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), this.lanternGlowMat);
      lan.scale.set(0.9, 1.3, 0.9);
      lan.position.set(lx, 0.24 + h - 0.42, d * 0.5 + 0.42);
      g.add(lan);
    }
    return g;
  }

  _buildStyledCityArchitecture() {
    const palettes = [
      { wall: 0xcf8e5e, roof: 0x2c3b4c, accent: 0x24426b, trim: 0x4f3220, signBg: '#1d324c', accentHex: '#f0b842' }, // Warm cedar + navy
      { wall: 0xc66b4c, roof: 0x2b323b, accent: 0x2b6e52, trim: 0x422a1e, signBg: '#4d2219', accentHex: '#f0d285' }, // Terracotta + pine
      { wall: 0xd9a864, roof: 0x38434e, accent: 0xa62d26, trim: 0x523720, signBg: '#7a201b', accentHex: '#f7d689' }, // Golden ochre + crimson
      { wall: 0x6f9188, roof: 0x2e333a, accent: 0xd97530, trim: 0x3b352d, signBg: '#243d38', accentHex: '#f0c15a' }, // Sage celadon + amber
      { wall: 0x7388a6, roof: 0x3b322c, accent: 0xc94238, trim: 0x2d323b, signBg: '#26344a', accentHex: '#f4c768' }, // Slate indigo + vermilion
    ];

    const addBuilding = (obj, x, z, yaw = 0, tag = 'bldg', colBox = null) => {
      obj.rotation.y = yaw;
      this.group.add(obj);
      this._groundObjectFlush(obj, x, z, 0.005);
      if (colBox) {
        this._addCollider(x, z, yaw, colBox, tag);
      } else {
        const bb = new THREE.Box3().setFromObject(obj);
        const sz = bb.getSize(new THREE.Vector3());
        this._addCollider(x, z, yaw, sz, tag);
      }
    };

    // ==================== 1. MAIN SHOPPING AVENUE (SAKURA DORI) ====================
    const northShops = [
      { x: -248, w: 6.4, h: 6.2, d: 5.8, st: 2, p: 0, sign: 'HANAMI TEA', sub: 'MATCHA & WAGASHI' },
      { x: -240, w: 6.2, h: 6.6, d: 5.8, st: 2, p: 1, sign: 'MOMIJI BOOKS', sub: 'MANGA & PRINTS' },
      { x: -224, w: 6.4, h: 8.8, d: 6.0, st: 3, p: 2, sign: 'KUMO BAKERY', sub: 'MELONPAN · COFFEE', balcony: true },
      { x: -216, w: 7.4, h: 6.8, d: 6.0, st: 2, p: 3, sign: 'SAKURA RAMEN', sub: 'TONKOTSU · GYOZA' },
      { x: -195, w: 7.2, h: 8.6, d: 6.0, st: 3, p: 4, sign: 'TOKYO ARCADE', sub: 'GAMES · CAPSULES', balcony: true },
      { x: -187, w: 6.2, h: 6.5, d: 5.8, st: 2, p: 0, sign: 'AOKI FLORIST', sub: 'SAKURA & BONSAI' },
      { x: -180, w: 6.2, h: 8.4, d: 5.8, st: 3, p: 2, sign: 'SUSHI TAKA', sub: 'FRESH EDO STYLE', balcony: true },
      { x: -173, w: 5.6, h: 6.2, d: 5.6, st: 2, p: 1, sign: 'YUME CAFE', sub: 'SPRING SWEETS' },
    ];
    northShops.forEach((s) => {
      addBuilding(
        this._createStyledMachiya(s.w, s.h, s.d, palettes[s.p], s.st, { signText: s.sign, signSub: s.sub, balcony: s.balcony }),
        s.x, 16.6, 0, 'shophouse'
      );
    });
    // North Konbini
    addBuilding(this._createKonbini(7.2, 6.0, 0), -232, 16.6, 0, 'konbini');

    const southShops = [
      { x: -242, w: 7.2, h: 6.4, d: 5.8, st: 2, p: 3, sign: 'KIRI NOODLES', sub: 'SOBA & UDON' },
      { x: -232, w: 6.4, h: 6.8, d: 5.8, st: 2, p: 4, sign: 'TSUKI POTTERY', sub: 'CERAMICS · GIFTS' },
      { x: -224, w: 6.4, h: 8.8, d: 6.0, st: 3, p: 0, sign: 'TAIYAKI SHOP', sub: 'SWEET PASTRY', balcony: true },
      { x: -184, w: 6.6, h: 6.6, d: 5.8, st: 2, p: 2, sign: 'BENTO CORNER', sub: 'FRESH LUNCH' },
      { x: -174, w: 6.2, h: 6.2, d: 5.6, st: 2, p: 1, sign: 'MATCHA HOUSE', sub: 'SWEETS & ICE' },
    ];
    southShops.forEach((s) => {
      addBuilding(
        this._createStyledMachiya(s.w, s.h, s.d, palettes[s.p], s.st, { signText: s.sign, signSub: s.sub, balcony: s.balcony }),
        s.x, 42.2, Math.PI, 'shophouse'
      );
    });
    addBuilding(this._createKonbini(7.2, 6.0, 1), -194, 42.2, Math.PI, 'konbini');

    // East Gateway flank
    addBuilding(
      this._createStyledMachiya(6.8, 6.6, 5.8, palettes[0], 2, { signText: 'EAST GATE TEA', signSub: 'WELCOME TO TOKYO' }),
      -149, 16.8, -Math.PI / 2, 'shophouse'
    );
    addBuilding(
      this._createStyledMachiya(6.8, 8.6, 5.8, palettes[2], 3, { signText: 'SPRING INN', signSub: 'RYOKAN SUITES', balcony: true }),
      -149, 42.2, -Math.PI / 2, 'shophouse'
    );

    // ==================== 2. YATAI & IZAKAYA ALLEY ====================
    addBuilding(this._createYataiStall(true, 0), -242, 55.0, Math.PI, 'izakaya');
    addBuilding(this._createYataiStall(true, 1), -232, 55.0, Math.PI, 'izakaya');
    addBuilding(this._createYataiStall(true, 2), -222, 55.0, Math.PI, 'izakaya');
    addBuilding(this._createYataiStall(false, 0), -216, 48.0, Math.PI / 2, 'yatai');
    addBuilding(this._createYataiStall(false, 1), -200, 48.0, -Math.PI / 2, 'yatai');
    addBuilding(this._createYataiStall(false, 2), -190, 52.8, Math.PI, 'yatai');
    addBuilding(this._createYataiStall(true, 3), -180, 55.0, Math.PI, 'izakaya');

    // ==================== 3. RESIDENTIAL & SENTO BATHHOUSE QUARTER ====================
    addBuilding(this._createSentoBathhouse(), -188, -14, Math.PI, 'sento');
    addBuilding(
      this._createStyledMachiya(11.0, 9.6, 7.2, palettes[1], 3, { balcony: true, flatRoof: true, signText: 'SAKURA FLATS A', signSub: 'RESIDENCES' }),
      -234, -18, 0, 'apt'
    );
    addBuilding(
      this._createStyledMachiya(11.0, 9.6, 7.2, palettes[3], 3, { balcony: true, flatRoof: true, signText: 'MIDORI FLATS B', signSub: 'GARDEN VIEW' }),
      -234, -36, Math.PI, 'apt'
    );
    addBuilding(
      this._createStyledMachiya(11.0, 9.2, 7.0, palettes[4], 3, { balcony: true, flatRoof: true, signText: 'AOZORA FLATS', signSub: 'SPRING QUARTER' }),
      -186, -38, 0, 'apt'
    );
    // North connector flanking buildings
    addBuilding(
      this._createStyledMachiya(10.5, 9.0, 6.8, palettes[0], 3, { balcony: true, flatRoof: true, signText: 'NORTH TERRACE', signSub: 'APARTMENTS' }),
      -254, -99, Math.PI / 2, 'apt'
    );
    addBuilding(
      this._createStyledMachiya(6.8, 6.6, 5.8, palettes[2], 2, { signText: 'TORI CURRY', signSub: 'SPICE HOUSE' }),
      -150, -68, -Math.PI / 2, 'shophouse'
    );
    addBuilding(
      this._createStyledMachiya(7.4, 6.8, 5.8, palettes[4], 2, { signText: 'KIMONO SILK', signSub: 'HERITAGE WEAR' }),
      -150, -82, -Math.PI / 2, 'shophouse'
    );
    addBuilding(this._createKonbini(7.2, 5.8, 0), -150, -96, -Math.PI / 2, 'konbini');

    // ==================== 4. SHINTO SHRINE PRECINCT ====================
    const torii1 = this._createToriiGate(1.18);
    this.group.add(torii1);
    this._groundObjectFlush(torii1, -208, -66.5, 0.005);
    this._addTrunkCollider(-208 - 2.8, -66.5, 0.36, 5.8, 'torii_l1');
    this._addTrunkCollider(-208 + 2.8, -66.5, 0.36, 5.8, 'torii_r1');

    const torii2 = this._createToriiGate(1.08);
    this.group.add(torii2);
    this._groundObjectFlush(torii2, -208, -75.5, 0.005);
    this._addTrunkCollider(-208 - 2.55, -75.5, 0.34, 5.4, 'torii_l2');
    this._addTrunkCollider(-208 + 2.55, -75.5, 0.34, 5.4, 'torii_r2');

    addBuilding(this._createShrineHall(), -208, -96.5, 0, 'shrine_hall');

    // Warm stone masonry low perimeter wall along south edge of Yatai Alley (NOT stark white!)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x7c766c, roughness: 0.88 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x4b4741, roughness: 0.78 });
    for (let wx = -248; wx <= -176; wx += 8) {
      const seg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.55, 0.55), wallMat);
      body.position.y = 0.775;
      body.castShadow = true;
      body.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.18, 0.72), capMat);
      cap.position.y = 1.64;
      seg.add(body, cap);
      this.group.add(seg);
      this._groundObjectFlush(seg, wx, 58.6, 0);
      this._addCollider(wx, 58.6, 0, new THREE.Vector3(7.9, 1.75, 0.7), 'stone_wall');
    }
  }

  /**
   * Lush blooming spring cherry blossom trees paired with delicate fallen pink
   * sakura petal drifts resting atop the vibrant green lawns beneath each trunk!
   */
  _buildSakuraGrovesAndDrifts() {
    const petalDriftMat = new THREE.MeshStandardMaterial({
      color: 0xf7b9ca,
      roughness: 0.9,
      metalness: 0.0,
    });
    const rawSpots = [
      [-220, -68], [-196, -68], [-226, -86], [-190, -86], [-224, -98], [-192, -98],
      [-236, -72], [-180, -72], [-264, -76], [-266, -92],
      [-248, 2], [-174, 2], [-220, -44], [-196, -44],
      [-268, 14], [-268, 44], [-152, 4], [-152, 56],
      [-146, -104], [-146, -124], [-168, -124], [-188, -124], [-208, -124], [-228, -124],
      [-196, 6], [-220, 6], [-238, 6], [-268, -28], [-268, -14],
    ];
    rawSpots.forEach(([tx, tz], i) => {
      if (!isClearForTree(tx, tz, 0.5)) return;
      const sc = 0.95 + (i % 3) * 0.16;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * sc, 0.36 * sc, 3.4 * sc, 8), this.barkMat);
      trunk.position.y = 1.7 * sc;
      trunk.castShadow = true;
      tree.add(trunk);

      const canopyOffsets = [
        [0, 4.1, 0, 1.9],
        [-1.15, 3.7, 0.6, 1.35],
        [1.1, 3.65, -0.5, 1.4],
        [0.4, 4.45, 0.9, 1.25],
        [-0.5, 4.5, -0.85, 1.25],
      ];
      canopyOffsets.forEach(([ox, oy, oz, r], j) => {
        const puff = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r * sc, 1),
          this.sakuraPinkMats[(i + j) % this.sakuraPinkMats.length]
        );
        puff.position.set(ox * sc, oy * sc, oz * sc);
        puff.scale.set(1.12, 0.78, 1.08);
        puff.castShadow = true;
        tree.add(puff);
      });
      this.group.add(tree);
      this._groundObjectFlush(tree, tx, tz, 0);
      this._addTrunkCollider(tx, tz, 0.42 * sc, 3.6, 'sakura_trunk');

      // Soft fallen pink sakura petal drifts on the lush spring green grass!
      const supportY = this._getSupportTopY(tx, tz);
      for (let d = 0; d < 5; d++) {
        const ang = (d / 5) * Math.PI * 2 + i * 0.6;
        const rad = 0.9 + (d % 2) * 0.95;
        const drift = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65 + (d % 2) * 0.25, 0.78 + (d % 2) * 0.25, 0.025, 10),
          petalDriftMat
        );
        drift.position.set(tx + Math.cos(ang) * rad, supportY + 0.015, tz + Math.sin(ang) * rad);
        drift.receiveShadow = true;
        this.group.add(drift);
      }
    });
  }

  _buildSakuraPetals() {
    const count = 480;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = -278 + Math.random() * 144;
      pos[i * 3 + 1] = 0.6 + Math.random() * 14.0;
      pos[i * 3 + 2] = -130 + Math.random() * 190;
      vel[i * 3 + 0] = 0.35 + Math.random() * 0.55;
      vel[i * 3 + 1] = -(0.45 + Math.random() * 0.45);
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf7b9ca,
      size: 0.3,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.sakuraPoints = new THREE.Points(geo, mat);
    this.sakuraPoints.frustumCulled = false;
    this.group.add(this.sakuraPoints);
    this._petalVel = vel;
  }

  _enqueue(taskFn, priority = 1) {
    return new Promise((resolve, reject) => {
      const item = { taskFn, resolve, reject, priority };
      let idx = this.queue.length;
      for (let i = 0; i < this.queue.length; i++) {
        if (this.queue[i].priority > priority) {
          idx = i;
          break;
        }
      }
      this.queue.splice(idx, 0, item);
      this._pump();
    });
  }

  _pump() {
    while (!this.disposed && this.activeLoads < this.maxConcurrent && this.queue.length > 0) {
      const item = this.queue.shift();
      this.activeLoads++;
      Promise.resolve()
        .then(item.taskFn)
        .then(item.resolve, item.reject)
        .finally(() => {
          this.activeLoads--;
          this._pump();
        });
    }
  }

  _getPropPalette(slug, v = 0) {
    if (slug.includes('city-tram')) return { wall: 0x2c6e52, roof: 0xdfd8c7, trim: 0x262d36, glossy: true };
    if (slug.includes('city-taxi')) return { wall: 0xe6a825, roof: 0x222a32, trim: 0x1e2226, glossy: true };
    if (slug.includes('kei-van')) return { wall: 0x5c8fa8, roof: 0xd9e1e6, trim: 0x2c3238, glossy: true };
    if (slug.includes('vending-machine')) {
      return v % 2 === 0
        ? { wall: 0xc7362b, roof: 0x2b3e54, trim: 0x23272c, glossy: true }
        : { wall: 0x2c6ea8, roof: 0xd9a120, trim: 0x23272c, glossy: true };
    }
    if (slug.includes('red-post-box')) return { wall: 0xc82b24, roof: 0x9c1e18, trim: 0x2b2e33, glossy: true };
    if (slug.includes('wooden-bench')) return { wall: 0x8f5b35, roof: 0x383c42, trim: 0x2f3338 };
    if (slug.includes('noren-curtain')) return { wall: v % 2 === 0 ? 0x234268 : 0x9c2d25, roof: 0x1b3350, trim: 0x4b3525 };
    if (slug.includes('paper-lantern')) return { wall: 0xe84f3d, roof: 0x24262b, trim: 0x1e2024 };
    if (slug.includes('stone-lantern') || slug.includes('stone-fence') || slug.includes('guardian-lion')) {
      return { wall: 0x8f8d84, roof: 0x67665e, trim: 0x52514c };
    }
    return { wall: 0x7c8691, roof: 0x3a4048, trim: 0x2a2f36 };
  }

  _applyRichPropFinish(obj, slug, v = 0) {
    const pal = this._getPropPalette(slug, v);
    obj.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      const hasVCol = Boolean(child.geometry?.attributes?.color);
      if (hasVCol) {
        child.geometry = child.geometry.clone();
        const colAttr = child.geometry.attributes.color;
        const cWall = new THREE.Color(pal.wall);
        const cTrim = new THREE.Color(pal.trim);
        const arr = colAttr.array;
        const stride = colAttr.itemSize || 3;
        for (let i = 0; i < colAttr.count; i++) {
          const idx = i * stride;
          const r = arr[idx], g = arr[idx + 1], b = arr[idx + 2];
          const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
          const sat = maxC > 0.001 ? (maxC - minC) / maxC : 0;
          if (sat > 0.28) continue;
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const target = luma < 0.24 ? cTrim : cWall;
          const shade = THREE.MathUtils.clamp(0.75 + luma * 0.36, 0.52, 1.1);
          arr[idx] = Math.min(1, target.r * shade);
          arr[idx + 1] = Math.min(1, target.g * shade);
          arr[idx + 2] = Math.min(1, target.b * shade);
        }
        colAttr.needsUpdate = true;
      }
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const next = mats.map((orig) => {
        if (!orig) return orig;
        const m = orig.clone();
        if (m.map) {
          m.map.colorSpace = THREE.SRGBColorSpace;
          m.map.anisotropy = this.maxAniso;
        }
        if (hasVCol) {
          m.vertexColors = true;
          if (!m.map && m.color) m.color.setHex(0xffffff);
        } else if (!m.map && !m.transparent && m.color) {
          // Never allow stark white untextured props
          const hsl = {};
          m.color.getHSL(hsl);
          if (hsl.s < 0.15 && hsl.l > 0.72) m.color.setHex(pal.wall);
        }
        if (m.transparent || m.opacity < 0.88) {
          m.color.setHex(0x699cb8);
          m.roughness = 0.14;
          m.metalness = 0.35;
        } else if (pal.glossy) {
          m.roughness = 0.35;
          m.metalness = 0.22;
        } else {
          m.roughness = THREE.MathUtils.clamp(m.roughness ?? 0.78, 0.52, 0.88);
        }
        m.needsUpdate = true;
        return m;
      });
      child.material = Array.isArray(child.material) ? next : next[0];
    });
  }

  _loadTemplate(slug, priority = 1) {
    if (this.cache.has(slug)) return Promise.resolve(this.cache.get(slug));
    if (this.failed.has(slug)) return Promise.reject(new Error(`Skipped ${slug}`));
    if (this.inflight.has(slug)) return this.inflight.get(slug);
    const meta = LITTLE_TOKYO_MAP[slug];
    if (!meta) return Promise.reject(new Error(`Unknown Polyfork slug: ${slug}`));

    const promise = this._enqueue(
      () =>
        new Promise((resolve, reject) => {
          this.loader.load(
            meta.url,
            (gltf) => {
              const root = gltf.scene;
              root.updateMatrixWorld(true);
              const box = new THREE.Box3().setFromObject(root);
              const size = box.getSize(new THREE.Vector3());
              const center = box.getCenter(new THREE.Vector3());
              const tpl = { root, box, size, center, meta };
              this.cache.set(slug, tpl);
              resolve(tpl);
            },
            undefined,
            (err) => {
              this.failed.add(slug);
              reject(err);
            }
          );
        }),
      priority
    ).finally(() => this.inflight.delete(slug));
    this.inflight.set(slug, promise);
    return promise;
  }

  _addCollider(x, z, yaw, size, tag = 'tokyo') {
    if (!this.v?.colliders) return;
    const c = Math.abs(Math.cos(yaw));
    const s = Math.abs(Math.sin(yaw));
    const wx = size.x * c + size.z * s;
    const wz = size.x * s + size.z * c;
    const pad = 0.12;
    const col = {
      x0: x - wx * 0.5 + pad,
      x1: x + wx * 0.5 - pad,
      z0: z - wz * 0.5 + pad,
      z1: z + wz * 0.5 - pad,
      y0: 0,
      y1: Math.max(2.2, size.y),
      blockCam: size.y >= 3.2,
      tag: `tokyo_${tag}`,
    };
    this.v.colliders.push(col);
    this.addedColliders.push(col);
  }

  _addTrunkCollider(x, z, radius = 0.42, height = 3.6, tag = 'trunk') {
    if (!this.v?.colliders) return;
    const col = {
      x0: x - radius,
      x1: x + radius,
      z0: z - radius,
      z1: z + radius,
      y0: 0,
      y1: height,
      blockCam: false,
      tag: `tokyo_${tag}`,
    };
    this.v.colliders.push(col);
    this.addedColliders.push(col);
  }

  /**
   * Streams ONLY richly painted non-building street props, statues, citizens & parked display items!
   * ZERO white/colorless GLB buildings or pale ground tiles are ever loaded.
   */
  _schedulePolyforkProps() {
    const p = [];
    const add = (slug, x, z, yaw = 0, opts = {}) => {
      if (BUILDING_SLUGS.has(slug) || SKIP_GLB_SLUGS.has(slug)) return;
      p.push({ slug, x, z, yaw, ...opts });
    };

    // Shrine statues, lanterns & props
    add('guardian-lion-statue-5bde18', -211.6, -79.2, 0, { pri: 0, col: true });
    add('guardian-lion-statue-5bde18', -204.4, -79.2, 0, { pri: 0, col: true });
    add('purification-basin-93d3e5', -215.5, -83.0, Math.PI / 2, { pri: 0, col: true });
    add('offering-box-c85bd3', -208, -90.5, 0, { pri: 0, col: true });
    for (const lz of [-70, -78, -86]) {
      add('stone-lantern-d56d0a', -213.2, lz, 0, { pri: 1, trunk: 0.36 });
      add('stone-lantern-d56d0a', -202.8, lz, 0, { pri: 1, trunk: 0.36 });
    }
    for (let fx = -232; fx <= -184; fx += 8) {
      if (Math.abs(fx + 208) < 4.5) continue;
      add('stone-fence-panel-56d138', fx, -66.5, 0, { pri: 2, col: true });
    }

    // Heritage museum tram display parked neatly in East Park
    add('tram-track-tile-f3c69a', -144, 48, Math.PI / 2, { pri: 2 });
    add('tram-track-tile-f3c69a', -144, 52, Math.PI / 2, { pri: 2 });
    add('tram-track-tile-f3c69a', -144, 56, Math.PI / 2, { pri: 2 });
    add('city-tram-0d092d', -144, 52.0, 0, { pri: 1, col: true });

    // Street vending machines, post box, benches, planters, bicycles, lamps & citizens
    for (const [idx, [vx, vz, vyaw]] of [
      [-229.5, 20.4, 0], [-219.5, 20.4, 0], [-197.5, 20.4, 0],
      [-230.0, 39.2, Math.PI], [-240.0, -14.2, 0], [-194.0, -12.0, Math.PI],
    ].entries()) {
      add('vending-machine-471c29', vx, vz, vyaw, { pri: 2, col: true, v: idx });
    }
    for (let x = -250; x <= -172; x += 20) {
      add('street-lamp-29f365', x, 22.8, 0, { pri: 2, trunk: 0.22 });
      add('street-lamp-29f365', x + 10, 37.2, Math.PI, { pri: 2, trunk: 0.22 });
    }
    add('red-post-box-f12045', -226.5, 21.6, 0, { pri: 2, col: true });
    add('wooden-bench-661da4', -204, 21.6, 0, { pri: 2, col: true });
    add('wooden-bench-661da4', -212, 38.2, Math.PI, { pri: 2, col: true });
    add('wooden-bench-661da4', -166, 18.8, 0, { pri: 2, col: true });
    add('flower-planter-550bfb', -236, 21.4, 0, { pri: 2, col: true });
    add('flower-planter-550bfb', -190, 21.4, 0, { pri: 2, col: true });
    add('city-bicycle-5b67d1', -230, 21.8, 0.2, { pri: 1 });
    add('city-bicycle-5b67d1', -188, 21.8, -0.25, { pri: 1 });
    add('delivery-moped-1aa2ce', -228, 21.5, 0.3, { pri: 1, trunk: 0.4 });
    add('delivery-moped-1aa2ce', -196, 44.5, -0.8, { pri: 1, trunk: 0.4 });

    // Living Japanese commuters & shopkeepers
    add('salaryman-commuter-4170c1', -232, 23.0, 0, { pri: 1, scale: 0.72 });
    add('salaryman-commuter-4170c1', -168, 23.0, -Math.PI / 2, { pri: 1, scale: 0.72 });
    add('salaryman-commuter-4170c1', -208, -62.0, Math.PI, { pri: 1, scale: 0.72 });
    add('school-student-385134', -194, 23.0, 0.4, { pri: 1, scale: 0.72 });
    add('school-student-385134', -216, 37.5, Math.PI, { pri: 1, scale: 0.72 });
    add('shopkeeper-be5547', -232, 19.8, 0, { pri: 1, scale: 0.72 });
    add('shopkeeper-be5547', -216, 46.2, Math.PI / 2, { pri: 1, scale: 0.72 });

    this.plannedCount = p.length;
    p.forEach((item, idx) => {
      this._loadTemplate(item.slug, item.pri ?? 1)
        .then((tpl) => {
          if (this.disposed) return;
          const clone = tpl.root.clone(true);
          this._applyRichPropFinish(clone, item.slug, item.v ?? idx);

          const holder = new THREE.Group();
          const sc = item.scale ?? 1.0;
          clone.position.x = -tpl.center.x;
          clone.position.z = -tpl.center.z;
          clone.position.y = -tpl.box.min.y;
          holder.add(clone);
          holder.scale.setScalar(sc);
          holder.rotation.y = item.yaw || 0;
          this.group.add(holder);

          // Exact post-transform world Box3 flush grounding onto supporting slab!
          this._groundObjectFlush(holder, item.x, item.z, 0.005);

          if (item.col) {
            const scaledSize = tpl.size.clone().multiplyScalar(sc);
            this._addCollider(item.x, item.z, item.yaw || 0, scaledSize, item.slug);
          } else if (item.trunk) {
            this._addTrunkCollider(item.x, item.z, item.trunk, 3.6, item.slug);
          }

          if (tpl.meta.cat === 'character') {
            this.npcs.push({
              holder,
              baseY: holder.position.y,
              phase: item.x * 0.3 + item.z * 0.2,
            });
          }
          this.loadedCount++;
        })
        .catch(() => {});
    });
  }

  getStats() {
    return {
      totalCatalog: LITTLE_TOKYO_TOTAL,
      loaded: this.loadedCount,
      planned: this.plannedCount,
    };
  }

  update(dt) {
    this._time += dt;
    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      l.group.rotation.z = Math.sin(this._time * 1.4 + l.phase) * 0.055;
    }
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      n.holder.position.y = n.baseY + Math.abs(Math.sin(this._time * 1.8 + n.phase)) * 0.025;
    }
    if (this.sakuraPoints && this._petalVel) {
      const attr = this.sakuraPoints.geometry.getAttribute('position');
      const arr = attr.array;
      const v = this._petalVel;
      for (let i = 0; i < v.length; i += 3) {
        arr[i] += (v[i] + Math.sin(this._time * 0.9 + i) * 0.25) * dt;
        arr[i + 1] += v[i + 1] * dt;
        arr[i + 2] += (v[i + 2] + Math.cos(this._time * 0.7 + i) * 0.2) * dt;
        if (arr[i + 1] < 0.2 || arr[i] > -134) {
          arr[i] = -278 + Math.random() * 140;
          arr[i + 1] = 10 + Math.random() * 6;
          arr[i + 2] = -130 + Math.random() * 190;
        }
      }
      attr.needsUpdate = true;
    }
  }

  dispose() {
    this.disposed = true;
    if (this.v?.colliders && this.addedColliders.length > 0) {
      const rem = new Set(this.addedColliders);
      this.v.colliders = this.v.colliders.filter((c) => !rem.has(c));
    }
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose?.());
      }
    });
    this.root.remove(this.group);
    this.cache.clear();
    this.queue.length = 0;
  }
}
