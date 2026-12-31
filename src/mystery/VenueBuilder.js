import * as THREE from 'three';
import { isClearForTree } from './worldClearance.js';
import { ProceduralTextures } from '../scenes/ProceduralTextures.js';
import { EuropeanLaneBuilder } from './EuropeanLaneBuilder.js';
import { TownSectorsBuilder } from './TownSectorsBuilder.js';
import { TownLifeBuilder } from './TownLifeBuilder.js';
import { VehiclesBuilder } from './VehiclesBuilder.js';
import { GrandPrixBuilder } from './GrandPrixBuilder.js';
import { ArmoryBuilder } from './ArmoryBuilder.js';
import { StoreDetailsBuilder } from './StoreDetailsBuilder.js';

/**
 * Compact, continuous, multi-elevation 3D hotel estate for
 * "The Birthday Case: Jeetu's Last Clue".
 *
 * Elevations:
 *   y = 0.0  -> Street, Hotel Lobby, Kitchen, Service Corridor, Garden & Greenhouse
 *   y = 5.2  -> Upper Landing & Event-Prep Room
 *   y = 9.8  -> Rooftop Conservatory & Finale Terrace
 */
export class VenueBuilder {
  constructor(pbr, renderer, isSoftwareGl = false) {
    this.pbr = pbr;
    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareGl;
    this.legacyTex = new ProceduralTextures(renderer);
    this.root = new THREE.Group();
    this.colliders = []; // { x0, x1, z0, z1, y0, y1, blockCam }
    this.doors = new Map(); // id -> { group, baseYaw, targetAngle, curAngle, isOpen }
    this.zoneLights = {}; // zoneId -> [Light]
    this.animated = {
      candleFlames: [],
      stringBulbMat: null,
      clueMarkers: new Map(), // clueId -> { group, baseY }
      puddles: [],
      rainMesh: null,
      rainPositions: null,
      rainCount: 0,
      appleMesh: null,
      fireflies: null,
      sconceFlames: [],
    };
    this.prepDoorUnlocked = false;
    this.rooftopCelebration = false;
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
  }

  _addCol(x0, x1, z0, z1, y0 = 0, y1 = 4.6, blockCam = true, tag = '') {
    this.colliders.push({
      x0: Math.min(x0, x1),
      x1: Math.max(x0, x1),
      z0: Math.min(z0, z1),
      z1: Math.max(z0, z1),
      y0,
      y1,
      blockCam,
      tag,
    });
  }

  _box(w, h, d, mat, x, y, z, { cast = false, recv = true, parent = this.root } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  }

  _registerLight(zoneId, light) {
    if (!this.zoneLights[zoneId]) this.zoneLights[zoneId] = [];
    this.zoneLights[zoneId].push(light);
    this.root.add(light);
    return light;
  }

