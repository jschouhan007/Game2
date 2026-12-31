import * as THREE from 'three';

/**
 * Exact geometric center between:
 *  - Little Tokyo  (-240, -82)
 *  - Jaiuu's World (   8, -177)
 *  - Jeetu's World (  28,   66)
 */
export const WORLD_TREE_POS = { x: -68, y: 0, z: -64 };
export const WISH_ALTAR_POS = { x: -68, y: 0, z: -43.5 };
const STORAGE_KEY = 'jeetu_yggdrasil_wishes_v1';

const DEFAULT_WISHES = [
  { id: 'w-init-1', text: 'Jai Shri Ram — Eternal Strength & Peace', color: '#ff9ec2' },
  { id: 'w-init-2', text: 'Happy Birthday Jeetu — Always Bloom Bright', color: '#ffd166' },
  { id: 'w-init-3', text: 'May Hanuman ji Bless & Protect You Always', color: '#ffb7d5' },
  { id: 'w-init-4', text: 'Joy, Laughter & Endless Adventures Ahead', color: '#ffe5a8' },
];

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createBarkTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#332224';
  ctx.fillRect(0, 0, 512, 512);
  const R = rng(303);
  for (let i = 0; i < 420; i++) {
    const x = R() * 512;
    const w = 1.5 + R() * 5.0;
    ctx.fillStyle = R() > 0.45 ? 'rgba(22,14,16,0.55)' : 'rgba(92,62,64,0.34)';
    ctx.fillRect(x, 0, w, 512);
  }
  // Classic sakura horizontal lenticel striations
  for (let i = 0; i < 160; i++) {
    const y = R() * 512;
    const x = R() * 480;
    ctx.fillStyle = 'rgba(136,88,96,0.22)';
    ctx.fillRect(x, y, 18 + R() * 44, 2 + R() * 2.5);
  }
  // Soft embedded golden-rose sap vein fissures
  ctx.strokeStyle = 'rgba(255,168,196,0.22)';
  ctx.lineWidth = 2;
  for (let v = 0; v < 8; v++) {
    ctx.beginPath();
    let vx = (v / 8) * 512 + R() * 20;
    ctx.moveTo(vx, 512);
    for (let y = 512; y >= 0; y -= 32) {
      vx += (R() - 0.5) * 18;
      ctx.lineTo(vx, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlazaPetalRingTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  ctx.fillStyle = '#ddd3c4';
  ctx.fillRect(0, 0, size, size);

  // Subtle stone radial shading
  const rad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  rad.addColorStop(0.0, '#cbbba8');
  rad.addColorStop(0.45, '#dfd4c6');
  rad.addColorStop(0.85, '#c8bba8');
  rad.addColorStop(1.0, '#a3998b');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  // Concentric glowing inlaid sakura rings
  [0.24, 0.36, 0.44].forEach((rr, idx) => {
    ctx.strokeStyle = idx === 1 ? 'rgba(255,152,190,0.82)' : 'rgba(235,190,118,0.72)';
    ctx.lineWidth = idx === 1 ? 10 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, size * rr, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 12 carved petals radiating around the shrine circle
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * size * 0.3, cy + Math.sin(a) * size * 0.3);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = 'rgba(255,180,208,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlossomSpriteTexture(size = 96) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.5);
  g.addColorStop(0.0, 'rgba(255,244,250,0.98)');
  g.addColorStop(0.32, 'rgba(255,176,210,0.78)');
  g.addColorStop(0.7, 'rgba(255,112,168,0.28)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2);
    ctx.fillStyle = 'rgba(255,228,240,0.92)';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.16, size * 0.11, size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPetalTexture(size = 64) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.translate(size / 2, size / 2);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.42);
  ctx.bezierCurveTo(size * 0.34, -size * 0.28, size * 0.28, size * 0.28, 0, size * 0.42);
  ctx.bezierCurveTo(-size * 0.28, size * 0.28, -size * 0.34, -size * 0.28, 0, -size * 0.42);
  const g = ctx.createLinearGradient(0, -size * 0.42, 0, size * 0.42);
  g.addColorStop(0.0, '#fff2f8');
  g.addColorStop(0.55, '#ffb7d5');
  g.addColorStop(1.0, '#f071a5');
  ctx.fillStyle = g;
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadWishes() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [...DEFAULT_WISHES];
}

function saveWishes(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-36)));
  } catch {
    // ignore quota errors
  }
}

