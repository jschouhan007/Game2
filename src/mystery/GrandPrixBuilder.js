import * as THREE from 'three';
import { isClearForTree } from './worldClearance.js';

/**
 * Marigold Grand Prix Perimeter Circuit
 * A sweeping Monaco-style FIA-inspired circuit looping completely outside
 * Marigold Village (x: -74..77, z: -21..79) with zero building collisions.
 *
 * Uses spline-merged track ribbons and InstancedMesh batches so the entire
 * 820 m circuit (curbs, guardrails, tires, grandstands, trees, gantries)
 * adds only ~25 draw calls. Crisp bright daylight PBR — zero fog, zero bloom,
 * zero emissive glow.
 */
export const TRACK_HALF_WIDTH = 5.6; // 11.2 m wide championship asphalt

export const TRACK_WAYPOINTS = [
  [-68, 96],
  [-24, 96],
  [0, 96],     // Start/Finish straight (heading +X)
  [36, 96],
  [76, 96],    // Turn 1 braking zone
  [104, 82],   // Turn 1-2 sweeping east entry
  [108, 44],   // East Canal straight
  [102, 12],   // East chicane entry
  [92, -16],   // East chicane exit
  [100, -44],  // North-East sweep
  [64, -56],   // Back straight east
  [8, -52],    // North Hotel overlook
  [-48, -56],  // Hairpin approach
  [-92, -46],  // North-West wide hairpin
  [-104, -12], // West descent
  [-92, 22],   // West Windmill S-curve
  [-104, 58],  // West fast sweeper
  [-94, 86],   // Final corner onto main straight
];

export const TRACK_MEDALS = {
  goldMs: 42000,
  silverMs: 52000,
  bronzeMs: 66000,
};

/**
 * Eight open crossing gates around the Grand Prix perimeter circuit (2 per side)
 * so players can walk or drive directly between Marigold Village, Nusantara,
 * Little Tokyo, Grand Railway Station, and outer parks from every direction.
 */
export const GP_CROSSING_GATES = [
  // South Straight (z ~ 96)
  { id: 'S1', side: 'south', x: -4, z: 96, halfW: 6.5, halfD: 15, rotY: 0, label: 'Festival Gate' },
  { id: 'S2', side: 'south', x: 28, z: 96, halfW: 6.2, halfD: 15, rotY: 0, label: 'Express Plaza Gate' },
  // North Back Straight (z ~ -54)
  { id: 'N1', side: 'north', x: 8, z: -53, halfW: 6.4, halfD: 15, rotY: 0, label: "Jaiuu's World Gate" },
  { id: 'N2', side: 'north', x: 45, z: -55, halfW: 6.4, halfD: 15, rotY: 0, label: 'North Bridge Gate' },
  // West Straight (x ~ -96..-104)
  { id: 'W1', side: 'west', x: -96, z: 30, halfW: 16, halfD: 6.4, rotY: Math.PI / 2, label: 'Sakura Gate' },
  { id: 'W2', side: 'west', x: -102, z: 62, halfW: 15, halfD: 6.4, rotY: Math.PI / 2, label: 'West Park Gate' },
  // East Straight (x ~ 104..108)
  { id: 'E1', side: 'east', x: 106, z: 30, halfW: 15, halfD: 6.4, rotY: Math.PI / 2, label: 'Station Gate' },
  { id: 'E2', side: 'east', x: 94, z: -12, halfW: 15, halfD: 6.4, rotY: Math.PI / 2, label: 'Vineyard East Gate' },
];

export class GrandPrixBuilder {
  constructor(venue) {
    this.v = venue;
    this.pbr = venue.pbr;
    this.root = venue.root;
    this.group = new THREE.Group();
    this.group.name = 'MarigoldGrandPrixCircuit';

    // Closed smooth Catmull-Rom circuit spline on ground plane (y = 0)
    const pts = TRACK_WAYPOINTS.map(([x, z]) => new THREE.Vector3(x, 0, z));
    this.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.42);
    this.trackLength = this.curve.getLength();
    this.samples = []; // pre-sampled spline frames for fast zero-GC collision & AI math
    this.stars = [];   // { id, u, x, z, group, starMesh, collected }
    this.boostPads = []; // { id, u, x, z, tx, tz }
    this.checkpoints = []; // { idx, u, x, z, tx, tz }
    this.confetti = null;
    this.confettiData = [];
    this.gantryLights = [];
    this.crossingBeacons = [];
    this.rivals = [];
    this.ghostCar = null;
    this._checkeredTex = null;
    this._skidMesh = null;
    this._skidCursor = 0;
    this._smokeMesh = null;
    this._smokeCursor = 0;
    this._smokeData = [];
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();

