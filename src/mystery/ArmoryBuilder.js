import * as THREE from 'three';

/**
 * JAIUU & CO. ARMORY & BALLOON TARGET GALLERY
 * A richly detailed daylight heritage armory and carnival balloon-shooting gallery
 * located just north of the Windmill Quarter (open courtyard archway at x: -52..-41, z: 12.2).
 *
 * Includes 3 ultra-detailed, multi-part 3D firearms (reusable both on showroom racks
 * and equipped in Jeetu's hands) plus 40 floating balloon targets with instanced
 * confetti bursts and respawn timers. Zero violence, pure fairground balloon popping.
 * Crisp bright daylight PBR — zero fog, zero bloom, zero emissive glow.
 */
export const ARMORY_WEAPONS = {
  revolver: {
    id: 'revolver',
    name: 'Peacemaker .45 Revolver',
    shortName: 'Revolver',
    magSize: 6,
    fireCooldown: 0.34,
    recoil: 0.14,
    spread: 0.008,
    range: 85,
    pedestal: { x: -59.5, z: -6.2 },
    desc: 'Single-action fluted 6-chamber cylinder, octagonal blued barrel, brass trigger guard & pearl grip.',
  },
  lever_rifle: {
    id: 'lever_rifle',
    name: 'Marigold .30-30 Lever Rifle',
    shortName: 'Lever Rifle',
    magSize: 8,
    fireCooldown: 0.42,
    recoil: 0.18,
    spread: 0.005,
    range: 110,
    pedestal: { x: -59.5, z: -9.4 },
    desc: 'Brass receiver, twin barrel bands, tubular magazine, curved finger lever & carved walnut stock.',
  },
  bolt_rifle: {
    id: 'bolt_rifle',
    name: 'Precision .308 Bolt Rifle',
    shortName: 'Scoped Rifle',
    magSize: 5,
    fireCooldown: 0.62,
    recoil: 0.22,
    spread: 0.002,
    range: 150,
    pedestal: { x: -59.5, z: -12.6 },
    desc: 'Fluted free-float barrel, muzzle brake, multi-lens brass telescopic scope, bolt knob & bipod.',
  },
};

