import * as THREE from 'three';

/**
 * Highly detailed, composite multi-part drivable supercars and Italian scooters.
 * Local forward axis is +Z (front at +Z, rear at -Z) so heading matches yaw = atan2(dx, dz).
 * Zero bloom, zero fog, zero emissive glow — crisp daylight PBR clearcoat & brushed metals.
 */
export const VEHICLE_SPECS = [
  {
    id: 'supercar_red',
    kind: 'supercar',
    name: 'Rosso V12 Coupé',
    subtitle: 'Mid-Engine Supercar · Marigold Lane',
    x: 9.2,
    z: 32.8,
    yaw: -Math.PI / 2,
    bodyColor: '#b31b24',
    accentColor: '#1a1d22',
    caliperColor: '#f2c12e',
    rimColor: '#cfd4dc',
    interiorColor: '#252326',
    stitchColor: '#c92a2a',
    plate: 'JEETU 01',
    plateAccent: '#1f4e99',
    stripeColor: null,
    openTop: false,
    hasWing: true,
    maxSpeed: 21.5,
    accel: 15.0,
    brakeDecel: 26.0,
    reverseSpeed: 7.5,
    turnRate: 2.35,
    wheelBase: 2.66,
    radius: 1.55,
    seatPos: { x: -0.34, y: 0.14, z: 0.20 },
  },
  {
    id: 'supercar_gold',
    kind: 'supercar',
    name: 'Giallo GT Track',
    subtitle: 'Track Edition V12 · Windmill Quarter',
    x: -46.5,
    z: 30.2,
    yaw: -Math.PI / 2,
    bodyColor: '#e2a81d',
    accentColor: '#181a1e',
    caliperColor: '#c92a2a',
    rimColor: '#3a3f47',
    interiorColor: '#1e2024',
    stitchColor: '#e2a81d',
    plate: 'JAIUU 24',
    plateAccent: '#b31b24',
    stripeColor: '#1b1e23',
    openTop: false,
    hasWing: true,
    maxSpeed: 23.0,
    accel: 16.5,
    brakeDecel: 28.0,
    reverseSpeed: 8.0,
    turnRate: 2.45,
    wheelBase: 2.66,
    radius: 1.55,
    seatPos: { x: -0.34, y: 0.14, z: 0.20 },
  },
  {
    id: 'supercar_blue',
    kind: 'supercar',
    name: 'Azure Spyder V12',
    subtitle: 'Open-Top Convertible · Festival Square',
    x: -30.0,
    z: 64.5,
    yaw: Math.PI,
    bodyColor: '#1d5da8',
    accentColor: '#1c222a',
    caliperColor: '#f26a21',
    rimColor: '#d9dde2',
    interiorColor: '#8c5330',
    stitchColor: '#e8d2b0',
    plate: 'BDAY 07',
    plateAccent: '#287a52',
    stripeColor: '#e8eef5',
    openTop: true,
    hasWing: false,
    maxSpeed: 20.5,
    accel: 14.5,
    brakeDecel: 25.0,
    reverseSpeed: 7.5,
    turnRate: 2.4,
    wheelBase: 2.66,
    radius: 1.55,
    seatPos: { x: -0.34, y: 0.18, z: 0.20 },
  },
  {
    id: 'scooter_mint',
    kind: 'scooter',
    name: 'Vespa Mint Classic',
    subtitle: 'Italian Touring Scooter · Marigold Lane',
    x: -6.2,
    z: 33.2,
    yaw: Math.PI / 2,
    bodyColor: '#58a898',
    accentColor: '#f5efe2',
    caliperColor: '#c92a2a',
    rimColor: '#cfd5dc',
    interiorColor: '#7a482b',
    plate: 'MARIGLD',
    plateAccent: '#2a7a5c',
    hasBasket: true,
    maxSpeed: 12.8,
    accel: 10.5,
    brakeDecel: 18.0,
    reverseSpeed: 4.0,
    turnRate: 3.1,
    wheelBase: 1.28,
    radius: 0.85,
    seatPos: { x: 0, y: 0.42, z: -0.18 },
  },
  {
    id: 'scooter_coral',
    kind: 'scooter',
    name: 'Corsa Coral Scooter',
    subtitle: 'Canal Café Scooter · East Canal',
    x: 44.5,
    z: 30.0,
    yaw: Math.PI / 2,
    bodyColor: '#d9574b',
    accentColor: '#f5efe2',
    caliperColor: '#1e242b',
    rimColor: '#d6dbe0',
    interiorColor: '#3a2a22',
    plate: 'CANAL 9',
    plateAccent: '#2352a0',
    hasBasket: true,
    maxSpeed: 12.8,
    accel: 10.5,
    brakeDecel: 18.0,
    reverseSpeed: 4.0,
    turnRate: 3.1,
    wheelBase: 1.28,
    radius: 0.85,
    seatPos: { x: 0, y: 0.42, z: -0.18 },
  },
];

