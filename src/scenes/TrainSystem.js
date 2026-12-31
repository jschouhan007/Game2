import * as THREE from 'three';

/**
 * Finely detailed Heritage Indian Railways Express ("BDAY EXP")
 * - Classic maroon/navy-and-cream livery with brushed brass trim (NO harsh glow!)
 * - Detailed steam locomotive + coal tender + twin passenger coaches
 * - Hero coach features HYPER-REALISTIC interior:
 *   * Lower, Middle & Upper side berths with blue leatherette mattresses, white pillows,
 *     folded cream blankets, metal climb ladder, safety chains & brass reading lamps!
 *   * Plush facing window seats with curved headrests, armrests, folding snack table & bars
 *   * Overhead slotted stainless luggage racks with travel bags
 *   * Spinning ceiling fan, recessed LED ceiling strip, pleated maroon curtains
 *   * Sliding vestibule door on platform side (+Z) & seated waving Jeetu
 */
export class TrainSystem {
  constructor(textures) {
    this.textures = textures;
    this.group = new THREE.Group();
    this.group.name = 'BdayExpressTrain';
    this.wheels = [];
    this.rods = [];
    this.fans = [];
    this.smokePuffs = [];
    this.smokeTimer = 0;
    this.phase = 'hidden';
    this.progress = 0;
    this.stationPos = { x: 10, z: -30 };
    this.trackZ = -38.5;
    this.jeetuWindowMesh = null;
    this.slidingDoor = null;
    this.doorOpen = 0;

    this._buildTrain();
    this.group.visible = false;
  }

