import * as THREE from 'three';
import { createNPCRig } from '../scenes/Characters.js';
import { GOLDEN_STAMPS } from './storyData.js';

/**
 * Brings the entire sunlit European town to life with zero fog and zero glow:
 *  - 6 friendly Shopkeepers inside Toy Shop, Music House, Gelato Bar, Café Rouge, Bookshop, and Florist
 *  - 5 strolling townsfolk walking scenic loops across the Windmill, Bridge, Canal Quays, and Festival Square
 *  - 2 white Swans + 2 Ducklings gliding along the turquoise canal with subtle ripple rings
 *  - Fluttering daytime Butterflies in the Vineyard & Rose Gazebo Park
 *  - Gracefully circling white Doves around the Village Fountain & Windmill
 *  - Matte drifting puffy daytime Clouds across the clear blue sky dome
 *  - 4 physical Golden Birthday Postcard Stamp stands (1 in each new district)
 */
export class TownLifeBuilder {
  constructor(venue) {
    this.v = venue;
    this.root = venue.root;
    this.pbr = venue.pbr;
    this.shopkeepers = [];
    this.walkers = [];
    this.swans = [];
    this.butterflies = [];
    this.doves = [];
    this.clouds = [];
    this.stampMeshes = new Map(); // stampId -> { group, seal }
  }

  build() {
    this._buildShopkeepers();
    this._buildStrollingVillagers();
    this._buildCanalSwans();
    this._buildButterflies();
    this._buildDoves();
    this._buildDaytimeClouds();
    this._buildGoldenStampStands();
  }

  _buildShopkeepers() {
    const specs = [
      // Inside Schwarzwald Toy Shop (x: -54..-43, z: 42..51)
      { name: 'Hans', tint: '#5a3470', hair: 0x5c3a24, skin: 0xe3b18d, isFemale: false, x: -48.5, z: 48.9, yaw: Math.PI },
      // Inside Gilded Violin & Music House (x: -68..-57, z: 42..51)
      { name: 'Elena', tint: '#2e5948', hair: 0x2a1a14, skin: 0xe5b798, isFemale: true, x: -61.0, z: 48.5, yaw: Math.PI },
      // Inside Harbor Gelato & Espresso (x: 42..52, z: 42..50)
      { name: 'Marco', tint: '#1e6e68', hair: 0x1d1612, skin: 0xdca580, isFemale: false, x: 47.0, z: 48.6, yaw: Math.PI },
      // Inside Café Rouge (x: 2..14, z: 44..54)
      { name: 'Amélie', tint: '#a8293b', hair: 0x3b2116, skin: 0xe8bfa0, isFemale: true, x: 8.0, z: 51.4, yaw: Math.PI },
      // Inside Clara Books (x: -24..-12, z: 44..54)
      { name: 'Clara', tint: '#2859a8', hair: 0x6b4c32, skin: 0xe4b898, isFemale: true, x: -18.0, z: 51.4, yaw: Math.PI },
      // Inside Fern & Stem Florist (x: -11..1, z: 44..54)
      { name: 'Nora', tint: '#36825b', hair: 0x4c2e1c, skin: 0xe2b18e, isFemale: true, x: -5.0, z: 51.2, yaw: Math.PI },
    ];
    specs.forEach((s, idx) => {
      const rig = createNPCRig({
        tint: s.tint,
        hairColor: s.hair,
        skinColor: s.skin,
        isFemale: s.isFemale,
      });
      rig.root.scale.setScalar(0.60 + (idx % 3) * 0.015);
      rig.root.position.set(s.x, 0, s.z);
      rig.root.rotation.y = s.yaw;
      this.root.add(rig.root);
      this.shopkeepers.push({ rig, phase: idx * 1.1 });
    });
  }

