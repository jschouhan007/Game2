import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { LITTLE_TOKYO_MAP, LITTLE_TOKYO_TOTAL } from './littleTokyoCatalog.js';

/**
 * CITY 3: LITTLE TOKYO (Japanese Suburban City)
 * Built on the exact native 4m modular grid of the Polyfork "Little Tokyo" kit
 * (japanese-suburban-city-street-baa482), integrating ALL 57 unique GLB assets
 * streamed directly from https://polyfork.dev/cdn/<slug>.glb (CORS enabled,
 * cached once per unique slug, zero local repository bloat).
 *
 * Footprint: x: -280 .. -136, z: -135 .. +65 (west of Marigold Village).
 * Crisp sunny spring daylight PBR — zero fog, zero bloom, drifting pink sakura petals.
 */

export const TOKYO_BOUNDS = {
  x0: -280,
  x1: -136,
  z0: -135,
  z1: 65,
  centerX: -208,
  centerZ: -35,
  mainStreetZ: 30,     // Aligns straight with Marigold's main street & Sakura Crossing Bridge!
  northAveZ: -54,      // Residential & Sento boulevard
  connectorZ: -112,    // Joins Sakura–Nusantara Connector Highway directly to City 2
  westStreetX: -256,
  shrineAxisX: -208,   // Aligned straight up to the Torii Gate & Shinto Shrine Hall
  eastCrossingX: -164, // Houses Little Tokyo Tram Stop #3
};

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
    this.sakuraPoints = null;
    this._petalVel = null;
    this._time = 0;

    // Ground base, paved streets, raised sidewalks, crosswalks, shrine hill & drifting sakura
    // render immediately at boot while the 57 Polyfork GLBs stream cleanly onto exact plots!
    this._buildProceduralBase();
    this._buildSignageAndLandmarks();
    this._buildSakuraPetals();
    this._schedulePolyforkAssets();
  }

  setMaxAnisotropy(n) {
    this.maxAniso = Math.max(1, Math.min(8, n || 4));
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

  _getPaletteForSlug(slug, variantIdx = 0) {
    // Authentic crisp sunny spring Japanese architectural palettes.
    // Remaps pale neutral/white GLB vertex colors into rich painted materials.
    const shophouseVariants = [
      { wall: 0xcf9b6e, roof: 0x354354, accent: 0x264166, trim: 0x5c3c24 }, // Warm cedar + slate-blue kawara + indigo noren
      { wall: 0xd8c3a3, roof: 0x2f353d, accent: 0x9e3229, trim: 0x45352b }, // Sand plaster + charcoal tile + crimson trim
      { wall: 0xb97b58, roof: 0x3d4a58, accent: 0x2d6856, trim: 0x4f3524 }, // Terracotta timber + slate + pine awning
      { wall: 0x8f9aa4, roof: 0x2b313a, accent: 0xb9682e, trim: 0x3d3832 }, // Blue-grey machiya + charred wood + amber
      { wall: 0xe3d2b5, roof: 0x4a3b34, accent: 0x365b80, trim: 0x5e412c }, // Warm cream kura + bronze roof + navy
    ];
    if (
      slug.includes('shophouse') ||
      slug.includes('apartment-block') ||
      slug.includes('tiled-roof')
    ) {
      return shophouseVariants[variantIdx % shophouseVariants.length];
    }
    if (slug.includes('torii-gate')) {
      return { wall: 0xc83226, roof: 0x262b33, accent: 0xb8271d, trim: 0x3a3b3e, lacquer: true };
    }
    if (slug.includes('convenience-store')) {
      return { wall: 0xebe6db, roof: 0x2c6e4e, accent: 0xe8732a, trim: 0x255a8f, konbini: true };
    }
    if (slug.includes('bathhouse')) {
      return { wall: 0xb5865a, roof: 0x2f5f58, accent: 0x234263, trim: 0x4b3222 };
    }
    if (slug.includes('amusement-parlour')) {
      return { wall: 0xd9a85c, roof: 0x2d3a4b, accent: 0xc93b33, trim: 0x1f2833, glossy: true };
    }
    if (slug.includes('small-shrine-hall')) {
      return { wall: 0xb96c45, roof: 0x2d363f, accent: 0xc83226, trim: 0xd4a448 };
    }
    if (slug.includes('alley-bar-hut') || slug.includes('ramen-yatai-stall')) {
      return { wall: 0x8f5b38, roof: 0x343942, accent: 0xc43c2c, trim: 0x4a3120 };
    }
    if (slug.includes('cherry-blossom-tree')) {
      return { wall: 0xf49db7, roof: 0x4c3426, accent: 0xf8c3d3, trim: 0x3f2a1e, flora: true };
    }
    if (slug.includes('city-tram')) {
      return { wall: 0x2c6e52, roof: 0xdfd8c7, accent: 0xd8a238, trim: 0x2b333a, glossy: true };
    }
    if (slug.includes('city-taxi')) {
      return { wall: 0xe8a92b, roof: 0x262e35, accent: 0xc23428, trim: 0x22262b, glossy: true };
    }
    if (slug.includes('kei-van')) {
      return { wall: 0x6b90a8, roof: 0xdde0e2, accent: 0x39586e, trim: 0x2c3238, glossy: true };
    }
    if (slug.includes('vending-machine')) {
      return variantIdx % 2 === 0
        ? { wall: 0xc7362b, roof: 0xebe6db, accent: 0x2e6ba8, trim: 0x2c3036, glossy: true }
        : { wall: 0x2c6ea8, roof: 0xebe6db, accent: 0xd9a120, trim: 0x2c3036, glossy: true };
    }
    if (slug.includes('red-post-box')) {
      return { wall: 0xc82b24, roof: 0xb52019, accent: 0x2b2e33, trim: 0x383a3d, glossy: true };
    }
    if (slug.includes('wooden-bench')) {
      return { wall: 0x8f5b35, roof: 0x383c42, accent: 0x734625, trim: 0x2f3338 };
    }
    if (slug.includes('noren-curtain')) {
      return variantIdx % 2 === 0
        ? { wall: 0x234268, roof: 0x1b3350, accent: 0xebe3d0, trim: 0x4b3525 }
        : { wall: 0x9c2d25, roof: 0x7d211b, accent: 0xebe3d0, trim: 0x4b3525 };
    }
    if (slug.includes('paper-lantern')) {
      return { wall: 0xe84f3d, roof: 0x24262b, accent: 0xf4c56a, trim: 0x1e2024 };
    }
    if (slug.includes('fabric-awning')) {
      return { wall: variantIdx % 2 === 0 ? 0xc23c2c : 0x2d6856, roof: 0xeae1cf, accent: 0x2d3238, trim: 0x383c42 };
    }
    if (slug.includes('stone-lantern') || slug.includes('stone-fence') || slug.includes('guardian-lion')) {
      return { wall: 0xa4a298, roof: 0x7b7a72, accent: 0x8d8b80, trim: 0x62615b };
    }
    if (slug.includes('concrete-block-wall')) {
      return { wall: 0xb8b5aa, roof: 0x85847c, accent: 0x96938a, trim: 0x6d6c66 };
    }
    if (slug.includes('street-lamp') || slug.includes('traffic-signal') || slug.includes('guardrail')) {
      return { wall: 0x464e57, roof: 0x333940, accent: 0xd9a120, trim: 0x272b30, metal: true };
    }
    return null;
  }

  _colorizeVertexColors(geometry, pal) {
    const colAttr = geometry.attributes?.color;
    const posAttr = geometry.attributes?.position;
    if (!colAttr || !posAttr) return;

    const cWall = new THREE.Color(pal.wall);
    const cRoof = new THREE.Color(pal.roof);
    const cAccent = new THREE.Color(pal.accent);
    const cTrim = new THREE.Color(pal.trim);
    const tmp = new THREE.Color();

    geometry.computeBoundingBox();
    const bb = geometry.boundingBox;
    const h = Math.max(0.1, bb.max.y - bb.min.y);
    const arr = colAttr.array;
    const stride = colAttr.itemSize || 3;

    for (let i = 0; i < colAttr.count; i++) {
      const idx = i * stride;
      const r = arr[idx];
      const g = arr[idx + 1];
      const b = arr[idx + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0.001 ? (maxC - minC) / maxC : 0;
      const yNorm = (posAttr.getY(i) - bb.min.y) / h;

      // Preserve genuinely saturated vertex colors (existing signage/blossoms/bark/stripes)
      if (sat > 0.26) {
        if (pal.flora) {
          tmp.setRGB(r, g, b);
          tmp.multiplyScalar(0.96);
          arr[idx] = tmp.r;
          arr[idx + 1] = tmp.g;
          arr[idx + 2] = tmp.b;
        }
        continue;
      }

      if (pal.flora) {
        // Upper bright neutral foliage -> rich pink sakura blossoms, lower trunk -> dark warm bark
        const target = yNorm > 0.38 && luma > 0.35 ? cWall : cRoof;
        const shade = THREE.MathUtils.clamp(0.75 + luma * 0.4, 0.55, 1.15);
        arr[idx] = THREE.MathUtils.clamp(target.r * shade, 0, 1);
        arr[idx + 1] = THREE.MathUtils.clamp(target.g * shade, 0, 1);
        arr[idx + 2] = THREE.MathUtils.clamp(target.b * shade, 0, 1);
        continue;
      }

      if (pal.lacquer) {
        // Iconic vermilion torii: keep stone base dark charcoal, paint pillars & lintels rich vermilion
        const target = yNorm < 0.11 || luma < 0.16 ? cRoof : cWall;
        const shade = luma < 0.16 ? 0.72 + luma : THREE.MathUtils.clamp(0.86 + luma * 0.22, 0.75, 1.08);
        arr[idx] = THREE.MathUtils.clamp(target.r * shade, 0, 1);
        arr[idx + 1] = THREE.MathUtils.clamp(target.g * shade, 0, 1);
        arr[idx + 2] = THREE.MathUtils.clamp(target.b * shade, 0, 1);
        continue;
      }

      // General architectural vertex-color enrichment:
      // Pale white/neutral stucco -> warm painted wall; upper neutral -> rich tiled roof; dark -> crisp trim
      let target = cWall;
      if (luma < 0.22) {
        target = cTrim;
      } else if (yNorm > 0.76 && luma < 0.78) {
        target = cRoof;
      } else if (pal.konbini && yNorm > 0.42 && yNorm < 0.56) {
        target = cRoof;
      } else if (pal.konbini && yNorm > 0.56 && yNorm < 0.64) {
        target = cAccent;
      } else if (luma > 0.72 && yNorm < 0.34) {
        target = cWall;
      } else if (luma > 0.68) {
        // Gently blend existing brightness variation so corners keep crisp shading
        target = cWall;
      }

      const shade = THREE.MathUtils.clamp(0.72 + luma * 0.44, 0.52, 1.12);
      arr[idx] = THREE.MathUtils.clamp(target.r * shade, 0, 1);
      arr[idx + 1] = THREE.MathUtils.clamp(target.g * shade, 0, 1);
      arr[idx + 2] = THREE.MathUtils.clamp(target.b * shade, 0, 1);
    }
    colAttr.needsUpdate = true;
  }

  _applyPaintedPbrVariant(obj, slug, variantIdx = 0) {
    const pal = this._getPaletteForSlug(slug, variantIdx);
    obj.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;

      const hasVCol = Boolean(child.geometry?.attributes?.color);
      // Clone geometry only when remapping vertex colors per variant so cached templates stay clean
      if (hasVCol && pal) {
        child.geometry = child.geometry.clone();
        this._colorizeVertexColors(child.geometry, pal);
      }

      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const nextMats = mats.map((orig) => {
        if (!orig) return orig;
        const m = orig.clone();
        if (m.map) {
          m.map.colorSpace = THREE.SRGBColorSpace;
          m.map.anisotropy = this.maxAniso;
          m.map.needsUpdate = true;
        }
        // CRITICAL: enable vertexColors for Polyfork GLBs which store all colors in COLOR_0!
        if (hasVCol) {
          m.vertexColors = true;
          if (!m.map && m.color) {
            m.color.setHex(0xffffff);
          }
        } else if (pal && !m.map && !m.transparent) {
          m.color.setHex(pal.wall);
        }

        const isGlass = Boolean(m.transparent || (m.opacity !== undefined && m.opacity < 0.88));
        if (isGlass) {
          m.color.setHex(0x8ecae2);
          m.roughness = 0.14;
          m.metalness = 0.35;
          m.opacity = Math.max(0.42, Math.min(0.68, m.opacity ?? 0.52));
          m.transparent = true;
        } else if (pal?.lacquer) {
          m.roughness = 0.42;
          m.metalness = 0.12;
        } else if (pal?.glossy) {
          m.roughness = 0.36;
          m.metalness = 0.22;
        } else if (pal?.metal) {
          m.roughness = 0.38;
          m.metalness = 0.68;
        } else if (pal?.flora) {
          m.roughness = 0.84;
          m.metalness = 0.0;
        } else {
          // Crisp matte painted plaster / timber / kawara roof tile contrast
          m.roughness = THREE.MathUtils.clamp(m.roughness ?? 0.78, 0.52, 0.88);
          m.metalness = THREE.MathUtils.clamp(m.metalness ?? 0.06, 0.0, 0.18);
        }

        if (m.emissive && m.emissiveIntensity > 0.25) {
          m.emissiveIntensity = 0.14;
        }
        m.needsUpdate = true;
        return m;
      });
      child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
    });
  }

  _prepMaterials(obj) {
    obj.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      const hasVCol = Boolean(child.geometry?.attributes?.color);
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        if (m.map) {
          m.map.colorSpace = THREE.SRGBColorSpace;
          m.map.anisotropy = this.maxAniso;
          m.map.needsUpdate = true;
        }
        if (hasVCol) {
          m.vertexColors = true;
        }
        if (m.emissive && m.emissiveIntensity > 0.28) {
          m.emissiveIntensity = 0.16;
        }
      });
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
              this._prepMaterials(root);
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

  _box(w, h, d, mat, x, y, z, shadow = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = shadow;
    this.group.add(m);
    return m;
  }

  _makeRoadStripeMat() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4e545c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      const g = 70 + Math.floor(Math.random() * 24);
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

  _makeSidewalkMat() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d3d5d1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#aeb3ad';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    // Tactile yellow guide strip hint in subtle shade
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 1);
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
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 74);
    ctx.fillStyle = '#f6c7c1';
    ctx.font = '600 24px sans-serif';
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

    // Soft spring moss-green city turf base framing sidewalks & shrine park
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x7ea66b, roughness: 0.96, metalness: 0.0 });
    this._box(W + 12, 0.14, D + 12, grassMat, cx, -0.09, cz);

    const asphaltMat = this._makeRoadStripeMat();
    const walkMat = this._makeSidewalkMat();
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.8 });
    const alleyMat = new THREE.MeshStandardMaterial({ color: 0xbec0ba, roughness: 0.92 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x9aa09a, roughness: 0.85 });
    const gravelMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c3, roughness: 0.96 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9d9c95, roughness: 0.88 });

    // 1. East-West Avenues (Sakura Dori z=30, Tori Ave z=-54, Connector St z=-112)
    for (const az of [mainStreetZ, northAveZ, connectorZ]) {
      const roadW = az === mainStreetZ ? 12 : 10;
      this._box(W + 2, 0.06, roadW, asphaltMat, cx, -0.015, az);
      this._box(W + 2, 0.14, 3.2, walkMat, cx, 0.02, az - roadW * 0.5 - 1.6);
      this._box(W + 2, 0.14, 3.2, walkMat, cx, 0.02, az + roadW * 0.5 + 1.6);
      // Dashed center road divider
      for (let x = x0 + 6; x < x1 - 4; x += 8) {
        this._box(3.8, 0.015, 0.24, lineMat, x, 0.02, az);
      }
    }

    // 2. North-South Streets (West Alley x=-256, Shrine Axis x=-208, East Crossing x=-164)
    for (const sx of [westStreetX, shrineAxisX, eastCrossingX]) {
      const roadW = sx === eastCrossingX ? 11 : 9.5;
      this._box(roadW, 0.06, D - 18, asphaltMat, sx, -0.01, cz - 2);
      this._box(3.0, 0.14, D - 18, walkMat, sx - roadW * 0.5 - 1.5, 0.02, cz - 2);
      this._box(3.0, 0.14, D - 18, walkMat, sx + roadW * 0.5 + 1.5, 0.02, cz - 2);
      for (let z = z0 + 18; z < z1 - 12; z += 8) {
        this._box(0.24, 0.015, 3.8, lineMat, sx, 0.022, z);
      }
    }

    // 3. Crisp white zebra crosswalks at every major intersection
    for (const sx of [westStreetX, shrineAxisX, eastCrossingX]) {
      for (const az of [mainStreetZ, northAveZ, connectorZ]) {
        for (let k = -4; k <= 4; k += 1.6) {
          this._box(0.75, 0.018, 2.8, lineMat, sx + k, 0.024, az + 7.2);
          this._box(0.75, 0.018, 2.8, lineMat, sx + k, 0.024, az - 7.2);
          this._box(2.8, 0.018, 0.75, lineMat, sx + 7.4, 0.024, az + k);
          this._box(2.8, 0.018, 0.75, lineMat, sx - 7.4, 0.024, az + k);
        }
      }
    }

    // 4. Paved concrete plots for City Blocks (prevents grass showing between shops)
    // Main shopping street south frontage + Yatai Alley (z = 38..60)
    this._box(122, 0.12, 22, alleyMat, -210, 0.01, 49);
    // Mid-block commercial plaza between Sakura Dori and Tori Ave
    this._box(42, 0.12, 62, alleyMat, -232, 0.01, -12);
    this._box(34, 0.12, 62, alleyMat, -186, 0.01, -12);
    this._box(22, 0.12, 62, alleyMat, -148, 0.01, -12);
    // Curbs edging Yatai Alley
    this._box(122, 0.16, 0.35, curbMat, -210, 0.06, 38.2);

    // 5. Shinto Shrine Gravel Courtyard & Stone Approach Plaza (x: -236..-180, z: -102..-66)
    this._box(54, 0.16, 36, gravelMat, shrineAxisX, 0.03, -84);
    this._box(8.5, 0.2, 34, stoneMat, shrineAxisX, 0.06, -84);
    // Low stone terrace border
    this._box(55, 0.24, 0.8, curbMat, shrineAxisX, 0.08, -102);
    this._box(0.8, 0.24, 36, curbMat, shrineAxisX - 27, 0.08, -84);
    this._box(0.8, 0.24, 36, curbMat, shrineAxisX + 27, 0.08, -84);

    // 6. Quiet Zen Garden Pond beside the Shrine Precinct
    const pondMat = new THREE.MeshStandardMaterial({
      color: 0x3b8ea5,
      roughness: 0.14,
      metalness: 0.22,
    });
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.18, 28), pondMat);
    pond.position.set(-246, 0.04, -84);
    pond.receiveShadow = true;
    this.group.add(pond);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7.35, 0.45, 10, 32), curbMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-246, 0.12, -84);
    this.group.add(rim);

    // 7. Little Tokyo East Plaza Tram Walkway Banner (connects cleanly to Outer East Station at x=-124, z=12)
    const platMat = new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.82 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2c4a63, roughness: 0.55, metalness: 0.35 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc2933f, roughness: 0.35, metalness: 0.72 });
    this._box(12.5, 0.08, 4.2, platMat, -133, 0.02, 12, false);
    this._box(0.28, 3.6, 0.28, brassMat, -138, 1.8, 9.6, true);
    this._box(0.28, 3.6, 0.28, brassMat, -138, 1.8, 14.4, true);
    this._box(0.42, 0.3, 5.4, canopyMat, -138, 3.7, 12, true);
    const stopSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.25),
      this._makeSignCanvas('TO TRAM STATION →', 'OUTER LOOP · MARIGOLD · NUSANTARA')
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
    // East Entry Welcome Arch facing Sakura Crossing Bridge (-139, z=30)
    const vermilion = new THREE.MeshStandardMaterial({ color: 0xc23327, roughness: 0.48, metalness: 0.15 });
    const darkRoof = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.62, metalness: 0.28 });
    this._box(0.75, 7.6, 0.75, vermilion, -140, 3.8, 22.8, true);
    this._box(0.75, 7.6, 0.75, vermilion, -140, 3.8, 37.2, true);
    this._box(1.1, 0.9, 16.6, vermilion, -140, 7.2, 30, true);
    this._box(1.6, 0.6, 17.8, darkRoof, -140, 7.9, 30, true);
    this._addTrunkCollider(-140, 22.8, 0.48, 7.6, 'arch_pillar');
    this._addTrunkCollider(-140, 37.2, 0.48, 7.6, 'arch_pillar');

    const welcomeMat = this._makeSignCanvas('LITTLE TOKYO · さくら通り', 'SAKURA DORI · SHRINE · YATAI ALLEY');
    const sF = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.0), welcomeMat);
    sF.rotation.y = Math.PI / 2;
    sF.position.set(-139.4, 7.2, 30);
    this.group.add(sF);
    const sB = sF.clone();
    sB.rotation.y = -Math.PI / 2;
    sB.position.x = -140.6;
    this.group.add(sB);

    // Subtle hanging vermilion lanterns line across Yatai Alley (animated gentle sway)
    const cordMat = new THREE.MeshStandardMaterial({ color: 0x2b2824, roughness: 0.9 });
    const lanternMat = new THREE.MeshStandardMaterial({ color: 0xf4684f, roughness: 0.52 });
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

  _buildSakuraPetals() {
    const count = 420;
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
      size: 0.28,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.sakuraPoints = new THREE.Points(geo, mat);
    this.sakuraPoints.frustumCulled = false;
    this.group.add(this.sakuraPoints);
    this._petalVel = vel;
  }

  /**
   * Places ALL 57 unique Polyfork Little Tokyo GLB models cleanly onto the exact 4m grid,
   * each painted with rich authentic architectural colorways, grounded flush, and solid-collided.
   */
  _schedulePolyforkAssets() {
    const p = [];
    const add = (slug, x, z, yaw = 0, opts = {}) => p.push({ slug, x, z, yaw, ...opts });

    // ==================== 1. MODULAR 4m ROAD / PAVEMENT / ALLEY TILES ====================
    for (let x = -252; x <= -168; x += 8) {
      add('asphalt-road-tile-f6593c', x, 30, 0, { flushTop: true, pri: 1, col: false });
      add('pavement-tile-8a9740', x, 22, 0, { flushTop: true, pri: 2, col: false });
      add('pavement-tile-8a9740', x, 38, 0, { flushTop: true, pri: 2, col: false });
    }
    for (let x = -244; x <= -176; x += 8) {
      add('alley-concrete-tile-56117b', x, 48, 0, { flushTop: true, pri: 2, col: false });
    }
    // Heritage museum tram display spur tucked neatly inside East Park (never blocking Sakura Dori!)
    for (let z = 48; z <= 56; z += 4) {
      add('tram-track-tile-f3c69a', -144, z, Math.PI / 2, { flushTop: true, pri: 2, col: false });
    }

    // ==================== 2. MAIN SHOPPING AVENUE (SAKURA DORI — North & South blocks) ====================
    // North edge (facing south toward z=30, yaw=0) — varied painted colorways!
    add('corner-shophouse-ad15c2', -248, 17, 0, { col: true, pri: 0, v: 0 });
    add('two-storey-shophouse-183790', -240, 17, 0, { col: true, pri: 0, v: 1 });
    add('convenience-store-c30e1d', -232, 17, 0, { col: true, pri: 0, v: 0 });
    add('three-storey-shophouse-2f6378', -224, 17, 0, { col: true, pri: 0, v: 2 });
    add('wide-shophouse-089f20', -216, 17, 0, { col: true, pri: 0, v: 3 });

    add('amusement-parlour-7eb45f', -195, 17, 0, { col: true, pri: 0, v: 0 });
    add('two-storey-shophouse-183790', -187, 17, 0, { col: true, pri: 0, v: 4 });
    add('three-storey-shophouse-2f6378', -180, 17, 0, { col: true, pri: 0, v: 1 });
    add('corner-shophouse-ad15c2', -173, 17, Math.PI / 2, { col: true, pri: 0, v: 2 });

    // South side facing north toward z=30 (yaw=PI)
    add('wide-shophouse-089f20', -242, 42, Math.PI, { col: true, pri: 0, v: 0 });
    add('two-storey-shophouse-183790', -232, 42, Math.PI, { col: true, pri: 0, v: 2 });
    add('three-storey-shophouse-2f6378', -224, 42, Math.PI, { col: true, pri: 0, v: 4 });
    add('convenience-store-c30e1d', -194, 42, Math.PI, { col: true, pri: 0, v: 1 });
    add('two-storey-shophouse-183790', -184, 42, Math.PI, { col: true, pri: 0, v: 3 });
    add('corner-shophouse-ad15c2', -174, 42, Math.PI, { col: true, pri: 0, v: 1 });

    // East gateway flank (x = -149, cleanly clear of Sakura Crossing Bridge & Welcome Arch)
    add('two-storey-shophouse-183790', -149, 17, -Math.PI / 2, { col: true, pri: 0, v: 0 });
    add('three-storey-shophouse-2f6378', -149, 42, Math.PI, { col: true, pri: 0, v: 2 });

    // ==================== 3. COZY YATAI & IZAKAYA ALLEY (z = 47..56) ====================
    add('alley-bar-hut-3e41f8', -242, 54.5, Math.PI, { col: true, pri: 0, v: 0 });
    add('alley-bar-hut-3e41f8', -232, 54.5, Math.PI, { col: true, pri: 0, v: 1 });
    add('alley-bar-hut-3e41f8', -222, 54.5, Math.PI, { col: true, pri: 0, v: 2 });
    add('ramen-yatai-stall-53974b', -216, 48.0, Math.PI / 2, { col: true, pri: 0, v: 0 });
    add('ramen-yatai-stall-53974b', -200, 48.0, -Math.PI / 2, { col: true, pri: 0, v: 1 });
    add('ramen-yatai-stall-53974b', -190, 52.5, Math.PI, { col: true, pri: 0, v: 2 });
    add('alley-bar-hut-3e41f8', -180, 54.5, Math.PI, { col: true, pri: 0, v: 3 });

    // ==================== 4. RESIDENTIAL & SENTO BATHHOUSE QUARTER (z = -46..+4) ====================
    add('bathhouse-4ac41a', -188, -14, Math.PI, { col: true, pri: 0, v: 0 });
    add('apartment-block-6445af', -234, -18, 0, { col: true, pri: 0, v: 1 });
    add('apartment-block-6445af', -234, -36, Math.PI, { col: true, pri: 0, v: 3 });
    add('apartment-block-6445af', -186, -38, 0, { col: true, pri: 0, v: 4 });
    add('tiled-roof-section-6f1121', -246, -8, Math.PI / 2, { pri: 2, v: 0 });
    add('tiled-roof-section-6f1121', -172, -8, -Math.PI / 2, { pri: 2, v: 2 });
    // North of Tori Ave (framing the Connector Highway boulevard)
    add('apartment-block-6445af', -254, -100, Math.PI / 2, { col: true, pri: 1, v: 0 });
    add('two-storey-shophouse-183790', -150, -68, -Math.PI / 2, { col: true, pri: 1, v: 2 });
    add('wide-shophouse-089f20', -150, -82, -Math.PI / 2, { col: true, pri: 1, v: 1 });
    add('convenience-store-c30e1d', -150, -96, -Math.PI / 2, { col: true, pri: 1, v: 0 });

    // ==================== 5. HILLSIDE SHINTO SHRINE PRECINCT (centered x = -208, z = -66..-98) ====================
    add('torii-gate-402f30', -208, -66.5, 0, { pri: 0, col: false, scale: 1.55, toriiCols: 2.55 });
    add('torii-gate-402f30', -208, -75.5, 0, { pri: 0, col: false, scale: 1.45, toriiCols: 2.38 });
    add('guardian-lion-statue-5bde18', -211.6, -79.2, 0, { pri: 0, col: true });
    add('guardian-lion-statue-5bde18', -204.4, -79.2, 0, { pri: 0, col: true });
    add('purification-basin-93d3e5', -215.5, -83.0, Math.PI / 2, { pri: 0, col: true });
    add('offering-box-c85bd3', -208, -90.5, 0, { pri: 0, col: true });
    add('small-shrine-hall-cb8b25', -208, -96.0, 0, { pri: 0, col: true, scale: 1.45 });

    for (const lz of [-70, -78, -86]) {
      add('stone-lantern-d56d0a', -213.2, lz, 0, { pri: 1, trunk: 0.36 });
      add('stone-lantern-d56d0a', -202.8, lz, 0, { pri: 1, trunk: 0.36 });
    }
    for (let fx = -232; fx <= -184; fx += 8) {
      if (Math.abs(fx + 208) < 4.5) continue;
      add('stone-fence-panel-56d138', fx, -66.5, 0, { pri: 2, col: true });
    }
    for (const rx of [-238, -242, -252, -250, -184, -180]) {
      add('garden-rock-2d3b51', rx, rx < -240 ? -80 - (Math.abs(rx) % 6) : -78 - (Math.abs(rx) % 5), (rx * 0.7) % 6, { pri: 2, trunk: 0.55 });
    }

    // ==================== 6. CHERRY BLOSSOM GROVES (Crisp Spring Sakura + Solid Trunks!) ====================
    const sakuraSpots = [
      [-220, -68], [-196, -68], [-226, -86], [-190, -86], [-224, -98], [-192, -98],
      [-236, -72], [-180, -72], [-256, -76], [-260, -90],
      [-248, 2], [-170, 2], [-220, -48], [-196, -48],
      [-262, 16], [-262, 42], [-152, 4], [-152, 56],
      [-144, -104], [-144, -122], [-164, -122], [-184, -122], [-204, -122], [-224, -122],
      [-196, 6], [-220, 6],
    ];
    sakuraSpots.forEach(([tx, tz], i) => {
      add('cherry-blossom-tree-3f7ab7', tx, tz, (i * 1.1) % 6.28, { pri: 0, scale: 1.0 + (i % 3) * 0.14, trunk: 0.42 });
    });

    // ==================== 7. VEHICLES & TRANSIT ====================
    // Heritage museum tram parked cleanly on East Park display spur (off Sakura Dori road!)
    add('city-tram-0d092d', -144, 52.0, 0, { pri: 1, col: true });
    add('city-taxi-eefa91', -236, 28.0, Math.PI / 2, { pri: 1, col: true });
    add('city-taxi-eefa91', -182, 32.0, -Math.PI / 2, { pri: 1, col: true });
    add('kei-van-211ed5', -222, 32.2, -Math.PI / 2, { pri: 1, col: true });
    add('kei-van-211ed5', -208, -51.5, Math.PI / 2, { pri: 1, col: true });
    add('delivery-moped-1aa2ce', -228, 21.5, 0.3, { pri: 1, trunk: 0.4 });
    add('delivery-moped-1aa2ce', -196, 44.5, -0.8, { pri: 1, trunk: 0.4 });
    add('city-bicycle-5b67d1', -230, 21.8, 0.2, { pri: 1 });
    add('city-bicycle-5b67d1', -188, 21.8, -0.25, { pri: 1 });
    add('city-bicycle-5b67d1', -224, -13.0, 1.5, { pri: 2 });

    // ==================== 8. CHARACTERS (Living Citizens) ====================
    add('salaryman-commuter-4170c1', -232, 23.0, 0, { pri: 1, scale: 0.72 });
    add('salaryman-commuter-4170c1', -168, 23.0, -Math.PI / 2, { pri: 1, scale: 0.72 });
    add('salaryman-commuter-4170c1', -208, -62.0, Math.PI, { pri: 1, scale: 0.72 });
    add('school-student-385134', -194, 23.0, 0.4, { pri: 1, scale: 0.72 });
    add('school-student-385134', -216, 37.5, Math.PI, { pri: 1, scale: 0.72 });
    add('school-student-385134', -212, -74.0, 0.2, { pri: 1, scale: 0.72 });
    add('shopkeeper-be5547', -232, 19.6, 0, { pri: 1, scale: 0.72 });
    add('shopkeeper-be5547', -216, 46.2, Math.PI / 2, { pri: 1, scale: 0.72 });
    add('shopkeeper-be5547', -188, -9.2, Math.PI, { pri: 1, scale: 0.72 });

    // ==================== 9. STREET FURNITURE, SIGNAGE & ARCHITECTURAL DETAILS ====================
    // Vertical Kanji Signboards
    for (const [sx, sz, syaw] of [
      [-239, 20.6, 0], [-223, 20.6, 0], [-192, 20.6, 0], [-179, 20.6, 0],
      [-240, 39.2, Math.PI], [-224, 39.2, Math.PI], [-184, 39.2, Math.PI],
    ]) {
      add('vertical-kanji-signboard-cc5162', sx, sz, syaw, { pri: 2 });
    }
    // Vending Machines (solid!)
    for (const [idx, [vx, vz, vyaw]] of [
      [-229.5, 20.2, 0], [-219.5, 20.2, 0], [-197.5, 20.2, 0],
      [-230.0, 39.6, Math.PI], [-240.0, -14.5, 0], [-194.0, -12.0, Math.PI],
    ].entries()) {
      add('vending-machine-471c29', vx, vz, vyaw, { pri: 2, col: true, v: idx });
    }
    // Street Lamps & Utility Poles along Sakura Dori & Tori Ave (solid pole colliders!)
    for (let x = -250; x <= -172; x += 20) {
      add('street-lamp-29f365', x, 22.8, 0, { pri: 2, trunk: 0.22 });
      add('street-lamp-29f365', x + 10, 37.2, Math.PI, { pri: 2, trunk: 0.22 });
      add('utility-pole-574130', x, -47.5, 0, { pri: 2, trunk: 0.26 });
    }
    // Traffic Signals & Convex Mirrors at intersections
    for (const sx of [-256, -208, -164]) {
      add('traffic-signal-2a517e', sx + 6.5, 22.5, 0, { pri: 2, trunk: 0.24 });
      add('traffic-signal-2a517e', sx - 6.5, 37.5, Math.PI, { pri: 2, trunk: 0.24 });
    }
    add('convex-traffic-mirror-a64d15', -250, 22.2, 0.7, { pri: 2, trunk: 0.2 });
    add('convex-traffic-mirror-a64d15', -170, 37.8, -2.4, { pri: 2, trunk: 0.2 });
    // Guardrails, Bicycle Racks, Benches, Bins, Post Box (all solid!)
    for (const gx of [-244, -228, -196, -180]) {
      add('guardrail-section-68c3c4', gx, 23.6, 0, { pri: 2, col: true });
    }
    add('bicycle-parking-rack-282058', -235, 21.8, 0, { pri: 2, col: true });
    add('bicycle-parking-rack-282058', -187, 21.8, 0, { pri: 2, col: true });
    add('red-post-box-f12045', -226.5, 21.6, 0, { pri: 2, col: true });
    add('street-bin-770173', -227.8, 21.4, 0, { pri: 2, col: true });
    add('street-bin-770173', -195.8, 39.2, Math.PI, { pri: 2, col: true });
    add('wooden-bench-661da4', -204, 21.6, 0, { pri: 2, col: true });
    add('wooden-bench-661da4', -212, 38.2, Math.PI, { pri: 2, col: true });
    add('wooden-bench-661da4', -166, 18.8, 0, { pri: 2, col: true });
    // Alley & Shopfront Props
    add('sandwich-board-sign-cb5e7c', -233.5, 21.2, 0.25, { pri: 2 });
    add('sandwich-board-sign-cb5e7c', -214.0, 47.0, 1.4, { pri: 2 });
    add('noren-curtain-7b9e53', -242, 51.8, Math.PI, { pri: 2, v: 0 });
    add('noren-curtain-7b9e53', -232, 51.8, Math.PI, { pri: 2, v: 1 });
    add('noren-curtain-7b9e53', -180, 51.8, Math.PI, { pri: 2, v: 0 });
    add('paper-lantern-3387e9', -240, 51.6, 0, { pri: 2 });
    add('paper-lantern-3387e9', -230, 51.6, 0, { pri: 2 });
    add('paper-lantern-3387e9', -217, 46.8, 0, { pri: 2 });
    add('flower-planter-550bfb', -236, 21.4, 0, { pri: 2, col: true });
    add('flower-planter-550bfb', -190, 21.4, 0, { pri: 2, col: true });
    add('potted-shrub-43bd21', -222, 21.2, 0, { pri: 2, col: true });
    add('potted-shrub-43bd21', -204, 38.8, 0, { pri: 2, col: true });
    add('beverage-crate-c195c9', -245, 52.0, 0.2, { pri: 2 });
    add('beverage-crate-c195c9', -219, 52.2, -0.3, { pri: 2 });
    add('plastic-drum-da992f', -246.2, 52.5, 0, { pri: 2, trunk: 0.36 });
    add('traffic-cone-247748', -169.5, 23.2, 0, { pri: 2 });
    add('traffic-cone-247748', -158.5, 23.2, 0, { pri: 2 });
    // Architectural Wall & Detail Parts (solid concrete block wall!)
    for (let wx = -248; wx <= -176; wx += 8) {
      add('concrete-block-wall-02c715', wx, 58.2, 0, { pri: 2, col: true });
    }
    add('fabric-awning-4d6acc', -232, 19.6, 0, { pri: 2, v: 0 });
    add('fabric-awning-4d6acc', -216, 19.6, 0, { pri: 2, v: 1 });
    add('air-con-unit-9fadc2', -244.5, 53.0, Math.PI, { pri: 2 });
    add('air-con-unit-9fadc2', -229.0, 53.0, Math.PI, { pri: 2 });
    add('external-staircase-89f471', -244, -15, Math.PI / 2, { pri: 2 });
    add('meter-box-1e6e42', -235.5, 53.0, Math.PI, { pri: 2 });
    add('roller-shutter-c58b4f', -188, 19.6, 0, { pri: 2 });

    this.plannedCount = p.length;
    p.forEach((item, idx) => {
      this._loadTemplate(item.slug, item.pri ?? 1)
        .then((tpl) => {
          if (this.disposed) return;
          const clone = tpl.root.clone(true);
          // Apply rich painted architectural PBR colorway per instance/variant!
          this._applyPaintedPbrVariant(clone, item.slug, item.v ?? idx);

          const holder = new THREE.Group();
          const sc = item.scale ?? 1.0;

          // Center horizontally, ground flush at bottom (or flush top for modular road/pavement tiles!)
          clone.position.x = -tpl.center.x;
          clone.position.z = -tpl.center.z;
          clone.position.y = item.flushTop ? -tpl.box.max.y + 0.03 : -tpl.box.min.y;
          holder.add(clone);
          holder.scale.setScalar(sc);
          holder.position.set(item.x, 0, item.z);
          holder.rotation.y = item.yaw || 0;
          this.group.add(holder);

          if (item.col) {
            const scaledSize = tpl.size.clone().multiplyScalar(sc);
            this._addCollider(item.x, item.z, item.yaw || 0, scaledSize, item.slug);
          } else if (item.trunk) {
            this._addTrunkCollider(item.x, item.z, item.trunk, 3.6, item.slug);
          } else if (item.toriiCols) {
            // Solid pillar colliders for Torii gates while keeping center walkway 100% open!
            this._addTrunkCollider(item.x - item.toriiCols, item.z, 0.36, 5.2, 'torii_l');
            this._addTrunkCollider(item.x + item.toriiCols, item.z, 0.36, 5.2, 'torii_r');
          }

          if (tpl.meta.cat === 'character') {
            this.npcs.push({
              holder,
              baseY: 0,
              phase: item.x * 0.3 + item.z * 0.2,
            });
          }

          this.loadedCount++;
        })
        .catch(() => {
          // Graceful non-blocking skip if an external GLB fails
        });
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
    // Gentle spring breeze swaying alley lanterns
    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      l.group.rotation.z = Math.sin(this._time * 1.4 + l.phase) * 0.055;
    }
    // Subtle alive breathing/bob for Little Tokyo commuters
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      n.holder.position.y = n.baseY + Math.abs(Math.sin(this._time * 1.8 + n.phase)) * 0.025;
    }
    // Drifting spring cherry blossom petals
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
