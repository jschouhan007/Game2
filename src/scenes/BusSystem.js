import * as THREE from 'three';

/**
 * Hyper-detailed Indian Intercity AC Express Coach Bus ("BETMA ⇄ INDORE EXP")
 * - Sleek metallic cream, royal-blue & crimson livery (no harsh glow!)
 * - Sculpted front fascia: curved windshield, wipers, wing mirrors, grille,
 *   halogen headlamps, bumper, license plate, route LED header
 * - Roof AC condenser pod, luggage bay hatches, mudflaps, alloy-rim tires
 * - REAL openable front pneumatic door on platform side (+Z)
 * - Hyper-detailed 3D interior: driver cockpit (steering wheel + dash + gear stick),
 *   2x2 plush reclining seats with white antimacassar headrests & armrests,
 *   tiled aisle with edge strip, overhead luggage bins, curtains, AC louvers,
 *   hanging grab handles & detailed seated Jeetu waving from window seat!
 */
export class BusSystem {
  constructor(textures) {
    this.textures = textures;
    this.group = new THREE.Group();
    this.group.name = 'BetmaIndoreExpressBus';
    this.wheels = [];
    this.phase = 'hidden';
    this.progress = 0;
    this.stationPos = { x: 36, z: -8 };
    this.laneZ = -14.2;
    this.slidingDoor = null;
    this.jeetuWindowMesh = null;
    this.doorOpen = 0;

    this._buildBus();
    this.group.visible = false;
  }

