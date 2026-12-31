import * as THREE from 'three';
import { VishnuCosmicApparition } from './VishnuCosmicApparition.js';
import { AsgardRealm } from './asgard/AsgardRealm.js';

/**
 * MARIGOLD GRAND RAILWAY STATION · VINTAGE BRASS-AND-GLASS SPACE EXPRESS ·
 * OUTER SPACE CORRIDOR · MASSIVE FLOATING REALM OF ASGARD (PHASE 1)
 *
 * Crisp bright daylight PBR on Earth, clean solar-lit Milky Way sky in Space,
 * and deep violet-indigo cosmic void surrounding the floating continent of Asgard.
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
  constructor(venue, scene, isSoftwareGl = false) {
    this.v = venue;
    this.root = venue.root;
    this.scene = scene || venue.scene || venue.root;
    this.isSoftwareGl = Boolean(isSoftwareGl);

    // Top-level isolated scene groups
    this.stationGroup = new THREE.Group();
    this.stationGroup.name = 'MarigoldGrandStation';
    this.root.add(this.stationGroup);

    this.spaceGroup = new THREE.Group();
    this.spaceGroup.name = 'SpaceJourneyScene';
    this.spaceGroup.visible = false;
    this.scene.add(this.spaceGroup);

    this.planetGroup = new THREE.Group();
    this.planetGroup.name = 'AsgardFloatingRealmScene';
    this.planetGroup.visible = false;
    this.scene.add(this.planetGroup);

    // Express train lives in whichever scene group is active
    this.expressGroup = new THREE.Group();
    this.expressGroup.name = 'BrassGlassSpaceExpress';

    // Animatable handles
    this.wheelGroups = [];
    this.rodGroups = [];
    this.expressCars = [];
    this.expressBellows = [];
    this.thrusterGlows = [];
    this.boosterRings = [];
    this.doorLeft = null;
    this.doorRight = null;
    this.clockHands = []; // { h, m }
    this.semaphoreArm = null;
    this.boosterRibbonGroup = null;
    this.earthMesh = null;
    this.earthClouds = null;
    this.asgardDistantBeacon = null;
    this.asgardRealm = null;
    this.asgardPatrolCurve = null;
    this.sunGroup = null;
    this.sunMesh = null;
    this.sunPos = new THREE.Vector3(0, 0, -210);
    this.sunRadius = 88;
    this.sunOrbitRadius = 138;
    this.vishnuWorldPos = new THREE.Vector3(0, 66, -600);
    this.vishnuWorldHeight = 760;
    this._coronaPlumeMesh = null;
    this._solarSparks = null;
    this._emeraldEntryPos = new THREE.Vector3(-268, -14, -158);
    this.landingCurve = null;
    this.reunionWave = false;
    this.launchCurve = null;
    this.spaceCurve = null;
    this.vishnuApparition = null;
    this._spaceTime = { value: 0 };
    this._wfTime = { value: 0 };
    this._celestialSpin = [];
    this._patrolProgress = 0;

    this._mats = {};
    this._tex = {};
    this._initMaterials();
    this._buildStation();
    this._buildTrackAndLaunchTrestle();
    this._buildSpaceExpress();
    this._buildSpaceEnvironment();
    this._buildAsgardRealm();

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
      ctx.fillText("JEETU'S WORLD TERMINAL", w / 2, 52);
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
      ctx.fillText("JEETU'S WORLD CENTRAL", w / 2, h / 2);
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
    // Train faces -Z in local vehicle space! Wheel bottoms sit cleanly at y = 0.
    // Zero surrounding yellow rings & zero glass tubes — clean royal brass-mahogany silhouette with under-chassis glow thrusters!
    this.expressCars = [];
    this.expressBellows = [];
    this.thrusterGlows = [];
    this.wheelGroups = [];
    this.rodGroups = [];
    this.boosterRings = [];
    this.boosterRibbonGroup = null;

    const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x5d1924, roughness: 0.36, metalness: 0.3 });
    const trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xd9ae52, roughness: 0.24, metalness: 0.88 });
    const bellowsMat = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.92, metalness: 0.08 });
    const thrusterMat = new THREE.MeshBasicMaterial({
      color: 0x7ef2ff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cabinWarmMat = new THREE.MeshStandardMaterial({
      color: 0xffdf9e,
      emissive: 0xffb852,
      emissiveIntensity: 0.72,
      roughness: 0.35,
    });
    const emeraldPlantMat = new THREE.MeshStandardMaterial({ color: 0x35a86a, roughness: 0.72 });
    const rubyTailMat = new THREE.MeshBasicMaterial({ color: 0xff4656 });

    const makeWheel = (radius, spokes = 8) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.068, 8, 20), M.steel);
      tire.rotation.y = Math.PI / 2;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.055, 0.042, 6, 18), trimGoldMat);
      rim.rotation.y = Math.PI / 2;
      wg.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, 0.22, 12), mahoganyMat);
      hub.rotation.z = Math.PI / 2;
      wg.add(hub);
      for (let s = 0; s < spokes; s++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, radius * 1.82, 0.048), trimGoldMat);
        sp.rotation.x = (s / spokes) * Math.PI;
        wg.add(sp);
      }
      return wg;
    };

    const addBogie = (parent, zPos, halfSpan = 0.62) => {
      const bg = new THREE.Group();
      bg.position.set(0, 0, zPos);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.24, halfSpan * 2 + 0.55), M.iron);
      frame.position.y = 0.56;
      bg.add(frame);
      // Leaf spring housings
      [-1.12, 1.12].forEach((ox) => {
        const spring = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, halfSpan * 1.6), trimGoldMat);
        spring.position.set(ox, 0.64, 0);
        bg.add(spring);
      });
      [-halfSpan, halfSpan].forEach((wz) => {
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.02, 8), M.steel);
        axle.rotation.z = Math.PI / 2;
        axle.position.set(0, 0.44, wz);
        bg.add(axle);
        [-0.96, 0.96].forEach((wx) => {
          const w = makeWheel(0.44, 6);
          w.position.set(wx, 0.44, wz);
          bg.add(w);
          this.wheelGroups.push(w);
        });
      });
      // Recessed under-chassis cyan-gold magnetic glow thruster pod (NO external ring!)
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.14, 14), M.iron);
      pod.position.set(0, 0.42, 0);
      bg.add(pod);
      const glow = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.95, 14, 1, true), thrusterMat.clone());
      glow.rotation.x = Math.PI;
      glow.position.set(0, -0.1, 0);
      bg.add(glow);
      this.thrusterGlows.push(glow.material);
      parent.add(bg);
      return bg;
    };

    const addCouplers = (parent, halfLen) => {
      [-halfLen - 0.14, halfLen + 0.14].forEach((cz) => {
        [-0.78, 0.78].forEach((ox) => {
          const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.28, 10), trimGoldMat);
          buf.rotation.x = Math.PI / 2;
          buf.position.set(ox, 0.94, cz);
          parent.add(buf);
        });
      });
    };

    // ================= 1. ROYAL STEAM LOCOMOTIVE (11.4m) =================
    const loco = new THREE.Group();
    const lHalf = 5.7;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.56, 11.0), M.iron);
    chassis.position.set(0, 1.06, 0);
    chassis.castShadow = true;
    loco.add(chassis);

    // Running boards, side grab rails & access steps
    [-1.34, 1.34].forEach((ox) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 8.8), mahoganyMat);
      board.position.set(ox, 1.54, -0.4);
      loco.add(board);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 8.85), trimGoldMat);
      trim.position.set(ox, 1.47, -0.4);
      loco.add(trim);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 7.6, 8), trimGoldMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(ox, 2.42, -0.9);
      loco.add(rail);
      // External brass feedwater steam pipe
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 6.2, 8), M.copper);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ox * 0.88, 1.85, -1.2);
      loco.add(pipe);
      // Twin side steam cylinders + valve chests + piston caps
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.65, 16), M.iron);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(ox * 0.88, 0.88, -3.55);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 16), trimGoldMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(ox * 0.88, 0.88, -4.4);
      loco.add(cyl, cap);
      // Step ladder under cab
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.65), M.iron);
      step.position.set(ox, 0.56, 3.8);
      loco.add(step);
    });

    // Bevelled Brass Cowcatcher (11 angled bars)
    const catcherBase = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.18, 0.52), trimGoldMat);
    catcherBase.position.set(0, 0.34, -5.85);
    loco.add(catcherBase);
    for (let i = -5; i <= 5; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 1.18, 6), trimGoldMat);
      bar.position.set(i * 0.21, 0.66, -5.54);
      bar.rotation.x = 0.58;
      bar.rotation.z = i * 0.045;
      loco.add(bar);
    }

    // Buffer beam + twin buffers + rear coupler
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.42, 0.32), mahoganyMat);
    beam.position.set(0, 1.04, -5.42);
    loco.add(beam);
    [-0.92, 0.92].forEach((ox) => {
      const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.38, 12), trimGoldMat);
      buf.rotation.x = Math.PI / 2;
      buf.position.set(ox, 1.04, -5.7);
      loco.add(buf);
    });
    addCouplers(loco, lHalf);

    // Cylindrical Mahogany Boiler + 7 Riveted Brass Bands
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 6.4, 24), mahoganyMat);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 2.42, -1.55);
    boiler.castShadow = true;
    loco.add(boiler);
    for (let i = 0; i < 7; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.075, 0.042, 8, 28), trimGoldMat);
      band.position.set(0, 2.42, -4.4 + i * 0.96);
      loco.add(band);
    }

    // Smokebox + Domed Door + Locking Bar + Handwheel
    const smokebox = new THREE.Mesh(new THREE.CylinderGeometry(1.09, 1.09, 1.35, 24), M.iron);
    smokebox.rotation.x = Math.PI / 2;
    smokebox.position.set(0, 2.42, -4.75);
    loco.add(smokebox);
    const door = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.iron);
    door.rotation.x = -Math.PI / 2;
    door.position.set(0, 2.42, -5.24);
    loco.add(door);
    const wheelH = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 6, 12), trimGoldMat);
    wheelH.position.set(0, 2.42, -6.04);
    loco.add(wheelH);

    // Tall Flared Brass Chimney + Steam & Sand Domes + Brass Bell + Whistle
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.2, 16), M.iron);
    chimney.position.set(0, 3.9, -4.65);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.28, 0.36, 16), trimGoldMat);
    crown.position.set(0, 4.54, -4.65);
    loco.add(chimney, crown);
    [-2.55, -0.55].forEach((dz) => {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), trimGoldMat);
      dome.scale.set(1, 1.26, 1);
      dome.position.set(0, 3.46, dz);
      loco.add(dome);
    });
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 12), trimGoldMat);
    bell.position.set(0, 3.74, -3.55);
    loco.add(bell);

    // Brass Headlamp Housing + Bright Glass Lens
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.25, 0.46, 16), trimGoldMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 3.6, -5.36);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.23, 14), M.lampGlass);
    lens.rotation.y = Math.PI;
    lens.position.set(0, 3.6, -5.6);
    loco.add(lamp, lens);

    // Royal Engineer's Cab with Brass-Framed Windows, Roof Hatch & Glowing Firebox Interior
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.52, 3.35), mahoganyMat);
    cab.position.set(0, 2.58, 3.15);
    cab.castShadow = true;
    loco.add(cab);
    const cabGlow = new THREE.Mesh(new THREE.BoxGeometry(2.56, 1.15, 2.8), cabinWarmMat);
    cabGlow.position.set(0, 2.85, 3.15);
    loco.add(cabGlow);
    [-1.44, 1.44].forEach((ox) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 1.72), M.glass);
      win.position.set(ox, 2.98, 3.15);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 1.84), trimGoldMat);
      sill.position.set(ox, 2.48, 3.15);
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.84), trimGoldMat);
      topTrim.position.set(ox, 3.48, 3.15);
      loco.add(win, sill, topTrim);
    });
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.22, 3.85), M.iron);
    cabRoof.position.set(0, 3.92, 3.15);
    const roofHatch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 1.1), trimGoldMat);
    roofHatch.position.set(0, 4.08, 3.15);
    loco.add(cabRoof, roofHatch);

    // 3 Large Spoked Driving Axles + Pilot Truck + Animated Connecting Rods
    [-2.1, -0.1, 1.9].forEach((wz) => {
      [-1.12, 1.12].forEach((wx) => {
        const w = makeWheel(0.78, 8);
        w.position.set(wx, 0.78, wz);
        loco.add(w);
        this.wheelGroups.push(w);
      });
    });
    [-4.35, -3.55].forEach((wz) => {
      [-0.98, 0.98].forEach((wx) => {
        const w = makeWheel(0.42, 6);
        w.position.set(wx, 0.42, wz);
        loco.add(w);
        this.wheelGroups.push(w);
      });
    });
    [3.8].forEach((wz) => {
      [-1.0, 1.0].forEach((wx) => {
        const w = makeWheel(0.48, 6);
        w.position.set(wx, 0.48, wz);
        loco.add(w);
        this.wheelGroups.push(w);
      });
    });
    [-1.28, 1.28].forEach((wx) => {
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 4.45), M.steel);
      rod.position.set(wx, 0.58, -0.1);
      loco.add(rod);
      this.rodGroups.push({ mesh: rod, baseY: 0.58, baseZ: -0.1 });
    });

    // Under-chassis hover thruster pods beneath loco frame
    [-2.6, 2.2].forEach((tz) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 0.18, 14), M.iron);
      pod.position.set(0, 0.52, tz);
      const glow = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.25, 14, 1, true), thrusterMat.clone());
      glow.rotation.x = Math.PI;
      glow.position.set(0, -0.15, tz);
      loco.add(pod, glow);
      this.thrusterGlows.push(glow.material);
    });
    this.expressCars.push({ id: 'loco', role: 'loco', group: loco, halfLen: lHalf, offsetBack: 0 });
    train.add(loco);

    // ================= 2. COSMIC CRYSTAL TENDER (6.2m) =================
    const tender = new THREE.Group();
    const tHalf = 3.1;
    const tFrame = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.46, 5.9), M.iron);
    tFrame.position.y = 0.88;
    const tBody = new THREE.Mesh(new THREE.BoxGeometry(2.54, 1.82, 5.6), mahoganyMat);
    tBody.position.y = 1.98;
    tBody.castShadow = true;
    const tStripe = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.16, 5.64), M.cream);
    tStripe.position.y = 2.08;
    const tTrim = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.14, 5.72), trimGoldMat);
    tTrim.position.y = 2.92;
    tender.add(tFrame, tBody, tStripe, tTrim);
    // Faceted glowing aquamarine cosmic crystal fuel core inside brass cage ribs
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.74, 1), M.ringGlow);
    core.position.set(0, 3.12, 0);
    core.scale.set(1.0, 0.65, 2.05);
    tender.add(core);
    for (let i = -2; i <= 2; i++) {
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.042, 6, 16), trimGoldMat);
      cage.position.set(0, 3.04, i * 0.84);
      tender.add(cage);
    }
    addBogie(tender, -1.65, 0.56);
    addBogie(tender, 1.65, 0.56);
    addCouplers(tender, tHalf);
    this.expressCars.push({ id: 'tender', role: 'tender', group: tender, halfLen: tHalf, offsetBack: 0 });
    train.add(tender);

    // Helper for richly detailed royal passenger coaches (indices 2..9)
    const buildRoyalCoach = (role, len) => {
      const car = new THREE.Group();
      const half = len * 0.5;
      // Heavy iron underframe + battery/air brake cylinders
      const floor = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.4, len - 0.16), M.iron);
      floor.position.y = 0.96;
      car.add(floor);
      [-0.7, 0.7].forEach((tz) => {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.15, 10), M.iron);
        tank.rotation.x = Math.PI / 2;
        tank.position.set(tz > 0 ? 0.65 : -0.65, 0.68, tz);
        car.add(tank);
      });

      // Side mahogany walls + cream royal belt + brass cornice rails + end bulkheads
      [-1.34, 1.34].forEach((ox) => {
        const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, len - 0.24), mahoganyMat);
        lowerWall.position.set(ox, 1.72, 0);
        lowerWall.castShadow = true;
        const creamBelt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, len - 0.18), M.cream);
        creamBelt.position.set(ox, 1.98, 0);
        const waistTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, len - 0.14), trimGoldMat);
        waistTrim.position.set(ox, 2.28, 0);
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, len - 0.14), trimGoldMat);
        topRail.position.set(ox, 3.42, 0);
        car.add(lowerWall, creamBelt, waistTrim, topRail);
      });
      // Solid end bulkhead walls framing gangway doorways
      [-half + 0.18, half - 0.18].forEach((ez, ei) => {
        if (role === 'observation' && ei === 1) return; // open rear balcony!
        const endWall = new THREE.Mesh(new THREE.BoxGeometry(2.74, 2.28, 0.16), mahoganyMat);
        endWall.position.set(0, 2.28, ez);
        const endWin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.78, 0.2), M.iron);
        endWin.position.set(0, 2.08, ez);
        car.add(endWall, endWin);
      });

      // Glowing warm interior core & themed furniture per coach!
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.04, len - 0.8), M.velvet);
      carpet.position.set(0, 1.18, 0);
      car.add(carpet);

      const bayCount = 4;
      const baySpan = (len - 2.2) / bayCount;
      for (let b = 0; b < bayCount; b++) {
        const bz = -(len - 2.2) * 0.5 + baySpan * (b + 0.5);
        // Brass window mullions separating panoramic bays
        [-1.35, 1.35].forEach((ox) => {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.18, 0.2), mahoganyMat);
          pillar.position.set(ox, 2.86, bz - baySpan * 0.5);
          const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.06, baySpan - 0.24), M.glass);
          winGlass.position.set(ox, 2.86, bz);
          car.add(pillar, winGlass);
        });
        // Interior furnishings per unique coach role
        if (role === 'dining' || role === 'lounge' || role === 'observation') {
          [-0.84, 0.84].forEach((sx) => {
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.56), M.velvet);
            seat.position.set(sx, 1.48, bz);
            const table = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), M.wood);
            table.position.set(sx, 1.72, bz + 0.48);
            const tLamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), cabinWarmMat);
            tLamp.position.set(sx, 1.85, bz + 0.48);
            car.add(seat, table, tLamp);
          });
        } else if (role === 'conservatory') {
          [-0.84, 0.84].forEach((sx) => {
            const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 8), trimGoldMat);
            pot.position.set(sx, 1.38, bz);
            const fern = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.12, 7), emeraldPlantMat);
            fern.position.set(sx, 2.02, bz);
            car.add(pot, fern);
          });
        } else if (role === 'library') {
          [-0.88, 0.88].forEach((sx) => {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.56, 0.85), M.wood);
            shelf.position.set(sx, 1.96, bz);
            const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), cabinWarmMat);
            lamp.position.set(sx * 0.6, 2.15, bz);
            car.add(shelf, lamp);
          });
        } else {
          // Sleeper / Vestibule glowing cabin warmth
          const glowPanel = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, baySpan * 0.76), cabinWarmMat);
          glowPanel.position.set(0, 2.68, bz);
          car.add(glowPanel);
        }
      }

      // Roof styles distinguishing coach types
      if (role === 'observation' || role === 'lounge') {
        const domeGlass = new THREE.Mesh(
          new THREE.CylinderGeometry(1.36, 1.36, len - 0.35, 18, 1, true, 0, Math.PI),
          M.glass
        );
        domeGlass.rotation.z = Math.PI / 2;
        domeGlass.rotation.y = Math.PI / 2;
        domeGlass.position.set(0, 3.42, 0);
        car.add(domeGlass);
        for (let rz = -half + 0.35; rz <= half - 0.35; rz += 1.65) {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(1.37, 0.042, 6, 22, Math.PI), trimGoldMat);
          rib.position.set(0, 3.42, rz);
          car.add(rib);
        }
      } else {
        const roof = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.24, len - 0.1), M.iron);
        roof.position.set(0, 3.54, 0);
        const clerestory = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.32, len - 1.2), mahoganyMat);
        clerestory.position.set(0, 3.78, 0);
        const cTop = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, len - 0.95), trimGoldMat);
        cTop.position.set(0, 3.98, 0);
        car.add(roof, clerestory, cTop);
        // Brass roof ventilator cowls
        for (let vz = -half + 1.4; vz <= half - 1.4; vz += 2.2) {
          const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.26, 8), trimGoldMat);
          vent.position.set(0, 4.14, vz);
          car.add(vent);
        }
      }

      // Vestibule sliding doors on Coach 2 (index 2)
      if (role === 'vestibule') {
        const dL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.72), trimGoldMat);
        dL.position.set(-1.38, 2.1, -half + 0.95);
        const dR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.72), trimGoldMat);
        dR.position.set(-1.38, 2.1, -half + 1.7);
        car.add(dL, dR);
        this.doorLeft = dL;
        this.doorRight = dR;
      }

      // Observation Balcony + Twin Ruby Tail Lanterns + Gold Crest Plaque on trailing car 10
      if (role === 'observation') {
        const balc = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.06, 6, 18, Math.PI), trimGoldMat);
        balc.rotation.x = Math.PI / 2;
        balc.position.set(0, 2.12, half - 0.12);
        car.add(balc);
        [-0.92, 0.92].forEach((lx) => {
          const tLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), rubyTailMat);
          tLamp.position.set(lx, 1.94, half + 0.06);
          car.add(tLamp);
        });
        const crest = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), trimGoldMat);
        crest.position.set(0, 1.56, half + 0.08);
        car.add(crest);
      }

      // Twin side brass royal plaques on every coach
      [-1.42, 1.42].forEach((ox) => {
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 1.35), trimGoldMat);
        plaque.position.set(ox, 1.56, 0);
        car.add(plaque);
      });

      addBogie(car, -half + 1.65, 0.58);
      addBogie(car, half - 1.65, 0.58);
      addCouplers(car, half);
      return car;
    };

    const coachSpecs = [
      { id: 'vestibule', role: 'vestibule', len: 9.4 },
      { id: 'sleeper1', role: 'sleeper', len: 9.4 },
      { id: 'dining', role: 'dining', len: 9.4 },
      { id: 'lounge', role: 'lounge', len: 9.4 },
      { id: 'library', role: 'library', len: 9.4 },
      { id: 'sleeper2', role: 'sleeper', len: 9.4 },
      { id: 'conservatory', role: 'conservatory', len: 9.4 },
      { id: 'observation', role: 'observation', len: 10.2 },
    ];
    coachSpecs.forEach((spec) => {
      const mesh = buildRoyalCoach(spec.role, spec.len);
      this.expressCars.push({ id: spec.id, role: spec.role, group: mesh, halfLen: spec.len * 0.5, offsetBack: 0 });
      train.add(mesh);
    });

    // Compute exact cumulative arc-length offsets for all 10 vehicles + 9 flexible accordion bellows!
    const COUPLER_GAP = 1.05;
    for (let i = 1; i < this.expressCars.length; i++) {
      const prev = this.expressCars[i - 1];
      const cur = this.expressCars[i];
      cur.offsetBack = prev.offsetBack + prev.halfLen + COUPLER_GAP + cur.halfLen;
      // Pleated flexible rubber-and-brass accordion gangway bellows bridging coupler i-1 <-> i
      const bGroup = new THREE.Group();
      const bCore = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.18, 1.0), bellowsMat);
      bCore.position.y = 2.26;
      bGroup.add(bCore);
      [-0.32, 0, 0.32].forEach((rz) => {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.3, 0.08), M.iron);
        rib.position.set(0, 2.26, rz);
        bGroup.add(rib);
      });
      this.expressBellows.push(bGroup);
      train.add(bGroup);
    }

    // Place nicely straight initially (lead at z=0, trailing coaches along +Z)
    this._placeConsistStraight(0, 0, 0, 0);
  }

  _placeConsistStraight(x, y, leadZ, yaw = 0) {
    this.expressGroup.position.set(0, 0, 0);
    this.expressGroup.rotation.set(0, 0, 0);
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    for (let i = 0; i < this.expressCars.length; i++) {
      const c = this.expressCars[i];
      c.group.position.set(x - fx * c.offsetBack, y, leadZ - fz * c.offsetBack);
      c.group.rotation.set(0, yaw, 0, 'YXZ');
    }
    this._syncExpressBellows();
  }

  /** Dynamically bridge all 9 accordion gangway bellows between exact coupled car ends! */
  _syncExpressBellows() {
    const rearLocal = new THREE.Vector3();
    const frontLocal = new THREE.Vector3();
    const mid = new THREE.Vector3();
    for (let i = 0; i < this.expressBellows.length; i++) {
      const cA = this.expressCars[i];
      const cB = this.expressCars[i + 1];
      const b = this.expressBellows[i];
      rearLocal.set(0, 0, cA.halfLen).applyEuler(cA.group.rotation).add(cA.group.position);
      frontLocal.set(0, 0, -cB.halfLen).applyEuler(cB.group.rotation).add(cB.group.position);
      mid.copy(rearLocal).add(frontLocal).multiplyScalar(0.5);
      const dist = Math.max(0.35, rearLocal.distanceTo(frontLocal));
      b.position.copy(mid);
      b.lookAt(frontLocal);
      b.scale.set(1, 1, dist);
    }
  }

  /** Independent flexible arc-length placement for all 10 Royal Space Express coaches */
  applyConsistAlongSampler(leadDist, samplerFn, { bankAmount = 0 } = {}) {
    this.expressGroup.position.set(0, 0, 0);
    this.expressGroup.rotation.set(0, 0, 0);
    const safeLead = Number.isFinite(leadDist) ? leadDist : 0;
    for (let i = 0; i < this.expressCars.length; i++) {
      const c = this.expressCars[i];
      const offset = Number.isFinite(c.offsetBack) ? c.offsetBack : 0;
      const sample = samplerFn(safeLead - offset);
      if (!sample || !sample.pos || !sample.tan) continue;
      const { pos, tan } = sample;
      if (!Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z)) continue;
      c.group.position.copy(pos);
      const tx = Number.isFinite(tan.x) ? tan.x : 0;
      const ty = Number.isFinite(tan.y) ? tan.y : 0;
      const tz = Number.isFinite(tan.z) ? tan.z : -1;
      const yaw = Math.atan2(-tx, -tz);
      const pitch = Math.asin(THREE.MathUtils.clamp(ty, -0.82, 0.82));
      c.group.rotation.set(pitch, yaw, bankAmount, 'YXZ');
    }
    this._syncExpressBellows();
  }

  getLeadPosition() {
    return this.expressCars[0]?.group?.position || this.expressGroup.position;
  }

  /** Sample space voyage by physical arc distance (used for exact flexible 10-coach curving around the Sun!) */
  getSpaceTotalLength() {
    if (!this._spaceArcLen || !Number.isFinite(this._spaceArcLen)) {
      const l1 = Math.max(1e-3, this._approachCurve?.getLength?.() || 1);
      const l2 = Math.max(1e-3, this.sunOrbitRadius * Math.PI * 2.0);
      const l3 = Math.max(1e-3, this._exitCurve?.getLength?.() || 1);
      this._spaceArcLens = { l1, l2, l3 };
      this._spaceArcLen = l1 + l2 + l3;
    }
    return this._spaceArcLen;
  }

  sampleSpaceByDist(dist) {
    this.getSpaceTotalLength();
    const { l1, l2, l3 } = this._spaceArcLens;
    const safeDist = Number.isFinite(dist) ? dist : 0;
    const evalPos = (rawS) => {
      const s = Number.isFinite(rawS) ? rawS : 0;
      if (s <= 0) {
        const p0 = this._approachCurve.getPoint(0);
        const t0 = this._approachCurve.getTangent(0);
        return p0.clone().addScaledVector(t0, s);
      }
      if (s < l1) {
        const u = THREE.MathUtils.clamp(s / l1, 0, 1);
        return this._approachCurve.getPointAt(u);
      }
      if (s <= l1 + l2) {
        const ou = THREE.MathUtils.clamp((s - l1) / l2, 0, 1);
        const theta = -0.35 - ou * Math.PI * 2.0;
        const r = this.sunOrbitRadius;
        return new THREE.Vector3(
          this.sunPos.x + Math.sin(theta) * r,
          this.sunPos.y - 2 + Math.sin(ou * Math.PI * 2.0) * 18,
          this.sunPos.z + Math.cos(theta) * r
        );
      }
      if (s < l1 + l2 + l3) {
        const u = THREE.MathUtils.clamp((s - l1 - l2) / l3, 0, 1);
        return this._exitCurve.getPointAt(u);
      }
      const pe = this._exitCurve.getPoint(1);
      const te = this._exitCurve.getTangent(1);
      return pe.clone().addScaledVector(te, s - (l1 + l2 + l3));
    };
    const pos = evalPos(safeDist);
    const next = evalPos(safeDist + 0.6);
    const prev = evalPos(safeDist - 0.6);
    const tan = next.sub(prev);
    if (tan.lengthSq() < 1e-8) {
      tan.set(0, 0, -1);
    } else {
      tan.normalize();
    }
    return { pos, tan };
  }

  _makeRadialGlowTex(stops) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makeMoonTextures() {
    const color = makeCanvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c8c4bc';
      ctx.fillRect(0, 0, w, h);
      // Soft lunar maria dark basins
      const maria = [
        [150, 95, 58], [220, 120, 44], [300, 88, 52], [355, 138, 46],
        [98, 148, 42], [412, 110, 38], [260, 168, 36],
      ];
      maria.forEach(([cx, cy, r]) => {
        const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        g.addColorStop(0, 'rgba(92,90,88,0.68)');
        g.addColorStop(0.7, 'rgba(116,114,110,0.34)');
        g.addColorStop(1, 'rgba(180,176,170,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });
      // Hundreds of crisp impact craters & subtle ejecta rays
      for (let i = 0; i < 220; i++) {
        const x = (i * 97 + (i % 7) * 31) % w;
        const y = 18 + ((i * 53 + (i % 5) * 29) % (h - 36));
        const r = 2 + (i % 13) * 1.1;
        ctx.fillStyle = `rgba(98,96,92,${0.25 + (i % 4) * 0.08})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(235,232,226,${0.28 + (i % 3) * 0.1})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(x - 0.6, y - 0.6, r * 1.05, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    const bump = makeCanvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 220; i++) {
        const x = (i * 97 + (i % 7) * 31) % w;
        const y = 18 + ((i * 53 + (i % 5) * 29) % (h - 36));
        const r = 2 + (i % 13) * 1.1;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.3);
        g.addColorStop(0, '#3e3e3e');
        g.addColorStop(0.75, '#686868');
        g.addColorStop(0.92, '#c8c8c8');
        g.addColorStop(1, '#808080');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    return { color, bump };
  }

  _makeGasGiantTex() {
    return makeCanvasTex(512, 256, (ctx, w, h) => {
      const bands = [
        [0.0, '#6c5a46'], [0.09, '#c9aa80'], [0.18, '#e8cfa4'], [0.27, '#b98d62'],
        [0.36, '#f0dbb6'], [0.44, '#d3a36d'], [0.52, '#f5e4c2'], [0.61, '#bc8b5f'],
        [0.72, '#e3c396'], [0.82, '#9e7c58'], [0.92, '#cbb08a'], [1.0, '#5f4f3f'],
      ];
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      bands.forEach(([o, c]) => grad.addColorStop(o, c));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Swirling equatorial cloud streaks & storm oval
      for (let i = 0; i < 42; i++) {
        const y = (i / 42) * h;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,244,220,0.16)' : 'rgba(130,86,48,0.14)';
        ctx.lineWidth = 2 + (i % 4);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const wy = y + Math.sin(x * 0.03 + i) * 3.5;
          if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      const sg = ctx.createRadialGradient(290, 148, 3, 290, 148, 22);
      sg.addColorStop(0, 'rgba(232,148,108,0.75)');
      sg.addColorStop(1, 'rgba(218,162,118,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(290, 148, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  _makeRingTex() {
    return makeCanvasTex(512, 64, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const innerFade = Math.min(1, u / 0.08);
        const outerFade = Math.min(1, (1 - u) / 0.08);
        const cassini = u > 0.57 && u < 0.63 ? 0.12 : 1;
        const wave = 0.62 + 0.38 * Math.sin(u * 92) * Math.cos(u * 31);
        const alpha = Math.max(0, Math.min(0.88, innerFade * outerFade * cassini * wave * 0.85));
        const r = Math.round(215 + 32 * Math.sin(u * 26));
        const g = Math.round(192 + 28 * Math.sin(u * 20));
        const b = Math.round(154 + 34 * Math.cos(u * 18));
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.fillRect(x, 0, 1, h);
      }
    });
  }

  _makePlanetTex(c1, c2, c3, accent) {
    return makeCanvasTex(256, 128, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.5, c2);
      grad.addColorStop(1, c3);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 65; i++) {
        const x = (i * 53) % w;
        const y = (i * 29) % h;
        const r = 6 + (i % 15);
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.14 + (i % 4) * 0.04;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.4, r * 0.65, (i % 5) * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
  }

  _buildSpaceEnvironment() {
    const sg = this.spaceGroup;
    this._celestialSpin = [];
    this._flareArcs = [];
    this.earthMesh = null;
    this.earthClouds = null;

    // 1. Exact 360° Seamless Milky Way Photo Sky Dome (tri-planar blended — zero seams, zero pole pinching!)
    const loader = new THREE.TextureLoader();
    const milkyTex = loader.load('/assets/aistudio/image_d264ed82.png');
    milkyTex.colorSpace = THREE.SRGBColorSpace;
    milkyTex.wrapS = THREE.MirroredRepeatWrapping;
    milkyTex.wrapT = THREE.MirroredRepeatWrapping;
    milkyTex.minFilter = THREE.LinearMipmapLinearFilter;
    milkyTex.magFilter = THREE.LinearFilter;
    milkyTex.anisotropy = this.isSoftwareGl ? 1 : 4;
    this._tex.milkyPhoto = milkyTex;

    const milkyGeo = new THREE.SphereGeometry(1850, 48, 36);
    const milkyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: milkyTex },
        uTime: this._spaceTime,
      },
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTex;
        uniform float uTime;
        varying vec3 vDir;

        void main() {
          vec3 d = normalize(vDir);
          // Smooth tri-planar weights remove equirectangular pole pinch and vertical seam completely
          vec3 w = pow(max(abs(d), vec3(0.0001)), vec3(4.2));
          w /= (w.x + w.y + w.z);

          // Sample each cardinal axis cleanly with mirrored wrap so the user's Milky Way photo surrounds EVERY side
          vec2 uvZ = d.xy * vec2(0.52, 0.56) + vec2(0.5, 0.5);
          if (d.z > 0.0) uvZ.x = 1.0 - uvZ.x;

          vec2 uvX = d.zy * vec2(0.52, 0.56) + vec2(0.5, 0.5);
          if (d.x < 0.0) uvX.x = 1.0 - uvX.x;

          vec2 uvY = vec2(d.x * 0.52 + 0.5, d.z * 0.52 + 0.5);
          // Rotate top/bottom gently so galactic band flows diagonally overhead too
          vec2 py = uvY - 0.5;
          uvY = vec2(py.x * 0.82 - py.y * 0.57, py.x * 0.57 + py.y * 0.82) + 0.5;

          vec3 colZ = texture2D(uTex, uvZ).rgb;
          vec3 colX = texture2D(uTex, uvX).rgb;
          vec3 colY = texture2D(uTex, uvY).rgb;

          vec3 col = colZ * w.z + colX * w.x + colY * w.y;

          // Subtle twinkling electric-blue and warm starlight shimmer matching the photo palette
          vec3 fallback = vec3(0.025, 0.036, 0.095);
          col = max(col * 1.08, fallback * 0.65);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(milkyGeo, milkyMat);
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    sg.add(sky);

    // 2. Parallax Pinpoint Micro-Stars matching the exact photo palette (electric blue, crisp white, rare warm rose)
    const starTex = this._makeRadialGlowTex([
      [0, 'rgba(255,255,255,1.0)'],
      [0.28, 'rgba(220,236,255,0.78)'],
      [0.65, 'rgba(130,175,255,0.18)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    const starCount = this.isSoftwareGl ? 2000 : 4800;
    const pos = new Float32Array(starCount * 3);
    const col = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 115 + Math.random() * 1280;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const k = i % 10;
      const tint =
        k === 0 || k === 1 ? [0.46, 0.72, 1.0] :
        k === 2 ? [1.0, 0.86, 0.72] :
        k === 3 ? [0.78, 0.88, 1.0] :
        [0.98, 0.99, 1.0];
      col[i * 3] = tint[0]; col[i * 3 + 1] = tint[1]; col[i * 3 + 2] = tint[2];
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const microStars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        map: starTex,
        size: 3.1,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    microStars.frustumCulled = false;
    sg.add(microStars);

    // 3. Seamless Approach Path + Full 360° Behind-Sun Circular Orbit + Exit Glide to Emerald Planet
    this._approachCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(148, -16, 178),
      new THREE.Vector3(52, -8, 66),
      new THREE.Vector3(-18, -4, -36),
      new THREE.Vector3(-47.3, -2, -80.4), // Matches orbit angle theta0 = -0.35 at radius 138
    ]);
    this._exitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-47.3, -2, -80.4), // Exits smoothly after complete 360° behind-Sun loop!
      new THREE.Vector3(-124, -6, -104),
      new THREE.Vector3(-198, -10, -130),
      this._emeraldEntryPos.clone(),
    ]);
    // Keep a sampled reference curve for legacy helpers/line preview
    const previewPts = [];
    for (let i = 0; i <= 120; i++) {
      previewPts.push(this.sampleSpaceFlight(i / 120).pos);
    }
    this.spaceCurve = new THREE.CatmullRomCurve3(previewPts);

    // 4. Dramatic Solar Key Light + Galactic Blue Fill Light
    const sunKey = new THREE.PointLight(0xffc06a, 5.8, 1020, 0.24);
    sunKey.position.copy(this.sunPos);
    sg.add(sunKey);
    const cosmicFill = new THREE.HemisphereLight(0x78a2ff, 0x3b1f10, 0.8);
    sg.add(cosmicFill);

    // 5. Humongous Ring-Free Hyperrealistic Boiling Sun (radius 88 at (0, 0, -210))
    const sunGroup = new THREE.Group();
    sunGroup.position.copy(this.sunPos);
    sg.add(sunGroup);
    this.sunGroup = sunGroup;

    const sunGeo = new THREE.SphereGeometry(this.sunRadius, this.isSoftwareGl ? 48 : 72, this.isSoftwareGl ? 36 : 56);
    const sunMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this._spaceTime },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vPos;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vPos = position;
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vN;
        varying vec3 vPos;
        varying vec3 vViewDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 5; i++) {
            v += a * noise(p);
            p = p * 2.08 + vec3(1.7, -1.2, 0.9);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 nPos = normalize(vPos);
          // Opposing domain-warped convective boiling flows for truly alive solar plasma
          vec3 f1 = nPos * 4.4 + vec3(uTime * 0.085, uTime * 0.055, -uTime * 0.072);
          vec3 f2 = nPos * 6.2 + vec3(-uTime * 0.068, uTime * 0.082, uTime * 0.048);
          float w1 = fbm(f1);
          float w2 = fbm(f2 + vec3(w1 * 1.4, -w1 * 1.2, w1 * 0.9));
          float gran = fbm(nPos * 10.5 + vec3(w2 * 1.6, -w1 * 1.4, w2 * 0.8 + uTime * 0.09));
          float fineCells = noise(nPos * 28.0 + vec3(uTime * 0.22, -uTime * 0.16, w2 * 2.4));
          // Sharp incandescent intergranular flare filaments
          float ridge = 1.0 - abs(noise(nPos * 14.0 + vec3(w1 * 2.1, w2 * 1.8, -uTime * 0.18)) * 2.0 - 1.0);
          float filament = pow(max(ridge, 0.0), 4.2);

          float heat = clamp(gran * 0.62 + w2 * 0.24 + fineCells * 0.14 + filament * 0.28, 0.0, 1.0);

          // Detailed dark magnetic sunspot umbra + striated penumbra + bright faculae ridges
          float spotField = fbm(nPos * 2.65 + vec3(uTime * 0.015, 0.0, -uTime * 0.02));
          float penumbra = smoothstep(0.32, 0.19, spotField);
          float umbra = smoothstep(0.20, 0.11, spotField);
          float faculae = smoothstep(0.35, 0.29, spotField) * (1.0 - penumbra);

          float ndv = max(dot(normalize(vN), normalize(vViewDir)), 0.0);
          float limbDark = pow(max(ndv, 0.0001), 0.44);
          // Irregular turbulent limb glow (zero hard circular orange ring!)
          float edgeTurb = fbm(nPos * 9.0 + vec3(uTime * 0.24, -uTime * 0.18, w1 * 1.2));
          float softRim = pow(max(1.0 - ndv, 0.0), 2.8) * (0.55 + 0.9 * edgeTurb);

          vec3 umbraDark = vec3(0.14, 0.015, 0.002);
          vec3 penumbraCol = vec3(0.54, 0.11, 0.012);
          vec3 deepCrimson = vec3(0.76, 0.14, 0.015);
          vec3 solarOrange = vec3(1.0, 0.44, 0.05);
          vec3 moltenGold = vec3(1.0, 0.80, 0.24);
          vec3 whiteHot = vec3(1.0, 0.99, 0.90);

          vec3 col = mix(deepCrimson, solarOrange, smoothstep(0.16, 0.46, heat));
          col = mix(col, moltenGold, smoothstep(0.44, 0.72, heat));
          col = mix(col, whiteHot, smoothstep(0.70, 0.92, heat));
          col += vec3(1.0, 0.94, 0.68) * filament * 0.42;

          col = mix(col, penumbraCol, penumbra * 0.68);
          col = mix(col, umbraDark, umbra * 0.92);
          col += vec3(1.0, 0.92, 0.62) * faculae * 0.55;
          col *= mix(0.68, 1.14, limbDark);
          col += vec3(1.0, 0.52, 0.12) * softRim * 1.15;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.frustumCulled = false;
    sunGroup.add(sunMesh);
    this.sunMesh = sunMesh;
    this._celestialSpin.push({ mesh: sunMesh, speed: 0.022 });

    // Organic Volumetric Coronal Streamer Plumes Billboard (irregular breathing rays — ZERO stiff circular orange rings!)
    const plumeGeo = new THREE.PlaneGeometry(520, 520);
    const plumeMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this._spaceTime },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float fbm2(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise2(p);
            p *= 2.12;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 c = (vUv - 0.5) * 2.0;
          float r = length(c);
          float ang = atan(c.y, c.x);

          // Organic irregular coronal streamer wisps radiating outward from the boiling solar limb
          float nA = fbm2(vec2(cos(ang) * 2.6 + uTime * 0.14, sin(ang) * 2.6 - uTime * 0.12));
          float nB = fbm2(vec2(cos(ang) * 5.2 - uTime * 0.22, sin(ang) * 5.2 + r * 3.0 - uTime * 0.35));
          float rays = pow(max(0.55 + 0.45 * sin(ang * 7.0 + nA * 5.2 + uTime * 0.18), 0.0), 2.2);
          float wisps = smoothstep(0.28, 0.92, nB * 0.72 + rays * 0.42);

          // Fade smoothly from right inside the Sun edge (r ~ 0.30) out to transparent deep space (r ~ 0.98)
          float inner = smoothstep(0.20, 0.35, r);
          float falloff = exp(-max(r - 0.32, 0.0) * 3.85);
          float outerCut = smoothstep(1.0, 0.74, r);

          // Pure soft golden-orange-amber glow (no sharp ring boundaries!)
          float intensity = inner * falloff * outerCut * (0.48 + 0.85 * wisps);
          vec3 hotCore = vec3(1.0, 0.88, 0.52);
          vec3 midFire = vec3(1.0, 0.48, 0.10);
          vec3 outerWisp = vec3(0.72, 0.22, 0.04);
          vec3 col = mix(hotCore, midFire, smoothstep(0.32, 0.58, r));
          col = mix(col, outerWisp, smoothstep(0.55, 0.88, r));

          // Soft incandescent core haze right behind photosphere
          float coreGlow = exp(-r * r * 7.5) * 0.65;
          col += vec3(1.0, 0.92, 0.72) * coreGlow;
          float alpha = clamp(intensity + coreGlow * outerCut, 0.0, 0.95);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const plumeMesh = new THREE.Mesh(plumeGeo, plumeMat);
    plumeMesh.frustumCulled = false;
    plumeMesh.renderOrder = -2;
    sunGroup.add(plumeMesh);
    this._coronaPlumeMesh = plumeMesh;

    // Gentle soft outer radial atmospheric halo (no hard ring, just seamless golden falloff into the blue Milky Way)
    const softHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._makeRadialGlowTex([
          [0, 'rgba(255,238,188,0.52)'],
          [0.28, 'rgba(255,156,48,0.24)'],
          [0.62, 'rgba(180,62,14,0.06)'],
          [1, 'rgba(0,0,0,0)'],
        ]),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    softHalo.scale.set(420, 420, 1);
    softHalo.frustumCulled = false;
    sunGroup.add(softHalo);

    // Rising boiling micro-plasma embers around the Sun's outer surface
    const sparkCount = this.isSoftwareGl ? 240 : 620;
    const sPos = new Float32Array(sparkCount * 3);
    const sCol = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const rad = this.sunRadius * (1.03 + Math.random() * 0.34);
      sPos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
      sPos[i * 3 + 1] = rad * Math.cos(ph);
      sPos[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th);
      const hot = i % 3 === 0;
      sCol[i * 3] = 1.0;
      sCol[i * 3 + 1] = hot ? 0.88 : 0.48;
      sCol[i * 3 + 2] = hot ? 0.42 : 0.08;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    this._solarSparks = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({
        map: starTex,
        size: 3.4,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    );
    this._solarSparks.frustumCulled = false;
    sunGroup.add(this._solarSparks);

    // 7. Distant Asgard cosmic glow silhouette emerging off the front-left exit ONLY at the end (progress >= 0.74)!
    const asgardBeacon = new THREE.Group();
    asgardBeacon.position.copy(this._emeraldEntryPos);
    const beaconDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 18, 16, 20),
      new THREE.MeshStandardMaterial({
        color: 0x3b3556,
        emissive: 0x20183a,
        emissiveIntensity: 0.45,
        roughness: 0.85,
        metalness: 0.12,
      })
    );
    beaconDisc.rotation.z = 0.08;
    const beaconCap = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 42, 5, 20),
      new THREE.MeshStandardMaterial({ color: 0x355c44, roughness: 0.9 })
    );
    beaconCap.position.y = 9.5;
    beaconCap.rotation.z = 0.08;
    asgardBeacon.add(beaconDisc, beaconCap);
    const asgardGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._makeRadialGlowTex([
          [0, 'rgba(182,162,255,0.58)'],
          [0.45, 'rgba(116,168,240,0.28)'],
          [1, 'rgba(0,0,0,0)'],
        ]),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    asgardGlow.scale.set(158, 118, 1);
    asgardBeacon.add(asgardGlow);
    asgardBeacon.visible = false;
    sg.add(asgardBeacon);
    this.asgardDistantBeacon = asgardBeacon;

    // 8. Colossal World-Anchored Cosmic Lord Vishnu towering directly behind the Sun (zero white rings!)
    this.vishnuApparition = new VishnuCosmicApparition(sg, this.isSoftwareGl);
  }

  /**
   * Exact collision-free 4-phase space flight trajectory:
   * - 0.00..0.24: Approach Sun front-left until blazing Sun fills screen & train looks tiny
   * - 0.24..0.78: Full 360° circular orbit (radius 138 = 50u clear of 88u Sun!) going LEFT -> BEHIND -> RIGHT -> FRONT
   * - 0.78..1.00: Smooth exit vector straight toward emerging Emerald Sanctuary Planet
   */
  sampleSpaceFlight(p) {
    const clamped = Math.max(0, Math.min(1, p));
    const eps = 0.002;
    const evalPos = (u) => {
      if (u <= 0.24) {
        return this._approachCurve.getPoint(u / 0.24);
      }
      if (u <= 0.78) {
        const ou = (u - 0.24) / (0.78 - 0.24);
        const theta = -0.35 - ou * Math.PI * 2.0; // Left limb -> behind Sun -> right limb -> front -> front-left!
        const r = this.sunOrbitRadius;
        const x = this.sunPos.x + Math.sin(theta) * r;
        const z = this.sunPos.z + Math.cos(theta) * r;
        const y = this.sunPos.y - 2 + Math.sin(ou * Math.PI * 2.0) * 18;
        return new THREE.Vector3(x, y, z);
      }
      return this._exitCurve.getPoint((u - 0.78) / 0.22);
    };
    const pos = evalPos(clamped);
    const next = evalPos(Math.min(1, clamped + eps));
    const prev = evalPos(Math.max(0, clamped - eps));
    const tan = next.sub(prev).normalize();
    return { pos, tan };
  }

  /**
   * Mount Phase 1 Floating Realm of Asgard inside planetGroup (completely replacing Emerald Planet).
   * Defines the cosmic approach curve and a slow outer-rim patrol orbit so the 10-coach
   * Royal Space Express provides breathtaking scale comparison beside the continent.
   */
  _buildAsgardRealm() {
    this.asgardRealm = new AsgardRealm({ isSoftwareGl: this.isSoftwareGl });
    this.planetGroup.add(this.asgardRealm.group);

    // Sweeping cosmic approach path emerging out of violet-indigo space toward Asgard's rim
    this.landingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1050, 220, 1480),
      new THREE.Vector3(780, 130, 1120),
      new THREE.Vector3(560, 75, 860),
      new THREE.Vector3(380, 48, 760),
    ]);

    // Closed outer-rim cosmic patrol curve so the 10-coach Space Express demonstrates Asgard's colossal scale
    const pts = [];
    const segs = 24;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const rx = 980;
      const rz = 840;
      pts.push(new THREE.Vector3(Math.cos(a) * rx, 56 + Math.sin(a * 2.0) * 34, Math.sin(a) * rz));
    }
    this.asgardPatrolCurve = new THREE.CatmullRomCurve3(pts, true);
  }

  /** Park 10-coach Express neatly along Track 1 on Earth */
  parkTrainAtStation() {
    if (this.expressGroup.parent !== this.stationGroup) {
      this.stationGroup.add(this.expressGroup);
    }
    this.spaceGroup.visible = false;
    this.planetGroup.visible = false;
    this.stationGroup.visible = true;
    this.reunionWave = false;
    this._placeConsistStraight(TRACK_X, 0.44, -8.5, 0);
    this.thrusterGlows.forEach((m) => { m.opacity = 0; });
  }

  /** Attach 10-coach Express into Asgard outer-space realm on its scale-comparison rim orbit */
  parkTrainOnPlanet() {
    if (this.expressGroup.parent !== this.planetGroup) {
      this.planetGroup.add(this.expressGroup);
    }
    this.spaceGroup.visible = false;
    this.planetGroup.visible = true;
    if (this.asgardPatrolCurve) {
      const total = this.asgardPatrolCurve.getLength();
      const leadDist = ((this._patrolProgress % 1) + 1) % 1 * total;
      this.applyConsistAlongSampler(leadDist, (s) => {
        const u = ((s / total) % 1 + 1) % 1;
        return {
          pos: this.asgardPatrolCurve.getPointAt(u),
          tan: this.asgardPatrolCurve.getTangentAt(u),
        };
      }, { bankAmount: 0.08 });
    }
    this.thrusterGlows.forEach((m) => { m.opacity = 0.42; });
  }

  /** Attach 10-coach Express into Space scene for flight cruise */
  enterSpaceFlight() {
    if (this.expressGroup.parent !== this.spaceGroup) {
      this.spaceGroup.add(this.expressGroup);
    }
    this.spaceGroup.visible = true;
    this.planetGroup.visible = false;
  }

  setReunionWave(on) {
    this.reunionWave = Boolean(on);
  }

  /** Continuous animation update for wheels, rods, clock hands, under-chassis thrusters, cosmic Sun, Vishnu, clouds & Jaiuu */
  update(t, dt, { mode = 'village', progress = 0, doorsOpen = false, camera = null } = {}) {
    this._spaceTime.value = t;
    this._wfTime.value = t;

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

    // 3. Sliding Vestibule Boarding Doors on Coach 3 (index 2)
    if (this.doorLeft && this.doorRight) {
      const dOff = doorsOpen ? 0.48 : 0;
      this.doorLeft.position.z += (-3.75 - dOff - this.doorLeft.position.z) * Math.min(1, dt * 5);
      this.doorRight.position.z += (-3.0 + dOff - this.doorRight.position.z) * Math.min(1, dt * 5);
    }

    // 4. Wheel & Connecting Rod spin when moving on rails or launching
    const rolling = mode === 'rail_depart' || mode === 'space_ascent' || mode === 'space_cruise' || mode === 'planet_landing';
    if (rolling) {
      const wSpd = mode === 'rail_depart' ? 4.5 + progress * 9.0 : mode === 'planet_landing' ? (1 - progress) * 10.0 : 12.0;
      this.wheelGroups.forEach((w) => {
        w.rotation.x -= dt * wSpd;
      });
      const phase = t * (mode === 'rail_depart' ? 8.0 : 11.0);
      this.rodGroups.forEach((r) => {
        r.mesh.position.y = r.baseY + Math.sin(phase) * 0.14;
        r.mesh.position.z = r.baseZ + Math.cos(phase) * 0.16;
      });
    }

    // 5. Recessed under-chassis cyan-gold magnetic thruster glow (zero external rings!)
    const thrusterTarget =
      mode === 'space_ascent' ? 0.62 + Math.sin(t * 14) * 0.1 :
      mode === 'space_cruise' ? 0.54 + Math.sin(t * 10) * 0.08 :
      mode === 'planet_landing' ? 0.58 :
      mode === 'planet_roam' ? 0.42 + Math.sin(t * 8) * 0.06 :
      0.0;
    this.thrusterGlows.forEach((m, i) => {
      const pulse = thrusterTarget > 0 ? thrusterTarget * (0.9 + 0.1 * Math.sin(t * 12 + i)) : 0;
      m.opacity += (pulse - m.opacity) * Math.min(1, dt * 6);
    });

    // 6. Humongous burning Sun spin, distant Asgard beacon reveal & colossal Lord Vishnu cosmic apparition
    if (this.spaceGroup.visible) {
      this._celestialSpin.forEach(({ mesh, speed }) => {
        mesh.rotation.y += dt * speed;
      });
      if (this._solarSparks) {
        this._solarSparks.rotation.y += dt * 0.048;
        this._solarSparks.rotation.z += dt * 0.015;
      }
      if (this.asgardDistantBeacon) {
        const showAsgard = mode === 'space_cruise' && progress >= 0.74;
        this.asgardDistantBeacon.visible = showAsgard;
        if (showAsgard) {
          const ep = Math.min(1, (progress - 0.74) / 0.24);
          const sc = 0.22 + 0.78 * (1 - Math.pow(1 - ep, 2.0));
          this.asgardDistantBeacon.scale.setScalar(sc);
          this.asgardDistantBeacon.rotation.y += dt * 0.06;
        }
      }
      if (this.vishnuApparition && camera) {
        if (this._coronaPlumeMesh) {
          this._coronaPlumeMesh.lookAt(camera.position);
        }
        this.vishnuApparition.updateWorldAnchored(
          dt,
          camera,
          mode === 'space_cruise' ? progress : 0,
          mode === 'space_cruise',
          this.vishnuWorldPos,
          this.vishnuWorldHeight
        );
      }
    } else if (this.vishnuApparition && camera) {
      this.vishnuApparition.updateWorldAnchored(dt, camera, 0, false, this.vishnuWorldPos, this.vishnuWorldHeight);
    }

    // 7. Update Phase 1 Floating Realm of Asgard cosmos, subtle energy veins & distant scale patrol train
    if (this.planetGroup.visible) {
      this.asgardRealm?.update(t, dt);
      if (mode === 'planet_roam' && this.asgardPatrolCurve) {
        this._patrolProgress = (this._patrolProgress + dt * 0.0085) % 1;
        const total = this.asgardPatrolCurve.getLength();
        const leadDist = this._patrolProgress * total;
        this.applyConsistAlongSampler(leadDist, (s) => {
          const u = ((s / total) % 1 + 1) % 1;
          return {
            pos: this.asgardPatrolCurve.getPointAt(u),
            tan: this.asgardPatrolCurve.getTangentAt(u),
          };
        }, { bankAmount: 0.08 });
      }
    }
  }
}