/** Build a highly detailed, multi-part 3D model of any armory firearm (barrel points +Z). */
export function buildDetailedWeapon(id) {
  const g = new THREE.Group();
  const blued = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.28, metalness: 0.86 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.34, metalness: 0.78 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xcfa042, roughness: 0.24, metalness: 0.9 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.56, metalness: 0.05 });
  const pearl = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.22, metalness: 0.12 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.88, metalness: 0.04 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x6ba7d4, roughness: 0.08, metalness: 0.45 });

  if (id === 'revolver') {
    // 1. Octagonal tapered blued-steel barrel + hollow muzzle bore
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.28, 8), blued);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.06, 0.22);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 10), rubber);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(0, 0.06, 0.361);
    // Front blade sight (brass-tipped)
    const fSight = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.022), brass);
    fSight.position.set(0, 0.084, 0.335);
    // Under-barrel ejector rod housing + brass tip button
    const ejector = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.22, 8), gunmetal);
    ejector.rotation.x = Math.PI / 2;
    ejector.position.set(0.015, 0.036, 0.2);
    const ejTip = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 8), brass);
    ejTip.rotation.x = Math.PI / 2;
    ejTip.position.set(0.015, 0.036, 0.312);

    // 2. Receiver frame & top strap with notch rear sight
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.068, 0.145), gunmetal);
    frame.position.set(0, 0.042, 0.02);
    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.12), blued);
    topStrap.position.set(0, 0.082, 0.02);
    const recoilShield = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 12), gunmetal);
    recoilShield.rotation.x = Math.PI / 2;
    recoilShield.position.set(0, 0.044, -0.045);

    // 3. Fluted 6-chamber revolving cylinder + center pin + 6 chamber bores
    const cylGroup = new THREE.Group();
    cylGroup.position.set(0, 0.045, 0.028);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.072, 12), blued);
    cyl.rotation.x = Math.PI / 2;
    cylGroup.add(cyl);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.09, 8), brass);
    pin.rotation.x = Math.PI / 2;
    cylGroup.add(pin);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.074, 8), brass);
      ch.rotation.x = Math.PI / 2;
      ch.position.set(Math.cos(a) * 0.018, Math.sin(a) * 0.018, 0);
      cylGroup.add(ch);
      const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.052, 6), rubber);
      flute.rotation.x = Math.PI / 2;
      flute.position.set(Math.cos(a + Math.PI / 6) * 0.031, Math.sin(a + Math.PI / 6) * 0.031, 0);
      cylGroup.add(flute);
    }

    // 4. Spurred single-action hammer
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.048, 0.032), gunmetal);
    hammer.position.set(0, 0.075, -0.068);
    hammer.rotation.x = 0.45;
    const spur = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.01, 0.026), brass);
    spur.position.set(0, 0.096, -0.088);
    spur.rotation.x = -0.3;

    // 5. Curved brass trigger guard & inner trigger blade
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0055, 8, 16, Math.PI * 1.15), brass);
    guard.rotation.y = Math.PI / 2;
    guard.rotation.z = Math.PI;
    guard.position.set(0, 0.005, 0.01);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.032, 0.01), blued);
    trigger.position.set(0, 0.004, 0.015);
    trigger.rotation.x = -0.25;

    // 6. Contoured ivory-pearl grip panels + brass backstrap + screw medallions
    const gripFrame = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.052), brass);
    gripFrame.position.set(0, -0.048, -0.085);
    gripFrame.rotation.x = 0.42;
    const gripL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.132, 0.048), pearl);
    gripL.position.set(-0.018, -0.05, -0.087);
    gripL.rotation.x = 0.42;
    const gripR = gripL.clone();
    gripR.position.x = 0.018;
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.052, 8), brass);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(0, -0.052, -0.086);

    g.add(barrel, bore, fSight, ejector, ejTip, frame, topStrap, recoilShield, cylGroup, hammer, spur, guard, trigger, gripFrame, gripL, gripR, screw);
    g.scale.setScalar(1.35);
    return g;
  }

  if (id === 'lever_rifle') {
    // 1. Long tapered blued barrel + hollow bore + front brass bead + rear buckhorn leaf sight
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 10), blued);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.068, 0.42);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 10), rubber);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(0, 0.068, 0.731);
    const fSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.024, 0.02), blued);
    fSight.position.set(0, 0.09, 0.7);
    const fBead = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), brass);
    fBead.position.set(0, 0.102, 0.7);
    const rSight = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.036), blued);
    rSight.position.set(0, 0.088, 0.24);

    // 2. Full-length tubular magazine underneath + twin brass barrel bands
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.56, 8), gunmetal);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, 0.036, 0.39);
    const magCap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 8), brass);
    magCap.rotation.x = Math.PI / 2;
    magCap.position.set(0, 0.036, 0.672);
    for (const bz of [0.38, 0.58]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.072, 0.024), brass);
      band.position.set(0, 0.052, bz);
      g.add(band);
    }

    // 3. Burnished solid-brass receiver box + side loading gate + exposed hammer
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.082, 0.21), brass);
    receiver.position.set(0, 0.048, 0.015);
    const loadingGate = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.028, 0.056), blued);
    loadingGate.position.set(0.028, 0.046, 0.035);
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.052, 0.026), blued);
    hammer.position.set(0, 0.088, -0.092);
    hammer.rotation.x = 0.52;

    // 4. Sculpted curved lever-action loop + trigger
    const leverLoop = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.007, 8, 16), brass);
    leverLoop.scale.set(0.45, 0.72, 1.55);
    leverLoop.rotation.y = Math.PI / 2;
    leverLoop.position.set(0, -0.012, -0.055);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.03, 0.012), blued);
    trigger.position.set(0, -0.002, -0.02);

    // 5. Carved walnut forearm & buttstock + curved brass crescent buttplate
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.054, 0.28), walnut);
    forearm.position.set(0, 0.032, 0.255);
    const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.052, 0.14), walnut);
    wrist.position.set(0, 0.018, -0.155);
    wrist.rotation.x = 0.22;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.118, 0.34), walnut);
    stock.position.set(0, -0.022, -0.36);
    stock.rotation.x = 0.12;
    const buttplate = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.126, 0.018), brass);
    buttplate.position.set(0, -0.042, -0.53);
    buttplate.rotation.x = 0.12;

    g.add(barrel, bore, fSight, fBead, rSight, magTube, magCap, receiver, loadingGate, hammer, leverLoop, trigger, forearm, wrist, stock, buttplate);
    return g;
  }

  // 3. Precision .308 Scoped Bolt-Action Rifle
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.68, 12), blued);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.068, 0.48);
  // Machined multi-port muzzle brake
  const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.072, 10), gunmetal);
  brake.rotation.x = Math.PI / 2;
  brake.position.set(0, 0.068, 0.84);
  for (const pz of [0.825, 0.855]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.012), rubber);
    slot.position.set(0, 0.068, pz);
    g.add(slot);
  }
  // Cylindrical receiver + swept bolt handle & sphere knob
  const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 12), gunmetal);
  rec.rotation.x = Math.PI / 2;
  rec.position.set(0, 0.068, 0.04);
  const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8), brass);
  boltStem.rotation.z = Math.PI / 2;
  boltStem.position.set(0.04, 0.068, -0.02);
  const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), brass);
  boltKnob.position.set(0.072, 0.062, -0.022);
  // Top Picatinny rail + dual scope rings
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.2), blued);
  rail.position.set(0, 0.098, 0.045);
  for (const rz of [-0.01, 0.1]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 12), gunmetal);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.128, rz);
    g.add(ring);
  }
  // Multi-tube brass/blued Telescopic Sight with turrets & daylight glass lenses
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.28, 12), blued);
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.position.set(0, 0.132, 0.045);
  const objBell = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.1, 14), blued);
  objBell.rotation.x = Math.PI / 2;
  objBell.position.set(0, 0.132, 0.215);
  const eyeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.075, 14), blued);
  eyeBell.rotation.x = Math.PI / 2;
  eyeBell.position.set(0, 0.132, -0.115);
  const lensF = new THREE.Mesh(new THREE.CircleGeometry(0.029, 12), glass);
  lensF.position.set(0, 0.132, 0.266);
  const lensR = new THREE.Mesh(new THREE.CircleGeometry(0.023, 12), glass);
  lensR.rotation.y = Math.PI;
  lensR.position.set(0, 0.132, -0.153);
  const elevTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 10), brass);
  elevTurret.position.set(0, 0.158, 0.045);
  const windTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 10), brass);
  windTurret.rotation.z = Math.PI / 2;
  windTurret.position.set(0.026, 0.132, 0.045);
  // Chassis forearm, detachable box mag, pistol grip & adjustable cheek-rest stock
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.062, 0.44), walnut);
  chassis.position.set(0, 0.026, 0.18);
  const boxMag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.078, 0.088), blued);
  boxMag.position.set(0, -0.025, 0.06);
  const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.12, 0.05), rubber);
  pGrip.position.set(0, -0.045, -0.1);
  pGrip.rotation.x = 0.28;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.105, 0.34), walnut);
  stock.position.set(0, 0.015, -0.32);
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.034, 0.18), rubber);
  cheek.position.set(0, 0.072, -0.29);
  const recoilPad = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.116, 0.026), rubber);
  recoilPad.position.set(0, 0.014, -0.5);
  // Folding front tactical bipod legs
  const bipodMount = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.028, 0.046), gunmetal);
  bipodMount.position.set(0, -0.014, 0.38);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.22, 8), blued);
    leg.position.set(sx * 0.065, -0.095, 0.42);
    leg.rotation.z = sx * 0.42;
    leg.rotation.x = 0.25;
    g.add(leg);
  }
  g.add(barrel, brake, rec, boltStem, boltKnob, rail, scopeTube, objBell, eyeBell, lensF, lensR, elevTurret, windTurret, chassis, boxMag, pGrip, stock, cheek, recoilPad, bipodMount);
  return g;
}