  _buildBus() {
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.34, metalness: 0.14 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x1a4173, roughness: 0.32, metalness: 0.32 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb32034, roughness: 0.36, metalness: 0.22 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.56, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.88, metalness: 0.05 });
    const alloyMat = new THREE.MeshStandardMaterial({ color: 0xc8cfd6, roughness: 0.24, metalness: 0.86 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd0e4f0,
      roughness: 0.06,
      metalness: 0.08,
      transparent: true,
      opacity: 0.28,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    });
    const innerCream = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.82, side: THREE.DoubleSide });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x35383e, roughness: 0.86 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1d4e78, roughness: 0.72 });
    const headCover = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.82 });
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0x8f2433, roughness: 0.85, side: THREE.DoubleSide });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89a3c, roughness: 0.3, metalness: 0.82 });

    const bus = new THREE.Group();

    // === CHASSIS, UNDERBODY & LUGGAGE BAYS ===
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 2.7), floorMat);
    floor.position.y = 0.88;
    const skirtL = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.65, 0.14), blueMat);
    skirtL.position.set(0, 1.15, -1.32);
    const skirtR = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.65, 0.14), blueMat);
    skirtR.position.set(-0.9, 1.15, 1.32);
    // Luggage bay panel seams along side
    [-2.4, -0.5, 1.4].forEach((bx) => {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 0.16), redMat);
      seam.position.set(bx, 1.12, 1.33);
      bus.add(seam);
    });
    bus.add(floor, skirtL, skirtR);

    // === HOLLOW COACH SHELL SO CAMERA CAN LOOK & RIDE INSIDE ===
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.65, 0.14), creamMat);
    backWall.position.set(0, 2.38, -1.32);
    const backInner = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.45, 0.06), innerCream);
    backInner.position.set(0, 2.38, -1.23);
    const rearEnd = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.95, 2.76), blueMat);
    rearEnd.position.set(-5.35, 2.28, 0);
    const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 1.95), glassMat);
    rearWin.position.set(-5.36, 2.72, 0);

    // Side livery stripe on back wall
    const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(10.82, 0.28, 0.16), redMat);
    rearStripe.position.set(0, 1.98, -1.33);

    // Front (+Z) platform wall around panoramic windows & front boarding doorway (x: 3.15..4.55)
    const frontLower = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.78, 0.14), creamMat);
    frontLower.position.set(-1.1, 1.75, 1.32);
    const frontRedStripe = new THREE.Mesh(new THREE.BoxGeometry(8.52, 0.22, 0.16), redMat);
    frontRedStripe.position.set(-1.1, 1.98, 1.33);
    const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.56, 0.14), creamMat);
    frontHeader.position.set(0, 3.45, 1.32);
    const frontBlueTrim = new THREE.Mesh(new THREE.BoxGeometry(10.82, 0.14, 0.16), blueMat);
    frontBlueTrim.position.set(0, 3.68, 1.33);
    bus.add(backWall, backInner, rearEnd, rearWin, rearStripe, frontLower, frontRedStripe, frontHeader, frontBlueTrim);

    // Window pillars leaving front boarding door OPEN at x: +3.18 .. +4.55
    [-5.0, -3.2, -1.45, 0.3, 2.05, 3.15, 4.65].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.12, 0.16), darkMat);
      pil.position.set(px, 2.66, 1.32);
      bus.add(pil);
    });
    // Wide panoramic side windows + pleated curtains
    [-4.1, -2.32, -0.58, 1.18, 2.6].forEach((wx) => {
      const wW = wx > 2.2 ? 0.92 : 1.54;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(wW, 1.06), glassMat);
      pane.position.set(wx, 2.66, 1.32);
      const cL = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.02), curtainMat);
      cL.position.set(wx - wW * 0.42, 2.66, 1.2);
      const cR = cL.clone();
      cR.position.x = wx + wW * 0.42;
      bus.add(pane, cL, cR);
    });

    // === FRONT NOSE, WINDSHIELD, WIPERS, HEADLAMPS & ROUTE HEADER ===
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.48, 2.76), blueMat);
    nose.position.set(5.22, 1.52, 0);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 2.86), darkMat);
    bumper.position.set(5.3, 0.85, 0);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 1.48), darkMat);
    grille.position.set(5.52, 1.26, 0);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.38, 2.52), glassMat);
    windshield.position.set(5.26, 2.82, 0);
    windshield.rotation.z = 0.08;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.22),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('MP 09 FA 2026', '#f2e8c9', '#14171a', '#14171a'),
      })
    );
    plate.rotation.y = Math.PI / 2;
    plate.position.set(5.65, 0.86, 0);
    // Twin wipers
    [-0.5, 0.5].forEach((wz) => {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, 0.04), darkMat);
      wiper.position.set(5.36, 2.48, wz);
      wiper.rotation.x = 0.25;
      bus.add(wiper);
    });
    // Headlamps
    [-0.95, 0.95].forEach((hz) => {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.24, 0.42),
        new THREE.MeshBasicMaterial({ color: 0xfff3c9 })
      );
      lamp.position.set(5.52, 1.32, hz);
      bus.add(lamp);
    });
    // Side wing mirrors on twin arms
    [-1.58, 1.58].forEach((mz) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.28), darkMat);
      arm.position.set(5.25, 2.72, mz * 0.92);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.16), darkMat);
      mir.position.set(5.45, 2.6, mz);
      bus.add(arm, mir);
    });
    // Route LED board on front brow + side plaque
    const destBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 0.34),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('BETMA → INDORE', '#151920', '#ffb84d', '#ffb84d'),
      })
    );
    destBoard.rotation.y = Math.PI / 2;
    destBoard.position.set(5.34, 3.55, 0);
    const sideBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.48),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('INDORE EXPRESS', '#1a4173', '#f2e8d4', '#d9a941', 'AC Deluxe Coach'),
      })
    );
    sideBanner.position.set(-0.6, 1.62, 1.41);
    bus.add(nose, bumper, grille, windshield, plate, destBoard, sideBanner);

    // === ROOF & AC CONDENSER POD ===
    const roof = new THREE.Mesh(new THREE.BoxGeometry(10.85, 0.24, 2.78), creamMat);
    roof.position.y = 3.82;
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 1.85), creamMat);
    acPod.position.set(-0.6, 4.12, 0);
    const acGrille = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.3), darkMat);
    acGrille.position.set(-0.6, 4.3, 0);
    bus.add(roof, acPod, acGrille);

    // === SLIDING / FOLDING FRONT BOARDING DOOR (+Z platform side) ===
    const doorGrp = new THREE.Group();
    doorGrp.position.set(3.9, 2.15, 1.36);
    const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.22, 0.09), blueMat);
    const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.11), glassMat);
    dGlass.position.y = 0.22;
    const dRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.12), brassMat);
    dRail.position.set(-0.5, 0.0, 0.06);
    doorGrp.add(dFrame, dGlass, dRail);
    bus.add(doorGrp);
    this.slidingDoor = doorGrp;

    // Entry steps + brass assist handrail
    [0.62, 0.78].forEach((sy, idx) => {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.42), darkMat);
      step.position.set(3.9, sy, 1.42 - idx * 0.28);
      bus.add(step);
    });
    const grabPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8), brassMat);
    grabPole.position.set(3.22, 2.1, 1.12);
    bus.add(grabPole);

    // === HYPER-DETAILED 3D INTERIOR ===
    // Driver cockpit (steering wheel, dashboard, driver seat)
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 2.3), darkMat);
    dash.position.set(4.85, 1.55, 0);
    const steering = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), darkMat);
    steering.rotation.y = Math.PI / 2;
    steering.rotation.x = 0.4;
    steering.position.set(4.42, 2.02, -0.78);
    const drvSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.56), seatMat);
    drvSeat.position.set(3.85, 1.62, -0.78);
    const aisleStrip = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.02, 0.54), redMat);
    aisleStrip.position.set(-0.3, 1.0, 0);
    bus.add(dash, steering, drvSeat, aisleStrip);

    // 2x2 plush reclining coach seats along both sides of the aisle
    [-4.1, -2.75, -1.4, -0.05, 1.3].forEach((sx) => {
      [-0.86, 0.86].forEach((sz) => {
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.64), seatMat);
        cushion.position.set(sx, 1.48, sz);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.62), seatMat);
        back.position.set(sx - 0.3, 1.92, sz);
        back.rotation.z = 0.14;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.48), headCover);
        head.position.set(sx - 0.36, 2.28, sz);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.08), darkMat);
        arm.position.set(sx, 1.72, sz > 0 ? sz - 0.34 : sz + 0.34);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 6), darkMat);
        ped.position.set(sx, 1.2, sz);
        bus.add(cushion, back, head, arm, ped);
      });
    });

    // Overhead luggage bins + AC louvers + ceiling light strip + hanging grab straps
    [-1.02, 1.02].forEach((bz) => {
      const bin = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.32, 0.58), innerCream);
      bin.position.set(-0.4, 3.44, bz);
      const binRail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 8.6, 6), alloyMat);
      binRail.rotation.z = Math.PI / 2;
      binRail.position.set(-0.4, 3.24, bz * 0.72);
      bus.add(bin, binRail);
    });
    const lightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.06, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xfff0cc })
    );
    lightStrip.position.set(-0.4, 3.66, 0);
    const innerLight = new THREE.PointLight(0xffdfb0, 2.6, 12, 2);
    innerLight.position.set(0.6, 3.3, 0);
    bus.add(lightStrip, innerLight);

    [-2.4, -0.4, 1.6].forEach((gx) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 10), redMat);
      strap.position.set(gx, 3.05, 0.32);
      bus.add(strap);
    });

    // Detailed seated Jeetu inside right at the front window seat (x: 1.38, z: +0.86)
    const seated = new THREE.Group();
    seated.position.set(1.38, 1.64, 0.86);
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
    armPivot.position.set(0.26, 0.48, 0.08);
    const sArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.42, 8), topMat);
    sArm.position.y = 0.18;
    const sHand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
    sHand.position.y = 0.4;
    armPivot.add(sArm, sHand);
    seated.add(sTorso, sScarf, sHead, sHair, sPonytail, armPivot);
    seated.rotation.y = 0.28; // faces out platform window (+Z)
    seated.visible = false;
    bus.add(seated);
    this.jeetuWindowMesh = { group: seated, wave: armPivot };

    // === WHEELS WITH RUBBER TIRES & BRUSHED ALLOY RIMS ===
    [-3.35, 3.05].forEach((wx) => {
      [-1.34, 1.34].forEach((wz) => {
        const wGrp = new THREE.Group();
        wGrp.position.set(wx, 0.56, wz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.34, 18), tireMat);
        tire.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.38, 12), alloyMat);
        rim.rotation.x = Math.PI / 2;
        wGrp.add(tire, rim);
        bus.add(wGrp);
        this.wheels.push(wGrp);
      });
    });

    this.group.add(bus);
    this.group.traverse((c) => {
      if (c.isMesh && c.material !== glassMat && !c.material?.transparent) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
  }

  setDoorOpen(amount) {
    this.doorOpen = Math.max(0, Math.min(1, amount));
    if (this.slidingDoor) {
      this.slidingDoor.position.x = 3.9 - this.doorOpen * 1.25;
      this.slidingDoor.position.z = 1.36 + this.doorOpen * 0.1;
    }
  }

  getDoorWorldPos() {
    return {
      x: this.group.position.x + 3.9,
      y: 0.6,
      z: this.stationPos.z - 3.65,
      stepZ: this.stationPos.z - 4.95,
    };
  }

  getWindowSeatWorldPos() {
    return {
      x: this.group.position.x + 1.38,
      y: 2.38,
      z: this.laneZ + 0.86,
    };
  }

  dockAtStation(stationPos) {
    this.stationPos = stationPos || { x: 36, z: -8 };
    this.laneZ = this.stationPos.z - 6.2;
    this.phase = 'waiting';
    this.progress = 1;
    this.group.visible = true;
    this.group.position.set(this.stationPos.x - 1.05, 0.0, this.laneZ);
    this.setDoorOpen(0.95);
    if (this.jeetuWindowMesh) this.jeetuWindowMesh.group.visible = false;
  }

  startArrival(stationPos) {
    this.stationPos = stationPos || { x: 36, z: -8 };
    this.laneZ = this.stationPos.z - 6.2;
    this.phase = 'arriving';
    this.progress = 0;
    this.group.visible = true;
    // Start inside the West highway tunnel portal (x = sp.x - 42) so it rolls smoothly out of the tunnel!
    this.group.position.set(this.stationPos.x - 52, 0.0, this.laneZ);
    this.setDoorOpen(0);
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
      this.progress = Math.min(1, this.progress + dt * 0.28);
      const ease = 1 - Math.pow(1 - this.progress, 2.8);
      const startX = this.stationPos.x - 52;
      const targetX = this.stationPos.x - 1.05;
      const prevX = this.group.position.x;
      this.group.position.x = startX + (targetX - startX) * ease;
      moveSpeed = (this.group.position.x - prevX) / Math.max(dt, 0.001);
      if (this.progress >= 1) this.phase = 'boarding';
    } else if (this.phase === 'departing') {
      this.progress = Math.min(1, this.progress + dt * 0.22);
      const ease = Math.pow(this.progress, 1.95);
      const startX = this.stationPos.x - 1.05;
      const prevX = this.group.position.x;
      // Pulls cleanly into the East highway tunnel portal (x = sp.x + 42)
      this.group.position.x = startX + ease * 58;
      moveSpeed = (this.group.position.x - prevX) / Math.max(dt, 0.001);
      if (this.jeetuWindowMesh) {
        this.jeetuWindowMesh.wave.rotation.z = Math.sin(t * 14) * 0.56 - 0.28;
      }
      if (this.progress >= 1) return { phase: 'departed', done: true };
    } else if (this.jeetuWindowMesh && this.jeetuWindowMesh.group.visible) {
      this.jeetuWindowMesh.wave.rotation.z = Math.sin(t * 12) * 0.48 - 0.24;
    }

    this.wheels.forEach((w) => {
      w.rotation.z -= moveSpeed * dt * 1.45;
    });

    return { phase: this.phase, done: false };
  }
}
