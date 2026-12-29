import * as THREE from 'three';

/**
 * Shared procedural township building & prop kit.
 * - Zero external models; 100% procedural Three.js geometry + CanvasTextures.
 * - Shared material & texture registry for low draw calls on mid-range phones.
 * - Live Day/Night emissive registry for glowing house/shop windows and street lamps.
 * - Live Clock hand registry synced to the active Day/Night clock.
 * - InstancedMesh batch helpers for trees, lamps, windows, railings, and repeated houses.
 */
export class TownshipKit {
  constructor(textures) {
    this.textures = textures;
    this.texCache = new Map();
    this.matCache = new Map();
    this.nightWindowMats = [];
    this.nightLampMats = [];
    this.nightPointLights = [];
    this.clockHands = [];
    this.clothesLines = [];
    this._nightFactor = 0;
    this._clockHours = 9.0;
    this._isLowPerf = false;

    // Shared core PBR materials
    this.sharedMats = {
      stoneCream: this._std('stoneCream', { color: 0xe6dcc8, roughness: 0.78 }),
      stoneWarm: this._std('stoneWarm', { color: 0xd8be9a, roughness: 0.8 }),
      stoneDark: this._std('stoneDark', { color: 0x7a7064, roughness: 0.85 }),
      sandstone: this._std('sandstone', { color: 0xc99668, roughness: 0.78 }),
      terracotta: this._std('terracotta', { color: 0xb66041, roughness: 0.82 }),
      brass: this._std('brass', { color: 0xd4a437, roughness: 0.28, metalness: 0.82 }),
      iron: this._std('iron', { color: 0x262c34, roughness: 0.55, metalness: 0.68 }),
      woodDark: this._std('woodDark', { color: 0x5c3c24, roughness: 0.82 }),
      woodWarm: this._std('woodWarm', { color: 0x855532, roughness: 0.78 }),
      tankPlastic: this._std('tankPlastic', { color: 0x1e293b, roughness: 0.45 }),
      tankBlue: this._std('tankBlue', { color: 0x1d4e6b, roughness: 0.42 }),
      windowFrame: this._std('windowFrame', { color: 0x4b3526, roughness: 0.75 }),
      shutterMetal: this._std('shutterMetal', {
        color: 0x9aa3ad,
        roughness: 0.42,
        metalness: 0.55,
      }),
      lampPole: this._std('lampPole', { color: 0x242c33, roughness: 0.5, metalness: 0.72 }),
      foliageNeem: this._std('foliageNeem', { color: 0x3b7a3d, roughness: 0.88 }),
      foliagePeepal: this._std('foliagePeepal', { color: 0x4c8942, roughness: 0.86 }),
      foliageMango: this._std('foliageMango', { color: 0x2d6435, roughness: 0.84 }),
      trunkDark: this._std('trunkDark', { color: 0x5c3f28, roughness: 0.92 }),
      trunkPale: this._std('trunkPale', { color: 0x7b6a56, roughness: 0.9 }),
      mangoFruit: this._std('mangoFruit', { color: 0xe69f28, roughness: 0.45 }),
      marble: this._std('marble', { color: 0xf4efe6, roughness: 0.34, metalness: 0.06 }),
      glassNight: this._makeNightWindowMat('glassNight_main', 0x58728a, 0xffd27a),
      glassNightWarm: this._makeNightWindowMat('glassNight_warm', 0x627c91, 0xffc668),
      lampGlobe: this._makeNightLampMat('lampGlobe_main'),
    };

    // Apply corrugated shutter texture lazily on shutterMetal
    this.sharedMats.shutterMetal.map = this._getShutterTex();
    this.sharedMats.shutterMetal.needsUpdate = true;

    // Shared basic geometries for instancing & kit reuse
    this._boxGeo = new THREE.BoxGeometry(1, 1, 1);
    this._cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
    this._sphereGeo = new THREE.SphereGeometry(1, 10, 8);
    this._planeGeo = new THREE.PlaneGeometry(1, 1);
  }

  _std(key, props) {
    if (this.matCache.has(key)) return this.matCache.get(key);
    const m = new THREE.MeshStandardMaterial(props);
    this.matCache.set(key, m);
    return m;
  }

  _makeNightWindowMat(key, dayColor, nightEmissive) {
    if (this.matCache.has(key)) return this.matCache.get(key);
    const m = new THREE.MeshStandardMaterial({
      color: dayColor,
      roughness: 0.22,
      metalness: 0.25,
      emissive: new THREE.Color(nightEmissive),
      emissiveIntensity: 0.0,
    });
    this.matCache.set(key, m);
    this.nightWindowMats.push(m);
    return m;
  }

  _makeNightLampMat(key) {
    if (this.matCache.has(key)) return this.matCache.get(key);
    const m = new THREE.MeshStandardMaterial({
      color: 0xfff5d8,
      roughness: 0.25,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: 0.12,
    });
    this.matCache.set(key, m);
    this.nightLampMats.push(m);
    return m;
  }

  /** Clear per-city transient registries (clock hands, clotheslines, point lights). */
  resetCityRefs() {
    this.clockHands = [];
    this.clothesLines = [];
    this.nightPointLights = [];
  }

  registerWindowMaterial(mat) {
    if (mat && !this.nightWindowMats.includes(mat)) {
      this.nightWindowMats.push(mat);
      mat.emissiveIntensity = this._nightFactor * 1.35;
    }
  }

