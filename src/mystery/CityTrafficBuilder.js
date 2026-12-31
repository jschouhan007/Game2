import * as THREE from 'three';

/**
 * SMART CITY TRAFFIC, SIGNAL GANTRIES, LED COUNTDOWN CROSSWALKS,
 * ANIMATED RAIL-CROSSING BOOM GATES, BUS STOPS & CROSSWALK PEDESTRIANS
 *
 * All three cities share one coordinated signal brain:
 *  - Vehicles track stop lines, safe bumper spacing, crosswalk pedestrian yields,
 *    rail-crossing boom gates, and brief bus/angkot stop dwells.
 *  - LED pedestrian signal heads display live WAIT / WALK + numeric 9..1 countdowns.
 *  - Articulated sidewalk pedestrians queue neatly at curbs and cross zebra stripes
 *    strictly on WALK signals.
 *  - Auto-activating headlight beam cones & brake lamps react cleanly to sunset/night.
 */

const PHASE_DUR = {
  NS_GREEN: 9.0,
  NS_AMBER: 2.5,
  ALL_RED_1: 1.4,
  EW_GREEN: 9.0,
  EW_AMBER: 2.5,
  ALL_RED_2: 1.4,
};

const PHASE_ORDER = ['NS_GREEN', 'NS_AMBER', 'ALL_RED_1', 'EW_GREEN', 'EW_AMBER', 'ALL_RED_2'];

export class CityTrafficBuilder {
  constructor(venue, scene, opts = {}) {
    this.v = venue;
    this.scene = scene || venue.scene;
    this.root = venue.root;
    this.onCrosswalkWalkChirp = opts.onCrosswalkWalkChirp || null;

    this.group = new THREE.Group();
    this.group.name = 'ThreeCityTrafficSystem';
    this.root.add(this.group);

    this.vehicles = [];
    this.intersections = [];
    this.pedestrians = [];
    this.railGates = [];
    this.busStops = [];
    this.headlightBeams = [];
    this.beaconMats = [];

    this._time = 0;
    this._nightFactor = 0;
    this._targetNight = 0;
    this._chirpCooldown = 0;

    this._initSharedMaterials();
    this._buildIntersections();
    this._buildBusStopZones();
    this._buildRailCrossingGates();
    this._spawnCityTraffic();
    this._spawnCrosswalkPedestrians();
  }