export class ArmoryBuilder {
  constructor(venue) {
    this.v = venue;
    this.pbr = venue.pbr;
    this.root = venue.root;
    this.group = new THREE.Group();
    this.group.name = 'JaiuuArmoryAndGallery';
    this.balloons = []; // { id, x, y, z, baseY, phase, mesh, stringMesh, popped, respawnTimer }
    this.confetti = null;
    this.confettiData = [];
    this._confettiCursor = 0;
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
    this.poppedTotal = 0;
  }

  _col(x0, x1, z0, z1, y0 = 0, y1 = 5.0, blockCam = true, tag = '') {
    this.v._addCol(x0, x1, z0, z1, y0, y1, blockCam, tag);
  }

  build() {
    this._buildArmoryCourtyard();
    this._buildArmoryBuilding();
    this._buildArmoryInterior();
    this._buildBalloonRange();
    this._buildTownBalloons();
    this._buildPopConfettiPool();
    this.root.add(this.group);
    return this;
  }

  _buildArmoryCourtyard() {
    // Wide cobblestone path connecting Windmill Quarter (z: 12.2) straight to Armory & Gallery!
    const stone = this.pbr.footpathFlagstone([10, 10], '#b8aa92');
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), stone);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-51.5, -0.008, -5.5);
    pad.receiveShadow = true;
    this.group.add(pad);

    // Warm brick walk right from the NW gateway (x: -52..-41, z: 12.2)
    const walk = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 16),
      this.pbr.cobblestoneLane([4, 5], '#746a5f')
    );
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(-46.5, -0.004, 4.8);
    walk.receiveShadow = true;
    this.group.add(walk);

    // Welcome Timber & Brass Sign Arch at the NW Armory Gateway (x: -46.5, z: 12.2)
    const wood = this.pbr.woodPlanks('#4f311c', [1, 2]);
    for (const sx of [-5.2, 5.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.4, 0.55), wood);
      p.position.set(-46.5 + sx, 2.7, 12.2);
      p.castShadow = true;
      this.group.add(p);
    }
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 1.35, 0.36),
      this.pbr.signTexture('JAIUU & CO. ARMORY', {
        bg: '#1c2a3a',
        fg: '#f7e5b4',
        sub: 'SPORTING ARMS · BALLOON TARGET GALLERY',
        border: '#d9a43d',
        width: 640,
        height: 128,
      })
    );
    sign.position.set(-46.5, 5.3, 12.2);
    this.group.add(sign);

    // Low perimeter stone garden wall framing the Armory Courtyard (leaves wide south entry open!)
    const wall = this.pbr.dressedStone('#c9bda8', [8, 1]);
    const addWall = (w, d, cx, cz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.3, d), wall);
      m.position.set(cx, 0.65, cz);
      m.receiveShadow = true;
      this.group.add(m);
      this._col(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, 0, 2.2, true);
    };
    addWall(35.0, 0.9, -51.5, -23.0);
    addWall(0.9, 35.0, -68.8, -5.5);
    addWall(0.9, 35.0, -34.2, -5.5);
  }

  _buildArmoryBuilding() {
    // Grand Stone & Timber Armory Showroom: x: -66..-52, z: -17..-1, wide 4m doorway facing East (+X) at z: -9.0
    const stone = this.pbr.dressedStone('#d4cab6', [4, 2]);
    const timber = this.pbr.halfTimberWall('#efe4ce', '#3b2416', [3, 2]);
    const roof = this.pbr.roofTiles('#3a4858', [5, 3]);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 16),
      this.pbr.parquetFloor('#5d3c23', [5, 6])
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-59.0, 0.015, -9.0);
    floor.receiveShadow = true;
    this.group.add(floor);

    // Crimson & gold heraldic runner rug inside showroom
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 4.6),
      this.pbr.fabric('#7c1e28')
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-58.2, 0.025, -9.0);
    this.group.add(rug);

    const addBoxWall = (w, h, d, cx, cy, cz, mat, collide = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(cx, cy, cz);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
      if (collide) {
        this._col(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, 0, h, true);
      }
    };

    // Back West wall, North wall, South wall
    addBoxWall(0.55, 5.2, 16.0, -66.0, 2.6, -9.0, stone);
    addBoxWall(14.0, 5.2, 0.55, -59.0, 2.6, -17.0, stone);
    addBoxWall(14.0, 5.2, 0.55, -59.0, 2.6, -1.0, stone);
    // East front wall with wide-open 4.4 m doorway centered at z = -9.0 (-11.2..-6.8)
    addBoxWall(0.55, 5.2, 5.8, -52.0, 2.6, -14.1, timber);
    addBoxWall(0.55, 5.2, 5.8, -52.0, 2.6, -3.9, timber);
    // Header lintel above doorway + crisp facade sign
    addBoxWall(0.6, 1.5, 4.8, -52.0, 4.45, -9.0, timber, false);
    const doorSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.05),
      this.pbr.signTexture('ARMORY SHOWROOM', {
        bg: '#1c2a3a',
        fg: '#f7e5b4',
        sub: 'FREE TARGET ARMS & AMMO',
        border: '#d9a43d',
        width: 512,
        height: 112,
      })
    );
    doorSign.rotation.y = Math.PI / 2;
    doorSign.position.set(-51.66, 4.35, -9.0);
    this.group.add(doorSign);

    // Pitched slate roof covering the armory
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.32, 17.6), roof);
    roofL.position.set(-62.5, 6.2, -9.0);
    roofL.rotation.z = 0.28;
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.32, 17.6), roof);
    roofR.position.set(-55.5, 6.2, -9.0);
    roofR.rotation.z = -0.28;
    this.group.add(roofL, roofR);

    // Brass lantern sconces flanking the showroom doorway
    for (const lz of [-11.8, -6.2]) {
      const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 8), this.pbr.brass());
      lan.position.set(-51.45, 3.0, lz);
      this.group.add(lan);
    }
  }

  _buildArmoryInterior() {
    const walnut = this.pbr.woodPlanks('#4f2c18', [2, 2]);
    const brass = this.pbr.brass();
    const greenFelt = this.pbr.fabric('#1d4b36');
    const crateMat = this.pbr.woodPlanks('#6d512d', [1, 1]);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xdbeaf5,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.36,
    });

    // 1. 3 Velvet Pickup Pedestals displaying each ultra-detailed firearm!
    Object.values(ARMORY_WEAPONS).forEach((w) => {
      const p = new THREE.Group();
      p.position.set(w.pedestal.x, 0, w.pedestal.z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.92, 1.55), walnut);
      base.position.y = 0.46;
      base.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 1.62), brass);
      trim.position.y = 0.94;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.05, 1.42), greenFelt);
      pad.position.y = 0.98;
      // Display stand weapon scaled generously so every screw, flute & lens pops!
      const gun = buildDetailedWeapon(w.id);
      gun.scale.multiplyScalar(1.38);
      gun.position.set(0, 1.24, 0.0);
      gun.rotation.set(0, 0.35, 0.12);
      gun.userData.dynamic = true;
      p.add(base, trim, pad, gun);
      // Small brass nameplate card on front of pedestal
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(1.28, 0.32),
        this.pbr.signTexture(w.shortName.toUpperCase(), {
          bg: '#1c2a3a',
          fg: '#f7e5b4',
          border: '#d9a43d',
          width: 256,
          height: 64,
        })
      );
      plate.rotation.y = Math.PI / 2;
      plate.position.set(0.59, 0.72, 0);
      p.add(plate);
      this.group.add(p);
      this._col(w.pedestal.x - 0.58, w.pedestal.x + 0.58, w.pedestal.z - 0.78, w.pedestal.z + 0.78, 0, 1.2, false);
    });

    // 2. Floor-to-ceiling Walnut Gun Rack along the West wall loaded with display rifles!
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 11.8), walnut);
    rack.position.set(-65.35, 1.8, -9.0);
    this.group.add(rack);
    const rackIds = ['lever_rifle', 'bolt_rifle', 'lever_rifle', 'revolver', 'bolt_rifle', 'lever_rifle', 'revolver'];
    rackIds.forEach((rid, i) => {
      const m = buildDetailedWeapon(rid);
      m.position.set(-64.95, 1.85, -13.6 + i * 1.55);
      m.rotation.set(Math.PI / 2 - 0.15, Math.PI / 2, 0);
      m.scale.multiplyScalar(1.3);
      this.group.add(m);
    });

    // 3. Glass-Topped Brass Counter & Ammo Showcase along North wall
    const counter = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.92, 1.15), walnut);
    counter.position.set(-59.0, 0.46, -15.4);
    const glassTop = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.28, 1.05), glassMat);
    glassTop.position.set(-59.0, 1.06, -15.4);
    this.group.add(counter, glassTop);
    for (let i = 0; i < 6; i++) {
      const ammoBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.22, 0.42),
        this.pbr.signTexture(['.45 COLT', '.30-30 WIN', '.308 MATCH'][i % 3], {
          bg: i % 2 === 0 ? '#7c2426' : '#234232',
          fg: '#f7e5b4',
          border: '#cfa042',
          width: 192,
          height: 72,
        })
      );
      ammoBox.position.set(-62.2 + i * 1.25, 1.03, -15.4);
      this.group.add(ammoBox);
    }

    // 4. Stacked Ammunition Crates & Refill Station along South wall (-57.5, -2.5)
    for (let c = 0; c < 4; c++) {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.85), crateMat);
      cr.position.set(-62.8 + (c % 2) * 1.25, 0.36 + (c >= 2 ? 0.72 : 0), -2.4);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.88), brass);
      band.position.copy(cr.position);
      this.group.add(cr, band);
    }
    const ammoSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.52, 0.08),
      this.pbr.signTexture('AMMO CRATES · REFILL', {
        bg: '#234232',
        fg: '#f7e5b4',
        border: '#cfa042',
        width: 320,
        height: 80,
      })
    );
    ammoSign.position.set(-62.2, 2.05, -1.65);
    this.group.add(ammoSign);
    this._col(-63.5, -60.8, -3.0, -1.8, 0, 1.5, false);

    // 5. Gunsmith Workbench on South-East side with brass vise & oil can
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.92, 1.1), walnut);
    bench.position.set(-55.6, 0.46, -2.5);
    const vise = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.26), brass);
    vise.position.set(-56.6, 1.04, -2.5);
    const oilCan = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.26, 10), brass);
    oilCan.position.set(-54.8, 1.05, -2.5);
    this.group.add(bench, vise, oilCan);
    this._col(-57.5, -53.7, -3.1, -1.9, 0, 1.2, false);

    // Hanging framed blue-steel blueprint plaque above counter
    const bp = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.8),
      this.pbr.signTexture('HERITAGE SCHEMATICS', {
        bg: '#1c3f63',
        fg: '#f0f5fa',
        sub: 'PRECISION RIFLING · BALANCED ACTIONS',
        border: '#f0f5fa',
        width: 512,
        height: 224,
      })
    );
    bp.position.set(-59.0, 3.15, -16.65);
    this.group.add(bp);
  }

  _addBalloon(id, x, y, z, colorHex, rangeTarget = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.userData.dynamic = true;
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.22, metalness: 0.08 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(rangeTarget ? 0.44 : 0.48, 12, 10), mat);
    bulb.scale.set(0.92, 1.18, 0.92);
    bulb.userData.dynamic = true;
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 8), mat);
    knot.position.y = -0.54;
    knot.rotation.x = Math.PI;
    knot.userData.dynamic = true;
    const strLen = Math.max(0.4, y - 0.55);
    const stringMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, strLen, 0.018),
      new THREE.MeshBasicMaterial({ color: 0xe6e0d4 })
    );
    stringMesh.position.y = -0.56 - strLen / 2;
    stringMesh.userData.dynamic = true;
    g.add(bulb, knot, stringMesh);
    this.group.add(g);
    this.balloons.push({
      id,
      x,
      y,
      z,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
      radius: rangeTarget ? 0.62 : 0.68,
      mesh: g,
      popped: false,
      respawnTimer: 0,
    });
  }

  _buildBalloonRange() {
    const wood = this.pbr.woodPlanks('#5c391f', [2, 1]);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.95, 0.55), wood);
    rail.position.set(-42.5, 0.48, -1.5);
    rail.receiveShadow = true;
    this.group.add(rail);
    const rSign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.95, 0.2),
      this.pbr.signTexture('BALLOON TARGET GALLERY', {
        bg: '#a8222e',
        fg: '#fff8ec',
        sub: 'CLICK OR PRESS F TO SHOOT · R RELOAD',
        border: '#f5be38',
        width: 512,
        height: 112,
      })
    );
    rSign.position.set(-42.5, 3.6, -21.2);
    this.group.add(rSign);

    const colors = [0xe63946, 0xf5be38, 0x2a9d8f, 0x457b9d, 0x9b5de5, 0xff6f91];
    // 18 staggered range balloons in 3 crisp rows!
    let idx = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        this._addBalloon(
          `range_${idx}`,
          -47.2 + col * 1.9,
          1.9 + row * 1.25,
          -9.5 - row * 4.5,
          colors[(idx + row) % colors.length],
          true
        );
        idx++;
      }
    }
  }

  _buildTownBalloons() {
    const colors = [0xe63946, 0xf5be38, 0x2a9d8f, 0x457b9d, 0x9b5de5, 0xff6f91];
    const spots = [
      // Marigold Lane
      [-16, 3.2, 26], [-8, 3.6, 34], [8, 3.4, 26], [18, 3.2, 34], [28, 3.5, 29],
      // Windmill Quarter
      [-44, 3.6, 23], [-54, 4.0, 26], [-64, 3.4, 36],
      // Festival Carousel Square
      [-16, 3.4, 58], [-12, 4.2, 68], [6, 3.6, 58], [10, 4.0, 72],
      // East Canal Bridge & Rose Park
      [48, 3.6, 24], [60, 4.2, 30], [70, 3.5, 32], [45, 3.8, -6], [51, 3.4, 2],
      // Grand Prix Main Straight Overlook
      [-14, 3.8, 86], [24, 3.8, 86],
    ];
    spots.forEach(([x, y, z], i) => {
      this._addBalloon(`town_${i}`, x, y, z, colors[i % colors.length], false);
    });
  }

  _buildPopConfettiPool() {
    const count = 120;
    const geo = new THREE.PlaneGeometry(0.18, 0.12);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.confetti = new THREE.InstancedMesh(geo, mat, count);
    this.confetti.userData.dynamic = true;
    this.confetti.frustumCulled = false;
    const cols = [0xf2b724, 0xe63946, 0x2a9d8f, 0x457b9d, 0xff6f91, 0xfaf6ee];
    this._dummy.scale.setScalar(0);
    this._dummy.updateMatrix();
    for (let i = 0; i < count; i++) {
      this._tmpColor.setHex(cols[i % cols.length]);
      this.confetti.setColorAt(i, this._tmpColor);
      this.confetti.setMatrixAt(i, this._dummy.matrix);
      this.confettiData.push({ x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    if (this.confetti.instanceColor) this.confetti.instanceColor.needsUpdate = true;
    this.group.add(this.confetti);
  }

  spawnPopBurst(x, y, z) {
    if (!this.confetti) return;
    for (let k = 0; k < 14; k++) {
      const p = this.confettiData[this._confettiCursor];
      this._confettiCursor = (this._confettiCursor + 1) % this.confettiData.length;
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(a) * spd;
      p.vy = 1.4 + Math.random() * 2.6;
      p.vz = Math.sin(a) * spd;
      p.life = 0.8 + Math.random() * 0.45;
    }
  }

  /** Cast a ray from origin along direction against all active unpopped balloons. */
  raycastBalloon(origin, dir, maxRange = 120) {
    let best = null;
    let bestT = maxRange;
    for (let i = 0; i < this.balloons.length; i++) {
      const b = this.balloons[i];
      if (b.popped) continue;
      const ocX = b.x - origin.x;
      const ocY = b.y - origin.y;
      const ocZ = b.z - origin.z;
      const tca = ocX * dir.x + ocY * dir.y + ocZ * dir.z;
      if (tca < 0 || tca > bestT) continue;
      const d2 = ocX * ocX + ocY * ocY + ocZ * ocZ - tca * tca;
      const hitR = b.radius + 0.14; // slightly generous carnival hitbox
      if (d2 <= hitR * hitR) {
        bestT = tca;
        best = b;
      }
    }
    if (best) {
      best.popped = true;
      best.respawnTimer = 14.0;
      best.mesh.visible = false;
      this.poppedTotal += 1;
      this.spawnPopBurst(best.x, best.y, best.z);
    }
    return best;
  }

  update(dt, t) {
    for (let i = 0; i < this.balloons.length; i++) {
      const b = this.balloons[i];
      if (b.popped) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.popped = false;
          b.mesh.visible = true;
        }
      } else {
        b.y = b.baseY + Math.sin(t * 1.9 + b.phase) * 0.16;
        b.mesh.position.y = b.y;
        b.mesh.rotation.z = Math.sin(t * 1.4 + b.phase) * 0.08;
      }
    }
    if (this.confetti) {
      let dirty = false;
      for (let i = 0; i < this.confettiData.length; i++) {
        const p = this.confettiData[i];
        if (p.life > 0) {
          p.life -= dt;
          p.vy -= 5.8 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const sc = p.life > 0.02 ? Math.min(1, p.life * 2.2) : 0;
          this._dummy.position.set(p.x, p.y, p.z);
          this._dummy.rotation.set(t * 6 + i, t * 4, i);
          this._dummy.scale.setScalar(sc);
          this._dummy.updateMatrix();
          this.confetti.setMatrixAt(i, this._dummy.matrix);
          dirty = true;
        }
      }
      if (dirty) this.confetti.instanceMatrix.needsUpdate = true;
    }
  }
}