  registerLampMaterial(mat) {
    if (mat && !this.nightLampMats.includes(mat)) {
      this.nightLampMats.push(mat);
      mat.emissiveIntensity = 0.12 + this._nightFactor * 1.65;
    }
  }

  /** Updates window/lamp glow and street point lights for Day/Night factor (0 = bright day, 1 = night). */
  setNightFactor(factor) {
    const f = Math.max(0, Math.min(1, factor));
    this._nightFactor = f;
    for (const m of this.nightWindowMats) {
      m.emissiveIntensity = f * 1.35;
    }
    for (const m of this.nightLampMats) {
      m.emissiveIntensity = 0.14 + f * 1.65;
    }
    for (const pl of this.nightPointLights) {
      pl.light.intensity = pl.maxIntensity * f;
      pl.light.visible = f > 0.04;
    }
  }

  /** Syncs all clock faces built by the kit to the given 24-hour decimal clock. */
  setClockHours(hours) {
    this._clockHours = ((hours % 24) + 24) % 24;
    const hr = this._clockHours % 12;
    const min = (this._clockHours - Math.floor(this._clockHours)) * 60;
    const hrAngle = -(hr / 12) * Math.PI * 2;
    const minAngle = -(min / 60) * Math.PI * 2;
    for (const c of this.clockHands) {
      if (c.hourHand) c.hourHand.rotation.z = hrAngle;
      if (c.minHand) c.minHand.rotation.z = minAngle;
    }
  }

  /** Subtle breeze sway on rooftop clotheslines. */
  update(t) {
    for (const cl of this.clothesLines) {
      cl.mesh.rotation.x = Math.sin(t * 2.1 + cl.phase) * 0.14;
    }
  }

  // ---------- Procedural Canvas Textures ----------

  _getShutterTex() {
    const key = 'kit_shutter';
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, y, 128, 3);
      ctx.fillStyle = 'rgba(15,23,42,0.28)';
      ctx.fillRect(0, y + 4, 128, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    this.texCache.set(key, tex);
    return tex;
  }