export class YggdrasilWorldTree {
  constructor(scene, isSoftwareGl = false) {
    this.scene = scene;
    this.isSoftwareGl = isSoftwareGl;
    this.root = new THREE.Group();
    this.root.position.set(WORLD_TREE_POS.x, WORLD_TREE_POS.y, WORLD_TREE_POS.z);
    this.scene.add(this.root);

    this._geos = [];
    this._mats = [];
    this._texs = [];
    this._lanternMats = [];
    this._blossomMats = [];
    this._veinMats = [];
    this._ribbonMeshes = [];
    this._time = 0;
    this._tod = 0; // 0 day, 0.55 sunset, 1.0 night
    this.wishes = loadWishes();

    // Shared shader uniforms
    this._uTime = { value: 0 };
    this._uTod = { value: 0 };
    this._uCam = { value: new THREE.Vector3(WORLD_TREE_POS.x, 4, WORLD_TREE_POS.z) };

    this._buildSanctuaryPlaza();
    this._buildColossalTrunkAndBoughs();
    this._buildArchingGatewayRoots();
    this._buildCanopyAndPermanentParticles();
    this._buildSkyRootsAndTendrils();
    this._buildSkyBridgeViewpointDeck();
    this._buildWishRibbonAltar();
    this._buildWorldWideSakuraPetals();
  }

  _trackGeo(g) {
    this._geos.push(g);
    return g;
  }
  _trackMat(m) {
    this._mats.push(m);
    return m;
  }
  _trackTex(t) {
    this._texs.push(t);
    return t;
  }

