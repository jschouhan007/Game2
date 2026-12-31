import * as THREE from 'three';

/**
 * INTER-CITY TRANSIT, OVERPASS BRIDGES & DEDICATED OUTER TRAM LOOP
 *
 * All three cities sit on one continuous open landmass linked by:
 *  1. North Nusantara Overpass Bridge (City 1 ↔ City 2, x=45, spans GP north straight & tram loop at y=6.4m!)
 *  2. Sakura Crossing Red-Steel Bridge (City 1 ↔ City 3, z=30, spans GP west straight & tram loop at y=6.4m!)
 *  3. Friendship Highway (City 2 ↔ City 3, ground level z=-112, completely clear of GP)
 *  4. Dedicated Outer Perimeter Commuter Tram Loop (ZERO intersections with ANY building or canal!):
 *       South leg: z = 119 (south of Grand Prix Grandstand z=113)
 *       West leg:  x = -124 (open parkway between Little Tokyo x=-136 & GP west rail x=-112)
 *       North leg: z = -74 (open parkway between GP north rail z=-64 & Nusantara z=-95)
 *       East leg:  x = 122.5 (open corridor between GP east rail x=116 & Space Station x=130)
 *
 * Built with crushed-stone ballast bed, timber sleepers, dual steel rails,
 * overhead catenary masts/wires, alternating flashing rail-crossing signals,
 * and 3 outer ticketed station platforms with paved city approach paths.
 */

export const TRAM_STOPS = [
  {
    id: 'jeetu',
    name: "Jeetu's World South Station",
    city: "Jeetu's World",
    x: 0,
    z: 119,
    t: 0.0,
    yaw: -Math.PI / 2,
    exit: { x: 0, y: 0, z: 114.2 },
    platX: 0,
    platZ: 123.4,
    platRot: 0,
  },
  {
    id: 'tokyo',
    name: 'Little Tokyo East Station',
    city: 'Little Tokyo',
    x: -124,
    z: 12,
    t: 0.25,
    yaw: Math.PI,
    exit: { x: -129.0, y: 0, z: 12 },
    platX: -128.4,
    platZ: 12,
    platRot: Math.PI / 2,
  },
  {
    id: 'jaiuu',
    name: "Jaiuu's World South Station",
    city: "Jaiuu's World",
    x: 8,
    z: -74,
    t: 0.56,
    yaw: Math.PI / 2,
    exit: { x: 8, y: 0, z: -79.2 },
    platX: 8,
    platZ: -78.4,
    platRot: 0,
  },
];

export class InterCityTransitBuilder {
  constructor(venue, scene) {
    this.v = venue;
    this.scene = scene || venue.scene;
    this.root = venue.root;

    this.group = new THREE.Group();
    this.group.name = 'InterCityTransit';
    this.root.add(this.group);

    // Bridge height spans widened so BOTH bridges hold full 6.4m clearance right over the outer tram rails!
    this.bridges = [
      // Bridge A: North Nusantara Overpass (runs along Z at x = 45, clears GP back straight z=-56 AND tram z=-74!)
      {
        id: 'north_overpass',
        axis: 'z',
        centerCross: 45,
        halfWidth: 5.8,
        sStart: -102,
        sDeck0: -78,
        sDeck1: -40,
        sEnd: -16,
        deckY: 6.4,
      },
      // Bridge B: Sakura Crossing Red-Steel Overpass (runs along X at z = 30, clears GP west x=-104 AND tram x=-124!)
      {
        id: 'sakura_bridge',
        axis: 'x',
        centerCross: 30,
        halfWidth: 5.8,
        sStart: -152,
        sDeck0: -128,
        sDeck1: -88,
        sEnd: -68,
        deckY: 6.4,
      },
    ];

    this.tramSpline = null;
    this.tramGroup = new THREE.Group();
    this.tramGroup.name = 'InterCityTram';
    this.group.add(this.tramGroup);
    this.tramProgress = 0.0;
    this.tramStopTimer = 3.5;
    this.tramCurrentStopIdx = 0;
    this.tramNextStopIdx = 1;
    this.tramSpeed = 0;
    this.tramPos = new THREE.Vector3(0, 0, 119);
    this.tramYaw = -Math.PI / 2;
    this.tramStopNorms = [0, 0.25, 0.56];
    this.railSignals = [];
    this.expressCars = [];
    this._time = 0;

    this._buildBridges();
    this._buildSakuraNusantaraConnector();
    this._buildWayfindingSigns();
    this._buildOuterTramStations();
    this._buildOuterTramCorridor();
    this._buildRailCrossingSignals();
    this._buildExpressTrain();
  }

  /** Smooth cosine ramp height curve for a bridge span */
  _sampleBridgeHeight(b, s) {
    if (s <= b.sStart || s >= b.sEnd) return null;
    if (s >= b.sDeck0 && s <= b.sDeck1) return b.deckY;
    if (s < b.sDeck0) {
      const u = (s - b.sStart) / Math.max(0.01, b.sDeck0 - b.sStart);
      return b.deckY * (0.5 - 0.5 * Math.cos(Math.PI * u));
    }
    const u = (b.sEnd - s) / Math.max(0.01, b.sEnd - b.sDeck1);
    return b.deckY * (0.5 - 0.5 * Math.cos(Math.PI * u));
  }

  /** Returns elevated road deck Y when player/vehicle is on a bridge ramp or span, else 0. */
  getSurfaceHeight(x, z) {
    let y = 0;
    for (const b of this.bridges) {
      const cross = b.axis === 'z' ? Math.abs(x - b.centerCross) : Math.abs(z - b.centerCross);
      if (cross > b.halfWidth) continue;
      const s = b.axis === 'z' ? z : x;
      const hy = this._sampleBridgeHeight(b, s);
      if (hy !== null && hy > y) y = hy;
    }
    return y;
  }