  getStripedAwningTex(colorA = '#9f2a2b', colorB = '#f5ede0') {
    const key = `kit_awning_${colorA}_${colorB}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    const stripes = 8;
    const sw = c.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, sw, c.height);
    }
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, 'rgba(0,0,0,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  getPaintedSignTex(title, sub = '', bg = '#271e1a', fg = '#f7e5be', border = '#c49642') {
    const key = `kit_sign_${title}_${sub}_${bg}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 144;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 144);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 128);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let sz = sub ? 42 : 48;
    ctx.font = `bold ${sz}px Georgia, serif`;
    while (sz > 20 && ctx.measureText(title).width > 456) {
      sz -= 2;
      ctx.font = `bold ${sz}px Georgia, serif`;
    }
    ctx.fillText(title, 256, sub ? 56 : 74);
    if (sub) {
      ctx.globalAlpha = 0.86;
      ctx.font = '600 21px system-ui, sans-serif';
      ctx.fillText(sub, 256, 102);
      ctx.globalAlpha = 1;
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  getClockDialTex() {
    if (this.textures?.clockDial) return this.textures.clockDial();
    const key = 'kit_clock_dial';
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f6efe0';
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c3c18';
    ctx.lineWidth = 10;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(a);
      ctx.fillStyle = '#1f1914';
      ctx.fillRect(92, -4, 16, 8);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  // ---------- Core Reusable Buildings ----------

  /**
   * Indian residential House:
   * 1–3 floors, flat roof with parapet, overhead water tank, projecting balcony,
   * coloured wooden door, framed glowing windows, and rooftop clothes line.
   */
  createHouse({
    width = 7.4,
    depth = 6.2,
    floors = 2,
    wallColor = 0xe8d5bc,
    trimColor = 0xf4eee4,
    doorColor = 0x2c6e7a,
    balcony = true,
    clothesLine = true,
    waterTank = true,
    seed = 1,
  } = {}) {
    const g = new THREE.Group();
    const floorH = 3.15;
    const totalH = floors * floorH;
    const wallMat = this._std(`house_wall_${wallColor}`, { color: wallColor, roughness: 0.84 });
    const trimMat = this._std(`house_trim_${trimColor}`, { color: trimColor, roughness: 0.72 });
    const doorMat = this._std(`house_door_${doorColor}`, { color: doorColor, roughness: 0.65 });
    const winMat = seed % 2 === 0 ? this.sharedMats.glassNight : this.sharedMats.glassNightWarm;

    // Stone plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.36, 0.34, depth + 0.36), this.sharedMats.stoneDark);
    plinth.position.y = 0.17;
    g.add(plinth);

    // Main body
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, depth), wallMat);
    body.position.y = 0.34 + totalH * 0.5;
    g.add(body);

    // Horizontal floor cornice bands
    for (let f = 1; f <= floors; f++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, 0.18, depth + 0.28), trimMat);
      band.position.y = 0.34 + f * floorH;
      g.add(band);
    }

    // Flat roof parapet walls (4 sides)
    const roofY = 0.34 + totalH + 0.09;
    const parapetH = 0.78;
    const pT = 0.24;
    const pFront = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, parapetH, pT), trimMat);
    pFront.position.set(0, roofY + parapetH * 0.5, depth * 0.5);
    const pBack = pFront.clone();
    pBack.position.z = -depth * 0.5;
    const pLeft = new THREE.Mesh(new THREE.BoxGeometry(pT, parapetH, depth + 0.24), trimMat);
    pLeft.position.set(-width * 0.5, roofY + parapetH * 0.5, 0);
    const pRight = pLeft.clone();
    pRight.position.x = width * 0.5;
    g.add(pFront, pBack, pLeft, pRight);

    // Coloured recessed wooden front door + awning lintel + steps
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.18, 0.72), this.sharedMats.stoneCream);
    step.position.set(0, 0.09, depth * 0.5 + 0.36);
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.38, 0.22), trimMat);
    doorFrame.position.set(0, 1.52, depth * 0.5 + 0.03);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.18, 0.24), doorMat);
    doorLeaf.position.set(0, 1.44, depth * 0.5 + 0.05);
    const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), this.sharedMats.brass);
    doorHandle.position.set(0.38, 1.38, depth * 0.5 + 0.2);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.58), trimMat);
    lintel.position.set(0, 2.76, depth * 0.5 + 0.22);
    g.add(step, doorFrame, doorLeaf, doorHandle, lintel);

    // Framed glowing windows across floors (front & sides)
    const addWin = (wx, wy, wz, rotY = 0) => {
      const wg = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.26, 0.14), this.sharedMats.windowFrame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.04, 0.16), winMat);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.28), trimMat);
      sill.position.y = -0.66;
      const chhajja = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 0.42), trimMat);
      chhajja.position.set(0, 0.68, 0.12);
      wg.add(frame, glass, sill, chhajja);
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      g.add(wg);
    };

    for (let f = 0; f < floors; f++) {
      const wy = 0.34 + f * floorH + 1.68;
      if (f === 0) {
        if (width >= 6.0) {
          addWin(-width * 0.31, wy, depth * 0.5 + 0.02, 0);
          addWin(width * 0.31, wy, depth * 0.5 + 0.02, 0);
        }
      } else {
        addWin(-width * 0.28, wy, depth * 0.5 + 0.02, 0);
        addWin(width * 0.28, wy, depth * 0.5 + 0.02, 0);
        if (width >= 7.8) addWin(0, wy, depth * 0.5 + 0.02, 0);
      }
      // Side windows for depth
      addWin(width * 0.5 + 0.02, wy, 0, Math.PI / 2);
      addWin(-width * 0.5 - 0.02, wy, 0, -Math.PI / 2);
    }

    // Projecting upper-floor balcony with iron railings
    if (balcony && floors >= 2) {
      const bW = Math.min(width * 0.62, 4.4);
      const bY = 0.34 + floorH + 0.05;
      const bZ = depth * 0.5 + 0.62;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.16, 1.24), trimMat);
      slab.position.set(0, bY, bZ);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.08, 0.08), this.sharedMats.iron);
      topRail.position.set(0, bY + 0.92, bZ + 0.54);
      const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.15), this.sharedMats.iron);
      sideRailL.position.set(-bW * 0.5 + 0.04, bY + 0.92, bZ);
      const sideRailR = sideRailL.clone();
      sideRailR.position.x = bW * 0.5 - 0.04;
      g.add(slab, topRail, sideRailL, sideRailR);
      const bars = Math.max(5, Math.floor(bW * 2.2));
      for (let i = 0; i <= bars; i++) {
        const bx = -bW * 0.5 + (i / bars) * bW;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.88, 6), this.sharedMats.iron);
        bar.position.set(bx, bY + 0.46, bZ + 0.54);
        g.add(bar);
      }
    }

    // Rooftop overhead water tank on raised brick stand
    if (waterTank) {
      const tx = -width * 0.25;
      const tz = -depth * 0.2;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 1.15), this.sharedMats.stoneDark);
      stand.position.set(tx, roofY + 0.42, tz);
      const tankMat = seed % 2 === 0 ? this.sharedMats.tankBlue : this.sharedMats.tankPlastic;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 1.15, 12), tankMat);
      tank.position.set(tx, roofY + 1.4, tz);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 0.14, 12), tankMat);
      lid.position.set(tx, roofY + 2.02, tz);
      g.add(stand, tank, lid);
    }

    // Rooftop clothesline with softly swaying colourful fabrics
    if (clothesLine) {
      const cx0 = width * 0.08;
      const cx1 = width * 0.38;
      const cz = -depth * 0.12;
      const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.6, 6), this.sharedMats.iron);
      poleL.position.set(cx0, roofY + 0.8, cz);
      const poleR = poleL.clone();
      poleR.position.x = cx1;
      const lineGroup = new THREE.Group();
      lineGroup.position.set((cx0 + cx1) * 0.5, roofY + 1.48, cz);
      const rope = new THREE.Mesh(new THREE.BoxGeometry(cx1 - cx0, 0.025, 0.025), this.sharedMats.iron);
      lineGroup.add(rope);
      const clothColors = [0xdc2626, 0xf59e0b, 0x2563eb, 0xf5f0e6, 0x0f766e];
      const clothCount = 3;
      for (let i = 0; i < clothCount; i++) {
        const cloth = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.62 + (i % 2) * 0.16, 0.04),
          this._std(`cloth_${clothColors[(seed + i) % clothColors.length]}`, {
            color: clothColors[(seed + i) % clothColors.length],
            roughness: 0.9,
          })
        );
        cloth.position.set((i - 1) * 0.62, -0.34, 0);
        lineGroup.add(cloth);
      }
      g.add(poleL, poleR, lineGroup);
      this.clothesLines.push({ mesh: lineGroup, phase: seed * 1.4 });
    }

    return {
      mesh: g,
      collider: { hw: width * 0.5 + 0.18, hd: depth * 0.5 + 0.25, maxY: totalH + 2.2 },
    };
  }

  /**
   * Neighbourhood Shop:
   * Open front alcove, half-drawn corrugated rolling shutter, striped canvas awning,
   * and painted signboard with original made-up names only.
   */
  createShop({
    name = 'Malwa General',
    sub = 'Provisions & Chai',
    width = 6.8,
    depth = 5.2,
    height = 4.2,
    wallColor = 0xdccbb2,
    awningColor = '#9f2a2b',
    signBg = '#24303c',
    signFg = '#f6e4bc',
    shutterOpen = 0.72,
  } = {}) {
    const g = new THREE.Group();
    const wallMat = this._std(`shop_wall_${wallColor}`, { color: wallColor, roughness: 0.84 });
    const recessMat = this._std('shop_recess', { color: 0x3b2f28, roughness: 0.92 });
    const counterMat = this.sharedMats.woodWarm;

    // Plinth & body shell with open front recess
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.26, depth + 0.5), this.sharedMats.stoneDark);
    plinth.position.y = 0.13;
    const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth - 0.85), wallMat);
    back.position.set(0, 0.26 + height * 0.5, -0.42);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.45, height, 0.95), wallMat);
    sideL.position.set(-width * 0.5 + 0.22, 0.26 + height * 0.5, depth * 0.5 - 0.48);
    const sideR = sideL.clone();
    sideR.position.x = width * 0.5 - 0.22;
    const header = new THREE.Mesh(new THREE.BoxGeometry(width, 1.15, 0.95), wallMat);
    header.position.set(0, 0.26 + height - 0.57, depth * 0.5 - 0.48);
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.26, depth + 0.3), this.sharedMats.stoneCream);
    roofTrim.position.y = 0.26 + height + 0.13;

    // Dark interior backing & wooden service counter
    const alcove = new THREE.Mesh(new THREE.BoxGeometry(width - 0.9, height - 1.1, 0.15), recessMat);
    alcove.position.set(0, 0.26 + (height - 1.1) * 0.5, depth * 0.5 - 0.86);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(width - 1.2, 0.98, 0.62), counterMat);
    counter.position.set(0, 0.75, depth * 0.5 - 0.32);

    // Corrugated rolling shutter (raised to shutterOpen fraction)
    const openingH = height - 1.15;
    const shutterH = Math.max(0.42, openingH * (1 - shutterOpen));
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(width - 0.92, shutterH, 0.12), this.sharedMats.shutterMetal);
    shutter.position.set(0, 0.26 + openingH - shutterH * 0.5, depth * 0.5 - 0.18);

    // Warm interior window glow panel (lights up at dusk/night!)
    const interiorGlow = new THREE.Mesh(new THREE.PlaneGeometry(width - 1.2, openingH * 0.55), this.sharedMats.glassNightWarm);
    interiorGlow.position.set(0, 0.26 + 1.55, depth * 0.5 - 0.77);

    // Striped awning projecting forward
    const awningMat = this._std(`shop_awning_${awningColor}`, {
      map: this.getStripedAwningTex(awningColor, '#f5ede0'),
      roughness: 0.78,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, 0.14, 1.95), awningMat);
    awning.rotation.x = 0.26;
    awning.position.set(0, 0.26 + openingH - 0.05, depth * 0.5 + 0.72);

    // Painted signboard (made-up original name only)
    const signMat = this._std(`shop_sign_${name}_${sub}_${signBg}`, {
      map: this.getPaintedSignTex(name, sub, signBg, signFg, '#c49642'),
      roughness: 0.55,
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(width - 0.35, 1.02, 0.14), signMat);
    sign.position.set(0, 0.26 + height - 0.45, depth * 0.5 + 0.06);

    g.add(plinth, back, sideL, sideR, header, roofTrim, alcove, interiorGlow, counter, shutter, awning, sign);
    return {
      mesh: g,
      collider: { hw: width * 0.5 + 0.2, hd: depth * 0.5 + 0.25, maxY: height + 0.5 },
    };
  }

  // ---------- Architectural Heritage Accents ----------

  /** Tapered multi-tiered Hindu Temple Shikhara with amalaka & kalash finial. */
  createShikhara({ radius = 2.0, height = 6.2, color = 0xd9a875 } = {}) {
    const g = new THREE.Group();
    const stone = this._std(`shikhara_${color}`, { color, roughness: 0.72 });
    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const f = i / tiers;
      const r0 = radius * (1 - f * 0.58);
      const r1 = radius * (1 - (f + 0.22) * 0.58);
      const th = height / tiers;
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, th * 1.05, 8), stone);
      tier.position.y = i * th + th * 0.5;
      tier.rotation.y = Math.PI / 8;
      g.add(tier);
      if (i < 3) {
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          const uru = new THREE.Mesh(new THREE.ConeGeometry(r0 * 0.24, th * 1.15, 6), stone);
          uru.position.set(Math.cos(a) * r0 * 0.76, i * th + th * 0.55, Math.sin(a) * r0 * 0.76);
          g.add(uru);
        }
      }
    }
    const amalaka = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.34, radius * 0.14, 8, 12), this.sharedMats.sandstone);
    amalaka.rotation.x = Math.PI / 2;
    amalaka.position.y = height + 0.12;
    const kalash = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.18, 10, 8), this.sharedMats.brass);
    kalash.position.y = height + 0.48;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.08, 0.75, 8), this.sharedMats.brass);
    spire.position.y = height + 0.95;
    g.add(amalaka, kalash, spire);
    return g;
  }

  /** Domed pavilion Chhatri on carved stone pillars. */
  createChhatri({ radius = 2.4, pillarCount = 4, stoneColor = 0xd9b38c, domeColor = 0xf2ebe0 } = {}) {
    const g = new THREE.Group();
    const stone = this._std(`chhatri_st_${stoneColor}`, { color: stoneColor, roughness: 0.74 });
    const domeMat = this._std(`chhatri_dm_${domeColor}`, { color: domeColor, roughness: 0.5 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.45, radius + 0.65, 0.55, pillarCount * 2), stone);
    plinth.position.y = 0.275;
    g.add(plinth);
    const pillarH = 3.2;
    for (let i = 0; i < pillarCount; i++) {
      const a = (i / pillarCount) * Math.PI * 2 + Math.PI / pillarCount;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, pillarH, 8), stone);
      p.position.set(Math.cos(a) * (radius - 0.25), 0.55 + pillarH * 0.5, Math.sin(a) * (radius - 0.25));
      g.add(p);
    }
    const eaves = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.25, radius + 0.85, 0.42, pillarCount * 2), stone);
    eaves.position.y = 0.55 + pillarH + 0.1;
    const dome = this.createOnionDome({ radius: radius * 0.72, color: domeColor });
    dome.position.y = 0.55 + pillarH + 0.26;
    g.add(eaves, dome);
    return g;
  }

  /** Bulbous Onion Dome on a fluted drum using LatheGeometry. */
  createOnionDome({ radius = 1.6, color = 0xf4eee2 } = {}) {
    const g = new THREE.Group();
    const mat = this._std(`onion_${color}`, { color, roughness: 0.45, metalness: 0.08 });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 0.96, radius * 0.42, 16), mat);
    drum.position.y = radius * 0.21;
    const pts = [
      new THREE.Vector2(0.0, radius * 1.45),
      new THREE.Vector2(radius * 0.16, radius * 1.15),
      new THREE.Vector2(radius * 0.62, radius * 0.88),
      new THREE.Vector2(radius * 1.04, radius * 0.52),
      new THREE.Vector2(radius * 0.92, radius * 0.1),
      new THREE.Vector2(radius * 0.85, 0),
    ];
    const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mat);
    dome.position.y = radius * 0.36;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.1, radius * 0.48, 8), this.sharedMats.brass);
    finial.position.y = radius * 1.98;
    g.add(drum, dome, finial);
    return g;
  }

  /** Traditional Arched Gate flanked by piers and parapet cresting. */
  createArchedGate({ width = 7.4, height = 5.6, color = 0xc99668, title = '' } = {}) {
    const g = new THREE.Group();
    const stone = this._std(`gate_${color}`, { color, roughness: 0.78 });
    const pierW = 1.45;
    const left = new THREE.Mesh(new THREE.BoxGeometry(pierW, height, 1.35), stone);
    left.position.set(-width * 0.5 + pierW * 0.5, height * 0.5, 0);
    const right = left.clone();
    right.position.x = width * 0.5 - pierW * 0.5;
    const span = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 1.55, 1.5), stone);
    span.position.set(0, height + 0.55, 0);
    const archCurve = new THREE.Mesh(
      new THREE.TorusGeometry((width - pierW * 2) * 0.5, 0.28, 8, 20, Math.PI),
      this.sharedMats.stoneCream
    );
    archCurve.position.set(0, height - 1.35, 0);
    const chhatriL = this.createChhatri({ radius: 0.75, pillarCount: 4, stoneColor: color, domeColor: 0xf4eee2 });
    chhatriL.position.set(-width * 0.5 + pierW * 0.5, height + 1.3, 0);
    const chhatriR = chhatriL.clone();
    chhatriR.position.x = width * 0.5 - pierW * 0.5;
    g.add(left, right, span, archCurve, chhatriL, chhatriR);
    if (title) {
      const signMat = this._std(`gate_sign_${title}`, {
        map: this.getPaintedSignTex(title, '', '#2a1f1b', '#f6e4bc', '#c49642'),
      });
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(width - 1.6, 0.85, 0.12), signMat);
      plaque.position.set(0, height + 0.55, 0.78);
      g.add(plaque);
    }
    return g;
  }

  /** Corbelled Jharokha Balcony with jali balustrade & bangla hood. */
  createJharokhaBalcony({ width = 1.9, color = 0xc99668 } = {}) {
    const g = new THREE.Group();
    const stone = this._std(`jharokha_${color}`, { color, roughness: 0.76 });
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.15, 0.28, 0.85), stone);
    corbel.position.set(0, 0, 0.35);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.65, 0.12), this.sharedMats.stoneCream);
    rail.position.set(0, 0.45, 0.72);
    const win = new THREE.Mesh(new THREE.BoxGeometry(width * 0.68, 1.05, 0.14), this.sharedMats.glassNightWarm);
    win.position.set(0, 1.15, 0.12);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.64, width * 0.74, 0.45, 12, 1, false, 0, Math.PI), stone);
    hood.rotation.z = Math.PI / 2;
    hood.rotation.y = Math.PI / 2;
    hood.position.set(0, 1.95, 0.32);
    g.add(corbel, rail, win, hood);
    return g;
  }

  /** Live Clock Face synced to the active Day/Night clock hours. */
  createClockFace({ radius = 0.92 } = {}) {
    const g = new THREE.Group();
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.08, 8, 24), this.sharedMats.brass);
    const faceMat = this._std('kit_clock_face_mat', { map: this.getClockDialTex(), roughness: 0.38 });
    const face = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.96, 24), faceMat);
    face.position.z = 0.02;
    const hourPivot = new THREE.Group();
    hourPivot.position.z = 0.05;
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.08, radius * 0.52, 0.03), this.sharedMats.iron);
    hourHand.position.y = radius * 0.22;
    hourPivot.add(hourHand);
    const minPivot = new THREE.Group();
    minPivot.position.z = 0.07;
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.055, radius * 0.74, 0.03), this.sharedMats.iron);
    minHand.position.y = radius * 0.33;
    minPivot.add(minHand);
    g.add(bezel, face, hourPivot, minPivot);
    this.clockHands.push({ hourHand: hourPivot, minHand: minPivot });
    return g;
  }

  // ---------- Reusable Props ----------

  /** Distinct silhouettes for Neem, Peepal, and Mango trees. */
  createTree(species = 'neem', { scale = 1.0 } = {}) {
    const g = new THREE.Group();
    if (species === 'peepal') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 3.6, 8), this.sharedMats.trunkPale);
      trunk.position.y = 1.8;
      const cMain = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), this.sharedMats.foliagePeepal);
      cMain.scale.set(1.28, 0.78, 1.24);
      cMain.position.set(0, 4.4, 0);
      const cSub = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), this.sharedMats.foliagePeepal);
      cSub.position.set(1.45, 3.9, 0.5);
      const cSub2 = cSub.clone();
      cSub2.position.set(-1.35, 4.0, -0.45);
      g.add(trunk, cMain, cSub, cSub2);
    } else if (species === 'mango') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 2.7, 8), this.sharedMats.trunkDark);
      trunk.position.y = 1.35;
      const crown = new THREE.Mesh(new THREE.SphereGeometry(2.35, 12, 10), this.sharedMats.foliageMango);
      crown.scale.set(1.08, 0.94, 1.05);
      crown.position.y = 3.95;
      g.add(trunk, crown);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), this.sharedMats.mangoFruit);
        m.position.set(Math.cos(a) * 1.9, 3.15 + (i % 2) * 0.4, Math.sin(a) * 1.9);
        g.add(m);
      }
    } else {
      // Neem: airy tiered feathery canopy
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 3.4, 7), this.sharedMats.trunkDark);
      trunk.position.y = 1.7;
      g.add(trunk);
      const puffs = [
        [0, 4.4, 0, 1.85, 0.72],
        [1.1, 3.9, 0.5, 1.35, 0.65],
        [-1.05, 4.0, -0.4, 1.3, 0.65],
        [0.2, 5.2, -0.25, 1.25, 0.62],
      ];
      puffs.forEach(([x, y, z, r, sy]) => {
        const pf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), this.sharedMats.foliageNeem);
        pf.scale.set(1.12, sy, 1.08);
        pf.position.set(x, y, z);
        g.add(pf);
      });
    }
    g.scale.setScalar(scale);
    return g;
  }

  /** Heritage Street Lamp with glowing globe hooked to the Day/Night system. */
  createStreetLamp({ height = 4.6, withPointLight = false } = {}) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.55, 8), this.sharedMats.lampPole);
    base.position.y = 0.275;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, height, 8), this.sharedMats.lampPole);
    pole.position.y = height * 0.5;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), this.sharedMats.lampPole);
    arm.position.set(0.38, height - 0.12, 0);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), this.sharedMats.lampGlobe);
    globe.position.set(0.76, height - 0.26, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.18, 8), this.sharedMats.lampPole);
    cap.position.set(0.76, height - 0.04, 0);
    g.add(base, pole, arm, globe, cap);
    if (withPointLight && !this._isLowPerf) {
      const pl = new THREE.PointLight(0xffcb78, 0, 14, 2);
      pl.position.set(0.76, height - 0.35, 0);
      pl.visible = this._nightFactor > 0.04;
      g.add(pl);
      this.nightPointLights.push({ light: pl, maxIntensity: 2.2 });
    }
    return g;
  }

  /** Slatted teak wood & cast-iron bench registered for bench-eating interactions. */
  createTeakBench(length = 2.4) {
    const g = new THREE.Group();
    [-length * 0.42, length * 0.42].forEach((x) => {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), this.sharedMats.iron);
      legF.position.set(x, 0.24, -0.22);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.08), this.sharedMats.iron);
      legB.position.set(x, 0.48, 0.24);
      g.add(legF, legB);
    });
    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(length, 0.055, 0.14), this.sharedMats.woodWarm);
      slat.position.set(0, 0.49, -0.2 + i * 0.18);
      g.add(slat);
    }
    for (let i = 0; i < 2; i++) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(length, 0.14, 0.05), this.sharedMats.woodWarm);
      back.position.set(0, 0.72 + i * 0.18, 0.24);
      g.add(back);
    }
    g.userData.isSeatBench = true;
    g.userData.benchLength = length;
    return g;
  }

  /** Roadside Tea Stall with kettle, kulhad cups, and striped awning. */
  createTeaStall({ name = 'Chai Junction' } = {}) {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.98, 1.35), this.sharedMats.woodWarm);
    counter.position.y = 0.49;
    const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), this.sharedMats.brass);
    kettle.position.set(-0.6, 1.15, 0);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.26, 6), this.sharedMats.brass);
    spout.rotation.z = -0.8;
    spout.position.set(-0.4, 1.24, 0);
    for (let i = 0; i < 4; i++) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.11, 7), this.sharedMats.terracotta);
      cup.position.set(0.35 + i * 0.18, 1.04, 0.15);
      g.add(cup);
    }
    [-1.3, 1.3].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.6, 6), this.sharedMats.iron);
      p.position.set(px, 1.3, -0.58);
      g.add(p);
    });
    const awningMat = this._std('kit_tea_awning', { map: this.getStripedAwningTex('#b45309', '#fff6e0'), roughness: 0.8 });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 2.0), awningMat);
    roof.rotation.x = 0.2;
    roof.position.set(0, 2.58, 0.06);
    const signMat = this._std(`kit_tea_sign_${name}`, {
      map: this.getPaintedSignTex(name, 'Fresh Masala Chai', '#3f2214', '#ffe5a3', '#d4a437'),
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.56, 0.08), signMat);
    sign.position.set(0, 2.86, 0.88);
    g.add(counter, kettle, spout, roof, sign);
    return g;
  }

  /** Parked township Auto Rickshaw prop. */
  createAutoRickshaw() {
    const g = new THREE.Group();
    const green = this._std('kit_auto_green', { color: 0x15803d, roughness: 0.45 });
    const yellow = this._std('kit_auto_yellow', { color: 0xfacc15, roughness: 0.42 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 2.0), green);
    body.position.y = 0.62;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.68, 1.88), yellow);
    hood.position.set(0, 1.26, -0.05);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.45, 0.08), this.sharedMats.glassNight);
    ws.position.set(0, 1.15, 0.9);
    g.add(body, hood, ws);
    [[0, 0.82], [-0.54, -0.68], [0.54, -0.68]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10), this.sharedMats.iron);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.24, wz);
      g.add(w);
    });
    return g;
  }

  /** Parked Scooter prop. */
  createScooter(color = 0x0284c7) {
    const g = new THREE.Group();
    const mat = this._std(`kit_scooter_${color}`, { color, roughness: 0.38 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 1.38), mat);
    deck.position.y = 0.36;
    const front = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.78, 0.24), mat);
    front.position.set(0, 0.72, 0.56);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.08), this.sharedMats.iron);
    bar.position.set(0, 1.1, 0.56);
    [-0.48, 0.48].forEach((wz) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 10), this.sharedMats.iron);
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.19, wz);
      g.add(w);
    });
    g.add(deck, front, bar);
    return g;
  }

  /** Static township Bus prop for stands & depots. */
  createStaticBus(color = 0x9f1239) {
    const g = new THREE.Group();
    const bodyMat = this._std(`kit_bus_${color}`, { color, roughness: 0.42 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.45, 7.6), bodyMat);
    body.position.y = 1.65;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 7.4), this.sharedMats.stoneCream);
    roof.position.y = 2.95;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.88, 6.2), this.sharedMats.glassNight);
    glass.position.y = 2.02;
    g.add(body, roof, glass);
    [[-1.25, 2.1], [1.25, 2.1], [-1.25, -2.1], [1.25, -2.1]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12), this.sharedMats.iron);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.46, wz);
      g.add(w);
    });
    return g;
  }

  // ---------- InstancedMesh Batch Builders (mid-range phone friendly) ----------

  /**
   * Batches repeated trees (trunks + canopies) with per-instance color tint & ±15% scale variation.
   * entries: [{ x, z, species: 'neem'|'peepal'|'mango', scale?: number }]
   */
  addInstancedTrees(group, entries = []) {
    if (!entries.length) return;
    const count = entries.length;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 3.2, 7);
    const crownGeo = new THREE.DodecahedronGeometry(2.05, 1);
    const trunkIM = new THREE.InstancedMesh(trunkGeo, this.sharedMats.trunkDark, count);
    const crownIM = new THREE.InstancedMesh(
      crownGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
      count
    );
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const palette = { neem: 0x3b7a3d, peepal: 0x4f8e44, mango: 0x2d6435 };

    entries.forEach((e, i) => {
      const s = (e.scale ?? 1) * (0.88 + ((i * 37) % 100) / 380);
      dummy.position.set(e.x, 1.6 * s, e.z);
      dummy.rotation.set(0, (i * 1.9) % (Math.PI * 2), 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkIM.setMatrixAt(i, dummy.matrix);

      const sp = e.species || 'neem';
      dummy.position.set(e.x, (sp === 'mango' ? 3.5 : 3.9) * s, e.z);
      dummy.scale.set(
        s * (sp === 'peepal' ? 1.24 : 1.05),
        s * (sp === 'neem' ? 0.78 : 0.94),
        s * (sp === 'peepal' ? 1.18 : 1.02)
      );
      dummy.updateMatrix();
      crownIM.setMatrixAt(i, dummy.matrix);

      col.setHex(palette[sp] || 0x3b7a3d);
      col.offsetHSL(0, 0, (((i * 19) % 10) - 5) * 0.015);
      crownIM.setColorAt(i, col);
    });
    trunkIM.instanceMatrix.needsUpdate = true;
    crownIM.instanceMatrix.needsUpdate = true;
    if (crownIM.instanceColor) crownIM.instanceColor.needsUpdate = true;
    trunkIM.castShadow = !this._isLowPerf;
    crownIM.castShadow = !this._isLowPerf;
    crownIM.receiveShadow = true;
    group.add(trunkIM, crownIM);
  }

  /**
   * Batches repeated street lamps (poles + glowing night globes).
   * entries: [{ x, z, rotY?: number, height?: number }]
   */
  addInstancedLamps(group, entries = []) {
    if (!entries.length) return;
    const count = entries.length;
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.1, 4.4, 7);
    const globeGeo = new THREE.SphereGeometry(0.24, 9, 8);
    const poleIM = new THREE.InstancedMesh(poleGeo, this.sharedMats.lampPole, count);
    const globeIM = new THREE.InstancedMesh(globeGeo, this.sharedMats.lampGlobe, count);
    const dummy = new THREE.Object3D();
    entries.forEach((e, i) => {
      const h = e.height || 4.4;
      dummy.position.set(e.x, h * 0.5, e.z);
      dummy.rotation.set(0, e.rotY || 0, 0);
      dummy.scale.set(1, h / 4.4, 1);
      dummy.updateMatrix();
      poleIM.setMatrixAt(i, dummy.matrix);

      dummy.position.set(e.x, h + 0.14, e.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      globeIM.setMatrixAt(i, dummy.matrix);
    });
    poleIM.instanceMatrix.needsUpdate = true;
    globeIM.instanceMatrix.needsUpdate = true;
    group.add(poleIM, globeIM);
  }

  /**
   * Batches distant/background repeated township houses with instanced walls, parapets & glowing windows.
   * entries: [{ x, z, rotY, w, h, d, color }]
   */
  addInstancedHouses(group, entries = []) {
    if (!entries.length) return;
    const count = entries.length;
    const bodyIM = new THREE.InstancedMesh(
      this._boxGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
      count
    );
    const roofIM = new THREE.InstancedMesh(this._boxGeo, this.sharedMats.stoneCream, count);
    const tankIM = new THREE.InstancedMesh(this._cylGeo, this.sharedMats.tankPlastic, count);
    const winIM = new THREE.InstancedMesh(this._planeGeo, this.sharedMats.glassNight, count * 2);

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    entries.forEach((e, i) => {
      const w = e.w || 6.4;
      const h = e.h || (e.floors || 2) * 3.1;
      const d = e.d || 5.4;
      const ry = e.rotY || 0;
      dummy.position.set(e.x, h * 0.5, e.z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      bodyIM.setMatrixAt(i, dummy.matrix);
      col.setHex(e.color || 0xe3d1b8);
      bodyIM.setColorAt(i, col);

      dummy.position.set(e.x, h + 0.32, e.z);
      dummy.scale.set(w + 0.28, 0.64, d + 0.28);
      dummy.updateMatrix();
      roofIM.setMatrixAt(i, dummy.matrix);

      dummy.position.set(e.x - Math.cos(ry) * (w * 0.22), h + 1.0, e.z + Math.sin(ry) * (w * 0.22));
      dummy.scale.set(0.5, 0.9, 0.5);
      dummy.updateMatrix();
      tankIM.setMatrixAt(i, dummy.matrix);

      const sinR = Math.sin(ry);
      const cosR = Math.cos(ry);
      [-w * 0.24, w * 0.24].forEach((ox, wi) => {
        const wx = e.x + ox * cosR + (d * 0.5 + 0.04) * sinR;
        const wz = e.z - ox * sinR + (d * 0.5 + 0.04) * cosR;
        dummy.position.set(wx, Math.min(h - 1.1, 2.2 + (i % 2) * 2.5), wz);
        dummy.rotation.set(0, ry, 0);
        dummy.scale.set(0.95, 1.05, 1);
        dummy.updateMatrix();
        winIM.setMatrixAt(i * 2 + wi, dummy.matrix);
      });
    });

    bodyIM.instanceMatrix.needsUpdate = true;
    roofIM.instanceMatrix.needsUpdate = true;
    tankIM.instanceMatrix.needsUpdate = true;
    winIM.instanceMatrix.needsUpdate = true;
    if (bodyIM.instanceColor) bodyIM.instanceColor.needsUpdate = true;
    bodyIM.receiveShadow = true;
    group.add(bodyIM, roofIM, tankIM, winIM);
  }

  /** Batches repeated decorative fence/railing posts along segments. */
  addInstancedRailings(group, entries = []) {
    if (!entries.length) return;
    const postGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.92, 6);
    const im = new THREE.InstancedMesh(postGeo, this.sharedMats.iron, entries.length);
    const dummy = new THREE.Object3D();
    entries.forEach((e, i) => {
      dummy.position.set(e.x, 0.46, e.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, e.h ? e.h / 0.92 : 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
  }

  dispose() {
    this.texCache.forEach((t) => t.dispose());
    this.texCache.clear();
    this.matCache.forEach((m) => m.dispose());
    this.matCache.clear();
    this._boxGeo.dispose();
    this._cylGeo.dispose();
    this._sphereGeo.dispose();
    this._planeGeo.dispose();
  }
}
