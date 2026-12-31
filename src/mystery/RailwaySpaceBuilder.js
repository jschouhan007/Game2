import * as THREE from 'three';
import { createJaiuuRig } from '../scenes/Characters.js';

/**
 * MARIGOLD GRAND RAILWAY STATION · VINTAGE BRASS-AND-GLASS SPACE EXPRESS ·
 * OUTER SPACE CORRIDOR · EMERALD GREENERY PLANET WITH JAIUU
 *
 * Crisp bright daylight PBR on Earth & Verdant Planet, clean indigo-starlit
 * solar lighting in Space. Zero fog, zero bloom, zero emissive blowout.
 */

export const STATION_X = 138;
export const TRACK_X = 143.2;
export const PLATFORM_BOARD_POS = { x: 139.6, y: 0.95, z: 2.0 };
export const PLANET_RETURN_POS = { x: -3.2, y: 0, z: 2.5 };
export const PLANET_JAIUU_POS = { x: 0, y: 0.36, z: -27.5 };

function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export class RailwaySpaceBuilder {
  constructor(venue, scene) {
    this.v = venue;
    this.root = venue.root;
    this.scene = scene || venue.scene || venue.root;

    // Top-level isolated scene groups
    this.stationGroup = new THREE.Group();
    this.stationGroup.name = 'MarigoldGrandStation';
    this.root.add(this.stationGroup);

    this.spaceGroup = new THREE.Group();
    this.spaceGroup.name = 'SpaceJourneyScene';
    this.spaceGroup.visible = false;
    this.scene.add(this.spaceGroup);

    this.planetGroup = new THREE.Group();
    this.planetGroup.name = 'EmeraldGreeneryPlanet';
    this.planetGroup.visible = false;
    this.scene.add(this.planetGroup);

    // Express train lives in whichever scene group is active
    this.expressGroup = new THREE.Group();
    this.expressGroup.name = 'BrassGlassSpaceExpress';

    // Animatable handles
    this.wheelGroups = [];
    this.rodGroups = [];
    this.boosterRings = [];
    this.doorLeft = null;
    this.doorRight = null;
    this.clockHands = []; // { h, m }
    this.semaphoreArm = null;
    this.boosterRibbonGroup = null;
    this.earthMesh = null;
    this.earthClouds = null;
    this.emeraldGlobe = null;
    this.pollenPoints = null;
    this.planetJaiuu = null;
    this.planetJaiuuWatch = null;
    this.reunionWave = false;
    this.launchCurve = null;

    this._mats = {};
    this._tex = {};
    this._initMaterials();
    this._buildStation();
    this._buildTrackAndLaunchTrestle();
    this._buildSpaceExpress();
    this._buildSpaceEnvironment();
    this._buildEmeraldPlanet();

    // Park train cleanly on Track 1 beside Platform 1
    this.parkTrainAtStation();
  }

  _initMaterials() {
    this._tex.brick = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#9c5244';
      ctx.fillRect(0, 0, w, h);
      const bh = 16;
      for (let y = 0; y < h; y += bh) {
        const off = ((y / bh) % 2) * 24;
        for (let x = -24; x < w + 24; x += 48) {
          ctx.fillStyle = ((x + y) % 3 === 0 ? '#8e4638' : '#a85a4a');
          ctx.fillRect(x + off + 1, y + 1, 46, bh - 2);
        }
        ctx.fillStyle = '#d9ccb8';
        ctx.fillRect(0, y, w, 1.5);
      }
    }, 3, 2);

    this._tex.platform = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#cfc5b4';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 64; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(90,82,70,0.06)' : 'rgba(255,250,240,0.08)';
        ctx.fillRect((i * 43) % w, (i * 29) % h, 26, 26);
      }
      ctx.strokeStyle = 'rgba(100,90,76,0.22)';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      for (let x = 0; x < w; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
    }, 4, 14);

    this._tex.ballast = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#6c6860';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        const s = 2 + (i % 4);
        const shade = 75 + (i * 19) % 68;
        ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 5})`;
        ctx.fillRect((i * 37) % w, (i * 61) % h, s, s);
      }
    }, 2, 32);

    this._tex.timetable = makeCanvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#1f2329';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c89b46';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#f2c14e';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('MARIGOLD GRAND TERMINAL', w / 2, 52);
      ctx.strokeStyle = '#755c28';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(30, 68); ctx.lineTo(w - 30, 68); ctx.stroke();
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#faf6ee';
      ctx.fillText('001  VERDANT PLANET', 38, 114);
      ctx.fillStyle = '#73e09f';
      ctx.textAlign = 'right';
      ctx.fillText('BOARDING', w - 38, 114);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#d4c8b4';
      ctx.fillText('002  MOONLIGHT RIDGE', 38, 158);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f2c14e';
      ctx.fillText('21:40', w - 38, 158);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#d4c8b4';
      ctx.fillText('003  AURORA STATION', 38, 202);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#d4c8b4';
      ctx.fillText('22:15', w - 38, 202);
    });

    this._tex.clock = makeCanvasTex(256, 256, (ctx, w, h) => {
      const cx = w / 2, cy = h / 2, r = w * 0.44;
      ctx.fillStyle = '#faf4e6';
      ctx.fillRect(0, 0, w, h);
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#fffaf0'; ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = '#a87d2e'; ctx.stroke();
      ctx.fillStyle = '#1e242b';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const nums = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(nums[i], cx + Math.cos(a) * (r * 0.78), cy + Math.sin(a) * (r * 0.78));
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r * 0.92), cy + Math.sin(a) * (r * 0.92));
        ctx.lineTo(cx + Math.cos(a) * (r * 0.98), cy + Math.sin(a) * (r * 0.98));
        ctx.lineWidth = 3; ctx.strokeStyle = '#2d323a'; ctx.stroke();
      }
    });

    this._tex.earth = makeCanvasTex(512, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#eef6fc');
      g.addColorStop(0.14, '#246fb5');
      g.addColorStop(0.5, '#195c9c');
      g.addColorStop(0.86, '#246fb5');
      g.addColorStop(1, '#eef6fc');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#4e9c58';
      const continents = [
        [95, 95, 42, 34], [140, 155, 28, 42], [250, 90, 62, 32],
        [270, 145, 36, 46], [360, 100, 66, 36], [420, 175, 28, 22],
      ];
      continents.forEach(([x, y, rx, ry]) => {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6fb064';
        ctx.beginPath(); ctx.ellipse(x + 8, y - 4, rx * 0.5, ry * 0.45, -0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4e9c58';
      });
    });

    this._tex.grass = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#4e9a50';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) {
        const x = (i * 53) % w, y = (i * 97) % h;
        ctx.fillStyle = i % 3 === 0 ? '#65b55e' : i % 3 === 1 ? '#3f8442' : '#7ac268';
        ctx.fillRect(x, y, 3, 5);
      }
    }, 18, 18);

    this._mats = {
      brick: new THREE.MeshStandardMaterial({ map: this._tex.brick, roughness: 0.85, metalness: 0.04 }),
      stone: new THREE.MeshStandardMaterial({ color: 0xe6dcc9, roughness: 0.78, metalness: 0.04 }),
      platform: new THREE.MeshStandardMaterial({ map: this._tex.platform, roughness: 0.76, metalness: 0.05 }),
      ballast: new THREE.MeshStandardMaterial({ map: this._tex.ballast, roughness: 0.96, metalness: 0.02 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xd0a24a, roughness: 0.28, metalness: 0.86 }),
      copper: new THREE.MeshStandardMaterial({ color: 0x5c9684, roughness: 0.52, metalness: 0.45 }),
      iron: new THREE.MeshStandardMaterial({ color: 0x262b32, roughness: 0.5, metalness: 0.72 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.26, metalness: 0.88 }),
      burgundy: new THREE.MeshStandardMaterial({ color: 0x7d1f2d, roughness: 0.34, metalness: 0.35 }),
      cream: new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.65, metalness: 0.05 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x5e3e28, roughness: 0.82, metalness: 0.05 }),
      sleeper: new THREE.MeshStandardMaterial({ color: 0x453123, roughness: 0.92, metalness: 0.04 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0xdff2fa, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.38, side: THREE.DoubleSide,
      }),
      lampGlass: new THREE.MeshStandardMaterial({ color: 0xfff3cc, roughness: 0.25, metalness: 0.05, emissive: 0xffd27a, emissiveIntensity: 0.22 }),
      ringGlow: new THREE.MeshStandardMaterial({ color: 0x6ce5f5, roughness: 0.22, metalness: 0.2, emissive: 0x42c4df, emissiveIntensity: 0.3 }),
      velvet: new THREE.MeshStandardMaterial({ color: 0xa22839, roughness: 0.88, metalness: 0.02 }),
      yellowLine: new THREE.MeshStandardMaterial({ color: 0xe8b82e, roughness: 0.62, metalness: 0.04 }),
    };
  }

  _buildStation() {
    const g = this.stationGroup;
    const M = this._mats;
    const sx = STATION_X;

    // 1. Stone approach plaza from village side (x: 112..138, z: -26..26)
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(28, 0.12, 52), M.platform);
    plaza.position.set(sx - 12, 0.05, 0);
    plaza.receiveShadow = true;
    g.add(plaza);

    // Arched brass-and-stone pedestrian footbridge spanning East Grand Prix straight (x: 98..118, z: 30)
    const bridge = new THREE.Group();
    bridge.position.set(108, 0, 30);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.45, 3.8), M.stone);
    deck.position.set(0, 6.2, 0);
    deck.castShadow = true; deck.receiveShadow = true;
    bridge.add(deck);
    [-1.8, 1.8].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(22, 1.05, 0.14), M.iron);
      rail.position.set(0, 6.95, rz);
      bridge.add(rail);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(22, 0.12, 0.2), M.brass);
      topBar.position.set(0, 7.5, rz);
      bridge.add(topBar);
    });
    [-10.2, 10.2].forEach((px) => {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.4, 4.4), M.brick);
      tower.position.set(px, 3.2, 0);
      tower.castShadow = true;
      bridge.add(tower);
      for (let i = 0; i < 6; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 3.4), M.stone);
        step.position.set(px + (px < 0 ? -1.8 - i * 0.9 : 1.8 + i * 0.9), 5.6 - i * 0.95, 0);
        bridge.add(step);
      }
    });
    g.add(bridge);

    // 2. Raised Platform 1 (x: 132.5..141.0, z: -26..26, height 0.95m)
    const plat = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.95, 52), M.platform);
    plat.position.set(sx - 1.25, 0.475, 0);
    plat.receiveShadow = true; plat.castShadow = true;
    g.add(plat);

    // Bevelled stone coping & tactile yellow safety edge along track side (+X)
    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 52), M.stone);
    coping.position.set(sx + 2.75, 0.97, 0);
    g.add(coping);
    const safety = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 51.6), M.yellowLine);
    safety.position.set(sx + 2.25, 0.96, 0);
    g.add(safety);

    // Gentle boarding ramps at North & South ends
    [-27.5, 27.5].forEach((rz) => {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.95, 3.4), M.platform);
      ramp.position.set(sx - 1.25, 0.3, rz);
      ramp.rotation.x = rz < 0 ? -0.28 : 0.28;
      g.add(ramp);
    });

    // 3. Station Terminal Building & Ticket Hall (west edge of platform, x: 127.8..133.2)
    const hall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.4, 24), M.brick);
    hall.position.set(sx - 7.8, 2.7, 0);
    hall.castShadow = true; hall.receiveShadow = true;
    g.add(hall);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 24.8), M.stone);
    cornice.position.set(sx - 7.8, 5.45, 0);
    g.add(cornice);
    const hipRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.2, 4), M.copper);
    hipRoof.rotation.y = Math.PI / 4;
    hipRoof.scale.set(1.0, 1.0, 3.9);
    hipRoof.position.set(sx - 7.8, 6.75, 0);
    g.add(hipRoof);

    // Arched brass ticket window & grand doorway facing Platform 1
    [-6, 0, 6].forEach((wz) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.8, 2.4), M.stone);
      frame.position.set(sx - 4.9, 2.4, wz);
      g.add(frame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 1.9), wz === 0 ? M.wood : M.glass);
      glass.position.set(sx - 4.82, 2.3, wz);
      g.add(glass);
      if (wz !== 0) {
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 2.6), M.brass);
        sill.position.set(sx - 4.78, 1.55, wz);
        g.add(sill);
      }
    });

    // Hanging Departure Split-Flap Timetable Board
    const board = new THREE.Group();
    board.position.set(sx - 4.2, 3.85, 0);
    const boardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.65, 3.3),
      new THREE.MeshStandardMaterial({ map: this._tex.timetable, roughness: 0.45, metalness: 0.25 })
    );
    board.add(boardMesh);
    [-1.2, 1.2].forEach((hz) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), M.brass);
      rod.position.set(0, 1.4, hz);
      board.add(rod);
    });
    g.add(board);

    // 4. Grand Station Clock Tower (south-west corner of hall)
    const ctX = sx - 7.8, ctZ = -13.6;
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(4.8, 12.6, 4.8), M.brick);
    towerBase.position.set(ctX, 6.3, ctZ);
    towerBase.castShadow = true;
    g.add(towerBase);
    const band = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.45, 5.3), M.stone);
    band.position.set(ctX, 12.6, ctZ);
    g.add(band);
    const clockBox = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4.2, 4.5), M.stone);
    clockBox.position.set(ctX, 14.9, ctZ);
    clockBox.castShadow = true;
    g.add(clockBox);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 6.2, 4), M.copper);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(ctX, 20.1, ctZ);
    g.add(spire);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.9, 8), M.brass);
    finial.position.set(ctX, 24.0, ctZ);
    g.add(finial);

    // 4 clock faces with live ticking brass hands
    const clockMat = new THREE.MeshStandardMaterial({ map: this._tex.clock, roughness: 0.4, metalness: 0.05 });
    [
      [0, 0, 2.3, 0],
      [0, 0, -2.3, Math.PI],
      [2.3, 0, 0, Math.PI / 2],
      [-2.3, 0, 0, -Math.PI / 2],
    ].forEach(([dx, dy, dz, ry]) => {
      const faceHolder = new THREE.Group();
      faceHolder.position.set(ctX + dx, 14.9 + dy, ctZ + dz);
      faceHolder.rotation.y = ry;
      const face = new THREE.Mesh(new THREE.CircleGeometry(1.55, 28), clockMat);
      faceHolder.add(face);
      const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.06), M.iron);
      hHand.position.set(0, 0.32, 0.05);
      const hPiv = new THREE.Group(); hPiv.add(hHand); faceHolder.add(hPiv);
      const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.15, 0.06), M.brass);
      mHand.position.set(0, 0.5, 0.08);
      const mPiv = new THREE.Group(); mPiv.add(mHand); faceHolder.add(mPiv);
      this.clockHands.push({ h: hPiv, m: mPiv });
      g.add(faceHolder);
    });

    // 5. Ornate Victorian Iron-and-Glass Train Shed Canopy covering Platform & Track
    for (let z = -22; z <= 22; z += 11) {
      [-3.9, 2.2].forEach((ox) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.9, 10), M.iron);
        col.position.set(sx + ox, 3.4, z);
        col.castShadow = true;
        g.add(col);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.28, 10), M.brass);
        cap.position.set(sx + ox, 5.75, z);
        g.add(cap);
      });
      // Arched iron rib spanning platform + track
      const arch = new THREE.Mesh(new THREE.TorusGeometry(6.1, 0.14, 8, 28, Math.PI), M.iron);
      arch.position.set(sx + 2.2, 5.6, z);
      g.add(arch);
      // Hanging brass globe lantern
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 6), M.brass);
      chain.position.set(sx - 0.85, 5.3, z);
      g.add(chain);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), M.lampGlass);
      globe.position.set(sx - 0.85, 4.82, z);
      g.add(globe);
    }
    // Glass skylight canopy roof
    const glassRoof = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 47, 20, 1, true, 0, Math.PI), M.glass);
    glassRoof.rotation.z = Math.PI / 2;
    glassRoof.rotation.y = Math.PI / 2;
    glassRoof.position.set(sx + 2.2, 5.62, 0);
    g.add(glassRoof);

    // 6. Platform Benches, Brass Luggage Trolley, Vintage Suitcases, Station Bell
    [-16, -6, 12].forEach((bz) => {
      const bench = new THREE.Group();
      bench.position.set(sx - 2.6, 0.95, bz);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 2.2), M.wood);
      seat.position.y = 0.45; bench.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 2.2), M.wood);
      back.position.set(-0.28, 0.78, 0); back.rotation.z = -0.14; bench.add(back);
      [-0.9, 0.9].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.08), M.iron);
        leg.position.set(0, 0.23, lz); bench.add(leg);
      });
      g.add(bench);
    });

    // Brass Station Bell beside Boarding Spot
    const bellPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8), M.iron);
    bellPost.position.set(sx + 1.5, 2.05, 4.8);
    g.add(bellPost);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 14), M.brass);
    bell.position.set(sx + 1.2, 2.8, 4.8);
    g.add(bell);

    // Wheeled Brass Luggage Trolley with stacked vintage trunks
    const cart = new THREE.Group();
    cart.position.set(sx - 0.8, 0.95, 7.6);
    const cartBed = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 1.8), M.wood);
    cartBed.position.y = 0.28; cart.add(cartBed);
    [[-0.42, -0.7], [0.42, -0.7], [-0.42, 0.7], [0.42, 0.7]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), M.iron);
      wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.18, wz); cart.add(wh);
    });
    const trunkA = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 1.05), M.burgundy);
    trunkA.position.set(0, 0.54, 0.1); cart.add(trunkA);
    const trunkB = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.76), M.brass);
    trunkB.position.set(0, 0.91, 0.05); cart.add(trunkB);
    g.add(cart);

    // Station Name Sign over Platform 1
    const signTex = makeCanvasTex(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#7d1f2d'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d0a24a'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#faf6ee'; ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('MARIGOLD CENTRAL', w / 2, h / 2);
    });
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.72, 4.4),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, metalness: 0.15 })
    );
    sign.position.set(sx + 2.2, 4.9, 0);
    g.add(sign);
  }

  _buildTrackAndLaunchTrestle() {
    const g = this.stationGroup;
    const M = this._mats;
    const tx = TRACK_X;

    // 1. Flat ground track corridor (z: 66 → -115)
    const flatLen = 181;
    const flatMid = (66 - 115) / 2;
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, flatLen), M.ballast);
    ballast.position.set(tx, 0.12, flatMid);
    ballast.receiveShadow = true;
    g.add(ballast);

    // Instanced creosote wooden sleepers
    const sleeperCount = Math.floor(flatLen / 0.85);
    const sleeperGeo = new THREE.BoxGeometry(2.55, 0.14, 0.26);
    const sleepers = new THREE.InstancedMesh(sleeperGeo, M.sleeper, sleeperCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < sleeperCount; i++) {
      dummy.position.set(tx, 0.26, 65 - i * 0.85);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      sleepers.setMatrixAt(i, dummy.matrix);
    }
    sleepers.instanceMatrix.needsUpdate = true;
    sleepers.computeBoundingSphere();
    g.add(sleepers);

    // Twin brushed-steel rails (1.435m standard gauge)
    [-0.72, 0.72].forEach((ox) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, flatLen), M.steel);
      rail.position.set(tx + ox, 0.39, flatMid);
      g.add(rail);
    });

    // South buffer stop at z = 65
    const buf = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 0.4), M.iron);
    buf.position.set(tx, 0.82, 65);
    g.add(buf);
    [-0.72, 0.72].forEach((ox) => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 12), M.brass);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(tx + ox, 0.96, 64.72);
      g.add(disc);
    });

    // Signal Gantry with semaphore arm north of platform
    const gantry = new THREE.Group();
    gantry.position.set(tx, 0, -29);
    const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 8), M.iron);
    gPost.position.set(2.4, 3.1, 0); gantry.add(gPost);
    const gArm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 0.08), M.burgundy);
    gArm.position.set(-0.65, 0, 0);
    const semPiv = new THREE.Group();
    semPiv.position.set(2.4, 5.4, 0.18);
    semPiv.add(gArm);
    gantry.add(semPiv);
    this.semaphoreArm = semPiv;
    g.add(gantry);

    // 2. Curved Skyward Brass Lattice Launch Trestle (z: -115 → -265, y: 0.4 → 96)
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      pts.push(new THREE.Vector3(tx, 0.42 + Math.pow(t, 2.2) * 98, -115 - t * 150));
    }
    this.launchCurve = new THREE.CatmullRomCurve3(pts);

    // Twin elevated brass/steel launch rails
    [-0.72, 0.72].forEach((ox) => {
      const shifted = pts.map((p) => new THREE.Vector3(p.x + ox, p.y, p.z));
      const c = new THREE.CatmullRomCurve3(shifted);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 42, 0.12, 8, false), M.brass);
      g.add(tube);
    });

    // Support trestle towers rising beneath the curved ramp
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      const p = this.launchCurve.getPoint(t);
      const h = p.y - 0.1;
      if (h < 1.2) continue;
      [-1.3, 1.3].forEach((ox) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, h, 8), M.iron);
        leg.position.set(p.x + ox, h / 2, p.z);
        g.add(leg);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 0.5), M.brass);
      beam.position.set(p.x, p.y - 0.25, p.z);
      g.add(beam);
    }
  }

  _buildSpaceExpress() {
    const train = this.expressGroup;
    const M = this._mats;
    // Train faces -Z along the track! Wheel bottoms sit cleanly at y = 0 in local space.

    // ================= 1. LOCOMOTIVE (z: -12.5 .. -1.2) =================
    const loco = new THREE.Group();
    loco.position.set(0, 0, -6.5);

    // Heavy iron chassis frame
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 10.6), M.iron);
    chassis.position.set(0, 1.05, 0);
    chassis.castShadow = true;
    loco.add(chassis);

    // Running boards & slender brass side handrails
    [-1.28, 1.28].forEach((ox) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 8.6), M.burgundy);
      board.position.set(ox, 1.52, -0.5);
      loco.add(board);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 7.6, 8), M.brass);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(ox, 2.38, -0.9);
      loco.add(rail);
    });

    // Bevelled Brass Cowcatcher (11 angled bars at front -Z)
    const catcherBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.18, 0.5), M.brass);
    catcherBase.position.set(0, 0.35, -5.85);
    loco.add(catcherBase);
    for (let i = -5; i <= 5; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.15, 6), M.brass);
      bar.position.set(i * 0.21, 0.65, -5.55);
      bar.rotation.x = 0.58;
      bar.rotation.z = i * 0.045;
      loco.add(bar);
    }

    // Front Buffer Beam + Twin Spring Buffers
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.42, 0.32), M.burgundy);
    beam.position.set(0, 1.05, -5.38);
    loco.add(beam);
    [-0.85, 0.85].forEach((ox) => {
      const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.38, 12), M.brass);
      buf.rotation.x = Math.PI / 2;
      buf.position.set(ox, 1.05, -5.66);
      loco.add(buf);
    });

    // Curved Cylindrical Burgundy Boiler + 6 Riveted Brass Bands
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 6.2, 22), M.burgundy);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 2.38, -1.6);
    boiler.castShadow = true;
    loco.add(boiler);
    for (let i = 0; i < 6; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.035, 0.045, 8, 26), M.brass);
      band.position.set(0, 2.38, -4.3 + i * 1.05);
      loco.add(band);
    }

    // Smokebox Door + Hinges + Brass Handwheel
    const smokebox = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 1.25, 22), M.iron);
    smokebox.rotation.x = Math.PI / 2;
    smokebox.position.set(0, 2.38, -4.7);
    loco.add(smokebox);
    const door = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.iron);
    door.rotation.x = -Math.PI / 2;
    door.position.set(0, 2.38, -5.18);
    loco.add(door);
    const wheelH = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 6, 12), M.brass);
    wheelH.position.set(0, 2.38, -5.96);
    loco.add(wheelH);

    // Tall Flared Brass Chimney Stack
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 1.15, 16), M.iron);
    chimney.position.set(0, 3.85, -4.65);
    loco.add(chimney);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.27, 0.34, 16), M.brass);
    crown.position.set(0, 4.46, -4.65);
    loco.add(crown);

    // Twin Polished Brass Steam & Sand Domes
    [-2.5, -0.5].forEach((dz) => {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 12), M.brass);
      dome.scale.set(1, 1.25, 1);
      dome.position.set(0, 3.42, dz);
      loco.add(dome);
    });

    // Brass Headlamp Housing + Bright Glass Lens
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.42, 16), M.brass);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 3.55, -5.32);
    loco.add(lamp);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14), M.lampGlass);
    lens.rotation.y = Math.PI;
    lens.position.set(0, 3.55, -5.54);
    loco.add(lens);

    // Engine Cab with Arched Brass-Trimmed Windows & Curved Roof
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.45, 3.2), M.burgundy);
    cab.position.set(0, 2.55, 3.0);
    cab.castShadow = true;
    loco.add(cab);
    [-1.39, 1.39].forEach((ox) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 1.6), M.glass);
      win.position.set(ox, 2.95, 3.0);
      loco.add(win);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.72), M.brass);
      sill.position.set(ox, 2.45, 3.0);
      loco.add(sill);
    });
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.22, 3.65), M.iron);
    cabRoof.position.set(0, 3.85, 3.0);
    loco.add(cabRoof);

    // Large Spoked Driving Wheels (3 axles) + Side Connecting Rods
    const makeWheel = (radius) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.08, 8, 20), M.steel);
      tire.rotation.y = Math.PI / 2;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.06, 0.05, 6, 18), M.brass);
      rim.rotation.y = Math.PI / 2;
      wg.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 12), M.burgundy);
      hub.rotation.z = Math.PI / 2;
      wg.add(hub);
      for (let s = 0; s < 6; s++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, radius * 1.82, 0.06), M.brass);
        sp.rotation.x = (s / 6) * Math.PI;
        wg.add(sp);
      }
      return wg;
    };

    [-2.4, -0.4, 1.6].forEach((wz) => {
      [-1.08, 1.08].forEach((wx) => {
        const w = makeWheel(0.76);
        w.position.set(wx, 0.76, wz);
        loco.add(w);
        this.wheelGroups.push(w);
      });
    });
    // Pilot small wheels
    [-4.3, -3.5].forEach((wz) => {
      [-0.95, 0.95].forEach((wx) => {
        const w = makeWheel(0.42);
        w.position.set(wx, 0.42, wz);
        loco.add(w);
        this.wheelGroups.push(w);
      });
    });
    // Animated Connecting Rods
    [-1.24, 1.24].forEach((wx) => {
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 4.35), M.steel);
      rod.position.set(wx, 0.56, -0.4);
      loco.add(rod);
      this.rodGroups.push({ mesh: rod, baseY: 0.56, baseZ: -0.4 });
    });

    train.add(loco);

    // ================= 2. COSMIC TENDER (z: -0.2 .. 4.6) =================
    const tender = new THREE.Group();
    tender.position.set(0, 0, 2.2);
    const tFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.45, 4.8), M.iron);
    tFrame.position.y = 0.85; tender.add(tFrame);
    const tBody = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.75, 4.5), M.burgundy);
    tBody.position.y = 1.95; tBody.castShadow = true; tender.add(tBody);
    const tTrim = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 4.6), M.brass);
    tTrim.position.y = 2.86; tender.add(tTrim);
    // Visible glowing aquamarine cosmic crystal core in tender top!
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 1), M.ringGlow);
    core.position.set(0, 3.05, 0);
    core.scale.set(1.0, 0.65, 1.8);
    tender.add(core);
    for (let i = -2; i <= 2; i++) {
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.045, 6, 16), M.brass);
      cage.position.set(0, 2.95, i * 0.72);
      tender.add(cage);
    }
    [-1.4, 1.4].forEach((wz) => {
      [-0.95, 0.95].forEach((wx) => {
        const w = makeWheel(0.45);
        w.position.set(wx, 0.45, wz);
        tender.add(w);
        this.wheelGroups.push(w);
      });
    });
    train.add(tender);

    // ================= 3. GLASS-DOMED OBSERVATION PARLOR CARRIAGE (z: 5.8 .. 17.6) =================
    const car = new THREE.Group();
    car.position.set(0, 0, 11.7);
    const cFloor = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.38, 11.6), M.iron);
    cFloor.position.y = 0.96; car.add(cFloor);
    // Lower burgundy panels with cream stripe & brass trim
    [-1.34, 1.34].forEach((ox) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 11.4), M.burgundy);
      wall.position.set(ox, 1.72, 0); wall.castShadow = true; car.add(wall);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 11.45), M.cream);
      stripe.position.set(ox, 2.02, 0); car.add(stripe);
      const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 11.5), M.brass);
      brassTrim.position.set(ox, 2.3, 0); car.add(brassTrim);
    });
    // Interior plush carpet, paired velvet seats & walnut side tables
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 10.6), M.velvet);
    carpet.position.set(0, 1.17, 0); car.add(carpet);
    [-3.4, -1.0, 1.4, 3.6].forEach((sz) => {
      [-0.86, 0.86].forEach((sx) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.65, 0.58), M.velvet);
        seat.position.set(sx, 1.48, sz); car.add(seat);
        const table = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.42), M.wood);
        table.position.set(sx, 1.72, sz + 0.52); car.add(table);
        const tinyLamp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), M.lampGlass);
        tinyLamp.position.set(sx, 1.84, sz + 0.52); car.add(tinyLamp);
      });
    });

    // Panoramic Arched Brass-Ribbed Glass Dome Roof
    const domeGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.36, 11.4, 18, 1, true, 0, Math.PI),
      M.glass
    );
    domeGlass.rotation.z = Math.PI / 2;
    domeGlass.rotation.y = Math.PI / 2;
    domeGlass.position.set(0, 2.32, 0);
    car.add(domeGlass);
    for (let rz = -5.6; rz <= 5.6; rz += 1.86) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.37, 0.045, 6, 22, Math.PI), M.brass);
      rib.position.set(0, 2.32, rz);
      car.add(rib);
    }

    // Sliding Vestibule Boarding Doors on Platform Side (-X)
    const dL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.72), M.brass);
    dL.position.set(-1.38, 2.1, -4.65);
    const dR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.72), M.brass);
    dR.position.set(-1.38, 2.1, -3.9);
    car.add(dL); car.add(dR);
    this.doorLeft = dL; this.doorRight = dR;

    // Rear curved observation balcony railing & twin tail lanterns
    const balc = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 6, 18, Math.PI), M.brass);
    balc.rotation.x = Math.PI / 2;
    balc.position.set(0, 2.1, 5.75);
    car.add(balc);
    [-0.9, 0.9].forEach((lx) => {
      const tLamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), M.lampGlass);
      tLamp.position.set(lx, 1.9, 5.92); car.add(tLamp);
    });

    // Carriage bogie wheels
    [-4.0, -2.8, 2.8, 4.0].forEach((wz) => {
      [-0.95, 0.95].forEach((wx) => {
        const w = makeWheel(0.45);
        w.position.set(wx, 0.45, wz);
        car.add(w);
        this.wheelGroups.push(w);
      });
    });

    train.add(car);

    // ================= 4. FOUR ARTICULATED COSMIC BOOSTER RINGS =================
    this.boosterRings = [];
    const ringZPositions = [-8.2, -2.6, 7.6, 14.2];
    ringZPositions.forEach((rz, idx) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, 2.35, rz);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.14, 10, 32), M.brass);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.08, 8, 28), M.ringGlow);
      pivot.add(outer);
      pivot.add(inner);
      // 4 radial strut fins
      for (let f = 0; f < 4; f++) {
        const a = (f / 4) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.3), M.iron);
        fin.position.set(Math.cos(a) * 2.58, Math.sin(a) * 2.58, 0);
        fin.rotation.z = a + Math.PI / 2;
        pivot.add(fin);
      }
      pivot.scale.setScalar(0.68); // tucked tightly when parked on Earth
      train.add(pivot);
      this.boosterRings.push({ pivot, inner, dir: idx % 2 === 0 ? 1 : -1 });
    });

    // Trailing speed ribbon arcs shown only during cosmic flight
    this.boosterRibbonGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.01, 14, 6),
        M.ringGlow
      );
      rib.rotation.x = Math.PI / 2;
      rib.position.set(Math.cos(a) * 2.25, 2.35 + Math.sin(a) * 2.25, 22);
      this.boosterRibbonGroup.add(rib);
    }
    this.boosterRibbonGroup.visible = false;
    train.add(this.boosterRibbonGroup);
  }

  _buildSpaceEnvironment() {
    const sg = this.spaceGroup;
    // Deep crisp indigo sky dome
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(520, 28, 20),
      new THREE.MeshBasicMaterial({ color: 0x0a1428, side: THREE.BackSide })
    );
    sg.add(sky);

    // 2,200 crisp stars
    const pos = new Float32Array(2200 * 3);
    const col = new Float32Array(2200 * 3);
    for (let i = 0; i < 2200; i++) {
      const r = 180 + Math.random() * 290;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const tint = i % 5 === 0 ? [0.7, 0.9, 1] : i % 7 === 0 ? [1, 0.92, 0.72] : [1, 1, 1];
      col[i * 3] = tint[0]; col[i * 3 + 1] = tint[1]; col[i * 3 + 2] = tint[2];
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sg.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1.5, vertexColors: true })));

    // Sunlit Earth globe below & behind
    this.earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(48, 36, 28),
      new THREE.MeshStandardMaterial({ map: this._tex.earth, roughness: 0.75, metalness: 0.05 })
    );
    this.earthMesh.position.set(0, -68, 72);
    sg.add(this.earthMesh);
    this.earthClouds = new THREE.Mesh(
      new THREE.SphereGeometry(48.8, 28, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, wireframe: false })
    );
    this.earthClouds.position.copy(this.earthMesh.position);
    sg.add(this.earthClouds);

    // Moon off to the port flank
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(9.5, 22, 18),
      new THREE.MeshStandardMaterial({ color: 0xd9d4ca, roughness: 0.95 })
    );
    moon.position.set(-76, 36, -90);
    sg.add(moon);

    // Approaching Emerald Greenery Planet ahead (-Z)
    this.emeraldGlobe = new THREE.Mesh(
      new THREE.SphereGeometry(28, 32, 24),
      new THREE.MeshStandardMaterial({ color: 0x3ea466, roughness: 0.68, metalness: 0.05 })
    );
    this.emeraldGlobe.position.set(0, 6, -150);
    sg.add(this.emeraldGlobe);
    const atm = new THREE.Mesh(
      new THREE.SphereGeometry(30.4, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x9ef0d6, transparent: true, opacity: 0.2 })
    );
    this.emeraldGlobe.add(atm);
  }

  _buildEmeraldPlanet() {
    const pg = this.planetGroup;
    const M = this._mats;

    // 1. Bright sunlit Emerald Terrain with rolling hills & flat landing/gazebo plateaus
    const tGeo = new THREE.PlaneGeometry(180, 180, 48, 48);
    tGeo.rotateX(-Math.PI / 2);
    const pArr = tGeo.attributes.position;
    for (let i = 0; i < pArr.count; i++) {
      const x = pArr.getX(i), z = pArr.getZ(i);
      const dLand = Math.hypot(x, z);
      const dGazebo = Math.hypot(x - 0, z + 27.5);
      const dLake = Math.hypot(x - 19, z + 10);
      let y = Math.sin(x * 0.08) * Math.cos(z * 0.07) * 2.2 + Math.sin((x + z) * 0.04) * 1.6;
      // Flatten landing pad
      if (dLand < 15) y *= Math.max(0, (dLand - 11) / 4);
      // Slight gentle terrace rise for Jaiuu's Gazebo
      if (dGazebo < 12) {
        const w = Math.max(0, Math.min(1, (dGazebo - 7) / 5));
        y = y * w + 0.36 * (1 - w);
      }
      // Dip for turquoise mirror lake
      if (dLake < 11.5) y = -0.55;
      pArr.setY(i, y);
    }
    tGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(
      tGeo,
      new THREE.MeshStandardMaterial({ map: this._tex.grass, roughness: 0.88, metalness: 0.02 })
    );
    terrain.receiveShadow = true;
    pg.add(terrain);

    // 2. Ivory Stone Landing Terrace where the Express rests
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(11.8, 12.6, 0.24, 32), M.stone);
    pad.position.set(0, 0.02, 0);
    pad.receiveShadow = true;
    pg.add(pad);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(11.8, 0.14, 8, 42), M.brass);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(0, 0.14, 0);
    pg.add(trim);

    // 3. Shimmering Turquoise Mirror Lake
    const lake = new THREE.Mesh(
      new THREE.CircleGeometry(11.2, 32),
      new THREE.MeshStandardMaterial({ color: 0x3ec8c4, roughness: 0.16, metalness: 0.28 })
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(19, -0.08, -10);
    pg.add(lake);

    // 4. Curved Ivory Stepping-Stone Path from Express Door to Jaiuu's Gazebo
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const sx = Math.sin(t * Math.PI) * 2.4 - (1 - t) * 1.4;
      const sz = -8.5 - t * 14.5;
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75 + (i % 2) * 0.18, 0.85, 0.14, 12),
        M.cream
      );
      stone.position.set(sx, 0.08 + t * 0.28, sz);
      stone.receiveShadow = true;
      pg.add(stone);
    }

    // 5. Lush Alien-Jade Multi-Tier Stylized Trees
    const treeCoords = [
      [-16, -6, 1.15], [-21, -18, 1.35], [-14, -28, 1.0], [-10, -38, 1.4],
      [14, -28, 1.2], [22, -24, 1.35], [26, -34, 1.1], [11, -39, 1.25],
      [-26, 8, 1.15], [24, 10, 1.2], [-18, 16, 1.05], [16, 18, 1.1],
      [-6, -42, 1.5], [4, -44, 1.3],
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f39, roughness: 0.9 });
    const leafA = new THREE.MeshStandardMaterial({ color: 0x2e8f57, roughness: 0.78 });
    const leafB = new THREE.MeshStandardMaterial({ color: 0x52c27a, roughness: 0.74 });
    treeCoords.forEach(([x, z, sc], idx) => {
      const tr = new THREE.Group();
      tr.position.set(x, 0, z);
      tr.scale.setScalar(sc);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 4.2, 8), trunkMat);
      trunk.position.y = 2.0; trunk.castShadow = true; tr.add(trunk);
      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), idx % 2 ? leafA : leafB);
      crown1.position.set(0, 4.8, 0); crown1.scale.set(1.15, 0.78, 1.15); crown1.castShadow = true; tr.add(crown1);
      const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), idx % 2 ? leafB : leafA);
      crown2.position.set(0.6, 5.9, -0.3); tr.add(crown2);
      pg.add(tr);
    });

    // 6. Instanced Crimson-Gold Meadow Wildflowers
    const flowerCount = 180;
    const fGeo = new THREE.ConeGeometry(0.18, 0.28, 6);
    fGeo.rotateX(Math.PI);
    const flowers = new THREE.InstancedMesh(
      fGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }),
      flowerCount
    );
    const fDummy = new THREE.Object3D();
    const fCol = new THREE.Color();
    const palette = [0xf5c84c, 0xeb6480, 0xfaf4e6, 0xff9f5a, 0x86e0c2];
    let placed = 0;
    for (let i = 0; i < flowerCount * 3 && placed < flowerCount; i++) {
      const fx = (Math.random() - 0.5) * 68;
      const fz = (Math.random() - 0.5) * 68 - 10;
      if (Math.hypot(fx, fz) < 12.2) continue;
      if (Math.hypot(fx - 19, fz + 10) < 12.0) continue;
      if (Math.hypot(fx, fz + 27.5) < 4.8) continue;
      fDummy.position.set(fx, 0.25, fz);
      fDummy.scale.setScalar(0.75 + Math.random() * 0.65);
      fDummy.updateMatrix();
      flowers.setMatrixAt(placed, fDummy.matrix);
      fCol.setHex(palette[placed % palette.length]);
      flowers.setColorAt(placed, fCol);
      placed++;
    }
    flowers.count = placed;
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    flowers.computeBoundingSphere();
    pg.add(flowers);

    // 7. Sunlit Arched Brass-and-Ivory Botanical Gazebo for Jaiuu
    const gz = new THREE.Group();
    gz.position.set(PLANET_JAIUU_POS.x, PLANET_JAIUU_POS.y, PLANET_JAIUU_POS.z);
    const gBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.36, 20), M.stone);
    gBase.position.y = 0.02; gBase.receiveShadow = true; gz.add(gBase);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.8, 10), M.cream);
      col.position.set(Math.cos(a) * 3.4, 2.08, Math.sin(a) * 3.4);
      col.castShadow = true; gz.add(col);
      const rib = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.08, 6, 18, Math.PI / 2), M.brass);
      rib.position.y = 3.9;
      rib.rotation.y = a;
      gz.add(rib);
    }
    const gRing = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.14, 8, 28), M.brass);
    gRing.rotation.x = Math.PI / 2;
    gRing.position.y = 3.95;
    gz.add(gRing);
    pg.add(gz);

    // 8. Jaiuu Waiting Beneath the Gazebo Wearing a Detailed Brass Wristwatch!
    const jaiuu = createJaiuuRig();
    jaiuu.root.scale.setScalar(0.62); // real-world 1.72m matching main world
    jaiuu.root.position.set(PLANET_JAIUU_POS.x, PLANET_JAIUU_POS.y + 0.19, PLANET_JAIUU_POS.z);
    jaiuu.root.rotation.y = 0; // faces +Z straight toward Jeetu walking up the path!
    pg.add(jaiuu.root);
    this.planetJaiuu = jaiuu;

    // Attach crisp visible wristwatch onto Jaiuu's left forearm if available
    const lArm = jaiuu.parts?.leftArm || jaiuu.root.children.find((c) => c.position?.x > 0.1);
    const watch = new THREE.Group();
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 14), M.iron);
    strap.rotation.x = Math.PI / 2;
    watch.add(strap);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 14), M.brass);
    dial.position.set(0, 0, 0.11);
    dial.rotation.x = Math.PI / 2;
    watch.add(dial);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.062, 12), M.cream);
    face.position.set(0, 0, 0.135);
    watch.add(face);
    watch.position.set(0, -0.52, 0);
    if (lArm) lArm.add(watch);
    this.planetJaiuuWatch = watch;

    // 9. Gentle Golden Sunlit Pollen Motes drifting across the meadow
    const mPos = new Float32Array(120 * 3);
    for (let i = 0; i < 120; i++) {
      mPos[i * 3] = (Math.random() - 0.5) * 60;
      mPos[i * 3 + 1] = 0.8 + Math.random() * 5.2;
      mPos[i * 3 + 2] = (Math.random() - 0.5) * 60 - 10;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    this.pollenPoints = new THREE.Points(
      mGeo,
      new THREE.PointsMaterial({ color: 0xffe885, size: 0.24, transparent: true, opacity: 0.78 })
    );
    pg.add(this.pollenPoints);
  }

  /** Park Express neatly beside Platform 1 on Earth */
  parkTrainAtStation() {
    if (this.expressGroup.parent !== this.stationGroup) {
      this.stationGroup.add(this.expressGroup);
    }
    this.expressGroup.position.set(TRACK_X, 0.44, 0);
    this.expressGroup.rotation.set(0, 0, 0);
    this.spaceGroup.visible = false;
    this.planetGroup.visible = false;
    this.stationGroup.visible = true;
    this.boosterRibbonGroup.visible = false;
    this.reunionWave = false;
    this.boosterRings.forEach((b) => {
      b.pivot.scale.setScalar(0.68);
      b.pivot.rotation.set(0, 0, 0);
    });
  }

  /** Switch Express onto the Emerald Greenery Planet Landing Terrace */
  parkTrainOnPlanet() {
    if (this.expressGroup.parent !== this.planetGroup) {
      this.planetGroup.add(this.expressGroup);
    }
    this.expressGroup.position.set(3.2, 0.14, 0);
    this.expressGroup.rotation.set(0, Math.PI * 0.42, 0);
    this.spaceGroup.visible = false;
    this.planetGroup.visible = true;
    this.boosterRibbonGroup.visible = false;
    this.boosterRings.forEach((b) => {
      b.pivot.scale.setScalar(0.68);
      b.pivot.rotation.set(0, 0, 0);
    });
  }

  /** Attach Express into Space scene for flight cruise */
  enterSpaceFlight() {
    if (this.expressGroup.parent !== this.spaceGroup) {
      this.spaceGroup.add(this.expressGroup);
    }
    this.spaceGroup.visible = true;
    this.planetGroup.visible = false;
    this.boosterRibbonGroup.visible = true;
  }

  setReunionWave(on) {
    this.reunionWave = Boolean(on);
  }

  /** Continuous animation update for wheels, rods, clock hands, booster rings, doors & Jaiuu watching the time */
  update(t, dt, { mode = 'village', progress = 0, doorsOpen = false } = {}) {
    // 1. Live ticking Station Clock Hands
    this.clockHands.forEach(({ h, m }) => {
      m.rotation.z = -((t * 0.08) % (Math.PI * 2));
      h.rotation.z = -((t * 0.0066 + 1.9) % (Math.PI * 2));
    });

    // 2. Semaphore arm lowers gently when boarding/departing
    if (this.semaphoreArm) {
      const tgt = mode === 'rail_depart' ? -0.55 : 0;
      this.semaphoreArm.rotation.z += (tgt - this.semaphoreArm.rotation.z) * Math.min(1, dt * 4);
    }

    // 3. Sliding Vestibule Boarding Doors
    if (this.doorLeft && this.doorRight) {
      const dOff = doorsOpen ? 0.48 : 0;
      this.doorLeft.position.z += (-4.65 - dOff - this.doorLeft.position.z) * Math.min(1, dt * 5);
      this.doorRight.position.z += (-3.9 + dOff - this.doorRight.position.z) * Math.min(1, dt * 5);
    }

    // 4. Wheel & Connecting Rod spin when moving on rails or launching
    const rolling = mode === 'rail_depart' || mode === 'space_ascent' || mode === 'space_cruise';
    if (rolling) {
      const wSpd = mode === 'rail_depart' ? 4.5 + progress * 9.0 : 12.0;
      this.wheelGroups.forEach((w) => {
        w.rotation.x -= dt * wSpd;
      });
      const phase = t * (mode === 'rail_depart' ? 8.0 : 12.0);
      this.rodGroups.forEach((r) => {
        r.mesh.position.y = r.baseY + Math.sin(phase) * 0.14;
        r.mesh.position.z = r.baseZ + Math.cos(phase) * 0.16;
      });
    }

    // 5. Cosmic Booster Rings unfold & counter-rotate during space flight
    const boosted = mode === 'space_ascent' || mode === 'space_cruise' || mode === 'planet_landing';
    this.boosterRings.forEach((b, i) => {
      const tgtScale = boosted ? (mode === 'planet_landing' ? 1.02 - progress * 0.34 : 1.08) : 0.68;
      b.pivot.scale.lerp(new THREE.Vector3(tgtScale, tgtScale, tgtScale), Math.min(1, dt * 3.5));
      if (boosted) {
        b.pivot.rotation.z += dt * (2.6 + i * 0.25) * b.dir;
        b.pivot.rotation.x = Math.sin(t * 2 + i) * 0.08;
      } else {
        b.pivot.rotation.z *= Math.max(0, 1 - dt * 3);
        b.pivot.rotation.x *= Math.max(0, 1 - dt * 3);
      }
    });

    // 6. Space globes & speed ribbons
    if (this.spaceGroup.visible) {
      if (this.earthMesh) this.earthMesh.rotation.y += dt * 0.04;
      if (this.earthClouds) this.earthClouds.rotation.y += dt * 0.055;
      if (this.emeraldGlobe) {
        this.emeraldGlobe.rotation.y -= dt * 0.06;
        const dist = mode === 'space_cruise' ? 150 - progress * 92 : 150;
        this.emeraldGlobe.position.set(0, 6 - (mode === 'space_cruise' ? progress * 6 : 0), -dist);
      }
    }

    // 7. Gentle golden pollen drift on Emerald Planet
    if (this.planetGroup.visible && this.pollenPoints) {
      this.pollenPoints.rotation.y = Math.sin(t * 0.08) * 0.14;
      this.pollenPoints.position.y = Math.sin(t * 0.55) * 0.35;
    }

    // 8. Jaiuu checking his wristwatch animation beneath the Gazebo!
    if (this.planetGroup.visible && this.planetJaiuu) {
      const parts = this.planetJaiuu.parts || {};
      const lArm = parts.leftArm;
      const rArm = parts.rightArm;
      const head = parts.head;
      if (this.reunionWave) {
        // Joyful reunion wave!
        if (lArm) lArm.rotation.x = -0.25 + Math.sin(t * 7) * 0.18;
        if (rArm) {
          rArm.rotation.x = -2.35;
          rArm.rotation.z = -0.35 + Math.sin(t * 8.5) * 0.32;
        }
        if (head) {
          head.rotation.x = -0.05;
          head.rotation.y = Math.sin(t * 2) * 0.08;
        }
      } else {
        // Periodic wristwatch check: raises left wrist, tilts head down toward watch, then glances up toward Jeetu
        const cycle = (Math.sin(t * 1.15) + 1) * 0.5; // 0..1
        const watchAmt = Math.min(1, Math.max(0, (cycle - 0.18) * 1.6));
        if (lArm) {
          lArm.rotation.x = -watchAmt * 1.28;
          lArm.rotation.z = watchAmt * 0.28;
        }
        if (rArm) {
          rArm.rotation.x = Math.sin(t * 1.8) * 0.08;
          rArm.rotation.z = 0;
        }
        if (head) {
          head.rotation.x = watchAmt * 0.34;
          head.rotation.y = watchAmt * 0.22 + (1 - watchAmt) * Math.sin(t * 0.9) * 0.18;
        }
      }
      this.planetJaiuu.root.position.y = PLANET_JAIUU_POS.y + 0.19 + Math.abs(Math.sin(t * 2.2)) * 0.015;
    }
  }
}