export class VehiclesBuilder {
  constructor(venue) {
    this.v = venue;
    this.pbr = venue.pbr;
    this.root = venue.root;
    this.vehicles = [];
    this._contactTex = this._makeContactShadowTex();
    this._shared = {
      chrome: this._chromeMat(),
      darkTrim: new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.56, metalness: 0.25 }),
      titanium: new THREE.MeshStandardMaterial({ color: 0x9aa2ad, roughness: 0.26, metalness: 0.92 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0x1d2d3d,
        transparent: true,
        opacity: 0.44,
        roughness: 0.06,
        metalness: 0.15,
        clearcoat: 1.0,
        depthWrite: false,
      }),
      scooterGlass: new THREE.MeshPhysicalMaterial({
        color: 0xeaf4fa,
        transparent: true,
        opacity: 0.65,
        roughness: 0.08,
        clearcoat: 1.0,
      }),
      headLens: new THREE.MeshPhysicalMaterial({
        color: 0xf4f7fb,
        roughness: 0.08,
        metalness: 0.2,
        clearcoat: 1.0,
      }),
      sidewall: new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.86, metalness: 0.04 }),
      barrel: new THREE.MeshStandardMaterial({ color: 0x22262c, metalness: 0.82, roughness: 0.34 }),
      goldLug: new THREE.MeshStandardMaterial({ color: 0xd4a235, metalness: 0.92, roughness: 0.18 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.88, metalness: 0.02 }),
      whitewall: new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.7 }),
      amber: new THREE.MeshPhysicalMaterial({ color: 0xe89020, roughness: 0.22, clearcoat: 0.9 }),
      contactMat: new THREE.MeshBasicMaterial({ map: this._contactTex, transparent: true, depthWrite: false }),
    };
  }

  _makeContactShadowTex() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
    g.addColorStop(0, 'rgba(18, 16, 14, 0.55)');
    g.addColorStop(0.6, 'rgba(18, 16, 14, 0.25)');
    g.addColorStop(1, 'rgba(18, 16, 14, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  build() {
    for (const spec of VEHICLE_SPECS) {
      const entity =
        spec.kind === 'supercar'
          ? this._buildSupercar(spec)
          : this._buildScooter(spec);
      entity.group.position.set(spec.x, 0, spec.z);
      entity.group.rotation.y = spec.yaw;
      this.root.add(entity.group);
      this.vehicles.push(entity);
    }
    return this.vehicles;
  }

  /** Toggle the unlocked Monaco Gold-Stripe Champion Track Livery across all supercars. */
  setTrackLivery(on) {
    for (const v of this.vehicles) {
      if (v.spec.kind !== 'supercar' || !v.paintMat) continue;
      if (on) {
        v.paintMat.color.set(v.spec.id === 'supercar_red' ? '#d49a22' : v.spec.id === 'supercar_gold' ? '#8f1b2b' : '#f2ede2');
        v.paintMat.metalness = 0.72;
        v.paintMat.roughness = 0.14;
      } else {
        v.paintMat.color.set(v.spec.bodyColor);
        v.paintMat.metalness = 0.52;
        v.paintMat.roughness = 0.16;
      }
    }
  }

  _paintMat(hex) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      metalness: 0.52,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
  }

  _chromeMat() {
    return new THREE.MeshPhysicalMaterial({
      color: 0xe6eaf0,
      metalness: 0.96,
      roughness: 0.08,
      clearcoat: 0.5,
    });
  }

  _buildSupercarWheel(radius, width, rimColor, caliperColor, isFront) {
    const steerGroup = new THREE.Group();
    const spinGroup = new THREE.Group();

    const tireMat = this.pbr.tireTread([1, 7]);
    const sidewallMat = this._shared.sidewall;
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(rimColor),
      metalness: 0.88,
      roughness: 0.18,
      clearcoat: 0.4,
    });
    const barrelMat = this._shared.barrel;
    const goldLugMat = this._shared.goldLug;
    const calMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(caliperColor),
      metalness: 0.35,
      roughness: 0.25,
      clearcoat: 0.9,
    });

    // Tire outer tread cylinder
    const tread = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 28, 1, true),
      tireMat
    );
    tread.rotation.z = Math.PI / 2;
    tread.castShadow = true;
    tread.receiveShadow = true;
    spinGroup.add(tread);

    // Sidewall rings (outer & inner)
    const rimR = radius * 0.72;
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(
        new THREE.RingGeometry(rimR, radius, 28),
        sidewallMat
      );
      sw.position.x = side * (width * 0.5);
      sw.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      spinGroup.add(sw);
    }

    // Inner rim barrel
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR, rimR, width * 0.92, 24, 1, true),
      barrelMat
    );
    barrel.rotation.z = Math.PI / 2;
    spinGroup.add(barrel);

    // Outer lip ring
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(rimR - 0.008, 0.014, 10, 28),
      rimMat
    );
    lip.position.x = width * 0.45;
    lip.rotation.y = Math.PI / 2;
    spinGroup.add(lip);

    // 5 split Y-spokes forged alloy face
    const spokeGroup = new THREE.Group();
    spokeGroup.position.x = width * 0.38;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      for (const fork of [-0.14, 0.14]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.028, rimR * 0.88, 0.022), rimMat);
        sp.position.set(0, Math.cos(a + fork * 0.5) * rimR * 0.48, Math.sin(a + fork * 0.5) * rimR * 0.48);
        sp.rotation.x = -(a + fork);
        spokeGroup.add(sp);
      }
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.055, 16), rimMat);
    hub.rotation.z = Math.PI / 2;
    spokeGroup.add(hub);
    const centerLock = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.072, 6), goldLugMat);
    centerLock.rotation.z = Math.PI / 2;
    centerLock.position.x = 0.018;
    spokeGroup.add(centerLock);
    spinGroup.add(spokeGroup);

    // Cross-drilled brake rotor spinning behind spokes
    const rotorR = rimR * 0.78;
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(rotorR, rotorR, 0.028, 22),
      this.pbr.brakeRotor()
    );
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = width * 0.14;
    spinGroup.add(rotor);

    // Fixed Brembo-style multi-piston brake caliper (does NOT spin!)
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.17, 0.095), calMat);
    caliper.position.set(width * 0.15, 0.04, isFront ? -rotorR * 0.86 : rotorR * 0.86);
    steerGroup.add(caliper);
    steerGroup.add(spinGroup);

    return { steerGroup, spinGroup };
  }

  _buildSupercar(spec) {
    const group = new THREE.Group();
    const chassis = new THREE.Group();
    group.add(chassis);

    const paint = this._paintMat(spec.bodyColor);
    const carbon = this.pbr.carbonFiber([3, 3]);
    const grille = this.pbr.grilleMesh([6, 2]);
    const darkTrim = this._shared.darkTrim;
    const chrome = this._shared.chrome;
    const titanium = this._shared.titanium;
    const seatMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.interiorColor), roughness: 0.72, metalness: 0.05 });
    const stitchMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.stitchColor), roughness: 0.6 });
    const glassMat = this._shared.glass;
    const headLensMat = this._shared.headLens;
    const tailMat = new THREE.MeshPhysicalMaterial({
      color: 0xc21b22,
      roughness: 0.15,
      metalness: 0.25,
      clearcoat: 1.0,
    });

    // Grounded soft contact shadow plane directly beneath car
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 5.2),
      this._shared.contactMat
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    group.add(shadow);

    // Flat carbon underbody floorpan + side skirts
    const under = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 4.46), carbon);
    under.position.set(0, 0.17, 0.0);
    under.castShadow = true;
    chassis.add(under);

    // Carbon front aero chin splitter + side canards
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.045, 0.62), carbon);
    splitter.position.set(0, 0.15, 2.08);
    splitter.castShadow = true;
    chassis.add(splitter);
    for (const sx of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.34), carbon);
      fin.position.set(sx * 0.99, 0.22, 1.98);
      fin.rotation.y = sx * 0.18;
      chassis.add(fin);
      // Carbon rocker side skirts
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 2.16), carbon);
      skirt.position.set(sx * 0.97, 0.18, 0.0);
      chassis.add(skirt);
    }

    // Sculpted primary side-profile monocoque fuselage (ExtrudeGeometry with bevels, +X = +Z front)
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-2.18, 0.28);
    bodyShape.lineTo(-2.22, 0.72);
    bodyShape.quadraticCurveTo(-2.14, 0.96, -1.62, 0.98);
    bodyShape.lineTo(-0.92, 0.96);
    bodyShape.lineTo(-0.68, 0.84);
    bodyShape.lineTo(0.84, 0.84);
    bodyShape.quadraticCurveTo(1.22, 0.86, 1.56, 0.78);
    bodyShape.quadraticCurveTo(2.04, 0.68, 2.26, 0.42);
    bodyShape.lineTo(2.24, 0.22);
    bodyShape.lineTo(1.62, 0.2);
    bodyShape.lineTo(-1.68, 0.22);
    bodyShape.closePath();
    const hullGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 1.72,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.08,
      bevelThickness: 0.08,
    });
    hullGeo.translate(0, 0, -0.86);
    const hull = new THREE.Mesh(hullGeo, paint);
    hull.rotation.y = -Math.PI / 2;
    hull.castShadow = true;
    hull.receiveShadow = true;
    chassis.add(hull);

    // Muscular sculpted front fenders & wide rear haunches flanking cockpit
    for (const sx of [-1, 1]) {
      const fArch = new THREE.Shape();
      fArch.moveTo(0.76, 0.34);
      fArch.quadraticCurveTo(0.95, 0.89, 1.38, 0.88);
      fArch.quadraticCurveTo(1.88, 0.85, 2.1, 0.56);
      fArch.lineTo(2.14, 0.28);
      fArch.lineTo(1.68, 0.28);
      fArch.absarc(1.33, 0.35, 0.4, 0, Math.PI, false);
      fArch.closePath();
      const fGeo = new THREE.ExtrudeGeometry(fArch, {
        depth: 0.32,
        bevelEnabled: true,
        bevelSegments: 3,
        bevelSize: 0.04,
        bevelThickness: 0.04,
      });
      fGeo.translate(0, 0, -0.16);
      const fender = new THREE.Mesh(fGeo, paint);
      fender.rotation.y = -Math.PI / 2;
      fender.position.x = sx * 0.82;
      fender.castShadow = true;
      fender.receiveShadow = true;
      chassis.add(fender);

      // Wide muscular rear haunch + recessed dark side air-intake scoop!
      const rArch = new THREE.Shape();
      rArch.moveTo(-2.14, 0.36);
      rArch.lineTo(-2.1, 0.94);
      rArch.quadraticCurveTo(-1.62, 1.06, -1.08, 1.01);
      rArch.quadraticCurveTo(-0.56, 0.92, -0.45, 0.64);
      rArch.lineTo(-0.45, 0.28);
      rArch.lineTo(-0.92, 0.28);
      rArch.absarc(-1.33, 0.37, 0.43, 0, Math.PI, false);
      rArch.closePath();
      const rGeo = new THREE.ExtrudeGeometry(rArch, {
        depth: 0.36,
        bevelEnabled: true,
        bevelSegments: 3,
        bevelSize: 0.04,
        bevelThickness: 0.04,
      });
      rGeo.translate(0, 0, -0.18);
      const haunch = new THREE.Mesh(rGeo, paint);
      haunch.rotation.y = -Math.PI / 2;
      haunch.position.x = sx * 0.84;
      haunch.castShadow = true;
      haunch.receiveShadow = true;
      chassis.add(haunch);

      // Dark carbon side intake louver ahead of rear wheel
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.56), grille);
      intake.position.set(sx * 0.93, 0.62, -0.58);
      chassis.add(intake);
      const intakeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.42), carbon);
      intakeBlade.position.set(sx * 0.94, 0.62, -0.6);
      intakeBlade.rotation.x = 0.25;
      chassis.add(intakeBlade);

      // Sculpted aerodynamic side wing mirror on stalk
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.07), carbon);
      stalk.position.set(sx * 0.94, 0.84, 0.72);
      stalk.rotation.z = sx * 0.28;
      chassis.add(stalk);
      const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.095, 0.14), paint);
      mirrorCap.position.set(sx * 1.07, 0.89, 0.7);
      mirrorCap.castShadow = true;
      chassis.add(mirrorCap);
      const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.068), chrome);
      mirrorGlass.position.set(sx * 1.07, 0.89, 0.625);
      mirrorGlass.rotation.y = Math.PI;
      chassis.add(mirrorGlass);
    }

    // Center racing stripe (optional livery)
    if (spec.stripeColor) {
      const sMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(spec.stripeColor),
        roughness: 0.18,
        metalness: 0.25,
        clearcoat: 1.0,
      });
      const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 1.15), sMat);
      hoodStripe.position.set(0, 0.8, 1.48);
      hoodStripe.rotation.x = 0.22;
      const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 1.05), sMat);
      rearStripe.position.set(0, 1.03, -1.62);
      rearStripe.rotation.x = -0.05;
      chassis.add(hoodStripe, rearStripe);
    }

    // Front honeycomb intake grille + hood vent + sculpted dual-LED headlights
    const fGrille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 0.08), grille);
    fGrille.position.set(0, 0.3, 2.24);
    chassis.add(fGrille);
    for (const sx of [-1, 1]) {
      const sideIn = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.12), grille);
      sideIn.position.set(sx * 0.72, 0.3, 2.18);
      chassis.add(sideIn);
      // Angled headlight recess housing
      const hlBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.38), darkTrim);
      hlBox.position.set(sx * 0.72, 0.64, 1.9);
      hlBox.rotation.set(0.32, sx * -0.18, 0);
      chassis.add(hlBox);
      // Crisp daylight LED DRL signature bar & projector lenses
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.032, 0.34), headLensMat);
      drl.position.set(sx * 0.72, 0.66, 1.92);
      drl.rotation.set(0.32, sx * -0.18, 0);
      chassis.add(drl);
      for (const px of [-0.07, 0.07]) {
        const proj = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), chrome);
        proj.position.set(sx * 0.72 + px, 0.65, 2.02);
        chassis.add(proj);
      }
    }
    // Front nose hood emblem crest
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.015, 16), new THREE.MeshStandardMaterial({ color: 0xd4a235, metalness: 0.9, roughness: 0.18 }));
    emblem.position.set(0, 0.56, 2.08);
    emblem.rotation.x = 0.52;
    chassis.add(emblem);

    // Front license plate
    const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.025), this.pbr.licensePlate(spec.plate, spec.plateAccent));
    fPlate.position.set(0, 0.28, 2.31);
    chassis.add(fPlate);

    // Cockpit interior tub (recessed floor + bolstered bucket seats + center console + dash + animated steering wheel!)
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 1.48), darkTrim);
    tub.position.set(0, 0.3, 0.26);
    chassis.add(tub);

    const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 1.24), carbon);
    consoleMesh.position.set(0, 0.48, 0.28);
    chassis.add(consoleMesh);
    const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), chrome);
    shifter.position.set(0, 0.68, 0.42);
    const shiftKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), new THREE.MeshStandardMaterial({ color: spec.caliperColor, roughness: 0.28, metalness: 0.4 }));
    shiftKnob.position.set(0, 0.76, 0.42);
    chassis.add(shifter, shiftKnob);

    // Twin bolstered racing bucket seats
    for (const sx of [-0.36, 0.36]) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), seatMat);
      cushion.position.set(sx, 0.39, 0.22);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.64, 0.1), seatMat);
      back.position.set(sx, 0.68, -0.02);
      back.rotation.x = -0.24;
      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.11), stitchMat);
      headrest.position.set(sx, 0.99, -0.1);
      chassis.add(cushion, back, headrest);
      // Side bolsters
      for (const bx of [-0.21, 0.21]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.12), seatMat);
        b.position.set(sx + bx, 0.6, 0.04);
        b.rotation.x = -0.24;
        chassis.add(b);
      }
    }

    // Sculpted dashboard + digital instrument cluster canvas
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 0.38), darkTrim);
    dash.position.set(0, 0.72, 0.76);
    chassis.add(dash);
    const gaugeScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.14),
      this.pbr.dashCluster(spec.bodyColor)
    );
    gaugeScreen.position.set(-0.34, 0.77, 0.565);
    gaugeScreen.rotation.y = Math.PI;
    chassis.add(gaugeScreen);

    // Flat-bottom steering wheel (rotates dynamically with steering input!)
    const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.26, 8), darkTrim);
    steerCol.position.set(-0.34, 0.72, 0.58);
    steerCol.rotation.x = Math.PI * 0.42;
    chassis.add(steerCol);
    const steeringWheel = new THREE.Group();
    steeringWheel.position.set(-0.34, 0.74, 0.46);
    steeringWheel.rotation.x = -0.34;
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 10, 22), darkTrim);
    const topBand = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.042, 0.042), new THREE.MeshStandardMaterial({ color: spec.caliperColor, roughness: 0.35 }));
    topBand.position.y = 0.145;
    const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.032, 12), carbon);
    swHub.rotation.x = Math.PI / 2;
    const swBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.026, 0.022), titanium);
    steeringWheel.add(wheelRim, topBand, swHub, swBar);
    chassis.add(steeringWheel);

    // Sloping wraparound windshield frame & glass
    for (const sx of [-1, 1]) {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.085), darkTrim);
      aPillar.position.set(sx * 0.68, 1.02, 0.62);
      aPillar.rotation.set(0.76, 0, sx * 0.16);
      chassis.add(aPillar);
    }
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 0.035), glassMat);
    windshield.position.set(0, 1.02, 0.62);
    windshield.rotation.x = 0.76;
    windshield.renderOrder = 2;
    chassis.add(windshield);

    // Canopy roof / Spyder flying buttresses + roll hoops
    if (!spec.openTop) {
      // Sleek curved coupe roof shell with tinted panoramic sunroof
      const roofFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.92), carbon);
      roofFrame.position.set(0, 1.24, 0.04);
      roofFrame.castShadow = true;
      chassis.add(roofFrame);
      for (const sx of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 1.02), paint);
        rail.position.set(sx * 0.6, 1.24, 0.06);
        chassis.add(rail);
        // Sweeping B/C-pillars flowing to rear engine deck
        const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.38), paint);
        cPillar.position.set(sx * 0.62, 1.09, -0.94);
        cPillar.rotation.set(-0.26, sx * -0.06, 0);
        cPillar.castShadow = true;
        chassis.add(cPillar);
      }
      // Subtle translucent roof glass panel so Jeetu stays visible inside
      const roofGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.68), glassMat);
      roofGlass.rotation.x = -Math.PI / 2;
      roofGlass.position.set(0, 1.275, 0.05);
      chassis.add(roofGlass);
    } else {
      // Open-top Spyder twin brushed-aluminum roll hoops + sculpted flying buttresses
      for (const sx of [-0.36, 0.36]) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 10, 18, Math.PI), titanium);
        hoop.position.set(sx, 0.92, -0.22);
        chassis.add(hoop);
      }
      for (const sx of [-0.62, 0.62]) {
        const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.15), paint);
        buttress.position.set(sx, 0.98, -0.88);
        buttress.rotation.x = -0.18;
        buttress.castShadow = true;
        chassis.add(buttress);
      }
    }

    // Exposed V12 Mid-Engine Bay visible under glass cover behind cockpit!
    const engineWell = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 1.04), darkTrim);
    engineWell.position.set(0, 0.86, -1.04);
    chassis.add(engineWell);
    const valveRedMat = new THREE.MeshPhysicalMaterial({ color: spec.openTop ? 0x9b9fa8 : 0xb81f24, metalness: 0.45, roughness: 0.3, clearcoat: 0.8 });
    for (const sx of [-0.22, 0.22]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.72), valveRedMat);
      bank.position.set(sx, 0.94, -1.05);
      bank.rotation.z = sx > 0 ? -0.35 : 0.35;
      chassis.add(bank);
    }
    const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.66), titanium);
    plenum.position.set(0, 0.96, -1.05);
    chassis.add(plenum);
    // Strut brace X-bars
    for (const rot of [0.55, -0.55]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.025, 0.032), carbon);
      brace.position.set(0, 1.02, -1.05);
      brace.rotation.y = rot;
      chassis.add(brace);
    }
    // Louvered clear glass engine deck lid
    const engineGlass = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.022, 1.06), glassMat);
    engineGlass.position.set(0, 1.05, -1.06);
    engineGlass.rotation.x = -0.07;
    engineGlass.renderOrder = 2;
    chassis.add(engineGlass);

    // Optional raised Carbon-Fiber Swan-Neck Rear GT Wing
    if (spec.hasWing) {
      for (const sx of [-0.46, 0.46]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.34, 0.22), carbon);
        pylon.position.set(sx, 1.12, -2.02);
        pylon.rotation.x = 0.22;
        pylon.castShadow = true;
        chassis.add(pylon);
      }
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.042, 0.34), carbon);
      blade.position.set(0, 1.29, -2.1);
      blade.rotation.x = 0.14;
      blade.castShadow = true;
      chassis.add(blade);
      for (const sx of [-0.99, 0.99]) {
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.4), paint);
        endplate.position.set(sx, 1.28, -2.1);
        chassis.add(endplate);
      }
    } else {
      // Sculpted ducktail lip spoiler for Spyder
      const lipSpoil = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.2), paint);
      lipSpoil.position.set(0, 1.01, -2.08);
      lipSpoil.rotation.x = 0.28;
      chassis.add(lipSpoil);
    }

    // Rear fascia: honeycomb cooling grille, dual circular ruby taillights, quad titanium exhausts, multi-fin diffuser & EU plate!
    const rGrille = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.26, 0.08), grille);
    rGrille.position.set(0, 0.72, -2.23);
    chassis.add(rGrille);
    for (const sx of [-0.72, -0.5, 0.5, 0.72]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 10, 20), tailMat);
      ring.position.set(sx, 0.74, -2.28);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 18), tailMat);
      lens.position.set(sx, 0.74, -2.285);
      lens.rotation.y = Math.PI;
      chassis.add(ring, lens);
    }
    const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.13, 0.025), this.pbr.licensePlate(spec.plate, spec.plateAccent));
    rPlate.position.set(0, 0.68, -2.29);
    chassis.add(rPlate);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.26, 0.28), carbon);
    diffuser.position.set(0, 0.29, -2.14);
    chassis.add(diffuser);
    for (const fx of [-0.62, -0.31, 0, 0.31, 0.62]) {
      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.24, 0.36), carbon);
      strake.position.set(fx, 0.26, -2.18);
      chassis.add(strake);
    }
    // Quad titanium exhaust tips
    for (const ex of [-0.46, -0.32, 0.32, 0.46]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.18, 14), titanium);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 0.42, -2.26);
      const bore = new THREE.Mesh(new THREE.CircleGeometry(0.038, 12), darkTrim);
      bore.position.set(ex, 0.42, -2.352);
      bore.rotation.y = Math.PI;
      chassis.add(pipe, bore);
    }

    // 4 Staggered Multi-Part Forged Wheels (front narrower, rear wider!)
    const wheelDefs = [
      { x: -0.94, y: 0.36, z: 1.33, r: 0.36, w: 0.26, front: true, flip: true },
      { x: 0.94, y: 0.36, z: 1.33, r: 0.36, w: 0.26, front: true, flip: false },
      { x: -0.96, y: 0.38, z: -1.33, r: 0.38, w: 0.32, front: false, flip: true },
      { x: 0.96, y: 0.38, z: -1.33, r: 0.38, w: 0.32, front: false, flip: false },
    ];
    const wheels = [];
    const frontSteers = [];
    for (const wd of wheelDefs) {
      const { steerGroup, spinGroup } = this._buildSupercarWheel(wd.r, wd.w, spec.rimColor, spec.caliperColor, wd.front);
      steerGroup.position.set(wd.x, wd.y, wd.z);
      if (wd.flip) spinGroup.rotation.y = Math.PI;
      group.add(steerGroup);
      wheels.push({ spinGroup, radius: wd.r, flip: wd.flip });
      if (wd.front) frontSteers.push(steerGroup);
    }

    return {
      spec,
      group,
      chassis,
      wheels,
      frontSteers,
      steeringWheel,
      tailMat,
      paintMat: paint,
      kickstand: null,
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw,
      speed: 0,
      steer: 0,
    };
  }

  _buildScooterWheel(radius, rimColor, caliperColor) {
    const steerGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    const tireMat = this.pbr.tireTread([1, 6]);
    const whitewallMat = this._shared.whitewall;
    const rimMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(rimColor), metalness: 0.88, roughness: 0.18, clearcoat: 0.35 });
    const rotorMat = this.pbr.brakeRotor();
    const calMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(caliperColor), roughness: 0.28, metalness: 0.3, clearcoat: 0.8 });

    const tire = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.06, 0.065, 14, 24), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);
    for (const sx of [-1, 1]) {
      const ww = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.085, 0.015, 8, 22), whitewallMat);
      ww.position.x = sx * 0.056;
      ww.rotation.y = Math.PI / 2;
      spinGroup.add(ww);
    }
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.105, radius - 0.105, 0.075, 18), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.095, (radius - 0.11) * 1.6, 0.025), rimMat);
      sp.rotation.x = a;
      spinGroup.add(sp);
    }
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.44, radius * 0.44, 0.016, 16), rotorMat);
    disc.rotation.z = Math.PI / 2;
    disc.position.x = 0.065;
    spinGroup.add(disc);
    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.055), calMat);
    cal.position.set(0.07, 0.04, -radius * 0.38);
    steerGroup.add(cal, spinGroup);
    return { steerGroup, spinGroup };
  }

  _buildScooter(spec) {
    const group = new THREE.Group();
    const chassis = new THREE.Group();
    group.add(chassis);

    const paint = this._paintMat(spec.bodyColor);
    const cream = this._paintMat(spec.accentColor);
    const chrome = this._shared.chrome;
    const leather = new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.interiorColor), roughness: 0.62, metalness: 0.05 });
    const rubber = this._shared.rubber;
    const glassMat = this._shared.scooterGlass;
    const tailMat = new THREE.MeshPhysicalMaterial({ color: 0xc92a2a, roughness: 0.18, metalness: 0.2, clearcoat: 1.0 });
    const amberMat = this._shared.amber;

    // Grounded contact shadow ellipse
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 2.25),
      this._shared.contactMat
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    group.add(shadow);

    // Sculpted vintage Vespa rear bulbous cowl & body tub
    const rearBodyShape = new THREE.Shape();
    rearBodyShape.moveTo(-0.88, 0.34);
    rearBodyShape.quadraticCurveTo(-0.92, 0.68, -0.58, 0.78);
    rearBodyShape.lineTo(-0.08, 0.74);
    rearBodyShape.lineTo(0.06, 0.28);
    rearBodyShape.lineTo(-0.78, 0.24);
    rearBodyShape.closePath();
    const rearGeo = new THREE.ExtrudeGeometry(rearBodyShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.065,
      bevelThickness: 0.065,
    });
    rearGeo.translate(0, 0, -0.22);
    const rearBody = new THREE.Mesh(rearGeo, paint);
    rearBody.rotation.y = -Math.PI / 2;
    rearBody.castShadow = true;
    rearBody.receiveShadow = true;
    chassis.add(rearBody);

    // Rounded side engine cowls with chrome trim strips
    for (const sx of [-1, 1]) {
      const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), paint);
      cowl.scale.set(0.55, 0.72, 1.38);
      cowl.position.set(sx * 0.22, 0.52, -0.44);
      cowl.castShadow = true;
      chassis.add(cowl);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.022, 0.56), chrome);
      trim.position.set(sx * 0.36, 0.54, -0.46);
      chassis.add(trim);
    }

    // Flat step-through floorboard deck with rubber anti-slip ribs
    const floor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.62), paint);
    floor.position.set(0, 0.26, 0.14);
    floor.castShadow = true;
    chassis.add(floor);
    for (const rx of [-0.18, -0.09, 0, 0.09, 0.18]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.52), rubber);
      rib.position.set(rx, 0.305, 0.14);
      chassis.add(rib);
    }

    // Ribbed saddle-tan stitched leather bench seat
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.68), leather);
    seatBase.position.set(0, 0.84, -0.24);
    seatBase.castShadow = true;
    chassis.add(seatBase);
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.055), leather);
      rib.position.set(0, 0.905, -0.5 + i * 0.1);
      chassis.add(rib);
    }
    const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 8, 16, Math.PI), chrome);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.rotation.z = Math.PI;
    grabRail.position.set(0, 0.86, -0.62);
    chassis.add(grabRail);

    // Chrome rear luggage rack with strapped wicker Birthday Gift Basket!
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.022, 0.34), chrome);
    rack.position.set(0, 0.84, -0.84);
    chassis.add(rack);
    for (const sx of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), chrome);
      leg.position.set(sx, 0.72, -0.78);
      leg.rotation.x = -0.35;
      chassis.add(leg);
    }
    if (spec.hasBasket) {
      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.2, 0.28),
        this.pbr.woodPlanks('#c28f52', [1, 1])
      );
      basket.position.set(0, 0.95, -0.84);
      basket.castShadow = true;
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.035, 0.3),
        this.pbr.woodPlanks('#b07c40', [1, 1])
      );
      lid.position.set(0, 1.06, -0.84);
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.24, 0.31),
        new THREE.MeshStandardMaterial({ color: 0xe85a8c, roughness: 0.48 })
      );
      ribbon.position.set(0, 0.96, -0.84);
      chassis.add(basket, lid, ribbon);
    }

    // Curved front legshield apron + cream pinstripe + chrome horn-cast nose + classic round badge
    const apronShape = new THREE.Shape();
    apronShape.moveTo(0.28, 0.25);
    apronShape.lineTo(0.46, 0.28);
    apronShape.quadraticCurveTo(0.66, 0.62, 0.52, 1.04);
    apronShape.lineTo(0.38, 1.04);
    apronShape.quadraticCurveTo(0.48, 0.62, 0.3, 0.25);
    apronShape.closePath();
    const apronGeo = new THREE.ExtrudeGeometry(apronShape, {
      depth: 0.5,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    apronGeo.translate(0, 0, -0.25);
    const apron = new THREE.Mesh(apronGeo, paint);
    apron.rotation.y = -Math.PI / 2;
    apron.castShadow = true;
    chassis.add(apron);
    const noseCrest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.07), cream);
    noseCrest.position.set(0, 0.72, 0.6);
    noseCrest.rotation.x = 0.22;
    chassis.add(noseCrest);
    const grilleHorns = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 12), chrome);
    grilleHorns.rotation.x = Math.PI / 2;
    grilleHorns.position.set(0, 0.86, 0.63);
    chassis.add(grilleHorns);

    // Steering handlebar assembly (pivots dynamically when steering!)
    const steerPivot = new THREE.Group();
    steerPivot.position.set(0, 1.04, 0.46);
    const headPod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 14), paint);
    headPod.rotation.x = Math.PI / 2;
    steerPivot.add(headPod);
    const lampRing = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.016, 10, 18), chrome);
    lampRing.position.z = 0.095;
    const lampGlass = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), glassMat);
    lampGlass.scale.set(1, 1, 0.35);
    lampGlass.position.z = 0.092;
    steerPivot.add(lampRing, lampGlass);

    // Speedometer dial inset facing Jeetu
    const speedo = new THREE.Mesh(new THREE.CircleGeometry(0.058, 16), this.pbr.dashCluster(spec.bodyColor));
    speedo.position.set(0, 0.095, -0.04);
    speedo.rotation.set(-0.9, Math.PI, 0);
    steerPivot.add(speedo);

    // Handlebar tubes, rubber grips, brake levers & twin chrome round rear-view mirrors
    for (const sx of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), chrome);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(sx * 0.21, 0.0, -0.02);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.13, 10), rubber);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(sx * 0.33, 0.0, -0.03);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.018), chrome);
      lever.position.set(sx * 0.3, -0.012, 0.035);
      // Mirror stalk + round chrome mirror
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), chrome);
      stalk.position.set(sx * 0.24, 0.14, -0.02);
      stalk.rotation.z = sx * -0.35;
      const mBack = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.018, 14), chrome);
      mBack.rotation.x = Math.PI / 2;
      mBack.position.set(sx * 0.3, 0.24, -0.02);
      steerPivot.add(bar, grip, lever, stalk, mBack);
    }
    // Front curved fender & fork connected to steer pivot
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 10), chrome);
    fork.position.set(0, -0.38, 0.11);
    fork.rotation.x = -0.25;
    const fender = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
      paint
    );
    fender.scale.set(0.62, 0.85, 1.05);
    fender.position.set(0, -0.58, 0.2);
    fender.rotation.x = 0.22;
    steerPivot.add(fork, fender);

    // Front wheel nested inside steerPivot
    const fWheel = this._buildScooterWheel(0.28, spec.rimColor, spec.caliperColor);
    fWheel.steerGroup.position.set(0, -0.76, 0.2);
    steerPivot.add(fWheel.steerGroup);
    chassis.add(steerPivot);

    // Rear wheel
    const rWheel = this._buildScooterWheel(0.28, spec.rimColor, spec.caliperColor);
    rWheel.steerGroup.position.set(0, 0.28, -0.62);
    group.add(rWheel.steerGroup);

    // Amber turn signals, ruby tail light, EU plate & polished exhaust pipe
    for (const sx of [-0.19, 0.19]) {
      const fTurn = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), amberMat);
      fTurn.position.set(sx, 0.78, 0.56);
      const rTurn = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), amberMat);
      rTurn.position.set(sx, 0.62, -0.84);
      chassis.add(fTurn, rTurn);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), tailMat);
    tail.position.set(0, 0.64, -0.88);
    chassis.add(tail);
    const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.02), this.pbr.licensePlate(spec.plate, spec.plateAccent));
    rPlate.position.set(0, 0.44, -0.89);
    chassis.add(rPlate);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.54, 12), chrome);
    exhaust.rotation.x = Math.PI / 2 - 0.18;
    exhaust.position.set(0.26, 0.28, -0.64);
    chassis.add(exhaust);

    // Folding side kickstand (retracts automatically while riding!)
    const kickstand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6), chrome);
    kickstand.position.set(-0.22, 0.16, 0.02);
    kickstand.rotation.z = 0.58;
    chassis.add(kickstand);

    return {
      spec,
      group,
      chassis,
      wheels: [
        { spinGroup: fWheel.spinGroup, radius: 0.28, flip: false },
        { spinGroup: rWheel.spinGroup, radius: 0.28, flip: false },
      ],
      frontSteers: [steerPivot],
      steeringWheel: null,
      tailMat,
      kickstand,
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw,
      speed: 0,
      steer: 0,
    };
  }
}