  /** Circular base sanctuary plaza, glowing concentric petal rings, stepping stones & lanterns. */
  _buildSanctuaryPlaza() {
    const plazaTex = this._trackTex(createPlazaPetalRingTexture());
    const plazaGeo = this._trackGeo(new THREE.CylinderGeometry(25.5, 27.0, 0.28, 48));
    const plazaMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        roughness: 0.78,
        metalness: 0.05,
        emissive: new THREE.Color('#ff9cc2'),
        emissiveIntensity: 0.04,
      })
    );
    const plaza = new THREE.Mesh(plazaGeo, plazaMat);
    plaza.position.y = 0.02;
    plaza.receiveShadow = true;
    plaza.frustumCulled = false;
    this.root.add(plaza);
    this._plazaMat = plazaMat;

    // Glowing ring accent hovering just flush with the plaza stone
    const ringGeo = this._trackGeo(new THREE.RingGeometry(15.2, 16.0, 64));
    const ringMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffa6ca',
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.18;
    ring.frustumCulled = false;
    this.root.add(ring);
    this._veinMats.push(ringMat);

    // Stepping stone rays pointing roughly toward Little Tokyo, Jaiuu's World & Jeetu's World
    const stoneGeo = this._trackGeo(new THREE.CylinderGeometry(1.4, 1.55, 0.18, 12));
    const stoneMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#d8cec0', roughness: 0.85 }));
    const angles = [
      Math.atan2(-240 - WORLD_TREE_POS.x, -82 - WORLD_TREE_POS.z),
      Math.atan2(8 - WORLD_TREE_POS.x, -177 - WORLD_TREE_POS.z),
      Math.atan2(28 - WORLD_TREE_POS.x, 66 - WORLD_TREE_POS.z),
    ];
    angles.forEach((ang) => {
      for (let step = 0; step < 5; step++) {
        const d = 26.8 + step * 3.8;
        const sm = new THREE.Mesh(stoneGeo, stoneMat);
        sm.position.set(Math.sin(ang) * d, 0.08, Math.cos(ang) * d);
        sm.scale.set(1.0, 1.0, 1.25);
        sm.rotation.y = ang;
        this.root.add(sm);
      }
    });

    // 12 Carved stone sanctuary lanterns around the plaza perimeter
    const baseGeo = this._trackGeo(new THREE.BoxGeometry(0.95, 1.4, 0.95));
    const capGeo = this._trackGeo(new THREE.ConeGeometry(0.95, 0.65, 4));
    const lampGeo = this._trackGeo(new THREE.BoxGeometry(0.56, 0.56, 0.56));
    const stoneDarkMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#6b6762', roughness: 0.9 }));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.12;
      const r = 23.8;
      const g = new THREE.Group();
      g.position.set(Math.sin(a) * r, 0.14, Math.cos(a) * r);
      const base = new THREE.Mesh(baseGeo, stoneDarkMat);
      base.position.y = 0.7;
      const lampMat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: '#ffe8ba',
          emissive: '#ffb85c',
          emissiveIntensity: 0.65,
          roughness: 0.25,
        })
      );
      this._lanternMats.push(lampMat);
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.y = 1.65;
      const cap = new THREE.Mesh(capGeo, stoneDarkMat);
      cap.position.y = 2.25;
      cap.rotation.y = Math.PI / 4;
      g.add(base, lamp, cap);
      this.root.add(g);
    }

    // Lush mossy mounds nestled against trunk base
    const mossGeo = this._trackGeo(new THREE.SphereGeometry(1, 14, 10));
    const mossMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#5b8a4d', roughness: 0.92 }));
    const Rm = rng(88);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Rm() * 0.3;
      const rr = 8.4 + Rm() * 3.8;
      const m = new THREE.Mesh(mossGeo, mossMat);
      m.position.set(Math.cos(a) * rr, 0.2, Math.sin(a) * rr);
      m.scale.set(2.8 + Rm() * 2.2, 0.85 + Rm() * 0.55, 2.5 + Rm() * 2.0);
      this.root.add(m);
    }
  }

  /** Humongous ~145m sculpted Yggdrasil sakura bark trunk + 9 sweeping cathedral limbs + glowing sap veins. */
  _buildColossalTrunkAndBoughs() {
    const barkTex = this._trackTex(createBarkTexture());
    const barkMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        map: barkTex,
        color: '#5a3a3c',
        roughness: 0.9,
        metalness: 0.04,
      })
    );

    // Main central twisted ancient trunk rising to ~82m before fanning out into colossal sky limbs
    const trunkPts = [
      new THREE.Vector3(0, -1.5, 0),
      new THREE.Vector3(1.8, 18, 1.2),
      new THREE.Vector3(-2.4, 38, -1.6),
      new THREE.Vector3(1.4, 58, 0.8),
      new THREE.Vector3(0.0, 82, 0.0),
    ];
    const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
    const trunkGeo = this._trackGeo(new THREE.TubeGeometry(trunkCurve, 28, 8.6, 14, false));
    // Taper gracefully upward from flared base (~12m) to mid-crown (~4.8m)
    const tp = trunkGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i);
      const t = Math.max(0, Math.min(1, y / 82));
      const taper = 1.42 * (1 - t) + 0.56 * t + Math.sin(y * 0.14) * 0.04;
      const cx = trunkCurve.getPointAt(t).x;
      const cz = trunkCurve.getPointAt(t).z;
      tp.setX(i, cx + (tp.getX(i) - cx) * taper);
      tp.setZ(i, cz + (tp.getZ(i) - cz) * taper);
    }
    trunkGeo.computeVertexNormals();
    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.castShadow = !this.isSoftwareGl;
    trunk.receiveShadow = true;
    trunk.frustumCulled = false;
    this.root.add(trunk);

    // Glowing golden-rose Yggdrasil sap veins spiraling gracefully up the giant trunk
    const veinMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffb0cc',
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this._veinMats.push(veinMat);
    for (let v = 0; v < 5; v++) {
      const vPts = [];
      const baseAng = (v / 5) * Math.PI * 2;
      for (let i = 0; i <= 18; i++) {
        const f = i / 18;
        const cPt = trunkCurve.getPointAt(f);
        const ang = baseAng + f * 3.8;
        const r = (12.0 * (1 - f) + 4.9 * f) * 0.99;
        vPts.push(new THREE.Vector3(cPt.x + Math.cos(ang) * r, cPt.y, cPt.z + Math.sin(ang) * r));
      }
      const vg = this._trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vPts), 26, 0.34, 5, false));
      const vm = new THREE.Mesh(vg, veinMat);
      vm.frustumCulled = false;
      this.root.add(vm);
    }

    // 9 Sweeping colossal cathedral limbs reaching outward 38–68m & skyward to 110–136m
    this._limbTips = [];
    const Rb = rng(404);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + (Rb() - 0.5) * 0.25;
      const startY = 50 + (i % 3) * 11;
      const reach = 42 + Rb() * 24;
      const peakY = 104 + Rb() * 30;
      const pts = [
        new THREE.Vector3(Math.cos(ang) * 2.5, startY, Math.sin(ang) * 2.5),
        new THREE.Vector3(Math.cos(ang) * (reach * 0.42), startY + 24 + Rb() * 8, Math.sin(ang) * (reach * 0.42)),
        new THREE.Vector3(Math.cos(ang + 0.14) * (reach * 0.78), peakY - 12 + Rb() * 8, Math.sin(ang + 0.14) * (reach * 0.78)),
        new THREE.Vector3(Math.cos(ang + 0.18) * reach, peakY, Math.sin(ang + 0.18) * reach),
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const lg = this._trackGeo(new THREE.TubeGeometry(curve, 18, 2.8, 8, false));
      const lp = lg.attributes.position;
      for (let vi = 0; vi < lp.count; vi++) {
        const y = lp.getY(vi);
        const f = Math.max(0, Math.min(1, (y - startY) / Math.max(10, peakY - startY)));
        const cpt = curve.getPointAt(f);
        const tap = 1.25 * (1 - f) + 0.34 * f;
        lp.setX(vi, cpt.x + (lp.getX(vi) - cpt.x) * tap);
        lp.setZ(vi, cpt.z + (lp.getZ(vi) - cpt.z) * tap);
      }
      lg.computeVertexNormals();
      const lm = new THREE.Mesh(lg, barkMat);
      lm.frustumCulled = false;
      this.root.add(lm);
      this._limbTips.push(pts[3]);
      this._limbTips.push(pts[2]);
    }
    // High crown summit tip for soaring Yggdrasil silhouette (~138–145m!)
    this._limbTips.push(new THREE.Vector3(0, 128, 0));
    this._limbTips.push(new THREE.Vector3(14, 118, -10));
    this._limbTips.push(new THREE.Vector3(-12, 120, 14));
  }

  /** 6 Monumental Golden Wind Roots arching overhead nearby avenues like mythic living gateways. */
  _buildArchingGatewayRoots() {
    const barkTex = this._trackTex(createBarkTexture());
    const rootMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        map: barkTex,
        color: '#6e4742',
        roughness: 0.85,
      })
    );
    const goldEdgeMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffd17a',
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this._veinMats.push(goldEdgeMat);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.25;
      const sx = Math.cos(ang);
      const sz = Math.sin(ang);
      const archPts = [
        new THREE.Vector3(sx * 9.5, 16.5, sz * 9.5),
        new THREE.Vector3(sx * 22.0, 19.5, sz * 22.0),
        new THREE.Vector3(sx * 34.0, 12.8, sz * 34.0),
        new THREE.Vector3(sx * 44.0, -0.8, sz * 44.0),
      ];
      const curve = new THREE.CatmullRomCurve3(archPts);
      const rg = this._trackGeo(new THREE.TubeGeometry(curve, 22, 1.9, 8, false));
      const mesh = new THREE.Mesh(rg, rootMat);
      mesh.frustumCulled = false;
      this.root.add(mesh);

      // Glowing golden wind vein running gracefully over each gateway root
      const gg = this._trackGeo(new THREE.TubeGeometry(curve, 22, 0.28, 5, false));
      const gm = new THREE.Mesh(gg, goldEdgeMat);
      gm.position.y += 1.95;
      gm.frustumCulled = false;
      this.root.add(gm);
    }
  }

  /** Permanent glowing volumetric blossom canopy + 16k shimmering particle crown (never disappears!). */
  _buildCanopyAndPermanentParticles() {
    const Rb = rng(707);
    const sphereGeo = this._trackGeo(new THREE.IcosahedronGeometry(1, 2));
    const blossomPalette = ['#ffd8e8', '#ffb3d1', '#ff8fb8', '#ffeef5', '#ffc7de'];
    const mats = blossomPalette.map((hex) => {
      const m = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.26,
          roughness: 0.72,
          metalness: 0.0,
        })
      );
      this._blossomMats.push(m);
      return m;
    });

    // Layered permanent volumetric sakura clouds centered on every sweeping bough tip
    this._limbTips.forEach((tip, idx) => {
      const clusterCount = idx < 18 ? 4 : 6;
      for (let k = 0; k < clusterCount; k++) {
        const m = new THREE.Mesh(sphereGeo, mats[(idx + k) % mats.length]);
        const rx = 14 + Rb() * 14;
        const ry = 8 + Rb() * 6;
        m.position.set(
          tip.x + (Rb() - 0.5) * 24,
          tip.y + (Rb() - 0.5) * 10,
          tip.z + (Rb() - 0.5) * 24
        );
        m.scale.set(rx, ry, rx * (0.85 + Rb() * 0.3));
        m.frustumCulled = false;
        this.root.add(m);
      }
    });

    // Permanent shimmering sakura & golden stardust particle canopy (~150–160m wide!)
    const blTex = this._trackTex(createBlossomSpriteTexture(96));
    const count = this.isSoftwareGl ? 4200 : 14500;
    const pArr = new Float32Array(count * 3);
    const cArr = new Float32Array(count * 3);
    const sArr = new Float32Array(count);
    const pCols = ['#ffe6f0', '#ffb8d6', '#ff82b8', '#ffd89a', '#ffffff'].map((h) => new THREE.Color(h));

    for (let i = 0; i < count; i++) {
      const tip = this._limbTips[Math.floor(Rb() * this._limbTips.length)];
      const a = Rb() * Math.PI * 2;
      const rr = Math.pow(Rb(), 0.65) * 29;
      const y = tip.y + (Rb() - 0.45) * 20;
      pArr[i * 3] = tip.x + Math.cos(a) * rr;
      pArr[i * 3 + 1] = y;
      pArr[i * 3 + 2] = tip.z + Math.sin(a) * rr;
      const col = pCols[Math.floor(Rb() * pCols.length)];
      cArr[i * 3] = col.r;
      cArr[i * 3 + 1] = col.g;
      cArr[i * 3 + 2] = col.b;
      sArr[i] = Rb();
    }
    const pGeo = this._trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    pGeo.setAttribute('aCol', new THREE.BufferAttribute(cArr, 3));
    pGeo.setAttribute('aSeed', new THREE.BufferAttribute(sArr, 1));
    const pMat = this._trackMat(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: this._uTime,
          uTod: this._uTod,
          uMap: { value: blTex },
        },
        vertexShader: /* glsl */ `
          uniform float uTime, uTod;
          attribute vec3 aCol;
          attribute float aSeed;
          varying vec3 vCol;
          varying float vA;
          void main() {
            vec3 p = position;
            p.x += sin(uTime * 0.7 + aSeed * 20.0) * 0.85;
            p.y += cos(uTime * 0.55 + aSeed * 15.0) * 0.6;
            vCol = aCol * (1.0 + uTod * 0.65);
            vA = (0.38 + 0.34 * (0.5 + 0.5 * sin(uTime * 1.4 + aSeed * 35.0))) * (0.65 + uTod * 0.6);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp((340.0 + aSeed * 460.0) / max(8.0, -mv.z), 3.0, 26.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          varying vec3 vCol;
          varying float vA;
          void main() {
            vec4 t = texture2D(uMap, gl_PointCoord);
            gl_FragColor = vec4(t.rgb * vCol, t.a * vA);
          }
        `,
      })
    );
    const canopyPts = new THREE.Points(pGeo, pMat);
    canopyPts.frustumCulled = false;
    this.root.add(canopyPts);
  }

  /** Hanging ethereal sky-roots / wisteria-like light tendrils streaming beneath the colossal crown. */
  _buildSkyRootsAndTendrils() {
    const Rt = rng(515);
    const tendrilMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffc6de',
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this._veinMats.push(tendrilMat);

    const count = this.isSoftwareGl ? 18 : 34;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Rt() * 0.15;
      const r = 24 + Rt() * 44;
      const topY = 92 + Rt() * 18;
      const drop = 26 + Rt() * 34;
      const pts = [
        new THREE.Vector3(Math.cos(a) * r, topY, Math.sin(a) * r),
        new THREE.Vector3(Math.cos(a + 0.04) * (r + 2), topY - drop * 0.5, Math.sin(a + 0.04) * (r + 2)),
        new THREE.Vector3(Math.cos(a - 0.02) * r, topY - drop, Math.sin(a - 0.02) * r),
      ];
      const tg = this._trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.24 + Rt() * 0.16, 4, false));
      const tm = new THREE.Mesh(tg, tendrilMat);
      tm.frustumCulled = false;
      this.root.add(tm);
    }
  }

  /** Circular elevated timber-and-gold observation deck (~9m high) + walkable sweeping curved ramp. */
  _buildSkyBridgeViewpointDeck() {
    const DECK_Y = 9.0;
    const R_IN = 13.8;
    const R_OUT = 20.6;
    const woodMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#6b4734', roughness: 0.82 }));
    const goldMat = this._trackMat(
      new THREE.MeshStandardMaterial({ color: '#e5b85c', roughness: 0.35, metalness: 0.55 })
    );

    // Circular observation deck ring
    const ringGeo = this._trackGeo(new THREE.RingGeometry(R_IN, R_OUT, 48));
    const deck = new THREE.Mesh(ringGeo, woodMat);
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = DECK_Y;
    deck.receiveShadow = true;
    deck.frustumCulled = false;
    this.root.add(deck);

    // Solid rim band beneath the deck so it looks architectural from below
    const bandGeo = this._trackGeo(new THREE.CylinderGeometry(R_OUT, R_OUT, 0.85, 48, 1, true));
    const band = new THREE.Mesh(bandGeo, woodMat);
    band.position.y = DECK_Y - 0.42;
    band.frustumCulled = false;
    this.root.add(band);

    // Decorative gold rail posts & glowing lantern globes around outer perimeter
    const postGeo = this._trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 8));
    const globeGeo = this._trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const post = new THREE.Mesh(postGeo, goldMat);
      post.position.set(Math.cos(a) * (R_OUT - 0.35), DECK_Y + 0.68, Math.sin(a) * (R_OUT - 0.35));
      this.root.add(post);

      if (i % 3 === 0) {
        const gm = this._trackMat(
          new THREE.MeshStandardMaterial({
            color: '#fff1cc',
            emissive: '#ffb866',
            emissiveIntensity: 0.75,
          })
        );
        this._lanternMats.push(gm);
        const globe = new THREE.Mesh(globeGeo, gm);
        globe.position.set(Math.cos(a) * (R_OUT - 0.35), DECK_Y + 1.5, Math.sin(a) * (R_OUT - 0.35));
        this.root.add(globe);
      }
    }

    // Support pillars anchoring the sky deck gracefully to the plaza stone
    const pillarGeo = this._trackGeo(new THREE.CylinderGeometry(0.42, 0.56, DECK_Y, 10));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const pil = new THREE.Mesh(pillarGeo, woodMat);
      pil.position.set(Math.cos(a) * 19.2, DECK_Y / 2, Math.sin(a) * 19.2);
      this.root.add(pil);
    }

    // Wide sweeping walkable ramp curving gently from plaza (y=0.14) up to deck (y=9.0)
    // Spans angles 0.0 -> 1.15 rad along radius 21.8 -> 19.2 (clockwise south-east)
    const steps = 22;
    const stepGeo = this._trackGeo(new THREE.BoxGeometry(3.6, 0.28, 1.55));
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const ang = f * 1.18;
      const rad = 22.0 - f * 2.2;
      const y = 0.14 + f * (DECK_Y - 0.14);
      const st = new THREE.Mesh(stepGeo, woodMat);
      st.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      st.rotation.y = -ang;
      this.root.add(st);
    }
  }

  /** Blessed cedar Wish Ribbon altar rack near the south stepping stones (interactive via E!). */
  _buildWishRibbonAltar() {
    const rack = new THREE.Group();
    rack.position.set(WISH_ALTAR_POS.x - WORLD_TREE_POS.x, 0.14, WISH_ALTAR_POS.z - WORLD_TREE_POS.z);

    const cedarMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#7a3f28', roughness: 0.78 }));
    const goldMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#e6b84c', metalness: 0.6, roughness: 0.3 }));

    const postGeo = this._trackGeo(new THREE.BoxGeometry(0.32, 3.3, 0.32));
    const beamGeo = this._trackGeo(new THREE.BoxGeometry(6.2, 0.28, 0.34));
    const capGeo = this._trackGeo(new THREE.BoxGeometry(6.8, 0.2, 0.75));

    const leftPost = new THREE.Mesh(postGeo, cedarMat);
    leftPost.position.set(-2.6, 1.65, 0);
    const rightPost = new THREE.Mesh(postGeo, cedarMat);
    rightPost.position.set(2.6, 1.65, 0);
    const topBeam = new THREE.Mesh(beamGeo, cedarMat);
    topBeam.position.set(0, 3.1, 0);
    const midBeam = new THREE.Mesh(beamGeo, goldMat);
    midBeam.position.set(0, 2.25, 0);
    midBeam.scale.set(0.84, 0.42, 0.42);
    const cap = new THREE.Mesh(capGeo, cedarMat);
    cap.position.set(0, 3.32, 0);

    rack.add(leftPost, rightPost, topBeam, midBeam, cap);
    this._altarGroup = rack;
    this.root.add(rack);

    // Subtle glowing marker halo right in front of the altar
    const markGeo = this._trackGeo(new THREE.RingGeometry(1.1, 1.35, 32));
    const markMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffb0cc',
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const mark = new THREE.Mesh(markGeo, markMat);
    mark.rotation.x = -Math.PI / 2;
    mark.position.set(0, 0.06, 1.8);
    rack.add(mark);
    this._veinMats.push(markMat);

    this._rebuildRibbons();
  }

  _rebuildRibbons() {
    this._ribbonMeshes.forEach((m) => {
      this._altarGroup?.remove(m);
    });
    this._ribbonMeshes = [];

    const rGeo = this._trackGeo(new THREE.PlaneGeometry(0.24, 0.92, 1, 3));
    const list = this.wishes.slice(-18);
    list.forEach((w, idx) => {
      const mat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: w.color || '#ffb7d5',
          emissive: w.color || '#ffb7d5',
          emissiveIntensity: 0.45 + this._tod * 0.65,
          side: THREE.DoubleSide,
          roughness: 0.4,
        })
      );
      const row = idx < 10 ? 0 : 1;
      const col = idx < 10 ? idx : idx - 10;
      const countInRow = row === 0 ? Math.min(10, list.length) : list.length - 10;
      const x = ((col + 0.5) / Math.max(1, countInRow) - 0.5) * 4.4;
      const y = row === 0 ? 2.62 : 1.76;
      const mesh = new THREE.Mesh(rGeo, mat);
      mesh.position.set(x, y, 0.14);
      mesh.userData.phase = idx * 1.15;
      this._altarGroup.add(mesh);
      this._ribbonMeshes.push(mesh);
    });
  }

  /** Add a new glowing birthday wish ribbon to the altar and save it persistently. */
  addWish(text) {
    const clean = String(text || '').trim().slice(0, 90);
    if (!clean) return null;
    const palette = ['#ff9ec2', '#ffd166', '#ffb7d5', '#ffe5a8', '#ff82b8'];
    const entry = {
      id: `w-${Date.now()}`,
      text: clean,
      color: palette[this.wishes.length % palette.length],
    };
    this.wishes.push(entry);
    saveWishes(this.wishes);
    this._rebuildRibbons();
    return entry;
  }

  /** World-wide camera-wrapping drifting sakura petals across all 3 cities! */
  _buildWorldWideSakuraPetals() {
    const pTex = this._trackTex(createPetalTexture(64));
    const count = this.isSoftwareGl ? 360 : 1200;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    const Rp = rng(909);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = Rp() * 140;
      pos[i * 3 + 1] = Rp() * 56;
      pos[i * 3 + 2] = Rp() * 140;
      seed[i] = Rp();
    }
    const geo = this._trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const mat = this._trackMat(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: this._uTime,
          uCam: this._uCam,
          uMap: { value: pTex },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uCam;
          attribute float aSeed;
          varying float vAlpha;
          void main() {
            vec3 p = position + vec3(uTime * (1.2 + aSeed * 1.4), -uTime * (1.35 + aSeed * 1.15), uTime * (0.45 + sin(aSeed * 12.0) * 0.6));
            p.x += sin(uTime * 0.8 + aSeed * 25.0) * 2.2;
            p = mod(p - uCam + vec3(70.0, 12.0, 70.0), vec3(140.0, 56.0, 140.0)) + uCam - vec3(70.0, 12.0, 70.0);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            vAlpha = smoothstep(72.0, 18.0, -mv.z) * 0.82;
            gl_PointSize = clamp((130.0 + aSeed * 120.0) / max(4.0, -mv.z), 2.5, 14.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          varying float vAlpha;
          void main() {
            vec4 t = texture2D(uMap, gl_PointCoord);
            gl_FragColor = vec4(t.rgb, t.a * vAlpha);
          }
        `,
      })
    );
    const globalPetals = new THREE.Points(geo, mat);
    globalPetals.frustumCulled = false;
    // Add directly to scene so wrapping operates in true world coordinates
    this._globalPetals = globalPetals;
    this.scene.add(globalPetals);
  }

  /** Walkable elevation helper so Jeetu can walk smoothly up the curved ramp onto the ~9m sky-bridge deck. */
  getWalkableHeight(x, z, currentY = 0) {
    const dx = x - WORLD_TREE_POS.x;
    const dz = z - WORLD_TREE_POS.z;
    const r = Math.hypot(dx, dz);
    // Circular upper sky-bridge deck (only engage once elevated from the ramp)
    if (r >= 13.6 && r <= 20.8 && currentY >= 6.8) {
      return 9.0;
    }
    // Curved south-east access ramp (0 -> 1.18 rad)
    const ang = Math.atan2(dz, dx);
    if (ang >= -0.08 && ang <= 1.25 && r >= 18.2 && r <= 24.0) {
      const f = Math.max(0, Math.min(1, ang / 1.18));
      const rampY = 0.14 + f * (9.0 - 0.14);
      if (Math.abs(rampY - currentY) <= 2.4) {
        return rampY;
      }
    }
    // Flush sanctuary plaza floor
    if (r <= 26.2) return 0.14;
    return null;
  }

  setTimeOfDayFactor(tod) {
    this._tod = Math.max(0, Math.min(1, Number(tod) || 0));
    this._uTod.value = this._tod;
    this._blossomMats.forEach((m) => {
      m.emissiveIntensity = 0.22 + this._tod * 0.62;
    });
    this._lanternMats.forEach((m) => {
      m.emissiveIntensity = 0.55 + this._tod * 1.45;
    });
    if (this._plazaMat) {
      this._plazaMat.emissiveIntensity = 0.04 + this._tod * 0.34;
    }
    this._ribbonMeshes.forEach((rm) => {
      if (rm.material) rm.material.emissiveIntensity = 0.4 + this._tod * 0.72;
    });
  }

  setVisible(visible) {
    const v = Boolean(visible);
    if (this.root) this.root.visible = v;
    if (this._globalPetals) this._globalPetals.visible = v;
  }

  update(dt, cameraPos = null) {
    this._time += dt;
    this._uTime.value = this._time;
    if (cameraPos) {
      this._uCam.value.copy(cameraPos);
    }
    // Gently pulse Yggdrasil golden/rose veins & petal rings
    const pulse = 0.85 + 0.15 * Math.sin(this._time * 1.35);
    this._veinMats.forEach((m) => {
      m.opacity = (0.34 + this._tod * 0.38) * pulse;
    });
    // Sway wish ribbons naturally in the wind
    for (let i = 0; i < this._ribbonMeshes.length; i++) {
      const rm = this._ribbonMeshes[i];
      rm.rotation.x = Math.sin(this._time * 2.1 + rm.userData.phase) * 0.22;
      rm.rotation.z = Math.cos(this._time * 1.4 + rm.userData.phase) * 0.08;
    }
  }

  dispose() {
    this.scene.remove(this.root);
    if (this._globalPetals) this.scene.remove(this._globalPetals);
    this._geos.forEach((g) => g.dispose());
    this._mats.forEach((m) => m.dispose());
    this._texs.forEach((t) => t.dispose());
    this._geos = [];
    this._mats = [];
    this._texs = [];
  }
}
