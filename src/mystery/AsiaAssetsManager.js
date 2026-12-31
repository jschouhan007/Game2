import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASIA_MODEL_MAP, ASIA_TOTAL_COUNT } from './asiaCatalog.js';
import { isClearForTree } from './worldClearance.js';

/**
 * CITY 2: NUSANTARA HERITAGE CITY (COMPLETE GRIDDED REDESIGN)
 * + Seamless World Integration of PandhuWibowo/asia-3d-assets (349 GLB models, CC BY 4.0)
 *
 * Re-architected north of the Grand Prix circuit (x: -110..+110, z: -245..-95) as a proper,
 * explorable, drivable Southeast Asian heritage metropolis featuring:
 *  - Continuous paved asphalt avenues, raised granite sidewalks, curbs, zebra crosswalks,
 *    center dividers, streetlamps, traffic signals, and a northern greenbelt park
 *  - Six cohesive themed city blocks:
 *      SW: Heritage Shophouse & Colonial Quarter
 *      SC: Split Gate Plaza & Nusantara Tram Stop #2
 *      SE: Transit Bus Terminal, Fuel Depot & Skyline Towers
 *      NW: Civic, Residential & Religious Quarter
 *      NC: Royal Alun-Alun & Monuments Reflecting Pool
 *      NE: Pasar Market & 8-Piece Gamelan Cultural Plaza
 *  - All 12 landmarks, 34 buildings, 16 vehicles, 23 unique animated characters, 8 gamelan
 *    instruments, market stalls, rice terraces, distant volcano skyline & station luggage!
 */

export const NUSANTARA_BOUNDS = {
  x0: -110,
  x1: 110,
  z0: -245,
  z1: -95,
  southBlvdZ: -102,   // Connects straight to North Nusantara Overpass Bridge (x=45)
  centralAveZ: -152,  // East-West spine (West Gate connects to Sakura–Nusantara Connector Hwy)
  northBlvdZ: -202,   // Borders Rice Terrace & Volcano Backdrop Park
  westStX: -82,
  chinatownX: -34,
  royalAxisX: 8,      // Ceremonial avenue through Split Gate to Monas Monument
  pasarStX: 54,
  transitStX: 94,
};

export class AsiaAssetsManager {
  constructor(venue, { onStatus } = {}) {
    this.v = venue;
    this.root = venue.root;
    this.onStatus = onStatus || (() => {});
    this.loader = new GLTFLoader();
    this.loader.setCrossOrigin('anonymous');

    this.group = new THREE.Group();
    this.group.name = 'JaiuusWorldHeritageCity';
    this.root.add(this.group);

    this.spawnsGroup = new THREE.Group();
    this.spawnsGroup.name = 'AsiaCustomSpawns';
    this.root.add(this.spawnsGroup);

    this.preferLod2 = true;
    this.maxConcurrent = 6;
    this.activeLoads = 0;
    this.queue = [];
    this.cache = new Map();
    this.inflight = new Map();
    this.failed = new Set();

    this.mixers = [];
    this.npcReplacements = [];
    this.customSpawns = [];
    this.addedColliders = [];
    this.loadedWorldCount = 0;
    this.plannedWorldCount = 0;
    this.districtCounts = {};
    this.maxAniso = 4;
    this.disposed = false;
    this._statusTimer = 0;
  }

  setMaxAnisotropy(n) {
    this.maxAniso = Math.max(1, Math.min(8, n || 4));
  }

  setPreferLod2(flag) {
    this.preferLod2 = Boolean(flag);
    this._emitStatus(true);
  }

  getStats() {
    return {
      totalCatalog: ASIA_TOTAL_COUNT,
      loadedWorld: this.loadedWorldCount,
      plannedWorld: this.plannedWorldCount,
      activeLoads: this.activeLoads,
      queued: this.queue.length,
      customCount: this.customSpawns.length,
      preferLod2: this.preferLod2,
      failedCount: this.failed.size,
      districtCounts: { ...this.districtCounts },
      customSpawns: this.customSpawns.map((s) => ({ id: s.id, title: s.title })),
    };
  }

  _emitStatus(force = false) {
    if (!force && this._statusTimer > 0) return;
    this._statusTimer = 0.25;
    this.onStatus(this.getStats());
  }