  /** True when the position is elevated enough to safely clear ground-level Grand Prix rails & tram loop. */
  isOnElevatedBridge(x, z) {
    return this.getSurfaceHeight(x, z) > 0.65;
  }

  /** True when on a bridge ramp/deck where camera & vehicle pitch should track the bridge slope smoothly. */
  getBridgeSlopeSample(x, z, yaw, step = 1.8) {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const y0 = this.getSurfaceHeight(x, z);
    const yAhead = this.getSurfaceHeight(x + fx * step, z + fz * step);
    const yBack = this.getSurfaceHeight(x - fx * step, z - fz * step);
    return { y0, yAhead, yBack, pitch: -Math.atan2(yAhead - yBack, step * 2) };
  }

  _makeSignTexture(title, line2, bg = '#1e2c3a', accent = '#d9a441') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 148;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 148);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 136);
    ctx.fillStyle = '#faf6ec';
    ctx.font = 'bold 36px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 64);
    ctx.fillStyle = '#f2d9a0';
    ctx.font = '600 21px sans-serif';
    ctx.fillText(line2, 256, 112);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52 });
  }

  _makeBallastTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#736d65';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const shade = 82 + Math.floor(Math.random() * 68);
      const warm = Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${shade + warm},${shade + warm - 3},${shade - 6})`;
      const s = 2 + Math.random() * 3;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, s, s);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    return tex;
  }

  _buildBridgeMesh(b, { roadColor, railColor, pillarColor, archColor, label }) {
    const roadMat = new THREE.MeshStandardMaterial({ color: roadColor, roughness: 0.88, metalness: 0.05 });
    const railMat = new THREE.MeshStandardMaterial({ color: railColor, roughness: 0.42, metalness: 0.58 });
    const pillarMat = new THREE.MeshStandardMaterial({ color: pillarColor, roughness: 0.8 });
    const archMat = new THREE.MeshStandardMaterial({ color: archColor, roughness: 0.45, metalness: 0.55 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.78 });
    const segs = 38;
    const width = b.halfWidth * 2;

    for (let i = 0; i < segs; i++) {
      const s0 = THREE.MathUtils.lerp(b.sStart, b.sEnd, i / segs);
      const s1 = THREE.MathUtils.lerp(b.sStart, b.sEnd, (i + 1) / segs);
      const y0 = this._sampleBridgeHeight(b, s0) ?? 0;
      const y1 = this._sampleBridgeHeight(b, s1) ?? 0;
      const sm = (s0 + s1) * 0.5;
      const ym = (y0 + y1) * 0.5;
      const ds = s1 - s0;
      const dy = y1 - y0;
      const len = Math.hypot(ds, dy) + 0.14;
      const pitch = Math.atan2(dy, ds);

      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(b.axis === 'x' ? len : width, 0.54, b.axis === 'z' ? len : width),
        roadMat
      );
      if (b.axis === 'z') {
        deck.position.set(b.centerCross, ym - 0.23, sm);
        deck.rotation.x = -pitch;
      } else {
        deck.position.set(sm, ym - 0.23, b.centerCross);
        deck.rotation.z = pitch;
      }
      deck.receiveShadow = true;
      deck.castShadow = true;
      this.group.add(deck);

      // Center lane dash every other segment
      if (i % 2 === 0) {
        const dash = new THREE.Mesh(
          new THREE.BoxGeometry(b.axis === 'x' ? len * 0.65 : 0.24, 0.04, b.axis === 'z' ? len * 0.65 : 0.24),
          stripeMat
        );
        if (b.axis === 'z') {
          dash.position.set(b.centerCross, ym + 0.06, sm);
          dash.rotation.x = -pitch;
        } else {
          dash.position.set(sm, ym + 0.06, b.centerCross);
          dash.rotation.z = pitch;
        }
        this.group.add(dash);
      }

      // Guardrail parapets on both outer edges of the bridge + solid elevated colliders!
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(b.axis === 'x' ? len : 0.42, 1.05, b.axis === 'z' ? len : 0.42),
          railMat
        );
        if (b.axis === 'z') {
          const rx = b.centerCross + side * (b.halfWidth - 0.22);
          rail.position.set(rx, ym + 0.5, sm);
          rail.rotation.x = -pitch;
          if (this.v?.colliders && ym > 0.35) {
            this.v.colliders.push({
              x0: rx - 0.28,
              x1: rx + 0.28,
              z0: Math.min(s0, s1),
              z1: Math.max(s0, s1),
              y0: ym - 0.2,
              y1: ym + 1.4,
              blockCam: false,
              tag: `bridge_rail_${b.id}`,
            });
          }
        } else {
          const rz = b.centerCross + side * (b.halfWidth - 0.22);
          rail.position.set(sm, ym + 0.5, rz);
          rail.rotation.z = pitch;
          if (this.v?.colliders && ym > 0.35) {
            this.v.colliders.push({
              x0: Math.min(s0, s1),
              x1: Math.max(s0, s1),
              z0: rz - 0.28,
              z1: rz + 0.28,
              y0: ym - 0.2,
              y1: ym + 1.4,
              blockCam: false,
              tag: `bridge_rail_${b.id}`,
            });
          }
        }
        rail.castShadow = true;
        this.group.add(rail);
      }

      // Support piers placed strictly OUTSIDE the GP asphalt & tram corridor!
      if (i === 9 || i === 29) {
        for (const side of [-1, 1]) {
          const pierH = Math.max(0.5, ym - 0.2);
          const pier = new THREE.Mesh(new THREE.BoxGeometry(1.3, pierH, 1.3), pillarMat);
          if (b.axis === 'z') {
            pier.position.set(b.centerCross + side * (b.halfWidth - 1.05), pierH * 0.5 - 0.2, sm);
          } else {
            pier.position.set(sm, pierH * 0.5 - 0.2, b.centerCross + side * (b.halfWidth - 1.05));
          }
          pier.castShadow = true;
          this.group.add(pier);
        }
      }
    }

    // Hero structural twin arches spanning cleanly over the Grand Prix & outer tram corridor!
    const archSpan = b.sDeck1 - b.sDeck0;
    const archMid = (b.sDeck0 + b.sDeck1) * 0.5;
    for (const side of [-1, 1]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(archSpan * 0.5, 0.42, 10, 36, Math.PI),
        archMat
      );
      if (b.axis === 'z') {
        arch.position.set(b.centerCross + side * (b.halfWidth - 0.28), b.deckY, archMid);
        arch.rotation.y = Math.PI / 2;
      } else {
        arch.position.set(archMid, b.deckY, b.centerCross + side * (b.halfWidth - 0.28));
      }
      arch.castShadow = true;
      this.group.add(arch);
    }

    // Elevated overhead bridge plaque
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.5),
      this._makeSignTexture(label.title, label.sub, label.bg, label.accent)
    );
    if (b.axis === 'z') {
      plaque.position.set(b.centerCross, b.deckY + 7.2, archMid);
    } else {
      plaque.position.set(archMid, b.deckY + 7.2, b.centerCross);
      plaque.rotation.y = Math.PI / 2;
    }
    this.group.add(plaque);
    const plaqueBack = plaque.clone();
    plaqueBack.rotation.y += Math.PI;
    this.group.add(plaqueBack);
  }

  _buildBridges() {
    this._buildBridgeMesh(this.bridges[0], {
      roadColor: 0x454950,
      railColor: 0xc2933f,
      pillarColor: 0xc6b599,
      archColor: 0x9b6d2e,
      label: {
        title: "JAIUU'S WORLD BRIDGE",
        sub: "← JEETU'S WORLD · JAIUU'S WORLD →",
        bg: '#2c231a',
        accent: '#d9a441',
      },
    });

    this._buildBridgeMesh(this.bridges[1], {
      roadColor: 0x4e545c,
      railColor: 0xc8372b,
      pillarColor: 0xb7b9b5,
      archColor: 0xb92b21,
      label: {
        title: 'SAKURA CROSSING BRIDGE',
        sub: "← LITTLE TOKYO · JEETU'S WORLD →",
        bg: '#1e2c3a',
        accent: '#e05040',
      },
    });
  }

  /** Route C: Ground-level 2-lane highway connecting City 2 & City 3 with zero GP crossing! */
  _buildSakuraNusantaraConnector() {
    const asphalt = new THREE.MeshStandardMaterial({ color: 0x464c54, roughness: 0.9 });
    const walk = new THREE.MeshStandardMaterial({ color: 0xd0cac0, roughness: 0.88 });
    const stripe = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.8 });
    const grass = new THREE.MeshStandardMaterial({ color: 0x769f61, roughness: 0.95 });

    const park = new THREE.Mesh(new THREE.BoxGeometry(36, 0.1, 44), grass);
    park.position.set(-123, -0.06, -112);
    park.receiveShadow = true;
    this.group.add(park);

    const road = new THREE.Mesh(new THREE.BoxGeometry(38, 0.08, 10.5), asphalt);
    road.position.set(-122, -0.01, -112);
    road.receiveShadow = true;
    this.group.add(road);

    for (const sz of [-118.6, -105.4]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(38, 0.14, 2.8), walk);
      sw.position.set(-122, 0.02, sz);
      sw.receiveShadow = true;
      this.group.add(sw);
    }
    for (let x = -136; x <= -110; x += 6) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 0.24), stripe);
      d.position.set(x, 0.04, -112);
      this.group.add(d);
    }

    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b352d, roughness: 0.65 });
    for (const pz of [-118.2, -105.8]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.4, 0.6), postMat);
      p.position.set(-122, 2.7, pz);
      this.group.add(p);
      this.v?.colliders?.push({
        x0: -122.35, x1: -121.65, z0: pz - 0.35, z1: pz + 0.35, y0: 0, y1: 5.4, blockCam: false, tag: 'friendship_arch',
      });
    }
    const bar = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.45),
      this._makeSignTexture('FRIENDSHIP HIGHWAY', "LITTLE TOKYO ⇄ JAIUU'S WORLD", '#243c2f', '#f4c0c7')
    );
    bar.position.set(-122, 5.2, -112);
    bar.rotation.y = Math.PI / 2;
    this.group.add(bar);
    const barB = bar.clone();
    barB.rotation.y = -Math.PI / 2;
    this.group.add(barB);
  }

  _buildWayfindingSigns() {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.55, metalness: 0.6 });
    const signs = [
      { x: 40.2, z: -23.5, yaw: 0, title: "JAIUU'S WORLD ↑", sub: 'GRAND OVERPASS · 85 m' },
      { x: -75.0, z: 23.0, yaw: Math.PI / 2, title: 'LITTLE TOKYO ←', sub: 'SAKURA CROSSING · 75 m' },
      { x: -4.5, z: 68.0, yaw: 0, title: 'EXPRESS TRAIN ↓', sub: "JEETU'S · TOKYO · JAIUU'S" },
      { x: 78.5, z: 24.5, yaw: -Math.PI / 2, title: 'SPACE EXPRESS →', sub: 'GRAND RAILWAY STATION' },
    ];
    for (const s of signs) {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      g.rotation.y = s.yaw;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), postMat);
      post.position.y = 1.8;
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 1.0),
        this._makeSignTexture(s.title, s.sub, '#1e2c3a', '#d9a441')
      );
      board.position.set(0, 3.45, 0.08);
      const back = board.clone();
      back.rotation.y = Math.PI;
      back.position.z = -0.08;
      g.add(post, board, back);
      this.group.add(g);
      this.v?.colliders?.push({
        x0: s.x - 0.22, x1: s.x + 0.22, z0: s.z - 0.22, z1: s.z + 0.22, y0: 0, y1: 3.6, blockCam: false, tag: 'wayfind_post',
      });
    }
  }

  /** Build all 3 outer perimeter tram stations with paved walkways straight to each city! */
  _buildOuterTramStations() {
    const platMat = new THREE.MeshStandardMaterial({ color: 0xddd2bd, roughness: 0.84 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc2933f, roughness: 0.35, metalness: 0.72 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe6b835, roughness: 0.6 });
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xc9c3b6, roughness: 0.88 });

    const configs = [
      {
        stop: TRAM_STOPS[0],
        roofColor: 0x8d2b35,
        title: "JEETU'S WORLD SOUTH",
        sub: "EXPRESS #1 · TOKYO · JAIUU'S",
        bg: '#4d1a22',
        accent: '#f2cf7c',
        walk: { w: 12, d: 18, x: 0, z: 112 },
      },
      {
        stop: TRAM_STOPS[1],
        roofColor: 0x2c4a63,
        title: 'LITTLE TOKYO EAST',
        sub: 'EXPRESS #2 · SAKURA DORI WALK',
        bg: '#1e2c3a',
        accent: '#f6a7b6',
        walk: { w: 14, d: 8, x: -131, z: 12 },
      },
      {
        stop: TRAM_STOPS[2],
        roofColor: 0x6b4728,
        title: "JAIUU'S WORLD SOUTH",
        sub: 'EXPRESS #3 · SPLIT GATE PLAZA',
        bg: '#2c231a',
        accent: '#d9a441',
        walk: { w: 12, d: 24, x: 8, z: -87 },
      },
    ];

    configs.forEach(({ stop, roofColor, title, sub, bg, accent, walk }) => {
      // Paved walkway connecting platform straight into city
      const wp = new THREE.Mesh(new THREE.BoxGeometry(walk.w, 0.06, walk.d), walkMat);
      wp.position.set(walk.x, 0.005, walk.z);
      wp.receiveShadow = true;
      this.group.add(wp);

      const g = new THREE.Group();
      g.position.set(stop.platX, 0, stop.platZ);
      g.rotation.y = stop.platRot;

      const base = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.34, 4.0), platMat);
      base.position.y = 0.14;
      base.receiveShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.05, 0.32), stripeMat);
      stripe.position.set(0, 0.32, -1.72);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(14.2, 0.24, 4.4),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.56 })
      );
      canopy.position.y = 3.55;
      canopy.castShadow = true;
      g.add(base, stripe, canopy);

      for (const px of [-5.9, 0, 5.9]) {
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.3, 0.22), brassMat);
        p1.position.set(px, 1.85, -1.5);
        const p2 = p1.clone();
        p2.position.z = 1.5;
        g.add(p1, p2);
      }

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.8, 1.4),
        this._makeSignTexture(title, sub, bg, accent)
      );
      sign.position.set(0, 3.62, -2.25);
      sign.rotation.y = Math.PI;
      const signF = sign.clone();
      signF.rotation.y = 0;
      signF.position.z = 2.25;
      g.add(sign, signF);
      this.group.add(g);

      // Solid platform edge canopy pillar colliders so walkers don't phase through columns
      for (const px of [-5.9, 0, 5.9]) {
        for (const pz of [-1.5, 1.5]) {
          const wx = stop.platX + px * Math.cos(stop.platRot) + pz * Math.sin(stop.platRot);
          const wz = stop.platZ - px * Math.sin(stop.platRot) + pz * Math.cos(stop.platRot);
          this.v?.colliders?.push({
            x0: wx - 0.18, x1: wx + 0.18, z0: wz - 0.18, z1: wz + 0.18, y0: 0, y1: 3.5, blockCam: false, tag: 'tram_pillar',
          });
        }
      }
    });
  }

  /**
   * Dedicated outer perimeter rail loop completely outside ALL buildings, canals & pit lane:
   *  South: z = 119 (grandstand ends z=113)
   *  West:  x = -124 (Tokyo ends x=-136, GP west rail x=-112, under Sakura Bridge y=6.4m)
   *  North: z = -74 (GP north rail z=-64, Nusantara starts z=-95, under North Bridge y=6.4m)
   *  East:  x = 122.5 (GP east rail x=116, Space Station starts x=130)
   */
  _buildOuterTramCorridor() {
    const pts = [
      new THREE.Vector3(0, 0.18, 119),       // Stop 1: Marigold South Station
      new THREE.Vector3(-62, 0.18, 119),
      new THREE.Vector3(-114, 0.18, 119),
      new THREE.Vector3(-124, 0.18, 108),
      new THREE.Vector3(-124, 0.18, 60),
      new THREE.Vector3(-124, 0.18, 30),     // Cleanly UNDER Sakura Crossing Bridge (6.4m deck!)
      new THREE.Vector3(-124, 0.18, 12),     // Stop 2: Little Tokyo East Station
      new THREE.Vector3(-124, 0.18, -32),
      new THREE.Vector3(-124, 0.18, -64),
      new THREE.Vector3(-112, 0.18, -74),
      new THREE.Vector3(-56, 0.18, -74),
      new THREE.Vector3(8, 0.18, -74),       // Stop 3: Nusantara South Station
      new THREE.Vector3(45, 0.18, -74),      // Cleanly UNDER North Nusantara Bridge (6.4m deck!)
      new THREE.Vector3(110, 0.18, -74),
      new THREE.Vector3(122.5, 0.18, -62),
      new THREE.Vector3(122.5, 0.18, 0),
      new THREE.Vector3(122.5, 0.18, 30),    // East Station Approach crossing!
      new THREE.Vector3(122.5, 0.18, 72),
      new THREE.Vector3(122.5, 0.18, 108),
      new THREE.Vector3(110, 0.18, 119),
      new THREE.Vector3(58, 0.18, 119),
    ];
    this.tramSpline = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.25);

    // Closest curve parameter t for each named station
    this.tramStopNorms = TRAM_STOPS.map((st) => {
      let bestT = 0;
      let bestD = Infinity;
      const tmp = new THREE.Vector3();
      for (let i = 0; i < 600; i++) {
        const u = i / 600;
        this.tramSpline.getPointAt(u, tmp);
        const d = Math.hypot(tmp.x - st.x, tmp.z - st.z);
        if (d < bestD) {
          bestD = d;
          bestT = u;
        }
      }
      return bestT;
    });

    const totalLen = this.tramSpline.getLength();
    const ballastMat = new THREE.MeshStandardMaterial({
      map: this._makeBallastTexture(),
      roughness: 0.96,
      metalness: 0.02,
    });
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x5c412c, roughness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.28, metalness: 0.85 });
    const mastMat = new THREE.MeshStandardMaterial({ color: 0x454d56, roughness: 0.45, metalness: 0.72 });
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.6, metalness: 0.5 });

    const up = new THREE.Vector3(0, 1, 0);
    const dummy = new THREE.Object3D();
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const right = new THREE.Vector3();

    // 1. Continuous Gravel Ballast Bed + Dual Steel Rails (instanced fast!)
    const segCount = Math.floor(totalLen / 3.0);
    const ballastIM = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 0.2, 3.16), ballastMat, segCount);
    ballastIM.receiveShadow = true;
    const railIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.14, 3.16), railMat, segCount * 2);
    const wireIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 3.18), wireMat, segCount);

    let rIdx = 0;
    for (let i = 0; i < segCount; i++) {
      this.tramSpline.getPointAt(i / segCount, pA);
      this.tramSpline.getPointAt((i + 1) / segCount, pB);
      tan.subVectors(pB, pA);
      const len = Math.max(0.1, tan.length());
      right.crossVectors(tan, up).normalize();
      mid.copy(pA).lerp(pB, 0.5);
      const yaw = Math.atan2(tan.x, tan.z);

      // Ballast bed flush on ground
      dummy.position.set(mid.x, 0.03, mid.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, len / 3.0);
      dummy.updateMatrix();
      ballastIM.setMatrixAt(i, dummy.matrix);

      // Left & right steel running rails
      for (const off of [-0.72, 0.72]) {
        dummy.position.set(mid.x + right.x * off, 0.22, mid.z + right.z * off);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, len / 3.0);
        dummy.updateMatrix();
        railIM.setMatrixAt(rIdx++, dummy.matrix);
      }

      // Overhead catenary contact wire (y = 4.65m — clears both 6.4m bridges cleanly!)
      dummy.position.set(mid.x, 4.65, mid.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, len / 3.0);
      dummy.updateMatrix();
      wireIM.setMatrixAt(i, dummy.matrix);
    }
    ballastIM.instanceMatrix.needsUpdate = true;
    railIM.instanceMatrix.needsUpdate = true;
    wireIM.instanceMatrix.needsUpdate = true;
    this.group.add(ballastIM, railIM, wireIM);

    // 2. Regularly Spaced Timber Sleepers (1 every ~1.25 m!)
    const sleeperCount = Math.floor(totalLen / 1.25);
    const sleeperIM = new THREE.InstancedMesh(new THREE.BoxGeometry(2.35, 0.1, 0.24), sleeperMat, sleeperCount);
    sleeperIM.receiveShadow = true;
    for (let i = 0; i < sleeperCount; i++) {
      const u = i / sleeperCount;
      this.tramSpline.getPointAt(u, pA);
      this.tramSpline.getTangentAt(u, tan);
      dummy.position.set(pA.x, 0.14, pA.z);
      dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleeperIM.setMatrixAt(i, dummy.matrix);
    }
    sleeperIM.instanceMatrix.needsUpdate = true;
    this.group.add(sleeperIM);

    // 3. Overhead Catenary Masts + Cantilever Cross-Arms (spaced ~22 m, skipping under bridge decks!)
    const mastCount = Math.floor(totalLen / 22);
    for (let i = 0; i < mastCount; i++) {
      const u = i / mastCount;
      this.tramSpline.getPointAt(u, pA);
      // Skip placing tall masts directly under either overpass bridge deck
      if (this.getSurfaceHeight(pA.x, pA.z) > 0.5) continue;
      // Skip right inside station canopy bays
      if (TRAM_STOPS.some((s) => Math.hypot(pA.x - s.x, pA.z - s.z) < 9.5)) continue;

      this.tramSpline.getTangentAt(u, tan);
      right.crossVectors(tan, up).normalize();
      const side = 2.35;
      const mx = pA.x + right.x * side;
      const mz = pA.z + right.z * side;
      const yaw = Math.atan2(tan.x, tan.z);

      const mg = new THREE.Group();
      mg.position.set(mx, 0, mz);
      mg.rotation.y = yaw;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.2, 8), mastMat);
      pole.position.y = 2.6;
      pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.1, 0.1), mastMat);
      arm.position.set(-1.3, 4.72, 0);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.07, 0.07), mastMat);
      brace.position.set(-0.85, 4.3, 0);
      brace.rotation.z = 0.48;
      mg.add(pole, arm, brace);
      this.group.add(mg);

      this.v?.colliders?.push({
        x0: mx - 0.2, x1: mx + 0.2, z0: mz - 0.2, z1: mz + 0.2, y0: 0, y1: 5.0, blockCam: false, tag: 'tram_mast',
      });
    }
  }

  /** Alternating flashing rail-crossing signals where city walks meet the outer tram corridor. */
  _buildRailCrossingSignals() {
    const spots = [
      { x: -3.2, z: 116.2, yaw: 0 },        // Marigold South approach
      { x: -127.0, z: 15.2, yaw: Math.PI / 2 }, // Little Tokyo East approach
      { x: 11.2, z: -76.8, yaw: Math.PI },  // Nusantara South approach
      { x: 119.5, z: 30.0, yaw: -Math.PI / 2 }, // East Grand Station crosswalk!
    ];
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.48, metalness: 0.68 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.72 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc2272f, roughness: 0.6 });

    spots.forEach((s, idx) => {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      g.rotation.y = s.yaw;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 8), postMat);
      post.position.y = 1.8;
      // Classic X crossbuck
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.08), whiteMat);
      b1.position.set(0, 3.25, 0.08);
      b1.rotation.z = 0.58;
      const b2 = b1.clone();
      b2.rotation.z = -0.58;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.09), redMat);
      stripe.position.set(0, 3.25, 0.08);

      const lMatA = new THREE.MeshStandardMaterial({ color: 0xff3b2f, roughness: 0.25 });
      const lMatB = new THREE.MeshStandardMaterial({ color: 0x421414, roughness: 0.35 });
      const lampA = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 10), lMatA);
      lampA.rotation.x = Math.PI / 2;
      lampA.position.set(-0.34, 2.55, 0.1);
      const lampB = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 10), lMatB);
      lampB.rotation.x = Math.PI / 2;
      lampB.position.set(0.34, 2.55, 0.1);
      g.add(post, b1, b2, stripe, lampA, lampB);
      this.group.add(g);
      this.railSignals.push({ pos: new THREE.Vector3(s.x, 0, s.z), lMatA, lMatB, phase: idx * 0.9 });

      this.v?.colliders?.push({
        x0: s.x - 0.18, x1: s.x + 0.18, z0: s.z - 0.18, z1: s.z + 0.18, y0: 0, y1: 3.6, blockCam: false, tag: 'rail_signal',
      });
    });
  }

  /**
   * Articulated 3-Car Express Train (Lead Cab + Passenger Coach + Trailing Cab)
   * with glowing twin front headlights, red tail lamps, bogies seated flush on
   * the steel rails, rooftop pantograph meeting the overhead catenary wire,
   * gangway bellows, AC pods, and rich emerald/cream/gold livery.
   */
  _createExpressCarMesh(role = 'mid') {
    const g = new THREE.Group();
    const len = 8.4;
    const w = 2.48;
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x1e6b4f, roughness: 0.34, metalness: 0.24 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ecda, roughness: 0.42, metalness: 0.1 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a438, roughness: 0.28, metalness: 0.78 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x23282f, roughness: 0.6, metalness: 0.52 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x454d56, roughness: 0.48, metalness: 0.45 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0x9ed4ea, roughness: 0.12, metalness: 0.45 });
    const litFrameMat = new THREE.MeshBasicMaterial({ color: 0xffe8a6 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x737b85, roughness: 0.3, metalness: 0.88 });

    // Undercarriage chassis frame
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.38, len), darkMat);
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    g.add(chassis);

    // Lower emerald skirt + cream window band + gold waist stripe
    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, 0.92, len), greenMat);
    lower.position.y = 1.24;
    lower.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.14, len + 0.02), goldMat);
    stripe.position.y = 1.66;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 1.38, len - 0.06), creamMat);
    upper.position.y = 2.4;
    upper.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.36, len + 0.1), roofMat);
    roof.position.y = 3.24;
    roof.castShadow = true;
    g.add(lower, stripe, upper, roof);

    // Two bogie wheel trucks seated strictly flush on the steel rails (y=0.29!)
    for (const bz of [-2.45, 2.45]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 1.8), darkMat);
      bogie.position.set(0, 0.44, bz);
      g.add(bogie);
      for (const wz of [-0.62, 0.62]) {
        for (const wx of [-0.72, 0.72]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 12), wheelMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.3, bz + wz);
          g.add(wheel);
        }
      }
    }

    // Panoramic passenger windows on both sides with warm interior glow strip
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue; // Center door panel
      for (const sx of [-1, 1]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, 0.84), i % 2 === 0 ? litFrameMat : winMat);
        win.position.set(sx * (w * 0.5 + 0.01), 2.38, i * 1.05);
        g.add(win);
      }
    }
    // Center sliding passenger doors
    for (const sx of [-1, 1]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.02, 0.92), greenMat);
      door.position.set(sx * (w * 0.5 + 0.015), 1.82, 0);
      const dWin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.52), winMat);
      dWin.position.set(sx * (w * 0.5 + 0.02), 2.28, 0);
      g.add(door, dWin);
    }

    // Roof AC pods
    for (const az of [-2.2, 2.2]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 1.35), creamMat);
      ac.position.set(0, 3.55, az);
      g.add(ac);
    }

    // Articulated diamond pantograph reaching overhead catenary wire (y=4.65) on middle car!
    if (role === 'mid') {
      const panBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.1), darkMat);
      panBase.position.set(0, 3.48, 0);
      const armA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.08), goldMat);
      armA.position.set(0, 4.02, -0.32);
      armA.rotation.x = 0.45;
      const armB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.08), goldMat);
      armB.position.set(0, 4.02, 0.32);
      armB.rotation.x = -0.45;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.14), darkMat);
      shoe.position.set(0, 4.58, 0);
      g.add(panBase, armA, armB, shoe);
    }

    // Dynamic articulated gangway bellows are bridged live between coupled cars in _buildExpressTrain / _syncTramTransform

    // Aerodynamic front nose + GLOWING TWIN HEADLIGHTS on lead car!
    if (role === 'lead') {
      const nose = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 2.08, 1.15), greenMat);
      nose.position.set(0, 1.85, len * 0.5 + 0.52);
      nose.castShadow = true;
      const ws = new THREE.Mesh(new THREE.BoxGeometry(w - 0.36, 0.92, 0.12), winMat);
      ws.position.set(0, 2.48, len * 0.5 + 1.08);
      ws.rotation.x = -0.22;
      const ledSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.32, 0.1),
        new THREE.MeshBasicMaterial({ color: 0xf6c945 })
      );
      ledSign.position.set(0, 3.04, len * 0.5 + 0.98);
      g.add(nose, ws, ledSign);

      const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xfff2bd,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      for (const sx of [-0.74, 0.74]) {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), hlMat);
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(sx, 1.24, len * 0.5 + 1.11);
        g.add(lamp);

        // Soft glowing headlight cone projecting down the steel rails ahead!
        const beam = new THREE.Mesh(new THREE.ConeGeometry(1.35, 9.5, 14, 1, true), coneMat);
        beam.rotation.x = -Math.PI / 2;
        beam.position.set(sx, 1.2, len * 0.5 + 5.8);
        g.add(beam);
      }
      const headLight = new THREE.PointLight(0xfff1c4, 14, 24, 1.6);
      headLight.position.set(0, 1.5, len * 0.5 + 3.2);
      g.add(headLight);
    }

    // Rear cab nose + RED TAIL LIGHTS on trailing car!
    if (role === 'rear') {
      const nose = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 2.08, 1.1), greenMat);
      nose.position.set(0, 1.85, -len * 0.5 - 0.48);
      const rw = new THREE.Mesh(new THREE.BoxGeometry(w - 0.38, 0.88, 0.12), winMat);
      rw.position.set(0, 2.48, -len * 0.5 - 1.02);
      rw.rotation.x = 0.2;
      const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
      for (const sx of [-0.74, 0.74]) {
        const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), tailMat);
        tail.rotation.x = Math.PI / 2;
        tail.position.set(sx, 1.24, -len * 0.5 - 1.05);
        g.add(tail);
      }
      g.add(nose, rw);
    }

    return g;
  }

  _buildExpressTrain() {
    this.expressCars = [
      { role: 'lead', offsetM: 0, halfLen: 4.2, group: this._createExpressCarMesh('lead') },
      { role: 'mid', offsetM: -9.4, halfLen: 4.2, group: this._createExpressCarMesh('mid') },
      { role: 'rear', offsetM: -18.8, halfLen: 4.2, group: this._createExpressCarMesh('rear') },
    ];
    this.expressCars.forEach((car) => {
      this.group.add(car.group);
    });

    // Dynamic pleated accordion gangway bellows bridging exact car couplers around curves
    this.expressBellows = [];
    const bellowsMat = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.92 });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x383f4a, roughness: 0.65, metalness: 0.4 });
    for (let i = 0; i < this.expressCars.length - 1; i++) {
      const bGroup = new THREE.Group();
      const core = new THREE.Mesh(new THREE.BoxGeometry(1.86, 2.28, 1.0), bellowsMat);
      core.position.y = 2.02;
      bGroup.add(core);
      [-0.32, 0, 0.32].forEach((rz) => {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(1.96, 2.36, 0.08), ribMat);
        rib.position.set(0, 2.02, rz);
        bGroup.add(rib);
      });
      this.expressBellows.push(bGroup);
      this.group.add(bGroup);
    }
    this._syncTramTransform();
  }

  /** Diagnostic check verifying zero tram spline intersections with tall city buildings! */
  getClearanceReport(colliders = []) {
    if (!this.tramSpline) return { ok: true, hits: [] };
    const hits = [];
    const p = new THREE.Vector3();
    for (let i = 0; i < 200; i++) {
      this.tramSpline.getPointAt(i / 200, p);
      for (const c of colliders) {
        if (c.y1 < 2.2) continue;
        if (c.tag && (c.tag.startsWith('tram_') || c.tag.startsWith('rail_') || c.tag.startsWith('bridge_'))) continue;
        if (p.x >= c.x0 - 1.3 && p.x <= c.x1 + 1.3 && p.z >= c.z0 - 1.3 && p.z <= c.z1 + 1.3) {
          hits.push({ x: Number(p.x.toFixed(1)), z: Number(p.z.toFixed(1)), tag: c.tag || 'solid' });
          break;
        }
      }
    }
    return { ok: hits.length === 0, hits };
  }

  skipToNextStop() {
    const nextIdx = (this.tramCurrentStopIdx + 1) % TRAM_STOPS.length;
    this.tramCurrentStopIdx = nextIdx;
    this.tramNextStopIdx = (nextIdx + 1) % TRAM_STOPS.length;
    this.tramProgress = this.tramStopNorms[nextIdx];
    this.tramStopTimer = 6.0;
    this.tramSpeed = 0;
    this._syncTramTransform();
    return TRAM_STOPS[nextIdx];
  }

  getCurrentStop() {
    return TRAM_STOPS[this.tramCurrentStopIdx];
  }

  getNextStop() {
    return TRAM_STOPS[this.tramNextStopIdx];
  }

  _syncTramTransform() {
    if (!this.tramSpline) return;
    const totalLen = Math.max(1, this.tramSpline.getLength());
    const p = this.tramSpline.getPointAt(this.tramProgress);
    const pAhead = this.tramSpline.getPointAt((this.tramProgress + 0.004) % 1);
    this.tramPos.copy(p);
    this.tramYaw = Math.atan2(pAhead.x - p.x, pAhead.z - p.z);
    this.tramGroup.position.set(p.x, p.y + 0.06, p.z);
    this.tramGroup.rotation.y = this.tramYaw;

    // Independently track each articulated express car along the curved spline with gentle roll sway!
    const swayAmt = Math.min(1, this.tramSpeed / 0.022) * 0.022;
    const bounceAmt = Math.min(1, this.tramSpeed / 0.022) * 0.018;
    for (let i = 0; i < this.expressCars.length; i++) {
      const car = this.expressCars[i];
      let u = (this.tramProgress + car.offsetM / totalLen) % 1;
      if (u < 0) u += 1;
      const cp = this.tramSpline.getPointAt(u);
      const cpAhead = this.tramSpline.getPointAt((u + 0.004) % 1);
      const yaw = Math.atan2(cpAhead.x - cp.x, cpAhead.z - cp.z);
      const dy = cpAhead.y - cp.y;
      const horiz = Math.hypot(cpAhead.x - cp.x, cpAhead.z - cp.z) || 1;
      const pitch = -Math.atan2(dy, horiz);
      const roll = Math.sin(this._time * 2.1 + i * 1.45) * swayAmt;
      const bobY = Math.sin(this._time * 4.8 + i * 1.9) * bounceAmt;
      car.group.position.set(cp.x, bobY, cp.z);
      car.group.rotation.order = 'YXZ';
      car.group.rotation.set(pitch, yaw, roll);
    }

    // Bridge dynamic accordion gangway bellows between exact coupled car ends (rear of i -> front of i+1)
    if (this.expressBellows && this.expressBellows.length) {
      const rearEnd = new THREE.Vector3();
      const frontEnd = new THREE.Vector3();
      const mid = new THREE.Vector3();
      for (let i = 0; i < this.expressBellows.length; i++) {
        const cA = this.expressCars[i];
        const cB = this.expressCars[i + 1];
        const b = this.expressBellows[i];
        rearEnd.set(0, 0, -cA.halfLen).applyEuler(cA.group.rotation).add(cA.group.position);
        frontEnd.set(0, 0, cB.halfLen).applyEuler(cB.group.rotation).add(cB.group.position);
        mid.copy(rearEnd).add(frontEnd).multiplyScalar(0.5);
        const dist = Math.max(0.32, rearEnd.distanceTo(frontEnd));
        b.position.copy(mid);
        b.lookAt(frontEnd);
        b.scale.set(1, 1, dist);
      }
    }
  }

  getMapTramLoopPoints() {
    if (!this.tramSpline) return [];
    const pts = [];
    for (let i = 0; i < 80; i++) {
      const p = this.tramSpline.getPointAt(i / 80);
      pts.push([p.x, p.z]);
    }
    return pts;
  }

  update(dt) {
    if (!this.tramSpline) return;
    this._time += dt;

    if (this.tramStopTimer > 0) {
      this.tramStopTimer = Math.max(0, this.tramStopTimer - dt);
      this.tramSpeed = THREE.MathUtils.damp(this.tramSpeed, 0, 6, dt);
    } else {
      const targetSpeed = 0.022;
      this.tramSpeed = THREE.MathUtils.damp(this.tramSpeed, targetSpeed, 2.5, dt);
      const prev = this.tramProgress;
      this.tramProgress = (this.tramProgress + this.tramSpeed * dt) % 1;

      const goal = this.tramStopNorms[this.tramNextStopIdx];
      const crossed =
        prev <= goal
          ? this.tramProgress >= goal
          : this.tramProgress >= goal && this.tramProgress < prev;
      if (crossed) {
        this.tramProgress = goal;
        this.tramCurrentStopIdx = this.tramNextStopIdx;
        this.tramNextStopIdx = (this.tramNextStopIdx + 1) % TRAM_STOPS.length;
        this.tramStopTimer = 5.5;
        this.tramSpeed = 0;
      }
    }
    this._syncTramTransform();

    // Alternating flashing red lights on rail-crossing signals (faster when tram approaches!)
    for (let i = 0; i < this.railSignals.length; i++) {
      const rs = this.railSignals[i];
      const dist = this.tramPos.distanceTo(rs.pos);
      const rate = dist < 34 ? 9.5 : 3.2;
      const alt = Math.sin(this._time * rate + rs.phase) >= 0;
      rs.lMatA.color.setHex(alt ? 0xff3b2f : 0x451515);
      rs.lMatB.color.setHex(alt ? 0x451515 : 0xff3b2f);
    }
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose?.());
      }
    });
    this.root.remove(this.group);
  }
}