  _buildStrollingVillagers() {
    const routes = [
      // West Windmill Plaza loop
      { tint: '#d97a4a', hair: 0x261a14, skin: 0xdba682, isFemale: true, pts: [[-45, 29], [-63, 29], [-63, 33], [-45, 33]], speed: 1.35 },
      // Arched Canal Bridge crossing back and forth!
      { tint: '#28669c', hair: 0x1a1412, skin: 0xe0b290, isFemale: false, pts: [[47, 29.8], [67.8, 29.8], [67.8, 31.2], [47, 31.2]], speed: 1.28, bridge: true },
      // East Bank Rowhouse stroll
      { tint: '#c44b78', hair: 0x3a2418, skin: 0xe6bca0, isFemale: true, pts: [[67.6, 16.5], [67.6, 44.5]], speed: 1.18 },
      // Festival Carousel Square circle loop
      { tint: '#d99b26', hair: 0x221712, skin: 0xd8a07c, isFemale: false, pts: [[-12, 60.5], [4, 60.5], [4, 72.5], [-12, 72.5]], speed: 1.42 },
      // Marigold Lane sidewalk stroll
      { tint: '#4f7a9e', hair: 0x452c1b, skin: 0xe4b898, isFemale: true, pts: [[-14, 38.2], [18, 38.2]], speed: 1.22 },
      // Animated pedestrians crossing all 4 sides of the Grand Prix open gates!
      { tint: '#b84238', hair: 0x1d1411, skin: 0xdca580, isFemale: true, pts: [[-4, 83], [-4, 111]], speed: 1.4 },
      { tint: '#2d6e58', hair: 0x17120f, skin: 0xc28660, isFemale: false, pts: [[8, -42], [8, -68]], speed: 1.38 },
      { tint: '#d48a28', hair: 0x261a14, skin: 0xe3b18d, isFemale: true, pts: [[-82, 30], [-111, 30]], speed: 1.35 },
      { tint: '#385d8c', hair: 0x1f1916, skin: 0xdba682, isFemale: false, pts: [[92, 30], [119, 30]], speed: 1.42 },
    ];
    routes.forEach((r, idx) => {
      const rig = createNPCRig({
        tint: r.tint,
        hairColor: r.hair,
        skinColor: r.skin,
        isFemale: r.isFemale,
      });
      rig.root.scale.setScalar(r.isFemale ? 0.60 + (idx % 2) * 0.015 : 0.625 + (idx % 2) * 0.015);
      rig.root.position.set(r.pts[0][0], 0, r.pts[0][1]);
      this.root.add(rig.root);
      this.walkers.push({
        rig,
        pts: r.pts,
        idx: 0,
        nextIdx: 1 % r.pts.length,
        tSeg: (idx * 0.23) % 1,
        speed: r.speed,
        bridge: Boolean(r.bridge),
        phase: idx * 1.4,
      });
    });
  }

