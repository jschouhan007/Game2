import * as THREE from 'three';

/**
 * High-detail sunlit European / Medieval town lane builder.
 * Upgrades the main street into a cobbled village lane with 6 fully explorable
 * artisan stores & guildhall interiors, pitched clay/slate gable roofs,
 * half-timbered upper stories, shutters, flower boxes, wrought-iron blade signs,
 * festive overhead bunting, stone west gatehouse, and carved village fountain.
 *
 * Strictly zero fog, zero bloom, zero emissive glow (crisp bright daylight).
 */
export class EuropeanLaneBuilder {
  constructor(venue) {
    this.v = venue;
    this.pbr = venue.pbr;
    this.root = venue.root;
    this.swayingSigns = [];
    this.clockHands = [];
    this.banners = [];
    this.waterMesh = null;
    this.waterSpout = null;
  }

  _box(w, h, d, mat, x, y, z, { cast = false, recv = true, parent = this.root } = {}) {
    return this.v._box(w, h, d, mat, x, y, z, { cast, recv, parent });
  }

  _col(x0, x1, z0, z1, y0 = 0, y1 = 5.0, blockCam = true, tag = '') {
    this.v._addCol(x0, x1, z0, z1, y0, y1, blockCam, tag);
  }

  _addGableRoof(x, y, z, w, d, ridgeH, tileMat, gableMat, { overhang = 0.5, chimney = false, dormer = false, facing = 'z' } = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (facing === 'x') g.rotation.y = Math.PI / 2;

    const hw = w * 0.5;
    const slopeLen = Math.hypot(hw + overhang, ridgeH);
    const angle = Math.atan2(ridgeH, hw + overhang);
    const roofD = d + overhang * 2;
    const bargeMat = this.pbr.woodPlanks('#3c2719', [2, 1]);

    // Left & right pitched roof planes
    const rL = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, roofD), tileMat);
    rL.position.set(-(hw + overhang) * 0.5, ridgeH * 0.5, 0);
    rL.rotation.z = angle;
    rL.castShadow = true; rL.receiveShadow = true;

    const rR = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, roofD), tileMat);
    rR.position.set((hw + overhang) * 0.5, ridgeH * 0.5, 0);
    rR.rotation.z = -angle;
    rR.castShadow = true; rR.receiveShadow = true;

    // Carved ridge beam cap
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, roofD + 0.14), bargeMat);
    ridge.position.set(0, ridgeH + 0.08, 0);
    ridge.castShadow = true;

    // Triangular front & back gable end walls
    const triShape = new THREE.Shape();
    triShape.moveTo(-hw, 0);
    triShape.lineTo(hw, 0);
    triShape.lineTo(0, ridgeH);
    triShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.36, bevelEnabled: false });
    const gFront = new THREE.Mesh(gableGeo, gableMat);
    gFront.position.set(0, 0, d * 0.5 - 0.36);
    gFront.castShadow = true; gFront.receiveShadow = true;
    const gBack = new THREE.Mesh(gableGeo, gableMat);
    gBack.position.set(0, 0, -d * 0.5);
    gBack.castShadow = true; gBack.receiveShadow = true;

    // Timber bargeboard fascia trim on front gable + carved brass/wood spire finial
    for (const s of [-1, 1]) {
      const barge = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.24, 0.18), bargeMat);
      barge.position.set(s * (hw + overhang) * 0.5, ridgeH * 0.5 - 0.04, d * 0.5 + overhang - 0.06);
      barge.rotation.z = -s * angle;
      g.add(barge);
    }
    // Carved storybook gable finial at front peak
    const finialPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.85, 8), this.pbr.brass());
    finialPost.position.set(0, ridgeH + 0.52, d * 0.5 + overhang - 0.04);
    const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), this.pbr.brass());
    finialOrb.position.set(0, ridgeH + 0.82, d * 0.5 + overhang - 0.04);
    const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 8), this.pbr.brass());
    finialTip.position.set(0, ridgeH + 1.08, d * 0.5 + overhang - 0.04);
    g.add(rL, rR, ridge, gFront, gBack, finialPost, finialOrb, finialTip);

    // Optional stone/brick chimney stack with twin terracotta pots
    if (chimney) {
      const chimMat = this.pbr.brickFacade('#7c4638', [1, 2]);
      const capMat = this.pbr.dressedStone('#d4c9b8', [1, 1]);
      const cx = hw * 0.55;
      const cz = -d * 0.18;
      this._box(1.15, ridgeH + 1.4, 1.15, chimMat, cx, ridgeH * 0.5 + 0.55, cz, { cast: true, parent: g });
      this._box(1.38, 0.2, 1.38, capMat, cx, ridgeH + 1.3, cz, { parent: g });
      const potMat = new THREE.MeshStandardMaterial({ color: 0xa8553b, roughness: 0.78 });
      for (const px of [-0.26, 0.26]) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.52, 10), potMat);
        pot.position.set(cx + px, ridgeH + 1.62, cz);
        pot.castShadow = true;
        g.add(pot);
      }
    }

    // Optional pitched roof dormer window
    if (dormer) {
      const dm = new THREE.Group();
      dm.position.set(-hw * 0.38, ridgeH * 0.38, d * 0.22);
      this._box(1.5, 1.25, 1.5, gableMat, 0, 0.5, 0, { cast: true, parent: dm });
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.85),
        new THREE.MeshStandardMaterial({ color: 0x3b4956, roughness: 0.22, metalness: 0.18 })
      );
      win.position.set(0, 0.5, 0.77);
      const dmCapL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.75), tileMat);
      dmCapL.position.set(-0.46, 1.32, 0.05); dmCapL.rotation.z = 0.55;
      const dmCapR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.75), tileMat);
      dmCapR.position.set(0.46, 1.32, 0.05); dmCapR.rotation.z = -0.55;
      dm.add(win, dmCapL, dmCapR);
      g.add(dm);
    }

    this.root.add(g);
    return g;
  }

  _addShutteredWindow(x, y, z, w, h, rotY, shutterHex = '#3b5847', flowerHexes = [0xc93b47, 0xe8a838], customGlassMat = null) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const stone = this.pbr.dressedStone('#dfd5c3', [1, 1]);
    const wood = this.pbr.woodPlanks('#3f291c', [1, 1]);
    const shutMat = this.pbr.woodPlanks(shutterHex, [1, 1]);
    const glassMat = customGlassMat || new THREE.MeshStandardMaterial({ color: 0x455869, roughness: 0.18, metalness: 0.24 });

    // Sandstone sill, lintel & decorative keystone arch block
    this._box(w + 0.36, 0.18, 0.3, stone, 0, -h * 0.5 - 0.06, 0.07, { parent: g });
    this._box(w + 0.34, 0.22, 0.26, stone, 0, h * 0.5 + 0.08, 0.06, { parent: g });
    this._box(0.28, 0.34, 0.3, stone, 0, h * 0.5 + 0.12, 0.08, { parent: g });
    // Dark casement surround & detailed painted display or leaded glass panes
    this._box(w + 0.14, h + 0.14, 0.14, wood, 0, 0, 0.01, { parent: g });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), glassMat);
    pane.position.set(0, 0, 0.086);
    g.add(pane);
    // Crisp mullion crossbars (outer bars for authentic European multi-pane look)
    this._box(0.055, h, 0.1, wood, 0, 0, 0.085, { parent: g });
    this._box(w, 0.055, 0.1, wood, 0, 0, 0.085, { parent: g });

    // Open painted louvered wooden shutters with decorative panel trim
    const sw = w * 0.44;
    for (const s of [-1, 1]) {
      const sx = s * (w * 0.5 + sw * 0.5 + 0.06);
      const sh = this._box(sw, h + 0.06, 0.07, shutMat, sx, 0, 0.09, { cast: true, parent: g });
      sh.rotation.y = s * -0.18;
      // Decorative bright trim bar across shutter center
      const trim = this._box(sw * 0.84, 0.07, 0.09, stone, sx, 0, 0.1, { parent: g });
      trim.rotation.y = s * -0.18;
      // Diamond wooden cutout motif at top of shutter
      const dia = this._box(sw * 0.3, sw * 0.3, 0.09, wood, sx, h * 0.28, 0.105, { parent: g });
      dia.rotation.z = Math.PI / 4;
      dia.rotation.y = s * -0.18;
    }

    // Window flower box filled with lush greens & bright daytime blooms
    if (flowerHexes && flowerHexes.length > 0) {
      this._box(w + 0.16, 0.24, 0.28, this.pbr.woodPlanks('#5c3823', [1, 1]), 0, -h * 0.5 - 0.02, 0.25, { cast: true, parent: g });
      this._box(w + 0.2, 0.05, 0.31, stone, 0, -h * 0.5 + 0.1, 0.25, { parent: g });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8042, roughness: 0.82 });
      const count = Math.max(5, Math.floor(w * 4.2));
      for (let i = 0; i < count; i++) {
        const fx = -w * 0.44 + (i / Math.max(1, count - 1)) * w * 0.88;
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), leafMat);
        leaf.position.set(fx, -h * 0.5 + 0.14, 0.27 + (i % 2) * 0.05);
        g.add(leaf);
        const col = flowerHexes[i % flowerHexes.length];
        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.088, 8, 8),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
        );
        bloom.position.set(fx + ((i % 2) - 0.5) * 0.06, -h * 0.5 + 0.25, 0.29);
        g.add(bloom);
      }
    }
    this.root.add(g);
    return g;
  }

  _addJulietBalcony(x, y, z, w, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const iron = this.pbr.darkIron();
    const brass = this.pbr.brass();
    // Top & bottom wrought-iron rails
    this._box(w + 0.36, 0.06, 0.38, iron, 0, 0, 0.2, { cast: true, parent: g });
    this._box(w + 0.38, 0.055, 0.055, iron, 0, 0.68, 0.37, { parent: g });
    this._box(0.055, 0.055, 0.38, iron, -(w + 0.36) * 0.5, 0.68, 0.19, { parent: g });
    this._box(0.055, 0.055, 0.38, iron, (w + 0.36) * 0.5, 0.68, 0.19, { parent: g });
    // Vertical balusters with gilded brass finials
    const bars = Math.max(5, Math.floor(w * 3.5));
    for (let i = 0; i <= bars; i++) {
      const bx = -(w + 0.28) * 0.5 + (i / bars) * (w + 0.28);
      this._box(0.032, 0.68, 0.032, iron, bx, 0.34, 0.37, { parent: g });
      if (i % 2 === 0) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), brass);
        dot.position.set(bx, 0.34, 0.37);
        g.add(dot);
      }
    }
    this.root.add(g);
  }

  _addHangingFlowerBasket(x, y, z, rotY = 0, flowerHexes = [0xe8486c, 0xf5be38, 0xfaf2e6]) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const iron = this.pbr.darkIron();
    this._box(0.06, 0.28, 0.05, iron, 0, 0, 0.02, { parent: g });
    this._box(0.045, 0.045, 0.62, iron, 0, 0.12, 0.31, { parent: g });
    // Hanging chains & woven coconut basket
    const basket = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), this.pbr.woodPlanks('#7d5131', [1, 1]));
    basket.position.set(0, -0.22, 0.56);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), iron);
    chain.position.set(0, -0.05, 0.56);
    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), new THREE.MeshStandardMaterial({ color: 0x3b8042, roughness: 0.85 }));
    foliage.scale.set(1.15, 0.72, 1.15);
    foliage.position.set(0, -0.14, 0.56);
    g.add(basket, chain, foliage);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.082, 8, 8),
        new THREE.MeshStandardMaterial({ color: flowerHexes[i % flowerHexes.length], roughness: 0.62 })
      );
      b.position.set(Math.cos(a) * 0.2, -0.1 + (i % 2) * 0.08, 0.56 + Math.sin(a) * 0.2);
      g.add(b);
    }
    this.root.add(g);
  }

  _addCopperDownspout(x, z, h = 8.1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const copper = new THREE.MeshStandardMaterial({ color: 0x6e4a38, roughness: 0.42, metalness: 0.68 });
    const patina = new THREE.MeshStandardMaterial({ color: 0x4f7868, roughness: 0.55, metalness: 0.45 });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, h, 8), copper);
    pipe.position.y = h * 0.5; pipe.castShadow = true;
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.09, 0.34, 8), patina);
    hopper.position.y = h - 0.12;
    g.add(pipe, hopper);
    for (let ry = 1.2; ry < h - 0.6; ry += 2.0) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 10), this.pbr.darkIron());
      band.rotation.x = Math.PI / 2; band.position.y = ry;
      g.add(band);
    }
    this.root.add(g);
  }

  _addClimbingVines(x, z, h = 3.8, rotY = 0, bloomHex = 0xe8486c) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x35753d, roughness: 0.84 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x423020, roughness: 0.9 });
    const bloomMat = new THREE.MeshStandardMaterial({ color: bloomHex, roughness: 0.62 });
    const steps = Math.floor(h * 3.5);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const vx = Math.sin(t * 7.5) * 0.24;
      const vy = 0.25 + t * (h - 0.3);
      const stem = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), stemMat);
      stem.position.set(vx, vy, 0.04);
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), leafMat);
      leaf.scale.set(1.2, 0.72, 0.45);
      leaf.position.set(vx + (i % 2 === 0 ? 0.12 : -0.12), vy, 0.07);
      g.add(stem, leaf);
      if (i % 3 === 1) {
        const rose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 7), bloomMat);
        rose.position.set(vx + (i % 2 === 0 ? -0.06 : 0.06), vy + 0.04, 0.12);
        g.add(rose);
      }
    }
    this.root.add(g);
  }

  _addFramedArt(x, y, z, w, h, rotY, subject = 'village') {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = rotY;
    const frame = this._box(w + 0.18, h + 0.18, 0.08, this.pbr.brass(), 0, 0, 0, { cast: true, parent: g });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.pbr.framedPainting(subject));
    art.position.z = 0.045;
    g.add(art);
    void frame;
    this.root.add(g);
  }

  _addBarrelOrCrate(x, z, type = 'barrel') {
    const wood = this.pbr.woodPlanks('#6e482b', [1, 1]);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    if (type === 'barrel') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.88, 14), wood);
      body.position.y = 0.44; body.castShadow = true; body.receiveShadow = true;
      g.add(body);
      for (const hy of [0.16, 0.44, 0.72]) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(hy === 0.44 ? 0.315 : 0.3, 0.018, 6, 14), this.pbr.darkIron());
        hoop.rotation.x = Math.PI / 2; hoop.position.y = hy;
        g.add(hoop);
      }
    } else {
      this._box(0.72, 0.56, 0.54, wood, 0, 0.28, 0, { cast: true, parent: g });
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: 0x3b8042, roughness: 0.85 }));
      leaf.position.set(-0.14, 0.62, 0);
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshStandardMaterial({ color: 0xe8486c, roughness: 0.65 }));
      b1.position.set(0.14, 0.62, 0.06);
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf5be38, roughness: 0.65 }));
      b2.position.set(0.02, 0.68, -0.08);
      g.add(leaf, b1, b2);
    }
    this.root.add(g);
    this._col(x - 0.38, x + 0.38, z - 0.38, z + 0.38, 0, 0.9, false);
  }

  _addHangingSign(x, y, z, rotY, title, sub, bg = '#2b2019', fg = '#f6e7c4') {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const iron = this.pbr.darkIron();
    // Wall plate + cantilevered iron arm + diagonal curl brace
    this._box(0.14, 0.58, 0.08, iron, 0, 0, 0.02, { parent: g });
    this._box(0.06, 0.06, 1.35, iron, 0, 0.22, 0.68, { parent: g });
    const brace = this._box(0.045, 0.045, 0.86, iron, 0, -0.02, 0.36, { parent: g });
    brace.rotation.x = -0.68;

    const pivot = new THREE.Group();
    pivot.position.set(0, 0.19, 0.84);
    for (const cz of [-0.34, 0.34]) {
      this._box(0.025, 0.26, 0.025, iron, 0, -0.13, cz, { parent: pivot });
    }
    const boardMat = this.pbr.signTexture(title, { bg, fg, sub, border: '#c99b4a', width: 384, height: 192 });
    const frame = this._box(0.08, 0.74, 1.08, this.pbr.woodPlanks('#3b2517', [1, 1]), 0, -0.6, 0, { cast: true, parent: pivot });
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.66), boardMat);
    f1.rotation.y = Math.PI / 2; f1.position.set(0.044, -0.6, 0);
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.66), boardMat);
    f2.rotation.y = -Math.PI / 2; f2.position.set(-0.044, -0.6, 0);
    pivot.add(f1, f2);
    void frame;
    g.add(pivot);
    this.swayingSigns.push(pivot);
    this.root.add(g);
    return g;
  }

  _addExteriorLantern(x, y, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const iron = this.pbr.darkIron();
    this._box(0.08, 0.36, 0.06, iron, 0, 0, 0.02, { parent: g });
    this._box(0.05, 0.05, 0.42, iron, 0, 0.14, 0.22, { parent: g });
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 6), iron);
    cap.position.set(0, -0.02, 0.38);
    // Unlit clear matte glass pane (zero glow in crisp daylight)
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.09, 0.28, 6),
      this.pbr.glass(0xdbe6ec, 0.45)
    );
    body.position.set(0, -0.18, 0.38);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.04, 0.08, 6), iron);
    base.position.set(0, -0.34, 0.38);
    g.add(cap, body, base);
    this.root.add(g);
  }

  _addArchDoorway(x, y, z, w, h, rotY, doorHex, label = '') {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const stone = this.pbr.dressedStone('#dcd2c0', [1, 1]);
    // Carved stone jambs + lintel + keystone
    this._box(0.32, h + 0.1, 0.46, stone, -w * 0.5 - 0.14, h * 0.5, 0, { cast: true, parent: g });
    this._box(0.32, h + 0.1, 0.46, stone, w * 0.5 + 0.14, h * 0.5, 0, { cast: true, parent: g });
    this._box(w + 0.6, 0.32, 0.5, stone, 0, h + 0.12, 0, { cast: true, parent: g });
    this._box(0.46, 0.44, 0.56, stone, 0, h + 0.18, 0.02, { parent: g });

    // Open heavy timber paneled door swung neatly inward
    const doorMat = this.pbr.woodPlanks(doorHex, [1, 2]);
    const leaf = this._box(w * 0.46, h - 0.08, 0.1, doorMat, -w * 0.46, h * 0.5, -w * 0.25, { cast: true, parent: g });
    leaf.rotation.y = 1.25;
    const leafR = this._box(w * 0.46, h - 0.08, 0.1, doorMat, w * 0.46, h * 0.5, -w * 0.25, { cast: true, parent: g });
    leafR.rotation.y = -1.25;
    // Iron hinges & handles on left door
    this._box(0.08, 0.08, 0.14, this.pbr.brass(), -w * 0.36, 1.1, -w * 0.42, { parent: g });

    if (label) {
      const sm = this.pbr.signTexture(label, { bg: '#201a16', fg: '#f6dfb2', border: '#c49746', width: 512, height: 112 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(4.8, w + 2.4), 0.92), sm);
      sign.position.set(0, h + 0.95, 0.22);
      g.add(sign);
    }
    this.root.add(g);
    return g;
  }

  _addCafeTableSet(x, z, parasolHex = null) {
    const iron = this.pbr.darkIron();
    const marble = this.pbr.lobbyMarble([1, 1]);
    const wood = this.pbr.woodPlanks('#5c3c26', [1, 1]);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    // Round bistro table
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 18), marble);
    top.position.y = 0.78; top.castShadow = true; top.receiveShadow = true;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.74, 10), iron);
    leg.position.y = 0.37;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.08, 12), iron);
    foot.position.y = 0.04;
    // Ceramic teacup & tiny pastry plate
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.25 }));
    cup.position.set(0.18, 0.84, 0.12);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.02, 10), new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.25 }));
    saucer.position.set(0.18, 0.815, 0.12);
    const crois = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 10, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: 0xc98842, roughness: 0.78 }));
    crois.rotation.x = Math.PI / 2; crois.position.set(-0.18, 0.83, -0.1);
    g.add(top, leg, foot, cup, saucer, crois);

    // Two bistro chairs
    for (const s of [-1, 1]) {
      const ch = new THREE.Group();
      ch.position.set(s * 0.82, 0, 0);
      ch.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14), wood);
      seat.position.y = 0.45; seat.castShadow = true;
      for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
        this._box(0.035, 0.44, 0.035, iron, lx, 0.22, lz, { parent: ch });
      }
      this._box(0.36, 0.32, 0.04, wood, 0, 0.74, -0.2, { cast: true, parent: ch });
      ch.add(seat);
      g.add(ch);
    }

    if (parasolHex) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.5, 8), wood);
      pole.position.y = 1.25; pole.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.52, 8), this.pbr.fabric(parasolHex));
      canopy.position.y = 2.52; canopy.castShadow = true;
      g.add(pole, canopy);
    }
    this.root.add(g);
    this._col(x - 0.62, x + 0.62, z - 0.62, z + 0.62, 0, 1.0, false);
  }

  _addAwning(x, y, z, w, d, rotY, stripeA, stripeB) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
      ctx.fillRect(i * (256 / 12), 0, 256 / 12 + 1, 96);
    }
    // Crisp scalloped golden trim border along bottom edge
    ctx.fillStyle = '#e8b954';
    ctx.fillRect(0, 82, 256, 6);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.pbr.textures.push(tex);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.11, d),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 })
    );
    cloth.position.set(0, -0.18, d * 0.45);
    cloth.rotation.x = 0.3;
    cloth.castShadow = true;
    // Scalloped hanging valance
    const valance = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.32, 0.06),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74 })
    );
    valance.position.set(0, -0.5, d * 0.9);
    const scalloped = Math.floor(w * 2.2);
    const scallopMatA = new THREE.MeshStandardMaterial({ color: stripeA, roughness: 0.74 });
    const scallopMatB = new THREE.MeshStandardMaterial({ color: stripeB, roughness: 0.74 });
    for (let i = 0; i < scalloped; i++) {
      const sx = -w * 0.48 + (i / Math.max(1, scalloped - 1)) * w * 0.96;
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 10), i % 2 === 0 ? scallopMatA : scallopMatB);
      dot.rotation.x = Math.PI / 2;
      dot.position.set(sx, -0.66, d * 0.9);
      g.add(dot);
    }
    g.add(cloth, valance);
    this.root.add(g);
  }

  _addSidewalkBollardsAndBaskets() {
    const iron = this.pbr.darkIron();
    const brass = this.pbr.brass();
    for (const bx of [-30, -21, -13, -6, 6, 13, 21, 27]) {
      for (const bz of [23.85, 36.15]) {
        if (Math.abs(bx) < 3.5) continue;
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.78, 10), iron);
        b.position.set(bx, 0.39, bz); b.castShadow = true;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), brass);
        cap.position.set(bx, 0.8, bz);
        this.root.add(b, cap);
      }
    }
    // Overhead vibrant European festival bunting pennants across the lane!
    const colors = [0xe04863, 0xf5be38, 0xfff8ec, 0x45a373, 0x4d92d6, 0x9b6ed1, 0xf27d4e];
    const cordMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.9 });
    for (const sx of [-19, -6, 7, 20]) {
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const pz = 20.5 + t * 22.0;
        const py = 7.45 - Math.sin(t * Math.PI) * 1.15;
        const flag = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.56, 3),
          new THREE.MeshStandardMaterial({ color: colors[(i + Math.abs(sx)) % colors.length], roughness: 0.82 })
        );
        flag.rotation.z = Math.PI;
        flag.rotation.y = Math.PI / 2;
        flag.position.set(sx, py, pz);
        flag.castShadow = true;
        this.root.add(flag);
      }
      const wire = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 22.2), cordMat);
      wire.position.set(sx, 7.15, 31.5);
      this.root.add(wire);
    }
  }

  _buildShopShell({ x0, x1, z0, z1, doorX, doorW = 2.4, floorMat, lowerMat, upperMat, tileMat, gableMat, height = 8.4, firstH = 4.2, facing = 'north', name, sub, signBg, awning = null, dormer = false, chimney = true, shutterHex = '#3c5a47', flowerHexes = [0xc93b47, 0xe8a838], doorHex = '#4b3120', isOneStory = false, winTheme = 'books', customWinMat = null, frescoAccent = '#c42d3e', crestA = '#a8293b', crestB = '#2f6e9e' }) {
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const frontZ = facing === 'north' ? z0 : z1;
    const backZ = facing === 'north' ? z1 : z0;
    const outDir = facing === 'north' ? -1 : 1; // outward normal along Z
    const frontRot = facing === 'north' ? Math.PI : 0;

    // Interior floor
    const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), floorMat);
    fl.position.set(cx, -0.05, cz);
    fl.receiveShadow = true;
    this.root.add(fl);

    // Dressed stone plinth trim along exterior bottom
    const stone = this.pbr.dressedStone('#d4c9b6', [3, 1]);
    const creamInt = this.pbr.plasterWall('#efe7d8', [3, 1], 0.88);
    const darkBeam = this.pbr.woodPlanks('#432d1f', [2, 1]);

    // Back wall & side walls (ground floor + full upper exterior)
    this._box(w, isOneStory ? firstH : height, 0.42, lowerMat, cx, (isOneStory ? firstH : height) * 0.5, backZ - outDir * 0.2, { cast: true });
    this._box(0.42, isOneStory ? firstH : height, d, lowerMat, x0 + 0.2, (isOneStory ? firstH : height) * 0.5, cz, { cast: true });
    this._box(0.42, isOneStory ? firstH : height, d, lowerMat, x1 - 0.2, (isOneStory ? firstH : height) * 0.5, cz, { cast: true });

    // Clean warm plaster interior liners so interior walls look finely finished
    this._box(w - 0.86, firstH - 0.2, 0.08, creamInt, cx, firstH * 0.5, backZ - outDir * 0.44);
    this._box(0.08, firstH - 0.2, d - 0.86, creamInt, x0 + 0.44, firstH * 0.5, cz);
    this._box(0.08, firstH - 0.2, d - 0.86, creamInt, x1 - 0.44, firstH * 0.5, cz);
    // Wainscoting + ceiling inside shop
    this._box(w - 0.88, 1.0, 0.1, darkBeam, cx, 0.5, backZ - outDir * 0.46);
    this._box(w - 0.2, 0.22, d - 0.2, this.pbr.plasterWall('#ebe2d1', [2, 2]), cx, firstH, cz);
    // Exposed oak interior ceiling rafters
    for (let rz = z0 + 1.4; rz < z1 - 1.0; rz += 2.2) {
      this._box(w - 0.8, 0.22, 0.22, darkBeam, cx, firstH - 0.18, rz);
    }

    // Front ground-floor facade split cleanly around the walkable doorway!
    const leftW = (doorX - doorW * 0.5) - x0;
    const rightW = x1 - (doorX + doorW * 0.5);
    if (leftW > 0.2) {
      this._box(leftW, firstH, 0.42, lowerMat, x0 + leftW * 0.5, firstH * 0.5, frontZ + outDir * -0.2, { cast: true });
      this._col(x0, doorX - doorW * 0.5, frontZ - 0.35, frontZ + 0.35, 0, firstH, true);
    }
    if (rightW > 0.2) {
      this._box(rightW, firstH, 0.42, lowerMat, x1 - rightW * 0.5, firstH * 0.5, frontZ + outDir * -0.2, { cast: true });
      this._col(doorX + doorW * 0.5, x1, frontZ - 0.35, frontZ + 0.35, 0, firstH, true);
    }
    this._box(doorW, firstH - 2.9, 0.42, lowerMat, doorX, 2.9 + (firstH - 2.9) * 0.5, frontZ + outDir * -0.2, { cast: true });

    // Side/back colliders leaving front doorway open!
    this._col(x0 - 0.15, x0 + 0.45, z0 - 0.15, z1 + 0.15, 0, height, true);
    this._col(x1 - 0.45, x1 + 0.15, z0 - 0.15, z1 + 0.15, 0, height, true);
    this._col(x0 - 0.15, x1 + 0.15, backZ - 0.35, backZ + 0.35, 0, height, true);

    // Dressed stone corner quoins & plinth
    this._box(w + 0.12, 0.52, 0.54, stone, cx, 0.26, frontZ);
    for (let qy = 0.7; qy < firstH - 0.2; qy += 0.9) {
      this._box(0.46, 0.42, 0.52, stone, x0 + 0.15, qy, frontZ + outDir * 0.06);
      this._box(0.46, 0.42, 0.52, stone, x1 - 0.15, qy, frontZ + outDir * 0.06);
    }

    // Arch doorway + flanking ground-floor leaded display windows
    this._addArchDoorway(doorX, 0, frontZ + outDir * 0.06, doorW, 2.9, frontRot, doorHex, name);
    this._addExteriorLantern(doorX - doorW * 0.5 - 0.6, 2.35, frontZ + outDir * 0.12, frontRot);
    this._addExteriorLantern(doorX + doorW * 0.5 + 0.6, 2.35, frontZ + outDir * 0.12, frontRot);

    // Display glass windows on left & right of doorway showing realistic painted interiors!
    const winArtMat = customWinMat || this.pbr.paintedShopWindow(winTheme);
    for (const sideX of [x0 + leftW * 0.48, x1 - rightW * 0.48]) {
      const span = sideX < doorX ? leftW : rightW;
      if (span >= 2.2) {
        const winW = Math.min(2.6, span - 1.0);
        this._addShutteredWindow(sideX, 1.95, frontZ + outDir * 0.06, winW, 1.75, frontRot, shutterHex, flowerHexes, winArtMat);
      }
    }

    // Copper rainwater downspout on building corner + climbing flowering rose vines beside door!
    this._addCopperDownspout(x0 + 0.16, frontZ + outDir * 0.24, isOneStory ? firstH : height);
    this._addClimbingVines(doorX - doorW * 0.5 - 0.34, frontZ + outDir * 0.06, 3.6, frontRot, flowerHexes[0] || 0xe8486c);

    // Hanging wrought-iron medieval blade sign + overflowing hanging floral baskets!
    this._addHangingSign(doorX + doorW * 0.5 + 1.35, 3.65, frontZ + outDir * 0.1, frontRot, name, sub, signBg, '#faf3e1');
    this._addHangingFlowerBasket(x0 + 1.05, 3.15, frontZ + outDir * 0.1, frontRot, flowerHexes);
    this._addHangingFlowerBasket(x1 - 1.05, 3.15, frontZ + outDir * 0.1, frontRot, flowerHexes);
    if (awning) {
      this._addAwning(cx, 3.55, frontZ + outDir * 0.12, w - 1.2, 1.85, frontRot, awning[0], awning[1]);
    }

    // Upper story with authentic medieval jettied overhang, painted Lüftlmalerei fresco band & Juliet balconies!
    if (!isOneStory) {
      const upperH = height - firstH;
      const jetty = 0.42;
      // Timber corbel brackets supporting jetty overhang
      for (let bx = x0 + 0.9; bx <= x1 - 0.9; bx += 2.2) {
        this._box(0.26, 0.56, jetty + 0.36, darkBeam, bx, firstH - 0.24, frontZ + outDir * 0.15, { cast: true });
      }
      this._box(w + 0.2, upperH, d + jetty, upperMat, cx, firstH + upperH * 0.5, cz + outDir * jetty * 0.5, { cast: true });
      this._box(w + 0.38, 0.26, d + jetty + 0.28, darkBeam, cx, firstH + 0.06, cz + outDir * jetty * 0.5);
      // Hand-painted Lüftlmalerei floral fresco frieze spanning across the front facade!
      const fresco = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.1, 0.56),
        this.pbr.floralFrescoBorder('#fff5dc', frescoAccent, '#387a4e')
      );
      fresco.position.set(cx, firstH + 0.5, frontZ + outDir * (jetty + 0.04));
      fresco.rotation.y = frontRot;
      this.root.add(fresco);
      // Shuttered upper windows with overflowing flower boxes + wrought-iron Juliet balconies
      const uWinZ = frontZ + outDir * (jetty + 0.06);
      for (const wx of [cx - w * 0.27, cx + w * 0.27]) {
        this._addShutteredWindow(wx, firstH + upperH * 0.52, uWinZ, 1.55, 1.72, frontRot, shutterHex, flowerHexes);
        this._addJulietBalcony(wx, firstH + upperH * 0.52 - 0.88, uWinZ, 1.65, frontRot);
      }
      this._addGableRoof(cx, height, cz + outDir * jetty * 0.5, w + 0.3, d + jetty, 3.2, tileMat, gableMat, { overhang: 0.58, chimney, dormer });
      // Heraldic medieval crest shield mounted cleanly inside the peaked front gable!
      const crest = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, 1.35),
        this.pbr.heraldicCrest(crestA, crestB, 'sun')
      );
      crest.position.set(cx, height + 1.3, frontZ + outDir * (jetty + 0.06));
      crest.rotation.y = frontRot;
      this.root.add(crest);
    } else {
      // One-story stone cornice parapet + fresco band + golden crest balls
      this._box(w + 0.4, 0.44, d + 0.4, stone, cx, firstH + 0.22, cz);
      this._box(w + 0.52, 0.16, 0.3, darkBeam, cx, firstH + 0.48, frontZ);
      const fresco = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.4, 0.48),
        this.pbr.floralFrescoBorder('#fff5dc', frescoAccent, '#387a4e')
      );
      fresco.position.set(cx, firstH - 0.35, frontZ + outDir * 0.06);
      fresco.rotation.y = frontRot;
      this.root.add(fresco);
      for (const px of [x0 + 0.4, cx, x1 - 0.4]) {
        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), this.pbr.brass());
        fin.position.set(px, firstH + 0.68, frontZ);
        this.root.add(fin);
      }
    }
  }

  _buildBookshopProps() {
    // Clara's Olde Bookshop interior: x: -24..-12, z: 44..54
    const shelfWood = this.pbr.woodPlanks('#4e3220', [2, 2]);
    const bookColors = [0x8b2e3b, 0x2e4e5c, 0x4b6342, 0x9e6e2e, 0x5c3c54, 0xc7a46b, 0x3b3530];
    const fillShelf = (x, z, rotY, len = 3.2) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z); g.rotation.y = rotY;
      this._box(len, 3.1, 0.55, shelfWood, 0, 1.55, 0, { cast: true, parent: g });
      for (let row = 0; row < 5; row++) {
        const sy = 0.42 + row * 0.54;
        this._box(len - 0.14, 0.05, 0.62, shelfWood, 0, sy - 0.16, 0.04, { parent: g });
        const count = Math.floor(len * 4.5);
        for (let i = 0; i < count; i++) {
          const bh = 0.28 + ((i * 7 + row * 3) % 4) * 0.04;
          const bw = 0.14 + (i % 3) * 0.03;
          const bx = -len * 0.44 + (i / Math.max(1, count - 1)) * len * 0.88;
          this._box(bw, bh, 0.26, new THREE.MeshStandardMaterial({ color: bookColors[(i + row * 2) % bookColors.length], roughness: 0.78 }), bx, sy + bh * 0.5 - 0.14, 0.22, { parent: g });
        }
      }
      this.root.add(g);
    };
    fillShelf(-21.2, 53.1, Math.PI, 4.0);
    fillShelf(-14.8, 53.1, Math.PI, 4.0);
    fillShelf(-23.1, 49.0, Math.PI / 2, 5.2);
    fillShelf(-12.9, 49.0, -Math.PI / 2, 5.2);

    // Angled wooden rolling library ladder
    const ladder = this._box(0.55, 3.3, 0.08, this.pbr.woodPlanks('#7a5233', [1, 1]), -19.8, 1.55, 52.35, { cast: true });
    ladder.rotation.x = -0.2;

    // Sales counter + brass balance scale + antique globe
    this._box(3.4, 1.0, 0.9, shelfWood, -16.2, 0.5, 48.2, { cast: true });
    this._box(3.55, 0.06, 1.0, this.pbr.lobbyMarble([1, 1]), -16.2, 1.03, 48.2);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), new THREE.MeshStandardMaterial({ color: 0x5c899e, roughness: 0.55 }));
    globe.position.set(-15.0, 1.4, 48.2);
    const gStand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.18, 10), this.pbr.brass());
    gStand.position.set(-15.0, 1.15, 48.2);
    this.root.add(globe, gStand);
    this._col(-18.0, -14.4, 47.6, 48.8, 0, 1.2, false);

    // Persian reading rug + armchair + coffee table
    this._box(3.6, 0.03, 2.8, this.pbr.fabric('#7c2a34'), -20.5, 0.02, 48.5);
    this._box(1.1, 0.5, 1.0, this.pbr.fabric('#3d5440'), -21.2, 0.35, 48.5, { cast: true });
    this._box(1.1, 0.72, 0.25, this.pbr.fabric('#3d5440'), -21.62, 0.8, 48.5, { cast: true });
    this._box(0.8, 0.55, 0.8, shelfWood, -19.8, 0.28, 48.5, { cast: true });
    this._box(0.32, 0.08, 0.24, new THREE.MeshStandardMaterial({ color: 0xf4e8d2, roughness: 0.7 }), -19.8, 0.59, 48.5);

    // Exterior sidewalk book cart overflowing with colorful books!
    const cart = new THREE.Group();
    cart.position.set(-21.6, 0, 42.6);
    this._box(1.65, 0.1, 0.82, this.pbr.woodPlanks('#7d5232', [1, 1]), 0, 0.75, 0, { cast: true, parent: cart });
    for (const lx of [-0.72, 0.72]) for (const lz of [-0.32, 0.32]) this._box(0.08, 0.75, 0.08, this.pbr.darkIron(), lx, 0.37, lz, { parent: cart });
    for (let i = 0; i < 8; i++) {
      this._box(0.15, 0.28, 0.36, new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.75 }), -0.62 + i * 0.18, 0.94, -0.05, { parent: cart });
    }
    this.root.add(cart);
    this._col(-22.5, -20.7, 42.1, 43.1, 0, 1.1, false);
  }

  _buildFloristProps() {
    // Fern & Stem Florist & Apothecary: x: -11..1, z: 44..54
    const pine = this.pbr.woodPlanks('#8b6543', [2, 1]);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.85 });
    const bloomPalette = [0xd6485a, 0xeeb338, 0x9b6bc7, 0xf2ebe0, 0xe67c4c];
    const addPotCluster = (x, y, z, scale = 1.0) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * scale, 0.14 * scale, 0.28 * scale, 10), new THREE.MeshStandardMaterial({ color: 0xb06340, roughness: 0.78 }));
      pot.position.set(x, y + 0.14 * scale, z); pot.castShadow = true;
      const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 * scale, 0), leafMat);
      foliage.position.set(x, y + 0.38 * scale, z);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.12 * scale, 8, 8), new THREE.MeshStandardMaterial({ color: bloomPalette[Math.abs(Math.floor(x * 7 + z * 3)) % bloomPalette.length], roughness: 0.72 }));
      bloom.position.set(x, y + 0.54 * scale, z);
      this.root.add(pot, foliage, bloom);
    };

    // Exterior wooden stepped flower stand right under the striped awning
    this._box(3.4, 0.42, 1.1, pine, -8.2, 0.21, 42.7, { cast: true });
    this._box(3.4, 0.82, 0.55, pine, -8.2, 0.41, 43.0, { cast: true });
    for (let i = 0; i < 6; i++) {
      addPotCluster(-9.5 + i * 0.52, 0.42, 42.55, 0.85);
      addPotCluster(-9.5 + i * 0.52, 0.82, 43.0, 0.78);
    }
    this._col(-10.0, -6.4, 42.1, 43.4, 0, 1.0, false);

    // Interior botanical butcher-block potting bench + copper watering can
    this._box(3.8, 0.92, 1.25, pine, -5.0, 0.46, 51.8, { cast: true });
    for (let i = 0; i < 5; i++) addPotCluster(-6.4 + i * 0.7, 0.92, 51.7, 0.75);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.28, 12), this.pbr.brass());
    can.position.set(-3.5, 1.06, 51.8); this.root.add(can);
    this._col(-7.0, -3.0, 51.1, 52.5, 0, 1.1, false);

    // Apothecary glass jar wall racks (east & west walls)
    const jarColors = [0x4c8a6b, 0x3b6c94, 0xc98b38, 0x8f3c4b];
    for (const [wx, rot] of [[-10.1, Math.PI / 2], [0.1, -Math.PI / 2]]) {
      const g = new THREE.Group(); g.position.set(wx, 0, 49.0); g.rotation.y = rot;
      this._box(4.8, 2.8, 0.48, pine, 0, 1.4, 0, { parent: g });
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 8; i++) {
          const jar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.1, 0.1, 0.34, 8),
            this.pbr.glass(jarColors[(i + r) % jarColors.length], 0.72)
          );
          jar.position.set(-1.9 + i * 0.54, 0.8 + r * 0.75, 0.22);
          g.add(jar);
        }
      }
      this.root.add(g);
    }

    // Hanging dried lavender bundles from oak ceiling rafter
    for (let i = 0; i < 5; i++) {
      const bundle = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 7), new THREE.MeshStandardMaterial({ color: 0x8a6fa8, roughness: 0.9 }));
      bundle.rotation.z = Math.PI;
      bundle.position.set(-7.2 + i * 1.1, 3.55, 48.2);
      this.root.add(bundle);
    }
    // Floral botanical rug beneath the potting bench
    this._box(3.4, 0.03, 2.4, this.pbr.fabric('#3d7a5e'), -5.0, 0.02, 48.0);
    this._box(2.9, 0.035, 1.9, this.pbr.fabric('#e8a838'), -5.0, 0.022, 48.0);
    this._box(2.5, 0.04, 1.5, this.pbr.fabric('#eef9e6'), -5.0, 0.024, 48.0);
  }

  _buildCafeProps() {
    // Café Rouge Boulangerie & Pâtisserie: x: 2..14, z: 44..54
    // Outdoor cobblestone bistro patio right along the sunny south sidewalk!
    this._addCafeTableSet(5.0, 41.2, '#a8323e');
    this._addCafeTableSet(11.0, 41.2, '#faf2e4');

    // A-frame wooden menu chalkboard easel out front
    const easel = new THREE.Group();
    easel.position.set(13.0, 0, 42.6);
    easel.rotation.y = Math.PI - 0.35;
    const menuMat = this.pbr.menuChalkboard('CAFÉ ROUGE', [
      ['Butter Croissant', '3.50'],
      ['Berry Tartlet', '4.20'],
      ['Sourdough Boule', '5.00'],
      ['Café au Lait', '3.80'],
      ['Birthday Slice', 'FREE'],
    ]);
    this._box(0.95, 1.38, 0.08, this.pbr.woodPlanks('#4c3120', [1, 1]), 0, 0.72, 0, { cast: true, parent: easel });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.16), menuMat);
    face.position.set(0, 0.74, 0.045);
    easel.add(face);
    this.root.add(easel);

    // Interior oak & marble pastry display counter + glass case
    const oak = this.pbr.woodPlanks('#5c3c26', [2, 1]);
    this._box(5.6, 0.96, 1.25, oak, 8.0, 0.48, 50.8, { cast: true });
    this._box(5.75, 0.08, 1.38, this.pbr.lobbyMarble([2, 1]), 8.0, 1.0, 50.8);
    // Glass display case housing miniature tarts & croissants
    this._box(2.6, 0.65, 0.92, this.pbr.glass(0xdbe8ed, 0.32), 6.8, 1.36, 50.8);
    for (let i = 0; i < 4; i++) {
      const pastry = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.12, 12), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xc98b44 : 0xa8323e, roughness: 0.62 }));
      pastry.position.set(5.9 + i * 0.58, 1.12, 50.8);
      this.root.add(pastry);
    }
    // Polished brass espresso machine on counter
    this._box(0.95, 0.68, 0.62, this.pbr.brass(), 9.7, 1.38, 50.8, { cast: true });
    this._box(0.22, 0.16, 0.22, this.pbr.darkIron(), 9.7, 1.14, 50.38);
    this._col(5.1, 10.9, 50.1, 51.5, 0, 1.3, false);

    // Wall chalkboard menu + wooden bread rack behind counter
    const wallMenu = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), menuMat);
    wallMenu.rotation.y = Math.PI;
    wallMenu.position.set(8.0, 2.65, 53.5);
    this.root.add(wallMenu);

    // Cozy interior café table
    this._addCafeTableSet(4.8, 47.4, null);
    this._addCafeTableSet(11.2, 47.4, null);
  }

  _buildTailorProps() {
    // Alder Tailors & Clockmaker: x: 15..27, z: 44..54
    const walnut = this.pbr.woodPlanks('#4c3222', [2, 1]);
    // Fabric bolt rack along east wall
    const boltColors = [0x8c2939, 0x26415c, 0x2f5a44, 0xc7963d, 0xe8dfd0, 0x5c3c54];
    for (let i = 0; i < 6; i++) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 1.25, 12),
        this.pbr.fabric(`#${boltColors[i].toString(16).padStart(6, '0')}`)
      );
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(25.6, 0.8 + (i % 3) * 0.65, 47.0 + Math.floor(i / 3) * 1.9);
      this.root.add(bolt);
    }
    this._box(0.8, 2.6, 4.6, walnut, 25.9, 1.3, 48.0);

    // Heavy wooden tailor cutting table + draped burgundy silk + brass shears
    this._box(3.4, 0.9, 1.5, walnut, 20.5, 0.45, 49.0, { cast: true });
    this._box(1.9, 0.04, 1.25, this.pbr.fabric('#7d2434'), 20.2, 0.92, 49.0);
    this._box(0.45, 0.03, 0.08, this.pbr.brass(), 21.6, 0.92, 49.0);
    this._col(18.7, 22.3, 48.1, 49.9, 0, 1.1, false);

    // Two dress-form tailor mannequins
    for (const [mx, mz, col] of [[17.4, 51.6, 0xd8cdb8], [23.8, 51.6, 0x2c4857]]) {
      const mg = new THREE.Group(); mg.position.set(mx, 0, mz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.0, 8), walnut);
      pole.position.y = 0.5;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.08, 12), walnut);
      base.position.y = 0.04;
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.72, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }));
      torso.position.y = 1.28; torso.castShadow = true;
      mg.add(pole, base, torso);
      this.root.add(mg);
    }

    // Animated standing Grandfather Clock against back wall!
    const clk = new THREE.Group();
    clk.position.set(20.8, 0, 52.8);
    clk.rotation.y = Math.PI;
    this._box(0.92, 2.95, 0.58, walnut, 0, 1.48, 0, { cast: true, parent: clk });
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.55 }));
    face.position.set(0, 2.38, 0.31);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 20), this.pbr.brass());
    rim.position.set(0, 2.38, 0.31);
    const minP = new THREE.Group(); minP.position.set(0, 2.38, 0.33);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.02), new THREE.MeshStandardMaterial({ color: 0x1e242b }));
    mh.position.y = 0.09; minP.add(mh);
    const hrP = new THREE.Group(); hrP.position.set(0, 2.38, 0.325);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.02), new THREE.MeshStandardMaterial({ color: 0xa8323e }));
    hh.position.y = 0.06; hrP.add(hh);
    clk.add(face, rim, minP, hrP);
    this.clockHands.push({ min: minP, hr: hrP });
    this.root.add(clk);
  }

  _buildCuriosityShopProps() {
    // The Old Map & Curiosity Shop: x: 14.8..25.6, z: 10.2..18.0 (door x: 20.2, z: 18)
    const oak = this.pbr.woodPlanks('#5c3e27', [2, 1]);
    // Central map table with unrolled parchment nautical chart & brass compass
    this._box(3.2, 0.88, 1.8, oak, 20.2, 0.44, 14.2, { cast: true });
    const chart = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.25),
      this.pbr.signTexture('MARIGOLD OLD QUARTER', { bg: '#f0e2c0', fg: '#3b2819', sub: 'NORTH → GARDEN · WEST → BAKERY ALLEY', border: '#8c6438', width: 512, height: 256 })
    );
    chart.rotation.x = -Math.PI / 2;
    chart.position.set(20.2, 0.9, 14.2);
    this.root.add(chart);
    const compass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), this.pbr.brass());
    compass.position.set(21.4, 0.91, 13.7); this.root.add(compass);
    this._col(18.5, 21.9, 13.2, 15.2, 0, 1.1, false);

    // Curiosity wall shelf packed with globes, scrolls & porcelain vases
    this._box(6.4, 3.0, 0.65, oak, 20.2, 1.5, 10.95);
    for (let i = 0; i < 6; i++) {
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.44, 10), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x3b6782 : 0xb8893a, roughness: 0.32 }));
      vase.position.set(17.6 + i * 1.0, 1.32, 11.1);
      this.root.add(vase);
    }
    // Exterior wooden sea chest & rolled chart barrel flanking front door
    this._box(1.15, 0.62, 0.68, oak, 16.4, 0.31, 18.8, { cast: true });
    this._box(1.18, 0.08, 0.72, this.pbr.brass(), 16.4, 0.62, 18.8);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.85, 12), oak);
    barrel.position.set(23.8, 0.42, 18.8); barrel.castShadow = true;
    this.root.add(barrel);
    this._col(15.7, 17.1, 18.3, 19.3, 0, 0.8, false);
  }

  _buildGuildhallAndClocktower() {
    // The Village Guildhall & Clocktower: x: 26.8..38.0, z: 10.2..18.0 (door x: 32.4, z: 18)
    const stone = this.pbr.dressedStone('#e8c48d', [3, 2]);
    const oak = this.pbr.woodPlanks('#5a2e22', [2, 1]);
    const slate = this.pbr.roofTiles('#345673', [4, 3]);

    // Soaring Clocktower rising cleanly above the Guildhall front facade!
    const tower = new THREE.Group();
    tower.position.set(32.4, 8.4, 14.1);
    this._box(4.8, 6.2, 4.8, stone, 0, 3.1, 0, { cast: true, parent: tower });
    this._box(5.2, 0.35, 5.2, oak, 0, 6.2, 0, { parent: tower });
    // Steep cobalt-slate pyramid spire + brass weathervane finial + waving crimson pennant
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 5.2, 4), slate);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 8.95, 0); spire.castShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.8, 8), this.pbr.brass());
    pole.position.set(0, 12.2, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), this.pbr.brass());
    orb.position.set(0, 11.75, 0);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.04), this.pbr.fabric('#c42d3e'));
    flag.position.set(0.58, 12.75, 0);
    this.banners.push(flag);
    tower.add(spire, pole, orb, flag);

    // Ornate animated Roman-numeral Town Clock Faces on South & West faces!
    const dialMat = this.pbr.detailedClockFace();
    for (const [rotY, ox, oz] of [[0, 0, 2.44], [-Math.PI / 2, -2.44, 0]]) {
      const cf = new THREE.Group();
      cf.position.set(ox, 3.9, oz);
      cf.rotation.y = rotY;
      const face = new THREE.Mesh(new THREE.CircleGeometry(1.18, 28), dialMat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.1, 10, 28), this.pbr.brass());
      const minP = new THREE.Group(); minP.position.z = 0.05;
      const mh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.03), new THREE.MeshStandardMaterial({ color: 0x1e242b }));
      mh.position.y = 0.32; minP.add(mh);
      const hrP = new THREE.Group(); hrP.position.z = 0.04;
      const hh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.03), new THREE.MeshStandardMaterial({ color: 0xa8323e }));
      hh.position.y = 0.21; hrP.add(hh);
      cf.add(face, rim, minP, hrP);
      tower.add(cf);
      this.clockHands.push({ min: minP, hr: hrP });
    }
    this.root.add(tower);

    // Heraldic crimson & gold town banners hanging on front facade
    for (const bx of [28.6, 36.2]) {
      const poleB = this._box(0.06, 0.06, 0.8, this.pbr.brass(), bx, 6.2, 18.45);
      const ban = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 2.2, 0.04),
        this.pbr.fabric('#c42d3e')
      );
      ban.position.set(bx, 5.05, 18.78); ban.castShadow = true;
      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.05), this.pbr.brass());
      goldBand.position.set(0, -0.78, 0);
      ban.add(goldBand);
      this.banners.push(ban);
      this.root.add(ban);
      void poleB;
    }

    // Royal crimson runner rug beneath the Guildhall council table
    this._box(6.2, 0.03, 3.8, this.pbr.fabric('#8f2435'), 32.4, 0.02, 14.0);
    this._box(5.6, 0.034, 3.2, this.pbr.brass(), 32.4, 0.022, 14.0);
    this._box(5.2, 0.038, 2.8, this.pbr.fabric('#8f2435'), 32.4, 0.024, 14.0);

    // Guildhall interior council table & stone fireplace
    this._box(5.0, 0.86, 1.8, oak, 32.4, 0.43, 14.0, { cast: true });
    for (const cx of [30.6, 32.4, 34.2]) {
      for (const cz of [12.75, 15.25]) {
        this._box(0.55, 0.46, 0.55, oak, cx, 0.23, cz);
        this._box(0.55, 0.68, 0.1, oak, cx, 0.72, cz < 14 ? cz - 0.22 : cz + 0.22);
      }
    }
    this._col(29.8, 35.0, 12.9, 15.1, 0, 1.1, false);
    // Stone hearth on back north wall with stacked oak firewood logs & framed village mural above!
    this._box(2.8, 2.2, 0.9, stone, 32.4, 1.1, 10.95);
    this._box(1.5, 1.15, 0.5, new THREE.MeshStandardMaterial({ color: 0x2a2523, roughness: 0.95 }), 32.4, 0.58, 11.2);
    for (const lx of [-0.3, 0, 0.3]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.85, 8), oak);
      log.rotation.z = Math.PI / 2; log.position.set(32.4 + lx * 0.4, 0.22 + Math.abs(lx) * 0.2, 11.22);
      this.root.add(log);
    }
    this._addFramedArt(32.4, 2.95, 11.44, 2.3, 1.35, 0, 'village');
    this._addFramedArt(27.5, 2.45, 14.0, 1.8, 1.15, Math.PI / 2, 'harbor');
  }

  _buildVillageFountain() {
    // Octagonal carved limestone fountain in the east cobblestone plaza (x: 29.0, z: 30.0)
    const g = new THREE.Group();
    g.position.set(29.0, 0, 30.0);
    const stone = this.pbr.dressedStone('#ded5c6', [2, 1]);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.72, 8), stone);
    rim.position.y = 0.36; rim.castShadow = true; rim.receiveShadow = true;
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x4b95b8, roughness: 0.1, metalness: 0.08, transparent: true, opacity: 0.82, clearcoat: 1.0,
    });
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, 0.12, 8), waterMat);
    water.position.y = 0.62;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.9, 12), stone);
    pillar.position.y = 0.95; pillar.castShadow = true;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.35, 0.32, 12), stone);
    basin.position.y = 1.65; basin.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), this.pbr.brass());
    finial.position.y = 2.15;
    const spoutMat = new THREE.MeshPhysicalMaterial({
      color: 0xbfe7f7, roughness: 0.12, transparent: true, opacity: 0.68,
    });
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.65, 0.92, 10), spoutMat);
    spout.position.y = 1.2;
    g.add(rim, water, pillar, basin, finial, spout);
    // Colorful radial flower bed ring hugging the octagonal stone fountain base!
    const petalCols = [0xe8486c, 0xf5be38, 0x9b6ed1, 0x4d92d6, 0xfff5e4, 0xf27d4e];
    const leafM = new THREE.MeshStandardMaterial({ color: 0x3b8042, roughness: 0.85 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const fx = Math.cos(a) * 2.86;
      const fz = Math.sin(a) * 2.86;
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), leafM);
      leaf.position.set(fx, 0.14, fz);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshStandardMaterial({ color: petalCols[i % petalCols.length], roughness: 0.65 })
      );
      bloom.position.set(fx, 0.28, fz);
      g.add(leaf, bloom);
    }
    this.waterMesh = water;
    this.waterSpout = spout;
    this.root.add(g);
    this._col(26.4, 31.6, 27.4, 32.6, 0, 2.4, true, 'village_fountain');
  }

  _buildWestGatehouseAndFlanks() {
    // Charming stone-and-timber medieval Town Gatehouse Archway closing the west lane view (x: -36, z: 30)
    const stone = this.pbr.dressedStone('#d4cab8', [2, 2]);
    const timber = this.pbr.halfTimberWall('#efe5d3', '#493120', [2, 1]);
    const roof = this.pbr.roofTiles('#9b4532', [4, 2]);
    const g = new THREE.Group();
    g.position.set(-37.0, 0, 30.0);
    // Flanking heavy stone piers leaving a dramatic cobbled road arch
    this._box(3.8, 7.6, 6.2, stone, 0, 3.8, -8.2, { cast: true, parent: g });
    this._box(3.8, 7.6, 6.2, stone, 0, 3.8, 8.2, { cast: true, parent: g });
    // Timber-framed upper watch bridge spanning across the lane
    this._box(3.6, 3.2, 12.2, timber, 0, 6.2, 0, { cast: true, parent: g });
    // Pointed gate roof
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.4, 4), roof);
    cap.rotation.y = Math.PI / 4; cap.position.set(0, 9.3, -8.2); cap.castShadow = true;
    const cap2 = cap.clone(); cap2.position.set(0, 9.3, 8.2);
    const gateSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.9),
      this.pbr.signTexture('MARIGOLD OLD QUARTER', { bg: '#201914', fg: '#f6e1b2', border: '#c49746', width: 512, height: 112 })
    );
    gateSign.rotation.y = Math.PI / 2;
    gateSign.position.set(1.88, 6.1, 0);
    // Medieval heraldic town crest shield above West Gatehouse sign!
    const gateCrest = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      this.pbr.heraldicCrest('#a8293b', '#2f6e9e', 'sun')
    );
    gateCrest.rotation.y = Math.PI / 2;
    gateCrest.position.set(1.9, 7.65, 0);
    g.add(cap, cap2, gateSign, gateCrest);
    this.root.add(g);

    // Extra colorful storybook backdrop medieval cottages flanking far west/east corners!
    const addBackdropCottage = (cx, cz, w, d, h, plasterHex, roofHex, shutterHex, rotY = 0) => {
      const cg = new THREE.Group(); cg.position.set(cx, 0, cz); cg.rotation.y = rotY;
      this._box(w, h, d, this.pbr.halfTimberWall(plasterHex, '#523421', [2, 1]), 0, h * 0.5, 0, { cast: true, parent: cg });
      this._addGableRoof(cx, h, cz, w, d, 3.0, this.pbr.roofTiles(roofHex, [3, 2]), this.pbr.halfTimberWall(plasterHex, '#523421', [1, 1]), { chimney: true, facing: rotY !== 0 ? 'x' : 'z' });
      this._addShutteredWindow(cx, h * 0.64, cz + (rotY !== 0 ? 0 : (cz > 30 ? -d * 0.5 - 0.04 : d * 0.5 + 0.04)), 1.5, 1.6, rotY !== 0 ? -Math.PI / 2 : (cz > 30 ? Math.PI : 0), shutterHex, [0xe8486c, 0xf5be38, 0xfff5e4]);
      this.root.add(cg);
    };
    addBackdropCottage(33.2, 48.8, 10.0, 9.4, 8.4, '#7fb4e0', '#b8402e', '#d99b26', 0); // Cornflower blue (clear of Gelato Shop & Canal)
    this._col(28.0, 38.4, 44.0, 53.7, 0, 9.0, true, 'cornflower_cottage');
    // Colliders strictly on the two West Gatehouse stone piers so players walk right through the archway (z: 24.9..35.1)
    this._col(-39.0, -35.0, 18.6, 25.0, 0, 9.5, true, 'gatehouse_pier_n');
    this._col(-39.0, -35.0, 35.0, 41.4, 0, 9.5, true, 'gatehouse_pier_s');
  }

  build() {
    // 1. Rich multi-tone European porphyry cobblestone lane (x: -44..44, z: 24..36)
    const cobble = new THREE.Mesh(
      new THREE.PlaneGeometry(88, 12.2),
      this.pbr.cobblestoneLane([18, 3.4], '#6c635a')
    );
    cobble.rotation.x = -Math.PI / 2;
    cobble.position.set(0, -0.015, 30);
    cobble.receiveShadow = true;
    this.root.add(cobble);

    this._addSidewalkBollardsAndBaskets();

    // 2. Build all 4 vibrant Colmar/Storybook South-Side Artisan Townhouse Shops (z: 44..54)
    this._buildShopShell({
      x0: -24, x1: -12, z0: 44, z1: 54, doorX: -18, doorW: 2.5,
      floorMat: this.pbr.parquetFloor('#855936', [4, 4]),
      lowerMat: this.pbr.plasterWall('#6ba7c9', [2, 1], 0.8),
      upperMat: this.pbr.halfTimberWall('#fff3d4', '#5a3620', [2, 1]),
      gableMat: this.pbr.halfTimberWall('#fff3d4', '#5a3620', [1, 1]),
      tileMat: this.pbr.roofTiles('#6d2c42', [5, 3]),
      facing: 'north', name: 'CLARA BOOKS', sub: 'RARE & SECOND-HAND', signBg: '#6e2638',
      awning: ['#b83044', '#fff6e5'], dormer: true, chimney: true, shutterHex: '#d99b26',
      flowerHexes: [0xf2644e, 0xf5be38, 0xfff8ec], doorHex: '#6e2638',
      winTheme: 'books', frescoAccent: '#6e2638', crestA: '#6e2638', crestB: '#2f6e9e',
    });
    this._buildBookshopProps();
    this._addFramedArt(-18.0, 2.55, 53.5, 2.2, 1.35, Math.PI, 'village');
    this._addBarrelOrCrate(-13.2, 42.7, 'crate');

    this._buildShopShell({
      x0: -11, x1: 1, z0: 44, z1: 54, doorX: -5, doorW: 2.5,
      floorMat: this.pbr.quarryTile([5, 5]),
      lowerMat: this.pbr.plasterWall('#7cc09e', [2, 1], 0.8),
      upperMat: this.pbr.halfTimberWall('#eef9e6', '#563c26', [2, 1]),
      gableMat: this.pbr.halfTimberWall('#eef9e6', '#563c26', [1, 1]),
      tileMat: this.pbr.roofTiles('#c95738', [5, 3]),
      facing: 'north', name: 'FERN & STEM', sub: 'FLORIST & APOTHECARY', signBg: '#2e6e4e',
      awning: ['#36825b', '#fff9eb'], dormer: false, chimney: true, shutterHex: '#8b6cb0',
      flowerHexes: [0xe85a98, 0x9b6ed1, 0xf5be38, 0xfff8ec], doorHex: '#2f6e50',
      winTheme: 'florist', frescoAccent: '#e85a98', crestA: '#2e6e4e', crestB: '#8b6cb0',
    });
    this._buildFloristProps();
    this._addFramedArt(-5.0, 2.55, 53.5, 2.1, 1.3, Math.PI, 'bouquet');
    this._addBarrelOrCrate(-0.5, 42.7, 'crate');

    this._buildShopShell({
      x0: 2, x1: 14, z0: 44, z1: 54, doorX: 8, doorW: 2.6,
      floorMat: this.pbr.lobbyMarble([6, 5]),
      lowerMat: this.pbr.plasterWall('#f2c557', [2, 1], 0.78),
      upperMat: this.pbr.halfTimberWall('#fff2cc', '#59361f', [2, 1]),
      gableMat: this.pbr.halfTimberWall('#fff2cc', '#59361f', [1, 1]),
      tileMat: this.pbr.roofTiles('#b83d2c', [5, 3]),
      facing: 'north', name: 'CAFÉ ROUGE', sub: 'BOULANGERIE & TARTS', signBg: '#a8293b',
      awning: ['#c42d3e', '#fff6e5'], dormer: true, chimney: true, shutterHex: '#9e2a3a',
      flowerHexes: [0xe03850, 0xf592ab, 0xfff8ec], doorHex: '#8c2635',
      winTheme: 'cafe', frescoAccent: '#c42d3e', crestA: '#c42d3e', crestB: '#e8b94c',
    });
    this._buildCafeProps();
    this._addFramedArt(2.6, 2.45, 49.0, 1.9, 1.25, Math.PI / 2, 'bakery');
    this._addBarrelOrCrate(2.8, 42.6, 'barrel');

    this._buildShopShell({
      x0: 15, x1: 27, z0: 44, z1: 54, doorX: 21, doorW: 2.4,
      floorMat: this.pbr.parquetFloor('#6e482b', [4, 4]),
      lowerMat: this.pbr.plasterWall('#e38f96', [2, 1], 0.8),
      upperMat: this.pbr.halfTimberWall('#fdf0ec', '#4a312c', [2, 1]),
      gableMat: this.pbr.halfTimberWall('#fdf0ec', '#4a312c', [1, 1]),
      tileMat: this.pbr.roofTiles('#2f5e6e', [5, 3]),
      facing: 'north', name: 'ALDER TAILORS', sub: 'BESPOKE & CLOCKS', signBg: '#234f5c',
      awning: ['#2a6875', '#f5d88e'], dormer: false, chimney: true, shutterHex: '#286e78',
      flowerHexes: [0xf5be38, 0xe85a8c, 0xfff8ec], doorHex: '#234f5c',
      winTheme: 'tailor', frescoAccent: '#286e78', crestA: '#234f5c', crestB: '#e38f96',
    });
    this._buildTailorProps();
    this._addFramedArt(15.6, 2.45, 49.0, 1.8, 1.2, Math.PI / 2, 'village');
    this._addBarrelOrCrate(16.2, 42.7, 'barrel');

    // 3. Explorable North-East Map & Curiosity Shop (Mediterranean Cerulean!)
    this._buildShopShell({
      x0: 14.8, x1: 25.6, z0: 10.2, z1: 18.0, doorX: 20.2, doorW: 2.4,
      floorMat: this.pbr.woodPlanks('#7a5233', [3, 3]),
      lowerMat: this.pbr.plasterWall('#5a9ac4', [2, 1], 0.8),
      upperMat: this.pbr.plasterWall('#5a9ac4', [2, 1], 0.8),
      gableMat: this.pbr.plasterWall('#5a9ac4', [1, 1], 0.8),
      tileMat: this.pbr.roofTiles('#c95738', [3, 2]),
      facing: 'south', name: 'OLD QUARTER MAPS', sub: 'CHARTS & CURIOSITIES', signBg: '#1e4a6e',
      awning: ['#234c70', '#fff7e6'], isOneStory: true, firstH: 4.5, shutterHex: '#d9a032',
      flowerHexes: [0xf5be38, 0x9b6ed1, 0xfff8ec], doorHex: '#265378',
      winTheme: 'maps', frescoAccent: '#d9a032', crestA: '#234c70', crestB: '#c95738',
    });
    this._buildCuriosityShopProps();
    this._addFramedArt(15.4, 2.45, 14.2, 1.9, 1.25, Math.PI / 2, 'harbor');

    // 4. Explorable Village Guildhall & Soaring Cobalt-Spire Clocktower
    this._buildShopShell({
      x0: 26.8, x1: 38.0, z0: 10.2, z1: 18.0, doorX: 32.4, doorW: 2.8,
      floorMat: this.pbr.wetStonePaving([4, 3], '#c7baa6'),
      lowerMat: this.pbr.dressedStone('#e8c48d', [3, 2]),
      upperMat: this.pbr.halfTimberWall('#faecd4', '#5a2b2e', [2, 1]),
      gableMat: this.pbr.halfTimberWall('#faecd4', '#5a2b2e', [1, 1]),
      tileMat: this.pbr.roofTiles('#345673', [4, 3]),
      facing: 'south', name: 'OLD GUILDHALL', sub: 'MARIGOLD TOWN SQUARE', signBg: '#6e242e',
      dormer: false, chimney: false, shutterHex: '#9e2a3a',
      flowerHexes: [0xe03850, 0xf5be38, 0xfff8ec], doorHex: '#63292d',
      winTheme: 'guildhall', frescoAccent: '#c42d3e', crestA: '#6e242e', crestB: '#345673',
    });
    this._buildGuildhallAndClocktower();
    this._addBarrelOrCrate(27.8, 19.3, 'crate');
    this._addBarrelOrCrate(37.0, 19.3, 'barrel');

    // Cast-iron European street name plaque on north edge of lane
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.56),
      this.pbr.signTexture('RUE DU MARIGOLD', { bg: '#1e3a5f', fg: '#f8f2e0', sub: 'QUARTIER HISTORIQUE', border: '#e8c468', width: 512, height: 112 })
    );
    plaque.position.set(14.5, 2.95, 18.28);
    this.root.add(plaque);

    // Decorative cream-granite crosswalk paving stones leading from Hotel Door to Café Rouge!
    const cwStone = this.pbr.dressedStone('#d4cab6', [1, 1]);
    for (let i = 0; i < 6; i++) {
      this._box(2.8, 0.03, 0.95, cwStone, 0, -0.004, 25.4 + i * 1.85);
    }

    // 5. Village Stone Fountain, West Gatehouse Arch, and Backdrop Cottages
    this._buildVillageFountain();
    this._buildWestGatehouseAndFlanks();

    // 6. Close narrow gaps between adjacent south-side townhouses while leaving West, East, NE, and South Avenue gateways wide open
    this._col(-24.5, -11.5, 53.6, 54.4, 0, 9, true);
    for (const [gx0, gx1] of [[-12.1, -10.9], [0.9, 2.1], [13.9, 15.1], [26.8, 28.4]]) {
      this._col(gx0, gx1, 43.8, 54.0, 0, 8.5, true);
    }
    this._col(25.5, 26.9, 10.0, 18.2, 0, 5.0, true);
  }

  update(t) {
    // Gentle breeze swaying medieval wrought-iron hanging shop signs & town banners
    this.swayingSigns.forEach((p, idx) => {
      p.rotation.z = Math.sin(t * 1.4 + idx * 0.9) * 0.035;
    });
    this.banners.forEach((b, idx) => {
      b.rotation.x = Math.sin(t * 1.8 + idx * 1.3) * 0.06;
    });
    // Animated Guildhall clocktower & Tailor grandfather clock hands
    this.clockHands.forEach(({ min, hr }) => {
      min.rotation.z = -t * 0.25;
      hr.rotation.z = -0.8 - t * 0.02;
    });
    // Subtle daylight ripple on Village Fountain spout
    if (this.waterSpout) {
      const s = 0.94 + Math.sin(t * 7.5) * 0.06;
      this.waterSpout.scale.set(s, 0.96 + Math.cos(t * 6.0) * 0.05, s);
    }
  }
}