  _buildTrain() {
    const boilerMat = new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.36, metalness: 0.58 });
    const maroonMat = new THREE.MeshStandardMaterial({ color: 0x7a1c24, roughness: 0.44, metalness: 0.16 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xe6dac4, roughness: 0.48, metalness: 0.08 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc29332, roughness: 0.28, metalness: 0.85 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.56, metalness: 0.65 });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.94, metalness: 0.05 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcebf4,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.28,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
    });

    // === 1. LOCOMOTIVE ===
    const loco = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.72, 2.7), ironMat);
    frame.position.set(0, 1.05, 0);
    loco.add(frame);

    [-1.44, 1.44].forEach((sz) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 0.48), ironMat);
      board.position.set(0.8, 1.56, sz);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.22, 0.05, 0.5), maroonMat);
      stripe.position.set(0.8, 1.5, sz);
      loco.add(board, stripe);
    });

    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 5.2, 24), boilerMat);
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(0.8, 2.5, 0);
    const smokebox = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 1.4, 24), ironMat);
    smokebox.rotation.z = Math.PI / 2;
    smokebox.position.set(3.55, 2.5, 0);
    const door = new THREE.Mesh(new THREE.SphereGeometry(1.12, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.25), ironMat);
    door.rotation.z = -Math.PI / 2;
    door.position.set(3.6, 2.5, 0);
    loco.add(boiler, smokebox, door);

    [-1.1, 0.2, 1.5, 2.8].forEach((bx) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.045, 8, 24), brassMat);
      band.rotation.y = Math.PI / 2;
      band.position.set(bx, 2.5, 0);
      loco.add(band);
    });

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 1.25, 16), ironMat);
    stack.position.set(3.45, 4.0, 0);
    const stackLip = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 8, 16), brassMat);
    stackLip.rotation.x = Math.PI / 2;
    stackLip.position.set(3.45, 4.62, 0);
    const steamDome = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.72, 16), brassMat);
    steamDome.position.set(1.2, 3.68, 0);
    const steamCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), brassMat);
    steamCap.position.set(1.2, 4.04, 0);
    const sandDome = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.52, 14), boilerMat);
    sandDome.position.set(-0.55, 3.62, 0);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.26, 12), brassMat);
    bell.position.set(2.35, 3.85, 0);
    loco.add(stack, stackLip, steamDome, steamCap, sandDome, bell);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 3.1), maroonMat);
    beam.position.set(4.78, 1.08, 0);
    loco.add(beam);
    [-1.05, 1.05].forEach((bz) => {
      const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.55, 12), ironMat);
      buf.rotation.z = Math.PI / 2;
      buf.position.set(5.12, 1.08, bz);
      loco.add(buf);
    });
    const catcher = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.25, 4), maroonMat);
    catcher.rotation.z = -Math.PI / 2;
    catcher.rotation.x = Math.PI / 4;
    catcher.position.set(4.92, 0.65, 0);
    loco.add(catcher);

    const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.42, 14), brassMat);
    lampBody.rotation.z = Math.PI / 2;
    lampBody.position.set(4.2, 3.45, 0);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.24, 14), new THREE.MeshBasicMaterial({ color: 0xfff5d6 }));
    lens.rotation.y = Math.PI / 2;
    lens.position.set(4.42, 3.45, 0);
    loco.add(lampBody, lens);

    [-1.42, 1.42].forEach((cz) => {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.55, 16), ironMat);
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(3.2, 0.92, cz);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.1, 16), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(3.98, 0.92, cz);
      loco.add(cyl, cap);
    });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 2.95), maroonMat);
    cab.position.set(-2.95, 2.95, 0);
    const cabBand = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.38, 2.98), creamMat);
    cabBand.position.set(-2.95, 2.55, 0);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.22, 3.25), ironMat);
    cabRoof.position.set(-2.95, 4.58, 0);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.02, 3.0), glassMat);
    cabWin.position.set(-2.95, 3.58, 0);
    loco.add(cab, cabBand, cabRoof, cabWin);

    const plaqueMat = new THREE.MeshStandardMaterial({
      map: this.textures.signBoard('BDAY EXP', '#1e2c3a', '#e8cf95', '#c29332', 'Indian Railways Heritage'),
      roughness: 0.42,
    });
    [-1.18, 1.18].forEach((sz, idx) => {
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.78), plaqueMat);
      plaque.position.set(0.8, 2.52, sz);
      if (idx === 0) plaque.rotation.y = Math.PI;
      loco.add(plaque);
    });

    [-2.9, -0.7, 1.4, 3.45].forEach((wx, idx) => {
      const r = idx < 3 ? 0.78 : 0.48;
      [-1.4, 1.4].forEach((wz) => {
        const wGroup = new THREE.Group();
        wGroup.position.set(wx, r, wz);
        const tire = new THREE.Mesh(new THREE.TorusGeometry(r - 0.08, 0.09, 8, 20), brassMat);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 12), maroonMat);
        hub.rotation.x = Math.PI / 2;
        wGroup.add(tire, hub);
        for (let s = 0; s < 8; s++) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.055, r * 1.85, 0.055), ironMat);
          sp.rotation.z = (s / 8) * Math.PI;
          wGroup.add(sp);
        }
        loco.add(wGroup);
        this.wheels.push(wGroup);
      });
    });

    [-1.56, 1.56].forEach((rz) => {
      const rod = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 0.08), brassMat);
      rod.position.set(-0.75, 0.78, rz);
      loco.add(rod);
      this.rods.push(rod);
    });

    // === 2. COAL TENDER ===
    const tender = new THREE.Group();
    tender.position.set(-7.6, 0, 0);
    const tFrame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 2.75), ironMat);
    tFrame.position.y = 0.95;
    const tBody = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.15, 2.8), maroonMat);
    tBody.position.y = 2.28;
    const tStripe = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.36, 2.84), creamMat);
    tStripe.position.y = 2.4;
    const coalPile = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), coalMat);
    coalPile.scale.set(1.9, 0.55, 1.0);
    coalPile.position.set(0, 3.35, 0);
    tender.add(tFrame, tBody, tStripe, coalPile);
    [-1.6, 1.6].forEach((wx) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 2.85, 14), ironMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.48, 0);
      tender.add(w);
      this.wheels.push(w);
    });

    // === 3. HYPER-DETAILED FIRST PASSENGER COACH ===
    const coach = this._buildCoach(maroonMat, creamMat, brassMat, ironMat, glassMat, true);
    coach.position.set(-16.0, 0, 0);

    const coach2 = this._buildCoach(maroonMat, creamMat, brassMat, ironMat, glassMat, false);
    coach2.position.set(-26.8, 0, 0);

    this.group.add(loco, tender, coach, coach2);

    // Independent articulated consist metadata (for flexible roll, pitch, bounce & coupler slack)
    this._consist = [
      { id: 'loco', group: loco, baseX: 0, frontHalf: 4.8, rearHalf: 4.8, phase: 0.0, slackX: 0 },
      { id: 'tender', group: tender, baseX: -7.6, frontHalf: 2.6, rearHalf: 2.6, phase: 1.3, slackX: 0 },
      { id: 'coach', group: coach, baseX: -16.0, frontHalf: 5.0, rearHalf: 5.0, phase: 2.5, slackX: 0 },
      { id: 'coach2', group: coach2, baseX: -26.8, frontHalf: 5.0, rearHalf: 5.0, phase: 3.8, slackX: 0 },
    ];
    this._bellows = [];
    this._prevMoveSpeed = 0;
    const bellowsMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.92 });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x353b44, roughness: 0.65, metalness: 0.45 });
    for (let i = 0; i < this._consist.length - 1; i++) {
      const bGroup = new THREE.Group();
      const bWidth = i === 0 ? 1.35 : 1.72;
      const bHeight = i === 0 ? 1.85 : 2.35;
      const bY = i === 0 ? 2.15 : 2.35;
      const core = new THREE.Mesh(new THREE.BoxGeometry(1.0, bHeight, bWidth), bellowsMat);
      core.position.y = bY;
      bGroup.add(core);
      [-0.3, 0, 0.3].forEach((rx) => {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, bHeight + 0.08, bWidth + 0.1), ribMat);
        rib.position.set(rx, bY, 0);
        bGroup.add(rib);
      });
      this._bellows.push(bGroup);
      this.group.add(bGroup);
    }
    this._syncConsistBellows();

    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xe6ecf0,
      roughness: 1,
      transparent: true,
      opacity: 0.58,
    });
    for (let i = 0; i < 16; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), smokeMat.clone());
      puff.visible = false;
      this.group.add(puff);
      this.smokePuffs.push({ mesh: puff, age: 99, life: 2.0, vx: 0, vy: 0 });
    }

    this.group.traverse((c) => {
      if (c.isMesh && c.material !== glassMat && !c.material?.transparent) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
  }

  _buildCoach(maroonMat, creamMat, brassMat, ironMat, glassMat, isHeroCoach) {
    const c = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.56, 2.8), ironMat);
    chassis.position.y = 1.02;

    if (isHeroCoach) {
      const floorMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.85 });
      const innerWallMat = new THREE.MeshStandardMaterial({ color: 0xeee6d8, roughness: 0.8, side: THREE.DoubleSide });
      const wainscotMat = new THREE.MeshStandardMaterial({ color: 0x623f2a, roughness: 0.72 });
      const berthBlue = new THREE.MeshStandardMaterial({ color: 0x1d4d7a, roughness: 0.7 });
      const berthTrim = new THREE.MeshStandardMaterial({ color: 0x133252, roughness: 0.6 });
      const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.9 });
      const blanketMat = new THREE.MeshStandardMaterial({ color: 0x7c2e38, roughness: 0.86 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd2, roughness: 0.25, metalness: 0.86 });
      const curtainMat = new THREE.MeshStandardMaterial({ color: 0x821e2b, roughness: 0.84, side: THREE.DoubleSide });

      const floor = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.16, 2.86), floorMat);
      floor.position.y = 1.32;
      const aisleCarpet = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.02, 0.68), new THREE.MeshStandardMaterial({ color: 0x6f222e, roughness: 0.92 }));
      aisleCarpet.position.set(0, 1.41, 0);

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.02, 0.14), maroonMat);
      backWall.position.set(0, 2.82, -1.42);
      const backInner = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.86, 0.08), innerWallMat);
      backInner.position.set(0, 2.82, -1.32);
      const backWain = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.92, 0.09), wainscotMat);
      backWain.position.set(0, 1.82, -1.31);
      const leftEnd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.02, 2.9), maroonMat);
      leftEnd.position.set(-4.84, 2.82, 0);
      const rightEnd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.02, 2.9), maroonMat);
      rightEnd.position.set(4.84, 2.82, 0);
      c.add(floor, aisleCarpet, backWall, backInner, backWain, leftEnd, rightEnd);

      // Front (+Z) platform-facing wall built around REAL window & sliding door cutouts
      const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(8.1, 1.24, 0.14), maroonMat);
      lowerSkirt.position.set(-0.85, 1.9, 1.42);
      const lowerWainscot = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.9, 0.08), wainscotMat);
      lowerWainscot.position.set(-0.85, 1.75, 1.32);
      const upperHeader = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.82, 0.14), maroonMat);
      upperHeader.position.set(0, 3.92, 1.42);
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(9.86, 0.1, 2.96), brassMat);
      goldTrim.position.y = 2.3;
      const creamStripe = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.14, 0.16), creamMat);
      creamStripe.position.set(-0.85, 2.48, 1.43);
      c.add(lowerSkirt, lowerWainscot, upperHeader, goldTrim, creamStripe);

      [-4.4, -2.9, -1.35, 0.2, 1.75, 3.22].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 0.15), creamMat);
        pil.position.set(px, 3.04, 1.42);
        c.add(pil);
      });

      // Realistic aluminum-framed clear windows + horizontal safety bars + pleated curtains
      [-3.65, -2.12, -0.58, 0.98, 2.48].forEach((wx) => {
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.98), glassMat);
        pane.position.set(wx, 3.04, 1.42);
        const sash = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.18), steelMat);
        sash.position.set(wx, 2.52, 1.42);
        // Classic Indian Railways horizontal steel window bars
        [2.78, 3.02, 3.26].forEach((by) => {
          const wBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.24, 6), steelMat);
          wBar.rotation.z = Math.PI / 2;
          wBar.position.set(wx, by, 1.38);
          c.add(wBar);
        });
        const curtL = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.96), curtainMat);
        curtL.position.set(wx - 0.52, 3.04, 1.28);
        const curtR = curtL.clone();
        curtR.position.x = wx + 0.52;
        c.add(pane, sash, curtL, curtR);
      });

      // REAL SLIDING VESTIBULE DOOR on platform side (+Z)
      const doorGroup = new THREE.Group();
      doorGroup.position.set(4.02, 2.52, 1.48);
      const dPanel = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.38, 0.1), maroonMat);
      const dCream = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.85, 0.11), creamMat);
      dCream.position.y = 0.35;
      const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.13), glassMat);
      dGlass.position.y = 0.42;
      const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.12), brassMat);
      dHandle.position.set(-0.52, 0.0, 0.09);
      doorGroup.add(dPanel, dCream, dGlass, dHandle);
      c.add(doorGroup);
      this.slidingDoor = doorGroup;

      const coachTag = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 0.42),
        new THREE.MeshStandardMaterial({
          map: this.textures.signBoard('B1 · AC', '#1e2c3a', '#f2e2b5', '#c29332'),
        })
      );
      coachTag.position.set(4.02, 3.96, 1.5);
      c.add(coachTag);

      // === HYPER-DETAILED 3-TIER BERTHS (BACK WALL -Z) ===
      [-3.1, -0.5, 1.8].forEach((bx) => {
        // Compartment divider partition
        const div = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 1.1), wainscotMat);
        div.position.set(bx - 0.95, 2.55, -0.82);
        c.add(div);
        // Lower, Middle & Upper Berths
        [1.82, 2.68, 3.45].forEach((by, tier) => {
          const mat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.13, 0.84), berthBlue);
          mat.position.set(bx, by, -0.86);
          const trim = new THREE.Mesh(new THREE.BoxGeometry(1.77, 0.06, 0.86), berthTrim);
          trim.position.set(bx, by - 0.07, -0.86);
          c.add(mat, trim);
          // Crisp white pillow & folded maroon blanket on sleeper berths
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.48), pillowMat);
          pillow.position.set(bx - 0.56, by + 0.11, -0.86);
          const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.62), blanketMat);
          blanket.position.set(bx + 0.48, by + 0.1, -0.86);
          c.add(pillow, blanket);
          if (tier > 0) {
            // Safety chain & brass reading lamp
            const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.7, 6), steelMat);
            rail.rotation.z = Math.PI / 2;
            rail.position.set(bx, by + 0.14, -0.45);
            c.add(rail);
          }
          const rLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.08, 8), brassMat);
          rLamp.position.set(bx - 0.72, by + 0.36, -1.24);
          c.add(rLamp);
        });
        // Vertical stainless steel berth climb ladder
        [-0.18, 0.18].forEach((lx) => {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.72, 6), steelMat);
          rail.position.set(bx + 0.82 + lx * 0.5, 2.7, -0.42);
          c.add(rail);
        });
        [2.0, 2.38, 2.76, 3.14].forEach((ry) => {
          const rung = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), steelMat);
          rung.position.set(bx + 0.82, ry, -0.42);
          c.add(rung);
        });
      });

      // === PLUSH WINDOW SEATS (+Z SIDE) WITH FOLDING SNACK TABLE & HEADRESTS ===
      [-3.1, -0.5, 1.4].forEach((sx) => {
        const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.78), berthBlue);
        seatBase.position.set(sx, 1.88, 0.85);
        const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.94, 0.76), berthBlue);
        seatBack.position.set(sx - 0.46, 2.38, 0.85);
        const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.64), pillowMat);
        headRest.position.set(sx - 0.44, 2.78, 0.85);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.08), wainscotMat);
        arm.position.set(sx, 2.18, 0.48);
        const snackTbl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.58), creamMat);
        snackTbl.position.set(sx + 0.58, 2.28, 1.02);
        c.add(seatBase, seatBack, headRest, arm, snackTbl);
      });

      // Overhead slotted luggage rack + travel suitcase + spinning ceiling fan + warm strip lights
      const rack = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.06, 0.62), steelMat);
      rack.position.set(-0.6, 3.68, 0.95);
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.34, 0.48),
        new THREE.MeshStandardMaterial({ color: 0x8f3a2e, roughness: 0.72 })
      );
      bag.position.set(-1.2, 3.88, 0.95);
      const ceilingLight = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.08, 0.28),
        new THREE.MeshBasicMaterial({ color: 0xfff0cc })
      );
      ceilingLight.position.set(-0.4, 4.18, 0);
      const interiorPt = new THREE.PointLight(0xffdfb0, 2.8, 11, 2);
      interiorPt.position.set(0.6, 3.65, 0.1);
      // Small spinning railway ceiling fan
      const fanHub = new THREE.Group();
      fanHub.position.set(0.2, 4.02, 0);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), creamMat);
      fanHub.add(hub);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.025, 0.1), steelMat);
        const a = (b / 3) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24);
        blade.rotation.y = -a;
        fanHub.add(blade);
      }
      this.fans.push(fanHub);
      c.add(rack, bag, ceilingLight, interiorPt, fanHub);

      // Detailed seated Jeetu inside right at the window seat (x: 1.42, facing +Z platform!)
      const seated = new THREE.Group();
      seated.position.set(1.42, 2.02, 0.86);
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ae8c, roughness: 0.56 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1416, roughness: 0.62 });
      const topMat = new THREE.MeshStandardMaterial({ color: 0xb91c3a, roughness: 0.65 });
      const scarfMat = new THREE.MeshStandardMaterial({ color: 0xe0b64e, roughness: 0.72 });
      const sTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.28), topMat);
      sTorso.position.y = 0.28;
      const sScarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 14), scarfMat);
      sScarf.rotation.x = Math.PI / 2;
      sScarf.position.y = 0.54;
      const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), skinMat);
      sHead.position.y = 0.78;
      const sHair = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
      sHair.position.set(0, 0.82, -0.02);
      const sPonytail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 8), hairMat);
      sPonytail.position.set(0, 0.66, -0.22);
      sPonytail.rotation.x = -0.35;
      const armPivot = new THREE.Group();
      armPivot.position.set(0.26, 0.48, 0.1);
      const sArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.42, 8), topMat);
      sArm.position.y = 0.18;
      const sHand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
      sHand.position.y = 0.4;
      armPivot.add(sArm, sHand);
      seated.add(sTorso, sScarf, sHead, sHair, sPonytail, armPivot);
      seated.rotation.y = 0.22;
      seated.visible = false;
      c.add(seated);
      this.jeetuWindowMesh = { group: seated, wave: armPivot };
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.05, 2.9), maroonMat);
      body.position.y = 2.78;
      const creamBand = new THREE.Mesh(new THREE.BoxGeometry(9.84, 1.38, 2.94), creamMat);
      creamBand.position.y = 3.02;
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(9.86, 0.1, 2.96), brassMat);
      goldTrim.position.y = 2.3;
      c.add(body, creamBand, goldTrim);

      [-2.8, -1.4, 0, 1.4, 2.8].forEach((wx) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.06, 2.98), ironMat);
        frame.position.set(wx, 3.04, 0);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.92, 3.0), glassMat);
        pane.position.set(wx, 3.04, 0);
        c.add(frame, pane);
      });
    }

    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 10.0, 14, 1, false, 0, Math.PI),
      ironMat
    );
    roof.rotation.z = Math.PI / 2;
    roof.scale.set(0.32, 1, 1);
    roof.position.y = 4.3;

    [-3.2, -1.0, 1.2, 3.4].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.24, 10), ironMat);
      vent.position.set(vx, 4.78, 0);
      c.add(vent);
    });

    const batt = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 2.0), ironMat);
    batt.position.set(0, 0.72, 0);
    c.add(chassis, roof, batt);

    [-4.3, 4.02].forEach((dx) => {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 3.36), ironMat);
      step.position.set(dx, 0.88, 0);
      c.add(step);
      [-1.54, 1.54].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.9, 6), brassMat);
        rail.position.set(dx - 0.62, 2.15, rz);
        c.add(rail);
      });
    });

    [-3.6, -2.4, 2.4, 3.6].forEach((wx) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 2.86, 14), ironMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.48, 0);
      c.add(w);
      this.wheels.push(w);
    });

    return c;
  }

  setDoorOpen(amount) {
    this.doorOpen = Math.max(0, Math.min(1, amount));
    if (this.slidingDoor) {
      this.slidingDoor.position.x = 4.02 - this.doorOpen * 1.28;
      this.slidingDoor.position.z = 1.48 + this.doorOpen * 0.08;
    }
  }

  getDoorWorldPos() {
    return {
      x: this.stationPos.x + 0.02,
      y: 0.85,
      z: this.stationPos.z - 5.0,
      stepZ: this.stationPos.z - 6.8,
    };
  }

  getWindowSeatWorldPos() {
    return {
      x: this.group.position.x - 16.0 + 1.42,
      y: 2.75,
      z: this.trackZ + 0.86,
    };
  }

  startArrival(stationPos) {
    this.stationPos = stationPos || { x: 10, z: -30 };
    this.trackZ = this.stationPos.z - 8.5;
    this.phase = 'arriving';
    this.progress = 0;
    this.group.visible = true;
    // Start deep inside the West railway tunnel (portal at x = sp.x - 56)
    this.group.position.set(this.stationPos.x - 66, 0.25, this.trackZ);
    this.setDoorOpen(0);
    if (this.jeetuWindowMesh) this.jeetuWindowMesh.group.visible = false;
  }

  dockAtStation(stationPos) {
    this.stationPos = stationPos || { x: 10, z: -30 };
    this.trackZ = this.stationPos.z - 8.5;
    this.phase = 'waiting';
    this.progress = 1;
    this.group.visible = true;
    this.group.position.set(this.stationPos.x + 12.0, 0.25, this.trackZ);
    this.setDoorOpen(0.95);
    if (this.jeetuWindowMesh) this.jeetuWindowMesh.group.visible = false;
  }

  setJeetuBoarded(boarded) {
    if (this.jeetuWindowMesh) this.jeetuWindowMesh.group.visible = !!boarded;
  }

  startDeparture() {
    this.phase = 'departing';
    this.progress = 0;
    this.setJeetuBoarded(true);
  }

  reset() {
    this.phase = 'hidden';
    this.group.visible = false;
    this.setDoorOpen(0);
    this.setJeetuBoarded(false);
  }

  update(dt, t) {
    if (!this.group.visible) return { phase: this.phase, done: false };
    let moveSpeed = 0;

    if (this.phase === 'arriving') {
      this.progress = Math.min(1, this.progress + dt * 0.26);
      const ease = 1 - Math.pow(1 - this.progress, 2.8);
      const targetX = this.stationPos.x + 12.0;
      const startX = this.stationPos.x - 62.0;
      const prevX = this.group.position.x;
      this.group.position.x = startX + (targetX - startX) * ease;
      moveSpeed = (this.group.position.x - prevX) / Math.max(dt, 0.001);
      if (this.progress >= 1) this.phase = 'boarding';
    } else if (this.phase === 'departing') {
      this.progress = Math.min(1, this.progress + dt * 0.19);
      const ease = Math.pow(this.progress, 1.95);
      const startX = this.stationPos.x + 12.0;
      const prevX = this.group.position.x;
      // Drives the entire train cleanly into the East mountain tunnel (portal at x = sp.x + 50)
      this.group.position.x = startX + ease * 78;
      moveSpeed = (this.group.position.x - prevX) / Math.max(dt, 0.001);
      if (this.jeetuWindowMesh) {
        this.jeetuWindowMesh.wave.rotation.z = Math.sin(t * 14) * 0.56 - 0.28;
      }
      if (this.progress >= 1) return { phase: 'departed', done: true };
    } else if (this.jeetuWindowMesh && this.jeetuWindowMesh.group.visible) {
      this.jeetuWindowMesh.wave.rotation.z = Math.sin(t * 12) * 0.48 - 0.24;
    }

    this.fans.forEach((f) => {
      f.rotation.y = t * 9.5;
    });
    this.wheels.forEach((w) => {
      w.rotation.z -= moveSpeed * dt * 0.85;
    });
    this.rods.forEach((r) => {
      const a = t * Math.max(0.6, Math.abs(moveSpeed)) * 0.72;
      r.position.x = -0.75 + Math.cos(a) * 0.26;
      r.position.y = 0.78 + Math.sin(a) * 0.26;
    });

    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0) {
      this.smokeTimer = 0.14;
      const free = this.smokePuffs.find((p) => p.age > p.life);
      if (free) {
        free.age = 0;
        free.mesh.visible = true;
        free.mesh.position.set(3.45, 4.9, 0);
        free.vx = -2.0 - moveSpeed * 0.25;
        free.vy = 2.4 + Math.random() * 1.1;
      }
    }
    this.smokePuffs.forEach((p) => {
      if (p.age <= p.life) {
        p.age += dt;
        const k = p.age / p.life;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.scale.setScalar(0.5 + k * 2.1);
        p.mesh.material.opacity = (1 - k) * 0.56;
        if (k >= 1) p.mesh.visible = false;
      }
    });

    // Independent flexible vehicle motion (roll sway, pitch bob, vertical track bounce & coupler slack)
    const accel = THREE.MathUtils.clamp((moveSpeed - (this._prevMoveSpeed || 0)) / Math.max(dt, 0.016), -12, 12);
    this._prevMoveSpeed = moveSpeed;
    const speedNorm = Math.min(1, Math.abs(moveSpeed) / 14);
    if (this._consist) {
      for (let i = 0; i < this._consist.length; i++) {
        const c = this._consist[i];
        const targetSlack = i === 0 ? 0 : THREE.MathUtils.clamp(-accel * 0.018 * i, -0.22, 0.22);
        c.slackX = THREE.MathUtils.damp(c.slackX, targetSlack, 6.5, dt);
        const bobY = Math.sin(t * (5.2 + speedNorm * 4.5) + c.phase) * (0.008 + speedNorm * 0.032);
        const rollX = Math.sin(t * (1.9 + speedNorm * 1.3) + c.phase * 1.2) * (0.004 + speedNorm * 0.022);
        const pitchZ = Math.sin(t * (3.1 + speedNorm * 2.0) + c.phase * 0.9) * (0.002 + speedNorm * 0.010);
        c.group.position.x = c.baseX + c.slackX;
        c.group.position.y = bobY;
        c.group.rotation.set(rollX, 0, pitchZ);
      }
      this._syncConsistBellows();
    }

    return { phase: this.phase, done: false };
  }

  _syncConsistBellows() {
    if (!this._consist || !this._bellows) return;
    const rearEnd = new THREE.Vector3();
    const frontEnd = new THREE.Vector3();
    const mid = new THREE.Vector3();
    for (let i = 0; i < this._bellows.length; i++) {
      const cA = this._consist[i];
      const cB = this._consist[i + 1];
      const b = this._bellows[i];
      rearEnd.set(-cA.rearHalf, 0, 0).applyEuler(cA.group.rotation).add(cA.group.position);
      frontEnd.set(cB.frontHalf, 0, 0).applyEuler(cB.group.rotation).add(cB.group.position);
      mid.copy(rearEnd).add(frontEnd).multiplyScalar(0.5);
      const span = Math.max(0.35, rearEnd.distanceTo(frontEnd));
      b.position.set(mid.x, mid.y, mid.z);
      b.scale.set(span, 1, 1);
      b.rotation.x = (cA.group.rotation.x + cB.group.rotation.x) * 0.5;
      b.rotation.z = (cA.group.rotation.z + cB.group.rotation.z) * 0.5;
    }
  }
}