  _buildCanalSwans() {
    const white = new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 0.55 });
    const yellow = new THREE.MeshStandardMaterial({ color: 0xf5cf58, roughness: 0.62 });
    const beak = new THREE.MeshStandardMaterial({ color: 0xe87a2e, roughness: 0.5 });
    const rippleMat = new THREE.MeshBasicMaterial({ color: 0xe8f8fc, transparent: true, opacity: 0.35, depthWrite: false });

    const makeSwan = (scale = 1.0, isDuckling = false) => {
      const g = new THREE.Group();
      const mat = isDuckling ? yellow : white;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.32 * scale, 10, 8), mat);
      body.scale.set(0.85, 0.68, 1.35);
      body.castShadow = true;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065 * scale, 0.085 * scale, (isDuckling ? 0.22 : 0.48) * scale, 8), mat);
      neck.position.set(0, (isDuckling ? 0.16 : 0.3) * scale, 0.32 * scale);
      neck.rotation.x = 0.25;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 8, 8), mat);
      head.position.set(0, (isDuckling ? 0.28 : 0.54) * scale, 0.38 * scale);
      const bill = new THREE.Mesh(new THREE.ConeGeometry(0.045 * scale, 0.14 * scale, 6), beak);
      bill.rotation.x = Math.PI / 2;
      bill.position.set(0, (isDuckling ? 0.27 : 0.52) * scale, 0.48 * scale);
      const ripple = new THREE.Mesh(new THREE.RingGeometry(0.35 * scale, 0.48 * scale, 16), rippleMat);
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.y = -0.04;
      g.add(body, neck, head, bill, ripple);
      return g;
    };

    const specs = [
      { cx: 60.0, cz: 10.0, rx: 2.2, rz: 4.5, spd: 0.38, ph: 0, sc: 0.84, duck: false },
      { cx: 60.2, cz: 46.0, rx: 2.4, rz: 5.5, spd: -0.32, ph: 1.8, sc: 0.80, duck: false },
      { cx: 59.4, cz: 46.8, rx: 2.4, rz: 5.5, spd: -0.32, ph: 2.05, sc: 0.42, duck: true },
      { cx: 60.6, cz: 47.4, rx: 2.4, rz: 5.5, spd: -0.32, ph: 2.28, sc: 0.38, duck: true },
    ];
    specs.forEach((s) => {
      const mesh = makeSwan(s.sc, s.duck);
      mesh.position.set(s.cx, 0.06, s.cz);
      this.root.add(mesh);
      this.swans.push({ mesh, ...s });
    });
  }

  _buildButterflies() {
    const cols = [0xf5be38, 0xf27d9e, 0x8cbce6, 0xfff8ec];
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.6, side: THREE.DoubleSide });
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), mat);
      lw.position.x = -0.08;
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), mat);
      rw.position.x = 0.08;
      g.scale.setScalar(0.36);
      g.add(lw, rw);
      const isGarden = i >= 8;
      const cx = isGarden ? -12 + (i % 4) * 4.5 : 42.5 + (i % 4) * 2.8;
      const cz = isGarden ? -28 + Math.sin(i) * 4.5 : -6 + Math.floor(i / 2) * 3.5;
      g.position.set(cx, 1.4 + (i % 3) * 0.45, cz);
      this.root.add(g);
      this.butterflies.push({ g, lw, rw, cx, cz, baseY: 1.4 + (i % 3) * 0.45, ph: i * 0.9, r: 1.4 + (i % 3) * 0.6 });
    }
  }

  _buildDoves() {
    const white = new THREE.MeshStandardMaterial({ color: 0xf9f7f2, roughness: 0.55, side: THREE.DoubleSide });
    const flocks = [
      { cx: 29.0, cz: 30.0, y: 8.5, r: 5.5, spd: 0.46, ph: 0 },
      { cx: 29.0, cz: 30.0, y: 9.2, r: 6.2, spd: 0.44, ph: 2.1 },
      { cx: -60.0, cz: 19.5, y: 15.2, r: 7.4, spd: -0.35, ph: 0.8 },
      { cx: -60.0, cz: 19.5, y: 16.0, r: 8.1, spd: -0.33, ph: 3.6 },
      { cx: -4.0, cz: 66.5, y: 10.6, r: 8.4, spd: 0.36, ph: 1.4 },
    ];
    flocks.forEach((f) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), white);
      body.rotation.x = Math.PI / 2;
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.2), white);
      lw.position.x = -0.26;
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.2), white);
      rw.position.x = 0.26;
      g.scale.setScalar(0.50);
      g.add(body, lw, rw);
      this.root.add(g);
      this.doves.push({ g, lw, rw, ...f });
    });
  }

  _buildDaytimeClouds() {
    // Crisp matte sunlit clouds drifting leisurely high above the village (zero glow/fog!)
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xfafcff, roughness: 0.96, metalness: 0.0 });
    const cloudSpots = [
      [-68, 42, -32, 1.4], [-18, 46, -45, 1.7], [46, 44, -28, 1.5],
      [-55, 48, 38, 1.2], [18, 50, 52, 1.6], [76, 45, 22, 1.3],
      [-32, 44, 82, 1.4], [52, 46, 72, 1.5], [0, 52, 8, 1.35],
    ];
    cloudSpots.forEach(([x, y, z, sc], idx) => {
      const g = new THREE.Group();
      const puffs = [[0, 0, 0, 3.8], [-3.2, -0.5, 0.6, 2.7], [3.3, -0.4, -0.4, 2.9], [1.2, 1.1, 0.2, 2.5], [-1.3, 0.8, -0.5, 2.3]];
      puffs.forEach(([px, py, pz, r]) => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
        p.scale.y = 0.62;
        p.position.set(px, py, pz);
        g.add(p);
      });
      g.position.set(x, y, z);
      g.scale.setScalar(sc);
      this.root.add(g);
      this.clouds.push({ g, baseX: x, spd: 0.65 + (idx % 3) * 0.25 });
    });
  }

  _buildGoldenStampStands() {
    // 4 ornate brass & ivory postcard stamp pedestals across all 4 expanded town sectors
    const brass = this.pbr.brass();
    const stone = this.pbr.dressedStone('#ded3bf', [1, 1]);
    const waxMat = new THREE.MeshStandardMaterial({ color: 0xc42d3e, roughness: 0.42 });

    GOLDEN_STAMPS.forEach((s) => {
      const g = new THREE.Group();
      const baseY = s.id === 'stamp_canal' ? 1.0 : s.id === 'stamp_gazebo' ? 0.42 : 0.0;
      g.position.set(s.x, baseY, s.z);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.05, 8), stone);
      post.position.y = 0.52; post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.44), brass);
      cap.position.y = 1.08;
      // Angled cream postcard with crimson wax seal
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.03, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.72 })
      );
      card.position.set(0, 1.15, 0); card.rotation.x = 0.22;
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.035, 14), waxMat);
      seal.position.set(0, 1.18, 0.04); seal.rotation.x = 0.22;
      // Floating mini brass diamond crest slowly bobbing slightly above card (matte metallic, zero glow)
      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), brass);
      badge.position.set(0, 1.48, 0);

      g.add(post, cap, card, seal, badge);
      this.root.add(g);
      this.stampMeshes.set(s.id, { group: g, badge, seal });
      if (this.v?.colliders) {
        this.v.colliders.push({
          x0: s.x - 0.34,
          x1: s.x + 0.34,
          z0: s.z - 0.34,
          z1: s.z + 0.34,
          y0: baseY,
          y1: baseY + 1.25,
          blockCam: false,
          tag: `stamp_${s.id}`,
        });
      }
    });
  }

  syncCollectedStamps(collectedIds = []) {
    const set = new Set(collectedIds);
    this.stampMeshes.forEach(({ badge, seal }, id) => {
      const done = set.has(id);
      badge.visible = !done;
      seal.material.color.setHex(done ? 0x2e7a52 : 0xc42d3e);
    });
  }

  update(dt, t) {
    // Subtle friendly idle animations for shopkeepers
    this.shopkeepers.forEach(({ rig, phase }) => {
      rig.animate(t + phase, false, false, false);
    });

    // Strolling townsfolk smoothly looping across all 4 town districts
    this.walkers.forEach((w) => {
      const a = w.pts[w.idx];
      const b = w.pts[w.nextIdx];
      const segLen = Math.max(0.1, Math.hypot(b[0] - a[0], b[1] - a[1]));
      w.tSeg += (w.speed * dt) / segLen;
      if (w.tSeg >= 1) {
        w.tSeg = 0;
        w.idx = w.nextIdx;
        w.nextIdx = (w.nextIdx + 1) % w.pts.length;
      }
      const p0 = w.pts[w.idx];
      const p1 = w.pts[w.nextIdx];
      const x = THREE.MathUtils.lerp(p0[0], p1[0], w.tSeg);
      const z = THREE.MathUtils.lerp(p0[1], p1[1], w.tSeg);
      let y = 0;
      if (w.bridge && this.v.sectors) {
        y = this.v.sectors.getBridgeHeightAt(x, z);
      }
      w.rig.root.position.set(x, y, z);
      w.rig.root.rotation.y = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
      // Gentle walking bounce so villagers visibly stroll
      w.rig.root.position.y += Math.abs(Math.sin(t * 5.2 + w.phase)) * 0.045;
      w.rig.animate(t + w.phase, false, false, false);
    });

    // Swans & ducklings gliding smoothly on turquoise canal
    this.swans.forEach((s) => {
      const ang = t * s.spd + s.ph;
      const x = s.cx + Math.cos(ang) * s.rx;
      const z = s.cz + Math.sin(ang) * s.rz;
      const dx = -Math.sin(ang) * s.rx * s.spd;
      const dz = Math.cos(ang) * s.rz * s.spd;
      s.mesh.position.set(x, 0.06 + Math.sin(t * 2.2 + s.ph) * 0.02, z);
      s.mesh.rotation.y = Math.atan2(dx, dz);
    });

    // Butterflies fluttering above Vineyard rose beds & Hotel garden
    this.butterflies.forEach((b) => {
      const a = t * 1.1 + b.ph;
      b.g.position.set(
        b.cx + Math.cos(a) * b.r,
        b.baseY + Math.sin(t * 3.1 + b.ph) * 0.25,
        b.cz + Math.sin(a * 0.8) * b.r
      );
      b.g.rotation.y = -a;
      const flap = Math.sin(t * 18 + b.ph) * 0.85;
      b.lw.rotation.y = flap;
      b.rw.rotation.y = -flap;
    });

    // Doves gracefully gliding overhead
    this.doves.forEach((d) => {
      const a = t * d.spd + d.ph;
      d.g.position.set(
        d.cx + Math.cos(a) * d.r,
        d.y + Math.sin(t * 1.5 + d.ph) * 0.35,
        d.cz + Math.sin(a) * d.r
      );
      d.g.rotation.y = Math.atan2(-Math.sin(a) * d.spd, Math.cos(a) * d.spd);
      const flap = Math.sin(t * 11 + d.ph) * 0.55;
      d.lw.rotation.z = flap;
      d.rw.rotation.z = -flap;
    });

    // Slow drifting daytime sky clouds wrapping smoothly across horizon
    this.clouds.forEach((c) => {
      let nx = c.g.position.x + c.spd * dt;
      if (nx > 115) nx = -115;
      c.g.position.x = nx;
    });

    // Gentle spin on uncollected Golden Birthday Stamp crests
    this.stampMeshes.forEach(({ badge }, idx) => {
      if (badge.visible) {
        badge.rotation.y = t * 1.5;
        badge.position.y = 1.48 + Math.sin(t * 2.4 + String(idx).length) * 0.05;
      }
    });
  }
}