  _initSharedMaterials() {
    this.tireMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.88, metalness: 0.05 });
    this.rimMat = new THREE.MeshStandardMaterial({ color: 0xd0d6dc, roughness: 0.28, metalness: 0.82 });
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x1f3344, roughness: 0.14, metalness: 0.55 });
    this.headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff5d4 });
    this.chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.24, metalness: 0.88 });
    this.darkTrim = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.68, metalness: 0.2 });
    this.poleMat = new THREE.MeshStandardMaterial({ color: 0x2c343d, roughness: 0.45, metalness: 0.68 });
    this.taxiSignMat = new THREE.MeshBasicMaterial({ color: 0xffe48f });
    this.zebraMat = new THREE.MeshStandardMaterial({ color: 0xf0ead8, roughness: 0.82 });
    this.stopLineMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.78 });
    this.beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff4c4,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.headlightBeams.push(this.beamMat);
    this.gateRedMat = new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.55 });
    this.gateWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.55 });
    this.skinMat = new THREE.MeshStandardMaterial({ color: 0xdcb392, roughness: 0.78 });
  }

  _makeCountdownCanvas() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const draw = (mode, seconds) => {
      ctx.fillStyle = '#15191e';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#3c4550';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 120, 120);
      if (mode === 'WALK') {
        ctx.fillStyle = '#38d38a';
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WALK', 64, 42);
        ctx.font = 'bold 58px sans-serif';
        ctx.fillText(String(Math.max(1, seconds)), 64, 102);
      } else if (mode === 'FLASH') {
        ctx.fillStyle = Math.floor(this._time * 4) % 2 === 0 ? '#ffb74d' : '#553a14';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HURRY', 64, 42);
        ctx.font = 'bold 56px sans-serif';
        ctx.fillText(String(Math.max(1, seconds)), 64, 102);
      } else {
        ctx.fillStyle = '#ff5c5c';
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WAIT', 64, 52);
        ctx.font = 'bold 42px sans-serif';
        ctx.fillText(String(Math.max(1, seconds)), 64, 98);
      }
      tex.needsUpdate = true;
    };
    draw('WAIT', 9);
    return { tex, draw, lastKey: '' };
  }

  _makeTrafficPole(x, z, yaw, hasPedHead = true) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.9, 8), this.poleMat);
    post.position.y = 2.45;
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.2), this.poleMat);
    arm.position.set(0, 4.65, 1.0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.28, 0.36), this.darkTrim);
    box.position.set(0, 4.35, 1.95);
    const redMat = new THREE.MeshBasicMaterial({ color: 0x3b1212 });
    const ambMat = new THREE.MeshBasicMaterial({ color: 0x3b2c0d });
    const grnMat = new THREE.MeshBasicMaterial({ color: 0x0e3b24 });
    const makeLens = (y, mat) => {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), mat);
      l.position.set(0, y, 2.14);
      const lBack = l.clone();
      lBack.position.z = 1.76;
      lBack.rotation.y = Math.PI;
      box.add(l, lBack);
    };
    makeLens(0.36, redMat);
    makeLens(0.0, ambMat);
    makeLens(-0.36, grnMat);

    g.add(post, arm, box);

    let pedHead = null;
    if (hasPedHead) {
      pedHead = this._makeCountdownCanvas();
      const pMat = new THREE.MeshBasicMaterial({ map: pedHead.tex });
      const pBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.22), this.darkTrim);
      pBox.position.set(0, 2.8, 0.16);
      const pFace = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), pMat);
      pFace.position.set(0, 0, 0.12);
      const pBack = pFace.clone();
      pBack.position.z = -0.12;
      pBack.rotation.y = Math.PI;
      pBox.add(pFace, pBack);
      g.add(pBox);
    }

    this.group.add(g);
    return { redMat, ambMat, grnMat, pedHead };
  }

  _buildIntersections() {
    const specs = [
      // Little Tokyo
      { id: 'tokyo_main', city: 'Little Tokyo', x: -208, z: 30, offset: 0.0, hasCross: true },
      { id: 'tokyo_east', city: 'Little Tokyo', x: -164, z: 30, offset: 7.5, hasCross: true },
      { id: 'tokyo_north', city: 'Little Tokyo', x: -164, z: -54, offset: 14.0, hasCross: true },
      // Jaiuu's World
      { id: 'jaiuu_south', city: "Jaiuu's World", x: -34, z: -102, offset: 4.0, hasCross: true },
      { id: 'jaiuu_royal', city: "Jaiuu's World", x: 54, z: -152, offset: 11.0, hasCross: true },
      { id: 'jaiuu_north', city: "Jaiuu's World", x: -34, z: -152, offset: 18.0, hasCross: true },
      // Jeetu's World
      { id: 'jeetu_west', city: "Jeetu's World", x: -40, z: 30, offset: 3.0, hasCross: true },
      { id: 'jeetu_east', city: "Jeetu's World", x: 18, z: 30, offset: 12.0, hasCross: true },
    ];

    specs.forEach((s) => {
      // Painted zebra stripes on EW & NS crossing sides (flush offset y=0.032)
      for (let k = -3.0; k <= 3.0; k += 1.2) {
        const zStripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.014, 2.2), this.zebraMat);
        zStripe1.position.set(s.x + k, 0.032, s.z + 5.8);
        const zStripe2 = zStripe1.clone();
        zStripe2.position.z = s.z - 5.8;
        this.group.add(zStripe1, zStripe2);
      }

      // Corner signal gantries (2 opposing corners cleanly readable from all directions!)
      const ewPoleA = this._makeTrafficPole(s.x + 5.8, s.z + 5.8, -Math.PI / 2, true);
      const ewPoleB = this._makeTrafficPole(s.x - 5.8, s.z - 5.8, Math.PI / 2, true);
      const nsPoleA = this._makeTrafficPole(s.x - 5.8, s.z + 5.8, 0, true);
      const nsPoleB = this._makeTrafficPole(s.x + 5.8, s.z - 5.8, Math.PI, true);

      // Painted stop lines for cars
      const sLineE = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 4.2), this.stopLineMat);
      sLineE.position.set(s.x - 7.8, 0.03, s.z + 2.4);
      const sLineW = sLineE.clone();
      sLineW.position.set(s.x + 7.8, 0.03, s.z - 2.4);
      this.group.add(sLineE, sLineW);

      const totalCycle = Object.values(PHASE_DUR).reduce((a, b) => a + b, 0);
      this.intersections.push({
        ...s,
        cycleTime: s.offset % totalCycle,
        totalCycle,
        phase: 'NS_GREEN',
        phaseRem: PHASE_DUR.NS_GREEN,
        nsState: 'GREEN',
        ewState: 'RED',
        ewPedWalk: 'WALK',
        nsPedWalk: 'WAIT',
        activeWalkers: 0,
        ewPoles: [ewPoleA, ewPoleB],
        nsPoles: [nsPoleA, nsPoleB],
      });
    });
  }

  _buildBusStopZones() {
    this.busStops = [
      { id: 'tokyo_stop', x: -208, z: 32.8, radius: 5.5 },
      { id: 'jaiuu_stop', x: -20, z: -99.4, radius: 5.5 },
      { id: 'jeetu_stop', x: -54, z: 32.6, radius: 5.5 },
    ];
  }

  _buildRailCrossingGates() {
    const spots = [
      { id: 'rc_tokyo', x: -128.5, z: 12, yaw: Math.PI / 2, trainX: -124, trainZ: 12 },
      { id: 'rc_jaiuu', x: 8, z: -79.2, yaw: 0, trainX: 8, trainZ: -74 },
      { id: 'rc_jeetu', x: 0, z: 113.8, yaw: Math.PI, trainX: 0, trainZ: 119 },
    ];
    spots.forEach((sp) => {
      const g = new THREE.Group();
      g.position.set(sp.x, 0, sp.z);
      g.rotation.y = sp.yaw;

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 0.32), this.poleMat);
      post.position.set(-2.6, 1.1, 0);
      post.castShadow = true;

      // Striped pivoting barrier arm
      const pivot = new THREE.Group();
      pivot.position.set(-2.45, 1.45, 0);
      for (let s = 0; s < 6; s++) {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(0.86, 0.14, 0.12),
          s % 2 === 0 ? this.gateRedMat : this.gateWhiteMat
        );
        seg.position.x = 0.45 + s * 0.86;
        pivot.add(seg);
      }
      // Twin flashing red warning lamps
      const l1Mat = new THREE.MeshBasicMaterial({ color: 0x3b1212 });
      const l2Mat = new THREE.MeshBasicMaterial({ color: 0x3b1212 });
      const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), l1Mat);
      l1.position.set(-2.95, 2.05, 0.18);
      const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), l2Mat);
      l2.position.set(-2.25, 2.05, 0.18);

      g.add(post, pivot, l1, l2);
      this.group.add(g);
      this.railGates.push({
        ...sp,
        pivot,
        l1Mat,
        l2Mat,
        downAmt: 0,
        active: false,
      });
    });
  }

  _makeCarMesh(kind, primaryHex, secondaryHex = 0xf4efe3) {
    const g = new THREE.Group();
    const wheels = [];
    const bodyMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.3, metalness: 0.28 });
    const secMat = new THREE.MeshStandardMaterial({ color: secondaryHex, roughness: 0.42, metalness: 0.15 });
    const brakeMat = new THREE.MeshBasicMaterial({ color: 0x8f1a1a });
    const blinkMat = new THREE.MeshBasicMaterial({ color: 0x4f3610 });

    const addWheel = (x, y, z, radius = 0.34, width = 0.22) => {
      const wg = new THREE.Group();
      wg.position.set(x, y, z);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 12), this.tireMat);
      tire.rotation.z = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 8), this.rimMat);
      rim.rotation.z = Math.PI / 2;
      wg.add(tire, rim);
      g.add(wg);
      wheels.push({ mesh: wg, r: radius });
    };

    const addHeadlightBeams = (zFront, spread = 0.65) => {
      for (const sx of [-spread, spread]) {
        const beam = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4.8, 10, 1, true), this.beamMat);
        beam.rotation.x = -Math.PI / 2;
        beam.position.set(sx, 0.58, zFront + 2.45);
        g.add(beam);
      }
    };

    let beacon = null;

    if (kind === 'bus') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.25, 7.8), bodyMat);
      body.position.y = 1.48;
      body.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.24, 7.5), secMat);
      roof.position.y = 2.7;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 7.84), secMat);
      stripe.position.y = 1.15;
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.39, 0.85, 6.2), this.glassMat);
      sideWin.position.set(0, 1.9, -0.15);
      const frontWin = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.0, 0.1), this.glassMat);
      frontWin.position.set(0, 1.9, 3.92);
      const dest = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.26, 0.1), this.taxiSignMat);
      dest.position.set(0, 2.52, 3.92);
      const ac1 = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.28, 1.65), secMat);
      ac1.position.set(0, 2.94, 0.4);
      g.add(body, roof, stripe, sideWin, frontWin, dest, ac1);
      for (const sx of [-0.88, 0.88]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.06), this.headlightMat);
        hl.position.set(sx, 0.72, 3.92);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.06), brakeMat);
        tl.position.set(sx, 0.78, -3.92);
        g.add(hl, tl);
      }
      addHeadlightBeams(3.92, 0.86);
      addWheel(-1.14, 0.46, 2.35, 0.46, 0.28);
      addWheel(1.14, 0.46, 2.35, 0.46, 0.28);
      addWheel(-1.14, 0.46, -2.35, 0.46, 0.28);
      addWheel(1.14, 0.46, -2.35, 0.46, 0.28);
      return { group: g, wheels, brakeMat, blinkMat, beacon };
    }

    if (kind === 'firetruck') {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.75, 2.0), bodyMat);
      cab.position.set(0, 1.25, 1.65);
      cab.castShadow = true;
      const rear = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.55, 3.6), bodyMat);
      rear.position.set(0, 1.15, -1.05);
      rear.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.22, 5.55), secMat);
      stripe.position.set(0, 1.0, 0);
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.74, 0.1), this.glassMat);
      ws.position.set(0, 1.6, 2.66);
      const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 3.6), this.chromeMat);
      ladder.position.set(0, 2.08, -0.75);
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
      beacon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.34), beaconMat);
      beacon.position.set(0, 2.25, 1.75);
      this.beaconMats.push(beaconMat);
      g.add(cab, rear, stripe, ws, ladder, beacon);
      for (const sx of [-0.74, 0.74]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.06), this.headlightMat);
        hl.position.set(sx, 0.72, 2.66);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.06), brakeMat);
        tl.position.set(sx, 0.76, -2.86);
        g.add(hl, tl);
      }
      addHeadlightBeams(2.66, 0.72);
      addWheel(-1.02, 0.4, 1.62, 0.4, 0.24);
      addWheel(1.02, 0.4, 1.62, 0.4, 0.24);
      addWheel(-1.02, 0.4, -1.65, 0.4, 0.24);
      addWheel(1.02, 0.4, -1.65, 0.4, 0.24);
      return { group: g, wheels, brakeMat, blinkMat, beacon };
    }

    if (kind === 'postvan') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.78, 4.45), bodyMat);
      box.position.y = 1.24;
      box.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 4.48), secMat);
      band.position.y = 1.02;
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.68, 0.1), this.glassMat);
      ws.position.set(0, 1.56, 2.24);
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffb830 });
      beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 10), beaconMat);
      beacon.position.set(0, 2.24, 0.65);
      this.beaconMats.push(beaconMat);
      g.add(box, band, ws, beacon);
      for (const sx of [-0.66, 0.66]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), this.headlightMat);
        hl.position.set(sx, 0.68, 2.24);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.06), brakeMat);
        tl.position.set(sx, 0.72, -2.24);
        g.add(hl, tl);
      }
      addHeadlightBeams(2.24, 0.65);
      addWheel(-0.92, 0.36, 1.42, 0.36, 0.22);
      addWheel(0.92, 0.36, 1.42, 0.36, 0.22);
      addWheel(-0.92, 0.36, -1.42, 0.36, 0.22);
      addWheel(0.92, 0.36, -1.42, 0.36, 0.22);
      return { group: g, wheels, brakeMat, blinkMat, beacon };
    }

    if (kind === 'scooter') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 1.55), bodyMat);
      deck.position.set(0, 0.42, 0);
      deck.castShadow = true;
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.72, 0.22), bodyMat);
      shield.position.set(0, 0.85, 0.6);
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.56), secMat);
      cargo.position.set(0, 0.96, -0.52);
      const rider = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 4, 6), this.darkTrim);
      rider.position.set(0, 1.08, -0.05);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), secMat);
      head.position.set(0, 1.5, -0.02);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), this.headlightMat);
      hl.position.set(0, 0.92, 0.73);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.05), brakeMat);
      tl.position.set(0, 0.65, -0.8);
      g.add(deck, shield, cargo, rider, head, hl, tl);
      addWheel(0, 0.26, 0.55, 0.26, 0.14);
      addWheel(0, 0.26, -0.55, 0.26, 0.14);
      return { group: g, wheels, brakeMat, blinkMat, beacon };
    }

    if (kind === 'van' || kind === 'angkot') {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 3.85), bodyMat);
      chassis.position.y = 0.68;
      chassis.castShadow = true;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.96, 3.55), secMat);
      upper.position.set(0, 1.48, -0.06);
      upper.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.81, 0.14, 3.87), bodyMat);
      stripe.position.y = 1.06;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, 0.08), this.glassMat);
      windshield.position.set(0, 1.46, 1.72);
      const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 0.08), this.glassMat);
      rearGlass.position.set(0, 1.46, -1.84);
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 2.75), this.glassMat);
      sideWin.position.set(0, 1.5, -0.15);
      const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 2.2), this.chromeMat);
      roofRack.position.set(0, 2.0, -0.25);
      g.add(chassis, upper, stripe, windshield, rearGlass, sideWin, roofRack);
      for (const sx of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), this.headlightMat);
        hl.position.set(sx, 0.72, 1.95);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.06), brakeMat);
        tl.position.set(sx, 0.72, -1.95);
        g.add(hl, tl);
      }
      addHeadlightBeams(1.95, 0.62);
      addWheel(-0.88, 0.34, 1.24);
      addWheel(0.88, 0.34, 1.24);
      addWheel(-0.88, 0.34, -1.24);
      addWheel(0.88, 0.34, -1.24);
      return { group: g, wheels, brakeMat, blinkMat, beacon };
    }

    // Sedan / Tokyo Taxi / Electric SUV
    const isSuv = kind === 'suv';
    const w = isSuv ? 1.94 : 1.82;
    const len = isSuv ? 4.45 : 4.32;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, isSuv ? 0.72 : 0.58, len), bodyMat);
    body.position.y = isSuv ? 0.72 : 0.6;
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, isSuv ? 0.74 : 0.58, isSuv ? 2.85 : 2.15), bodyMat);
    cabin.position.set(0, isSuv ? 1.42 : 1.15, -0.2);
    cabin.castShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, isSuv ? 0.56 : 0.44, isSuv ? 2.5 : 1.86), this.glassMat);
    glass.position.set(0, isSuv ? 1.42 : 1.14, -0.2);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.08), this.chromeMat);
    grille.position.set(0, 0.6, len * 0.5 + 0.01);
    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.08, len + 0.02), secMat);
    trimBand.position.y = 0.66;
    g.add(body, cabin, glass, grille, trimBand);

    if (kind === 'taxi') {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.28), this.taxiSignMat);
      sign.position.set(0, 1.54, 0.12);
      g.add(sign);
    }
    for (const sx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.06), this.headlightMat);
      hl.position.set(sx, 0.66, len * 0.5 + 0.01);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.06), brakeMat);
      tl.position.set(sx, 0.68, -len * 0.5 - 0.01);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.06), blinkMat);
      bl.position.set(sx * 1.24, 0.66, len * 0.5 + 0.01);
      g.add(hl, tl, bl);
    }
    addHeadlightBeams(len * 0.5, 0.66);
    const wr = isSuv ? 0.38 : 0.34;
    addWheel(-w * 0.49, wr, 1.38, wr, 0.22);
    addWheel(w * 0.49, wr, 1.38, wr, 0.22);
    addWheel(-w * 0.49, wr, -1.38, wr, 0.22);
    addWheel(w * 0.49, wr, -1.38, wr, 0.22);
    return { group: g, wheels, brakeMat, blinkMat, beacon };
  }

  _addLaneRoute(routeId, pts, specs) {
    const curve = new THREE.CatmullRomCurve3(
      pts.map(([x, z]) => new THREE.Vector3(x, 0.03, z)),
      true,
      'catmullrom',
      0.15
    );
    const totalLen = curve.getLength();
    specs.forEach((sp, idx) => {
      const built = this._makeCarMesh(sp.kind, sp.color, sp.accent);
      this.group.add(built.group);
      this.vehicles.push({
        routeId,
        id: `${routeId}_${idx}`,
        kind: sp.kind,
        curve,
        totalLen,
        u: sp.u,
        baseSpeed: sp.speed,
        speed: sp.speed,
        dwellTimer: 0,
        lastStopId: '',
        braking: false,
        group: built.group,
        wheels: built.wheels,
        brakeMat: built.brakeMat,
        blinkMat: built.blinkMat,
        beacon: built.beacon,
        length: sp.kind === 'bus' ? 8.2 : sp.kind === 'firetruck' ? 5.8 : sp.kind === 'scooter' ? 1.8 : 4.5,
      });
    });
  }

  _spawnCityTraffic() {
    // 1. Little Tokyo — Sakura Dori & Tori Ave loop
    this._addLaneRoute(
      'tokyo_cw',
      [[-253, 32.8], [-167, 32.8], [-167, -51.4], [-253, -51.4]],
      [
        { kind: 'bus', color: 0x245c8a, accent: 0xf4eee0, u: 0.02, speed: 7.2 },
        { kind: 'taxi', color: 0xe6a825, accent: 0x22303c, u: 0.16, speed: 9.0 },
        { kind: 'van', color: 0x4b8ca8, accent: 0xeef3f6, u: 0.3, speed: 8.2 },
        { kind: 'firetruck', color: 0xc82b24, accent: 0xf5f0e4, u: 0.45, speed: 8.8 },
        { kind: 'scooter', color: 0x2f7d5b, accent: 0xf4c542, u: 0.6, speed: 7.6 },
        { kind: 'taxi', color: 0x2c8f5e, accent: 0xe8b92a, u: 0.74, speed: 8.9 },
        { kind: 'suv', color: 0x3b6ea5, accent: 0xd9e1e8, u: 0.88, speed: 9.2 },
      ]
    );
    // Little Tokyo opposite lane
    this._addLaneRoute(
      'tokyo_ccw',
      [[-161, 27.2], [-259, 27.2], [-259, -56.6], [-161, -56.6]],
      [
        { kind: 'sedan', color: 0xd97538, accent: 0xf2e8d5, u: 0.14, speed: 8.6 },
        { kind: 'postvan', color: 0xc93b33, accent: 0xf7f2eb, u: 0.48, speed: 8.0 },
        { kind: 'taxi', color: 0xe6a825, accent: 0x22303c, u: 0.79, speed: 8.9 },
      ]
    );

    // 2. Jaiuu's World — Outer Avenue Loop
    this._addLaneRoute(
      'jaiuu_outer',
      [[-80, -99.4], [91.5, -99.4], [91.5, -199.4], [-80, -199.4]],
      [
        { kind: 'bus', color: 0xc96228, accent: 0xf4e3b8, u: 0.03, speed: 7.8 },
        { kind: 'angkot', color: 0x1e8f8a, accent: 0xf4b942, u: 0.17, speed: 8.9 },
        { kind: 'suv', color: 0x245582, accent: 0xc9d2db, u: 0.3, speed: 10.6 },
        { kind: 'postvan', color: 0xd96b27, accent: 0xf4efe3, u: 0.44, speed: 8.5 },
        { kind: 'sedan', color: 0xb8333a, accent: 0xf4d27c, u: 0.58, speed: 10.0 },
        { kind: 'scooter', color: 0xc92c34, accent: 0xf0ede4, u: 0.72, speed: 8.2 },
        { kind: 'angkot', color: 0x3b7a57, accent: 0xe8d9b8, u: 0.86, speed: 9.0 },
      ]
    );
    // Jaiuu's World Inner Loop
    this._addLaneRoute(
      'jaiuu_inner',
      [[-31.5, -149.4], [51.5, -149.4], [51.5, -199.8], [-31.5, -199.8]],
      [
        { kind: 'firetruck', color: 0xc62d26, accent: 0xf4f0e4, u: 0.1, speed: 8.9 },
        { kind: 'van', color: 0xc26538, accent: 0xf5ede0, u: 0.42, speed: 8.6 },
        { kind: 'sedan', color: 0xd4a428, accent: 0x262e35, u: 0.75, speed: 9.4 },
      ]
    );

    // 3. Jeetu's World — Scenic Village Lane Loop
    this._addLaneRoute(
      'jeetu_lane',
      [[-64, 32.6], [48, 32.6], [48, 27.4], [-64, 27.4]],
      [
        { kind: 'bus', color: 0x2b6e52, accent: 0xf2cf7e, u: 0.08, speed: 7.0 },
        { kind: 'sedan', color: 0x9e2b36, accent: 0xf2cf7e, u: 0.42, speed: 8.2 },
        { kind: 'postvan', color: 0x2c5c8a, accent: 0xf3ead6, u: 0.74, speed: 7.5 },
      ]
    );
  }

  _makePedMesh(coatHex, pantsHex, hairHex, hasBag = false) {
    const g = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.78 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.85 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 });

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), pantsMat);
    legL.position.set(-0.1, 0.36, 0);
    const legR = legL.clone();
    legR.position.x = 0.1;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), coatMat);
    torso.position.set(0, 1.0, 0);
    torso.castShadow = true;

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.13), coatMat);
    armL.position.set(-0.28, 0.98, 0);
    const armR = armL.clone();
    armR.position.x = 0.28;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), this.skinMat);
    head.position.set(0, 1.48, 0);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 1.5, -0.02);
    g.add(legL, legR, torso, armL, armR, head, hair);

    if (hasBag) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.14), this.darkTrim);
      bag.position.set(0, 1.0, -0.18);
      g.add(bag);
    }
    return { group: g, legL, legR, armL, armR };
  }

  _spawnCrosswalkPedestrians() {
    const outfits = [
      [0xc83226, 0x262d36, 0x1e1b18],
      [0x24426b, 0x454f59, 0x2c221b],
      [0x2b6e52, 0x3b352c, 0x1b1917],
      [0xd9a441, 0x2f3b4a, 0x3e2a1e],
      [0xa64b6d, 0x333840, 0x1e1b18],
      [0x53769c, 0x5c4b3b, 0x4b3524],
    ];
    // Assign 4–5 lively walkers to every signalized intersection crossing!
    this.intersections.forEach((inter, ii) => {
      for (let k = 0; k < 4; k++) {
        const [coat, pants, hair] = outfits[(ii + k) % outfits.length];
        const built = this._makePedMesh(coat, pants, hair, k % 2 === 0);
        this.group.add(built.group);
        const sideOffset = (k % 2 === 0 ? -1 : 1) * 1.15;
        const startDir = k < 2 ? 1 : -1; // crossing north<->south across EW road
        this.pedestrians.push({
          inter,
          sideX: inter.x + (k < 2 ? -2.2 : 2.2) + sideOffset * 0.45,
          zNorth: inter.z - 6.9,
          zSouth: inter.z + 6.9,
          z: startDir > 0 ? inter.z - 6.9 : inter.z + 6.9,
          dir: startDir,
          speed: 1.85 + (k % 3) * 0.28,
          state: 'waiting', // 'waiting' | 'crossing'
          phase: k * 1.7 + ii * 0.9,
          ...built,
        });
      }
    });
  }

  setTimeOfDayFactor(factor) {
    this._targetNight = THREE.MathUtils.clamp(factor, 0, 1);
  }

  _updateSignals(dt) {
    this._chirpCooldown = Math.max(0, this._chirpCooldown - dt);
    for (let i = 0; i < this.intersections.length; i++) {
      const inter = this.intersections[i];
      const prevWalk = inter.ewPedWalk;
      inter.cycleTime = (inter.cycleTime + dt) % inter.totalCycle;

      let acc = 0;
      let phase = 'NS_GREEN';
      let rem = 1;
      for (const pName of PHASE_ORDER) {
        const dur = PHASE_DUR[pName];
        if (inter.cycleTime < acc + dur) {
          phase = pName;
          rem = acc + dur - inter.cycleTime;
          break;
        }
        acc += dur;
      }
      inter.phase = phase;
      inter.phaseRem = rem;
      inter.nsState = phase === 'NS_GREEN' ? 'GREEN' : phase === 'NS_AMBER' ? 'AMBER' : 'RED';
      inter.ewState = phase === 'EW_GREEN' ? 'GREEN' : phase === 'EW_AMBER' ? 'AMBER' : 'RED';
      // Pedestrians cross N<->S safely when EW cars are stopped (NS_GREEN)
      inter.ewPedWalk =
        phase === 'NS_GREEN'
          ? rem < 3.0 ? 'FLASH' : 'WALK'
          : 'WAIT';
      inter.nsPedWalk =
        phase === 'EW_GREEN'
          ? rem < 3.0 ? 'FLASH' : 'WALK'
          : 'WAIT';

      if (prevWalk !== 'WALK' && inter.ewPedWalk === 'WALK' && this._chirpCooldown <= 0) {
        this._chirpCooldown = 4.0;
        this.onCrosswalkWalkChirp?.(inter.x, inter.z);
      }

      const paintPole = (pole, state, pedState) => {
        pole.redMat.color.setHex(state === 'RED' ? 0xff3b3b : 0x3b1212);
        pole.ambMat.color.setHex(state === 'AMBER' ? 0xffc838 : 0x3b2c0d);
        pole.grnMat.color.setHex(state === 'GREEN' ? 0x34e08a : 0x0e3b24);
        if (pole.pedHead) {
          const sec = Math.max(1, Math.ceil(rem));
          const key = `${pedState}_${sec}_${pedState === 'FLASH' ? Math.floor(this._time * 4) % 2 : 0}`;
          if (pole.pedHead.lastKey !== key) {
            pole.pedHead.lastKey = key;
            pole.pedHead.draw(pedState, sec);
          }
        }
      };

      inter.ewPoles.forEach((p) => paintPole(p, inter.ewState, inter.ewPedWalk));
      inter.nsPoles.forEach((p) => paintPole(p, inter.nsState, inter.nsPedWalk));
      inter.activeWalkers = 0;
    }
  }

  _updateRailGates(dt, tramPos) {
    const flashOn = Math.floor(this._time * 4.5) % 2 === 0;
    for (let i = 0; i < this.railGates.length; i++) {
      const rg = this.railGates[i];
      const dist = tramPos ? Math.hypot(tramPos.x - rg.trainX, tramPos.z - rg.trainZ) : 999;
      rg.active = dist < 28;
      const target = rg.active ? 1 : 0;
      rg.downAmt = THREE.MathUtils.damp(rg.downAmt, target, 4.2, dt);
      // Pivot arm smoothly between upright (+1.28 rad) and horizontal barrier (0 rad)
      rg.pivot.rotation.z = (1 - rg.downAmt) * 1.28;
      if (rg.active) {
        rg.l1Mat.color.setHex(flashOn ? 0xff2e2e : 0x421010);
        rg.l2Mat.color.setHex(flashOn ? 0x421010 : 0xff2e2e);
      } else {
        rg.l1Mat.color.setHex(0x3b1212);
        rg.l2Mat.color.setHex(0x3b1212);
      }
    }
  }

  _updatePedestrians(dt) {
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      const isWalk = p.inter.ewPedWalk === 'WALK' || p.inter.ewPedWalk === 'FLASH';

      if (p.state === 'waiting') {
        const atNorth = p.dir > 0;
        const waitZ = atNorth ? p.zNorth : p.zSouth;
        p.z = THREE.MathUtils.damp(p.z, waitZ, 5, dt);
        p.group.position.set(p.sideX, 0.04, p.z);
        p.group.rotation.y = p.dir > 0 ? 0 : Math.PI;
        // Relaxed curb idle sway
        p.legL.rotation.x = 0;
        p.legR.rotation.x = 0;
        p.armL.rotation.x = Math.sin(this._time * 1.6 + p.phase) * 0.08;
        p.armR.rotation.x = -p.armL.rotation.x;
        if (isWalk && p.inter.ewPedWalk === 'WALK') {
          p.state = 'crossing';
        }
      } else {
        p.inter.activeWalkers++;
        const crossSpeed = p.inter.ewPedWalk === 'FLASH' ? p.speed * 1.38 : p.speed;
        p.z += p.dir * crossSpeed * dt;
        p.group.position.set(p.sideX, 0.04, p.z);
        p.group.rotation.y = p.dir > 0 ? 0 : Math.PI;
        // Lively walk cycle
        const sw = Math.sin(this._time * 8.5 + p.phase) * 0.55;
        p.legL.rotation.x = sw;
        p.legR.rotation.x = -sw;
        p.armL.rotation.x = -sw * 0.7;
        p.armR.rotation.x = sw * 0.7;

        if ((p.dir > 0 && p.z >= p.zSouth) || (p.dir < 0 && p.z <= p.zNorth)) {
          p.z = p.dir > 0 ? p.zSouth : p.zNorth;
          p.dir *= -1;
          p.state = 'waiting';
        }
      }
    }
  }

  update(dt, tramPos = null) {
    this._time += dt;
    this._nightFactor = THREE.MathUtils.damp(this._nightFactor, this._targetNight, 2.2, dt);
    this.beamMat.opacity = Math.max(0, (this._nightFactor - 0.15) * 0.22);

    // Subtle flashing roof beacons on fire trucks & post vans
    const bPulse = Math.floor(this._time * 6) % 2 === 0;
    for (let i = 0; i < this.beaconMats.length; i++) {
      this.beaconMats[i].color.setHex(i % 2 === 0 ? (bPulse ? 0xff2b2b : 0x5c1111) : (bPulse ? 0xffc638 : 0x6b4b0e));
    }

    this._updateSignals(dt);
    this._updateRailGates(dt, tramPos);
    this._updatePedestrians(dt);

    // Update smart vehicle fleet with stop lines, spacing, bus stops & crosswalk yields
    for (let i = 0; i < this.vehicles.length; i++) {
      const vc = this.vehicles[i];
      const p = vc.curve.getPointAt(vc.u);
      const ahead = vc.curve.getPointAt((vc.u + 0.012) % 1);
      const fx = ahead.x - p.x;
      const fz = ahead.z - p.z;
      const flen = Math.hypot(fx, fz) || 1;
      const dx = fx / flen;
      const dz = fz / flen;

      let targetSpeed = vc.baseSpeed;
      let wantStop = false;

      // 1. Brief boarding dwell at shaded bus/angkot stops
      if (vc.kind === 'bus' || vc.kind === 'angkot') {
        if (vc.dwellTimer > 0) {
          vc.dwellTimer -= dt;
          targetSpeed = 0;
          wantStop = true;
        } else {
          for (const bs of this.busStops) {
            const d = Math.hypot(p.x - bs.x, p.z - bs.z);
            if (d < bs.radius && vc.lastStopId !== bs.id) {
              vc.dwellTimer = 3.0;
              vc.lastStopId = bs.id;
              targetSpeed = 0;
              wantStop = true;
              break;
            }
            if (d > bs.radius + 14 && vc.lastStopId === bs.id) {
              vc.lastStopId = '';
            }
          }
        }
      }

      // 2. Intersection red/amber signal & pedestrian crosswalk yield check
      for (const inter of this.intersections) {
        const vx = inter.x - p.x;
        const vz = inter.z - p.z;
        const forwardDist = vx * dx + vz * dz;
        const lateralDist = Math.abs(vx * -dz + vz * dx);
        if (forwardDist > 4.2 && forwardDist < 12.8 && lateralDist < 4.5) {
          const movingEW = Math.abs(dx) > Math.abs(dz);
          const sigState = movingEW ? inter.ewState : inter.nsState;
          if (sigState !== 'GREEN' || inter.activeWalkers > 0) {
            if (forwardDist < 9.2) {
              targetSpeed = 0;
              wantStop = true;
            } else {
              targetSpeed = Math.min(targetSpeed, vc.baseSpeed * 0.35);
            }
          }
        }
      }

      // 3. Animated rail-crossing boom gates halt nearby vehicles safely
      for (const rg of this.railGates) {
        if (rg.downAmt > 0.25) {
          const dGate = Math.hypot(p.x - rg.x, p.z - rg.z);
          if (dGate < 9.5) {
            targetSpeed = 0;
            wantStop = true;
          }
        }
      }

      // 4. Safe car-following spacing against vehicle ahead on same route
      for (let j = 0; j < this.vehicles.length; j++) {
        if (i === j || this.vehicles[j].routeId !== vc.routeId) continue;
        const other = this.vehicles[j];
        let du = other.u - vc.u;
        if (du < 0) du += 1;
        const gapM = du * vc.totalLen;
        const minGap = (vc.length + other.length) * 0.5 + 3.6;
        if (gapM < minGap) {
          targetSpeed = 0;
          wantStop = true;
        } else if (gapM < minGap + 6.5) {
          targetSpeed = Math.min(targetSpeed, other.speed * 0.72);
        }
      }

      const prevSpd = vc.speed;
      vc.speed = THREE.MathUtils.damp(vc.speed, targetSpeed, wantStop ? 6.0 : 2.8, dt);
      vc.braking = wantStop || vc.speed < prevSpd - 0.15;

      const duMove = (vc.speed * dt) / Math.max(1, vc.totalLen);
      vc.u = (vc.u + duMove) % 1;
      const np = vc.curve.getPointAt(vc.u);
      const nahead = vc.curve.getPointAt((vc.u + 0.008) % 1);
      vc.group.position.set(np.x, np.y, np.z);
      vc.group.rotation.y = Math.atan2(nahead.x - np.x, nahead.z - np.z);
      // Subtle braking nose-dip suspension feel
      vc.group.rotation.x = THREE.MathUtils.damp(vc.group.rotation.x, vc.braking ? 0.025 : 0, 8, dt);

      // Bright red brake lamps & subtle amber corner blinker pulse
      vc.brakeMat.color.setHex(vc.braking ? 0xff2828 : 0x7d1616);
      const blinkOn = Math.floor(this._time * 3.8) % 2 === 0;
      const turningSoon = Math.abs(Math.atan2(nahead.x - np.x, nahead.z - np.z) - Math.atan2(ahead.x - p.x, ahead.z - p.z)) > 0.08;
      vc.blinkMat.color.setHex(turningSoon && blinkOn ? 0xffc038 : 0x4f3610);

      const spin = vc.speed * dt;
      for (let w = 0; w < vc.wheels.length; w++) {
        vc.wheels[w].mesh.rotation.x += spin / vc.wheels[w].r;
      }
    }
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose?.();
        });
      }
    });
    this.root.remove(this.group);
  }
}