  _addSconce(x, y, z, rotY = 0, color = 0xffcf8b, zoneId = 'lobby', intensity = 7, dist = 10) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), this.pbr.brass());
    plate.rotation.x = Math.PI / 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), this.pbr.brass());
    arm.rotation.x = Math.PI / 2;
    arm.position.z = 0.09;
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0xf4e8ce, roughness: 0.45, metalness: 0.04,
    });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.18, 12), shadeMat);
    shade.position.set(0, 0.08, 0.16);
    g.add(plate, arm, shade);
    this.root.add(g);
    this.animated.sconceFlames.push(shadeMat);
    if (intensity > 0) {
      const p = new THREE.PointLight(color, intensity, dist, 1.8);
      p.position.set(x + Math.sin(rotY) * 0.35, y + 0.08, z + Math.cos(rotY) * 0.35);
      this._registerLight(zoneId, p);
    }
    return g;
  }

  _addBaseboardAndCornice(x0, x1, z0, z1, y0, h, matTrim, matWall, thickness = 0.14) {
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    // South/North/West/East trim bars slightly inset inside rooms
    this._box(w, 0.18, thickness, matTrim, cx, y0 + 0.09, z0 + thickness * 0.5);
    this._box(w, 0.18, thickness, matTrim, cx, y0 + 0.09, z1 - thickness * 0.5);
    this._box(thickness, 0.18, d, matTrim, x0 + thickness * 0.5, y0 + 0.09, cz);
    this._box(thickness, 0.18, d, matTrim, x1 - thickness * 0.5, y0 + 0.09, cz);
    // Cornice crown
    this._box(w, 0.2, thickness + 0.08, matWall, cx, y0 + h - 0.1, z0 + thickness * 0.5);
    this._box(w, 0.2, thickness + 0.08, matWall, cx, y0 + h - 0.1, z1 - thickness * 0.5);
    this._box(thickness + 0.08, 0.2, d, matWall, x0 + thickness * 0.5, y0 + h - 0.1, cz);
    this._box(thickness + 0.08, 0.2, d, matWall, x1 - thickness * 0.5, y0 + h - 0.1, cz);
  }

  _addCompositeTree(x, z, y = 0, scale = 1.0, parent = this.root) {
    if (!isClearForTree(x, z, 0.2)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const trunkMat = this.pbr.woodPlanks('#4c3829', [1, 2]);
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x26422c, roughness: 0.9, metalness: 0.02 });
    const leafMid = new THREE.MeshStandardMaterial({ color: 0x345a39, roughness: 0.88, metalness: 0.02 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 2.7, 9), trunkMat);
    trunk.position.y = 1.35; trunk.castShadow = true; trunk.receiveShadow = true;
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.4, 7), trunkMat);
    b1.position.set(0.32, 2.4, 0.15); b1.rotation.z = -0.58;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.3, 7), trunkMat);
    b2.position.set(-0.28, 2.3, -0.18); b2.rotation.z = 0.52;
    g.add(trunk, b1, b2);

    const puffs = [
      [0, 3.6, 0, 1.35, leafDark],
      [0.85, 3.1, 0.45, 1.02, leafMid],
      [-0.82, 3.15, -0.35, 1.08, leafDark],
      [0.25, 3.25, -0.75, 0.95, leafMid],
      [-0.25, 4.15, 0.3, 0.98, leafMid],
    ];
    for (const [px, py, pz, r, m] of puffs) {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m);
      s.position.set(px, py, pz); s.castShadow = true; s.receiveShadow = true;
      s.scale.y = 0.84;
      g.add(s);
    }
    parent.add(g);
    return g;
  }

  _addPottedPlant(x, y, z, scale = 1.0, potColor = 0x9e5938) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const potMat = new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.72, metalness: 0.04 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.54, 12), potMat);
    pot.position.y = 0.27; pot.castShadow = true; pot.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 16), potMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.53;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0x2c2017, roughness: 0.95 }));
    soil.position.y = 0.51;
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e5c3a, roughness: 0.82 });
    const stem = new THREE.Group();
    stem.position.y = 0.54;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 6), leafMat);
      frond.position.set(Math.cos(a) * 0.2, 0.36, Math.sin(a) * 0.2);
      frond.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      frond.castShadow = true;
      stem.add(frond);
    }
    g.add(pot, rim, soil, stem);
    this.root.add(g);
    return g;
  }

  _addWallDoorFrame(x, y, z, width, height, rotY = 0, label = '', doorId = null, matDoor = null) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const trim = this.pbr.woodPlanks('#3b281c', [1, 2]);
    // Frame jambs & lintel
    this._box(0.22, height + 0.12, 0.34, trim, -width * 0.5 - 0.08, height * 0.5, 0, { parent: g });
    this._box(0.22, height + 0.12, 0.34, trim, width * 0.5 + 0.08, height * 0.5, 0, { parent: g });
    this._box(width + 0.42, 0.24, 0.38, trim, 0, height + 0.08, 0, { parent: g });
    if (label) {
      const signMat = this.pbr.signTexture(label, { bg: '#15191e', fg: '#f3d28f', border: '#c89a45', width: 512, height: 112 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2.6, width * 0.95), 0.48), signMat);
      sign.position.set(0, height + 0.54, 0.16);
      const signBack = sign.clone(); signBack.rotation.y = Math.PI; signBack.position.z = -0.16;
      g.add(sign, signBack);
    }
    if (doorId) {
      const hinge = new THREE.Group();
      hinge.position.set(-width * 0.5, 0, 0);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, height - 0.06, 0.09), matDoor || this.pbr.woodPlanks('#4f3322', [1, 2]));
      panel.position.set(width * 0.5, height * 0.5, 0);
      panel.castShadow = true; panel.receiveShadow = true;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), this.pbr.brass());
      knob.position.set(width - 0.25, 1.05, 0.08);
      const knobB = knob.clone(); knobB.position.z = -0.08;
      hinge.add(panel, knob, knobB);
      g.add(hinge);
      this.doors.set(doorId, { hinge, curAngle: 0, targetAngle: 0, isOpen: false });
    }
    this.root.add(g);
    return g;
  }

  _addClueMarker() {
    // Intentionally omitted so real 3D props stand cleanly without floating glowing markers.
  }

  build() {
    this._buildSkyDome();
    this._buildStreet();
    this.lane = new EuropeanLaneBuilder(this);
    this.lane.build();
    this.sectors = new TownSectorsBuilder(this, this.lane);
    this.sectors.build();
    this.life = new TownLifeBuilder(this);
    this.life.build();
    this.vehicleBuilder = new VehiclesBuilder(this);
    this.vehicles = this.vehicleBuilder.build();
    this.grandPrix = new GrandPrixBuilder(this);
    this.grandPrix.build();
    this.storeDetails = new StoreDetailsBuilder(this);
    this.storeDetails.build();
    this.armory = new ArmoryBuilder(this);
    this.armory.build();
    this.gpConfetti = false;
    this._buildHotelFacadeAndShell();
    this._buildLobby();
    this._buildKitchen();
    this._buildBakeryAlley();
    this._buildServiceCorridor();
    this._buildGardenAndGreenhouse();
    this._buildCourtyardPhotoBooth();
    this._buildStairsAndUpperLanding();
    this._buildPrepRoom();
    this._buildRooftopConservatory();
    this._buildCitySkyline();
    this._buildConfetti();
    this._buildCluePropsAndMarkers();
    this._optimizeStaticScene();
    return this.root;
  }

  /** Aggressive zero-lag pass: pre-filter camera blockers, drop tiny sub-45cm shadows, freeze static track transforms. */
  _optimizeStaticScene() {
    this.camColliders = this.colliders.filter((c) => c.blockCam);
    // Freeze static non-animated geometry inside the Grand Prix circuit (stars/confetti remain dynamic)
    const starGroups = new Set((this.grandPrix?.stars || []).map((s) => s.group));
    const confettiObj = this.grandPrix?.confetti;
    const freezeRec = (obj) => {
      if (obj === confettiObj || starGroups.has(obj) || obj.userData?.dynamic) return;
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
      for (let i = 0; i < obj.children.length; i++) {
        freezeRec(obj.children[i]);
      }
    };
    if (this.grandPrix?.group) {
      freezeRec(this.grandPrix.group);
    }
    // Skip dynamic sub-trees when pruning tiny decorative shadows
    const dynamicRoots = new Set();
    if (this.vehicles) this.vehicles.forEach((v) => dynamicRoots.add(v.group));
    this.doors.forEach((d) => dynamicRoots.add(d.hinge));
    if (this.grandPrix?.stars) this.grandPrix.stars.forEach((s) => dynamicRoots.add(s.group));
    const isDynamic = (obj) => {
      let p = obj;
      while (p) {
        if (dynamicRoots.has(p)) return true;
        p = p.parent;
      }
      return false;
    };
    this.root.traverse((obj) => {
      if (obj.isMesh && !obj.isInstancedMesh && obj.castShadow && obj.geometry && !isDynamic(obj)) {
        if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
        const bs = obj.geometry.boundingSphere;
        if (bs && bs.radius < 0.45) {
          obj.castShadow = false;
        }
      }
    });
  }

  _buildSkyDome() {
    // Crisp clear morning sky gradient dome — zero fog, zero glow
    const c = document.createElement('canvas');
    c.width = 64; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#4f97d6');
    g.addColorStop(0.32, '#78b8ea');
    g.addColorStop(0.54, '#cfe6f7');
    g.addColorStop(0.62, '#eef5fa');
    g.addColorStop(1.0, '#dde6ea');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.pbr.textures.push(tex);
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(250, 24, 16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
    );
    sky.position.set(0, 4, 0);
    this.root.add(sky);
  }

  _buildStreet() {
    // Expansive continuous open-world landmass covering Marigold, Nusantara (North), Little Tokyo (West) & Space Station (East)
    const farGround = new THREE.Mesh(
      new THREE.PlaneGeometry(680, 660),
      this.pbr.footpathFlagstone([76, 74], '#83916e')
    );
    farGround.rotation.x = -Math.PI / 2;
    farGround.position.set(-55, -0.24, -85);
    farGround.receiveShadow = true;
    this.root.add(farGround);

    // North sidewalk (z: 18..24) & South sidewalk (z: 36..44) paved in warm terracotta-sandstone flagstones
    const swMatN = this.pbr.footpathFlagstone([14, 2], '#b5835c');
    const swMatS = this.pbr.footpathFlagstone([14, 2.5], '#b5835c');
    const swN = new THREE.Mesh(new THREE.BoxGeometry(92, 0.18, 6), swMatN);
    swN.position.set(0, -0.09, 21); swN.receiveShadow = true;
    const swS = new THREE.Mesh(new THREE.BoxGeometry(92, 0.18, 8), swMatS);
    swS.position.set(0, -0.09, 40); swS.receiveShadow = true;
    this.root.add(swN, swS);

    // Carved warm granite curbs + decorative dark slate gutter strips framing the cobblestone lane
    const curbMat = this.pbr.dressedStone('#7e6856', [16, 1]);
    const gutterMat = new THREE.MeshStandardMaterial({ color: 0x4b4642, roughness: 0.9 });
    this._box(92, 0.22, 0.38, curbMat, 0, -0.02, 24.0);
    this._box(92, 0.22, 0.38, curbMat, 0, -0.02, 36.0);
    this._box(92, 0.04, 0.42, gutterMat, 0, -0.01, 24.38);
    this._box(92, 0.04, 0.42, gutterMat, 0, -0.01, 35.62);
    const ironMat = this.pbr.darkIron();
    for (const gx of [-12, 12, -26, 26]) {
      this._box(1.1, 0.03, 0.55, ironMat, gx, 0.002, 24.45);
      this._box(1.1, 0.03, 0.55, ironMat, gx, 0.002, 35.55);
    }

    // Classic European cast-iron streetlamps (matte daylight glass, zero glow)
    for (const lx of [-24, -10, 10, 25]) {
      const zSide = 23.4;
      const g = new THREE.Group();
      g.position.set(lx, 0, zSide);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.9, 10), ironMat);
      base.position.y = 0.45;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.7, 10), ironMat);
      pole.position.y = 3.2; pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.95), ironMat);
      arm.position.set(0, 5.45, 0.42);
      const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 6), ironMat);
      lampCap.position.set(0, 5.56, 0.8);
      const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.36, 6), this.pbr.glass(0xdbe6ec, 0.42));
      lampGlass.position.set(0, 5.28, 0.8);
      g.add(base, pole, arm, lampCap, lampGlass);
      this.root.add(g);
    }

    // Street bench + cast-iron litter bin
    const benchWood = this.pbr.woodPlanks('#5c3d28', [2, 1]);
    this._box(2.2, 0.09, 0.55, benchWood, 8.8, 0.48, 21.8, { cast: true });
    this._box(2.2, 0.45, 0.08, benchWood, 8.8, 0.78, 21.52, { cast: true });
    this._box(0.09, 0.48, 0.5, ironMat, 7.9, 0.24, 21.75);
    this._box(0.09, 0.48, 0.5, ironMat, 9.7, 0.24, 21.75);
    this._addCol(7.7, 9.9, 21.4, 22.1, 0, 1.0, false);
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.85, 12), ironMat);
    bin.position.set(11.1, 0.42, 22.6); bin.castShadow = true; this.root.add(bin);

    // Street trees placed clear of every European shop entrance!
    for (const [tx, tz, sc] of [[-26.2, 22.6, 1.02], [14.6, 22.4, 1.0], [-26.2, 39.2, 1.0], [27.4, 39.2, 1.08]]) {
      this._addCompositeTree(tx, tz, 0, sc);
      this._box(1.5, 0.08, 1.5, curbMat, tx, 0.04, tz);
      this._addCol(tx - 0.4, tx + 0.4, tz - 0.4, tz + 0.4, 0, 3.5, false);
    }

    // Bhatia Bakery Delivery Van parked beside curb (clue prop!)
    this._buildBakeryVan(-16.5, 0, 25.0);

    // Back-side west/east boundaries north of the lane
    this._addCol(-36, -34, -44, 14, 0, 12, true, 'west_bound');
    this._addCol(34, 36, -44, 10, 0, 12, true, 'east_bound');
  }

  _buildBakeryVan(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.42, metalness: 0.18 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x7a2b34, roughness: 0.46, metalness: 0.15 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.84 });
    const rimMat = this.pbr.brushedSteel([1, 1]);
    const glassMat = this.pbr.glass(0x88b4cc, 0.42);

    const cargo = this._box(4.4, 2.05, 1.98, bodyMat, -0.5, 1.48, 0, { cast: true, parent: g });
    const stripe = this._box(4.44, 0.28, 2.01, trimMat, -0.5, 1.05, 0, { parent: g });
    const cab = this._box(1.55, 1.65, 1.92, bodyMat, 2.35, 1.25, 0, { cast: true, parent: g });
    const hood = this._box(0.85, 0.85, 1.88, bodyMat, 3.15, 0.88, 0, { cast: true, parent: g });
    const wind = this._box(0.12, 0.72, 1.68, glassMat, 2.95, 1.62, 0, { parent: g });
    wind.rotation.z = -0.35;
    // Wheels
    for (const wx of [-1.75, 2.4]) {
      for (const wz of [-0.98, 0.98]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16), wheelMat);
        tire.rotation.x = Math.PI / 2; tire.position.set(wx, 0.42, wz); tire.castShadow = true;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 12), rimMat);
        rim.rotation.x = Math.PI / 2; rim.position.set(wx, 0.42, wz);
        g.add(tire, rim);
      }
    }
    // Tail lights & headlights
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xc9352c, roughness: 0.22, metalness: 0.12 });
    this._box(0.08, 0.28, 0.16, tailMat, -2.71, 0.95, -0.78, { parent: g });
    this._box(0.08, 0.28, 0.16, tailMat, -2.71, 0.95, 0.78, { parent: g });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xf6eed8, roughness: 0.2, metalness: 0.12 });
    this._box(0.08, 0.24, 0.28, headMat, 3.58, 0.82, -0.68, { parent: g });
    this._box(0.08, 0.24, 0.28, headMat, 3.58, 0.82, 0.68, { parent: g });
    // Signage on both cargo flanks
    const vanSign = this.pbr.signTexture('BHATIA BAKERY', { bg: '#7a2b34', fg: '#f8ead0', sub: 'CUSTOM CAKE DELIVERY', width: 512, height: 150, border: '#e3bd6d' });
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.92), vanSign);
    s1.position.set(-0.5, 1.68, 1.01);
    const s2 = s1.clone(); s2.rotation.y = Math.PI; s2.position.z = -1.01;
    g.add(s1, s2);
    // Slightly ajar rear door revealing crimson cake tissue
    const tissue = this._box(0.6, 0.52, 0.72, this.pbr.fabric('#9e2b3e'), -2.4, 0.96, 0.0, { parent: g });
    void cargo; void stripe; void cab; void hood; void tissue;
    this.root.add(g);
    this._addCol(x - 2.9, x + 3.6, z - 1.15, z + 1.15, 0, 2.5, true, 'bakery_van');
  }

  _buildHotelFacadeAndShell() {
    const brick = this.pbr.plasterWall('#f8ebd0', [4, 2], 0.78);
    const stone = this.pbr.plasterWall('#e8c892', [3, 1], 0.78);
    const darkTrim = this.pbr.darkIron();
    const brass = this.pbr.brass();
    const hotelShutter = this.pbr.woodPlanks('#2f6e62', [1, 1]);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8042, roughness: 0.82 });

    // Front South Facade wall (z = 18) with open double entrance doorway (x: -2.4..2.4, y: 0..3.4)
    this._box(11.6, 9.8, 0.5, brick, -8.2, 4.9, 18.0, { cast: true });
    this._box(11.6, 9.8, 0.5, brick, 8.2, 4.9, 18.0, { cast: true });
    this._box(4.8, 6.4, 0.5, brick, 0, 6.6, 18.0, { cast: true });
    // Honey-stone plinth & belt courses
    this._box(28.6, 0.8, 0.65, stone, 0, 0.4, 18.0);
    this._box(28.8, 0.38, 0.72, stone, 0, 5.15, 18.0);
    this._box(29.0, 0.48, 0.78, stone, 0, 9.75, 18.0);
    // Lobby & upper windows flanking entrance with painted shutters + marigold flower boxes
    const glowWin = new THREE.MeshStandardMaterial({ color: 0xfae6c2, roughness: 0.25, metalness: 0.14 });
    const bloomCols = [0xf59e2d, 0xe8486c, 0xf5be38, 0xfff8ec];
    for (const wx of [-8.8, -5.2, 5.2, 8.8]) {
      this._box(2.5, 2.8, 0.12, glowWin, wx, 2.4, 18.22);
      this._box(2.75, 0.18, 0.25, stone, wx, 0.96, 18.26);
      this._box(2.75, 0.18, 0.25, stone, wx, 3.85, 18.26);
      this._box(0.08, 2.8, 0.22, darkTrim, wx, 2.4, 18.27);
      this._box(2.5, 0.08, 0.22, darkTrim, wx, 2.4, 18.27);
      for (const s of [-1, 1]) {
        this._box(0.56, 2.82, 0.07, hotelShutter, wx + s * 1.56, 2.4, 18.28, { cast: true });
      }
      // Second floor window + shutters + flower box
      const upperWin = new THREE.MeshStandardMaterial({ color: 0x52738c, roughness: 0.22, metalness: 0.18 });
      this._box(2.0, 2.2, 0.12, upperWin, wx, 7.2, 18.22);
      this._box(2.2, 0.16, 0.24, stone, wx, 6.08, 18.26);
      this._box(0.08, 2.2, 0.2, darkTrim, wx, 7.2, 18.27);
      for (const s of [-1, 1]) {
        this._box(0.5, 2.22, 0.07, hotelShutter, wx + s * 1.28, 7.2, 18.28, { cast: true });
      }
      this._box(2.1, 0.24, 0.28, this.pbr.woodPlanks('#5c3823', [1, 1]), wx, 6.18, 18.42, { cast: true });
      for (let i = 0; i < 6; i++) {
        const fx = wx - 0.8 + i * 0.32;
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), leafMat);
        leaf.position.set(fx, 6.32, 18.44);
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 8, 8),
          new THREE.MeshStandardMaterial({ color: bloomCols[i % bloomCols.length], roughness: 0.65 })
        );
        fl.position.set(fx, 6.43, 18.46);
        this.root.add(leaf, fl);
      }
    }

    // Overhanging ruby-crimson & brass hotel entrance canopy
    this._box(7.2, 0.3, 3.4, this.pbr.fabric('#9e2a3a'), 0, 3.85, 19.7, { cast: true });
    this._box(7.45, 0.12, 3.6, brass, 0, 4.0, 19.7);
    // Decorative brass orbs under canopy
    for (const bx of [-2.4, -0.8, 0.8, 2.4]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.3 }));
      b.position.set(bx, 3.68, 19.8);
      this.root.add(b);
    }
    const hotelSign = this.pbr.signTexture('THE MARIGOLD HOTEL', { bg: '#151920', fg: '#f6d591', sub: 'EST. 1928 · BOUTIQUE SUITES', width: 640, height: 150, border: '#d4a359' });
    const hSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.38), hotelSign);
    hSignMesh.position.set(0, 4.9, 18.35);
    this.root.add(hSignMesh);
    // Potted cypress plants flanking front door
    this._addPottedPlant(-3.4, 0, 19.2, 1.35, 0x3a322e);
    this._addPottedPlant(3.4, 0, 19.2, 1.35, 0x3a322e);
    this._addWallDoorFrame(0, 0, 18.0, 4.6, 3.4, 0, '', 'front_entry', this.pbr.glass(0xffe1b8, 0.28));
    // Keep front double doors open slightly welcoming
    const fe = this.doors.get('front_entry');
    if (fe) { fe.isOpen = true; fe.targetAngle = -1.4; fe.curAngle = -1.4; fe.hinge.rotation.y = -1.4; }

    // Colliders on front wall leaving door open (-2.4..2.4)
    this._addCol(-14.2, -2.4, 17.7, 18.3, 0, 9.8, true, 'front_w');
    this._addCol(2.4, 14.2, 17.7, 18.3, 0, 9.8, true, 'front_e');
    // Exterior side walls framing hotel (y: 0..9.8)
    this._box(0.45, 9.8, 32, brick, -14.2, 4.9, 2.0);
    this._box(0.45, 9.8, 32, brick, 14.2, 4.9, 2.0);
    const entryLight = new THREE.PointLight(0xffe0b2, 11, 18, 1.5);
    entryLight.position.set(0, 3.55, 19.5);
    this._registerLight('street', entryLight);
  }

  _buildLobby() {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.12, 20), this.pbr.lobbyMarble([7, 5]));
    floor.position.set(0, -0.06, 8); floor.receiveShadow = true;
    this.root.add(floor);
    // Crimson runner rug from entrance to reception
    this._box(3.4, 0.03, 9.2, this.pbr.fabric('#6e2532'), 0, 0.015, 12.6, { recv: true });
    this._box(3.6, 0.025, 0.25, this.pbr.brass(), 0, 0.015, 17.2);
    // Wet footprints decal inside entrance
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.6), this.pbr.wetFootprintsTexture());
    fp.rotation.x = -Math.PI / 2; fp.position.set(0.1, 0.035, 15.2);
    this.root.add(fp);

    const wallMat = this.pbr.plasterWall('#dfd3c0', [4, 2]);
    const panelWood = this.pbr.woodPlanks('#4f3524', [4, 1]);
    // Back (north) wall z = -2 with doorway at x: -13..-9 (Service Corridor)
    this._box(1.2, 5.2, 0.4, wallMat, -13.6, 2.6, -2.0);
    this._box(23.0, 5.2, 0.4, wallMat, 2.5, 2.6, -2.0);
    this._box(4.0, 1.8, 0.4, wallMat, -11.0, 4.3, -2.0);
    this._addCol(-14.2, -13.0, -2.25, -1.75, 0, 5.2, true);
    this._addCol(-9.0, 14.2, -2.25, -1.75, 0, 5.2, true);
    this._addWallDoorFrame(-11.0, 0, -2.0, 3.6, 3.2, 0, 'SERVICE CORRIDOR', 'door_corridor', this.pbr.woodPlanks('#3b484f', [1, 2]));

    // West wall (x = -14) with Kitchen doorway at z: 6.2..9.8
    this._box(0.4, 5.2, 8.2, wallMat, -14.0, 2.6, 2.1);
    this._box(0.4, 5.2, 8.2, wallMat, -14.0, 2.6, 13.9);
    this._box(0.4, 1.8, 3.6, wallMat, -14.0, 4.3, 8.0);
    this._addCol(-14.25, -13.75, -2.0, 6.2, 0, 5.2, true);
    this._addCol(-14.25, -13.75, 9.8, 18.0, 0, 5.2, true);
    this._addWallDoorFrame(-14.0, 0, 8.0, 3.4, 3.2, Math.PI / 2, 'KITCHEN', 'door_kitchen', this.pbr.brushedSteel([1, 2]));

    // East wall (x = 14) open along stair approach (z: -1..11)
    this._box(0.4, 5.2, 7.0, wallMat, 14.0, 2.6, 14.5);
    this._addCol(13.75, 14.25, 11.0, 18.0, 0, 5.2, true);
    // Wainscoting lower paneling
    this._box(21.5, 1.25, 0.12, panelWood, 3.1, 0.62, -1.78);
    this._box(0.12, 1.25, 7.8, panelWood, -13.78, 0.62, 13.9);
    this._addBaseboardAndCornice(-13.8, 13.8, -1.8, 17.8, 0, 5.15, panelWood, this.pbr.plasterWall('#e8dfd0', [2, 1]));

    // Lobby ceiling (leaves east stairwell cutout x:10.6..14, z:-2..11 open!)
    this._box(24.6, 0.25, 20.0, this.pbr.plasterWall('#e6dfd4', [4, 4]), -1.7, 5.2, 8.0);
    this._box(3.8, 0.25, 7.0, this.pbr.plasterWall('#e6dfd4', [2, 2]), 12.1, 5.2, 14.5);

    // Grand Reception Desk (x: -2.8..3.2, z: 5.8..7.2)
    this._box(6.0, 1.05, 1.35, panelWood, 0.2, 0.52, 6.45, { cast: true });
    this._box(6.2, 0.08, 1.5, this.pbr.lobbyMarble([3, 1]), 0.2, 1.08, 6.45);
    this._box(6.04, 0.14, 1.38, this.pbr.brass(), 0.2, 0.07, 6.45);
    // Brass bell, guest book, pen, desk lamp
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this.pbr.brass());
    bell.position.set(-1.3, 1.12, 6.72); this.root.add(bell);
    this._box(0.58, 0.05, 0.42, this.pbr.fabric('#3d232a'), -0.4, 1.14, 6.65);
    // Receipt slip visual (clue delivery_receipt at 2.2, 1.05, 6.2)
    this._box(0.36, 0.02, 0.48, new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.7 }), 2.2, 1.13, 6.52);
    // Reception desk lamp
    this._box(0.18, 0.04, 0.18, this.pbr.brass(), -2.1, 1.14, 6.3);
    this._box(0.04, 0.42, 0.04, this.pbr.brass(), -2.1, 1.35, 6.3);
    const lShade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x3b6e52, roughness: 0.35, side: THREE.DoubleSide }));
    lShade.position.set(-2.1, 1.58, 6.3); this.root.add(lShade);
    this._addCol(-2.9, 3.3, 5.7, 7.2, 0, 1.4, false, 'reception_desk');

    // Reception back sign
    const recSign = this.pbr.signTexture('RECEPTION', { bg: '#201c1a', fg: '#f0ce88', width: 512, height: 112, border: '#c89a45' });
    const recMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.85), recSign);
    recMesh.position.set(0.2, 3.2, -1.72); this.root.add(recMesh);

    // Living-world ticking brass Lobby clock mounted right beside Reception
    const clk = new THREE.Group();
    clk.position.set(5.0, 3.15, -1.72);
    const clkRim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 24), this.pbr.brass());
    clkRim.rotation.x = Math.PI / 2;
    const clkFace = new THREE.Mesh(new THREE.CircleGeometry(0.54, 24), new THREE.MeshStandardMaterial({ color: 0xfbf6ea, roughness: 0.65 }));
    clkFace.position.z = 0.055;
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.02), new THREE.MeshStandardMaterial({ color: 0x261d17 }));
    minHand.position.set(0, 0.16, 0.075);
    const hrPivot = new THREE.Group(); hrPivot.position.set(0, 0, 0.07);
    const hrHand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.02), new THREE.MeshStandardMaterial({ color: 0xa8323e }));
    hrHand.position.y = 0.11;
    hrPivot.add(hrHand);
    const minPivot = new THREE.Group(); minPivot.position.set(0, 0, 0.08);
    minHand.position.set(0, 0.17, 0);
    minPivot.add(minHand);
    clk.add(clkRim, clkFace, hrPivot, minPivot);
    this.root.add(clk);
    this.animated.clockMin = minPivot;
    this.animated.clockHr = hrPivot;

    // Waiting Lounge (west side of lobby)
    const velvet = this.pbr.fabric('#622c38');
    this._box(2.8, 0.48, 1.05, velvet, -7.8, 0.44, 10.6, { cast: true });
    this._box(2.8, 0.82, 0.26, velvet, -7.8, 0.92, 10.18, { cast: true });
    this._box(0.24, 0.65, 1.05, velvet, -9.15, 0.65, 10.6);
    this._box(0.24, 0.65, 1.05, velvet, -6.45, 0.65, 10.6);
    this._addCol(-9.3, -6.3, 10.0, 11.2, 0, 1.2, false);
    // Coffee table + note prop
    this._box(1.5, 0.08, 0.9, panelWood, -5.2, 0.62, 10.2, { cast: true });
    for (const [lx, lz] of [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]]) {
      this._box(0.08, 0.6, 0.08, this.pbr.brass(), -5.2 + lx, 0.3, 10.2 + lz);
    }
    this._box(0.32, 0.02, 0.24, new THREE.MeshStandardMaterial({ color: 0xfef0b8, roughness: 0.72 }), -5.2, 0.68, 10.2);
    this._addCol(-6.0, -4.4, 9.7, 10.7, 0, 0.8, false);

    // Brass luggage trolley + stacked suitcases
    this._box(1.1, 0.08, 0.72, this.pbr.brass(), 6.2, 0.18, 12.8, { cast: true });
    this._box(0.7, 0.45, 0.45, this.pbr.fabric('#523526'), 6.2, 0.44, 12.8, { cast: true });
    this._box(0.55, 0.34, 0.36, this.pbr.fabric('#2c424f'), 6.18, 0.83, 12.8, { cast: true });
    this._addCol(5.6, 6.8, 12.4, 13.2, 0, 1.2, false);

    // Potted lobby palms
    this._addPottedPlant(-11.8, 0, 15.6, 1.25);
    this._addPottedPlant(7.6, 0, 15.6, 1.25);

    // Hanging chandelier
    const chand = new THREE.Group();
    chand.position.set(0, 4.1, 10.5);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), this.pbr.brass());
    stem.position.y = 0.55;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.055, 10, 28), this.pbr.brass());
    hoop.rotation.x = Math.PI / 2;
    chand.add(stem, hoop);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xf7efd8, roughness: 0.3 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bulbMat);
      b.position.set(Math.cos(a) * 1.15, 0.08, Math.sin(a) * 1.15);
      chand.add(b);
    }
    this.root.add(chand);

    // Sconces & lobby light pools
    this._addSconce(-8.0, 2.7, -1.72, 0, 0xffd79e, 'lobby', 6, 14);
    this._addSconce(5.2, 2.7, -1.72, 0, 0xffd79e, 'lobby', 6, 14);
    const lobbyKey = new THREE.PointLight(0xffdfb0, 14, 26, 1.35);
    lobbyKey.position.set(0, 3.85, 10.2);
    this._registerLight('lobby', lobbyKey);
    const stairGlow = new THREE.PointLight(0xffe0b5, 8, 15, 1.5);
    stairGlow.position.set(11.8, 3.6, 5.2);
    this._registerLight('lobby', stairGlow);
  }

  _buildKitchen() {
    // x: -30..-14, z: 0..16, y: 0..4.4
    const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.12, 16), this.pbr.quarryTile([6, 6]));
    floor.position.set(-22, -0.06, 8); floor.receiveShadow = true;
    this.root.add(floor);
    const tileWall = this.pbr.subwayTile([6, 3], '#dce2e0');
    const steel = this.pbr.brushedSteel([2, 2]);
    // West wall (-30), South wall (16 with doorway to Bakery Alley at x: -18.5..-15.5), North wall (0 with corridor door)
    this._box(0.4, 4.4, 16.4, tileWall, -30.0, 2.2, 8.0);
    this._box(11.6, 4.4, 0.4, tileWall, -24.3, 2.2, 16.0);
    this._box(1.5, 4.4, 0.4, tileWall, -14.75, 2.2, 16.0);
    this._box(3.0, 1.4, 0.4, tileWall, -17.0, 3.7, 16.0);
    this._box(6.0, 4.4, 0.4, tileWall, -27.2, 2.2, 0.0);
    this._box(7.0, 4.4, 0.4, tileWall, -17.3, 2.2, 0.0);
    this._box(3.4, 1.4, 0.4, tileWall, -22.5, 3.7, 0.0);
    // Vestibule bridge walls (z: -2..0) connecting Kitchen to Service Corridor cleanly
    const vestFloor = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.12, 2.4), this.pbr.concreteFloor([2, 1]));
    vestFloor.position.set(-22.5, -0.06, -1.0); vestFloor.receiveShadow = true; this.root.add(vestFloor);
    this._box(0.3, 3.8, 2.2, tileWall, -24.3, 1.9, -1.0);
    this._box(0.3, 3.8, 2.2, tileWall, -20.7, 1.9, -1.0);
    this._addCol(-24.45, -24.15, -2.0, 0.2, 0, 4.0, true);
    this._addCol(-20.85, -20.55, -2.0, 0.2, 0, 4.0, true);
    this._addCol(-30.25, -29.75, -0.2, 16.2, 0, 4.4, true);
    this._addCol(-30.25, -18.5, 15.75, 16.25, 0, 4.4, true);
    this._addCol(-15.5, -13.75, 15.75, 16.25, 0, 4.4, true);
    this._addCol(-30.25, -24.2, -0.25, 0.25, 0, 4.4, true);
    this._addCol(-20.8, -13.75, -0.25, 0.25, 0, 4.4, true);
    this._box(16.4, 0.22, 16.4, this.pbr.plasterWall('#e6ebe8', [3, 3]), -22.0, 4.4, 8.0);
    this._addWallDoorFrame(-22.5, 0, 0.0, 3.1, 3.0, 0, 'TO CORRIDOR', null, null);
    this._addWallDoorFrame(-17.0, 0, 16.0, 2.9, 3.0, Math.PI, 'BAKERY ALLEY', null, null);

    // Living-world spinning kitchen ceiling exhaust fan
    const fan = new THREE.Group();
    fan.position.set(-22.0, 4.05, 8.2);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 12), this.pbr.darkIron());
    fan.add(fanHub);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.2), this.pbr.brushedSteel([1, 1]));
      blade.rotation.y = a;
      blade.position.set(Math.cos(a) * 0.72, -0.08, Math.sin(a) * 0.72);
      fan.add(blade);
    }
    this.root.add(fan);
    this.animated.kitchenFan = fan;

    // Lower stainless cladding along walls
    this._box(0.08, 1.15, 15.6, steel, -29.75, 0.58, 8.0);
    this._box(15.6, 1.15, 0.08, steel, -22.0, 0.58, 15.75);

    // Stainless steel center prep island (x: -24.5..-19.5, z: 7.4..9.4)
    this._box(5.0, 0.92, 2.0, steel, -22.0, 0.46, 8.4, { cast: true });
    this._box(5.2, 0.08, 2.15, steel, -22.0, 0.95, 8.4);
    // Crimson frosting smear prop on prep island
    const smear = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 16),
      new THREE.MeshStandardMaterial({ color: 0xb92b40, roughness: 0.22, metalness: 0.06, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    smear.rotation.x = -Math.PI / 2; smear.scale.set(1.4, 0.65, 1);
    smear.position.set(-22.2, 1.0, 8.2); this.root.add(smear);
    // Mixing bowl + plate stack on island
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), steel);
    bowl.position.set(-20.4, 1.12, 8.5); this.root.add(bowl);
    this._addCol(-24.6, -19.4, 7.3, 9.5, 0, 1.3, false, 'kitchen_island');

    // South Pass Counter + broken cake seal prop
    this._box(6.5, 0.92, 1.6, steel, -25.2, 0.46, 13.8, { cast: true });
    this._box(1.1, 0.52, 1.1, new THREE.MeshStandardMaterial({ color: 0xdccdb8, roughness: 0.85 }), -25.8, 1.18, 13.5);
    this._box(0.55, 0.04, 0.09, this.pbr.brass(), -25.8, 0.95, 12.6);
    this._addCol(-28.6, -21.9, 12.9, 14.8, 0, 1.3, false, 'kitchen_pass');

    // West Range & Overhead Exhaust Hood
    this._box(1.8, 0.92, 6.2, steel, -28.8, 0.46, 8.2, { cast: true });
    this._box(2.1, 0.65, 6.6, steel, -28.7, 3.1, 8.2);
    for (const pz of [6.5, 8.2, 9.8]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 14), steel);
      pot.position.set(-28.6, 1.1, pz); this.root.add(pot);
    }
    this._addCol(-29.9, -27.7, 5.0, 11.4, 0, 1.6, false);

    // Double-door Walk-in Chiller Fridge with glowing digital alarm panel
    this._box(3.4, 3.1, 2.8, steel, -27.9, 1.55, 2.5, { cast: true });
    this._box(0.08, 0.62, 0.08, this.pbr.darkIron(), -26.25, 1.5, 2.95);
    const alarmPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.32),
      this.pbr.signTexture('ALARM 19:12', { bg: '#260e11', fg: '#ff8a7a', width: 256, height: 112, border: '#b3423b' })
    );
    alarmPanel.rotation.y = Math.PI / 2;
    alarmPanel.position.set(-26.18, 2.05, 3.15); this.root.add(alarmPanel);
    this._addCol(-29.8, -26.1, 1.0, 4.0, 0, 3.2, true, 'chiller_fridge');

    // Crisp cool kitchen overhead fixtures
    for (const lz of [4.8, 11.2]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.36), new THREE.MeshStandardMaterial({ color: 0xf2f6f7, roughness: 0.4 }));
      bar.position.set(-22.0, 4.22, lz); this.root.add(bar);
    }
    const kLight = new THREE.PointLight(0xeef6f8, 11, 22, 1.35);
    kLight.position.set(-21.8, 3.85, 8.2);
    this._registerLight('kitchen', kLight);
  }

  _buildBakeryAlley() {
    // NEW ROOM: Sunlit cobblestone Bakery Alley (x: -30..-14, z: 16..24)
    const alleyFloor = new THREE.Mesh(
      new THREE.BoxGeometry(16.2, 0.14, 8.2),
      this.pbr.wetStonePaving([5, 3], '#d5cab9')
    );
    alleyFloor.position.set(-22.0, -0.04, 20.0);
    alleyFloor.receiveShadow = true;
    this.root.add(alleyFloor);

    const wallCream = this.pbr.plasterWall('#efe5d4', [3, 2], 0.8);
    // West wall enclosing alley cleanly
    this._box(0.45, 5.2, 8.2, wallCream, -30.0, 2.6, 20.0, { cast: true });
    this._addCol(-30.3, -29.7, 15.8, 24.2, 0, 5.2, true);
    // Signboard welcoming players from the sidewalk
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.85),
      this.pbr.signTexture('BAKERY ALLEY', { bg: '#a8323e', fg: '#faf4e8', sub: 'DELIVERY & ESPRESSO NOOK', border: '#e3bd6d', width: 512, height: 128 })
    );
    sign.position.set(-22.0, 4.1, 16.32);
    this.root.add(sign);

    // Striped crimson & cream awning swaying gently in morning breeze
    const awnPivot = new THREE.Group();
    awnPivot.position.set(-22.0, 3.45, 16.25);
    const ac = document.createElement('canvas'); ac.width = 128; ac.height = 64;
    const actx = ac.getContext('2d');
    for (let i = 0; i < 8; i++) {
      actx.fillStyle = i % 2 === 0 ? '#a8323e' : '#faf4e8';
      actx.fillRect(i * 16, 0, 16, 64);
    }
    const atex = new THREE.CanvasTexture(ac); atex.colorSpace = THREE.SRGBColorSpace;
    this.pbr.textures.push(atex);
    const awnMesh = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.12, 2.4),
      new THREE.MeshStandardMaterial({ map: atex, roughness: 0.78 })
    );
    awnMesh.position.set(0, -0.25, 1.15);
    awnMesh.rotation.x = 0.24;
    awnMesh.castShadow = true;
    awnPivot.add(awnMesh);
    this.root.add(awnPivot);
    this.animated.alleyAwning = awnPivot;

    // Stacked wooden bakery crates + torn receipt half prop
    const crateWood = this.pbr.woodPlanks('#9e7248', [2, 1]);
    this._box(1.5, 0.9, 1.2, crateWood, -24.5, 0.45, 20.5, { cast: true });
    this._box(1.1, 0.7, 1.1, crateWood, -26.2, 0.35, 20.3, { cast: true });
    this._box(0.45, 0.025, 0.38, new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.72 }), -24.5, 0.92, 20.5);
    this._addCol(-27.0, -23.6, 19.6, 21.3, 0, 1.2, false, 'alley_crates');

    // Bistro side table holding Chef Rohan's sealed Espresso Tin (favor item!)
    const iron = this.pbr.darkIron();
    this._box(1.1, 0.08, 1.1, this.pbr.lobbyMarble([1, 1]), -20.2, 0.84, 21.8, { cast: true });
    this._box(0.1, 0.82, 0.1, iron, -20.2, 0.41, 21.8);
    const tinGrp = new THREE.Group();
    tinGrp.position.set(-20.2, 1.04, 21.8);
    const tinBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.34, 14),
      new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.32, metalness: 0.65 })
    );
    const tinLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14),
      this.pbr.brass()
    );
    tinLid.position.y = 0.18;
    tinGrp.add(tinBody, tinLid);
    this.root.add(tinGrp);
    this.animated.espressoTinMesh = tinGrp;
    this._addCol(-20.9, -19.5, 21.1, 22.5, 0, 1.0, false);

    // Potted citrus & olive accent plants
    this._addPottedPlant(-28.4, 0, 17.5, 1.15, 0xb56b45);
    this._addPottedPlant(-28.2, 0, 22.8, 1.05, 0xb56b45);
  }

  _buildServiceCorridor() {
    // x: -30..2, z: -16..-2, y: 0..3.6
    const floor = new THREE.Mesh(new THREE.BoxGeometry(32, 0.12, 14), this.pbr.concreteFloor([8, 4]));
    floor.position.set(-14, -0.06, -9); floor.receiveShadow = true;
    this.root.add(floor);
    const wallMat = this.pbr.plasterWall('#8d999c', [6, 1], 0.9);
    const steel = this.pbr.brushedSteel([2, 2]);
    // West (-30), East (2), North (-16 with Garden Loading Exit at x: -14..-10)
    this._box(0.4, 3.6, 14.4, wallMat, -30.0, 1.8, -9.0);
    this._box(0.4, 3.6, 14.4, wallMat, 2.0, 1.8, -9.0);
    this._box(16.0, 3.6, 0.4, wallMat, -22.2, 1.8, -16.0);
    this._box(12.2, 3.6, 0.4, wallMat, -3.9, 1.8, -16.0);
    this._box(4.2, 0.8, 0.4, wallMat, -12.0, 3.2, -16.0);
    // South wall closing gap east/west of doors
    this._box(6.0, 3.6, 0.4, wallMat, -27.2, 1.8, -2.0);
    this._box(7.0, 3.6, 0.4, wallMat, -17.3, 1.8, -2.0);
    this._box(11.4, 3.6, 0.4, wallMat, -3.6, 1.8, -2.0);
    // Ceiling
    this._box(32.4, 0.22, 14.4, this.pbr.plasterWall('#6d787a', [4, 2]), -14.0, 3.6, -9.0);
    this._addCol(-30.25, -29.75, -16.25, -1.75, 0, 3.8, true);
    this._addCol(1.75, 2.25, -16.25, -1.75, 0, 3.8, true);
    this._addCol(-30.25, -14.0, -16.25, -15.75, 0, 3.8, true);
    this._addCol(-10.0, 2.25, -16.25, -15.75, 0, 3.8, true);
    this._addWallDoorFrame(-12.0, 0, -16.0, 3.8, 2.8, 0, 'LOADING / GARDEN', 'door_garden', this.pbr.woodPlanks('#48544f', [1, 2]));

    // Continuous wet trolley wheel tracks guiding player visually from kitchen -> lift -> garden!
    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x222a2d, roughness: 0.22, metalness: 0.25, transparent: true, opacity: 0.72,
      polygonOffset: true, polygonOffsetFactor: -1,
    });
    for (const off of [-0.38, 0.38]) {
      this._box(0.1, 0.02, 6.2, trackMat, -22.5 + off, 0.012, -5.0);
      this._box(10.5, 0.02, 0.1, trackMat, -17.2, 0.012, -8.2 + off);
      this._box(0.1, 0.02, 7.8, trackMat, -12.0 + off, 0.012, -12.1);
    }

    // Overhead exposed pipes & fire conduit
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x627076, roughness: 0.38, metalness: 0.8 });
    const redPipe = new THREE.MeshStandardMaterial({ color: 0x8f2d2b, roughness: 0.44, metalness: 0.5 });
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 31, 10), pipeMat);
    p1.rotation.z = Math.PI / 2; p1.position.set(-14, 3.25, -5.5);
    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 31, 8), redPipe);
    p2.rotation.z = Math.PI / 2; p2.position.set(-14, 3.35, -12.8);
    this.root.add(p1, p2);

    // Service Lift doors on north wall
    this._box(3.4, 2.8, 0.2, steel, -19.2, 1.4, -15.65);
    this._box(0.06, 2.8, 0.24, this.pbr.darkIron(), -19.2, 1.4, -15.62);
    const liftSign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.45), this.pbr.signTexture('SERVICE LIFT', { bg: '#152024', fg: '#8cd2d8', width: 320, height: 80 }));
    liftSign.position.set(-19.2, 3.05, -15.5); this.root.add(liftSign);

    // CCTV monitor showing missing time 19:12:10–19:26:04
    this._box(1.9, 1.02, 0.16, this.pbr.darkIron(), -10.5, 1.85, -2.35);
    const cctv = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.86), this.pbr.cctvTexture());
    cctv.rotation.y = Math.PI; cctv.position.set(-10.5, 1.85, -2.44);
    this.root.add(cctv);

    // Steel shelving racks, mop bucket, fire extinguisher
    this._box(2.6, 2.1, 0.85, this.pbr.darkIron(), -4.5, 1.05, -14.8, { cast: true });
    this._box(2.3, 0.45, 0.68, new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.9 }), -4.5, 0.8, -14.8);
    this._box(0.8, 0.45, 0.65, new THREE.MeshStandardMaterial({ color: 0x7c5c3e, roughness: 0.85 }), -4.9, 1.5, -14.8);
    this._addCol(-5.9, -3.1, -15.3, -14.3, 0, 2.2, false);

    // Fire extinguisher
    const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 10), redPipe);
    ext.position.set(-28.4, 0.3, -14.4); this.root.add(ext);
    // Yellow mop bucket
    const bucket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.45), new THREE.MeshStandardMaterial({ color: 0xd9b329, roughness: 0.5 }));
    bucket.position.set(-26.8, 0.21, -14.2); this.root.add(bucket);

    // Cool fluorescent ceiling lights
    for (const lx of [-24, -12, -2]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.07, 0.28), new THREE.MeshStandardMaterial({ color: 0xe6eff2, roughness: 0.42 }));
      strip.position.set(lx, 3.45, -9.0); this.root.add(strip);
      const pl = new THREE.PointLight(0xdce8eb, 9, 18, 1.5);
      pl.position.set(lx, 3.15, -9.0);
      this._registerLight('corridor', pl);
    }
  }

  _buildGardenAndGreenhouse() {
    // x: -30..10, z: -42..-16, open sky
    const turf = new THREE.Mesh(new THREE.BoxGeometry(44, 0.14, 28), this.pbr.soilAndGrass([8, 6]));
    turf.position.set(-10, -0.07, -30); turf.receiveShadow = true;
    this.root.add(turf);

    // Wet flagstone path from loading door (-12,-16) curving to cow & greenhouse entrance (-15,-30.5)
    const stone = this.pbr.wetStonePaving([2, 2], '#5f6468');
    const pathPts = [
      [-12, -18], [-12, -21], [-12, -24], [-12, -27], [-13.5, -30.5],
      [-10.2, -30.5], [-8.5, -32.2],
    ];
    for (const [px, pz] of pathPts) {
      this._box(2.8, 0.06, 2.8, stone, px, 0.015, pz, { recv: true });
    }

    // Perimeter iron fence & garden borders with an OPEN archway East to Courtyard Photo Booth (z: -31.5..-26.5)
    const iron = this.pbr.darkIron();
    this._box(42, 1.6, 0.25, iron, -10, 0.8, -42.5);
    this._box(0.25, 1.6, 26, iron, -30.5, 0.8, -29.5);
    this._box(0.25, 1.6, 10.5, iron, 10.2, 0.8, -37.0);
    this._box(0.25, 1.6, 10.5, iron, 10.2, 0.8, -21.2);
    this._addCol(-31, 10.8, -43.0, -42.0, 0, 2.5, true);
    this._addCol(-31.0, -30.0, -43.0, -16.0, 0, 2.5, true);
    this._addCol(9.8, 10.6, -43.0, -31.5, 0, 2.5, true);
    this._addCol(9.8, 10.6, -26.5, -16.0, 0, 2.5, true);

    // Orchard Apple Crate (pickup favor item for Jeetu the Cow!)
    const appleCrate = this.pbr.woodPlanks('#8f633e', [2, 1]);
    this._box(1.15, 0.56, 0.9, appleCrate, -13.8, 0.28, -25.2, { cast: true });
    const pickupApple = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xc22b35, roughness: 0.3 })
    );
    pickupApple.position.set(-13.8, 0.72, -25.2);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0x4b331d }));
    stem.position.set(-13.8, 0.9, -25.2);
    this.root.add(pickupApple, stem);
    this.animated.pickupAppleMesh = pickupApple;
    this.animated.pickupAppleStem = stem;
    this._addCol(-14.5, -13.1, -25.8, -24.6, 0, 0.8, false);

    // Glass-and-iron Greenhouse (x: -27..-15, z: -38..-24, open east door at z: -32.5..-28.5)
    const ghFloor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.1, 14), this.pbr.wetStonePaving([4, 4], '#4b5053'));
    ghFloor.position.set(-21, 0.02, -31); ghFloor.receiveShadow = true;
    this.root.add(ghFloor);
    const ghGlass = this.pbr.glass(0xaad1ca, 0.34);
    // Steel mullion frame + walls
    this._box(12.2, 3.6, 0.12, ghGlass, -21, 1.8, -38.0);
    this._box(12.2, 3.6, 0.12, ghGlass, -21, 1.8, -24.0);
    this._box(0.12, 3.6, 14.2, ghGlass, -27.0, 1.8, -31.0);
    // East wall leaving door open z: -32.5..-28.5
    this._box(0.12, 3.6, 5.5, ghGlass, -15.0, 1.8, -35.25);
    this._box(0.12, 3.6, 4.5, ghGlass, -15.0, 1.8, -26.25);
    // Steel ribs
    for (const rz of [-38, -34.5, -31, -27.5, -24]) {
      this._box(0.16, 3.7, 0.16, iron, -27.0, 1.85, rz);
      this._box(0.16, 3.7, 0.16, iron, -15.0, 1.85, rz);
      this._box(12.2, 0.18, 0.16, iron, -21.0, 3.7, rz);
    }
    this._box(12.2, 0.14, 14.2, ghGlass, -21.0, 3.75, -31.0);
    this._addCol(-27.2, -26.8, -38.2, -23.8, 0, 3.8, true);
    this._addCol(-27.2, -14.8, -38.2, -37.8, 0, 3.8, true);
    this._addCol(-27.2, -14.8, -24.2, -23.8, 0, 3.8, true);
    this._addCol(-15.2, -14.8, -38.2, -32.5, 0, 3.8, true);
    this._addCol(-15.2, -14.8, -28.5, -23.8, 0, 3.8, true);

    // Potting bench inside greenhouse holding the Silver Key
    const benchW = this.pbr.woodPlanks('#6f4c30', [2, 1]);
    this._box(3.8, 0.92, 1.2, benchW, -19.2, 0.46, -31.8, { cast: true });
    this._addPottedPlant(-20.4, 0.92, -31.8, 0.55);
    this._addPottedPlant(-23.5, 0.0, -35.8, 0.95);
    this._addPottedPlant(-24.2, 0.0, -27.2, 0.9);
    // Silver key visual prop
    const keyMesh = new THREE.Group();
    keyMesh.position.set(-18.8, 1.0, -31.8);
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe6eef4, roughness: 0.2, metalness: 0.92 });
    const kRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 14), silverMat);
    const kShaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.035), silverMat);
    kShaft.position.x = 0.24;
    const kRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.015), this.pbr.brass());
    kRibbon.position.set(-0.14, 0.0, 0.05); kRibbon.rotation.z = 0.4;
    keyMesh.add(kRing, kShaft, kRibbon);
    keyMesh.rotation.x = Math.PI / 2;
    this.root.add(keyMesh);
    this.animated.silverKeyMesh = keyMesh;
    this._addCol(-21.2, -17.2, -32.4, -31.2, 0, 1.1, false);

    // Greenhouse interior light
    const ghLantern = new THREE.PointLight(0xffe0b2, 11, 20, 1.4);
    ghLantern.position.set(-19.5, 2.75, -31.2);
    this._registerLight('garden', ghLantern);

    // Half-eaten red apple beside Jeetu the Cow!
    const apple = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xb92c34, roughness: 0.35 })
    );
    apple.position.set(-10.1, 0.16, -28.9);
    const bite = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf4ead0, roughness: 0.85 }));
    bite.position.set(-10.02, 0.18, -28.82);
    this.root.add(apple, bite);
    this.animated.appleMesh = apple;

    // Garden trees & bench
    for (const [tx, tz, sc] of [[-4, -38, 1.25], [6, -34, 1.1], [4, -22, 1.05], [-26, -20, 1.0]]) {
      this._addCompositeTree(tx, tz, 0, sc);
    }
    this._box(2.0, 0.08, 0.55, benchW, -5.2, 0.48, -24.5, { cast: true });
    this._box(0.08, 0.48, 0.5, iron, -6.0, 0.24, -24.5);
    this._box(0.08, 0.48, 0.5, iron, -4.4, 0.24, -24.5);
    this._addCol(-6.2, -4.2, -24.9, -24.1, 0, 1.0, false);
    const gardenMoon = new THREE.PointLight(0xb8cde0, 8, 30, 1.3);
    gardenMoon.position.set(-9, 6.5, -29);
    this._registerLight('garden', gardenMoon);
  }

  _buildStairsAndUpperLanding() {
    const oak = this.pbr.woodPlanks('#5c3d28', [4, 2]);
    const brass = this.pbr.brass();
    const wallMat = this.pbr.plasterWall('#dfd3c0', [3, 2]);

    // 1. Lobby -> Upper Landing Staircase (x: 10.8..13.8, climbs North z: 11 -> -1, y: 0 -> 5.2)
    const steps1 = 18;
    for (let i = 0; i < steps1; i++) {
      const t = (i + 0.5) / steps1;
      const sy = t * 5.2;
      const sz = 11.0 - t * 12.0;
      this._box(3.0, 5.2 / steps1, 12.0 / steps1 + 0.04, oak, 12.3, sy - 0.14, sz, { cast: true });
    }
    // Handrail along west side of stairs
    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 13.0), brass);
    rail1.position.set(10.85, 3.5, 5.0); rail1.rotation.x = Math.atan2(5.2, 12.0);
    this.root.add(rail1);

    // 2. Upper Landing Floor (y = 5.2)
    this._box(16.0, 0.26, 12.0, oak, 18.0, 5.07, -6.0, { recv: true });
    this._box(12.0, 0.26, 8.0, oak, 20.0, 5.07, 4.0, { recv: true });
    // Railings around stair opening & east edge
    this._box(0.14, 1.05, 8.0, this.pbr.darkIron(), 26.0, 5.7, 4.0);
    this._box(0.14, 1.05, 12.0, this.pbr.darkIron(), 26.0, 5.7, -6.0);
    this._box(12.0, 1.05, 0.14, this.pbr.darkIron(), 20.0, 5.7, 8.0);
    this._addCol(25.8, 26.2, -12.0, 8.0, 5.2, 7.0, true);
    this._addCol(14.0, 26.0, 7.8, 8.2, 5.2, 7.0, true);

    // North wall of Upper Landing with locked oak Event-Prep door (x: 17.5..20.5, z = -12.0)
    this._box(7.5, 4.2, 0.36, wallMat, 13.75, 7.3, -12.0);
    this._box(5.5, 4.2, 0.36, wallMat, 23.25, 7.3, -12.0);
    this._box(3.0, 1.2, 0.36, wallMat, 19.0, 8.8, -12.0);
    this._addCol(10.0, 17.5, -12.2, -11.8, 5.2, 9.4, true);
    this._addCol(20.5, 26.2, -12.2, -11.8, 5.2, 9.4, true);
    this._addWallDoorFrame(19.0, 5.2, -12.0, 2.8, 2.9, 0, 'EVENT PREP ROOM', 'door_prep', this.pbr.woodPlanks('#5c3926', [1, 2]));
    this._addSconce(16.6, 7.4, -11.75, 0, 0xffcc82, 'prep_room', 10, 12);

    // 3. Upper Landing -> Rooftop Staircase (z: -9.5..-6.5, climbs West x: 14 -> 5, y: 5.2 -> 9.8)
    const steps2 = 16;
    for (let i = 0; i < steps2; i++) {
      const t = (i + 0.5) / steps2;
      const sx = 14.0 - t * 9.0;
      const sy = 5.2 + t * 4.6;
      this._box(9.0 / steps2 + 0.04, 4.6 / steps2, 3.0, oak, sx, sy - 0.14, -8.0, { cast: true });
    }
    const rSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.65), this.pbr.signTexture('ROOFTOP CONSERVATORY', { bg: '#261d17', fg: '#ffd996', border: '#e3b868', width: 512, height: 112 }));
    rSign.rotation.y = Math.PI / 2; rSign.position.set(14.3, 8.6, -8.0); this.root.add(rSign);
  }

  _buildPrepRoom() {
    // x: 14..32, z: -26..-12, y: 5.2..9.2
    const floor = new THREE.Mesh(new THREE.BoxGeometry(18, 0.24, 14), this.pbr.woodPlanks('#614431', [5, 4]));
    floor.position.set(23, 5.08, -19); floor.receiveShadow = true;
    this.root.add(floor);
    const wall = this.pbr.plasterWall('#d8cbb8', [3, 2]);
    this._box(0.4, 4.0, 14.4, wall, 14.0, 7.2, -19.0);
    this._box(0.4, 4.0, 14.4, wall, 32.0, 7.2, -19.0);
    this._box(18.4, 4.0, 0.4, wall, 23.0, 7.2, -26.0);
    this._box(18.4, 0.22, 14.4, this.pbr.plasterWall('#e6dfd4', [3, 3]), 23.0, 9.2, -19.0);
    this._addCol(13.8, 14.2, -26.2, -11.8, 5.2, 9.2, true);
    this._addCol(31.8, 32.2, -26.2, -11.8, 5.2, 9.2, true);
    this._addCol(13.8, 32.2, -26.2, -25.8, 5.2, 9.2, true);

    // Jaiuu's Timeline Whiteboard on North Wall
    this._box(4.8, 2.9, 0.12, this.pbr.darkIron(), 24.5, 7.1, -25.68);
    const wb = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.65), this.pbr.whiteboardTexture());
    wb.position.set(24.5, 7.1, -25.6); this.root.add(wb);

    // Worktable, stacked gift boxes, ribbon spools, rolling cake trolley
    const wood = this.pbr.woodPlanks('#704b30', [2, 1]);
    this._box(4.2, 0.9, 1.4, wood, 20.0, 5.65, -23.0, { cast: true });
    const giftColors = ['#a82842', '#2f5d6b', '#d4a34a', '#4d6b52'];
    giftColors.forEach((hex, i) => {
      const box = this._box(0.75, 0.55 + (i % 2) * 0.18, 0.75, this.pbr.fabric(hex), 27.6 + (i % 2) * 1.0, 5.5 + (i % 2) * 0.08, -16.5 - Math.floor(i / 2) * 1.1, { cast: true });
      this._box(0.78, 0.07, 0.12, this.pbr.brass(), box.position.x, box.position.y + 0.3, box.position.z);
    });
    // Empty rolling cake trolley confirming reroute
    const steel = this.pbr.brushedSteel([1, 1]);
    this._box(1.5, 0.08, 1.1, steel, 28.0, 6.05, -21.0, { cast: true });
    this._box(1.5, 0.08, 1.1, steel, 28.0, 5.42, -21.0);
    for (const [lx, lz] of [[-0.68, -0.48], [0.68, -0.48], [-0.68, 0.48], [0.68, 0.48]]) {
      this._box(0.06, 0.85, 0.06, steel, 28.0 + lx, 5.65, -21.0 + lz);
    }

    const prepLight = new THREE.PointLight(0xffdfb5, 12, 18, 1.4);
    prepLight.position.set(23.5, 8.6, -19.5);
    this._registerLight('prep_room', prepLight);
  }

  _buildRooftopConservatory() {
    // x: -14..14, z: -14..14, y: 9.8
    const deck = new THREE.Mesh(new THREE.BoxGeometry(28, 0.32, 28), this.pbr.woodPlanks('#7a4e32', [8, 8]));
    deck.position.set(0, 9.64, 0); deck.receiveShadow = true;
    this.root.add(deck);

    // Perimeter wrought-iron & glass balustrade (open east stair landing gap at z: -9.5..-6.5!)
    const iron = this.pbr.darkIron();
    const glass = this.pbr.glass(0xffe1b8, 0.22);
    this._box(28.0, 1.12, 0.16, glass, 0, 10.36, -13.9);
    this._box(28.0, 1.12, 0.16, glass, 0, 10.36, 13.9);
    this._box(0.16, 1.12, 28.0, glass, -13.9, 10.36, 0);
    this._box(28.2, 0.08, 0.22, iron, 0, 10.95, -13.9);
    this._box(28.2, 0.08, 0.22, iron, 0, 10.95, 13.9);
    this._box(0.22, 0.08, 28.2, iron, -13.9, 10.95, 0);
    this._addCol(-14.2, 14.2, -14.2, -13.7, 9.8, 12.0, true);
    this._addCol(-14.2, 14.2, 13.7, 14.2, 9.8, 12.0, true);
    this._addCol(-14.2, -13.7, -14.2, 14.2, 9.8, 12.0, true);
    this._addCol(13.7, 14.2, -6.4, 14.2, 9.8, 12.0, true);
    this._addCol(13.7, 14.2, -14.2, -9.6, 9.8, 12.0, true);

    // Architectural glass conservatory arches curving over the rooftop
    for (const az of [-9.5, -4.5, 0.5, 5.5]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.16, 8, 36, Math.PI), iron);
      arch.position.set(0, 9.8, az);
      this.root.add(arch);
    }

    // Instanced golden Edison string-light bulbs draped overhead!
    const bulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xf7ecd2, roughness: 0.35 });
    const count = 84;
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, count);
    let idx = 0;
    for (const rowZ of [-9.2, -4.8, -0.4, 4.0]) {
      for (let i = 0; i < 21; i++) {
        const t = i / 20;
        const bx = -9.2 + t * 18.4;
        const sag = Math.sin(t * Math.PI) * 1.15;
        this._dummy.position.set(bx, 15.2 - sag, rowZ);
        this._dummy.scale.setScalar(1);
        this._dummy.updateMatrix();
        bulbs.setMatrixAt(idx++, this._dummy.matrix);
      }
    }
    bulbs.computeBoundingSphere();
    this.root.add(bulbs);
    this.animated.stringBulbMat = bulbMat;

    // Potted trees/planters creating cozy reveal corners for the 4 hidden friends
    for (const [px, pz, sc] of [[-7.6, -4.4, 1.55], [7.6, -4.4, 1.55], [-7.4, 4.2, 1.45], [7.4, 4.2, 1.45]]) {
      this._addPottedPlant(px, 9.8, pz, sc, 0x7d4c34);
    }

    // Central Celebration Table with crisp linen & reused 3-tier birthday cake!
    const tableX = 0; const tableZ = -2.0; const ty = 9.8;
    const linen = this.pbr.fabric('#f2eadc');
    this._box(4.6, 0.96, 2.2, linen, tableX, ty + 0.48, tableZ, { cast: true });
    this._box(4.8, 0.08, 0.65, this.pbr.fabric('#8f283c'), tableX, ty + 0.98, tableZ);
    // Plates & candlesticks
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.25, metalness: 0.08 });
    for (const px of [-1.45, 1.45]) {
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.03, 18), plateMat);
      pl.position.set(tableX + px, ty + 1.0, tableZ + 0.4); this.root.add(pl);
    }
    // 3-tier cake reusing existing ProceduralTextures cake maps!
    const cakeGrp = new THREE.Group();
    cakeGrp.position.set(tableX, ty + 0.99, tableZ);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.42, 0.16, 20), this.pbr.brass());
    stand.position.y = 0.08;
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.36, 24), new THREE.MeshStandardMaterial({ map: this.legacyTex.cakeLadybugBottom(), roughness: 0.55 }));
    t1.position.y = 0.34;
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 24), new THREE.MeshStandardMaterial({ map: this.legacyTex.cakeCatNoirMiddle(), roughness: 0.55 }));
    t2.position.y = 0.69;
    const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 24), new THREE.MeshStandardMaterial({ map: this.legacyTex.cakeSplitTop(), roughness: 0.55 }));
    t3.position.y = 1.0;
    cakeGrp.add(stand, t1, t2, t3);

    // 5 lit birthday candles
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const cx = Math.cos(a) * 0.19; const cz = Math.sin(a) * 0.19;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0xf7e7be, roughness: 0.5 }));
      stick.position.set(cx, 1.24, cz);
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffcf6b });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.13, 8), flameMat);
      flame.position.set(cx, 1.41, cz);
      cakeGrp.add(stick, flame);
      this.animated.candleFlames.push(flame);
    }
    this.root.add(cakeGrp);
    this.animated.cakeGroup = cakeGrp;
    this._addCol(tableX - 2.4, tableX + 2.4, tableZ - 1.2, tableZ + 1.2, ty, ty + 1.5, false, 'cake_table');

    // Clean sunlit rooftop lighting
    const roofWarm1 = new THREE.PointLight(0xfff0d4, 10, 34, 1.25);
    roofWarm1.position.set(0, 14.2, -1.5);
    this._registerLight('rooftop', roofWarm1);
    const roofWarm2 = new THREE.PointLight(0xffeed6, 6, 26, 1.35);
    roofWarm2.position.set(0, 12.6, 8.2);
    this._registerLight('rooftop', roofWarm2);
  }

  _buildCourtyardPhotoBooth() {
    // NEW ROOM: Sunlit Courtyard & Vintage Photo Booth (x: 10..28, z: -42..-16)
    const patio = new THREE.Mesh(
      new THREE.BoxGeometry(18.5, 0.14, 26.5),
      this.pbr.wetStonePaving([6, 8], '#e5d8c3')
    );
    patio.position.set(19.2, -0.05, -29.0);
    patio.receiveShadow = true;
    this.root.add(patio);

    // Stone archway welcoming players from the Garden east fence
    const stone = this.pbr.plasterWall('#e8dfd0', [2, 1], 0.82);
    this._box(0.8, 3.6, 0.8, stone, 10.2, 1.8, -31.8, { cast: true });
    this._box(0.8, 3.6, 0.8, stone, 10.2, 1.8, -26.2, { cast: true });
    this._box(0.95, 0.65, 6.4, stone, 10.2, 3.7, -29.0, { cast: true });
    const archSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 0.72),
      this.pbr.signTexture('COURTYARD PHOTO BOOTH', { bg: '#2f241d', fg: '#f6ebd5', border: '#b8893a', width: 512, height: 112 })
    );
    archSign.rotation.y = -Math.PI / 2;
    archSign.position.set(9.7, 3.7, -29.0);
    this.root.add(archSign);

    // Perimeter low stone balustrade & hedges
    this._box(18.4, 1.35, 0.45, stone, 19.2, 0.68, -42.2);
    this._box(0.45, 1.35, 26.4, stone, 28.2, 0.68, -29.0);
    this._box(18.4, 1.35, 0.45, stone, 19.2, 0.68, -16.0);
    this._addCol(10.0, 28.5, -42.5, -41.8, 0, 2.5, true);
    this._addCol(27.9, 28.5, -42.5, -15.8, 0, 2.5, true);
    this._addCol(10.0, 28.5, -16.3, -15.7, 0, 2.5, true);

    // Wooden pergola overhead beams draped with bougainvillea blooms
    const timber = this.pbr.woodPlanks('#7d5638', [3, 1]);
    for (const px of [14.0, 24.5]) {
      for (const pz of [-35.0, -23.0]) {
        this._box(0.32, 3.4, 0.32, timber, px, 1.7, pz, { cast: true });
      }
    }
    for (let pz = -35.0; pz <= -23.0; pz += 2.4) {
      this._box(11.4, 0.18, 0.22, timber, 19.25, 3.48, pz, { cast: true });
    }
    const bloomMat = new THREE.MeshStandardMaterial({ color: 0xc24962, roughness: 0.78 });
    for (const [bx, bz] of [[14.5, -34.6], [19.0, -34.8], [23.8, -34.5], [14.5, -23.4], [23.5, -23.2]]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), bloomMat);
      puff.position.set(bx, 3.65, bz);
      this.root.add(puff);
    }

    // Vintage Walnut Photo Booth Kiosk (x: 21.5, z: -29.0)
    const booth = new THREE.Group();
    booth.position.set(21.5, 0, -29.0);
    const walnut = this.pbr.woodPlanks('#5c3824', [2, 2]);
    const cream = this.pbr.plasterWall('#f4ece0', [1, 1], 0.7);
    const velvet = this.pbr.fabric('#a8323e');
    this._box(2.4, 2.75, 2.2, walnut, 0, 1.38, 0, { cast: true, parent: booth });
    this._box(2.55, 0.2, 2.35, cream, 0, 2.82, 0, { parent: booth });
    // Booth front opening recessed panel + velvet curtain facing west (-X)
    this._box(0.08, 2.2, 1.3, velvet, -1.21, 1.15, 0.28, { parent: booth });
    // Brass lens ring + sign
    const pSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.48),
      this.pbr.signTexture('PHOTO BOOTH', { bg: '#a8323e', fg: '#fff8ec', border: '#e3bd6d', width: 384, height: 96 })
    );
    pSign.rotation.y = -Math.PI / 2;
    pSign.position.set(-1.26, 2.48, 0);
    booth.add(pSign);
    // Wooden stool outside curtain
    const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.08, 16), velvet);
    stoolTop.position.set(-1.95, 0.56, 0);
    const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.54, 12), this.pbr.brass());
    stoolLeg.position.set(-1.95, 0.27, 0);
    booth.add(stoolTop, stoolLeg);
    this.root.add(booth);
    this._addCol(20.2, 22.8, -30.2, -27.8, 0, 2.8, true, 'photo_booth');

    // Courtyard planters
    this._addPottedPlant(13.2, 0, -39.0, 1.25, 0xb56b45);
    this._addPottedPlant(25.2, 0, -39.0, 1.25, 0xb56b45);
    this._addPottedPlant(13.2, 0, -19.0, 1.25, 0xb56b45);
    this._addPottedPlant(25.2, 0, -19.0, 1.25, 0xb56b45);
  }

  _buildConfetti() {
    const count = 90;
    const geo = new THREE.PlaneGeometry(0.18, 0.1);
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.72, metalness: 0.05 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const palette = [0xa8323e, 0xd4a359, 0x4e7a5b, 0x5c9bd1, 0xfaf4e8, 0xe89ca8];
    const data = [];
    for (let i = 0; i < count; i++) {
      this._tmpColor.setHex(palette[i % palette.length]);
      mesh.setColorAt(i, this._tmpColor);
      data.push({
        x: (Math.random() - 0.5) * 14,
        y: 12.2 + Math.random() * 5.2,
        z: (Math.random() - 0.5) * 10 - 1.5,
        vy: 0.8 + Math.random() * 1.1,
        spin: 1.5 + Math.random() * 3.0,
        phase: Math.random() * Math.PI * 2,
      });
    }
    mesh.instanceColor.needsUpdate = true;
    mesh.visible = false;
    mesh.frustumCulled = false;
    this.root.add(mesh);
    this.animated.confettiMesh = mesh;
    this.animated.confettiData = data;
  }

  _buildCitySkyline() {
    // Clean sunlit daylight horizon towers (zero emissive glow)
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c9d4de'; ctx.fillRect(0, 0, 128, 256);
    for (let y = 12; y < 240; y += 18) {
      for (let x = 10; x < 118; x += 18) {
        if ((x * 7 + y * 13) % 5 > 1) {
          ctx.fillStyle = (x + y) % 3 === 0 ? 'rgba(130,165,196,0.68)' : 'rgba(162,190,214,0.52)';
          ctx.fillRect(x, y, 8, 10);
        }
      }
    }
    const winTex = new THREE.CanvasTexture(c);
    winTex.colorSpace = THREE.SRGBColorSpace;
    this.pbr.textures.push(winTex);
    const towerMat = new THREE.MeshStandardMaterial({
      map: winTex, roughness: 0.9,
    });
    const ringCount = 22;
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      const dist = 162 + (i % 3) * 20;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist + 20;
      if (Math.abs(tx) < 62 && tz > 70 && tz < 145) continue;
      const th = 22 + (i % 5) * 10;
      const tw = 11 + (i % 3) * 5;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), towerMat);
      mesh.position.set(tx, th * 0.5 - 1, tz);
      this.root.add(mesh);
    }
  }

  _buildRainParticles() {
    const count = this.isSoftwareGl ? 320 : 950;
    const pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 76;
      const y = Math.random() * 20;
      const z = -44 + Math.random() * 94;
      pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x + 0.08; pos[i * 6 + 4] = y - 0.85; pos[i * 6 + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xaec8df, transparent: true, opacity: 0.42 });
    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    this.root.add(lines);
    this.animated.rainMesh = lines;
    this.animated.rainPositions = pos;
    this.animated.rainCount = count;
  }

  _buildCluePropsAndMarkers() {
    this._addClueMarker('delivery_receipt', 2.2, 1.15, 6.52);
    this._addClueMarker('jaiuu_note_lobby', -5.2, 0.72, 10.2);
    this._addClueMarker('bakery_van', -13.6, 0.65, 25.0);
    this._addClueMarker('frosting_smear', -22.2, 1.02, 8.2);
    this._addClueMarker('broken_seal', -25.8, 0.98, 12.6);
    this._addClueMarker('fridge_alarm_log', -25.9, 1.9, 3.15);
    this._addClueMarker('cctv_log', -10.5, 1.35, -3.2);
    this._addClueMarker('jaiuu_note_corridor', -19.2, 1.25, -14.2);
    this._addClueMarker('silver_key', -18.8, 1.05, -31.8);
    this._addClueMarker('prep_timeline', 24.5, 6.2, -24.5);
  }

  /** Ground & multi-elevation stair height solver. */
  getGroundHeightAt(x, z, curY = 0) {
    // 1. Lobby -> Upper Landing Stair (x: 10.6..14.0, z: 11.0 -> -1.0)
    if (x >= 10.6 && x <= 14.0 && z >= -1.2 && z <= 11.2 && curY < 7.2) {
      const t = THREE.MathUtils.clamp((11.0 - z) / 12.0, 0, 1);
      return t * 5.2;
    }
    // 2. Upper Landing -> Rooftop Stair (x: 14.0 -> 5.0, z: -9.6..-6.4)
    if (x >= 4.8 && x <= 14.2 && z >= -9.8 && z <= -6.2 && curY >= 3.2) {
      const t = THREE.MathUtils.clamp((14.0 - x) / 9.0, 0, 1);
      return 5.2 + t * 4.6;
    }
    // 3. Rooftop deck (y = 9.8)
    if (x >= -14.2 && x <= 14.2 && z >= -14.2 && z <= 14.2 && curY >= 7.6) {
      return 9.8;
    }
    // 4. Upper Landing & Event-Prep Room (y = 5.2)
    if (
      curY >= 3.0 &&
      ((x >= 10.0 && x <= 26.2 && z >= -12.2 && z <= 8.2) ||
        (x >= 14.0 && x <= 32.2 && z >= -26.2 && z <= -11.8))
    ) {
      return 5.2;
    }
    if (this.interCityTransit) {
      const overpassY = this.interCityTransit.getSurfaceHeight(x, z);
      if (overpassY > 0.02) return overpassY;
    }
    if (this.sectors) {
      const bridgeY = this.sectors.getBridgeHeightAt(x, z);
      if (bridgeY > 0) return bridgeY;
    }
    return 0.0;
  }

  /** Determine current active room zone from world position across all three connected cities. */
  getZoneAt(x, y, z) {
    if (y >= 8.2) return 'rooftop';
    if (y >= 3.5 && x >= 10 && x <= 34 && z >= -28 && z <= 10) return 'prep_room';
    // City 3: Little Tokyo (west of Grand Prix & Marigold)
    if (x <= -135) {
      if (z <= -64 && x >= -246 && x <= -178) return 'tokyo_shrine';
      if (z >= 44 && x >= -256 && x <= -170) return 'tokyo_yatai';
      if (z >= -52 && z <= 8 && x >= -252 && x <= -170) return 'tokyo_sento';
      return 'little_tokyo';
    }
    // City 2: Nusantara Heritage City (gridded city north of Grand Prix)
    if (z <= -94 && x >= -114 && x <= 116) {
      if (x >= -28 && x <= 50 && z <= -154 && z >= -202) return 'nusantara_alun';
      if (x >= 56 && z <= -154 && z >= -202) return 'nusantara_market';
      if (x >= 56 && z > -154 && z <= -100) return 'nusantara_transit';
      return 'nusantara';
    }
    // East Marigold Grand Railway Station
    if (x >= 126) return 'station';
    // Marigold Grand Prix outer perimeter circuit (outside city core, below bridge deck!)
    if (
      y < 2.2 &&
      this.grandPrix &&
      (z >= 82 || z <= -40 || x <= -80 || x >= 82) &&
      this.grandPrix.isOnTrackArea(x, z)
    ) {
      return 'grand_prix';
    }
    // Explorable new shop interiors inside West Artisan Quarter & East Canal District
    if (x >= -54 && x <= -43 && z >= 42 && z <= 51) return 'toy_shop';
    if (x >= -68 && x <= -57 && z >= 42 && z <= 51) return 'music_shop';
    if (x >= 42 && x <= 52 && z >= 42 && z <= 50) return 'gelato_shop';
    // Jaiuu & Co. Armory & Balloon Target Gallery (NW Courtyard)
    if (x < -34.0 && x > -70.0 && z < 12.0 && z > -24.0) return 'armory';
    // South Festival Carousel Square & Avenue
    if (z >= 54.0) return 'grand_square';
    // West Windmill & Artisan Quarter
    if (x < -36.0 && z >= 12.0 && z <= 54.0) return 'artisan_quarter';
    // East Canal Promenade & Bridge District
    if (x >= 38.0 && z >= 12.0 && z <= 54.0) return 'canal_district';
    // North-East Vineyard & Rose Gazebo Park
    if (x >= 36.0 && z < 12.0) return 'vineyard_park';
    // Explorable south-side European townhouse shops (z >= 44)
    if (z >= 44.0) {
      if (x >= -24 && x < -11.5) return 'bookshop';
      if (x >= -11.5 && x < 1.5) return 'florist';
      if (x >= 1.5 && x < 14.5) return 'cafe';
      if (x >= 14.5 && x < 27.5) return 'tailor';
      return 'street';
    }
    // Explorable north-east European shops (z: 10.2..18.0)
    if (z >= 10.0 && z < 18.0) {
      if (x >= 14.8 && x < 25.8) return 'curiosity_shop';
      if (x >= 26.5 && x <= 38.2) return 'guildhall';
    }
    if (x < -14.0 && z >= 16.0 && z < 24.5) return 'bakery_alley';
    if (z >= 18.0) return 'street';
    if (z < -16.0 && x >= 10.0) return 'courtyard';
    if (z < -16.0) return 'garden';
    if (z < -2.0) return 'corridor';
    if (x < -14.0) return 'kitchen';
    return 'lobby';
  }

  setDoorOpen(doorId, open, angle = -1.45) {
    const d = this.doors.get(doorId);
    if (!d) return;
    d.isOpen = open;
    d.targetAngle = open ? angle : 0;
  }

  syncClueMarkers(inspectedIds, activeChapter, hasKey) {
    this.animated.clueMarkers.forEach(({ group }, id) => {
      if (inspectedIds.has(id)) {
        group.visible = false;
      } else if (id === 'silver_key') {
        group.visible = !hasKey && (activeChapter === 'ch3' || activeChapter === 'ch4' || activeChapter === 'explore');
      } else {
        group.visible = true;
      }
    });
    if (this.animated.silverKeyMesh) {
      this.animated.silverKeyMesh.visible = !hasKey;
    }
  }

  setQualityPreset(preset) {
    if (this.animated.rainMesh) {
      this.animated.rainMesh.geometry.setDrawRange(0, preset === 'balanced' ? Math.floor(this.animated.rainCount * 0.45) * 2 : this.animated.rainCount * 2);
    }
  }

  update(dt, t, rainLevel = 0, candlesLit = true, confettiActive = false, farFromVillage = false) {
    void rainLevel;
    // Animate swinging doors smoothly
    if (!farFromVillage) {
      this.doors.forEach((d) => {
        d.curAngle = THREE.MathUtils.damp(d.curAngle, d.targetAngle, 5.5, dt);
        d.hinge.rotation.y = d.curAngle;
      });
      // Living-world lobby clock hands
      if (this.animated.clockMin && this.animated.clockHr) {
        this.animated.clockMin.rotation.z = -t * 0.25;
        this.animated.clockHr.rotation.z = -0.8 - t * 0.02;
      }
      // Spinning kitchen ceiling fan
      if (this.animated.kitchenFan) {
        this.animated.kitchenFan.rotation.y = t * 2.6;
      }
      // Gentle morning breeze on Bakery Alley awning
      if (this.animated.alleyAwning) {
        this.animated.alleyAwning.rotation.x = Math.sin(t * 1.6) * 0.025;
      }
      // Animated European town lane hanging signs, banners & clocktower
      if (this.lane) {
        this.lane.update(t);
      }
      // Animated expanded town sectors (windmill sails, canal boats, birthday carousel & festival bunting)
      if (this.sectors) {
        this.sectors.update(t);
      }
      if (this.life) {
        this.life.update(dt, t);
      }
    }
    if (this.grandPrix) {
      this.grandPrix.update(dt, t, Boolean(this.gpConfetti));
    }
    if (this.armory) {
      this.armory.update(dt, t);
    }
    // Candle flames flicker
    this.animated.candleFlames.forEach((f, idx) => {
      f.visible = candlesLit;
      if (candlesLit) {
        const s = 0.9 + Math.sin(t * 14 + idx * 1.7) * 0.14;
        f.scale.set(1, s, 1);
      }
    });
    // Crisp daytime paper confetti on rooftop finale
    if (this.animated.confettiMesh && this.animated.confettiData) {
      this.animated.confettiMesh.visible = confettiActive;
      if (confettiActive) {
        this.animated.confettiData.forEach((p, i) => {
          p.y -= p.vy * dt;
          if (p.y < 10.0) p.y = 16.5 + Math.random() * 1.5;
          this._dummy.position.set(p.x + Math.sin(t * 1.8 + p.phase) * 0.35, p.y, p.z);
          this._dummy.rotation.set(t * p.spin, p.phase + t * 1.2, t * 0.8);
          this._dummy.scale.setScalar(1);
          this._dummy.updateMatrix();
          this.animated.confettiMesh.setMatrixAt(i, this._dummy.matrix);
        });
        this.animated.confettiMesh.instanceMatrix.needsUpdate = true;
      }
    }
  }

  dispose() {
    this.legacyTex.dispose();
    this.root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose?.());
      }
    });
  }
}