    this._preSampleSpline(260);
  }

  _preSampleSpline(count) {
    this.samples.length = 0;
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const u = i / count;
      const p = this.curve.getPointAt(u);
      const t = this.curve.getTangentAt(u).normalize();
      const right = new THREE.Vector3().crossVectors(t, up).normalize();
      this.samples.push({
        u,
        x: p.x,
        z: p.z,
        tx: t.x,
        tz: t.z,
        rx: right.x,
        rz: right.z,
      });
    }
  }

  /** Normalized SVG-friendly loop points for the Parchment Village Map. */
  getMapLoopPoints() {
    return this.samples.filter((_, i) => i % 4 === 0).map((s) => [s.x, s.z]);
  }

  /** Check whether a world point sits inside any of the 8 open crossing gates across all 4 circuit sides. */
  _isInConnectorGap(x, z) {
    for (const g of GP_CROSSING_GATES) {
      if (Math.abs(x - g.x) <= g.halfW && Math.abs(z - g.z) <= g.halfD) {
        return true;
      }
    }
    // Wide South Festival Square ramp corridor (x: -10.5..+2.5, z: 72..106)
    if (x >= -10.5 && x <= 2.5 && z >= 72 && z <= 106) return true;
    // West Windmill connector ramp corridor (x: -108..-68, z: 24..36)
    if (x >= -108 && x <= -68 && z >= 24 && z <= 36) return true;
    return false;
  }

  /** Build fast flat ribbon geometry along the closed spline with custom lateral offsets. */
  _buildRibbonGeometry(innerOffset, outerOffset, y, uRepeat = 64) {
    const n = this.samples.length;
    const pos = new Float32Array((n + 1) * 2 * 3);
    const norm = new Float32Array((n + 1) * 2 * 3);
    const uvs = new Float32Array((n + 1) * 2 * 2);
    const idx = [];

    for (let i = 0; i <= n; i++) {
      const s = this.samples[i % n];
      const vBase = i * 2;
      const xIn = s.x + s.rx * innerOffset;
      const zIn = s.z + s.rz * innerOffset;
      const xOut = s.x + s.rx * outerOffset;
      const zOut = s.z + s.rz * outerOffset;

      pos[vBase * 3] = xIn;
      pos[vBase * 3 + 1] = y;
      pos[vBase * 3 + 2] = zIn;
      pos[(vBase + 1) * 3] = xOut;
      pos[(vBase + 1) * 3 + 1] = y;
      pos[(vBase + 1) * 3 + 2] = zOut;

      norm[vBase * 3 + 1] = 1;
      norm[(vBase + 1) * 3 + 1] = 1;

      const vCoord = (i / n) * uRepeat;
      uvs[vBase * 2] = 0;
      uvs[vBase * 2 + 1] = vCoord;
      uvs[(vBase + 1) * 2] = 1;
      uvs[(vBase + 1) * 2 + 1] = vCoord;

      if (i < n) {
        const a = vBase;
        const b = vBase + 1;
        const c = vBase + 2;
        const d = vBase + 3;
        idx.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    return geo;
  }

  _makeAsphaltTex() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    // Rich freshly-laid black coal-tar base
    ctx.fillStyle = '#141518';
    ctx.fillRect(0, 0, 512, 512);
    // Deep jet-black rubberized racing grooves along both wheel tracks
    const g1 = ctx.createLinearGradient(0, 0, 512, 0);
    g1.addColorStop(0.0, 'rgba(8,9,11,0.35)');
    g1.addColorStop(0.22, 'rgba(4,5,6,0.72)');
    g1.addColorStop(0.5, 'rgba(28,30,35,0.22)');
    g1.addColorStop(0.78, 'rgba(4,5,6,0.72)');
    g1.addColorStop(1.0, 'rgba(8,9,11,0.35)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 512, 512);
    // Fine coal-tar aggregate micro-speckle for crisp close-up realism
    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    ctx.fillStyle = 'rgba(255,255,255,0.032)';
    for (let i = 0; i < 3200; i++) {
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let i = 0; i < 3200; i++) {
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    // Crisp high-contrast white painted track edge lines
    ctx.fillStyle = '#f7f5f0';
    ctx.fillRect(14, 0, 12, 512);
    ctx.fillRect(486, 0, 12, 512);
    // Subtle center dashed racing reference ticks
    ctx.fillStyle = 'rgba(247,245,240,0.26)';
    for (let y = 24; y < 512; y += 128) {
      ctx.fillRect(252, y, 8, 56);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.pbr.textures.push(tex);
    return tex;
  }

  _makeCheckeredTex() {
    if (this._checkeredTex) return this._checkeredTex;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    const sq = 32;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#faf6ee' : '#181a1f';
        ctx.fillRect(x * sq, y * sq, sq, sq);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.pbr.textures.push(tex);
    this._checkeredTex = tex;
    return tex;
  }

  _makeBoostPadTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#252930';
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = '#f2b724';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 236, 364);
    // Bold daylight painted chevrons pointing +Z forward
    for (let i = 0; i < 3; i++) {
      const y = 92 + i * 108;
      ctx.fillStyle = i === 1 ? '#e03e2f' : '#f5be2c';
      ctx.beginPath();
      ctx.moveTo(36, y + 48);
      ctx.lineTo(128, y - 34);
      ctx.lineTo(220, y + 48);
      ctx.lineTo(220, y + 8);
      ctx.lineTo(128, y - 74);
      ctx.lineTo(36, y + 8);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.pbr.textures.push(tex);
    return tex;
  }

  build() {
    this._buildTrackSurface();
    this._buildConnectors();
    this._buildInstancedSafety();
    this._buildStartFinishAndPitLane();
    this._buildGrandstandAndPodium();
    this._buildCheckpointArches();
    this._buildBoostPads();
    this._buildTrophyStars();
    this._buildPerimeterCypress();
    this._buildPodiumConfetti();
    this._buildRivalsAndGhost();
    this._buildTrackFxPools();

    this.root.add(this.group);
    return this;
  }

  _buildTrackSurface() {
    // 1. Gravel/limestone runoff apron (sits slightly below tarmac)
    const runoffGeo = this._buildRibbonGeometry(-TRACK_HALF_WIDTH - 2.9, TRACK_HALF_WIDTH + 3.4, -0.025, 36);
    const runoffMat = new THREE.MeshStandardMaterial({ color: 0xcfc4ae, roughness: 0.96, metalness: 0.0 });
    const runoff = new THREE.Mesh(runoffGeo, runoffMat);
    runoff.receiveShadow = true;
    this.group.add(runoff);

    // 2. Main 11.2 m wide black coal-tar circuit ribbon
    const asphaltGeo = this._buildRibbonGeometry(-TRACK_HALF_WIDTH, TRACK_HALF_WIDTH, 0.008, 72);
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: this._makeAsphaltTex(),
      roughness: 0.72,
      metalness: 0.08,
    });
    const asphalt = new THREE.Mesh(asphaltGeo, asphaltMat);
    asphalt.receiveShadow = true;
    this.group.add(asphalt);

    // 3. Checkered Start/Finish line flush across x = 0, z = 96
    const startLine = new THREE.Mesh(
      new THREE.PlaneGeometry(TRACK_HALF_WIDTH * 1.96, 2.5),
      new THREE.MeshStandardMaterial({ map: this._makeCheckeredTex(), roughness: 0.72 })
    );
    startLine.rotation.x = -Math.PI / 2;
    startLine.rotation.z = Math.PI / 2;
    startLine.position.set(0, 0.022, 96);
    startLine.receiveShadow = true;
    this.group.add(startLine);

    // 4. Staggered F1 Starting Grid boxes behind Start/Finish line (x = -6..-30)
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.65 });
    for (let i = 0; i < 6; i++) {
      const gx = -7.5 - i * 4.6;
      const gz = 96 + (i % 2 === 0 ? -2.3 : 2.3);
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 2.2), lineMat);
      front.position.set(gx + 1.2, 0.02, gz);
      const sL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.16), lineMat);
      sL.position.set(gx + 0.65, 0.02, gz - 1.05);
      const sR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.16), lineMat);
      sR.position.set(gx + 0.65, 0.02, gz + 1.05);
      this.group.add(front, sL, sR);
    }
  }

  _buildConnectors() {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x16171b, roughness: 0.74, metalness: 0.06 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.82 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc2272f, roughness: 0.62 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.65 });
    const arrowMat = new THREE.MeshStandardMaterial({ color: 0xf5be2c, roughness: 0.6 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.45, metalness: 0.65 });

    // 1. South Festival Square Boulevard -> Start/Finish Straight (x: -4, z: 72.2..96.0)
    const southRoad = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.03, 24.0), roadMat);
    southRoad.position.set(-4.0, -0.004, 84.2);
    southRoad.receiveShadow = true;
    this.group.add(southRoad);
    for (const sx of [-9.0, 1.0]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 18.0), curbMat);
      c.position.set(sx, 0.055, 81.5);
      this.group.add(c);
    }
    // Painted dashed center guide + yellow directional chevrons heading SOUTH (+Z)
    for (let z = 74.5; z <= 88.5; z += 4.2) {
      const chevL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 1.8), arrowMat);
      chevL.position.set(-4.58, 0.022, z);
      chevL.rotation.y = 0.68;
      const chevR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 1.8), arrowMat);
      chevR.position.set(-3.42, 0.022, z);
      chevR.rotation.y = -0.68;
      this.group.add(chevL, chevR);
    }

    // 2. West Windmill Quarter Boulevard -> West S-Curve (x: -101.0..-54.0, z: 26.2..35.8)
    const westRoad = new THREE.Mesh(new THREE.BoxGeometry(47.0, 0.03, 9.6), roadMat);
    westRoad.position.set(-77.5, -0.004, 31.0);
    westRoad.receiveShadow = true;
    this.group.add(westRoad);
    for (const sz of [26.0, 36.0]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.14, 0.45), curbMat);
      c.position.set(-84.5, 0.055, sz);
      this.group.add(c);
    }
    // Painted yellow directional chevrons heading WEST (-X) straight into the track!
    for (let x = -58; x >= -89; x -= 6.0) {
      const chevT = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 1.8), arrowMat);
      chevT.position.set(x, 0.022, 30.42);
      chevT.rotation.y = Math.PI / 2 + 0.68;
      const chevB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 1.8), arrowMat);
      chevB.position.set(x, 0.022, 31.58);
      chevB.rotation.y = Math.PI / 2 - 0.68;
      this.group.add(chevT, chevB);
    }

    // 3. Bold Checkered Racing Gateway Arches spanning the open village walls (11.4 m clear!)
    const makeGateArch = (x, z, rotY, title, sub) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      for (const sx of [-5.7, 5.7]) {
        // Striped crimson/white pier base + tall dark steel tower
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 0.95), redMat);
        pier.position.set(sx, 1.1, 0);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.65, 0.98), whiteMat);
        cap.position.set(sx, 2.52, 0);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.48, 3.6, 0.48), steelMat);
        post.position.set(sx, 4.65, 0);
        g.add(pier, cap, post);
      }
      // Overhead racing banner beam + checkered border strip
      const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.45, 0.62), steelMat);
      beam.position.set(0, 5.95, 0);
      const checkerStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(12.2, 0.42),
        new THREE.MeshStandardMaterial({ map: this._makeCheckeredTex(), roughness: 0.72 })
      );
      checkerStrip.position.set(0, 5.05, 0.34);
      const checkerBack = checkerStrip.clone();
      checkerBack.rotation.y = Math.PI;
      checkerBack.position.z = -0.34;
      const signFront = new THREE.Mesh(
        new THREE.PlaneGeometry(11.4, 1.25),
        this.pbr.signTexture(title, { bg: '#a8222e', fg: '#fff8ec', sub, border: '#f5c342', width: 640, height: 120 })
      );
      signFront.position.set(0, 5.95, 0.34);
      const signBack = signFront.clone();
      signBack.rotation.y = Math.PI;
      signBack.position.z = -0.34;
      g.add(beam, checkerStrip, checkerBack, signFront, signBack);
      this.group.add(g);
    };

    // West Track Entry Gate (visible right down Marigold Lane past the Windmill!)
    makeGateArch(-74.5, 31.0, Math.PI / 2, 'GRAND PRIX CIRCUIT', 'DRIVE STRAIGHT AHEAD · WEST PADDOCK ENTRY');
    // South Track Entry Gate (visible straight across Festival Carousel Square!)
    makeGateArch(-4.0, 79.0, Math.PI, 'GRAND PRIX CIRCUIT', 'START / FINISH · GRANDSTAND & PIT GARAGES');

    // 4. Crisp Roadside Signpost right on Marigold Lane near the Hotel Spawn!
    const makeDirSign = (text, sub, x, z, rotY) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 8), this.pbr.brass());
      pole.position.y = 1.4;
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.0, 0.14),
        this.pbr.signTexture(text, { bg: '#182436', fg: '#f8eed4', sub, border: '#f5c342', width: 512, height: 140 })
      );
      board.position.y = 2.65;
      g.add(pole, board);
      this.group.add(g);
    };
    makeDirSign('GRAND PRIX CIRCUIT →', 'DRIVE WEST THROUGH WINDMILL GATE', -3.6, 36.2, Math.PI);
    makeDirSign('GRAND PRIX GATE ↓', 'STRAIGHT PAST CAROUSEL', -24.2, 36.8, Math.PI);
    makeDirSign('GRAND PRIX GATE →', 'DRIVE STRAIGHT TO START/FINISH', 4.6, 75.8, Math.PI);
    makeDirSign('GRAND PRIX AHEAD ↑', 'DRIVE STRAIGHT THROUGH GATE', -41.5, 25.0, Math.PI / 2);
  }

  _buildInstancedSafety() {
    const n = this.samples.length;
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc2272f, roughness: 0.65 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.72 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.34, metalness: 0.78 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x454c56, roughness: 0.55, metalness: 0.6 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x202328, roughness: 0.92, metalness: 0.05 });

    // Precompute curb, guardrail, tire-stack & post matrices
    const redCurbs = [];
    const whiteCurbs = [];
    const railSegs = [];
    const postMats = [];
    const tireRed = [];
    const tireWhite = [];

    for (let i = 0; i < n; i++) {
      const s = this.samples[i];
      const yaw = Math.atan2(s.tx, s.tz);
      // Curbs on both edges (alternating red/white) — open on ALL 8 crossing gates!
      for (const side of [-1, 1]) {
        const cx = s.x + s.rx * (side * (TRACK_HALF_WIDTH + 0.38));
        const cz = s.z + s.rz * (side * (TRACK_HALF_WIDTH + 0.38));
        if (this._isInConnectorGap(cx, cz)) continue;
        this._dummy.position.set(cx, 0.045, cz);
        this._dummy.rotation.set(0, yaw, 0);
        this._dummy.scale.set(1, 1, 1);
        this._dummy.updateMatrix();
        if (i % 2 === 0) redCurbs.push(this._dummy.matrix.clone());
        else whiteCurbs.push(this._dummy.matrix.clone());
      }

      // Outer & inner Armco guardrails (every 2nd sample spans ~6.4 m)
      if (i % 2 === 0) {
        for (const side of [-1, 1]) {
          const offset = side * (TRACK_HALF_WIDTH + 2.4);
          const gx = s.x + s.rx * offset;
          const gz = s.z + s.rz * offset;
          // Leave clean opening on BOTH inner & outer rails at all 8 crossing gates and pit lane!
          if (this._isInConnectorGap(gx, gz)) continue;
          if (side === -1 && gx >= 2 && gx <= 58 && gz >= 78) continue; // Pit lane open wall east of South Entry
          this._dummy.position.set(gx, 0.62, gz);
          this._dummy.rotation.set(0, yaw, 0);
          this._dummy.scale.set(1, 1, 1);
          this._dummy.updateMatrix();
          railSegs.push(this._dummy.matrix.clone());

          this._dummy.position.set(gx, 0.42, gz);
          this._dummy.updateMatrix();
          postMats.push(this._dummy.matrix.clone());

          // Stacked red/white tire barriers on outer perimeter curves (never blocking crossing gates!)
          if (side === 1 && i % 4 === 0) {
            const tx = s.x + s.rx * (TRACK_HALF_WIDTH + 1.85);
            const tz = s.z + s.rz * (TRACK_HALF_WIDTH + 1.85);
            if (!this._isInConnectorGap(tx, tz)) {
              for (const tier of [0, 1]) {
                this._dummy.position.set(tx, 0.28 + tier * 0.42, tz);
                this._dummy.rotation.set(0, 0, 0);
                this._dummy.scale.set(1, 1, 1);
                this._dummy.updateMatrix();
                if ((i / 4 + tier) % 2 === 0) tireRed.push(this._dummy.matrix.clone());
                else tireWhite.push(this._dummy.matrix.clone());
              }
            }
          }
        }
      }
    }

    const addInst = (geo, mat, list, recv = false) => {
      if (list.length === 0) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.receiveShadow = recv;
      im.castShadow = false; // Zero shadow drag for hundreds of repeat track elements!
      list.forEach((m, idx) => im.setMatrixAt(idx, m));
      im.instanceMatrix.needsUpdate = true;
      this.group.add(im);
    };

    addInst(new THREE.BoxGeometry(0.82, 0.11, 2.35), redMat, redCurbs, true);
    addInst(new THREE.BoxGeometry(0.82, 0.11, 2.35), whiteMat, whiteCurbs, true);
    addInst(new THREE.BoxGeometry(0.18, 0.34, 6.2), railMat, railSegs, false);
    addInst(new THREE.BoxGeometry(0.16, 0.86, 0.16), postMat, postMats, false);
    // Painted outer tire-barrier cylinders
    addInst(new THREE.CylinderGeometry(0.46, 0.46, 0.4, 10), redMat, tireRed, false);
    addInst(new THREE.CylinderGeometry(0.46, 0.46, 0.4, 10), tireWhite, tireWhite, false);

    // Dark inner tire cores (paired only visually with 1 low-cost rim cap batch at the base)
    const rimCap = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.9, 8),
      tireMat,
      Math.max(1, Math.floor(tireRed.length))
    );
    tireRed.forEach((m, idx) => {
      rimCap.setMatrixAt(idx, m);
    });
    rimCap.instanceMatrix.needsUpdate = true;
    this.group.add(rimCap);

    // Painted zebra crosswalks + flashing amber crossing beacons at ALL 8 open gates!
    this._buildCrossingGates();
  }

  _buildCrossingGates() {
    const zebraMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.78 });
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x525760, roughness: 0.9 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x262b32, roughness: 0.5, metalness: 0.65 });
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.55 });
    const yellowCap = new THREE.MeshStandardMaterial({ color: 0xf0b528, roughness: 0.45 });

    GP_CROSSING_GATES.forEach((gate, gIdx) => {
      const { sample } = this.getNearestTrackSample(gate.x, gate.z);
      if (!sample) return;
      const yaw = Math.atan2(sample.tx, sample.tz);
      const grp = new THREE.Group();
      grp.position.set(sample.x, 0, sample.z);
      grp.rotation.y = yaw;

      // Cross-road apron connecting inner & outer edges cleanly
      const apron = new THREE.Mesh(new THREE.BoxGeometry(TRACK_HALF_WIDTH * 2 + 8.5, 0.035, 8.2), apronMat);
      apron.position.y = 0.005;
      apron.receiveShadow = true;
      grp.add(apron);

      // Crisp white zebra crossing bars across asphalt
      for (let oz = -3.0; oz <= 3.0; oz += 1.2) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(TRACK_HALF_WIDTH * 2 - 1.2, 0.025, 0.62), zebraMat);
        bar.position.set(0, 0.03, oz);
        bar.receiveShadow = true;
        grp.add(bar);
      }

      // Flashing amber crossing warning signposts flanking both outer sides of the gate
      for (const side of [-1, 1]) {
        for (const endZ of [-4.6, 4.6]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 8), poleMat);
          post.position.set(side * (TRACK_HALF_WIDTH + 2.85), 1.8, endZ);
          post.castShadow = true;
          grp.add(post);

          const base = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), yellowCap);
          base.position.set(side * (TRACK_HALF_WIDTH + 2.85), 0.18, endZ);
          grp.add(base);

          const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 0.28), housingMat);
          head.position.set(side * (TRACK_HALF_WIDTH + 2.85), 3.7, endZ);
          grp.add(head);

          // Twin alternating flashing amber lenses (matte bright color swap, zero bloom!)
          const topMat = new THREE.MeshStandardMaterial({ color: 0xf5b828, roughness: 0.28, metalness: 0.1 });
          const botMat = new THREE.MeshStandardMaterial({ color: 0x4b3812, roughness: 0.35, metalness: 0.1 });
          const lTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 10), topMat);
          lTop.rotation.x = Math.PI / 2;
          lTop.position.set(side * (TRACK_HALF_WIDTH + 2.85), 3.9, endZ);
          const lBot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 10), botMat);
          lBot.rotation.x = Math.PI / 2;
          lBot.position.set(side * (TRACK_HALF_WIDTH + 2.85), 3.5, endZ);
          grp.add(lTop, lBot);
          this.crossingBeacons.push({ topMat, botMat, phase: gIdx * 0.7 + (side > 0 ? 0.5 : 0) });

          // Compact solid pole collider so vehicles & walkers respect crossing posts
          if (this.v?.colliders) {
            const wx = sample.x + sample.rx * (side * (TRACK_HALF_WIDTH + 2.85)) + sample.tx * endZ;
            const wz = sample.z + sample.rz * (side * (TRACK_HALF_WIDTH + 2.85)) + sample.tz * endZ;
            this.v.colliders.push({
              x0: wx - 0.28,
              x1: wx + 0.28,
              z0: wz - 0.28,
              z1: wz + 0.28,
              y0: 0,
              y1: 4.0,
              blockCam: false,
              tag: `gp_post_${gate.id}`,
            });
          }
        }
      }

      // Clean crossing sign plaque on one outer post
      const signMat = this.pbr.signTexture('CROSSING GATE', {
        bg: '#1c2430',
        fg: '#faf2dc',
        sub: gate.label.toUpperCase(),
        border: '#f0b528',
        width: 384,
        height: 112,
      });
      const signF = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.76), signMat);
      signF.position.set(TRACK_HALF_WIDTH + 2.85, 4.45, 4.6);
      const signB = signF.clone();
      signB.rotation.y = Math.PI;
      grp.add(signF, signB);

      this.group.add(grp);
    });
  }

  _buildStartFinishAndPitLane() {
    const steel = new THREE.MeshStandardMaterial({ color: 0xc8cfd8, roughness: 0.32, metalness: 0.82 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.52, metalness: 0.35 });
    const crimson = new THREE.MeshStandardMaterial({ color: 0xb2222e, roughness: 0.42 });
    const gold = this.pbr.brass();

    // 1. Iconic Start/Finish Overhead Gantry spanning x = 0, z = 88.5..103.5
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, 96);
    for (const sz of [-7.8, 7.8]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.4, 0.95), steel);
      col.position.set(0, 3.7, sz);
      col.castShadow = true;
      gantry.add(col);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), dark);
      base.position.set(0, 0.3, sz);
      gantry.add(base);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, 16.8), dark);
    bridge.position.set(0, 7.1, 0);
    bridge.castShadow = true;
    gantry.add(bridge);

    const bannerMat = this.pbr.signTexture("JEETU'S WORLD GRAND PRIX", {
      bg: '#141a24',
      fg: '#faf2dc',
      sub: 'START · FINISH  ·  MONACO PERIMETER CIRCUIT',
      border: '#d9ab43',
      width: 1024,
      height: 160,
    });
    for (const sx of [-0.72, 0.72]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 1.25), bannerMat);
      face.position.set(sx, 7.1, 0);
      face.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      gantry.add(face);
    }

    // F1 5-Light Start Pod housing (crisp daylight matte lenses driven by countdown)
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 5.2), dark);
    pod.position.set(-0.2, 6.05, 0);
    gantry.add(pod);
    this.gantryLights = [];
    for (let i = 0; i < 5; i++) {
      const lm = new THREE.MeshStandardMaterial({ color: 0x2b1214, roughness: 0.25, metalness: 0.15 });
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12), lm);
      l.rotation.z = Math.PI / 2;
      l.position.set(-0.52, 6.05, -1.8 + i * 0.9);
      l.userData.dynamic = true;
      gantry.add(l);
      this.gantryLights.push(lm);
    }
    this.group.add(gantry);

    // 2. Pit Lane & 3 Open Racing Team Garages (shifted east of South Connector: x: 4..58, z: 82..88.5)
    const pitApron = new THREE.Mesh(
      new THREE.BoxGeometry(52, 0.04, 6.8),
      new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.76, metalness: 0.06 })
    );
    pitApron.position.set(28, -0.004, 85.4);
    pitApron.receiveShadow = true;
    this.group.add(pitApron);

    const bayColors = ['#a8222e', '#d9a120', '#1d5da8'];
    const bayNames = ['ROSSO SCUDERIA', 'GIALLO CORSA', 'AZURE RACING'];
    bayColors.forEach((col, i) => {
      const bx = 11 + i * 14.5;
      const g = new THREE.Group();
      g.position.set(bx, 0, 83.2);
      // Floor pad
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(11.4, 0.08, 6.0),
        new THREE.MeshStandardMaterial({ map: this._makeCheckeredTex(), roughness: 0.68 })
      );
      floor.position.y = 0.02;
      floor.receiveShadow = true;
      g.add(floor);
      // Back & side walls (open south toward track)
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.78 });
      const teamMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: 0.45, metalness: 0.12 });
      const back = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.2, 0.35), wallMat);
      back.position.set(0, 2.1, -2.85);
      back.castShadow = true;
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 6.0), wallMat);
      wL.position.set(-5.52, 2.1, 0);
      const wR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 6.0), wallMat);
      wR.position.set(5.52, 2.1, 0);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.38, 6.8), teamMat);
      roof.position.set(0, 4.35, 0.1);
      roof.castShadow = true;
      const fascia = new THREE.Mesh(
        new THREE.PlaneGeometry(10.8, 0.85),
        this.pbr.signTexture(bayNames[i], { bg: col, fg: '#fff8ec', border: '#e5be60', width: 512, height: 96 })
      );
      fascia.position.set(0, 4.36, 3.52);
      // Red tool chest + tire stack inside each pit garage
      const chest = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 0.72), crimson);
      chest.position.set(-3.4, 0.6, -2.1);
      const tStack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.9 })
      );
      tStack.position.set(3.8, 0.62, -1.9);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.24, 10), gold);
      rim.position.set(3.8, 0.62, -1.9);
      g.add(back, wL, wR, roof, fascia, chest, tStack, rim);
      this.group.add(g);
    });
  }

  _buildGrandstandAndPodium() {
    const stone = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.82 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.48, metalness: 0.65 });
    const roofCrimson = new THREE.MeshStandardMaterial({ color: 0x9e2432, roughness: 0.68 });
    const roofCream = new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.72 });
    const gold = this.pbr.brass();

    // 1. 2-Tier VIP Grandstand overlooking Start/Finish straight (x: -24..+24, z: 109.5)
    const gs = new THREE.Group();
    gs.position.set(0, 0, 111.0);
    for (let tier = 0; tier < 5; tier++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(46, 0.85, 2.0), stone);
      step.position.set(0, 0.42 + tier * 0.85, tier * 1.4 - 2.4);
      step.receiveShadow = true;
      gs.add(step);
    }
    // Roof canopy + steel columns
    for (const cx of [-21, -7, 7, 21]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.45), darkSteel);
      col.position.set(cx, 3.8, 4.1);
      gs.add(col);
    }
    for (let i = 0; i < 8; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(5.9, 0.24, 9.6),
        i % 2 === 0 ? roofCrimson : roofCream
      );
      strip.position.set(-20.6 + i * 5.9, 7.55, 0.3);
      strip.rotation.x = 0.14;
      strip.castShadow = true;
      gs.add(strip);
    }
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 1.4),
      this.pbr.signTexture("JEETU'S WORLD GRANDSTAND", { bg: '#182436', fg: '#f8eed4', sub: 'VIP TERRACE · ROYAL BOX', border: '#e5b84b', width: 640, height: 112 })
    );
    sign.position.set(0, 7.1, -4.48);
    sign.rotation.y = Math.PI;
    gs.add(sign);

    // Instanced colorful spectator silhouettes filling the grandstand!
    const specGeo = new THREE.CapsuleGeometry(0.24, 0.56, 4, 8);
    const specMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    const count = 150;
    const specs = new THREE.InstancedMesh(specGeo, specMat, count);
    const palette = [0xc93b47, 0x2f6e9e, 0xe8a838, 0x36825b, 0x7b4c9e, 0xe85a8c, 0xf5efe2];
    let idx = 0;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 30; col++) {
        this._dummy.position.set(
          -21.0 + col * 1.45 + (row % 2) * 0.4,
          1.25 + row * 0.85,
          row * 1.4 - 2.4
        );
        this._dummy.rotation.set(0, 0, 0);
        this._dummy.scale.setScalar(0.82 + ((idx * 17) % 10) * 0.025);
        this._dummy.updateMatrix();
        specs.setMatrixAt(idx, this._dummy.matrix);
        this._tmpColor.setHex(palette[(idx * 3 + row) % palette.length]);
        specs.setColorAt(idx, this._tmpColor);
        idx++;
      }
    }
    specs.instanceMatrix.needsUpdate = true;
    if (specs.instanceColor) specs.instanceColor.needsUpdate = true;
    gs.add(specs);
    this.group.add(gs);

    // 2. Victory Podium overlooking Pit Exit (x: 52.5, z: 86.2)
    const pod = new THREE.Group();
    pod.position.set(52.5, 0, 86.2);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.35, 4.6), stone);
    deck.position.y = 0.175;
    pod.add(deck);
    const steps = [
      [0, 1.3, '#f5efe2', '1'],
      [-2.2, 0.92, '#dfe3e8', '2'],
      [2.2, 0.65, '#cfa074', '3'],
    ];
    steps.forEach(([sx, sh, bg, num]) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, sh, 1.9),
        this.pbr.signTexture(num, { bg, fg: '#1e242b', border: '#c49642', width: 128, height: 128 })
      );
      m.position.set(sx, 0.35 + sh * 0.5, 0);
      m.castShadow = true;
      pod.add(m);
    });
    // Gleaming Gold Grand Prix Cup atop P1!
    const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.18, 12), darkSteel);
    cupBase.position.set(0, 1.74, 0);
    const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.32, 10), gold);
    cupStem.position.set(0, 1.98, 0);
    const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.12, 0.42, 14), gold);
    cupBowl.position.set(0, 2.34, 0);
    pod.add(cupBase, cupStem, cupBowl);
    this.group.add(pod);
  }

  _buildCheckpointArches() {
    const steel = new THREE.MeshStandardMaterial({ color: 0xc8cfd8, roughness: 0.35, metalness: 0.78 });
    const sectorUs = [0.25, 0.50, 0.75];
    const labels = ['SECTOR 1', 'SECTOR 2', 'SECTOR 3'];

    // Store ordered checkpoints: idx 0 = Sector 1 (u=0.25), 1 = Sector 2 (u=0.50), 2 = Sector 3 (u=0.75)
    sectorUs.forEach((u, i) => {
      const p = this.curve.getPointAt(u);
      const t = this.curve.getTangentAt(u).normalize();
      const yaw = Math.atan2(t.x, t.z);
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = yaw;
      for (const sx of [-6.8, 6.8]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.8, 0.55), steel);
        post.position.set(sx, 2.9, 0);
        g.add(post);
      }
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(14.2, 0.95, 0.65),
        this.pbr.signTexture(labels[i], { bg: '#b2222e', fg: '#fff8ec', border: '#e5be60', width: 512, height: 96 })
      );
      beam.position.set(0, 5.6, 0);
      g.add(beam);
      this.group.add(g);
      this.checkpoints.push({ idx: i, u, x: p.x, z: p.z, tx: t.x, tz: t.z });
    });
  }

  _buildBoostPads() {
    const padTex = this._makeBoostPadTex();
    const padMat = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.38, metalness: 0.15 });
    const padGeo = new THREE.PlaneGeometry(3.8, 6.4);
    const boostUs = [0.09, 0.22, 0.38, 0.54, 0.70, 0.87];
    boostUs.forEach((u, i) => {
      const p = this.curve.getPointAt(u);
      const t = this.curve.getTangentAt(u).normalize();
      const yaw = Math.atan2(t.x, t.z);
      const mesh = new THREE.Mesh(padGeo, padMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -yaw;
      mesh.position.set(p.x, 0.025, p.z);
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.boostPads.push({ id: `boost_${i}`, u, x: p.x, z: p.z, tx: t.x, tz: t.z });
    });
  }

  _buildTrophyStars() {
    // 8 collectible Golden Trophy Stars positioned neatly along the spline racing line
    const starUs = [0.13, 0.20, 0.31, 0.42, 0.52, 0.63, 0.76, 0.90];
    const gold = this.pbr.brass();
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xe5be4e, roughness: 0.3, metalness: 0.82 });

    // 5-point crisp extruded gold star geometry shared across all 8 collectibles!
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.68 : 0.31;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.05,
      bevelThickness: 0.05,
    });
    starGeo.center();
    const ringGeo = new THREE.TorusGeometry(0.95, 0.06, 8, 22);

    starUs.forEach((u, i) => {
      const p = this.curve.getPointAt(u);
      const g = new THREE.Group();
      g.position.set(p.x, 1.35, p.z);
      const starMesh = new THREE.Mesh(starGeo, gold);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.92;
      g.add(starMesh, ring);
      this.group.add(g);
      this.stars.push({
        id: `gp_star_${i + 1}`,
        u,
        x: p.x,
        z: p.z,
        group: g,
        starMesh,
        collected: false,
      });
    });
  }

  _buildPerimeterCypress() {
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.2, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4332, roughness: 0.92 });
    const leafGeo = new THREE.ConeGeometry(1.5, 6.2, 7);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e44, roughness: 0.85 });

    const spots = [];
    for (let i = 0; i < this.samples.length; i += 5) {
      const s = this.samples[i];
      const tx = s.x + s.rx * (TRACK_HALF_WIDTH + 9.0 + (i % 3) * 3.5);
      const tz = s.z + s.rz * (TRACK_HALF_WIDTH + 9.0 + (i % 3) * 3.5);
      // Avoid crowding directly behind the VIP Grandstand OR landing on bridges/roads/rails/gates!
      if (Math.abs(tx) < 28 && tz > 100 && tz < 126) continue;
      if (!isClearForTree(tx, tz, 2.2)) continue;
      spots.push([tx, tz, 0.85 + (i % 4) * 0.16]);
    }

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, spots.length);
    const shades = [0x3b6e44, 0x4b7f48, 0x2e5c3a, 0x578c4d];
    spots.forEach(([x, z, sc], i) => {
      this._dummy.position.set(x, 1.1 * sc, z);
      this._dummy.rotation.set(0, i * 0.7, 0);
      this._dummy.scale.setScalar(sc);
      this._dummy.updateMatrix();
      trunks.setMatrixAt(i, this._dummy.matrix);

      this._dummy.position.set(x, 4.4 * sc, z);
      this._dummy.updateMatrix();
      leaves.setMatrixAt(i, this._dummy.matrix);
      this._tmpColor.setHex(shades[i % shades.length]);
      leaves.setColorAt(i, this._tmpColor);
    });
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    this.group.add(trunks, leaves);
  }

  _buildPodiumConfetti() {
    const count = 90;
    const geo = new THREE.PlaneGeometry(0.28, 0.16);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.visible = false;
    const cols = [0xf2b724, 0xc92a38, 0x2f6e9e, 0xfaf6ee, 0x38a368];
    for (let i = 0; i < count; i++) {
      this._tmpColor.setHex(cols[i % cols.length]);
      im.setColorAt(i, this._tmpColor);
      this.confettiData.push({
        x: 47 + Math.random() * 11,
        y: 3 + Math.random() * 9,
        z: 82 + Math.random() * 9,
        vy: 1.5 + Math.random() * 2.0,
        ph: Math.random() * Math.PI * 2,
      });
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    this.confetti = im;
    this.group.add(im);
  }

  _makeMiniRaceCar(bodyHex, stripeHex, ghost = false) {
    const g = new THREE.Group();
    g.userData.dynamic = true;
    const mat = ghost
      ? new THREE.MeshStandardMaterial({
          color: 0xf6c945,
          roughness: 0.28,
          metalness: 0.35,
          transparent: true,
          opacity: 0.42,
        })
      : new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.24, metalness: 0.32 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: ghost ? 0xffffff : 0x1a2634,
      roughness: 0.12,
      metalness: 0.5,
      transparent: ghost,
      opacity: ghost ? 0.32 : 1.0,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: ghost ? 0xd9a724 : 0x181b21,
      roughness: 0.82,
      transparent: ghost,
      opacity: ghost ? 0.38 : 1.0,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.62, 4.35), mat);
    body.position.y = 0.56;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.34, 1.0), mat);
    nose.position.set(0, 0.42, 2.25);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 1.95), glassMat);
    cabin.position.set(0, 0.98, -0.15);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.64, 4.4),
      new THREE.MeshStandardMaterial({
        color: stripeHex,
        roughness: 0.3,
        transparent: ghost,
        opacity: ghost ? 0.35 : 1.0,
      })
    );
    stripe.position.y = 0.58;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.42), darkMat);
    wing.position.set(0, 1.08, -2.02);
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.28, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.96, 1.32], [0.96, 1.32], [-0.98, -1.3], [0.98, -1.3]]) {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.position.set(wx, 0.34, wz);
      g.add(w);
    }
    g.add(body, nose, cabin, stripe, wing);
    g.traverse((o) => {
      o.userData.dynamic = true;
      o.castShadow = false;
    });
    return g;
  }

  _buildRivalsAndGhost() {
    const specs = [
      { id: 'rival_emerald', name: 'Scuderia Emerald', color: '#1b8a5a', stripe: '#f5be38', u: 0.04, speed: 17.8, lane: -2.4 },
      { id: 'rival_cobalt', name: 'Cobalt Corsa GT', color: '#2b4fa8', stripe: '#faf6ee', u: 0.14, speed: 16.4, lane: 2.3 },
    ];
    this.rivals = specs.map((sp) => {
      const mesh = this._makeMiniRaceCar(sp.color, sp.stripe, false);
      this.group.add(mesh);
      return { ...sp, x: 0, z: 0, yaw: 0, mesh };
    });

    this.ghostCar = this._makeMiniRaceCar('#f6c945', '#ffffff', true);
    this.ghostCar.visible = false;
    this.group.add(this.ghostCar);
  }

  _buildTrackFxPools() {
    // 1. Ring-buffered asphalt tire skid marks (1 draw call!)
    const skidCount = 180;
    const skidGeo = new THREE.PlaneGeometry(0.34, 0.95);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x15171b,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this._skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, skidCount);
    this._skidMesh.userData.dynamic = true;
    this._skidMesh.frustumCulled = false;
    this._dummy.scale.setScalar(0);
    this._dummy.updateMatrix();
    for (let i = 0; i < skidCount; i++) this._skidMesh.setMatrixAt(i, this._dummy.matrix);
    this._skidMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this._skidMesh);

    // 2. Ring-buffered daylight tire drift smoke puffs (1 draw call!)
    const smokeCount = 48;
    const smokeGeo = new THREE.SphereGeometry(0.32, 7, 6);
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0xf4f0e8,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this._smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, smokeCount);
    this._smokeMesh.userData.dynamic = true;
    this._smokeMesh.frustumCulled = false;
    this._smokeData = [];
    for (let i = 0; i < smokeCount; i++) {
      this._smokeMesh.setMatrixAt(i, this._dummy.matrix);
      this._smokeData.push({ x: 0, y: -10, z: 0, vy: 0, life: 0, maxLife: 0.65 });
    }
    this._smokeMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this._smokeMesh);
  }

  setGantryCountdown(litCount = 0, green = false) {
    if (!this.gantryLights.length) return;
    this.gantryLights.forEach((mat, i) => {
      if (green) mat.color.setHex(0x28b852);
      else if (i < litCount) mat.color.setHex(0xe8242e);
      else mat.color.setHex(0x2b1214);
    });
  }

  addSkidMark(x, z, yaw) {
    if (!this._skidMesh) return;
    this._dummy.position.set(x, 0.028, z);
    this._dummy.rotation.set(0, yaw, 0);
    this._dummy.scale.set(1, 1, 1);
    this._dummy.updateMatrix();
    this._skidMesh.setMatrixAt(this._skidCursor, this._dummy.matrix);
    this._skidCursor = (this._skidCursor + 1) % this._skidMesh.count;
    this._skidMesh.instanceMatrix.needsUpdate = true;
  }

  spawnDriftSmoke(x, z) {
    if (!this._smokeMesh) return;
    const p = this._smokeData[this._smokeCursor];
    p.x = x + (Math.random() - 0.5) * 0.35;
    p.y = 0.24;
    p.z = z + (Math.random() - 0.5) * 0.35;
    p.vy = 0.9 + Math.random() * 0.6;
    p.maxLife = 0.55 + Math.random() * 0.25;
    p.life = p.maxLife;
    this._smokeCursor = (this._smokeCursor + 1) % this._smokeData.length;
  }

  updateGhostPose(pose) {
    if (!this.ghostCar) return;
    if (!pose) {
      this.ghostCar.visible = false;
      return;
    }
    this.ghostCar.visible = true;
    this.ghostCar.position.set(pose.x, 0.02, pose.z);
    this.ghostCar.rotation.y = pose.yaw;
  }

  syncStars(collectedIds) {
    for (const s of this.stars) {
      const done = collectedIds.has(s.id);
      s.collected = done;
      s.group.visible = !done;
    }
  }

  /** Fast nearest-spline sample check to detect on-track driving & keep cars inside guardrails. */
  getNearestTrackSample(x, z) {
    let best = null;
    let bestD2 = Infinity;
    for (let i = 0; i < this.samples.length; i++) {
      const s = this.samples[i];
      const dx = x - s.x;
      const dz = z - s.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = s;
      }
    }
    return { sample: best, dist: Math.sqrt(bestD2) };
  }

  isOnTrackArea(x, z) {
    if (x >= -10 && x <= 2 && z >= 76 && z <= 96) return true;
    if (x >= -103 && x <= -72 && z >= 25 && z <= 37) return true;
    return this.getNearestTrackSample(x, z).dist <= TRACK_HALF_WIDTH + 4.5;
  }

  update(dt, t, confettiOn = false) {
    // Smooth spinning animation on uncollected Trophy Stars
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      if (!s.collected) {
        s.starMesh.rotation.y = t * 2.2 + i * 0.8;
        s.starMesh.position.y = Math.sin(t * 2.8 + i) * 0.14;
      }
    }

    // Alternating flashing amber warning lights on all 8 open crossing gates
    if (this.crossingBeacons.length) {
      for (let i = 0; i < this.crossingBeacons.length; i++) {
        const cb = this.crossingBeacons[i];
        const on = Math.sin(t * 5.2 + cb.phase) >= 0;
        cb.topMat.color.setHex(on ? 0xffbf2e : 0x4d3a14);
        cb.botMat.color.setHex(on ? 0x4d3a14 : 0xffbf2e);
      }
    }

    // Live AI Rival Supercars cruising the perimeter spline
    if (this.rivals.length && this.samples.length) {
      const n = this.samples.length;
      for (let i = 0; i < this.rivals.length; i++) {
        const rv = this.rivals[i];
        rv.u = (rv.u + (rv.speed * dt) / this.trackLength) % 1;
        const fIdx = rv.u * n;
        const i0 = Math.floor(fIdx) % n;
        const i1 = (i0 + 1) % n;
        const alpha = fIdx - Math.floor(fIdx);
        const s0 = this.samples[i0];
        const s1 = this.samples[i1];
        const sx = s0.x + (s1.x - s0.x) * alpha;
        const sz = s0.z + (s1.z - s0.z) * alpha;
        const tx = s0.tx + (s1.tx - s0.tx) * alpha;
        const tz = s0.tz + (s1.tz - s0.tz) * alpha;
        const rx = s0.rx + (s1.rx - s0.rx) * alpha;
        const rz = s0.rz + (s1.rz - s0.rz) * alpha;
        rv.x = sx + rx * rv.lane;
        rv.z = sz + rz * rv.lane;
        rv.yaw = Math.atan2(tx, tz);
        rv.mesh.position.set(rv.x, 0, rv.z);
        rv.mesh.rotation.y = rv.yaw;
      }
    }

    // Update daylight tire drift smoke puffs
    if (this._smokeMesh) {
      let dirty = false;
      for (let i = 0; i < this._smokeData.length; i++) {
        const p = this._smokeData[i];
        if (p.life > 0) {
          p.life -= dt;
          p.y += p.vy * dt;
          const k = Math.max(0, p.life / p.maxLife);
          const sc = (1.35 - k * 0.75) * (k > 0.01 ? 1 : 0);
          this._dummy.position.set(p.x, p.y, p.z);
          this._dummy.rotation.set(0, 0, 0);
          this._dummy.scale.setScalar(sc);
          this._dummy.updateMatrix();
          this._smokeMesh.setMatrixAt(i, this._dummy.matrix);
          dirty = true;
        }
      }
      if (dirty) this._smokeMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.confetti) {
      this.confetti.visible = confettiOn;
      if (confettiOn) {
        for (let i = 0; i < this.confettiData.length; i++) {
          const p = this.confettiData[i];
          p.y -= p.vy * dt;
          if (p.y < 0.5) p.y = 11 + Math.random() * 2;
          this._dummy.position.set(p.x + Math.sin(t * 2.2 + p.ph) * 0.4, p.y, p.z);
          this._dummy.rotation.set(t * 2.6 + p.ph, t * 1.9, p.ph);
          this._dummy.scale.setScalar(1);
          this._dummy.updateMatrix();
          this.confetti.setMatrixAt(i, this._dummy.matrix);
        }
        this.confetti.instanceMatrix.needsUpdate = true;
      }
    }
  }
}