  _enqueue(taskFn, priority = 2) {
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

  _prepMaterials(root, id = '') {
    const isBldg = id.startsWith('buildings/') || id.startsWith('landmarks/');
    const heritagePalette = [0xc97b4b, 0xb85c3a, 0xd4a459, 0x3b6e5c, 0x456382, 0x9e3b33];
    let palIdx = 0;
    for (let i = 0; i < id.length; i++) palIdx += id.charCodeAt(i);

    root.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m, mi) => {
        if (!m) return;
        if (m.map) {
          m.map.colorSpace = THREE.SRGBColorSpace;
          m.map.anisotropy = this.maxAniso;
          m.map.needsUpdate = true;
        } else if (m.color && !m.transparent) {
          // NEVER allow completely white/colorless untextured building materials anywhere!
          const hsl = {};
          m.color.getHSL(hsl);
          if (hsl.s < 0.14 && hsl.l > 0.72) {
            const pick = heritagePalette[(palIdx + mi) % heritagePalette.length];
            m.color.setHex(isBldg ? pick : 0x8d8274);
            m.roughness = THREE.MathUtils.clamp(m.roughness ?? 0.72, 0.52, 0.85);
            m.needsUpdate = true;
          }
        }
        if (m.emissive && m.emissiveIntensity > 0.45) {
          m.emissiveIntensity = 0.2;
        }
      });
    });
  }

  _box(w, h, d, mat, x, y, z, shadow = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = shadow;
    this.group.add(m);
    return m;
  }

  _makeAsphaltMat() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3f444b';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const g = 55 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${g},${g + 2},${g + 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(20, 2);
    tex.anisotropy = this.maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.04 });
  }

  _makeSidewalkMat(tint = '#cbbba1') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#9c8b70';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 2);
    tex.anisotropy = this.maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
  }

  _makeSignMat(title, subtitle, bg = '#2b241c', accent = '#d9a441') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 148;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 148);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 136);
    ctx.fillStyle = '#faf3e3';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 68);
    ctx.fillStyle = '#e7cf98';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(subtitle, 256, 114);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  }

  /** Build the proper paved city street grid, blocks, sidewalks, crosswalks & plaza! */
  _buildCityGridInfrastructure() {
    const {
      x0, x1, z0, z1,
      southBlvdZ, centralAveZ, northBlvdZ,
      westStX, chinatownX, royalAxisX, pasarStX, transitStX,
    } = NUSANTARA_BOUNDS;
    const W = x1 - x0;
    const D = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;

    const grassMat = new THREE.MeshStandardMaterial({ color: 0x6f9656, roughness: 0.96 });
    const asphaltMat = this._makeAsphaltMat();
    const walkMat = this._makeSidewalkMat('#cbbba1');
    const plazaMat = this._makeSidewalkMat('#ded3bd');
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xa6a59f, roughness: 0.9 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.4, metalness: 0.65 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x8d8274, roughness: 0.88 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x358da0, roughness: 0.14, metalness: 0.2 });
    const darkIron = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.55, metalness: 0.65 });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xf9e5a8, roughness: 0.35 });

    // Lush ground lawn framing all city blocks + Northern Rice Terrace Park
    this._box(W + 16, 0.14, D + 18, grassMat, cx, -0.09, cz - 4);

    // 1. Three East-West Avenues (10 m asphalt + 2.5 m sidewalks each side)
    for (const az of [southBlvdZ, centralAveZ, northBlvdZ]) {
      this._box(W + 4, 0.06, 10.5, asphaltMat, cx, -0.015, az);
      this._box(W + 4, 0.14, 2.8, walkMat, cx, 0.02, az - 6.65);
      this._box(W + 4, 0.14, 2.8, walkMat, cx, 0.02, az + 6.65);
      for (let x = x0 + 6; x < x1 - 4; x += 8) {
        this._box(4.0, 0.015, 0.24, lineMat, x, 0.02, az);
      }
    }

    // 2. Five North-South Streets (10 m asphalt, Royal Axis is 12 m ceremonial boulevard)
    for (const sx of [westStX, chinatownX, royalAxisX, pasarStX, transitStX]) {
      const roadW = sx === royalAxisX ? 12.0 : 9.5;
      const roadLen = Math.abs(northBlvdZ - southBlvdZ) + 22;
      const midZ = (northBlvdZ + southBlvdZ) * 0.5;
      this._box(roadW, 0.06, roadLen, asphaltMat, sx, -0.01, midZ);
      this._box(2.6, 0.14, roadLen, walkMat, sx - roadW * 0.5 - 1.3, 0.02, midZ);
      this._box(2.6, 0.14, roadLen, walkMat, sx + roadW * 0.5 + 1.3, 0.02, midZ);
      for (let z = northBlvdZ + 8; z < southBlvdZ - 6; z += 8) {
        this._box(0.24, 0.015, 3.8, lineMat, sx, 0.022, z);
      }
    }

    // 3. Zebra Crosswalks at every intersection
    for (const sx of [westStX, chinatownX, royalAxisX, pasarStX, transitStX]) {
      for (const az of [southBlvdZ, centralAveZ, northBlvdZ]) {
        for (let k = -3.6; k <= 3.6; k += 1.5) {
          this._box(0.7, 0.018, 2.5, lineMat, sx + k, 0.024, az + 6.6);
          this._box(0.7, 0.018, 2.5, lineMat, sx + k, 0.024, az - 6.6);
        }
      }
    }

    // 4. Paved interior pads for the 6 themed City Blocks
    // SW Colonial & Shophouse Quarter
    this._box(34, 0.12, 34, plazaMat, -58, 0.01, -127);
    // SC Split Gate Plaza & Retail Promenade
    this._box(70, 0.12, 34, plazaMat, 10, 0.01, -127);
    // SE Bus Terminal & Fuel Depot concrete apron
    this._box(26, 0.12, 34, concreteMat, 74, 0.01, -127);
    // Bay striping inside bus terminal
    for (let bx = 64; bx <= 84; bx += 5) {
      this._box(0.22, 0.02, 10, lineMat, bx, 0.08, -118);
    }
    // NW Civic & Residential Quarter
    this._box(34, 0.12, 34, plazaMat, -58, 0.01, -177);
    // NC Royal Alun-Alun reflecting square around Monas Monument
    this._box(70, 0.12, 34, plazaMat, 10, 0.01, -177);
    // Reflecting pond on the west side of Royal Alun-Alun
    this._box(18, 0.14, 14, waterMat, -14, 0.02, -177);
    this._box(19.2, 0.2, 0.6, curbMat, -14, 0.07, -184);
    this._box(19.2, 0.2, 0.6, curbMat, -14, 0.07, -170);
    // NE Pasar Market & Gamelan Cultural Plaza
    this._box(28, 0.12, 34, plazaMat, 74, 0.01, -177);
    // Raised Teak Cultural Stage for the 8-piece Gamelan orchestra
    this._box(11, 0.45, 7, new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.78 }), 74, 0.22, -186, true);

    // 5. Nusantara Plaza Tram Stop #2 Platform Canopy (South Gateway Blvd, x=8, z=-109)
    this._box(16, 0.34, 4.2, plazaMat, 8, 0.14, -109.5, true);
    this._box(15.6, 0.06, 0.35, goldMat, 8, 0.32, -107.6);
    this._box(16.2, 0.24, 4.6, new THREE.MeshStandardMaterial({ color: 0x7e2c24, roughness: 0.62 }), 8, 3.7, -109.5, true);
    for (const px of [1.2, 8, 14.8]) {
      this._box(0.24, 3.4, 0.24, goldMat, px, 1.95, -111.2, true);
      this._box(0.24, 3.4, 0.24, goldMat, px, 1.95, -107.8, true);
    }
    const stopSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.45),
      this._makeSignMat("JAIUU'S WORLD PLAZA", "EXPRESS #2 · JEETU'S · TOKYO")
    );
    stopSign.position.set(8, 3.75, -107.15);
    this.group.add(stopSign);
    const stopSignB = stopSign.clone();
    stopSignB.rotation.y = Math.PI;
    stopSignB.position.z = -111.85;
    this.group.add(stopSignB);

    // 6. Welcome Archway over South Entry (x=45 where the Grand Overpass lands!)
    this._box(0.75, 7.6, 0.75, goldMat, 39.2, 3.8, -96.5, true);
    this._box(0.75, 7.6, 0.75, goldMat, 50.8, 3.8, -96.5, true);
    this._box(12.8, 1.2, 1.1, new THREE.MeshStandardMaterial({ color: 0x5c221b, roughness: 0.65 }), 45, 7.2, -96.5, true);
    const gateSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.8),
      this._makeSignMat("JAIUU'S WORLD", 'HERITAGE QUARTER · MARKET · MONUMENTS')
    );
    gateSign.position.set(45, 7.2, -95.9);
    this.group.add(gateSign);
    const gateSignB = gateSign.clone();
    gateSignB.rotation.y = Math.PI;
    gateSignB.position.z = -97.1;
    this.group.add(gateSignB);

    // 7. Consistent Heritage Streetlamps lining all avenues
    for (const az of [southBlvdZ, centralAveZ, northBlvdZ]) {
      for (let x = -94; x <= 96; x += 24) {
        if (Math.abs(x - 45) < 6 && az === southBlvdZ) continue;
        this._box(0.18, 4.6, 0.18, darkIron, x, 2.3, az + 6.9, true);
        this._box(0.55, 0.42, 0.55, lampMat, x, 4.7, az + 6.9);
      }
    }
  }

  _loadTemplate(id, { preferLod2 = true, priority = 2 } = {}) {
    const meta = ASIA_MODEL_MAP[id];
    if (!meta) return Promise.reject(new Error(`Unknown model id: ${id}`));
    const useLod2 = Boolean(preferLod2 && meta.lod2Url);
    const cacheKey = `${id}::${useLod2 ? 'lod2' : 'base'}`;

    if (this.cache.has(cacheKey)) return Promise.resolve(this.cache.get(cacheKey));
    if (this.failed.has(cacheKey)) return Promise.reject(new Error(`Skipped failed asset: ${id}`));
    if (this.inflight.has(cacheKey)) return this.inflight.get(cacheKey);

    const url = useLod2 ? meta.lod2Url : meta.baseUrl;
    const promise = this._enqueue(
      () =>
        new Promise((resolve, reject) => {
          this.loader.load(
            url,
            (gltf) => {
              const root = gltf.scene;
              this._prepMaterials(root, id);
              root.updateMatrixWorld(true);
              const box = new THREE.Box3().setFromObject(root);
              const size = box.getSize(new THREE.Vector3());
              const center = box.getCenter(new THREE.Vector3());
              const tpl = {
                root,
                animations: gltf.animations || [],
                box,
                size,
                center,
                meta,
              };
              this.cache.set(cacheKey, tpl);
              resolve(tpl);
            },
            undefined,
            (err) => {
              this.failed.add(cacheKey);
              reject(err);
            }
          );
        }),
      priority
    ).finally(() => this.inflight.delete(cacheKey));

    this.inflight.set(cacheKey, promise);
    return promise;
  }

  async _createInstance(id, opts = {}) {
    const {
      targetHeight = null,
      maxSpan = null,
      scale = null,
      preferLod2 = this.preferLod2,
      priority = 2,
    } = opts;
    const tpl = await this._loadTemplate(id, { preferLod2, priority });
    const clone = tpl.meta.animated ? skeletonClone(tpl.root) : tpl.root.clone(true);

    const holder = new THREE.Group();
    const rawH = Math.max(0.01, tpl.size.y);
    const rawSpan = Math.max(0.01, Math.max(tpl.size.x, tpl.size.z));
    let sc = scale != null ? scale : targetHeight != null ? targetHeight / rawH : 1;
    if (maxSpan != null && rawSpan * sc > maxSpan) {
      sc = maxSpan / rawSpan;
    }

    clone.position.x = -tpl.center.x;
    clone.position.z = -tpl.center.z;
    clone.position.y = -tpl.box.min.y;
    holder.add(clone);
    holder.scale.setScalar(sc);

    const scaledSize = tpl.size.clone().multiplyScalar(sc);
    let mixer = null;
    const actions = {};
    if (tpl.animations.length > 0) {
      mixer = new THREE.AnimationMixer(clone);
      tpl.animations.forEach((clip) => {
        actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
      });
      this.mixers.push(mixer);
    }

    return { holder, scaledSize, mixer, actions, meta: tpl.meta };
  }

  _pickClip(actions, preferred = ['idle', 'talk', 'walk']) {
    const keys = Object.keys(actions);
    if (keys.length === 0) return null;
    for (const p of preferred) {
      const k = keys.find((name) => name.includes(p));
      if (k) return actions[k];
    }
    return actions[keys[0]];
  }

  _registerCollider(x, z, yaw, size, tag = 'asia') {
    if (!this.v?.colliders) return;
    const c = Math.abs(Math.cos(yaw));
    const s = Math.abs(Math.sin(yaw));
    const wx = size.x * c + size.z * s;
    const wz = size.x * s + size.z * c;
    const pad = 0.25;
    const col = {
      x0: x - wx * 0.5 + pad,
      x1: x + wx * 0.5 - pad,
      z0: z - wz * 0.5 + pad,
      z1: z + wz * 0.5 - pad,
      y0: 0,
      y1: Math.max(2.6, size.y),
      blockCam: size.y >= 3.0,
      tag: `asia_${tag}`,
    };
    this.v.colliders.push(col);
    this.addedColliders.push(col);
  }

  startVillageIntegration() {
    this._buildCityGridInfrastructure();
    this._scheduleNpcReplacements();
    this._scheduleNusantaraCity();
    this._emitStatus(true);
  }

  _scheduleNpcReplacements() {
    const life = this.v.life || this.v.townLife;
    if (!life) return;

    const keeperModels = [
      'characters/javanese_woman',
      'characters/minang_woman',
      'characters/shopkeeper',
      'characters/balinese_woman',
      'characters/simalungun_woman',
      'characters/civil_servant_woman',
    ];
    const walkerModels = [
      'characters/javanese_man',
      'characters/melayu_man',
      'characters/balinese_man',
      'characters/ojol_rider',
      'characters/villager_woman',
    ];

    (life.shopkeepers || []).forEach((k, i) => {
      const id = keeperModels[i % keeperModels.length];
      this._createInstance(id, { targetHeight: 1.66, preferLod2: false, priority: 0 })
        .then(({ holder, mixer, actions }) => {
          if (this.disposed || !k.rig?.root) return;
          holder.position.copy(k.rig.root.position);
          holder.rotation.y = k.rig.root.rotation.y;
          k.rig.root.visible = false;
          this.group.add(holder);
          const clip = this._pickClip(actions, ['idle', 'talk', 'stand']);
          if (clip) clip.play();
          this.npcReplacements.push({ origRig: k.rig, glbRoot: holder, mixer, actions, mode: 'keeper' });
          this.loadedWorldCount++;
          this.districtCounts.Characters = (this.districtCounts.Characters || 0) + 1;
          this._emitStatus();
        })
        .catch(() => {});
    });

    (life.walkers || []).forEach((w, i) => {
      const id = walkerModels[i % walkerModels.length];
      this._createInstance(id, { targetHeight: 1.66, preferLod2: false, priority: 0 })
        .then(({ holder, mixer, actions }) => {
          if (this.disposed || !w.rig?.root) return;
          holder.position.copy(w.rig.root.position);
          holder.rotation.y = w.rig.root.rotation.y;
          w.rig.root.visible = false;
          this.group.add(holder);
          const clip = this._pickClip(actions, ['walk', 'idle']);
          if (clip) clip.play();
          this.npcReplacements.push({ origRig: w.rig, glbRoot: holder, mixer, actions, mode: 'walker' });
          this.loadedWorldCount++;
          this.districtCounts.Characters = (this.districtCounts.Characters || 0) + 1;
          this._emitStatus();
        })
        .catch(() => {});
    });
  }

  /**
   * Redesigned gridded City 2 placement — ALL 12 landmarks, 34 buildings, 16 vehicles,
   * 8 gamelan instruments, 3 market props, remaining 12 unique citizens, countryside
   * rice terraces, distant volcano, and Station Approach luggage!
   */
  _scheduleNusantaraCity() {
    const placements = [
      // ==================== BLOCK SW: HERITAGE SHOPHOUSE & COLONIAL QUARTER ====================
      // Continuous tight shophouse terrace row flush along South Gateway Blvd sidewalk
      { d: 'Shophouse', p: 0, id: 'buildings/shophouse', x: -70.0, z: -115.5, yaw: 0, scale: 0.92, col: true },
      { d: 'Shophouse', p: 0, id: 'buildings/shophouse', x: -65.4, z: -115.5, yaw: 0, scale: 0.92, col: true },
      { d: 'Shophouse', p: 0, id: 'buildings/shophouse', x: -60.8, z: -115.5, yaw: 0, scale: 0.92, col: true },
      { d: 'Shophouse', p: 0, id: 'buildings/shophouse', x: -56.2, z: -115.5, yaw: 0, scale: 0.92, col: true },
      { d: 'Shophouse', p: 0, id: 'buildings/shophouse', x: -51.6, z: -115.5, yaw: 0, scale: 0.92, col: true },
      { d: 'Colonial', p: 1, id: 'buildings/colonial_corner_building', x: -45.5, z: -116.5, yaw: 0, targetHeight: 11, maxSpan: 13, col: true },
      { d: 'Colonial', p: 1, id: 'buildings/colonial_house', x: -66.0, z: -131.0, yaw: Math.PI / 2, targetHeight: 7.5, maxSpan: 12, col: true },
      { d: 'Colonial', p: 1, id: 'buildings/colonial_long_block', x: -58.0, z: -140.0, yaw: Math.PI, targetHeight: 8.5, maxSpan: 18, col: true },
      { d: 'Colonial', p: 1, id: 'buildings/old_trading_house', x: -45.5, z: -132.0, yaw: -Math.PI / 2, targetHeight: 8.0, maxSpan: 11, col: true },
      { d: 'Colonial', p: 2, id: 'buildings/ottoman_house', x: -70.0, z: -140.0, yaw: Math.PI / 2, targetHeight: 7.5, maxSpan: 9, col: true },
      { d: 'Colonial', p: 2, id: 'buildings/kerala_gatehouse', x: -44.0, z: -142.0, yaw: Math.PI, targetHeight: 7.2, maxSpan: 9, col: false },
      { d: 'Landmarks', p: 1, id: 'landmarks/marba_building', x: -96.0, z: -120.0, yaw: Math.PI / 2, targetHeight: 13, maxSpan: 16, col: true },
      { d: 'Landmarks', p: 1, id: 'landmarks/spiegel_building', x: -96.0, z: -138.0, yaw: Math.PI / 2, targetHeight: 12, maxSpan: 16, col: true },

      // ==================== BLOCK SC: SPLIT GATE PLAZA & RETAIL PROMENADE ====================
      { d: 'Plaza', p: 0, id: 'buildings/split_gate', x: 8.0, z: -115.0, yaw: 0, scale: 0.95, col: false },
      { d: 'Plaza', p: 0, id: 'buildings/coffee_shop_corner', x: -16.0, z: -118.0, yaw: 0, scale: 0.72, col: true },
      { d: 'Plaza', p: 0, id: 'buildings/coffee_shop_glass', x: -6.0, z: -120.0, yaw: 0, scale: 0.85, col: true },
      { d: 'Plaza', p: 1, id: 'buildings/coffee_kiosk', x: -19.5, z: -134.0, yaw: Math.PI / 2, scale: 0.95, col: true },
      { d: 'Plaza', p: 0, id: 'buildings/minimarket', x: 24.0, z: -118.0, yaw: 0, scale: 0.78, col: true },
      { d: 'Plaza', p: 0, id: 'buildings/bubble_tea_stand', x: 35.0, z: -118.0, yaw: 0, scale: 0.95, col: true },
      { d: 'Plaza', p: 1, id: 'buildings/warung', x: 32.0, z: -134.0, yaw: Math.PI, scale: 0.95, col: true },
      { d: 'Plaza', p: 1, id: 'buildings/bakso_stall_carved', x: 20.5, z: -134.5, yaw: Math.PI, scale: 1.0, col: true },
      { d: 'Plaza', p: 2, id: 'buildings/closed_kiosk', x: 40.0, z: -135.0, yaw: -Math.PI / 2, scale: 0.95, col: true },

      // ==================== BLOCK SE: TRANSIT TERMINAL, FUEL DEPOT & SKYLINE TOWERS ====================
      { d: 'Transit', p: 0, id: 'buildings/fuel_station', x: 74.0, z: -134.0, yaw: 0, scale: 0.9, col: true },
      { d: 'Transit', p: 1, id: 'buildings/guard_post', x: 61.5, z: -111.5, yaw: 0, scale: 0.92, col: true },
      { d: 'Transit', p: 1, id: 'buildings/guard_post', x: -92.0, z: -109.5, yaw: 0, scale: 0.92, col: true },
      // Bus Bays & Fleet inside Transit Terminal
      { d: 'Transit', p: 0, id: 'vehicles/city_bus', x: 66.5, z: -118.0, yaw: 0, scale: 0.88, col: true },
      { d: 'Transit', p: 0, id: 'vehicles/intercity_bus', x: 72.0, z: -118.0, yaw: 0, scale: 0.88, col: true },
      { d: 'Transit', p: 1, id: 'vehicles/angkot', x: 77.5, z: -118.0, yaw: 0, scale: 1.0, col: true },
      { d: 'Transit', p: 1, id: 'vehicles/pickup_truck', x: 82.5, z: -118.0, yaw: 0, scale: 1.0, col: true },
      { d: 'Transit', p: 1, id: 'vehicles/electric_suv', x: 66.5, z: -140.0, yaw: Math.PI, scale: 1.0, col: true },
      { d: 'Transit', p: 1, id: 'vehicles/luxury_mpv', x: 71.5, z: -140.0, yaw: Math.PI, scale: 1.0, col: true },
      { d: 'Transit', p: 2, id: 'vehicles/maxi_scooter_elegant', x: 82.0, z: -139.0, yaw: Math.PI, scale: 1.0 },
      { d: 'Transit', p: 2, id: 'vehicles/maxi_scooter_sport', x: 84.0, z: -139.0, yaw: Math.PI, scale: 1.0 },
      { d: 'Transit', p: 2, id: 'vehicles/underbone_motorcycle', x: 86.0, z: -139.0, yaw: Math.PI, scale: 1.0 },
      { d: 'Transit', p: 2, id: 'vehicles/downhill_bike', x: 87.6, z: -139.0, yaw: Math.PI, scale: 1.0 },
      // East Skyline Towers framing Transit District (outside main streets!)
      { d: 'Landmarks', p: 1, id: 'buildings/tower_fins', x: 105.0, z: -120.0, yaw: -Math.PI / 2, targetHeight: 34, maxSpan: 14, col: true },
      { d: 'Landmarks', p: 1, id: 'buildings/tower_glass', x: 105.0, z: -138.0, yaw: -Math.PI / 2, targetHeight: 40, maxSpan: 14, col: true },
      { d: 'Landmarks', p: 1, id: 'buildings/tower_ribbon', x: 105.0, z: -172.0, yaw: -Math.PI / 2, targetHeight: 36, maxSpan: 14, col: true },
      { d: 'Landmarks', p: 0, id: 'landmarks/kl_tower', x: 105.0, z: -194.0, yaw: 0, targetHeight: 48, maxSpan: 16, col: true },

      // ==================== BLOCK NW: CIVIC, RESIDENTIAL & RELIGIOUS QUARTER ====================
      { d: 'Civic', p: 1, id: 'buildings/apartment_block', x: -66.0, z: -168.0, yaw: 0, targetHeight: 16, maxSpan: 16, col: true },
      { d: 'Civic', p: 1, id: 'buildings/small_mosque', x: -46.0, z: -167.0, yaw: -Math.PI / 2, targetHeight: 11, maxSpan: 13, col: true },
      { d: 'Civic', p: 1, id: 'buildings/joglo', x: -64.0, z: -186.0, yaw: 0, targetHeight: 8.5, maxSpan: 13, col: true },
      { d: 'Civic', p: 2, id: 'buildings/cluster_house', x: -46.0, z: -186.0, yaw: Math.PI, targetHeight: 7.5, maxSpan: 10, col: true },
      { d: 'Civic', p: 2, id: 'buildings/cluster_gate', x: -55.0, z: -193.0, yaw: Math.PI, targetHeight: 6.5, maxSpan: 10, col: false },
      { d: 'Civic', p: 2, id: 'buildings/kampung_house', x: -96.0, z: -168.0, yaw: Math.PI / 2, targetHeight: 6.5, maxSpan: 10, col: true },
      // Poolside Resort Pocket
      { d: 'Civic', p: 2, id: 'buildings/pool_deck', x: -96.0, z: -186.0, yaw: Math.PI / 2, targetHeight: 4.5, maxSpan: 12 },
      { d: 'Civic', p: 2, id: 'buildings/pool_garden', x: -96.0, z: -196.0, yaw: Math.PI / 2, targetHeight: 4.5, maxSpan: 12 },
      { d: 'Civic', p: 2, id: 'buildings/pool_night', x: -96.0, z: -206.0, yaw: Math.PI / 2, targetHeight: 4.5, maxSpan: 12 },
      { d: 'Civic', p: 2, id: 'buildings/pool_patio', x: -96.0, z: -216.0, yaw: Math.PI / 2, targetHeight: 4.5, maxSpan: 12 },
      // Major Civic Landmarks framing West edge
      { d: 'Landmarks', p: 0, id: 'landmarks/blenduk_church', x: -96.0, z: -156.0, yaw: Math.PI / 2, targetHeight: 16, maxSpan: 16, col: true },
      { d: 'Landmarks', p: 0, id: 'landmarks/lawang_sewu', x: -56.0, z: -216.0, yaw: 0, targetHeight: 15, maxSpan: 24, col: true },
      { d: 'Landmarks', p: 0, id: 'landmarks/gedung_sate', x: -24.0, z: -218.0, yaw: 0, targetHeight: 18, maxSpan: 22, col: true },

      // ==================== BLOCK NC: ROYAL ALUN-ALUN & MONUMENTS SQUARE ====================
      { d: 'Landmarks', p: 0, id: 'landmarks/monas', x: 8.0, z: -177.0, yaw: 0, targetHeight: 34, maxSpan: 16, col: true },
      { d: 'Landmarks', p: 0, id: 'landmarks/borobudur', x: 30.0, z: -177.0, yaw: 0, targetHeight: 14, maxSpan: 20, col: true },
      { d: 'Landmarks', p: 1, id: 'landmarks/borobudur_stupa', x: 24.0, z: -164.0, yaw: 0, targetHeight: 4.5, maxSpan: 5, col: true },
      { d: 'Landmarks', p: 1, id: 'landmarks/borobudur_stupa_open', x: 36.0, z: -164.0, yaw: 0, targetHeight: 4.5, maxSpan: 5, col: true },
      { d: 'Landmarks', p: 1, id: 'landmarks/gbk_stadium', x: 46.0, z: -222.0, yaw: 0, targetHeight: 16, maxSpan: 34, col: true },
      { d: 'Landmarks', p: 1, id: 'landmarks/ampera_bridge', x: -14.0, z: -177.0, yaw: Math.PI / 2, targetHeight: 11, maxSpan: 22, col: false },
      { d: 'Transit', p: 2, id: 'vehicles/motor_yacht', x: -14.0, z: -172.0, yaw: Math.PI / 2, targetHeight: 3.5, maxSpan: 7 },

      // ==================== BLOCK NE: PASAR MARKET & 8-PIECE GAMELAN CULTURAL PLAZA ====================
      { d: 'Market', p: 0, id: 'buildings/market_stall', x: 64.0, z: -166.0, yaw: 0, scale: 1.0, col: true },
      { d: 'Market', p: 0, id: 'buildings/market_stall', x: 69.0, z: -166.0, yaw: 0, scale: 1.0, col: true },
      { d: 'Market', p: 0, id: 'buildings/market_stall', x: 74.0, z: -166.0, yaw: 0, scale: 1.0, col: true },
      { d: 'Market', p: 1, id: 'buildings/pecel_lele_tent', x: 81.5, z: -166.0, yaw: 0, scale: 0.9, col: false },
      { d: 'Market', p: 2, id: 'street/pecel_lele_banner', x: 81.5, z: -162.5, yaw: 0, scale: 0.85 },
      { d: 'Market', p: 2, id: 'market/market_umbrella', x: 65.5, z: -173.0, yaw: 0.2, scale: 1.0 },
      { d: 'Market', p: 2, id: 'market/market_umbrella', x: 72.5, z: -173.0, yaw: 0.6, scale: 1.0 },
      { d: 'Market', p: 2, id: 'market/wooden_crate', x: 63.5, z: -172.5, yaw: 0.4, scale: 1.0 },
      { d: 'Market', p: 2, id: 'market/goods_sack', x: 67.5, z: -172.5, yaw: 0.1, scale: 1.0 },
      { d: 'Market', p: 2, id: 'furniture/wooden_table', x: 69.0, z: -174.5, yaw: 0, scale: 1.0 },
      { d: 'Market', p: 2, id: 'furniture/wooden_chair', x: 69.0, z: -175.6, yaw: 0, scale: 1.0 },
      { d: 'Market', p: 2, id: 'furniture/plastic_chair', x: 67.9, z: -174.5, yaw: 1.4, scale: 1.0 },
      { d: 'Market', p: 2, id: 'furniture/plastic_chair', x: 70.1, z: -174.5, yaw: -1.4, scale: 1.0 },
      { d: 'Market', p: 2, id: 'furniture/plastic_stool', x: 73.0, z: -174.5, yaw: 0.2, scale: 1.0 },
      { d: 'Market', p: 2, id: 'products/store_shelf', x: 62.2, z: -176.5, yaw: Math.PI / 2, scale: 0.9 },
      { d: 'Market', p: 2, id: 'products/gas_cylinder', x: 82.0, z: -174.0, yaw: 0, scale: 1.0 },
      { d: 'Market', p: 2, id: 'products/water_gallon', x: 83.2, z: -174.0, yaw: 0, scale: 1.0 },
      // Traditional Market Carts & Carriages
      { d: 'Market', p: 1, id: 'vehicles/bakso_cart', x: 65.0, z: -179.0, yaw: 0.2, scale: 1.0 },
      { d: 'Market', p: 1, id: 'vehicles/bakso_cart_aluminium', x: 69.0, z: -179.0, yaw: 0, scale: 1.0 },
      { d: 'Market', p: 1, id: 'vehicles/bakso_cart_printed', x: 73.0, z: -179.0, yaw: -0.15, scale: 1.0 },
      { d: 'Market', p: 1, id: 'vehicles/becak', x: 80.5, z: -178.5, yaw: -Math.PI / 2, scale: 1.0 },
      { d: 'Market', p: 2, id: 'vehicles/delman', x: 84.0, z: -182.0, yaw: -Math.PI / 2, scale: 1.0 },
      // ALL 8 Gamelan Instruments neatly arranged on the raised teak Cultural Stage (y=0 base shifted)
      { d: 'Gamelan', p: 0, id: 'instruments/gamelan_set', x: 74.0, z: -186.5, yaw: 0, scale: 0.78 },
      { d: 'Gamelan', p: 0, id: 'instruments/gong', x: 70.0, z: -188.0, yaw: 0.35, scale: 0.85 },
      { d: 'Gamelan', p: 1, id: 'instruments/bonang', x: 71.5, z: -185.0, yaw: 0, scale: 0.88 },
      { d: 'Gamelan', p: 1, id: 'instruments/gambang', x: 73.2, z: -185.0, yaw: 0, scale: 0.88 },
      { d: 'Gamelan', p: 1, id: 'instruments/gender', x: 75.0, z: -185.0, yaw: 0, scale: 0.88 },
      { d: 'Gamelan', p: 1, id: 'instruments/kendang', x: 76.8, z: -185.0, yaw: 0, scale: 0.88 },
      { d: 'Gamelan', p: 1, id: 'instruments/kenong', x: 78.2, z: -186.6, yaw: -0.2, scale: 0.88 },
      { d: 'Gamelan', p: 1, id: 'instruments/saron', x: 76.8, z: -188.0, yaw: 0, scale: 0.88 },

      // ==================== STREET INFRASTRUCTURE ====================
      { d: 'Infrastructure', p: 1, id: 'street/traffic_light', x: -28.0, z: -108.5, yaw: 0, scale: 0.85 },
      { d: 'Infrastructure', p: 1, id: 'street/traffic_light', x: 15.0, z: -108.5, yaw: Math.PI, scale: 0.85 },
      { d: 'Infrastructure', p: 1, id: 'street/traffic_light', x: 48.0, z: -146.0, yaw: 0, scale: 0.85 },
      { d: 'Infrastructure', p: 1, id: 'street/traffic_light', x: -76.0, z: -146.0, yaw: Math.PI, scale: 0.85 },
      { d: 'Infrastructure', p: 2, id: 'street/utility_pole', x: -58.0, z: -109.2, yaw: 0, scale: 0.85 },
      { d: 'Infrastructure', p: 2, id: 'street/utility_pole', x: -16.0, z: -145.2, yaw: 0, scale: 0.85 },
      { d: 'Infrastructure', p: 2, id: 'street/utility_pole', x: 30.0, z: -145.2, yaw: 0, scale: 0.85 },
      { d: 'Infrastructure', p: 2, id: 'street/pedestrian_bridge', x: 8.0, z: -146.0, yaw: 0, scale: 0.85 },

      // ==================== NORTHERN RICE TERRACE & VOLCANO BACKDROP PARK ====================
      { d: 'Countryside', p: 2, id: 'nature/rice_terrace', x: -18.0, z: -234.0, yaw: 0, targetHeight: 6, maxSpan: 28 },
      { d: 'Countryside', p: 2, id: 'nature/paddy_field', x: 12.0, z: -234.0, yaw: 0, targetHeight: 2.2, maxSpan: 24 },
      { d: 'Countryside', p: 2, id: 'buildings/paddy_hut', x: 10.0, z: -222.0, yaw: 0, scale: 0.95 },
      { d: 'Countryside', p: 2, id: 'nature/pond', x: -74.0, z: -224.0, yaw: 0, targetHeight: 1.0, maxSpan: 14 },
      { d: 'Countryside', p: 3, id: 'nature/rice_growing', x: -2.0, z: -222.0, yaw: 0, scale: 1.3 },
      { d: 'Countryside', p: 3, id: 'nature/rice_plants', x: 3.0, z: -222.0, yaw: 0, scale: 1.3 },
      { d: 'Countryside', p: 3, id: 'nature/rice_seedlings', x: 16.0, z: -222.0, yaw: 0, scale: 1.3 },
      { d: 'Countryside', p: 3, id: 'nature/rice_sheaf', x: 20.0, z: -222.0, yaw: 0.4, scale: 1.2 },
      { d: 'Countryside', p: 2, id: 'nature/bamboo_clump', x: -120.0, z: -102.0, yaw: 0, scale: 1.3 },
      { d: 'Countryside', p: 2, id: 'nature/bamboo_clump', x: -124.0, z: -122.0, yaw: 0.7, scale: 1.35 },
      { d: 'Countryside', p: 2, id: 'nature/coconut_palm', x: -26.0, z: -162.0, yaw: 0.2, scale: 1.2 },
      { d: 'Countryside', p: 2, id: 'nature/coconut_palm', x: 44.0, z: -162.0, yaw: 1.1, scale: 1.2 },
      { d: 'Countryside', p: 2, id: 'nature/banana_plant', x: -8.0, z: -214.0, yaw: 0.5, scale: 1.2 },
      { d: 'Countryside', p: 2, id: 'nature/mango_tree', x: -38.0, z: -214.0, yaw: 0.8, scale: 1.2 },
      { d: 'Countryside', p: 2, id: 'nature/rain_tree', x: 42.0, z: -194.0, yaw: 0, scale: 1.15 },
      { d: 'Countryside', p: 2, id: 'nature/rain_tree', x: -24.0, z: -194.0, yaw: 1.2, scale: 1.15 },
      { d: 'Countryside', p: 3, id: 'nature/boulders', x: -118.0, z: -132.0, yaw: 0.3, scale: 1.0 },
      { d: 'Countryside', p: 3, id: 'nature/grass_clump', x: -116.0, z: -106.0, yaw: 0, scale: 1.2 },
      { d: 'Countryside', p: 3, id: 'nature/volcano', x: 8.0, z: -322.0, yaw: 0, targetHeight: 98, maxSpan: 220 },

      // ==================== EAST MARIGOLD GRAND STATION LUGGAGE & OFFICE ====================
      { d: 'StationApproach', p: 2, id: 'gear/suitcase_doors', x: 134.6, z: 5.8, yaw: 0.2, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/suitcase_horizon', x: 135.4, z: 6.2, yaw: -0.4, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/suitcase_river', x: 134.2, z: 6.8, yaw: 0.7, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/suitcase_anyaman', x: 133.4, z: 5.9, yaw: 0.5, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/suitcase_lurik', x: 133.0, z: 6.9, yaw: -0.3, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/suitcase_terrace', x: 132.4, z: 6.1, yaw: 0.1, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/leather_weekender', x: 134.8, z: -5.6, yaw: -0.2, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/golf_bag', x: 134.2, z: -6.4, yaw: 0.1, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/delivery_bag', x: 118.4, z: 18.2, yaw: 0.3, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'gear/ojol_helmet', x: 118.8, z: 18.8, yaw: 0.5, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'interiors/water_dispenser', x: 131.6, z: 2.2, yaw: Math.PI / 2, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'interiors/potted_plant', x: 131.6, z: 4.0, yaw: 0, scale: 1.0 },
      { d: 'StationApproach', p: 2, id: 'furniture/office_desk', x: 131.2, z: -2.0, yaw: Math.PI / 2, scale: 0.9 },
      { d: 'StationApproach', p: 2, id: 'furniture/office_chair', x: 130.6, z: -2.0, yaw: Math.PI / 2, scale: 0.9 },
      { d: 'StationApproach', p: 2, id: 'interiors/desktop_computer', x: 131.2, z: -2.0, yaw: Math.PI / 2, scale: 0.85 },

      // ==================== REMAINING 12 UNIQUE ANIMATED CITIZENS ====================
      { d: 'Characters', p: 1, id: 'characters/pilot', x: 136.4, z: 4.0, yaw: -Math.PI / 2, targetHeight: 1.72, anim: 'idle' },
      { d: 'Characters', p: 1, id: 'characters/civil_servant_man', x: 135.0, z: -1.0, yaw: -Math.PI / 2, targetHeight: 1.68, anim: 'talk' },
      { d: 'Characters', p: 1, id: 'characters/tax_officer', x: 135.0, z: -7.5, yaw: -Math.PI / 2, targetHeight: 1.68, anim: 'idle' },
      { d: 'Characters', p: 1, id: 'characters/police_officer', x: 42.5, z: -96.0, yaw: 0, targetHeight: 1.72, anim: 'idle' },
      { d: 'Characters', p: 1, id: 'characters/soldier', x: 60.0, z: -110.0, yaw: -0.5, targetHeight: 1.72, anim: 'idle' },
      { d: 'Characters', p: 2, id: 'characters/doctor', x: -46.0, z: -159.0, yaw: 0, targetHeight: 1.68, anim: 'idle' },
      { d: 'Characters', p: 2, id: 'characters/farmer', x: 8.0, z: -219.0, yaw: 0.4, targetHeight: 1.66, anim: 'idle' },
      { d: 'Characters', p: 2, id: 'characters/villager_man', x: -16.0, z: -124.0, yaw: 0.8, targetHeight: 1.67, anim: 'talk' },
      { d: 'Characters', p: 2, id: 'characters/batak_toba_man', x: 8.0, z: -164.0, yaw: 0.2, targetHeight: 1.68, anim: 'idle' },
      { d: 'Characters', p: 2, id: 'characters/batak_toba_woman', x: 9.4, z: -164.0, yaw: -0.4, targetHeight: 1.62, anim: 'talk' },
      { d: 'Characters', p: 2, id: 'characters/minang_man', x: 73.0, z: -170.0, yaw: -1.0, targetHeight: 1.67, anim: 'idle' },
      { d: 'Characters', p: 2, id: 'characters/simalungun_man', x: 74.8, z: -170.2, yaw: -1.4, targetHeight: 1.68, anim: 'talk' },
    ];

    const filteredPlacements = placements.filter((p) => {
      const isTree =
        p.id.includes('palm') ||
        p.id.includes('tree') ||
        p.id.includes('bamboo') ||
        p.id.includes('banana');
      if (isTree && !isClearForTree(p.x, p.z, 1.0)) return false;
      return true;
    });

    this.plannedWorldCount += filteredPlacements.length;
    filteredPlacements.forEach((p) => {
      const isChar = p.id.startsWith('characters/');
      const baseY = p.d === 'Gamelan' ? 0.45 : 0;
      this._createInstance(p.id, {
        scale: p.scale ?? null,
        targetHeight: p.targetHeight ?? null,
        maxSpan: p.maxSpan ?? null,
        preferLod2: !isChar,
        priority: p.p ?? 2,
      })
        .then(({ holder, scaledSize, actions }) => {
          if (this.disposed) return;
          holder.position.set(p.x, baseY, p.z);
          holder.rotation.y = p.yaw || 0;
          this.group.add(holder);

          if (isChar && actions) {
            const clip = this._pickClip(actions, [p.anim || 'idle', 'talk', 'walk']);
            if (clip) clip.play();
          }

          if (p.col) {
            this._registerCollider(p.x, p.z, p.yaw || 0, scaledSize, p.id.split('/')[1]);
          }

          this.loadedWorldCount++;
          this.districtCounts[p.d] = (this.districtCounts[p.d] || 0) + 1;
          this._emitStatus();
        })
        .catch(() => {
          // Graceful non-blocking skip if an asset cannot be reached
        });
    });
  }

  /** Preserved helper API so existing callers remain intact. */
  async spawnModelNearPlayer(id, x, z, yaw = 0) {
    const meta = ASIA_MODEL_MAP[id];
    if (!meta) throw new Error('Model not found');
    const targetH =
      meta.cat === 'landmarks'
        ? 14
        : meta.cat === 'buildings'
        ? 6.5
        : meta.cat === 'vehicles'
        ? 1.9
        : meta.cat === 'characters'
        ? 1.66
        : 2.0;
    const { holder, mixer, actions } = await this._createInstance(id, {
      targetHeight: targetH,
      maxSpan: meta.cat === 'landmarks' ? 20 : 12,
      preferLod2: this.preferLod2 && !meta.animated,
      priority: 0,
    });
    holder.position.set(x, 0, z);
    holder.rotation.y = yaw;
    this.spawnsGroup.add(holder);
    if (mixer) {
      const clip = this._pickClip(actions, ['idle', 'talk', 'walk']);
      if (clip) clip.play();
    }
    this.customSpawns.push({ id, title: meta.title, root: holder, mixer });
    this._emitStatus(true);
    return meta;
  }

  removeLastSpawn() {
    const last = this.customSpawns.pop();
    if (!last) return null;
    this.spawnsGroup.remove(last.root);
    this._disposeObject(last.root);
    if (last.mixer) {
      const idx = this.mixers.indexOf(last.mixer);
      if (idx >= 0) this.mixers.splice(idx, 1);
    }
    this._emitStatus(true);
    return last;
  }

  clearSpawns() {
    while (this.customSpawns.length > 0) this.removeLastSpawn();
  }

  _disposeObject(root) {
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose?.());
      }
    });
  }

  update(dt) {
    if (this._statusTimer > 0) this._statusTimer = Math.max(0, this._statusTimer - dt);
    for (let i = 0; i < this.npcReplacements.length; i++) {
      const r = this.npcReplacements[i];
      if (!r.origRig?.root) continue;
      r.glbRoot.position.copy(r.origRig.root.position);
      r.glbRoot.rotation.y = r.origRig.root.rotation.y;
    }
    for (let i = 0; i < this.mixers.length; i++) {
      this.mixers[i].update(dt);
    }
  }

  dispose() {
    this.disposed = true;
    this.clearSpawns();
    if (this.v?.colliders && this.addedColliders.length > 0) {
      const rem = new Set(this.addedColliders);
      this.v.colliders = this.v.colliders.filter((c) => !rem.has(c));
    }
    this._disposeObject(this.group);
    this.cache.clear();
    this.queue.length = 0;
  }
}
