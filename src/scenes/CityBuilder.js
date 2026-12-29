import * as THREE from 'three';
import { buildRadhaKrishnaShrine, buildShivlingShrine } from './RadhaKrishnaShrine.js';
import { buildFootballGround } from './FootballGround.js';
import { TownshipKit } from './TownshipKit.js';

const MOOD_PRESETS = {
  morning_golden: {
    skyTop: 0x4585c2,
    skyHorizon: 0xecd2a9,
    fog: 0xe6cfa8,
    fogDensity: 0.0068,
    sunColor: 0xffe6b8,
    sunIntensity: 2.35,
    sunPos: [38, 28, 26],
    hemiSky: 0xfff3d8,
    hemiGround: 0x6e543a,
    hemiInt: 0.85,
    roadColor: '#8c7d6d',
    grassColor: '#617a45',
    stars: false,
    lampsOn: false,
  },
  bright_afternoon: {
    skyTop: 0x2c72b8,
    skyHorizon: 0xc2ddef,
    fog: 0xc7deee,
    fogDensity: 0.006,
    sunColor: 0xfff6e5,
    sunIntensity: 2.55,
    sunPos: [24, 48, 30],
    hemiSky: 0xdceeff,
    hemiGround: 0x736352,
    hemiInt: 0.92,
    roadColor: '#827a71',
    grassColor: '#5c7c49',
    stars: false,
    lampsOn: false,
  },
  warm_sunset: {
    skyTop: 0x423059,
    skyHorizon: 0xe69062,
    fog: 0xd68962,
    fogDensity: 0.0075,
    sunColor: 0xffb37a,
    sunIntensity: 2.15,
    sunPos: [-42, 18, 22],
    hemiSky: 0xffca9f,
    hemiGround: 0x523426,
    hemiInt: 0.78,
    roadColor: '#75665c',
    grassColor: '#5c613f',
    stars: false,
    lampsOn: true,
  },
  festive_twilight: {
    skyTop: 0x161f38,
    skyHorizon: 0x5a436e,
    fog: 0x2e2a45,
    fogDensity: 0.0085,
    sunColor: 0xcfd6f5,
    sunIntensity: 1.15,
    sunPos: [28, 34, 26],
    hemiSky: 0x6b77ab,
    hemiGround: 0x2d2433,
    hemiInt: 0.72,
    roadColor: '#5c585f',
    grassColor: '#3a4a38',
    stars: true,
    lampsOn: true,
  },
  starry_night_fairy_lights: {
    skyTop: 0x091024,
    skyHorizon: 0x1d2b4d,
    fog: 0x162038,
    fogDensity: 0.009,
    sunColor: 0xc2d0f2,
    sunIntensity: 1.0,
    sunPos: [22, 34, 24],
    hemiSky: 0x546894,
    hemiGround: 0x24202e,
    hemiInt: 0.68,
    roadColor: '#504c52',
    grassColor: '#28362a',
    stars: true,
    lampsOn: true,
  },
};

export class CityBuilder {
  constructor(textures, townshipKit = null) {
    this.textures = textures;
    this.kit = townshipKit || new TownshipKit(textures);
    this.animatedProps = [];
    this.colliders = [];
    this.waterColliders = [];
    this.sarovarFish = [];
    this.sarovarFishGroup = null;
    this.breadCrumbs = [];
    this.floatingDiyas = [];
    this.templeBells = [];
    this.parkKids = [];
    this.parkRides = [];
    this.parkBalls = [];
    this.talabDucks = [];
    this.lakeBoats = [];
    this.sarafaState = null;
    this.khandwaBoat = null;
    this.khandwaBoatCupcakes = [];
    this.khandwaDhuniFlames = [];
    this.ghantaGharBell = null;
    this.ghantaGharSwingTimer = 0;
    this.jalandharAnim = null;
    this.eastwoodAnim = null;
    this.extrasAnim = null;
    this.sarovarCenter = null;
    this._cityLights = null;
    this._cityMood = null;
    this._skyMat = null;
    this._starPoints = null;
    this._awningCache = new Map();
  }

  _addBoxCollider(cx, cz, hw, hd, maxY = 12, mat = 'stone') {
    this.colliders.push({
      shape: 'box',
      minX: cx - hw,
      maxX: cx + hw,
      minZ: cz - hd,
      maxZ: cz + hd,
      maxY,
      mat,
    });
  }

  _addCylCollider(cx, cz, r, maxY = 12, mat = 'stone') {
    this.colliders.push({
      shape: 'cyl',
      x: cx,
      z: cz,
      r,
      minX: cx - r,
      maxX: cx + r,
      minZ: cz - r,
      maxZ: cz + r,
      maxY,
      mat,
    });
  }

  _getStripedAwningTex(colorA = '#9e2b25', colorB = '#f2eadc') {
    const key = `${colorA}_${colorB}`;
    if (this._awningCache.has(key)) return this._awningCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const stripes = 8;
    const sw = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, sw, canvas.height);
    }
    // Subtle woven shadow near valance edge
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, 'rgba(0,0,0,0.08)');
    grad.addColorStop(0.8, 'rgba(0,0,0,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._awningCache.set(key, tex);
    return tex;
  }

  _getChalkboardTex(title, lines = []) {
    const key = `chalk_${title}_${lines.join('|')}`;
    if (this._awningCache.has(key)) return this._awningCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#202624';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#d7cfc0';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 228, 292);
    ctx.fillStyle = '#f1dfb0';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 62);
    ctx.fillStyle = '#b98f46';
    ctx.fillRect(46, 78, 164, 2);
    ctx.fillStyle = '#e6e8e4';
    ctx.font = '20px sans-serif';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, 128, 124 + idx * 42);
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._awningCache.set(key, tex);
    return tex;
  }

  buildCity(city, scene) {
    this.animatedProps = [];
    this.colliders = [];
    this.waterColliders = [];
    this.sarovarFish = [];
    this.sarovarFishGroup = null;
    this.breadCrumbs = [];
    this.floatingDiyas = [];
    this.templeBells = [];
    this.parkKids = [];
    this.parkRides = [];
    this.parkBalls = [];
    this.butterflies = [];
    this.sparrows = [];
    this.templeAartis = [];
    this.templeFlags = [];
    this.benches = [];
    this.talabDucks = [];
    this.lakeBoats = [];
    this.sarafaState = null;
    this.khandwaBoat = null;
    this.khandwaBoatCupcakes = [];
    this.khandwaDhuniFlames = [];
    this.ghantaGharBell = null;
    this.ghantaGharSwingTimer = 0;
    this.jalandharAnim = null;
    this.eastwoodAnim = null;
    this.extrasAnim = null;
    this.sarovarCenter = null;
    this.footballPitch = null;
    this.kit.resetCityRefs();
    const group = new THREE.Group();
    group.name = `City_${city.id}`;
    const preset = MOOD_PRESETS[city.mood] || MOOD_PRESETS.morning_golden;
    this._cityMood = preset;

    // Sky dome gradient (always builds starfield so Day/Night toggle works everywhere!)
    const sky = this._createSkyDome(preset.skyTop, preset.skyHorizon, true);
    if (this._starPoints) {
      this._starPoints.visible = !!preset.stars;
    }
    group.add(sky);
    scene.background = new THREE.Color(preset.fog);
    scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);

    // Register explicit water colliders from city config
    (city.waterZones || []).forEach((wz) => {
      this.waterColliders.push(wz);
      if (wz.shape === 'cyl') {
        this._addCylCollider(wz.x, wz.z, wz.r, 2.0, 'water');
      } else {
        this._addBoxCollider(wz.x, wz.z, wz.hw, wz.hd, 2.0, 'water');
      }
    });

    // Dedicated open starter Test City showcasing the shared procedural TownshipKit
    if (city.id === 'test_town') {
      return this._buildTestTown(city, scene, group, preset);
    }

    // Full 240 × 240 m Malwa Township layout for Betma
    if (city.layoutStyle === 'malwa_betma_240') {
      return this._buildBetmaMalwaTown(city, scene, group, preset);
    }

    // Full 400 × 400 m Royal City & Food Capital layout for Indore
    if (city.layoutStyle === 'royal_indore_400') {
      return this._buildIndoreRoyalCity(city, scene, group, preset);
    }

    // Full 300 × 300 m Town of Kunds layout for Khandwa
    if (city.layoutStyle === 'kunds_khandwa_300') {
      return this._buildKhandwaTownOfKunds(city, scene, group, preset);
    }

    // Full 400 × 400 m lively Punjabi city layout for Jalandhar
    if (city.layoutStyle === 'punjab_jalandhar_400') {
      return this._buildJalandharPunjabiCity(city, scene, group, preset);
    }

    // Full 280 × 280 m European-inspired open-air high street for Eastwood Village
    if (city.layoutStyle === 'eastwood_highstreet_280') {
      return this._buildEastwoodHighStreet(city, scene, group, preset);
    }

    // Balanced natural 3-point lighting (NO neon bloom)
    const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiInt);
    const sun = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    sun.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 210;
    sun.shadow.camera.left = -78;
    sun.shadow.camera.right = 78;
    sun.shadow.camera.top = 72;
    sun.shadow.camera.bottom = -72;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    const rim = new THREE.DirectionalLight(0xa3c2e6, preset.stars ? 0.55 : 0.35);
    rim.position.set(-30, 22, -32);
    group.add(hemi, sun, rim);
    this._cityLights = { hemi, sun, rim, scene };

    // Expansive grass ground plane extending deep toward horizon fog
    const grassTex = this.textures.grassField(preset.grassColor, [24, 24]);
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.02;
    terrain.receiveShadow = true;
    group.add(terrain);

    // Wide circular cobblestone promenade, outer ring boulevard & radial pathways
    const isEastwood = city.id === 'eastwood';
    const roadTex = this.textures.cobblestone(preset.roadColor, '#403a35', [12, 12]);
    const roadBump = this.textures.cobblestoneBump([12, 12]);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      bumpMap: roadBump,
      bumpScale: 0.04,
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const spokeMat = new THREE.MeshStandardMaterial({
      map: this.textures.cobblestone(preset.roadColor, '#403a35', [6, 3]),
      bumpMap: roadBump,
      bumpScale: 0.035,
      roughness: 0.88,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#a79b8a'),
      roughness: 0.86,
    });
    const gardenGrassMat = new THREE.MeshStandardMaterial({
      map: this.textures.grassField(preset.stars ? '#2c4d35' : '#4a7c3d', [6, 6]),
      roughness: 0.94,
    });

    const layoutStyle = city.layoutStyle || 'village_crossroads';

    // DISTINCT architectural road & plaza geometry for every single city!
    if (layoutStyle === 'heritage_boulevard') {
      // INDORE: Grand rectangular Rajwada chowk + wide East-West Sarafa-56 Dukan avenue!
      const mainPlaza = new THREE.Mesh(new THREE.BoxGeometry(58, 0.04, 14), roadMat);
      mainPlaza.position.set(0, 0.015, 22);
      mainPlaza.receiveShadow = true;
      const grandSquare = new THREE.Mesh(new THREE.BoxGeometry(36, 0.04, 34), roadMat);
      grandSquare.position.set(0, 0.012, -4);
      grandSquare.receiveShadow = true;
      const crossAve = new THREE.Mesh(new THREE.BoxGeometry(62, 0.036, 7.2), spokeMat);
      crossAve.position.set(0, 0.016, 0);
      crossAve.receiveShadow = true;
      group.add(mainPlaza, grandSquare, crossAve);
      // Decorative rectangular sandstone border framing Rajwada square
      [[-18, -4, 0.35, 34], [18, -4, 0.35, 34], [0, 13, 36.4, 0.35], [0, -21, 36.4, 0.35]].forEach(([cx, cz, cw, cd]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.14, cd), curbMat);
        b.position.set(cx, 0.06, cz);
        group.add(b);
      });
    } else if (layoutStyle === 'twin_plaza_stadium') {
      // KHANDWA: West heritage square + sandstone connector walkway leading to East Football Ground!
      const westPlaza = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 18.8, 0.05, 8), roadMat);
      westPlaza.position.set(-10, 0.012, 4);
      westPlaza.receiveShadow = true;
      const southMarket = new THREE.Mesh(new THREE.BoxGeometry(44, 0.04, 10.5), roadMat);
      southMarket.position.set(-2, 0.015, 22);
      southMarket.receiveShadow = true;
      const pitchWalk = new THREE.Mesh(new THREE.BoxGeometry(22, 0.04, 6.2), spokeMat);
      pitchWalk.position.set(11, 0.018, 4);
      pitchWalk.receiveShadow = true;
      group.add(westPlaza, southMarket, pitchWalk);
    } else if (layoutStyle === 'royal_diamond') {
      // JALANDHAR: Dramatic 45°-rotated Royal Diamond twilight courtyard & diagonal processional axes!
      const diamond = new THREE.Mesh(new THREE.BoxGeometry(36, 0.04, 36), roadMat);
      diamond.rotation.y = Math.PI / 4;
      diamond.position.y = 0.012;
      diamond.receiveShadow = true;
      const outerDia = new THREE.Mesh(new THREE.BoxGeometry(48, 0.032, 48), spokeMat);
      outerDia.rotation.y = Math.PI / 4;
      outerDia.position.y = 0.008;
      outerDia.receiveShadow = true;
      const axisNS = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.042, 62), curbMat);
      axisNS.position.y = 0.016;
      const axisEW = new THREE.Mesh(new THREE.BoxGeometry(62, 0.042, 5.6), curbMat);
      axisEW.position.y = 0.016;
      group.add(outerDia, diamond, axisNS, axisEW);
    } else if (layoutStyle === 'crescent_cafe_promenade') {
      // EASTWOOD: Intimate European crescent café terrace wrapping around the starry Gazebo!
      const terrace = new THREE.Mesh(new THREE.RingGeometry(11.5, 26.5, 48, 1, -0.35, Math.PI + 0.7), roadMat);
      terrace.rotation.x = -Math.PI / 2;
      terrace.rotation.z = Math.PI;
      terrace.position.set(0, 0.014, 0);
      terrace.receiveShadow = true;
      const innerCourt = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 11.8, 0.06, 48), spokeMat);
      innerCourt.position.y = 0.016;
      innerCourt.receiveShadow = true;
      const entryBoulevard = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.05, 32), roadMat);
      entryBoulevard.position.set(0, 0.014, 18);
      entryBoulevard.receiveShadow = true;
      group.add(terrace, innerCourt, entryBoulevard);
    } else {
      // BETMA (village_crossroads): Rustic village crossroads lanes + octagonal sandstone town square!
      const crossNS = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 66), roadMat);
      crossNS.position.y = 0.014;
      crossNS.receiveShadow = true;
      const crossEW = new THREE.Mesh(new THREE.BoxGeometry(64, 0.04, 6.8), roadMat);
      crossEW.position.y = 0.014;
      crossEW.receiveShadow = true;
      const octPlaza = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 20.8, 0.045, 8), roadMat);
      octPlaza.rotation.y = Math.PI / 8;
      octPlaza.position.y = 0.01;
      octPlaza.receiveShadow = true;
      group.add(crossNS, crossEW, octPlaza);
    }

    // Stepped stone inner central garden ring (size varies slightly by city feel)
    const gardenR = layoutStyle === 'crescent_cafe_promenade' ? 7.6 : layoutStyle === 'twin_plaza_stadium' ? 7.2 : 8.35;
    const gardenCurb = new THREE.Mesh(new THREE.TorusGeometry(gardenR, 0.2, 8, layoutStyle === 'royal_diamond' ? 4 : 64), curbMat);
    gardenCurb.rotation.x = Math.PI / 2;
    if (layoutStyle === 'royal_diamond') gardenCurb.rotation.z = Math.PI / 4;
    gardenCurb.position.set(0, 0.09, 0);
    gardenCurb.receiveShadow = true;
    group.add(gardenCurb);

    const gardenLawn = new THREE.Mesh(
      new THREE.CylinderGeometry(gardenR, gardenR + 0.1, 0.12, layoutStyle === 'royal_diamond' ? 4 : 48),
      gardenGrassMat
    );
    if (layoutStyle === 'royal_diamond') gardenLawn.rotation.y = Math.PI / 4;
    gardenLawn.position.set(0, 0.05, 0);
    gardenLawn.receiveShadow = true;
    group.add(gardenLawn);

    // 4. Radial cobblestone spoke walkways connecting promenade -> EVERY inward-facing landmark!
    (city.landmarks || []).forEach((lm) => {
      if (lm.type === 'birthday_gazebo') return;
      const dist = Math.hypot(lm.x, lm.z || 0);
      if (dist < 10) return;
      const ang = Math.atan2(lm.x, lm.z || 0);
      const len = Math.max(6, dist - 8.2);
      const spoke = new THREE.Mesh(new THREE.PlaneGeometry(4.4, len), spokeMat);
      spoke.rotation.x = -Math.PI / 2;
      spoke.rotation.z = ang;
      const midR = 7.8 + len / 2;
      spoke.position.set(Math.sin(ang) * midR, 0.025, Math.cos(ang) * midR);
      spoke.receiveShadow = true;
      group.add(spoke);
    });

    // 5. Grand North Avenue straight to Bus Stand / Railway Station platform (z = -40)
    if (city.stationPos) {
      const aveLen = Math.abs(city.stationPos.z) - 6.0;
      const northAve = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, aveLen), roadMat);
      northAve.position.set(city.stationPos.x, 0.02, -aveLen / 2 - 4.0);
      northAve.receiveShadow = true;
      group.add(northAve);
      [-3.55, 3.55].forEach((cx) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, aveLen), curbMat);
        curb.position.set(cx, 0.06, -aveLen / 2 - 4.0);
        curb.receiveShadow = true;
        group.add(curb);
      });
    }

    // 6. Central Sculpted Fountain (or Eastwood corner garden fountains surrounding the Gazebo!)
    this._buildCentralGardenAndFountain(group, preset, isEastwood);

    // 7. Distant rolling hills & mountain ring well outside town (with SOLID rock colliders!)
    this._buildSurroundingHills(group, preset, city.stationPos, city.transportType === 'bus');

    // 8. Perimeter trees & groves strictly outside town ring & station corridor (solid trunks!)
    const townR = city.townRadius || 44;
    this._populateTrees(group, townR, city.landmarks || [], city.stationPos);

    // 9. Heritage cast-iron streetlamps spaced symmetrically around the circular promenade (solid poles!)
    const lampCount = 8;
    const lampR = 14.3;
    for (let i = 0; i < lampCount; i++) {
      const a = (i / lampCount) * Math.PI * 2 + Math.PI / 8;
      const lx = Math.sin(a) * lampR;
      const lz = Math.cos(a) * lampR;
      // Leave north avenue entrance & south walkway totally clear
      if (Math.abs(lx) < 3.6 && lz < -8) continue;
      if (Math.abs(lx) < 3.2 && lz > 10) continue;
      const lamp = this._createStreetLamp(lx, lz, preset.lampsOn);
      lamp.rotation.y = a + Math.PI;
      group.add(lamp);
      this._addCylCollider(lx, lz, 0.36, 5.4, 'iron');
    }

    // 10. Build Bus Station (Betma → Indore) OR Railway Station & Multi-Track Yard (far north at z=-40!)
    if (city.stationPos) {
      if (city.transportType === 'bus') {
        this._buildDetailedBusStation(group, city.stationPos, city.name, preset);
      } else {
        this._buildDetailedRailwayStation(group, city.stationPos, city.name, preset);
      }
      this._addWaitingPassengers(group, city.stationPos, city.transportType === 'bus');
    }

    // 10B. Dedicated asphalt Bus Arrival Highway Bay for Indore (so Betma's AC Express Bus arrives on a real road, NOT rail tracks!)
    if (city.busArrivalPos) {
      const bp = city.busArrivalPos;
      const bLaneZ = bp.z - 8.3;
      const bAsphalt = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.92 });
      const bYellow = new THREE.MeshBasicMaterial({ color: 0xe6be46 });
      const bRoad = new THREE.Mesh(new THREE.BoxGeometry(164, 0.14, 7.6), bAsphalt);
      bRoad.position.set(bp.x, 0.05, bLaneZ);
      bRoad.receiveShadow = true;
      group.add(bRoad);
      for (let dx = -76; dx <= 76; dx += 6.5) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.04, 0.2), bYellow);
        dash.position.set(bp.x + dx, 0.13, bLaneZ);
        group.add(dash);
      }
      // Subtle Bus Drop-Off Curb & Signpost (no blocking colliders across road)
      const curbPlat = new THREE.Mesh(
        new THREE.BoxGeometry(16.0, 0.28, 3.2),
        new THREE.MeshStandardMaterial({ map: this.textures.platformConcrete([8, 1]), roughness: 0.88 })
      );
      curbPlat.position.set(bp.x, 0.12, bp.z - 3.0);
      const curbLine = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.04, 0.28), bYellow);
      curbLine.position.set(bp.x, 0.27, bp.z - 4.45);
      const signPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 5.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x1a4173, roughness: 0.45, metalness: 0.3 })
      );
      signPost.position.set(bp.x + 7.2, 2.6, bp.z - 2.4);
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.0, 0.14),
        new THREE.MeshStandardMaterial({
          map: this.textures.signBoard('BUS DROP-OFF', '#1a4173', '#fff6e0', '#d9a941', 'Betma → Indore'),
        })
      );
      signBoard.position.set(bp.x + 7.2, 5.15, bp.z - 2.4);
      group.add(curbPlat, curbLine, signPost, signBoard);
    }

    // 11. Radial warm string lights overhead for Eastwood Village
    if (isEastwood) {
      this._buildEastwoodStringLights(group);
    }

    // 12. Build all intricate inward-facing 3D walk-around landmarks with real solid colliders
    (city.landmarks || []).forEach((lm) => {
      const built = this._buildLandmark(lm, preset.lampsOn);
      if (built) {
        built.mesh.position.set(lm.x, 0, lm.z || 0);
        built.mesh.rotation.y = lm.rotY || 0;
        built.mesh.traverse((m) => {
          if (m.isMesh && !m.material?.transparent) {
            m.castShadow = true;
            m.receiveShadow = true;
          }
        });
        group.add(built.mesh);
        const ry = lm.rotY || 0;
        const cosR = Math.cos(ry);
        const sinR = Math.sin(ry);
        const toWorld = (lx, lz) => ({
          x: lm.x + lx * cosR + lz * sinR,
          z: (lm.z || 0) - lx * sinR + lz * cosR,
        });
        if (built.collider) {
          const { hw, hd, maxY } = built.collider;
          const rhw = hw * Math.abs(cosR) + hd * Math.abs(sinR);
          const rhd = hw * Math.abs(sinR) + hd * Math.abs(cosR);
          this._addBoxCollider(lm.x, lm.z || 0, rhw, rhd, maxY ?? 14, 'stone');
        }
        if (Array.isArray(built.extraColliders)) {
          built.extraColliders.forEach((ec) => {
            const wp = toWorld(ec.lx || 0, ec.lz || 0);
            if (ec.shape === 'cyl') {
              this._addCylCollider(wp.x, wp.z, ec.r, ec.maxY ?? 12, ec.mat || 'stone');
            } else {
              const rhw = ec.hw * Math.abs(cosR) + ec.hd * Math.abs(sinR);
              const rhd = ec.hw * Math.abs(sinR) + ec.hd * Math.abs(cosR);
              this._addBoxCollider(wp.x, wp.z, rhw, rhd, ec.maxY ?? 12, ec.mat || 'stone');
            }
          });
        }
        // Auto-register any slatted wooden benches built inside this landmark
        built.mesh.updateMatrixWorld(true);
        built.mesh.traverse((child) => {
          if (child.userData?.isSeatBench) {
            const wp = new THREE.Vector3();
            const wq = new THREE.Quaternion();
            child.getWorldPosition(wp);
            child.getWorldQuaternion(wq);
            const euler = new THREE.Euler().setFromQuaternion(wq, 'YXZ');
            // Bench slats face local -Z => sitter faces euler.y + PI
            const sitYaw = euler.y + Math.PI;
            this.benches.push({
              x: wp.x,
              z: wp.z,
              groundY: wp.y,
              seatY: wp.y + 0.51,
              yaw: sitYaw,
              facingX: Math.sin(sitYaw),
              facingZ: Math.cos(sitYaw),
              length: child.userData.benchLength || 2.4,
              label: lm.name ? `${lm.name} Bench` : 'Stall Bench',
            });
          }
        });
      }
    });

    // Guarantee every food/eatable stall has a cozy slatted wooden bench right nearby!
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4e2a, roughness: 0.78 });
    const benchIronMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.52, metalness: 0.7 });
    (city.npcs || []).forEach((npc) => {
      if (!npc.giftDish) return;
      const alreadyNear = this.benches.some(
        (b) => b.groundY < 0.4 && Math.hypot(b.x - npc.x, b.z - (npc.z || 0)) < 6.2
      );
      if (alreadyNear) return;
      const baseAngle = npc.rotY || 0;
      const candidates = [
        [Math.cos(baseAngle) * 3.1 + Math.sin(baseAngle) * 1.4, -Math.sin(baseAngle) * 3.1 + Math.cos(baseAngle) * 1.4],
        [-Math.cos(baseAngle) * 3.1 + Math.sin(baseAngle) * 1.4, Math.sin(baseAngle) * 3.1 + Math.cos(baseAngle) * 1.4],
        [Math.sin(baseAngle) * 4.2, Math.cos(baseAngle) * 4.2],
        [Math.cos(baseAngle) * 3.8, -Math.sin(baseAngle) * 3.8],
      ];
      let chosen = null;
      for (const [ox, oz] of candidates) {
        const bx = npc.x + ox;
        const bz = (npc.z || 0) + oz;
        const blocked = this.colliders.some((c) => {
          if (c.shape === 'cyl') return Math.hypot(bx - c.x, bz - c.z) < c.r + 1.5;
          return Math.abs(bx - c.x) < c.hw + 1.45 && Math.abs(bz - c.z) < c.hd + 1.15;
        });
        if (!blocked) {
          chosen = { x: bx, z: bz };
          break;
        }
      }
      if (!chosen) {
        chosen = { x: npc.x + Math.sin(baseAngle) * 3.4, z: (npc.z || 0) + Math.cos(baseAngle) * 3.4 };
      }
      const bRot = baseAngle + Math.PI; // Back against stall side, sitter looks out over open street
      const sitYaw = bRot + Math.PI;
      const bench = this._createWoodenBench(2.4, benchWoodMat, benchIronMat);
      bench.position.set(chosen.x, 0.04, chosen.z);
      bench.rotation.y = bRot;
      bench.traverse((m) => {
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      group.add(bench);
      const rhw = 1.2 * Math.abs(Math.cos(bRot)) + 0.42 * Math.abs(Math.sin(bRot));
      const rhd = 1.2 * Math.abs(Math.sin(bRot)) + 0.42 * Math.abs(Math.cos(bRot));
      this._addBoxCollider(chosen.x, chosen.z, rhw, rhd, 1.15, 'wood');
      this.benches.push({
        x: chosen.x,
        z: chosen.z,
        groundY: 0.04,
        seatY: 0.55,
        yaw: sitYaw,
        facingX: Math.sin(sitYaw),
        facingZ: Math.cos(sitYaw),
        length: 2.4,
        label: npc.shopName ? `${npc.shopName} Bench` : 'Stall Bench',
      });
    });

    // Outer residential ring built from shared instanced TownshipKit houses (keeps roads & landmarks clear)
    if (Array.isArray(city.outerHouses) && city.outerHouses.length > 0) {
      this.kit.addInstancedHouses(group, city.outerHouses);
    }

    // Living Courtyard Wildlife: fluttering butterflies & hopping sparrows
    this._buildGardenButterflies(group, city);
    this._buildCourtyardSparrows(group);

    scene.add(group);
    return {
      group,
      sun,
      animatedProps: this.animatedProps,
      colliders: this.colliders,
      waterColliders: this.waterColliders,
      benches: this.benches,
      sarovarCenter: this.sarovarCenter,
    };
  }

  /**
   * Builds the empty starter "Test Town" using strictly our shared procedural TownshipKit:
   * clear crossroads, 4 varied 1-3 floor houses, 1 sample corner shop, instanced trees & glowing lamps,
   * teak benches, railings, and the calm Chhatri pavilion corner.
   */
  _buildTestTown(city, scene, group, preset) {
    const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiInt);
    const sun = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    sun.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 160;
    sun.shadow.camera.left = -56;
    sun.shadow.camera.right = 56;
    sun.shadow.camera.top = 56;
    sun.shadow.camera.bottom = -56;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    const rim = new THREE.DirectionalLight(0xa3c2e6, 0.35);
    rim.position.set(-28, 20, -28);
    group.add(hemi, sun, rim);
    this._cityLights = { hemi, sun, rim, scene };

    // Ground grass meadow
    const grassTex = this.textures.grassField(preset.grassColor, [22, 22]);
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.02;
    terrain.receiveShadow = true;
    group.add(terrain);

    // Clear crossroads (7m wide along X and Z, keeping origin & roads unobstructed)
    const roadTex = this.textures.cobblestone(preset.roadColor, '#403a35', [12, 3]);
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88 });
    const curbMat = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#b5a998'), roughness: 0.85 });
    const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 72), roadMat);
    nsRoad.position.set(0, 0.01, 0);
    nsRoad.receiveShadow = true;
    const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(72, 0.04, 7.2), roadMat);
    ewRoad.position.set(0, 0.012, 0);
    ewRoad.receiveShadow = true;
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.0, 0.045, 24), roadMat);
    plaza.position.set(0, 0.015, 0);
    plaza.receiveShadow = true;
    const curbRing = new THREE.Mesh(new THREE.RingGeometry(6.7, 7.2, 28), curbMat);
    curbRing.rotation.x = -Math.PI / 2;
    curbRing.position.y = 0.042;
    group.add(nsRoad, ewRoad, plaza, curbRing);

    // Starter kit Houses (1 to 3 floors, parapet, water tank, balcony, coloured door, clothes line)
    (city.houses || []).forEach((h) => {
      const built = this.kit.createHouse(h);
      built.mesh.position.set(h.x, 0, h.z);
      built.mesh.rotation.y = h.rotY || 0;
      built.mesh.traverse((m) => {
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      group.add(built.mesh);
      const ry = h.rotY || 0;
      const cosR = Math.abs(Math.cos(ry));
      const sinR = Math.abs(Math.sin(ry));
      const rhw = built.collider.hw * cosR + built.collider.hd * sinR;
      const rhd = built.collider.hw * sinR + built.collider.hd * cosR;
      this._addBoxCollider(h.x, h.z, rhw, rhd, built.collider.maxY, 'stone');
    });

    // Sample corner Shop (open front, corrugated shutter, striped awning, original painted sign)
    (city.shops || []).forEach((sh) => {
      const built = this.kit.createShop(sh);
      built.mesh.position.set(sh.x, 0, sh.z);
      built.mesh.rotation.y = sh.rotY || 0;
      built.mesh.traverse((m) => {
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      group.add(built.mesh);
      this._addBoxCollider(sh.x, sh.z, built.collider.hw, built.collider.hd, built.collider.maxY, 'stone');
    });

    // Calm north Chhatri Pavilion corner (shows shared heritage dome kit piece)
    const chhatri = this.kit.createChhatri({ radius: 2.6, pillarCount: 8, stoneColor: 0xd9b38c, domeColor: 0xf4ede2 });
    chhatri.position.set(0, 0, -20);
    chhatri.traverse((m) => {
      if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }
    });
    group.add(chhatri);
    this._addCylCollider(0, -20, 2.2, 6, 'stone');

    // Teak benches beside the crossroad
    [
      { x: 5.5, z: -5.5, ry: -Math.PI * 0.75 },
      { x: -5.5, z: 5.5, ry: Math.PI * 0.25 },
    ].forEach((bs, idx) => {
      const b = this.kit.createTeakBench(2.4);
      b.position.set(bs.x, 0, bs.z);
      b.rotation.y = bs.ry;
      b.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      group.add(b);
      this.benches.push({
        x: bs.x, z: bs.z, groundY: 0, seatY: 0.51,
        yaw: bs.ry + Math.PI,
        facingX: Math.sin(bs.ry + Math.PI),
        facingZ: Math.cos(bs.ry + Math.PI),
        length: 2.4,
        label: `Square Bench ${idx + 1}`,
      });
    });

    // Parked scooter & auto rickshaw for prop showcase
    const auto = this.kit.createAutoRickshaw();
    auto.position.set(7.6, 0, 17);
    auto.rotation.y = -Math.PI * 0.5;
    group.add(auto);
    const scooter = this.kit.createScooter(0x0f766e);
    scooter.position.set(-7.5, 0, 17.5);
    scooter.rotation.y = 0.6;
    group.add(scooter);

    // Instanced Neem, Peepal & Mango trees + glowing heritage street lamps + railings
    this.kit.addInstancedTrees(group, city.trees || []);
    this.kit.addInstancedLamps(group, city.lamps || []);
    const rails = [];
    for (let i = -3; i <= 3; i++) {
      rails.push({ x: -16 + i * 2.1, z: -26.5 });
      rails.push({ x: 16 + i * 2.1, z: -26.5 });
    }
    this.kit.addInstancedRailings(group, rails);

    // Soft glowing horizon ring
    this._buildCourtyardSparrows(group);

    scene.add(group);
    return {
      group,
      sun,
      animatedProps: this.animatedProps,
      colliders: this.colliders,
      waterColliders: this.waterColliders,
      benches: this.benches,
      sarovarCenter: this.sarovarCenter,
    };
  }

  /**
   * Builds the full 240 × 240 m Betma Malwa Township with warm cream/terracotta tones,
   * patchwork fields on all edges, unobstructed 12 m E-W highway & 8 m N-S Bazaar street,
   * and all 12 exact landmarks reusing TownshipKit, buildShivlingShrine, Sarovar koi fish,
   * soaring Bus Stand ticket booth, and animated Town Talab ducks.
   */
  _buildBetmaMalwaTown(city, scene, group, preset) {
    const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiInt);
    const sun = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    sun.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 260;
    sun.shadow.camera.left = -95;
    sun.shadow.camera.right = 95;
    sun.shadow.camera.top = 95;
    sun.shadow.camera.bottom = -95;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.035;
    const rim = new THREE.DirectionalLight(0xf3c98d, 0.28);
    rim.position.set(-40, 26, -38);
    group.add(hemi, sun, rim);
    this._cityLights = { hemi, sun, rim, scene };

    // Shared Betma Malwa palette materials
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf6f1e8, roughness: 0.3, metalness: 0.05 });
    const whiteWall = new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.62 });
    const creamWall = new THREE.MeshStandardMaterial({ color: 0xe8d5ba, roughness: 0.8 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb86240, roughness: 0.84 });
    const sandMat = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#d6b084'), roughness: 0.78 });
    const deepSandMat = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#b08258'), roughness: 0.82 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xdba734, roughness: 0.24, metalness: 0.88 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99636, roughness: 0.26, metalness: 0.85 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.5, metalness: 0.7 });
    const woodMat = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#6a4428'), roughness: 0.78 });
    const saffronMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.62, side: THREE.DoubleSide });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e8fa8,
      roughness: 0.08,
      metalness: 0.16,
      transparent: true,
      opacity: 0.88,
    });
    const laneYellow = new THREE.MeshBasicMaterial({ color: 0xebd16a });
    const concreteMat = new THREE.MeshStandardMaterial({ map: this.textures.platformConcrete([10, 2]), roughness: 0.88 });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x4b4744, roughness: 0.92 });
    const dustyVergeMat = new THREE.MeshStandardMaterial({ color: 0xc7aa82, roughness: 0.96 });
    const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.72 });
    const yellowFlower = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });

    const shadowify = (obj) => {
      obj.traverse((m) => {
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
    };

    // --- 0. Warm dusty Malwa ground & surrounding agricultural fields on all 4 edges ---
    const groundTex = this.textures.grassField('#968b60', [34, 34]);
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.98 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.02;
    terrain.receiveShadow = true;
    group.add(terrain);

    // Patchwork wheat, mustard, soyabean & plowed soil fields around town perimeter
    const fieldColors = [0xd4aa49, 0x6c8c3c, 0xc39344, 0x809c44, 0x8b6b4b, 0xdfd06a];
    const fieldStrips = [
      ...[-110, -68, -28, 16, 60, 104].map((x, i) => ({ x, z: -136, w: 38, d: 34, c: fieldColors[i % fieldColors.length] })),
      ...[-108, -64, -22, 22, 66, 108].map((x, i) => ({ x, z: 136, w: 38, d: 34, c: fieldColors[(i + 2) % fieldColors.length] })),
      ...[-90, -48, -6, 36, 78].map((z, i) => ({ x: -134, z, w: 36, d: 38, c: fieldColors[(i + 3) % fieldColors.length] })),
      ...[-90, -48, -6, 36, 78].map((z, i) => ({ x: 134, z, w: 36, d: 38, c: fieldColors[(i + 1) % fieldColors.length] })),
    ];
    fieldStrips.forEach((fs) => {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(fs.w, fs.d),
        new THREE.MeshStandardMaterial({ color: fs.c, roughness: 0.96 })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(fs.x, 0.005, fs.z);
      strip.receiveShadow = true;
      group.add(strip);
    });

    // Subtle wooden fence posts lining field perimeter
    const fenceEntries = [];
    for (let v = -112; v <= 112; v += 8) {
      if (Math.abs(v) > 8) {
        fenceEntries.push({ x: v, z: -116, h: 1.05 });
        fenceEntries.push({ x: v, z: 116, h: 1.05 });
        fenceEntries.push({ x: -116, z: v, h: 1.05 });
        fenceEntries.push({ x: 116, z: v, h: 1.05 });
      }
    }
    this.kit.addInstancedRailings(group, fenceEntries);

    // --- 0B. CLEAR MAIN ROADS (Indore–Ahmedabad 12 m E-W at z=0, Bazaar St 8 m N-S at x=0) ---
    const ewVerge = new THREE.Mesh(new THREE.BoxGeometry(280, 0.03, 15.2), dustyVergeMat);
    ewVerge.position.set(0, 0.008, 0);
    ewVerge.receiveShadow = true;
    const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(280, 0.04, 12.0), asphaltMat);
    ewRoad.position.set(0, 0.015, 0);
    ewRoad.receiveShadow = true;
    group.add(ewVerge, ewRoad);

    for (let dx = -124; dx <= 124; dx += 8) {
      if (Math.abs(dx) < 6) continue;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.02, 0.24), laneYellow);
      dash.position.set(dx, 0.045, 0);
      group.add(dash);
    }

    const nsRoadMat = new THREE.MeshStandardMaterial({
      map: this.textures.cobblestone('#9c866a', '#524435', [3, 28]),
      roughness: 0.9,
    });
    const nsVerge = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.03, 134), dustyVergeMat);
    nsVerge.position.set(0, 0.009, 53);
    nsVerge.receiveShadow = true;
    const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.042, 134), nsRoadMat);
    nsRoad.position.set(0, 0.017, 53);
    nsRoad.receiveShadow = true;
    const northLink = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.04, 34), nsRoadMat);
    northLink.position.set(0, 0.016, -21);
    northLink.receiveShadow = true;
    group.add(nsVerge, nsRoad, northLink);

    // Subtle paved approach walkways linking landmarks to the main highway
    const gwPath = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.03, 34), concreteMat);
    gwPath.position.set(-60, 0.012, -21);
    gwPath.receiveShadow = true;
    const jainPath = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.03, 24), concreteMat);
    jainPath.position.set(-45, 0.012, 17);
    jainPath.receiveShadow = true;
    const talabPath = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.03, 22), concreteMat);
    talabPath.position.set(65, 0.012, -16);
    talabPath.receiveShadow = true;
    group.add(gwPath, jainPath, talabPath);

    // === 1. GURUDWARA BETMA SAHIB (-60, -55, 44×36×16) ===
    {
      const g = new THREE.Group();
      g.position.set(-60, 0, -55);
      const court = new THREE.Mesh(new THREE.BoxGeometry(44, 0.36, 36), marbleMat);
      court.position.y = 0.18;
      court.receiveShadow = true;
      g.add(court);

      [
        [-13.5, 17.6, 17, 0.55], [13.5, 17.6, 17, 0.55],
        [-13.5, -17.6, 17, 0.55], [13.5, -17.6, 17, 0.55],
        [-21.7, 0, 0.55, 35.6], [21.7, 0, 0.55, 35.6],
      ].forEach(([wx, wz, ww, wd]) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.15, wd), whiteWall);
        w.position.set(wx, 0.92, wz);
        g.add(w);
        this._addBoxCollider(-60 + wx, -55 + wz, ww * 0.5, wd * 0.5, 1.6, 'stone');
      });

      const gwGate = this.kit.createArchedGate({ width: 9.2, height: 5.2, color: 0xf4efe6, title: 'GURUDWARA BETMA SAHIB' });
      gwGate.position.set(0, 0.36, 17.6);
      g.add(gwGate);

      // Reflective square Sarovar pond at local (0, +12) -> world (-60, -43)
      const pondZ = 12.0;
      const sarBorder = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.48, 11.6), whiteWall);
      sarBorder.position.set(0, 0.44, pondZ);
      const sarWater = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.24, 10.0), waterMat);
      sarWater.position.set(0, 0.58, pondZ);
      g.add(sarBorder, sarWater);
      this.sarovarCenter = { x: -60, z: -55 + pondZ };

      // 14 animated swimming koi fish inside Sarovar
      const fishGroup = new THREE.Group();
      fishGroup.position.set(0, 0.72, pondZ);
      const fishPalette = [0xf97316, 0xfacc15, 0xef4444, 0xfef3c7, 0x38bdf8, 0xfb7185, 0xfb923c];
      for (let fi = 0; fi < 14; fi++) {
        const fg = new THREE.Group();
        const col = fishPalette[fi % fishPalette.length];
        const fMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.14 });
        const len = 0.22 + (fi % 3) * 0.05;
        const body = new THREE.Mesh(new THREE.SphereGeometry(len, 10, 8), fMat);
        body.scale.set(0.55, 0.58, 1.45);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(len * 0.6, len * 1.05, 4), fMat);
        tail.rotation.x = Math.PI / 2;
        tail.scale.set(0.26, 1, 1);
        tail.position.z = -len * 1.6;
        fg.add(body, tail);
        const ang = (fi / 14) * Math.PI * 2;
        const rad = 1.4 + (fi % 3) * 0.95;
        fg.position.set(Math.cos(ang) * rad, fi % 2 === 0 ? 0.03 : -0.02, Math.sin(ang) * rad);
        fg.rotation.y = ang + Math.PI / 2;
        fishGroup.add(fg);
        this.sarovarFish.push({
          mesh: fg, tail, x: fg.position.x, z: fg.position.z, y: fg.position.y,
          angle: ang + Math.PI / 2, speed: 0.85 + (fi % 4) * 0.22,
          turnTimer: 1 + (fi % 5) * 0.6, targetAngle: ang + Math.PI / 2, phase: fi * 0.7,
        });
      }
      this.sarovarFishGroup = fishGroup;
      g.add(fishGroup);

      // Main white sanctuary hall (height ~16 m including gold-tipped onion dome)
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.85, 14.5), marbleMat);
      plinth.position.set(0, 0.78, -5.5);
      const hall = new THREE.Mesh(new THREE.BoxGeometry(19.0, 7.6, 13.0), whiteWall);
      hall.position.set(0, 5.0, -5.5);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.42, 14.2), goldMat);
      cornice.position.set(0, 8.95, -5.5);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.95, 13.6), marbleMat);
      parapet.position.set(0, 9.6, -5.5);
      g.add(plinth, hall, cornice, parapet);

      // Arched golden entrances facing the courtyard & Sarovar
      [[0, 1.05, 0], [-5.2, 1.05, 0], [5.2, 1.05, 0]].forEach(([ax, az], idx) => {
        const w = idx === 0 ? 4.4 : 2.6;
        const h = idx === 0 ? 5.1 : 3.8;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, h + 0.4, 0.35), goldMat);
        frame.position.set(ax, 1.2 + h * 0.5, az);
        const door = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.38), woodMat);
        door.position.set(ax, 1.15 + h * 0.5, az + 0.08);
        g.add(frame, door);
      });

      const mainDome = this.kit.createOnionDome({ radius: 3.15, color: 0xfaf7f0 });
      mainDome.position.set(0, 10.05, -5.5);
      g.add(mainDome);

      [[-7.6, -10.4], [7.6, -10.4], [-7.6, -0.6], [7.6, -0.6]].forEach(([cx, cz]) => {
        const cd = this.kit.createChhatri({ radius: 1.5, pillarCount: 6, stoneColor: 0xf3eee4, domeColor: 0xfaf7f0 });
        cd.position.set(cx, 10.05, cz);
        g.add(cd);
      });

      // Tall saffron Nishan Sahib flag pole with swaying pennant
      const nPoleBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 1.8), marbleMat);
      nPoleBase.position.set(13.8, 0.78, 4.5);
      const nPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 16.5, 10), saffronMat);
      nPole.position.set(13.8, 8.9, 4.5);
      const flagPivot = new THREE.Group();
      flagPivot.position.set(13.9, 15.8, 4.5);
      const nFlag = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.8, 3), saffronMat);
      nFlag.rotation.z = -Math.PI / 2;
      nFlag.position.x = 1.9;
      flagPivot.add(nFlag);
      this.templeFlags.push({ pivot: flagPivot, phase: 0.2 });
      const khanda = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 14), goldMat);
      khanda.position.set(13.8, 17.5, 4.5);
      g.add(nPoleBase, nPole, flagPivot, khanda);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.6, 1.4),
        new THREE.MeshStandardMaterial({
          map: this.textures.signBoard('GURUDWARA BETMA SAHIB', '#1a365d', '#fff4d6', '#d9a941', 'Guru Nanak Dev Ji Heritage · Peaceful Precinct'),
        })
      );
      sign.position.set(0, 7.6, 1.12);
      g.add(sign);

      shadowify(g);
      group.add(g);
      this._addBoxCollider(-60, -55 - 5.5, 10.2, 7.2, 16.5, 'stone');
      this._addCylCollider(-60 + 13.8, -55 + 4.5, 0.9, 17.6, 'iron');
    }

    // === 2. LANGAR HALL (-60, -95, 30×18×7) ===
    {
      const g = new THREE.Group();
      g.position.set(-60, 0, -95);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(30, 0.42, 18), marbleMat);
      floor.position.y = 0.21;
      const backW = new THREE.Mesh(new THREE.BoxGeometry(30, 5.8, 0.6), creamWall);
      backW.position.set(0, 3.32, -8.7);
      const sideWL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.8, 18), creamWall);
      sideWL.position.set(-14.7, 3.32, 0);
      const sideWR = sideWL.clone();
      sideWR.position.x = 14.7;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(30.8, 0.48, 18.8), whiteWall);
      roof.position.y = 6.45;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(30.8, 0.62, 18.8), terracottaMat);
      parapet.position.y = 6.95;
      g.add(floor, backW, sideWL, sideWR, roof, parapet);

      for (let px = -12; px <= 12; px += 6) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 5.8, 10), whiteWall);
        p.position.set(px, 3.32, 8.4);
        g.add(p);
      }

      const matCloth = new THREE.MeshStandardMaterial({ color: 0xb94a32, roughness: 0.9 });
      [-3.5, 0.5, 4.5].forEach((rz) => {
        const runner = new THREE.Mesh(new THREE.BoxGeometry(20, 0.06, 1.55), matCloth);
        runner.position.set(-2.5, 0.45, rz);
        g.add(runner);
      });

      const steelMat = new THREE.MeshStandardMaterial({ color: 0xd0d7df, roughness: 0.25, metalness: 0.85 });
      [-4.2, -1.2, 1.8].forEach((pz) => {
        const stove = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, 1.8), terracottaMat);
        stove.position.set(11.2, 0.72, pz);
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.62, 0.85, 14), steelMat);
        pot.position.set(11.2, 1.45, pz);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 6, 14), steelMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(11.2, 1.86, pz);
        g.add(stove, pot, rim);
      });

      [[-5.5, -1.6], [1.2, 2.3], [7.8, -0.4]].forEach(([vx, vz], idx) => {
        const v = new THREE.Group();
        v.position.set(vx, 0.42, vz);
        const kurta = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.05, 8), whiteWall);
        kurta.position.y = 0.78;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc9926c }));
        head.position.y = 1.52;
        const turb = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), idx === 1 ? saffronMat : new THREE.MeshStandardMaterial({ color: 0x1e3a5f }));
        turb.scale.set(1.05, 0.76, 1.05);
        turb.position.y = 1.66;
        v.add(kurta, head, turb);
        g.add(v);
      });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.6, 1.25),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('LANGAR HALL', '#7c2d12', '#fff7e0', '#d9a941', 'Community Kitchen · Open to All') })
      );
      sign.position.set(0, 6.2, 9.45);
      g.add(sign);

      shadowify(g);
      group.add(g);
      this._addBoxCollider(-60, -95 - 8.7, 15.0, 0.45, 7.2, 'stone');
      this._addBoxCollider(-60 - 14.7, -95, 0.45, 9.0, 7.2, 'stone');
      this._addBoxCollider(-60 + 14.7, -95, 0.45, 9.0, 7.2, 'stone');
    }

    // === 3. TOWN TALAB (65, -65, 50×40×0) ===
    {
      const g = new THREE.Group();
      g.position.set(65, 0, -65);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(50, 0.46, 40), sandMat);
      bank.position.y = 0.08;
      bank.receiveShadow = true;
      const water = new THREE.Mesh(new THREE.BoxGeometry(46.8, 0.28, 36.8), waterMat);
      water.position.y = 0.2;
      g.add(bank, water);

      // Stepped stone ghats on south & west banks
      for (let s = 0; s < 4; s++) {
        const southStep = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.16, 1.1), deepSandMat);
        southStep.position.set(0, 0.36 - s * 0.06, 19.8 - s * 0.65);
        g.add(southStep);
        const westStep = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 12.0), deepSandMat);
        westStep.position.set(-24.8 + s * 0.65, 0.36 - s * 0.06, 0);
        g.add(westStep);
      }

      // Lotus pads & blossoms
      const padMat = new THREE.MeshStandardMaterial({ color: 0x3b8a3e, roughness: 0.72 });
      const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 });
      [
        [-14, -9], [-11, -11], [-12.5, -7], [12, -10], [15, -7.5], [10, 9],
        [14, 11], [-15, 8], [-12, 11], [2, -12], [-4, -9], [16, 2],
      ].forEach(([lx, lz], idx) => {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95 + (idx % 3) * 0.25, 0.95, 0.05, 10), padMat);
        pad.position.set(lx, 0.36, lz);
        g.add(pad);
        if (idx % 2 === 0) {
          const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 7), lotusMat);
          bloom.rotation.x = Math.PI;
          bloom.position.set(lx + 0.1, 0.48, lz - 0.1);
          g.add(bloom);
        }
      });

      // 6 animated ducks gliding smoothly across Town Talab
      const duckWhite = new THREE.MeshStandardMaterial({ color: 0xfdfaf3, roughness: 0.5 });
      const duckHead = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45 });
      const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
      for (let i = 0; i < 6; i++) {
        const dg = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 9, 7), duckWhite);
        body.scale.set(0.75, 0.6, 1.25);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), i % 2 === 0 ? duckHead : duckWhite);
        head.position.set(0, 0.28, 0.36);
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), beakMat);
        beak.rotation.x = Math.PI / 2;
        beak.position.set(0, 0.24, 0.56);
        dg.add(body, head, beak);
        const rx = 8 + (i % 3) * 5.2;
        const rz = 6 + (i % 2) * 5.0;
        const phase = i * 1.1;
        dg.position.set(Math.cos(phase) * rx, 0.42, Math.sin(phase) * rz);
        g.add(dg);
        this.talabDucks.push({ mesh: dg, rx, rz, speed: 0.18 + (i % 3) * 0.06, phase, dir: i % 2 === 0 ? 1 : -1 });
      }

      group.add(g);
    }

    // === 4. TALAB SHIV TEMPLE (65, -30, 14×14×12) — faces south toward highway ===
    {
      const g = new THREE.Group();
      g.position.set(65, 0, -30);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 14), marbleMat);
      floor.position.y = 0.15;
      const backW = new THREE.Mesh(new THREE.BoxGeometry(12.2, 5.4, 0.55), whiteWall);
      backW.position.set(0, 3.0, -5.8);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.4, 10.6), whiteWall);
      sideL.position.set(-5.85, 3.0, -0.75);
      const sideR = sideL.clone();
      sideR.position.x = 5.85;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.52, 12.6), whiteWall);
      roof.position.set(0, 5.95, -0.2);
      g.add(floor, backW, sideL, sideR, roof);

      [-5.1, -2.9, 2.9, 5.1].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 5.4, 10), marbleMat);
        col.position.set(px, 3.0, 4.9);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.26, 0.66), goldMat);
        cap.position.set(px, 5.65, 4.9);
        g.add(col, cap);
      });

      const shikhara = this.kit.createShikhara({ radius: 3.1, height: 5.5, color: 0xf4efe6 });
      shikhara.position.set(0, 6.2, -1.6);
      g.add(shikhara);
      const flagPivot = new THREE.Group();
      flagPivot.position.set(0, 12.6, -1.6);
      const sFlag = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.64), saffronMat);
      sFlag.position.x = 0.68;
      flagPivot.add(sFlag);
      this.templeFlags.push({ pivot: flagPivot, phase: 1.0 });
      g.add(flagPivot);

      // Hanging brass temple bell at the doorway
      const bellPivot = new THREE.Group();
      bellPivot.position.set(0, 5.65, 2.65);
      for (let ci = 0; ci < 9; ci++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 6, 10), brassMat);
        link.position.y = -0.11 - ci * 0.23;
        bellPivot.add(link);
      }
      const bBell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.44, 18), brassMat);
      bBell.position.y = -2.5;
      const bClapper = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), brassMat);
      bClapper.position.y = -2.78;
      bellPivot.add(bBell, bClapper);
      g.add(bellPivot);
      this.templeBells.push({ pivot: bellPivot, swingAmp: 0, type: 'betma_mandir' });

      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), i % 2 === 0 ? marigoldMat : yellowFlower);
        bead.position.set(-4.6 + u * 9.2, 5.42 - Math.sin(u * Math.PI) * 0.48, 5.15);
        g.add(bead);
      }

      // Reuse sculpted Shivling & Nandi shrine inside
      buildShivlingShrine(g, { marbleMat, animatedProps: this.animatedProps });

      const aartiPivot = this._createAartiThali(brassMat);
      aartiPivot.position.set(0, 2.55, 0.15);
      aartiPivot.visible = false;
      g.add(aartiPivot);
      this.templeAartis.push({ type: 'betma_mandir', group: aartiPivot, timer: 0, cx: 0, cy: 2.55, cz: 0.15 });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 1.15),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('TALAB SHIV TEMPLE', '#7c2d12', '#fff4d6', '#d4a437', 'Om Namah Shivaya · Walk In') })
      );
      sign.position.set(0, 6.72, 6.2);
      g.add(sign);

      shadowify(g);
      group.add(g);

      const peepal = this.kit.createTree('peepal', { scale: 1.45 });
      peepal.position.set(74.8, 0, -28.5);
      shadowify(peepal);
      group.add(peepal);

      // Back & side colliders aligned to rotY = 0 (open south doorway!)
      this._addBoxCollider(65, -30 - 5.8, 6.2, 0.4, 6.2, 'stone');
      this._addBoxCollider(65 - 5.85, -30 - 0.75, 0.4, 5.4, 6.2, 'stone');
      this._addBoxCollider(65 + 5.85, -30 - 0.75, 0.4, 5.4, 6.2, 'stone');
      this._addCylCollider(74.8, -28.5, 0.65, 6.0, 'wood');
    }

    // === 5. BUS STAND (35, -18, 15×12×5+ airy tin shed & ticket booth) ===
    {
      const sp = city.stationPos || { x: 35, z: -18 };
      const sx = sp.x;
      const sz = sp.z;
      const st = new THREE.Group();
      st.name = 'BetmaBusStand';

      const laneZ = sz - 8.3;
      const busLane = new THREE.Mesh(new THREE.BoxGeometry(88, 0.08, 7.6), asphaltMat);
      busLane.position.set(sx, 0.03, laneZ);
      busLane.receiveShadow = true;
      st.add(busLane);
      for (let dx = -38; dx <= 38; dx += 6.5) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.02, 0.2), laneYellow);
        dash.position.set(sx + dx, 0.08, laneZ);
        st.add(dash);
      }

      const plat = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.85, 11.6), concreteMat);
      plat.position.set(sx, 0.425, sz);
      plat.receiveShadow = true;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.05, 0.45), laneYellow);
      curb.position.set(sx, 0.86, sz - 5.55);
      st.add(plat, curb);

      const tinMat = new THREE.MeshStandardMaterial({
        map: this.textures.corrugatedRoof('#4b6b88', [6, 2]),
        roughness: 0.48,
        metalness: 0.5,
        side: THREE.DoubleSide,
      });
      const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.24, 9.6), tinMat);
      shedRoof.position.set(sx, 7.6, sz - 0.6);
      shedRoof.rotation.x = 0.08;
      st.add(shedRoof);
      [sx - 6.8, sx, sx + 6.8].forEach((px) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.9, 8), ironMat);
        p.position.set(px, 4.25, sz + 1.8);
        const pf = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.9, 8), ironMat);
        pf.position.set(px, 4.25, sz - 4.2);
        st.add(p, pf);
      });

      const officeX = sx - 3.9;
      const officeZ = sz + 5.7;
      const office = new THREE.Mesh(new THREE.BoxGeometry(8.2, 6.8, 4.4), creamWall);
      office.position.set(officeX, 4.25, officeZ);
      const officeTrim = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.36, 4.7), new THREE.MeshStandardMaterial({ color: 0x1a4173, roughness: 0.45 }));
      officeTrim.position.set(officeX, 7.75, officeZ);
      const winLedge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.6), concreteMat);
      winLedge.position.set(sx - 1.6, 1.9, officeZ - 2.35);
      const clerk = new THREE.Group();
      clerk.position.set(sx - 1.6, 1.98, officeZ - 2.18);
      const cTorso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.6, 0.24), whiteWall);
      cTorso.position.y = 0.32;
      const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc9926c }));
      cHead.position.y = 0.8;
      clerk.add(cTorso, cHead);
      const busSign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.6, 1.38),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('BETMA BUS STAND', '#1a4173', '#fff4d6', '#d9a941', 'AC Express Bus → Indore') })
      );
      busSign.rotation.y = Math.PI;
      busSign.position.set(officeX, 6.2, officeZ - 2.25);
      st.add(office, officeTrim, winLedge, clerk, busSign);

      const bWait = this.kit.createTeakBench(2.6);
      bWait.position.set(sx + 4.2, 0.85, sz + 1.0);
      st.add(bWait);

      // Parked regional waiting bus to Indore at south roadside bay
      const waitingBus = this.kit.createStaticBus(0x9f1239);
      waitingBus.rotation.y = Math.PI / 2;
      waitingBus.position.set(sx, 0, -9.8);
      st.add(waitingBus);

      shadowify(st);
      group.add(st);
      this._addBoxCollider(officeX, officeZ, 4.2, 2.3, 8.0, 'stone');
    }

    // === 6. BHOJ HISTORY PAVILION (-30, -18, 8×8×4) ===
    {
      const g = new THREE.Group();
      g.position.set(-30, 0, -18);
      const base = new THREE.Mesh(new THREE.BoxGeometry(8, 0.55, 8), sandMat);
      base.position.y = 0.275;
      const chhatri = this.kit.createChhatri({ radius: 3.1, pillarCount: 4, stoneColor: 0xc99668, domeColor: 0xe8dfd0 });
      chhatri.position.y = 0.55;
      g.add(base, chhatri);

      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.15, 1.2), deepSandMat);
      ped.position.y = 1.12;
      const copperMat = new THREE.MeshStandardMaterial({
        color: 0xc86d3b,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        roughness: 0.28,
        metalness: 0.82,
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.85, 0.08), copperMat);
      plate.rotation.x = -0.35;
      plate.position.set(0, 1.98, 0);
      const glow = new THREE.PointLight(0xffb44c, 1.4, 8, 2);
      glow.position.set(0, 2.4, 0.35);
      g.add(ped, plate, glow);
      this.kit.nightPointLights.push({ light: glow, maxIntensity: 2.2 });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 0.82),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('BHOJ PAVILION', '#4a2e16', '#fde68a', '#d97706', '1020 CE Copper Plate') })
      );
      sign.position.set(0, 1.12, 0.64);
      g.add(sign);

      shadowify(g);
      group.add(g);
      this._addCylCollider(-30, -18, 1.2, 3.0, 'stone');
    }

    // === 7. BAZAAR WEST ROW (-14, 55, 10×70×6) — facing east (+x) ===
    {
      const rowBack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.6, 70), creamWall);
      rowBack.position.set(-18.4, 2.8, 55);
      group.add(rowBack);
      const westShops = [
        { z: 29, name: 'Sharma Kirana', sub: 'Grains & Provisions', awningColor: '#9f2a2b', signBg: '#273645' },
        { z: 46, name: 'Malwa Vastra', sub: 'Cotton & Sarees', awningColor: '#0f766e', signBg: '#3c2618' },
        { z: 63, name: 'Kesar Mishthan', sub: 'Fresh Malwa Sweets', awningColor: '#b45309', signBg: '#4c1d24' },
        { z: 80, name: 'Patel Cycle Works', sub: 'Repair & Spares', awningColor: '#1d4ed8', signBg: '#1e293b' },
      ];
      westShops.forEach((s) => {
        const built = this.kit.createShop({
          name: s.name, sub: s.sub, width: 13.5, depth: 8.6, height: 5.2,
          wallColor: 0xe6d2b6, awningColor: s.awningColor, signBg: s.signBg,
        });
        built.mesh.position.set(-13.8, 0, s.z);
        built.mesh.rotation.y = Math.PI / 2;
        shadowify(built.mesh);
        group.add(built.mesh);
        this._addBoxCollider(-13.8, s.z, 4.4, 6.9, 6.0, 'stone');
      });
    }

    // === 8. BAZAAR EAST ROW (14, 55, 10×70×6) — facing west (-x) ===
    {
      const rowBack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.6, 70), creamWall);
      rowBack.position.set(18.4, 2.8, 55);
      group.add(rowBack);
      const eastShops = [
        { z: 29, name: 'Raju Tea & Poha', sub: 'Kulhad Chai & Indori Poha', awningColor: '#c2410c', signBg: '#3b1f14' },
        { z: 46, name: 'Azad Tailor House', sub: 'Kurta & Suit Stitching', awningColor: '#15803d', signBg: '#1f2d24' },
        { z: 63, name: 'Narmada Mobiles', sub: 'Sales & Recharge', awningColor: '#1e40af', signBg: '#172554' },
        { z: 80, name: 'Hot Jalebi Counter', sub: 'Crispy Desi Ghee Jalebi', awningColor: '#b45309', signBg: '#78350f' },
      ];
      eastShops.forEach((s) => {
        const built = this.kit.createShop({
          name: s.name, sub: s.sub, width: 13.5, depth: 8.6, height: 5.2,
          wallColor: 0xebd9c0, awningColor: s.awningColor, signBg: s.signBg,
        });
        built.mesh.position.set(13.8, 0, s.z);
        built.mesh.rotation.y = -Math.PI / 2;
        shadowify(built.mesh);
        group.add(built.mesh);
        this._addBoxCollider(13.8, s.z, 4.4, 6.9, 6.0, 'stone');
      });

      this._addSteamPlume(group, 8.8, 1.55, 29.0, { count: 4, size: 0.22, rise: 1.8 });
      this._addSteamPlume(group, 8.8, 1.55, 80.0, { count: 4, size: 0.24, rise: 1.9, sizzle: true });

      const rajuBench = this.kit.createTeakBench(2.4);
      rajuBench.position.set(6.8, 0, 32.8);
      rajuBench.rotation.y = Math.PI / 2;
      shadowify(rajuBench);
      group.add(rajuBench);
      this.benches.push({
        x: 6.8, z: 32.8, groundY: 0, seatY: 0.51,
        yaw: -Math.PI / 2, facingX: -1, facingZ: 0, length: 2.4,
        label: 'Raju Tea Stall Bench',
      });
    }

    // === 9. WEEKLY HAAT GROUND (55, 45, 44×34×3) ===
    {
      const g = new THREE.Group();
      g.position.set(55, 0, 45);
      const ground = new THREE.Mesh(new THREE.BoxGeometry(44, 0.08, 34), dustyVergeMat);
      ground.position.y = 0.02;
      ground.receiveShadow = true;
      g.add(ground);

      const canopyPalette = [0xdc2626, 0x0d9488, 0xd97706, 0x4338ca, 0xbe185d, 0x15803d];
      const vegColors = [0xdc2626, 0x16a34a, 0xfacc15, 0x9333ea];
      let si = 0;
      [-8, 0, 8].forEach((rz) => {
        [-12, -4, 4, 12].forEach((rx) => {
          const stall = new THREE.Group();
          stall.position.set(rx, 0, rz);
          const table = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.78, 2.2), woodMat);
          table.position.y = 0.42;
          [[-2, -1], [2, -1], [-2, 1], [2, 1]].forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), woodMat);
            p.position.set(px, 1.3, pz);
            stall.add(p);
          });
          const cloth = new THREE.Mesh(
            new THREE.BoxGeometry(4.6, 0.1, 2.8),
            new THREE.MeshStandardMaterial({ color: canopyPalette[si % canopyPalette.length], roughness: 0.85 })
          );
          cloth.position.y = 2.62;
          cloth.rotation.x = 0.08;
          for (let c = 0; c < 3; c++) {
            const pile = new THREE.Mesh(
              new THREE.SphereGeometry(0.32, 8, 6),
              new THREE.MeshStandardMaterial({ color: vegColors[(si + c) % vegColors.length], roughness: 0.65 })
            );
            pile.scale.set(1.2, 0.55, 1.0);
            pile.position.set(-1.1 + c * 1.1, 0.96, 0);
            stall.add(pile);
          }
          stall.add(table, cloth);
          g.add(stall);
          si++;
        });
      });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 1.15),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('WEEKLY HAAT GROUND', '#7c2d12', '#fff4d6', '#f59e0b', 'Cloth · Vegetables · Bangles') })
      );
      sign.position.set(0, 3.3, -16.8);
      g.add(sign);

      shadowify(g);
      group.add(g);
    }

    // === 10. JAIN MANDIR (-45, 35, 18×18×12) ===
    {
      const g = new THREE.Group();
      g.position.set(-45, 0, 35);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(18, 0.72, 18), marbleMat);
      plinth.position.y = 0.36;
      const body = new THREE.Mesh(new THREE.BoxGeometry(12.4, 5.2, 11.4), marbleMat);
      body.position.set(0, 3.3, -1.2);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.34, 12.2), whiteWall);
      cornice.position.set(0, 6.02, -1.2);
      g.add(plinth, body, cornice);

      [-4.8, -1.6, 1.6, 4.8].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.0, 12), marbleMat);
        col.position.set(px, 3.22, 6.6);
        g.add(col);
      });
      const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.4, 3.8), marbleMat);
      porticoRoof.position.set(0, 5.88, 6.2);
      g.add(porticoRoof);

      const spire = this.kit.createShikhara({ radius: 2.35, height: 5.2, color: 0xfaf7f2 });
      spire.position.set(0, 6.18, -1.5);
      g.add(spire);
      const flagPivot = new THREE.Group();
      flagPivot.position.set(0, 12.35, -1.5);
      const jFlag = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.56), new THREE.MeshStandardMaterial({ color: 0xfef3c7, side: THREE.DoubleSide }));
      jFlag.position.x = 0.58;
      flagPivot.add(jFlag);
      this.templeFlags.push({ pivot: flagPivot, phase: 2.1 });
      g.add(flagPivot);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 1.05),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('SHRI JAIN MANDIR', '#475569', '#ffffff', '#e2e8f0', 'White Marble Sanctuary') })
      );
      sign.position.set(0, 6.65, 8.15);
      g.add(sign);

      shadowify(g);
      group.add(g);
      this._addBoxCollider(-45, 35 - 1.2, 6.4, 6.0, 12.5, 'stone');
    }

    // === 11. TOWN SCHOOL (-70, 75, 40×26×8) ===
    {
      const g = new THREE.Group();
      g.position.set(-70, 0, 75);
      const wingA = new THREE.Mesh(new THREE.BoxGeometry(36, 7.2, 9.6), creamWall);
      wingA.position.set(0, 3.6, -7.8);
      const wingARoof = new THREE.Mesh(new THREE.BoxGeometry(36.6, 0.55, 10.2), terracottaMat);
      wingARoof.position.set(0, 7.45, -7.8);
      const wingB = new THREE.Mesh(new THREE.BoxGeometry(10.0, 7.2, 18.0), creamWall);
      wingB.position.set(-13.0, 3.6, 3.5);
      const wingBRoof = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 18.6), terracottaMat);
      wingBRoof.position.set(-13.0, 7.45, 3.5);
      g.add(wingA, wingARoof, wingB, wingBRoof);

      for (let f = 0; f < 2; f++) {
        const wy = 2.1 + f * 3.2;
        [-12, -6, 0, 6, 12].forEach((wx) => {
          const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.16), this.kit.sharedMats.glassNight);
          w.position.set(wx, wy, -2.95);
          g.add(w);
        });
      }

      const playGround = new THREE.Mesh(new THREE.PlaneGeometry(24, 15.5), dustyVergeMat);
      playGround.rotation.x = -Math.PI / 2;
      playGround.position.set(5.5, 0.04, 5.2);
      g.add(playGround);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 9.2, 8), ironMat);
      pole.position.set(5.5, 4.6, 1.0);
      const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.34, 0.05), saffronMat);
      fTop.position.set(6.35, 8.75, 1.0);
      const fMid = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.34, 0.05), whiteWall);
      fMid.position.set(6.35, 8.41, 1.0);
      const fBot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.34, 0.05), new THREE.MeshStandardMaterial({ color: 0x15803d }));
      fBot.position.set(6.35, 8.07, 1.0);
      g.add(pole, fTop, fMid, fBot);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.2, 1.3),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('BETMA VIDYALAYA', '#1e3a5f', '#fff7e0', '#d97706', 'Town School & Playground') })
      );
      sign.position.set(0, 6.2, -2.85);
      g.add(sign);

      shadowify(g);
      group.add(g);
      this._addBoxCollider(-70, 75 - 7.8, 18.2, 5.0, 8.0, 'stone');
      this._addBoxCollider(-70 - 13.0, 75 + 3.5, 5.2, 9.2, 8.0, 'stone');
    }

    // === 12. FAMILY HOUSE PLOT (90, 85, 20×20) — empty decorated personal plot ===
    {
      const g = new THREE.Group();
      g.position.set(90, 0, 85);
      const plotPad = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 20), new THREE.MeshStandardMaterial({ color: 0xddd1bc, roughness: 0.9 }));
      plotPad.position.y = 0.05;
      plotPad.receiveShadow = true;
      g.add(plotPad);

      [
        [0, -9.8, 20, 0.45],
        [0, 9.8, 20, 0.45],
        [9.8, 0, 0.45, 20],
        [-9.8, -6.2, 0.45, 7.6],
        [-9.8, 6.2, 0.45, 7.6],
      ].forEach(([wx, wz, ww, wd]) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.15, wd), sandMat);
        wall.position.set(wx, 0.65, wz);
        g.add(wall);
      });

      const gate = this.kit.createArchedGate({ width: 5.4, height: 3.6, color: 0xc99668, title: 'FAMILY HOUSE PLOT' });
      gate.rotation.y = Math.PI / 2;
      gate.position.set(-9.8, 0.08, 0);
      g.add(gate);

      [[-7.8, -7.8], [7.8, -7.8], [-7.8, 7.8], [7.8, 7.8]].forEach(([sx, sz]) => {
        const sap = this.kit.createTree('mango', { scale: 0.42 });
        sap.position.set(sx, 0.08, sz);
        g.add(sap);
        const lmp = this.kit.createStreetLamp({ height: 2.2 });
        lmp.position.set(sx * 0.85, 0.08, sz * 0.85);
        g.add(lmp);
      });
      const rangoli = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 2.2, 16),
        new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide })
      );
      rangoli.rotation.x = -Math.PI / 2;
      rangoli.position.y = 0.14;
      g.add(rangoli);

      shadowify(g);
      group.add(g);
    }

    // --- Shared Kit Instanced Houses, Trees & Street Lamps ---
    this.kit.addInstancedHouses(group, city.outerHouses || []);
    this.kit.addInstancedTrees(group, city.trees || []);

    const roadLamps = [];
    for (let x = -100; x <= 100; x += 22) {
      if (Math.abs(x) < 10) continue;
      roadLamps.push({ x, z: -7.2 });
      roadLamps.push({ x, z: 7.2 });
    }
    for (let z = 18; z <= 92; z += 18) {
      roadLamps.push({ x: -5.4, z });
      roadLamps.push({ x: 5.4, z });
    }
    this.kit.addInstancedLamps(group, roadLamps);

    const auto1 = this.kit.createAutoRickshaw();
    auto1.position.set(22, 0, -9.2);
    auto1.rotation.y = Math.PI / 2;
    const scoot1 = this.kit.createScooter(0x0f766e);
    scoot1.position.set(-7.2, 0, 22.5);
    scoot1.rotation.y = 0.35;
    const scoot2 = this.kit.createScooter(0xb45309);
    scoot2.position.set(7.2, 0, 42.5);
    scoot2.rotation.y = -0.3;
    shadowify(auto1);
    group.add(auto1, scoot1, scoot2);

    this._buildGardenButterflies(group, city);
    this._buildCourtyardSparrows(group);

    scene.add(group);
    return {
      group,
      sun,
      animatedProps: this.animatedProps,
      colliders: this.colliders,
      waterColliders: this.waterColliders,
      benches: this.benches,
      sarovarCenter: this.sarovarCenter,
    };
  }

  /**
   * Builds the full 400 × 400 m Indore Royal City & Food Capital:
   * MG Road (14 m E-W), Cross Road (10 m N-S), Khan River (z=-78..-62) with bridge at x=0,
   * all 16 exact landmarks, Day↔Night Sarafa Bazaar swap, live 4-faced Gandhi Hall clock,
   * Pipliyapala paddle boats, MG Road bus drop-off beside Rajwada Chowk, and Indore Junction → Khandwa.
   */
  _buildIndoreRoyalCity(city, scene, group, preset) {
    const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiInt);
    const sun = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    sun.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 360;
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    const rim = new THREE.DirectionalLight(0xa3c2e6, 0.34);
    rim.position.set(-48, 32, -45);
    group.add(hemi, sun, rim);
    this._cityLights = { hemi, sun, rim, scene };

    const stoneCream = new THREE.MeshStandardMaterial({ color: 0xf1e9db, roughness: 0.68 });
    const stoneIvory = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.52 });
    const sandStone = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#d6a878'), roughness: 0.76 });
    const darkStone = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#8a6b52'), roughness: 0.84 });
    const redStone = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#a84b3c'), roughness: 0.76 });
    const woodTeak = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#5c3720'), roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a834, roughness: 0.25, metalness: 0.86 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x7a542d, roughness: 0.38, metalness: 0.72 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d2228, roughness: 0.45, metalness: 0.78 });
    const saffronMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.58, side: THREE.DoubleSide });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x1b8ca8, roughness: 0.08, metalness: 0.16, transparent: true, opacity: 0.88,
    });
    const lawnMat = new THREE.MeshStandardMaterial({ map: this.textures.grassField('#4f8442', [8, 8]), roughness: 0.94 });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x45474c, roughness: 0.92 });
    const laneYellow = new THREE.MeshBasicMaterial({ color: 0xf0cf62 });
    const concreteMat = new THREE.MeshStandardMaterial({ map: this.textures.platformConcrete([10, 2]), roughness: 0.88 });
    const glassCurtain = new THREE.MeshStandardMaterial({
      color: 0x62a9c4, roughness: 0.14, metalness: 0.55,
      emissive: new THREE.Color(0x3b82f6), emissiveIntensity: 0.18,
    });
    this.kit.registerWindowMaterial(glassCurtain);

    const shadowify = (obj) => {
      obj.traverse((m) => {
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
    };

    // --- 0. Ground plane (600×600 m) ---
    const groundTex = this.textures.grassField('#7b8a58', [44, 44]);
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 600),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.97 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.02;
    terrain.receiveShadow = true;
    group.add(terrain);

    // --- 0B. CLEAR ROADS: MG Road (14 m E-W, z=0) & Cross Road (10 m N-S, x=0) ---
    const mgRoad = new THREE.Mesh(new THREE.BoxGeometry(420, 0.04, 14.0), asphaltMat);
    mgRoad.position.set(0, 0.016, 0);
    mgRoad.receiveShadow = true;
    const crossRoad = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.042, 420), asphaltMat);
    crossRoad.position.set(0, 0.018, 0);
    crossRoad.receiveShadow = true;
    group.add(mgRoad, crossRoad);

    for (let d = -192; d <= 192; d += 10) {
      if (Math.abs(d) > 8) {
        const dashEW = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.02, 0.26), laneYellow);
        dashEW.position.set(d, 0.045, 0);
        group.add(dashEW);
      }
      if (Math.abs(d) > 8 && (d < -80 || d > -60)) {
        const dashNS = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 4.6), laneYellow);
        dashNS.position.set(0, 0.046, d);
        group.add(dashNS);
      }
    }

    const lalBaghWalk = new THREE.Mesh(new THREE.BoxGeometry(14, 0.03, 44), concreteMat);
    lalBaghWalk.position.set(100, 0.012, 88);
    lalBaghWalk.receiveShadow = true;
    const northAve = new THREE.Mesh(new THREE.BoxGeometry(140, 0.03, 6), concreteMat);
    northAve.position.set(70, 0.012, -102);
    northAve.receiveShadow = true;
    group.add(lalBaghWalk, northAve);

    // --- 0C. KHAN RIVER (z = -78..-62) + STONE BRIDGE AT x = 0 ---
    const riverWater = new THREE.Mesh(new THREE.BoxGeometry(440, 0.42, 15.2), waterMat);
    riverWater.position.set(0, -0.06, -70);
    const bankS = new THREE.Mesh(new THREE.BoxGeometry(440, 0.55, 1.4), darkStone);
    bankS.position.set(0, 0.2, -62.0);
    const bankN = bankS.clone();
    bankN.position.z = -78.0;
    group.add(riverWater, bankS, bankN);

    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 18.8), stoneCream);
    bridgeDeck.position.set(0, 0.06, -70);
    bridgeDeck.receiveShadow = true;
    [-5.6, 5.6].forEach((bx) => {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.25, 18.8), redStone);
      parapet.position.set(bx, 0.85, -70);
      group.add(parapet);
      [-79, -70, -61].forEach((bz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.95), stoneIvory);
        post.position.set(bx, 1.05, bz);
        group.add(post);
      });
    });
    group.add(bridgeDeck);

    // MG Road Bus Arrival Curb beside Rajwada Chowk (x = -40, z = 8.3)
    {
      const bp = city.busArrivalPos || { x: -40, z: 8.3 };
      const curb = new THREE.Mesh(new THREE.BoxGeometry(18, 0.28, 3.0), concreteMat);
      curb.position.set(bp.x, 0.12, bp.z - 0.1);
      const curbLine = new THREE.Mesh(new THREE.BoxGeometry(18, 0.04, 0.28), laneYellow);
      curbLine.position.set(bp.x, 0.27, bp.z - 1.5);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.6, 8), ironMat);
      post.position.set(bp.x + 8.0, 2.3, bp.z);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 1.2, 0.14),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('BETMA BUS STOP', '#1a4173', '#fff4d6', '#d9a941', 'MG Road · Rajwada Chowk') })
      );
      board.position.set(bp.x + 8.0, 4.6, bp.z);
      group.add(curb, curbLine, post, board);
    }

    // === 1. RAJWADA PALACE (-40, -30, 44×28×28) ===
    {
      const g = new THREE.Group();
      g.position.set(-40, 0, -30);
      const base = new THREE.Mesh(new THREE.BoxGeometry(44, 9.2, 26), sandStone);
      base.position.y = 4.6;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(45.2, 0.85, 27.2), darkStone);
      plinth.position.y = 0.42;
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 7.6, 0.8), darkStone);
      doorFrame.position.set(0, 4.1, 13.05);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.4, 0.55), woodTeak);
      doorLeaf.position.set(0, 3.55, 13.3);
      g.add(plinth, base, doorFrame, doorLeaf);

      const floors = [
        [41.5, 3.6, 23.0, 11.0, woodTeak],
        [38.5, 3.5, 21.0, 14.55, stoneIvory],
        [35.0, 3.4, 19.0, 18.0, woodTeak],
        [31.5, 3.2, 17.0, 21.3, stoneIvory],
        [26.0, 3.0, 15.0, 24.4, sandStone],
      ];
      floors.forEach(([w, h, d, y, mat], fi) => {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        tier.position.y = y;
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.34, d + 1.0), stoneCream);
        cornice.position.y = y + h * 0.5;
        g.add(tier, cornice);
        const winCount = Math.max(4, 8 - fi);
        for (let i = 0; i < winCount; i++) {
          const wx = -w * 0.4 + (i / (winCount - 1)) * w * 0.8;
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.8, 0.22), this.kit.sharedMats.glassNightWarm);
          win.position.set(wx, y, d * 0.5 + 0.08);
          g.add(win);
          if (fi % 2 === 0 && Math.abs(wx) > 2.5) {
            const jh = this.kit.createJharokhaBalcony({ width: 2.1, color: 0xc99668 });
            jh.position.set(wx, y - 0.9, d * 0.5);
            g.add(jh);
          }
        }
      });

      const crest = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 4), goldMat);
      crest.rotation.y = Math.PI / 4;
      crest.position.set(0, 27.1, 0);
      g.add(crest);

      [-21.2, 21.2].forEach((bx) => {
        const bastion = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.3, 18.5, 8), sandStone);
        bastion.position.set(bx, 9.25, 11.2);
        const cap = this.kit.createOnionDome({ radius: 3.1, color: 0xf4eee2 });
        cap.position.set(bx, 18.5, 11.2);
        g.add(bastion, cap);
      });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(11.0, 1.65),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('RAJWADA PALACE', '#4a2511', '#fff3d6', '#d9a941', 'Seven-Storey Holkar Heritage') })
      );
      sign.position.set(0, 8.2, 13.55);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-40, -30, 22.4, 14.0, 28.0, 'stone');
    }

    // === 2. RAJWADA CHOWK GARDEN (-40, 22, 40×24×3) ===
    {
      const g = new THREE.Group();
      g.position.set(-40, 0, 22);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(40, 0.16, 24), lawnMat);
      lawn.position.y = 0.06;
      lawn.receiveShadow = true;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(40.8, 0.36, 24.8), stoneCream);
      curb.position.y = 0.02;
      g.add(curb, lawn);

      const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.72, 20), stoneCream);
      basin.position.set(-7.5, 0.42, 0);
      const fWater = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.14, 20), waterMat);
      fWater.position.set(-7.5, 0.76, 0);
      const fSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 2.2, 10), stoneIvory);
      fSpout.position.set(-7.5, 1.35, 0);
      g.add(basin, fWater, fSpout);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 4.2), stoneCream);
      plinth.position.set(8.5, 0.35, 0);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 3.2), darkStone);
      ped.position.set(8.5, 1.3, 0);
      const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.9, 10), bronzeMat);
      sBase.position.set(8.5, 3.45, 0);
      const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bronzeMat);
      sHead.position.set(8.5, 4.65, 0);
      const sCrown = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 8), goldMat);
      sCrown.position.set(8.5, 5.02, 0);
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(3.0, 0.8),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('DEVI AHILYABAI', '#2e1d12', '#fde68a', '#c49642', 'Holkar Queen') })
      );
      plaque.position.set(8.5, 1.4, -1.65);
      plaque.rotation.y = Math.PI;
      g.add(plinth, ped, sBase, sHead, sCrown, plaque);

      [[-14, -8], [14, -8]].forEach(([fx, fz]) => {
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.45, 10), woodTeak);
        basket.position.set(fx, 0.32, fz);
        const blooms = new THREE.Mesh(new THREE.SphereGeometry(0.65, 9, 7), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        blooms.scale.set(1, 0.45, 1);
        blooms.position.set(fx, 0.58, fz);
        g.add(basket, blooms);
      });
      const b1 = this.kit.createTeakBench(2.4);
      b1.position.set(0, 0.14, 9.2);
      const b2 = this.kit.createTeakBench(2.4);
      b2.position.set(0, 0.14, -9.2);
      b2.rotation.y = Math.PI;
      g.add(b1, b2);
      shadowify(g);
      group.add(g);
      this._addCylCollider(-40 - 7.5, 22, 4.4, 2.6, 'stone');
      this._addBoxCollider(-40 + 8.5, 22, 2.1, 2.1, 5.2, 'stone');
    }

    // === 3. SARAFA BAZAAR (-95, 40, 60×20×7) — LIVE Day↔Night Swap! ===
    {
      const g = new THREE.Group();
      g.position.set(-95, 0, 40);
      const paved = new THREE.Mesh(new THREE.BoxGeometry(60, 0.08, 20), concreteMat);
      paved.position.y = 0.02;
      paved.receiveShadow = true;
      g.add(paved);

      const dayDisplayGroup = new THREE.Group();
      const shuttersGroup = new THREE.Group();
      const nightStallsGroup = new THREE.Group();
      const steamMeshes = [];

      ['Holkar Jewellers', 'Shree Swarna Mahal', 'Malwa Ornaments', 'Sarafa Gems & Gold', 'Kesar Bullion House'].forEach((nm, i) => {
        const sx = -24 + i * 12;
        const body = new THREE.Mesh(new THREE.BoxGeometry(11.4, 6.2, 8.8), stoneCream);
        body.position.set(sx, 3.1, 5.2);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.4, 9.2), goldMat);
        trim.position.set(sx, 6.3, 5.2);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(9.6, 1.25),
          new THREE.MeshStandardMaterial({ map: this.textures.signBoard(nm, '#3a1f16', '#fde68a', '#d9a941', 'Gold & Silver Heritage') })
        );
        sign.position.set(sx, 5.3, 0.72);
        sign.rotation.y = Math.PI;
        g.add(body, trim, sign);

        const glassWin = new THREE.Mesh(
          new THREE.BoxGeometry(8.6, 2.8, 0.2),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.2 })
        );
        glassWin.position.set(sx, 2.2, 0.78);
        dayDisplayGroup.add(glassWin);

        const shut = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.6, 0.28), this.kit.sharedMats.shutterMetal);
        shut.position.set(sx, 1.9, 0.65);
        shuttersGroup.add(shut);
      });

      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe48f });
      [
        { x: -20, name: 'HOT JALEBI', sub: 'Desi Ghee Spirals', col: '#ea580c' },
        { x: -7, name: 'BHUTTE KA KEES', sub: 'Spiced Grated Corn', col: '#ca8a04' },
        { x: 6, name: 'DAHI VADA', sub: 'Sweet & Tangy Chaat', col: '#0284c7' },
        { x: 19, name: 'RABRI MALPUA', sub: 'Saffron Night Treat', col: '#be185d' },
      ].forEach((st) => {
        const cart = new THREE.Group();
        cart.position.set(st.x, 0, -4.6);
        const counter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 2.4), woodTeak);
        counter.position.y = 0.56;
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.16, 3.2), new THREE.MeshStandardMaterial({ color: st.col, roughness: 0.7 }));
        canopy.position.y = 2.95;
        [-3.4, 3.4].forEach((px) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.9, 6), ironMat);
          p.position.set(px, 1.45, -1.0);
          cart.add(p);
        });
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.6, 0.9),
          new THREE.MeshStandardMaterial({ map: this.textures.signBoard(st.name, '#1e1612', '#fff4c4', st.col, st.sub) })
        );
        sign.position.set(0, 3.45, -1.45);
        sign.rotation.y = Math.PI;
        cart.add(counter, canopy, sign);
        for (let bi = -3; bi <= 3; bi++) {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), bulbMat);
          bulb.position.set(bi * 1.05, 2.75, -1.5);
          cart.add(bulb);
        }
        const steam = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 8, 7),
          new THREE.MeshBasicMaterial({ color: 0xfff8ea, transparent: true, opacity: 0.42, depthWrite: false })
        );
        steam.position.set(0, 1.4, -0.2);
        cart.add(steam);
        steamMeshes.push(steam);
        this.animatedProps.push({
          type: 'steamPlume', mesh: steam, baseX: 0, baseY: 1.4, baseZ: -0.2,
          rise: 2.1, speed: 0.58, phase: Math.random(), drift: 0.25, maxOpacity: 0.42,
        });
        nightStallsGroup.add(cart);
      });

      const startNight = this.kit._nightFactor > 0.42;
      shuttersGroup.visible = startNight;
      nightStallsGroup.visible = startNight;
      dayDisplayGroup.visible = !startNight;
      steamMeshes.forEach((m) => (m.visible = startNight));
      this.sarafaState = { shuttersGroup, dayDisplayGroup, nightStallsGroup, steamMeshes };

      const archSign = new THREE.Mesh(
        new THREE.PlaneGeometry(11.0, 1.5),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('SARAFA BAZAAR', '#4a1d24', '#ffe7a3', '#d9a941', 'Jewellery by Day · Food Stalls by Night') })
      );
      archSign.position.set(0, 6.9, -9.6);
      archSign.rotation.y = Math.PI;
      g.add(dayDisplayGroup, shuttersGroup, nightStallsGroup, archSign);

      const sBench = this.kit.createTeakBench(2.4);
      sBench.position.set(-90.5, 0, 29.2);
      sBench.rotation.y = Math.PI;
      shadowify(sBench);
      group.add(sBench);
      this.benches.push({
        x: -90.5, z: 29.2, groundY: 0, seatY: 0.51,
        yaw: 0, facingX: 0, facingZ: 1, length: 2.4,
        label: 'Sarafa Halwai Bench',
      });

      shadowify(g);
      group.add(g);
      this._addBoxCollider(-95, 45.2, 30.0, 4.5, 7.0, 'stone');
    }

    // === 4. KRISHNAPURA CHHATRIS (45, -48, 40×20×16) ===
    {
      const g = new THREE.Group();
      g.position.set(45, 0, -48);
      const terrace = new THREE.Mesh(new THREE.BoxGeometry(40, 0.72, 20), sandStone);
      terrace.position.y = 0.36;
      terrace.receiveShadow = true;
      g.add(terrace);
      for (let s = 0; s < 4; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(28, 0.18, 1.4), darkStone);
        step.position.set(0, 0.45 - s * 0.1, -10.4 - s * 0.9);
        g.add(step);
      }
      [-12.5, 0, 12.5].forEach((cx, idx) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.6, 8.8), darkStone);
        base.position.set(cx, 1.5, 0);
        const pavilion = this.kit.createChhatri({ radius: 3.4, pillarCount: 8, stoneColor: 0xc99c6d, domeColor: 0xe6dac5 });
        pavilion.position.set(cx, 2.3, 0);
        const spire = this.kit.createShikhara({ radius: idx === 1 ? 2.1 : 1.65, height: idx === 1 ? 6.8 : 5.4, color: 0xc99c6d });
        spire.position.set(cx, 7.2, 0);
        g.add(base, pavilion, spire);
      });
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.8, 1.2),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('KRISHNAPURA CHHATRIS', '#3e2723', '#fff3d6', '#c99c6d', 'Holkar River Cenotaphs') })
      );
      sign.position.set(0, 2.2, 10.1);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(45, -48, 20.0, 9.8, 16.0, 'stone');
    }

    // === 5. KANCH MANDIR (-100, -30, 20×20×18) ===
    {
      const g = new THREE.Group();
      g.position.set(-100, 0, -30);
      const base = new THREE.Mesh(new THREE.BoxGeometry(20, 0.72, 20), stoneIvory);
      base.position.y = 0.36;
      const body = new THREE.Mesh(new THREE.BoxGeometry(16.6, 10.2, 15.6), stoneIvory);
      body.position.set(0, 5.8, -1.0);
      [0x38bdf8, 0xf472b6, 0x34d399, 0xfacc15].forEach((mc, i) => {
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(2.8, 4.4, 0.2),
          new THREE.MeshStandardMaterial({ color: mc, emissive: mc, emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.8 })
        );
        panel.position.set(-4.5 + i * 3.0, 3.6, 6.9);
        g.add(panel);
      });
      [-3.5, 3.5].forEach((cx) => {
        const chan = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), this.kit.sharedMats.lampGlobe);
        chan.position.set(cx, 6.8, 7.6);
        g.add(chan);
      });
      const jhL = this.kit.createJharokhaBalcony({ width: 2.6, color: 0xeee8dc });
      jhL.position.set(-4.8, 7.4, 6.85);
      const jhR = this.kit.createJharokhaBalcony({ width: 2.6, color: 0xeee8dc });
      jhR.position.set(4.8, 7.4, 6.85);
      const spire = this.kit.createShikhara({ radius: 3.1, height: 6.2, color: 0xf8f4ec });
      spire.position.set(0, 10.9, -1.2);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 1.15),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('KANCH MANDIR', '#1e3a5f', '#e0f2fe', '#7dd3fc', 'Glass & Mirror Jain Temple') })
      );
      sign.position.set(0, 9.6, 6.95);
      g.add(base, body, jhL, jhR, spire, sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-100, -30 - 1.0, 8.6, 8.0, 18.0, 'stone');
    }

    // === 6. BADA GANPATI (-150, -30, 22×22×14) ===
    {
      const g = new THREE.Group();
      g.position.set(-150, 0, -30);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.55, 22), stoneCream);
      floor.position.y = 0.275;
      const backW = new THREE.Mesh(new THREE.BoxGeometry(19, 10.5, 0.8), stoneCream);
      backW.position.set(0, 5.8, -9.2);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 10.5, 18), stoneCream);
      sideL.position.set(-9.1, 5.8, -0.5);
      const sideR = sideL.clone();
      sideR.position.x = 9.1;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.75, 19.6), sandStone);
      roof.position.set(0, 11.4, -0.5);
      const dome = this.kit.createOnionDome({ radius: 2.2, color: 0xf97316 });
      dome.position.set(0, 11.7, -3.5);
      g.add(floor, backW, sideL, sideR, roof, dome);

      const orangeIdol = new THREE.MeshStandardMaterial({ color: 0xf95f08, roughness: 0.45 });
      const ped = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.4, 4.4), darkStone);
      ped.position.set(0, 1.25, -4.8);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(2.55, 16, 14), orangeIdol);
      belly.scale.set(1.1, 1.25, 0.92);
      belly.position.set(0, 4.2, -4.8);
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.55, 14, 12), orangeIdol);
      head.position.set(0, 7.6, -4.6);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.25, 2.8, 10), orangeIdol);
      trunk.rotation.x = 0.28;
      trunk.position.set(0, 6.45, -3.15);
      [-1.95, 1.95].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), orangeIdol);
        ear.scale.set(0.32, 1.05, 0.85);
        ear.position.set(ex, 7.6, -4.8);
        g.add(ear);
      });
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.9, 10), goldMat);
      crown.position.set(0, 9.7, -4.6);
      g.add(ped, belly, head, trunk, crown);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.6, 1.35),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('BADA GANPATI', '#9a3412', '#fff4d6', '#facc15', '8m Saffron Idol · Calm Precinct') })
      );
      sign.position.set(0, 11.4, 9.45);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-150, -30 - 9.2, 9.8, 0.6, 11.8, 'stone');
      this._addBoxCollider(-150 - 9.1, -30 - 0.5, 0.6, 9.2, 11.8, 'stone');
      this._addBoxCollider(-150 + 9.1, -30 - 0.5, 0.6, 9.2, 11.8, 'stone');
    }

    // === 7. GANDHI HALL (70, -23, 44×26×27) ===
    {
      const g = new THREE.Group();
      g.position.set(70, 0, -23);
      const base = new THREE.Mesh(new THREE.BoxGeometry(44, 0.72, 26), stoneCream);
      base.position.y = 0.36;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(41, 10.6, 23), redStone);
      hall.position.y = 6.0;
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(42, 0.65, 24), stoneIvory);
      band1.position.y = 5.4;
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(42.2, 0.72, 24.2), stoneIvory);
      band2.position.y = 11.4;
      g.add(base, hall, band1, band2);

      for (let wx = -16; wx <= 16; wx += 6.4) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.2, 0.28), this.kit.sharedMats.glassNight);
        win.position.set(wx, 6.2, 11.52);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 0.5), stoneIvory);
        trim.position.set(wx, 9.0, 11.56);
        g.add(win, trim);
      }
      [[-18, -9], [18, -9], [-18, 9], [18, 9]].forEach(([cx, cz]) => {
        const d = this.kit.createOnionDome({ radius: 2.3, color: 0xf4eee2 });
        d.position.set(cx, 11.6, cz);
        g.add(d);
      });

      const tower = new THREE.Mesh(new THREE.BoxGeometry(8.6, 12.6, 8.6), redStone);
      tower.position.set(0, 17.6, 0);
      const tBand = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.6, 9.2), stoneIvory);
      tBand.position.set(0, 23.8, 0);
      const tDome = this.kit.createOnionDome({ radius: 3.1, color: 0xf4eee2 });
      tDome.position.set(0, 24.1, 0);
      g.add(tower, tBand, tDome);

      [
        [0, 19.6, 4.38, 0],
        [0, 19.6, -4.38, Math.PI],
        [4.38, 19.6, 0, Math.PI / 2],
        [-4.38, 19.6, 0, -Math.PI / 2],
      ].forEach(([cx, cy, cz, ry]) => {
        const cf = this.kit.createClockFace({ radius: 1.95 });
        cf.position.set(cx, cy, cz);
        cf.rotation.y = ry;
        g.add(cf);
      });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(10.0, 1.4),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('GANDHI HALL', '#7f1d1d', '#fff4d6', '#e5e7eb', 'Indo-Gothic Clock Tower · 1904') })
      );
      sign.position.set(0, 10.6, 11.75);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(70, -23, 21.0, 12.0, 27.0, 'stone');
    }

    // === 8. CENTRAL MUSEUM (140, -30, 36×24×10) ===
    {
      const g = new THREE.Group();
      g.position.set(140, 0, -30);
      const base = new THREE.Mesh(new THREE.BoxGeometry(36, 0.72, 24), stoneCream);
      base.position.y = 0.36;
      const body = new THREE.Mesh(new THREE.BoxGeometry(32, 8.2, 16), stoneIvory);
      body.position.set(0, 4.8, -2.5);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(33.4, 0.75, 18.2), stoneCream);
      roof.position.set(0, 9.25, -1.8);
      g.add(base, body, roof);
      for (let px = -14; px <= 14; px += 4.0) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 8.0, 10), stoneIvory);
        col.position.set(px, 4.7, 6.2);
        g.add(col);
      }
      [-10, 0, 10].forEach((sx) => {
        const ped = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.5), darkStone);
        ped.position.set(sx, 1.35, 9.6);
        const stat = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), sandStone);
        stat.position.set(sx, 2.55, 9.6);
        g.add(ped, stat);
      });
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(9.2, 1.3),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('CENTRAL MUSEUM', '#2c3e50', '#fff4d6', '#c99c6d', 'Malwa Stone Sculptures') })
      );
      sign.position.set(0, 8.6, 7.35);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(140, -30 - 2.5, 16.5, 8.5, 10.0, 'stone');
    }

    // === 9. CHAPPAN DUKAN (60, 35, 70×22×5) ===
    {
      const g = new THREE.Group();
      g.position.set(60, 0, 35);
      const prom = new THREE.Mesh(new THREE.BoxGeometry(70, 0.14, 22), concreteMat);
      prom.position.y = 0.05;
      prom.receiveShadow = true;
      g.add(prom);

      const signColors = ['#0f766e', '#be123c', '#b45309', '#1d4ed8', '#6d28d9', '#15803d'];
      [-8.2, 8.2].forEach((rz, rowIdx) => {
        const backing = new THREE.Mesh(new THREE.BoxGeometry(68, 4.4, 4.4), stoneIvory);
        backing.position.set(0, 2.25, rz);
        g.add(backing);
        for (let i = 0; i < 8; i++) {
          const sx = -29.5 + i * 8.4;
          const col = signColors[(i + rowIdx * 2) % signColors.length];
          const board = new THREE.Mesh(
            new THREE.BoxGeometry(7.2, 0.85, 0.16),
            new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.42, roughness: 0.35 })
          );
          board.position.set(sx, 3.85, rz + (rowIdx === 0 ? 2.28 : -2.28));
          const win = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.0, 0.14), this.kit.sharedMats.glassNightWarm);
          win.position.set(sx, 1.8, rz + (rowIdx === 0 ? 2.22 : -2.22));
          g.add(board, win);
        }
      });

      for (let tx = -24; tx <= 24; tx += 9.6) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 8), ironMat);
        pole.position.set(tx, 0.65, 0);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 12), stoneIvory);
        top.position.set(tx, 1.24, 0);
        g.add(pole, top);
      }

      this._addSteamPlume(g, -12, 1.8, -5.0, { count: 3, size: 0.24, rise: 1.9 });
      this._addSteamPlume(g, 14, 1.8, 5.0, { count: 3, size: 0.24, rise: 1.9 });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(10.5, 1.45),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('CHAPPAN DUKAN', '#0f766e', '#fff7e0', '#facc15', '56 Eateries · Poha · Hot Dogs · Shakes') })
      );
      sign.position.set(0, 5.4, -10.8);
      sign.rotation.y = Math.PI;
      g.add(sign);

      const cBench = this.kit.createTeakBench(2.4);
      cBench.position.set(55.5, 0, 23.6);
      cBench.rotation.y = Math.PI;
      shadowify(cBench);
      group.add(cBench);
      this.benches.push({
        x: 55.5, z: 23.6, groundY: 0, seatY: 0.51,
        yaw: 0, facingX: 0, facingZ: 1, length: 2.4,
        label: 'Chappan Dukan Bench',
      });

      shadowify(g);
      group.add(g);
      this._addBoxCollider(60, 35 - 8.2, 34.0, 2.3, 4.8, 'stone');
      this._addBoxCollider(60, 35 + 8.2, 34.0, 2.3, 4.8, 'stone');
    }

    // === 10. INDORE JUNCTION (150, 30, 60×24×10) — Travel point to Khandwa! ===
    {
      const sp = city.stationPos || { x: 150, z: 30 };
      const sx = sp.x;
      const sz = sp.z;
      const st = new THREE.Group();
      st.name = 'IndoreJunction';

      const trackZ = sz - 8.5;
      const ballast = new THREE.Mesh(new THREE.BoxGeometry(130, 0.2, 5.2), new THREE.MeshStandardMaterial({ color: 0x57524c, roughness: 0.96 }));
      ballast.position.set(sx + 21, 0.08, trackZ);
      const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.35, metalness: 0.8 });
      [-0.85, 0.85].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(130, 0.14, 0.14), railMat);
        rail.position.set(sx + 21, 0.22, trackZ + rz);
        st.add(rail);
      });
      st.add(ballast);

      const plat = new THREE.Mesh(new THREE.BoxGeometry(58, 0.88, 12.6), concreteMat);
      plat.position.set(sx, 0.44, sz);
      plat.receiveShadow = true;
      const yellowLine = new THREE.Mesh(new THREE.BoxGeometry(58, 0.04, 0.45), laneYellow);
      yellowLine.position.set(sx, 0.89, sz - 5.9);
      st.add(plat, yellowLine);

      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(46, 0.28, 9.6),
        new THREE.MeshStandardMaterial({ map: this.textures.corrugatedRoof('#335070', [12, 2]), roughness: 0.45, metalness: 0.45 })
      );
      canopy.position.set(sx, 9.6, sz - 0.8);
      st.add(canopy);
      for (let px = sx - 20; px <= sx + 20; px += 10) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8.8, 8), ironMat);
        col.position.set(px, 5.2, sz - 3.6);
        st.add(col);
      }

      const officeX = sx - 4.0;
      const officeZ = sz + 5.8;
      const office = new THREE.Mesh(new THREE.BoxGeometry(14.5, 9.2, 5.4), redStone);
      office.position.set(officeX, 5.4, officeZ);
      const officeTrim = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.5, 5.8), stoneIvory);
      officeTrim.position.set(officeX, 10.1, officeZ);
      const winLedge = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.2, 0.65), concreteMat);
      winLedge.position.set(sx - 1.6, 1.95, officeZ - 2.95);
      const clerk = new THREE.Group();
      clerk.position.set(sx - 1.6, 2.02, officeZ - 2.75);
      const cTorso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.26), stoneIvory);
      cTorso.position.y = 0.32;
      const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc9926c }));
      cHead.position.y = 0.82;
      clerk.add(cTorso, cHead);
      const jnSign = new THREE.Mesh(
        new THREE.PlaneGeometry(11.6, 1.85),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('INDORE JUNCTION', '#991b1b', '#fff4d6', '#facc15', 'BDAY EXP → Khandwa') })
      );
      jnSign.rotation.y = Math.PI;
      jnSign.position.set(officeX, 8.2, officeZ - 2.76);
      st.add(office, officeTrim, winLedge, clerk, jnSign);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 22), ironMat);
      bridge.position.set(sx + 18, 8.4, sz - 5.2);
      [-10.5, 5.5].forEach((bz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(3.8, 8.4, 0.5), ironMat);
        leg.position.set(sx + 18, 4.2, sz + bz);
        st.add(leg);
      });
      st.add(bridge);

      shadowify(st);
      group.add(st);
      this._addBoxCollider(officeX, officeZ, 7.4, 2.8, 10.5, 'stone');
    }

    // === 11. LAL BAGH GATE (100, 70, 24×4×9) ===
    {
      const g = new THREE.Group();
      g.position.set(100, 0, 70);
      [-10.8, 10.8, -4.6, 4.6].forEach((px, i) => {
        const pierW = i < 2 ? 2.4 : 1.8;
        const pierH = i < 2 ? 7.8 : 8.6;
        const pier = new THREE.Mesh(new THREE.BoxGeometry(pierW, pierH, 2.6), ironMat);
        pier.position.set(px, pierH * 0.5, 0);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(pierW * 0.46, 10, 8), goldMat);
        cap.position.set(px, pierH + 0.55, 0);
        g.add(pier, cap);
      });
      for (let bx = -9.2; bx <= 9.2; bx += 0.95) {
        if (Math.abs(bx) < 3.6) continue;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.6, 6), ironMat);
        bar.position.set(bx, 3.3, 0);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 6), goldMat);
        tip.position.set(bx, 6.85, 0);
        g.add(bar, tip);
      }
      const crestArch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.24, 8, 22, Math.PI), goldMat);
      crestArch.position.set(0, 8.2, 0);
      g.add(crestArch);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(100 - 7.8, 70, 3.6, 1.3, 8.8, 'iron');
      this._addBoxCollider(100 + 7.8, 70, 3.6, 1.3, 8.8, 'iron');
    }

    // === 12. LAL BAGH PALACE (100, 110, 70×40×18) ===
    {
      const g = new THREE.Group();
      g.position.set(100, 0, 110);
      const garden = new THREE.Mesh(new THREE.BoxGeometry(70, 0.14, 40), lawnMat);
      garden.position.y = 0.05;
      garden.receiveShadow = true;
      g.add(garden);

      const body = new THREE.Mesh(new THREE.BoxGeometry(58, 15.2, 24), stoneIvory);
      body.position.set(0, 7.75, 4.0);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(59.4, 1.2, 25.4), stoneCream);
      parapet.position.set(0, 15.9, 4.0);
      const ped = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4.2, 4), stoneCream);
      ped.rotation.y = Math.PI / 4;
      ped.scale.set(1.3, 0.85, 0.35);
      ped.position.set(0, 17.5, -7.8);
      g.add(body, parapet, ped);

      for (let px = -24; px <= 24; px += 6.0) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 14.6, 12), stoneIvory);
        col.position.set(px, 7.5, -8.8);
        g.add(col);
      }
      for (let f = 0; f < 3; f++) {
        for (let wx = -21; wx <= 21; wx += 7) {
          const w = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.0, 0.2), this.kit.sharedMats.glassNightWarm);
          w.position.set(wx, 3.2 + f * 4.5, -8.08);
          g.add(w);
        }
      }
      const roseMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.72 });
      [-16, -8, 8, 16].forEach((rx) => {
        const bed = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.35, 12), roseMat);
        bed.position.set(rx, 0.24, -14.2);
        g.add(bed);
      });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(10.8, 1.5),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('LAL BAGH PALACE', '#1e293b', '#fef3c7', '#d9a941', 'European-Style Holkar Palace') })
      );
      sign.rotation.y = Math.PI;
      sign.position.set(0, 14.2, -9.2);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(100, 114, 29.2, 12.6, 18.0, 'stone');
    }

    // === 13. ANNAPURNA TEMPLE (-130, 110, 36×30×18) ===
    {
      const g = new THREE.Group();
      g.position.set(-130, 0, 110);
      const court = new THREE.Mesh(new THREE.BoxGeometry(36, 0.45, 30), stoneCream);
      court.position.y = 0.22;
      g.add(court);

      [0xd97706, 0x0f766e, 0xbe185d, 0x1d4ed8, 0xea580c].forEach((col, i) => {
        const tier = new THREE.Mesh(
          new THREE.BoxGeometry(16.5 - i * 2.2, 2.6, 7.4 - i * 0.9),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
        );
        tier.position.set(0, 1.8 + i * 2.75, -10.5);
        g.add(tier);
      });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 6.2, 10), goldMat);
      crown.rotation.z = Math.PI / 2;
      crown.position.set(0, 16.4, -10.5);
      g.add(crown);

      [[-6.8, -5.5], [6.8, -5.5], [-6.8, -1.0], [6.8, -1.0]].forEach(([ex, ez]) => {
        const el = new THREE.Group();
        el.position.set(ex, 0.45, ez);
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 2.4), stoneIvory);
        body.position.y = 1.3;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), stoneIvory);
        head.position.set(0, 2.0, -1.35);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 1.2, 8), stoneIvory);
        trunk.position.set(0, 1.3, -2.0);
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 1.4), new THREE.MeshStandardMaterial({ color: 0xea580c }));
        cloth.position.y = 2.15;
        el.add(body, head, trunk, cloth);
        g.add(el);
      });

      const sanctum = new THREE.Mesh(new THREE.BoxGeometry(20, 7.6, 14), stoneIvory);
      sanctum.position.set(0, 4.2, 6.2);
      const sDome = this.kit.createShikhara({ radius: 3.1, height: 6.0, color: 0xf4e8d4 });
      sDome.position.set(0, 8.0, 6.2);
      g.add(sanctum, sDome);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-130, 116.2, 10.2, 7.2, 14.0, 'stone');
      this._addBoxCollider(-130, 99.5, 8.4, 3.8, 18.0, 'stone');
    }

    // === 14. KHAJRANA GANESH TEMPLE (130, -130, 34×30×16) ===
    {
      const g = new THREE.Group();
      g.position.set(130, 0, -130);
      const court = new THREE.Mesh(new THREE.BoxGeometry(34, 0.45, 30), stoneIvory);
      court.position.y = 0.22;
      const body = new THREE.Mesh(new THREE.BoxGeometry(20, 7.6, 16), stoneIvory);
      body.position.set(0, 4.2, -3.8);
      const shikhara = this.kit.createShikhara({ radius: 3.6, height: 7.4, color: 0xf59e0b });
      shikhara.position.set(0, 8.0, -3.8);
      g.add(court, body, shikhara);

      const flagPivot = new THREE.Group();
      flagPivot.position.set(0, 16.2, -3.8);
      const kFlag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.72), saffronMat);
      kFlag.position.x = 0.8;
      flagPivot.add(kFlag);
      this.templeFlags.push({ pivot: flagPivot, phase: 0.7 });
      g.add(flagPivot);

      [-8.5, 8.5].forEach((sx) => {
        [4.5, 9.5].forEach((sz, idx) => {
          const stall = new THREE.Mesh(
            new THREE.BoxGeometry(3.6, 2.2, 2.8),
            new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xf97316 : 0xfacc15, roughness: 0.65 })
          );
          stall.position.set(sx, 1.5, sz);
          g.add(stall);
        });
      });

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(9.6, 1.35),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('KHAJRANA GANESH', '#9a3412', '#fff7e0', '#facc15', 'Sacred Temple · Sweet & Flower Lane') })
      );
      sign.position.set(0, 7.2, 4.35);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(130, -133.8, 10.2, 8.2, 16.0, 'stone');
    }

    // === 15. CITY MALL (40, -130, 40×30×18) ===
    {
      const g = new THREE.Group();
      g.position.set(40, 0, -130);
      const shell = new THREE.Mesh(new THREE.BoxGeometry(40, 15.2, 28), stoneCream);
      shell.position.y = 7.6;
      const glassFront = new THREE.Mesh(new THREE.BoxGeometry(36, 12.6, 0.5), glassCurtain);
      glassFront.position.set(0, 7.4, 14.1);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.45, 5.2), ironMat);
      canopy.position.set(0, 4.4, 16.4);
      const roofSign = new THREE.Mesh(
        new THREE.BoxGeometry(18.5, 2.6, 0.5),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('CITY MALL', '#0f172a', '#38bdf8', '#facc15', 'INDORE · Shopping & Cinema') })
      );
      roofSign.position.set(0, 16.8, 13.8);
      g.add(shell, glassFront, canopy, roofSign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(40, -130, 20.2, 14.2, 18.0, 'stone');
    }

    // === 16. PIPLIYAPALA LAKE PARK (-60, 130, 60×40) ===
    {
      const g = new THREE.Group();
      g.position.set(-60, 0, 130);
      const track = new THREE.Mesh(new THREE.BoxGeometry(62, 0.16, 42), concreteMat);
      track.position.y = 0.04;
      track.receiveShadow = true;
      const water = new THREE.Mesh(new THREE.BoxGeometry(56.4, 0.34, 36.4), waterMat);
      water.position.y = 0.16;
      const jetty = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 8.2), woodTeak);
      jetty.position.set(0, 0.38, -16.4);
      g.add(track, water, jetty);

      const boatColors = [0xdc2626, 0xfacc15, 0x2563eb, 0x16a34a];
      for (let i = 0; i < 4; i++) {
        const bg = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 2.9), new THREE.MeshStandardMaterial({ color: boatColors[i], roughness: 0.45 }));
        hull.position.y = 0.2;
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.8), stoneIvory);
        canopy.position.set(0, 1.25, 0);
        [-0.65, 0.65].forEach((px) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), ironMat);
          p.position.set(px, 0.8, 0);
          bg.add(p);
        });
        bg.add(hull, canopy);
        const rx = 12 + (i % 2) * 8;
        const rz = 7 + (i % 2) * 5;
        const phase = i * 1.6;
        bg.position.set(Math.cos(phase) * rx, 0.34, Math.sin(phase) * rz);
        g.add(bg);
        this.lakeBoats.push({ mesh: bg, rx, rz, speed: 0.14 + (i % 2) * 0.05, phase, dir: i % 2 === 0 ? 1 : -1 });
      }
      group.add(g);
    }

    // --- Dense 2–4 floor shop-houses, outer housing, trees & street lamps ---
    this.kit.addInstancedHouses(group, city.outerHouses || []);
    this.kit.addInstancedTrees(group, city.trees || []);

    const roadLamps = [];
    for (let x = -180; x <= 180; x += 26) {
      if (Math.abs(x) < 12) continue;
      roadLamps.push({ x, z: -8.2 });
      roadLamps.push({ x, z: 8.2 });
    }
    for (let z = -170; z <= 170; z += 28) {
      if (Math.abs(z) < 12 || (z > -80 && z < -60)) continue;
      roadLamps.push({ x: -6.4, z });
      roadLamps.push({ x: 6.4, z });
    }
    this.kit.addInstancedLamps(group, roadLamps);

    const auto1 = this.kit.createAutoRickshaw();
    auto1.position.set(-18, 0, 9.6);
    auto1.rotation.y = Math.PI / 2;
    const auto2 = this.kit.createAutoRickshaw();
    auto2.position.set(22, 0, 9.6);
    auto2.rotation.y = -Math.PI / 2;
    const scoot = this.kit.createScooter(0x0284c7);
    scoot.position.set(-64, 0, 12.2);
    group.add(auto1, auto2, scoot);

    this._buildGardenButterflies(group, city);
    this._buildCourtyardSparrows(group);

    scene.add(group);
    return {
      group,
      sun,
      animatedProps: this.animatedProps,
      colliders: this.colliders,
      waterColliders: this.waterColliders,
      benches: this.benches,
      sarovarCenter: this.sarovarCenter,
    };
  }

  /** Triggers a brief swinging chime animation on Khandwa's Ghanta Ghar belfry bell. */
  triggerClockTowerSwing() {
    this.ghantaGharSwingTimer = 4.2;
  }

  /**
   * Builds the full 300 × 300 m Khandwa "Town of Kunds" (x, z ∈ [-150, 150]).
   * - Two 10 m cross-roads along x=0 and z=0 (-94..94) + 16 m roundabout at centre
   * - Ghanta Ghar in the middle, four stepped kunds at the road ends (±105)
   * - All 16 landmarks, Lala Ji Jalebi Bhandar in Bombay Bazaar South, Khandwa Junction (-70,-55),
   *   and Hanuwantiya Jetty (125,120) extending into a wide boat-ride bay & island.
   */
  _buildKhandwaTownOfKunds(city, scene, group, preset) {
    const shadowify = (obj) => {
      obj.traverse((ch) => {
        if (ch.isMesh) {
          ch.castShadow = true;
          ch.receiveShadow = true;
        }
      });
    };

    // Warm sunset 3-point lighting tailored for Khandwa yellow & brick tones
    const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiInt);
    const sun = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    sun.position.set(42, 46, 28);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 360;
    sun.shadow.camera.left = -165;
    sun.shadow.camera.right = 165;
    sun.shadow.camera.top = 165;
    sun.shadow.camera.bottom = -165;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.035;
    const rim = new THREE.DirectionalLight(0xf6c99b, 0.34);
    rim.position.set(-48, 26, -42);
    group.add(hemi, sun, rim);
    this._cityLights = { hemi, sun, rim, scene };

    // Shared material palette: warm yellow, brick, weathered sandstone, teak, saffron
    const stoneCream = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#ebe0c9'), roughness: 0.78 });
    const yellowPlaster = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#e3c17a'), roughness: 0.8 });
    const brickMat = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#a65436'), roughness: 0.84 });
    const basaltMat = new THREE.MeshStandardMaterial({ color: 0x57514c, roughness: 0.88 });
    const marbleMat = this.kit.sharedMats.marble;
    const brassMat = this.kit.sharedMats.brass;
    const ironMat = this.kit.sharedMats.iron;
    const teakMat = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#4b2e1b'), roughness: 0.78 });
    const timberMat = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#7f5230'), roughness: 0.8 });
    const saffronMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.65, side: THREE.DoubleSide });
    const tileRed = new THREE.MeshStandardMaterial({ color: 0x9b3a28, roughness: 0.78 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xa8a196, roughness: 0.9 });
    const roadMat = new THREE.MeshStandardMaterial({ map: this.textures.asphalt([20, 4]), roughness: 0.94 });
    const dashWhite = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.8 });
    const laneYellow = new THREE.MeshStandardMaterial({ color: 0xf2b73b, roughness: 0.72 });
    const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x1e869c, roughness: 0.08, metalness: 0.14, clearcoat: 1.0 });
    const deepWaterMat = new THREE.MeshPhysicalMaterial({ color: 0x135f73, roughness: 0.1, metalness: 0.18, clearcoat: 1.0 });
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x4b7d3b, roughness: 0.94 });
    const warmWindowMat = this.kit.sharedMats.glassNightWarm;

    // Expansive horizon terrain (leaves open sky/water beyond the 300×300 m town)
    const groundTex = this.textures.grassField('#6a7b47', [48, 48]);
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(860, 860),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.receiveShadow = true;
    group.add(terrain);

    // Subtle earthen town plinth marking x, z ∈ [-150, 150]
    const earthPad = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300),
      new THREE.MeshStandardMaterial({ map: this.textures.grassField('#867d57', [32, 32]), roughness: 0.95 })
    );
    earthPad.rotation.x = -Math.PI / 2;
    earthPad.position.y = 0.01;
    earthPad.receiveShadow = true;
    group.add(earthPad);

    // Gentle distant Satpura horizon ridges (skip SE corner so Hanuwantiya bay opens gracefully)
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x5c6848, roughness: 0.98 });
    const ridgePts = [
      [-190, -210, 56, 26], [-80, -225, 62, 22], [55, -230, 58, 20], [185, -210, 54, 24],
      [-225, -70, 52, 22], [-228, 70, 58, 24], [-185, 205, 56, 22], [-40, 228, 60, 20],
    ];
    for (const [hx, hz, hr, hh] of ridgePts) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 7), hillMat);
      m.position.set(hx, hh * 0.42, hz);
      m.scale.set(1.5, 1, 0.9);
      group.add(m);
    }

    // === SIGNATURE 10 m CROSS-ROADS (-94..94) + 16 m CENTRAL ROUNDABOUT ===
    const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(188, 10), roadMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.position.y = 0.025;
    ewRoad.receiveShadow = true;
    const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(10, 188), roadMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.y = 0.028;
    nsRoad.receiveShadow = true;
    group.add(ewRoad, nsRoad);

    // Dashed white road markings (skip roundabout r < 16.5)
    for (let p = -90; p <= 90; p += 8) {
      if (Math.abs(p) < 17) continue;
      const d1 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.24), dashWhite);
      d1.rotation.x = -Math.PI / 2;
      d1.position.set(p, 0.036, 0);
      const d2 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3.2), dashWhite);
      d2.rotation.x = -Math.PI / 2;
      d2.position.set(0, 0.036, p);
      group.add(d1, d2);
    }

    // Curbed pavements flanking the 10 m avenues
    const curbGeoEW = new THREE.BoxGeometry(78, 0.14, 1.0);
    [-55, 55].forEach((cx) => {
      [-5.5, 5.5].forEach((cz) => {
        const curb = new THREE.Mesh(curbGeoEW, stoneCream);
        curb.position.set(cx, 0.07, cz);
        curb.receiveShadow = true;
        group.add(curb);
      });
    });
    const curbGeoNS = new THREE.BoxGeometry(1.0, 0.14, 78);
    [-55, 55].forEach((cz) => {
      [-5.5, 5.5].forEach((cx) => {
        const curb = new THREE.Mesh(curbGeoNS, stoneCream);
        curb.position.set(cx, 0.07, cz);
        curb.receiveShadow = true;
        group.add(curb);
      });
    });

    // Central Roundabout (r = 16 m outer road, r = 8.4 m carved stone island around Ghanta Ghar)
    const rbRoad = new THREE.Mesh(new THREE.RingGeometry(8.2, 16.0, 36), roadMat);
    rbRoad.rotation.x = -Math.PI / 2;
    rbRoad.position.y = 0.03;
    rbRoad.receiveShadow = true;
    const rbOuterCurb = new THREE.Mesh(new THREE.TorusGeometry(16.0, 0.22, 6, 40), stoneCream);
    rbOuterCurb.rotation.x = Math.PI / 2;
    rbOuterCurb.position.y = 0.08;
    const rbIsland = new THREE.Mesh(new THREE.CylinderGeometry(8.3, 8.6, 0.36, 28), stoneCream);
    rbIsland.position.y = 0.18;
    rbIsland.receiveShadow = true;
    const rbRingTrim = new THREE.Mesh(new THREE.TorusGeometry(8.3, 0.24, 6, 32), brickMat);
    rbRingTrim.rotation.x = Math.PI / 2;
    rbRingTrim.position.y = 0.38;
    group.add(rbRoad, rbOuterCurb, rbIsland, rbRingTrim);

    // Subtle paved walkway connecting Khandwa Junction (-70,-55) south to road z=0
    const jnLink = new THREE.Mesh(new THREE.PlaneGeometry(10, 44), concreteMat);
    jnLink.rotation.x = -Math.PI / 2;
    jnLink.position.set(-70, 0.022, -26);
    jnLink.receiveShadow = true;
    // Paved lane from Collectorate / Bombay Bazaar South toward Hanuwantiya Jetty
    const jettyPath = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 114), concreteMat);
    jettyPath.rotation.x = -Math.PI / 2;
    jettyPath.position.set(106, 0.022, 60);
    jettyPath.receiveShadow = true;
    const jettySpur = new THREE.Mesh(new THREE.PlaneGeometry(24, 7.5), concreteMat);
    jettySpur.rotation.x = -Math.PI / 2;
    jettySpur.position.set(112, 0.023, 120);
    jettySpur.receiveShadow = true;
    group.add(jnLink, jettyPath, jettySpur);

    // Marigold border planters around the Ghanta Ghar island
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), lawnMat);
      bush.position.set(Math.cos(a) * 7.2, 0.62, Math.sin(a) * 7.2);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf59e0b : 0xea580c }));
      flower.position.set(Math.cos(a) * 7.2, 0.98, Math.sin(a) * 7.2);
      group.add(bush, flower);
    }

    // === 1. GHANTA GHAR † (0, 0, 10×10×22) — Hourly Chiming Clock Tower ===
    {
      const g = new THREE.Group();
      g.name = 'GhantaGhar';
      // Wide arched stone base with 4 corner piers
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.9, 9.6), basaltMat);
      plinth.position.y = 0.78;
      g.add(plinth);
      [[-3.0, -3.0], [3.0, -3.0], [-3.0, 3.0], [3.0, 3.0]].forEach(([px, pz]) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.2, 2.6), brickMat);
        pier.position.set(px, 4.1, pz);
        g.add(pier);
      });
      const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.0, 9.2), yellowPlaster);
      baseDeck.position.y = 7.4;
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.55, 10.0), stoneCream);
      balcony.position.y = 8.1;
      g.add(baseDeck, balcony);

      // Middle yellow & brick shaft
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(6.6, 7.6, 6.6), yellowPlaster);
      shaft.position.y = 12.1;
      g.add(shaft);
      [[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.3], [3.3, 3.3]].forEach(([cx, cz]) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.8, 0.9), brickMat);
        pil.position.set(cx, 12.1, cz);
        g.add(pil);
      });

      // Clock chamber + 4 live clock faces synced to world clock
      const clockBand = new THREE.Mesh(new THREE.BoxGeometry(6.9, 3.2, 6.9), brickMat);
      clockBand.position.y = 15.8;
      g.add(clockBand);
      const clockDirs = [
        [0, 0, 3.55, 0],
        [0, 0, -3.55, Math.PI],
        [3.55, 0, 0, Math.PI / 2],
        [-3.55, 0, 0, -Math.PI / 2],
      ];
      clockDirs.forEach(([cx, _, cz, ry]) => {
        const cf = this.kit.createClockFace({ radius: 1.38 });
        cf.position.set(cx, 15.8, cz);
        cf.rotation.y = ry;
        g.add(cf);
      });

      // Belfry arch pavilion + swinging brass bell
      const belfryBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 7.2), stoneCream);
      belfryBase.position.y = 17.7;
      g.add(belfryBase);
      [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([bx, bz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.6, 8), stoneCream);
        col.position.set(bx, 19.2, bz);
        g.add(col);
      });
      const bellPivot = new THREE.Group();
      bellPivot.position.set(0, 20.1, 0);
      const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.92, 1.35, 14), brassMat);
      bellBody.position.y = -0.8;
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), ironMat);
      clapper.position.y = -1.5;
      bellPivot.add(bellBody, clapper);
      g.add(bellPivot);
      this.ghantaGharBell = bellPivot;

      // Domed crown + golden spire (total ~22 m)
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.65, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), yellowPlaster);
      dome.position.y = 20.2;
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.9, 8), brassMat);
      finial.position.y = 22.1;
      g.add(dome, finial);

      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 1.0),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('GHANTA GHAR', '#7c2d12', '#fff7e0', '#facc15', 'Clock Tower · Est. 1884') })
      );
      plaque.position.set(0, 8.2, 5.05);
      g.add(plaque);

      shadowify(g);
      group.add(g);
      this._addBoxCollider(0, 0, 4.9, 4.9, 22.0, 'brick');
    }

    // === HELPER: Build Historic Stepped Kund (22×22) ===
    const buildSteppedKund = (name, x, z, opts = {}) => {
      const {
        wallMat = stoneCream,
        waterColor = 0x1d8a9f,
        steps = 4,
        hasLotus = false,
        hasSun = false,
        isDeep = false,
        hasShrine = false,
      } = opts;
      const g = new THREE.Group();
      g.name = name;
      g.position.set(x, 0, z);

      // Outer stone apron / parapet rim (22 × 22)
      const rimH = isDeep ? 0.85 : 0.55;
      const apron = new THREE.Mesh(new THREE.BoxGeometry(22, rimH, 22), wallMat);
      apron.position.y = rimH * 0.5;
      apron.receiveShadow = true;
      g.add(apron);

      // Stepped descending terraces toward shimmering water basin
      for (let i = 0; i < steps; i++) {
        const inset = 19.6 - i * 1.4;
        const stepY = rimH + 0.04 - i * (isDeep ? 0.24 : 0.14);
        const rimStrip = new THREE.Mesh(new THREE.BoxGeometry(inset, 0.14, inset), i % 2 === 0 ? wallMat : stoneCream);
        rimStrip.position.y = Math.max(0.08, stepY);
        g.add(rimStrip);
      }

      // Corner carved stone posts with warm evening brass lamps
      [[-10.2, -10.2], [10.2, -10.2], [-10.2, 10.2], [10.2, 10.2]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 1.1), wallMat);
        post.position.set(px, 1.0, pz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), this.kit.sharedMats.lampGlobe);
        cap.position.set(px, 2.05, pz);
        g.add(post, cap);
      });

      // Shimmering basin water
      const basinMat = new THREE.MeshPhysicalMaterial({ color: waterColor, roughness: 0.06, metalness: 0.16, clearcoat: 1.0 });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 14.6), basinMat);
      water.rotation.x = -Math.PI / 2;
      water.position.y = rimH + 0.09;
      g.add(water);

      if (hasSun) {
        // Golden carved Sun medallion on eastern arch wall
        const sunArch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.4, 7.6), yellowPlaster);
        sunArch.position.set(10.0, 2.3, 0);
        const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.35, 16), brassMat);
        sunDisc.rotation.z = Math.PI / 2;
        sunDisc.position.set(9.1, 2.7, 0);
        const glowLight = new THREE.PointLight(0xffb84d, 1.25, 22);
        glowLight.position.set(7.2, 3.6, 0);
        g.add(sunArch, sunDisc, glowLight);
      }

      if (hasLotus) {
        const padMat = new THREE.MeshStandardMaterial({ color: 0x2f7d43, roughness: 0.85 });
        const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 });
        const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.5 });
        for (let i = 0; i < 20; i++) {
          const lx = Math.sin(i * 2.13) * 5.6;
          const lz = Math.cos(i * 1.71) * 5.6;
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 10), padMat);
          pad.position.set(lx, rimH + 0.13, lz);
          g.add(pad);
          if (i % 2 === 0) {
            const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 7), i % 4 === 0 ? pinkMat : whiteMat);
            bloom.rotation.x = Math.PI;
            bloom.position.set(lx, rimH + 0.28, lz);
            g.add(bloom);
          }
        }
      }

      if (hasShrine) {
        // North-edge peaceful Shiva Shrine + hanging bell + flickering diyas
        const sh = new THREE.Group();
        sh.position.set(0, rimH + 0.1, -9.2);
        const shBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.5, 4.4), marbleMat);
        shBase.position.y = 0.25;
        const shBack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 0.55), stoneCream);
        shBack.position.set(0, 2.2, -1.7);
        const shRoof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 4.6), stoneCream);
        shRoof.position.y = 4.15;
        const shikhara = this.kit.createShikhara({ radius: 1.55, height: 3.4, color: 0xefe7d6 });
        shikhara.position.set(0, 4.35, -0.3);
        const flagPivot = new THREE.Group();
        flagPivot.position.set(0, 8.2, -0.3);
        const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.5), saffronMat);
        flagMesh.position.x = 0.55;
        flagPivot.add(flagMesh);
        this.templeFlags.push({ pivot: flagPivot, phase: 1.3 });
        buildShivlingShrine(sh, { marbleMat, animatedProps: this.animatedProps });
        [[-2.2, 1.5], [2.2, 1.5]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 8), marbleMat);
          p.position.set(px, 2.2, pz);
          sh.add(p);
        });
        sh.add(shBase, shBack, shRoof, shikhara, flagPivot);
        g.add(sh);

        // Floating diyas bobbing gently across Rameshwar Kund
        const diyaBowl = new THREE.MeshStandardMaterial({ color: 0xc26a2d, roughness: 0.72 });
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
        for (let i = 0; i < 8; i++) {
          const dg = new THREE.Group();
          const ang = (i / 8) * Math.PI * 2;
          const dx = Math.cos(ang) * 4.5;
          const dz = Math.sin(ang) * 4.5;
          dg.position.set(dx, rimH + 0.14, dz);
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.12, 8), diyaBowl);
          const fl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 6), flameMat);
          fl.position.y = 0.18;
          dg.add(bowl, fl);
          g.add(dg);
          this.floatingDiyas.push({ group: dg, baseY: rimH + 0.14, phase: i * 0.9, radius: 4.5, ang });
        }
      }

      const signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 1.0),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard(name.toUpperCase(), '#1e3a5f', '#fff7e0', '#d4a437', 'Historic Stepped Kund') })
      );
      signBoard.position.set(0, 2.3, z >= 0 ? -10.8 : 10.8);
      signBoard.rotation.y = z >= 0 ? Math.PI : 0;
      g.add(signBoard);

      shadowify(g);
      group.add(g);
    };

    // === 2–5. FOUR HISTORIC STEPPED KUNDS AT ROAD ENDS (±105) ===
    buildSteppedKund('Suraj Kund', 105, 0, { wallMat: yellowPlaster, waterColor: 0x268ca3, hasSun: true });
    buildSteppedKund('Padam Kund', -105, 0, { wallMat: stoneCream, waterColor: 0x1a7f8c, hasLotus: true });
    buildSteppedKund('Bhima Kund', 0, 105, { wallMat: basaltMat, waterColor: 0x0f4e63, steps: 5, isDeep: true });
    buildSteppedKund('Rameshwar Kund', 0, -105, { wallMat: stoneCream, waterColor: 0x1b7a91, hasShrine: true });

    // === 6. DADAJI DHUNIWALE DARBAR (-75, 75, 56×46×18) — Two Samadhis + Eternal Dhuni Fire ===
    {
      const g = new THREE.Group();
      g.name = 'DadajiDarbar';
      g.position.set(-75, 0, 75);

      const court = new THREE.Mesh(new THREE.BoxGeometry(56, 0.45, 46), marbleMat);
      court.position.y = 0.22;
      court.receiveShadow = true;
      g.add(court);

      // Low white-marble courtyard perimeter with north arched gateway
      [[-27.4, 0, 1.2, 46], [27.4, 0, 1.2, 46], [0, 22.4, 56, 1.2], [-17, -22.4, 22, 1.2], [17, -22.4, 22, 1.2]].forEach(([wx, wz, ww, wd]) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(ww, 2.2, wd), marbleMat);
        w.position.set(wx, 1.35, wz);
        g.add(w);
      });
      const gate = this.kit.createArchedGate({ width: 10.5, height: 7.4, color: 0xeadec9, title: 'DADAJI DARBAR' });
      gate.position.set(0, 0.4, -22.4);
      g.add(gate);

      // Samadhi 1: Round two-storey samadhi with ribbed dome & golden finial (west side)
      const roundBase = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.6, 5.2, 20), marbleMat);
      roundBase.position.set(-14, 3.0, 4);
      const roundUpper = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 4.4, 20), marbleMat);
      roundUpper.position.set(-14, 7.8, 4);
      const roundDome = new THREE.Mesh(new THREE.SphereGeometry(6.8, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), marbleMat);
      roundDome.position.set(-14, 10.0, 4);
      const rFinial = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 10), brassMat);
      rFinial.position.set(-14, 17.6, 4);
      g.add(roundBase, roundUpper, roundDome, rFinial);

      // Samadhi 2: Square samadhi with tall tapering spires (east side)
      const sqBase = new THREE.Mesh(new THREE.BoxGeometry(15.5, 6.2, 15.5), marbleMat);
      sqBase.position.set(14, 3.5, 4);
      const mainSpire = this.kit.createShikhara({ radius: 4.5, height: 11.2, color: 0xf4eee2 });
      mainSpire.position.set(14, 6.6, 4);
      [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]].forEach(([sx, sz]) => {
        const sub = this.kit.createShikhara({ radius: 1.5, height: 4.4, color: 0xe8d9be });
        sub.position.set(14 + sx, 6.6, 4 + sz);
        g.add(sub);
      });
      g.add(sqBase, mainSpire);

      // Open Hall with always-burning sacred fire (DHUNI)
      const dhuniFloor = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.55, 11.5), stoneCream);
      dhuniFloor.position.set(0, 0.65, -8.5);
      const dhuniRoof = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.6, 12.5), brickMat);
      dhuniRoof.position.set(0, 6.4, -8.5);
      [[-6.0, -13.6], [6.0, -13.6], [-6.0, -3.4], [6.0, -3.4]].forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 5.6, 10), marbleMat);
        col.position.set(px, 3.5, pz);
        g.add(col);
      });
      const pit = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.65, 14), basaltMat);
      pit.position.set(0, 1.15, -8.5);
      const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.2, 12), new THREE.MeshBasicMaterial({ color: 0xc2410c }));
      emberBed.position.set(0, 1.48, -8.5);
      const dhuniLight = new THREE.PointLight(0xff8c2b, 2.4, 24);
      dhuniLight.position.set(0, 3.2, -8.5);
      g.add(dhuniFloor, dhuniRoof, pit, emberBed, dhuniLight);

      const flameCols = [0xff6a00, 0xffaa00, 0xffe066];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const fl = new THREE.Mesh(
          new THREE.ConeGeometry(i === 0 ? 0.85 : 0.48, i === 0 ? 2.4 : 1.75, 7),
          new THREE.MeshBasicMaterial({ color: flameCols[i % flameCols.length], transparent: true, opacity: 0.9 })
        );
        const fx = i === 0 ? 0 : Math.cos(a) * 0.85;
        const fz = -8.5 + (i === 0 ? 0 : Math.sin(a) * 0.85);
        fl.position.set(fx, 2.25, fz);
        g.add(fl);
        this.khandwaDhuniFlames.push({ mesh: fl, baseY: fl.position.y, phase: i * 1.15 });
      }

      // Courtyard saffron flags
      [-24, 24].forEach((fx, i) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 8.8, 8), brassMat);
        pole.position.set(fx, 4.8, -19.5);
        const fp = new THREE.Group();
        fp.position.set(fx, 8.6, -19.5);
        const fm = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.82), saffronMat);
        fm.position.x = 0.9;
        fp.add(fm);
        this.templeFlags.push({ pivot: fp, phase: i * 1.8 });
        g.add(pole, fp);
      });

      shadowify(g);
      group.add(g);
      this._addBoxCollider(-89, 79, 8.6, 8.6, 17.5, 'marble');
      this._addBoxCollider(-61, 79, 7.8, 7.8, 17.5, 'marble');
      this._addBoxCollider(-75, 66.5, 2.1, 2.1, 3.2, 'stone');
    }

    // === 7. TULJA BHAVANI TEMPLE (-75, 125, 24×24×14) — Red & Saffron + Navratri Fair Stalls ===
    {
      const g = new THREE.Group();
      g.name = 'TuljaBhavaniTemple';
      g.position.set(-75, 0, 125);
      const court = new THREE.Mesh(new THREE.BoxGeometry(24, 0.5, 24), stoneCream);
      court.position.y = 0.25;
      const body = new THREE.Mesh(new THREE.BoxGeometry(14, 6.2, 12), brickMat);
      body.position.set(0, 3.55, 2.8);
      const mandap = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.8, 6.0), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.72 }));
      mandap.position.set(0, 2.85, -5.0);
      const shikhara = this.kit.createShikhara({ radius: 3.4, height: 7.4, color: 0xea580c });
      shikhara.position.set(0, 6.6, 2.8);
      const flagP = new THREE.Group();
      flagP.position.set(0, 14.3, 2.8);
      const fm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.65), saffronMat);
      fm.position.x = 0.75;
      flagP.add(fm);
      this.templeFlags.push({ pivot: flagP, phase: 2.1 });
      g.add(court, body, mandap, shikhara, flagP);

      // Navratri fair cloth stalls
      [[-8.8, -6.5, 0xf59e0b], [8.8, -6.5, 0xdc2626], [-8.8, -0.5, 0xe11d48], [8.8, -0.5, 0x059669]].forEach(([sx, sz, col]) => {
        const stall = new THREE.Group();
        stall.position.set(sx, 0.5, sz);
        const top = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 3.2), new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }));
        top.position.y = 2.6;
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 2.2), timberMat);
        tbl.position.y = 0.5;
        stall.add(top, tbl);
        g.add(stall);
      });
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.8, 1.25),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('TULJA BHAVANI', '#9a3412', '#fff7e0', '#facc15', 'Red & Saffron Shrine') })
      );
      sign.position.set(0, 5.2, -8.1);
      sign.rotation.y = Math.PI;
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-75, 127.8, 7.2, 6.2, 14.0, 'brick');
    }

    // === 8. GAURI KUNJ (55, -45, 34×26×10) — Kishore Kumar Memorial & Music-Note Garden ===
    {
      const g = new THREE.Group();
      g.name = 'GauriKunj';
      g.position.set(55, 0, -45);
      const plaza = new THREE.Mesh(new THREE.BoxGeometry(34, 0.4, 26), stoneCream);
      plaza.position.y = 0.2;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(24, 8.6, 13.5), yellowPlaster);
      hall.position.set(-2, 4.7, -4.5);
      const portico = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 4.2), brickMat);
      portico.position.set(-2, 6.6, 4.0);
      for (let px = -8; px <= 4; px += 4) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 6.2, 10), stoneCream);
        col.position.set(px, 3.5, 5.4);
        g.add(col);
      }
      // Outdoor performance stage + vintage chrome microphone statue
      const stage = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.9, 6.5), brickMat);
      stage.position.set(10.5, 0.8, 5.0);
      const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 0.5, 14), basaltMat);
      micBase.position.set(10.5, 1.5, 5.0);
      const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.2, 10), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.92, roughness: 0.16 }));
      micStand.position.set(10.5, 3.3, 5.0);
      const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.95, roughness: 0.12 }));
      micHead.scale.set(0.85, 1.25, 0.85);
      micHead.position.set(10.5, 5.1, 5.0);
      g.add(plaza, hall, portico, stage, micBase, micStand, micHead);

      // Sculpted music-note garden beds along south front
      const noteMat = new THREE.MeshStandardMaterial({ color: 0x2c2520, roughness: 0.4, metalness: 0.5 });
      [-10.5, -5.5, -0.5, 4.5].forEach((nx, idx) => {
        const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.25, 12), lawnMat);
        bed.position.set(nx, 0.52, 9.2);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), noteMat);
        head.position.set(nx - 0.15, 1.15, 9.2);
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.1), noteMat);
        stem.position.set(nx + 0.12, 1.85, 9.2);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.1), idx % 2 === 0 ? brassMat : noteMat);
        flag.position.set(nx + 0.42, 2.52, 9.2);
        g.add(bed, head, stem, flag);
      });

      const gkSign = new THREE.Mesh(
        new THREE.PlaneGeometry(10.5, 1.6),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('GAURI KUNJ', '#1e293b', '#fef3c7', '#f59e0b', 'Kishore Kumar Memorial & Auditorium') })
      );
      gkSign.position.set(-2, 7.6, 2.45);
      g.add(gkSign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(53, -49.5, 12.2, 6.8, 10.0, 'brick');
    }

    // === 9. GANGULY HOUSE (100, -45, 22×18×8) — Weathered Ancestral Home ===
    {
      const g = new THREE.Group();
      g.name = 'GangulyHouse';
      g.position.set(100, 0, -45);
      const weathered = new THREE.MeshStandardMaterial({ color: 0xdccaa4, roughness: 0.9 });
      const shutterMat = new THREE.MeshStandardMaterial({ color: 0x3b5f5c, roughness: 0.78 });
      const main = new THREE.Mesh(new THREE.BoxGeometry(17.5, 6.8, 12.0), weathered);
      main.position.set(0, 3.4, -1.5);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(13.2, 2.6, 4), tileRed);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.0, 1.0, 0.78);
      roof.position.set(0, 8.0, -1.5);
      const verandah = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.45, 4.4), stoneCream);
      verandah.position.set(0, 0.22, 6.4);
      const vRoof = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.3, 4.6), tileRed);
      vRoof.rotation.x = 0.14;
      vRoof.position.set(0, 3.7, 6.5);
      for (let vx = -7.5; vx <= 7.5; vx += 3.75) {
        const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.4, 8), teakMat);
        vp.position.set(vx, 1.9, 8.1);
        g.add(vp);
      }
      // Classic wooden shuttered windows
      [-5.6, -2.0, 2.0, 5.6].forEach((wx) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 0.22), shutterMat);
        win.position.set(wx, 4.6, 4.55);
        g.add(win);
      });
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.2, 1.3),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('GANGULY HOUSE', '#3f2e21', '#f7e6c4', '#c49642', 'Ancestral Home · Ashok & Kishore Kumar') })
      );
      sign.position.set(0, 6.4, 4.68);
      g.add(main, roof, verandah, vRoof, sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(100, -46.5, 8.8, 6.2, 8.0, 'brick');
    }

    // === 10. BOMBAY BAZAAR SOUTH (50, 16, 60×12×7) — Old Shopfronts + LALA JI JALEBI BHANDAR ===
    {
      const g = new THREE.Group();
      g.name = 'BombayBazaarSouth';
      g.position.set(50, 0, 16);
      const southShops = [
        { name: 'Khandwa Mishtan', sub: 'Barfi & Peda', bg: '#7c2d12', aw: '#d97706' },
        { name: 'LALA JI JALEBI', sub: 'Hot Desi-Ghee Jalebis', bg: '#9a3412', aw: '#f59e0b', isLala: true },
        { name: 'Nimar Dry Fruits', sub: 'Almonds & Kesar', bg: '#451a03', aw: '#b45309' },
        { name: 'Bansi Farsan', sub: 'Sev & Namkeen', bg: '#1e3a5f', aw: '#0284c7' },
        { name: 'Surya Pan Palace', sub: 'Meetha & Elaichi', bg: '#14532d', aw: '#16a34a' },
      ];
      southShops.forEach((sh, i) => {
        const sx = -24 + i * 12;
        const body = new THREE.Mesh(new THREE.BoxGeometry(11.6, sh.isLala ? 7.4 : 6.6, 11.2), i % 2 === 0 ? yellowPlaster : brickMat);
        body.position.set(sx, (sh.isLala ? 7.4 : 6.6) / 2, 0);
        // Carved wooden balcony on upper floor facing north road (-Z)
        const bal = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.28, 1.35), teakMat);
        bal.position.set(sx, 4.1, -6.1);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.9, 0.16), teakMat);
        rail.position.set(sx, 4.65, -6.7);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.5), warmWindowMat);
        win.position.set(sx, 5.2, -5.65);
        win.rotation.y = Math.PI;
        const aw = new THREE.Mesh(
          new THREE.PlaneGeometry(10.6, 2.2),
          new THREE.MeshStandardMaterial({ map: this.kit.getStripedAwningTex(sh.aw, '#fff7e6'), side: THREE.DoubleSide })
        );
        aw.rotation.x = Math.PI * 0.34;
        aw.rotation.y = Math.PI;
        aw.position.set(sx, 3.05, -6.35);
        const sBoard = new THREE.Mesh(
          new THREE.PlaneGeometry(10.2, 1.45),
          new THREE.MeshStandardMaterial({ map: this.kit.getPaintedSignTex(sh.name, sh.sub, sh.bg) })
        );
        sBoard.rotation.y = Math.PI;
        sBoard.position.set(sx, 3.85, -5.68);
        g.add(body, bal, rail, win, aw, sBoard);

        if (sh.isLala) {
          // Brass kadhai & golden jalebi stacks directly in front of Lala Ji
          const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.2), teakMat);
          counter.position.set(sx, 0.52, -6.25);
          const kadhai = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.42, 0.45, 14), brassMat);
          kadhai.position.set(sx - 1.0, 1.22, -6.25);
          const jalebiPile = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.48, 10), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
          jalebiPile.position.set(sx + 0.9, 1.28, -6.25);
          g.add(counter, kadhai, jalebiPile);
        }
      });
      shadowify(g);
      group.add(g);
      this._addBoxCollider(50, 16, 29.8, 5.8, 7.5, 'brick');

      // Dedicated teak eating bench outside Lala Ji Jalebi Bhandar (jeetu sits here for jalebis!)
      const lalaBench = this.kit.createTeakBench(2.4);
      lalaBench.position.set(44.2, 0, 7.6);
      lalaBench.rotation.y = Math.PI;
      group.add(lalaBench);
      this.benches.push({
        id: 'khandwa_lala_bench',
        label: 'Lala Ji Jalebi Bench',
        x: 44.2,
        y: 0,
        z: 7.6,
        rotY: Math.PI,
        seatY: 0.56,
        shopHint: 'jalebi',
      });
    }

    // === 11. BOMBAY BAZAAR NORTH (50, -16, 60×12×7) — Cloth & Brass Utensil Shops ===
    {
      const g = new THREE.Group();
      g.name = 'BombayBazaarNorth';
      g.position.set(50, 0, -16);
      const northShops = [
        { name: 'Malwa Handlooms', sub: 'Cotton & Silk Sarees', bg: '#312e81', aw: '#4f46e5' },
        { name: 'Kansara Bartan', sub: 'Brass & Copper Vessels', bg: '#78350f', aw: '#d97706' },
        { name: 'Om Fabrics', sub: 'Curtains & Kurtas', bg: '#831843', aw: '#db2777' },
        { name: 'Deccan Brassware', sub: 'Pooja Thalis & Lamps', bg: '#451a03', aw: '#b45309' },
        { name: 'Khandwa Tailors', sub: 'Bespoke Stitching', bg: '#134e4a', aw: '#0d9488' },
      ];
      northShops.forEach((sh, i) => {
        const sx = -24 + i * 12;
        const body = new THREE.Mesh(new THREE.BoxGeometry(11.6, 6.8, 11.2), i % 2 === 0 ? stoneCream : yellowPlaster);
        body.position.set(sx, 3.4, 0);
        const bal = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.28, 1.35), teakMat);
        bal.position.set(sx, 4.1, 6.1);
        const aw = new THREE.Mesh(
          new THREE.PlaneGeometry(10.6, 2.2),
          new THREE.MeshStandardMaterial({ map: this.kit.getStripedAwningTex(sh.aw, '#fff7e6'), side: THREE.DoubleSide })
        );
        aw.rotation.x = -Math.PI * 0.34;
        aw.position.set(sx, 3.05, 6.35);
        const sBoard = new THREE.Mesh(
          new THREE.PlaneGeometry(10.2, 1.45),
          new THREE.MeshStandardMaterial({ map: this.kit.getPaintedSignTex(sh.name, sh.sub, sh.bg) })
        );
        sBoard.position.set(sx, 3.85, 5.68);
        // Brass vessel display crates along sidewalk
        if (i === 1 || i === 3) {
          for (let k = -1; k <= 1; k++) {
            const pot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), brassMat);
            pot.position.set(sx + k * 1.4, 0.45, 6.2);
            g.add(pot);
          }
        }
        g.add(body, bal, aw, sBoard);
      });
      shadowify(g);
      group.add(g);
      this._addBoxCollider(50, -16, 29.8, 5.8, 7.2, 'brick');
    }

    // === 12. COLLECTORATE (65, 65, 44×24×12) — Colonial Arches, Verandah & Red Tiled Roof ===
    {
      const g = new THREE.Group();
      g.name = 'Collectorate';
      g.position.set(65, 0, 65);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(44, 0.9, 24), basaltMat);
      plinth.position.y = 0.45;
      const body = new THREE.Mesh(new THREE.BoxGeometry(38, 7.6, 17.5), yellowPlaster);
      body.position.set(0, 4.7, 0);
      // Pitched red-tiled colonial roof
      const roof = new THREE.Mesh(new THREE.BoxGeometry(41, 2.2, 20.2), tileRed);
      roof.position.set(0, 9.6, 0);
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(13.5, 3.2, 4), tileRed);
      ridge.rotation.y = Math.PI / 4;
      ridge.scale.set(1.9, 1.0, 0.92);
      ridge.position.set(0, 11.4, 0);
      // Deep arched colonnade verandah (north & south fronts)
      [-9.6, 9.6].forEach((vz) => {
        for (let vx = -16.5; vx <= 16.5; vx += 5.5) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.2, 10), stoneCream);
          col.position.set(vx, 4.5, vz);
          g.add(col);
        }
      });
      const pediment = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.4, 3), stoneCream);
      pediment.position.set(0, 9.6, -10.0);
      const cSign = new THREE.Mesh(
        new THREE.PlaneGeometry(11.6, 1.5),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('COLLECTORATE', '#7c2d12', '#fff7e0', '#d4a437', 'District Heritage Building · Khandwa') })
      );
      cSign.rotation.y = Math.PI;
      cSign.position.set(0, 7.9, -10.35);
      g.add(plinth, body, roof, ridge, pediment, cSign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(65, 65, 20.8, 10.6, 12.0, 'brick');
    }

    // === 13. KHANDWA JUNCTION (-70, -55, 60×22×9) — Arrival & Departure to Jalandhar ===
    {
      const sp = city.stationPos || { x: -70, z: -55 };
      const sx = sp.x;
      const sz = sp.z;
      const st = new THREE.Group();
      st.name = 'KhandwaJunction';

      const trackZ = sz - 8.5;
      const ballast = new THREE.Mesh(new THREE.BoxGeometry(156, 0.2, 5.2), new THREE.MeshStandardMaterial({ color: 0x57524c, roughness: 0.96 }));
      ballast.position.set(sx + 24, 0.08, trackZ);
      const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.35, metalness: 0.8 });
      [-0.85, 0.85].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(156, 0.14, 0.14), railMat);
        rail.position.set(sx + 24, 0.22, trackZ + rz);
        st.add(rail);
      });
      st.add(ballast);

      const plat = new THREE.Mesh(new THREE.BoxGeometry(58, 0.88, 12.6), concreteMat);
      plat.position.set(sx, 0.44, sz);
      plat.receiveShadow = true;
      const yellowLine = new THREE.Mesh(new THREE.BoxGeometry(58, 0.04, 0.45), laneYellow);
      yellowLine.position.set(sx, 0.89, sz - 5.9);
      st.add(plat, yellowLine);

      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(46, 0.28, 9.6),
        new THREE.MeshStandardMaterial({ map: this.textures.corrugatedRoof('#3f5872', [12, 2]), roughness: 0.45, metalness: 0.45 })
      );
      canopy.position.set(sx, 9.1, sz - 0.8);
      st.add(canopy);
      for (let px = sx - 20; px <= sx + 20; px += 10) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8.3, 8), ironMat);
        col.position.set(px, 4.95, sz - 3.6);
        st.add(col);
      }

      // Soaring ticket-counter office + clerk aligned for GameEngine boarding interaction
      const officeX = sx - 4.0;
      const officeZ = sz + 5.8;
      const office = new THREE.Mesh(new THREE.BoxGeometry(14.5, 8.8, 5.4), brickMat);
      office.position.set(officeX, 5.2, officeZ);
      const officeTrim = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.5, 5.8), stoneCream);
      officeTrim.position.set(officeX, 9.7, officeZ);
      const winLedge = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.2, 0.65), concreteMat);
      winLedge.position.set(sx - 1.6, 1.95, officeZ - 2.95);
      const clerk = new THREE.Group();
      clerk.position.set(sx - 1.6, 2.02, officeZ - 2.75);
      const cTorso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.26), stoneCream);
      cTorso.position.y = 0.32;
      const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc9926c }));
      cHead.position.y = 0.82;
      clerk.add(cTorso, cHead);

      const jnSign = new THREE.Mesh(
        new THREE.PlaneGeometry(11.6, 1.85),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('KHANDWA JUNCTION', '#991b1b', '#fff4d6', '#facc15', 'BDAY EXP → Jalandhar') })
      );
      jnSign.rotation.y = Math.PI;
      jnSign.position.set(officeX, 7.9, officeZ - 2.76);
      const jnSignFront = jnSign.clone();
      jnSignFront.rotation.y = 0;
      jnSignFront.position.set(officeX, 7.9, officeZ + 2.76);
      st.add(office, officeTrim, winLedge, clerk, jnSign, jnSignFront);

      // Platform tea stall vendor
      const railChai = this.kit.createTeaStall({ name: 'Platform Chai' });
      railChai.position.set(sx + 13.5, 0.88, sz + 2.2);
      railChai.rotation.y = Math.PI;
      st.add(railChai);

      // Platform benches
      [-14, 18].forEach((bx) => {
        const pb = this.kit.createTeakBench(2.4);
        pb.position.set(sx + bx, 0.88, sz + 0.8);
        st.add(pb);
      });

      shadowify(st);
      group.add(st);
      this._addBoxCollider(officeX, officeZ, 7.3, 2.8, 9.6, 'brick');
    }

    // === 14. VITTHAL MANDIR (-35, 35, 16×16×11) — Carved Dark Teak & Sheesham Temple ===
    {
      const g = new THREE.Group();
      g.name = 'VitthalMandir';
      g.position.set(-35, 0, 35);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.7, 15.6), basaltMat);
      plinth.position.y = 0.35;
      const body = new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.4, 10.6), teakMat);
      body.position.set(0, 3.4, 0.5);
      // Carved tiered dark-wood spire
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.9, 11.6), teakMat);
      t1.position.set(0, 6.4, 0.5);
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.8, 7.8), teakMat);
      t2.position.set(0, 7.8, 0.5);
      const t3 = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.8, 4), teakMat);
      t3.rotation.y = Math.PI / 4;
      t3.position.set(0, 10.0, 0.5);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), brassMat);
      finial.position.set(0, 11.4, 0.5);
      // Verandah pillars + hanging bell
      [-4.2, -1.4, 1.4, 4.2].forEach((px) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 8), timberMat);
        p.position.set(px, 3.25, -5.6);
        g.add(p);
      });
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.38, 0.55, 10), brassMat);
      bell.position.set(0, 4.7, -5.6);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.4, 1.15),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('VITTHAL MANDIR', '#3b2416', '#f7e5be', '#d4a437', 'Carved Teak & Sheesham') })
      );
      sign.rotation.y = Math.PI;
      sign.position.set(0, 5.9, -5.65);
      g.add(plinth, body, t1, t2, t3, finial, bell, sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-35, 35.5, 5.4, 5.4, 11.0, 'wood');
    }

    // === 15. NAGCHUN DAM LAKE (60, -125, 70×36×2) — Dam Wall, Reservoir & Picnic Lawn ===
    {
      const g = new THREE.Group();
      g.name = 'NagchunDam';
      g.position.set(60, 0, -125);
      // Reservoir water plane behind dam wall
      const lake = new THREE.Mesh(new THREE.PlaneGeometry(68, 22), deepWaterMat);
      lake.rotation.x = -Math.PI / 2;
      lake.position.set(0, 0.32, -6.5);
      // Concrete & stone dam wall promenade along z = +5 (world z = -120)
      const damWall = new THREE.Mesh(new THREE.BoxGeometry(70, 2.2, 3.4), basaltMat);
      damWall.position.set(0, 1.05, 5.2);
      for (let bx = -30; bx <= 30; bx += 12) {
        const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.0, 2.2), stoneCream);
        buttress.position.set(bx, 0.9, 7.2);
        g.add(buttress);
      }
      // Green picnic lawn south of the wall
      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(68, 12), lawnMat);
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(0, 0.04, 13.5);
      lawn.receiveShadow = true;
      [-18, 0, 18].forEach((bx) => {
        const b = this.kit.createTeakBench(2.4);
        b.position.set(bx, 0.05, 13.2);
        b.rotation.y = Math.PI;
        g.add(b);
      });
      const gazebo = this.kit.createChhatri({ radius: 3.4, pillarCount: 6, stoneColor: 0xe6dcc8, domeColor: 0xf4eee2 });
      gazebo.position.set(22, 0.05, 12.2);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.8, 1.3),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('NAGCHUN DAM LAKE', '#0e4f63', '#f0f9ff', '#38bdf8', 'Reservoir & Picnic Lawn') })
      );
      sign.position.set(0, 3.2, 7.1);
      g.add(lake, damWall, lawn, gazebo, sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(60, -119.8, 35, 1.8, 2.4, 'stone');
    }

    // === 16. HANUWANTIYA JETTY (125, 120, 26×20×3) + Boat Bay, Cupcakes & Wooded Island ===
    {
      const bay = city.boatBay || {
        jettyTipX: 137.0, jettyTipZ: 120.0,
        islandX: 174, islandZ: 148, islandRadius: 13.5,
        cupcakes: [
          { x: 144, z: 123 }, { x: 151, z: 112 }, { x: 166, z: 116 },
          { x: 184, z: 126 }, { x: 150, z: 139 }, { x: 161, z: 162 },
        ],
      };

      const g = new THREE.Group();
      g.name = 'HanuwantiyaJetty';

      // Wide sparkling Hanuwantiya reservoir bay (x ∈ [122, 224], z ∈ [92, 200])
      const bayWater = new THREE.Mesh(new THREE.PlaneGeometry(102, 108), waterMat);
      bayWater.rotation.x = -Math.PI / 2;
      bayWater.position.set(173, 0.22, 146);
      group.add(bayWater);

      // Timber jetty deck extending from shore (112, 120) east to tip (138, 120)
      const deck = new THREE.Mesh(new THREE.BoxGeometry(26, 0.55, 8.8), timberMat);
      deck.position.set(125, 0.58, 120);
      deck.receiveShadow = true;
      g.add(deck);
      for (let px = 115; px <= 137; px += 5.5) {
        [-3.8, 3.8].forEach((dz) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 2.2, 8), teakMat);
          post.position.set(px, 0.85, 120 + dz);
          g.add(post);
        });
      }
      // Small welcoming boathouse archway on shore edge
      const arch = this.kit.createArchedGate({ width: 7.4, height: 5.0, color: 0xd9a774, title: 'HANUWANTIYA JETTY' });
      arch.position.set(113.5, 0.4, 120);
      arch.rotation.y = Math.PI / 2;
      g.add(arch);

      // Wooded destination island with sandy shore, lush trees, dock pier & white chhatri pavilion
      const isl = new THREE.Group();
      isl.position.set(bay.islandX, 0, bay.islandZ);
      const sand = new THREE.Mesh(new THREE.CylinderGeometry(bay.islandRadius + 1.2, bay.islandRadius + 3.2, 1.3, 24), new THREE.MeshStandardMaterial({ color: 0xe6d2a2, roughness: 0.94 }));
      sand.position.y = 0.55;
      const grass = new THREE.Mesh(new THREE.CylinderGeometry(bay.islandRadius - 1.2, bay.islandRadius + 0.6, 0.8, 22), lawnMat);
      grass.position.y = 1.15;
      const pav = this.kit.createChhatri({ radius: 3.6, pillarCount: 6, stoneColor: 0xf4eee2, domeColor: 0xffe4b5 });
      pav.position.set(0, 1.55, 0);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.45, 3.4), timberMat);
      pier.position.set(-bay.islandRadius - 1.2, 0.55, -2.5);
      isl.add(sand, grass, pav, pier);
      [[-6, -4], [6.5, -5], [-4.5, 7], [7.5, 5.5]].forEach(([tx, tz], idx) => {
        const tr = this.kit.createTree(idx % 2 === 0 ? 'mango' : 'neem', { scale: 1.05 });
        tr.position.set(tx, 1.5, tz);
        isl.add(tr);
      });
      group.add(isl);

      // Floating channel buoys around the boat ride bay (instanced!)
      const buoyGeo = new THREE.CylinderGeometry(0.42, 0.55, 1.1, 10);
      const buoyMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
      const buoyPositions = [
        [140, 110], [160, 102], [188, 104], [204, 128], [202, 166], [176, 182], [146, 174], [140, 148],
      ];
      const buoys = new THREE.InstancedMesh(buoyGeo, buoyMat, buoyPositions.length);
      const bm = new THREE.Matrix4();
      buoyPositions.forEach(([bx, bz], i) => {
        bm.makeTranslation(bx, 0.45, bz);
        buoys.setMatrixAt(i, bm);
      });
      buoys.instanceMatrix.needsUpdate = true;
      buoys.computeBoundingSphere();
      group.add(buoys);

      // Steerable wooden boat moored right at the tip of Hanuwantiya Jetty
      const boat = new THREE.Group();
      boat.name = 'HanuwantiyaBoat';
      boat.position.set(140.2, 0.34, 120);
      boat.rotation.y = Math.PI / 2;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 4.6), teakMat);
      hull.position.y = 0.25;
      const bow = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.6, 4), teakMat);
      bow.rotation.x = Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.scale.set(1.0, 1.0, 0.42);
      bow.position.set(0, 0.32, 3.05);
      const rimTrim = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 4.75), laneYellow);
      rimTrim.position.y = 0.56;
      const seat1 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.6), timberMat);
      seat1.position.set(0, 0.46, 0.6);
      const seat2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.6), timberMat);
      seat2.position.set(0, 0.46, -1.1);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), this.kit.sharedMats.lampGlobe);
      lantern.position.set(0, 1.15, 2.15);
      boat.add(hull, bow, rimTrim, seat1, seat2, lantern);
      group.add(boat);
      this.khandwaBoat = boat;

      // 6 floating golden cupcakes collectible during the interactive boat ride
      const cupBaseMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.6 });
      const cupFrostMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.25, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.45 });
      this.khandwaBoatCupcakes = (bay.cupcakes || []).map((pt, i) => {
        const cg = new THREE.Group();
        cg.position.set(pt.x, 1.05, pt.z);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.46, 0.72, 10), cupBaseMat);
        const frost = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), cupFrostMat);
        frost.position.y = 0.52;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 6, 20), laneYellow);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.58;
        cg.add(base, frost, ring);
        group.add(cg);
        return { mesh: cg, x: pt.x, z: pt.z, collected: false, phase: i * 0.8 };
      });

      shadowify(g);
      group.add(g);
    }

    // === Instanced Houses, Trees, Road Lamps & Vehicles ===
    this.kit.addInstancedHouses(group, city.outerHouses || []);
    this.kit.addInstancedTrees(group, city.trees || []);

    const roadLamps = [];
    for (let x = -88; x <= 88; x += 22) {
      if (Math.abs(x) < 18) continue;
      roadLamps.push({ x, z: -6.4 });
      roadLamps.push({ x, z: 6.4 });
    }
    for (let z = -88; z <= 88; z += 22) {
      if (Math.abs(z) < 18) continue;
      roadLamps.push({ x: -6.4, z });
      roadLamps.push({ x: 6.4, z });
    }
    this.kit.addInstancedLamps(group, roadLamps);

    const auto1 = this.kit.createAutoRickshaw();
    auto1.position.set(22, 0, -3.2);
    auto1.rotation.y = Math.PI / 2;
    const scoot = this.kit.createScooter(0xd97706);
    scoot.position.set(36, 0, 7.6);
    group.add(auto1, scoot);

    this._buildGardenButterflies(group, city);
    this._buildCourtyardSparrows(group);

    scene.add(group);
    return {
      group,
      sun,
      animatedProps: this.animatedProps,
      colliders: this.colliders,
      waterColliders: this.waterColliders,
      benches: this.benches,
      sarovarCenter: this.sarovarCenter,
    };
  }

  /**
   * Builds the full 400 × 400 m lively Punjabi city of Jalandhar (x, z ∈ [-200, 200]).
   * - GT Road east-west along z=0 (14 m) leading east to the fairy-lit Eastwood Village Gate
   * - Cross Road north-south along x=0 (10 m)
   * - All 16 landmarks, Model Town lassi stall/bench, Talhan toy aeroplanes, animated Wonderland,
   *   Science City (Kapurthala Road note), 45 m Jang-e-Azadi Minar (Kartarpur note), & rideable Nikku Park.
   */
  _buildJalandharPunjabiCity(city, scene, group, preset) {
    const shadowify = (obj) => {
      obj.traverse((ch) => {
        if (ch.isMesh) {
          ch.castShadow = true;
          ch.receiveShadow = true;
        }
      });
    };

    const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiInt);
    const sun = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    sun.position.set(44, 48, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 420;
    sun.shadow.camera.left = -215;
    sun.shadow.camera.right = 215;
    sun.shadow.camera.top = 215;
    sun.shadow.camera.bottom = -215;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    const rim = new THREE.DirectionalLight(0xffb4c8, 0.36);
    rim.position.set(-55, 28, -45);
    group.add(hemi, sun, rim);
    this._cityLights = { hemi, sun, rim, scene };

    // Shared phulkari & Punjabi materials
    const stoneCream = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#f0e4cc'), roughness: 0.78 });
    const redBrick = new THREE.MeshStandardMaterial({ map: this.textures.sandstone('#a84232'), roughness: 0.84 });
    const whiteMarble = this.kit.sharedMats.marble;
    const goldMat = this.kit.sharedMats.brass;
    const ironMat = this.kit.sharedMats.iron;
    const saffronMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65, side: THREE.DoubleSide });
    const phulkariPink = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.68, side: THREE.DoubleSide });
    const phulkariTeal = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.68, side: THREE.DoubleSide });
    const tealWater = new THREE.MeshPhysicalMaterial({ color: 0x1a8ea8, roughness: 0.06, metalness: 0.14, clearcoat: 1.0 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xa49e94, roughness: 0.9 });
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x3b7d3c, roughness: 0.94 });
    const roadMat = new THREE.MeshStandardMaterial({ map: this.textures.asphalt([28, 4]), roughness: 0.94 });
    const dashWhite = new THREE.MeshStandardMaterial({ color: 0xf8f4e8, roughness: 0.8 });
    const laneYellow = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.7 });
    const woodMat = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#6e4427'), roughness: 0.8 });
    const warmWindowMat = this.kit.sharedMats.glassNightWarm;

    // Expansive Punjab plains horizon + city footprint
    const field = new THREE.Mesh(
      new THREE.PlaneGeometry(980, 980),
      new THREE.MeshStandardMaterial({ map: this.textures.grassField('#678244', [54, 54]), roughness: 0.96 })
    );
    field.rotation.x = -Math.PI / 2;
    field.receiveShadow = true;
    group.add(field);

    const cityPad = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({ map: this.textures.grassField('#867e5f', [40, 40]), roughness: 0.95 })
    );
    cityPad.rotation.x = -Math.PI / 2;
    cityPad.position.y = 0.01;
    cityPad.receiveShadow = true;
    group.add(cityPad);

    // Golden mustard (sarson) crop patches around outer edges for unmistakable Punjab warmth
    const mustardMat = new THREE.MeshStandardMaterial({ color: 0xdfb131, roughness: 0.95 });
    [[-240, -140], [240, -140], [-240, 120], [240, 140], [0, -240], [0, 240]].forEach(([fx, fz]) => {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(96, 84), mustardMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(fx, 0.02, fz);
      group.add(patch);
    });

    // === GT ROAD (14 m E-W along z=0) & CROSS ROAD (10 m N-S along x=0) ===
    const gtRoad = new THREE.Mesh(new THREE.PlaneGeometry(400, 14), roadMat);
    gtRoad.rotation.x = -Math.PI / 2;
    gtRoad.position.y = 0.026;
    gtRoad.receiveShadow = true;
    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(10, 400), roadMat);
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.y = 0.029;
    crossRoad.receiveShadow = true;
    group.add(gtRoad, crossRoad);

    for (let p = -192; p <= 192; p += 10) {
      if (Math.abs(p) < 10) continue;
      const d1 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.28), dashWhite);
      d1.rotation.x = -Math.PI / 2;
      d1.position.set(p, 0.036, 0);
      const d2 = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 4.0), dashWhite);
      d2.rotation.x = -Math.PI / 2;
      d2.position.set(0, 0.036, p);
      group.add(d1, d2);
    }

    // Fairy-lit Eastwood Village exit archway at the east end of GT Road (x = 188, z = 0)
    {
      const eg = new THREE.Group();
      eg.name = 'EastwoodExitGate';
      eg.position.set(188, 0, 0);
      eg.rotation.y = Math.PI / 2;
      const gate = this.kit.createArchedGate({ width: 15.5, height: 8.6, color: 0xf4e5cd, title: 'EASTWOOD VILLAGE →' });
      eg.add(gate);
      for (let i = -6; i <= 6; i += 2) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), this.kit.sharedMats.lampGlobe);
        bulb.position.set(i, 7.2, 0.9);
        eg.add(bulb);
        const bulb2 = bulb.clone();
        bulb2.position.z = -0.9;
        eg.add(bulb2);
      }
      shadowify(eg);
      group.add(eg);
    }

    // === Helper: Build a sculpted Punjabi Tractor ===
    const makeTractor = (bodyHex = 0xdc2626) => {
      const tr = new THREE.Group();
      const bMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.25 });
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x1f2428, roughness: 0.92 });
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 2.5), bMat);
      hood.position.set(0, 1.1, 0.65);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 1.5), bMat);
      cab.position.set(0, 1.65, -0.7);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), ironMat);
      pipe.position.set(0.55, 2.1, 1.35);
      [-1.02, 1.02].forEach((wx) => {
        const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.42, 14), tireMat);
        rear.rotation.z = Math.PI / 2;
        rear.position.set(wx, 0.86, -0.72);
        const front = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 12), tireMat);
        front.rotation.z = Math.PI / 2;
        front.position.set(wx * 0.88, 0.46, 1.45);
        tr.add(rear, front);
      });
      tr.add(hood, cab, pipe);
      return tr;
    };

    // === 1. DEVI TALAB TANK (-70, -80, 70×70×0) — Broad Walkway + Seated Shiva Fountain ===
    {
      const g = new THREE.Group();
      g.name = 'DeviTalabTank';
      g.position.set(-70, 0, -80);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(70, 0.55, 70), whiteMarble);
      deck.position.y = 0.27;
      deck.receiveShadow = true;
      const water = new THREE.Mesh(new THREE.PlaneGeometry(52.5, 52.5), tealWater);
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.6;

      // Central pedestal + seated Lord Shiva statue silhouette + fountain jets
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 1.8, 16), whiteMarble);
      ped.position.y = 1.2;
      const shivaBody = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.9, 2.8, 12), new THREE.MeshStandardMaterial({ color: 0x9ec5e6, roughness: 0.45 }));
      shivaBody.position.y = 3.5;
      const shivaLegs = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 1.0, 12), new THREE.MeshStandardMaterial({ color: 0x9ec5e6, roughness: 0.45 }));
      shivaLegs.position.y = 2.45;
      const shivaHead = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), new THREE.MeshStandardMaterial({ color: 0x9ec5e6, roughness: 0.42 }));
      shivaHead.position.y = 5.45;
      const jata = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.1, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
      jata.position.y = 6.45;
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 6, 12, Math.PI), goldMat);
      crescent.position.set(0.35, 6.25, 0.35);
      const trishul = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.8, 8), goldMat);
      trishul.position.set(1.85, 4.4, 0.4);
      g.add(deck, water, ped, shivaLegs, shivaBody, shivaHead, jata, crescent, trishul);

      // Corner lamp bollards along the broad marble walkway
      [[-31, -31], [31, -31], [-31, 31], [31, 31]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.0, 8), goldMat);
        post.position.set(px, 2.0, pz);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), this.kit.sharedMats.lampGlobe);
        globe.position.set(px, 3.65, pz);
        g.add(post, globe);
      });
      shadowify(g);
      group.add(g);
    }

    // === 2. DEVI TALAB MANDIR (-70, -135, 34×30×24) — Gold Top + Cave-Shrine Path + Festival Lights ===
    {
      const g = new THREE.Group();
      g.name = 'DeviTalabMandir';
      g.position.set(-70, 0, -135);
      const base = new THREE.Mesh(new THREE.BoxGeometry(34, 0.75, 30), whiteMarble);
      base.position.y = 0.37;
      const body = new THREE.Mesh(new THREE.BoxGeometry(22, 9.2, 18), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 }));
      body.position.set(0, 5.3, -2);
      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(22.6, 1.1, 18.6), goldMat);
      goldBand.position.set(0, 9.9, -2);
      const goldShikhara = this.kit.createShikhara({ radius: 5.4, height: 12.2, color: 0xd4a437 });
      goldShikhara.position.set(0, 10.4, -2);
      const flagP = new THREE.Group();
      flagP.position.set(0, 23.2, -2);
      const fm = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), saffronMat);
      fm.position.x = 1.1;
      flagP.add(fm);
      this.templeFlags.push({ pivot: flagP, phase: 0.4 });
      g.add(base, body, goldBand, goldShikhara, flagP);

      // Cave-shrine rocky arch path along the east flank
      const caveMat = new THREE.MeshStandardMaterial({ color: 0x6b6054, roughness: 0.96 });
      const caveL = new THREE.Mesh(new THREE.DodecahedronGeometry(3.6, 0), caveMat);
      caveL.position.set(13.5, 2.2, 3.5);
      const caveR = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), caveMat);
      caveR.position.set(13.5, 2.0, -4.5);
      const caveTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.6, 9.5), caveMat);
      caveTop.position.set(13.5, 4.4, -0.5);
      g.add(caveL, caveR, caveTop);

      // Festival light bulbs across facade
      for (let lx = -10; lx <= 10; lx += 2.5) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), this.kit.sharedMats.lampGlobe);
        bulb.position.set(lx, 10.1, 7.6);
        g.add(bulb);
      }
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(11.4, 1.5),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('DEVI TALAB MANDIR', '#9a3412', '#fff7e0', '#facc15', 'Golden Shikhara & Cave Shrine') })
      );
      sign.position.set(0, 8.2, 7.25);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-70, -137, 11.2, 9.2, 23.0, 'stone');
    }

    // === 3. IMAM NASIR & JAMA MASJID (-55, 50, 34×30×18) — White Mausoleum, 4 Tall Spires & Arched Court ===
    {
      const g = new THREE.Group();
      g.name = 'ImamNasirMasjid';
      g.position.set(-55, 0, 50);
      const court = new THREE.Mesh(new THREE.BoxGeometry(34, 0.45, 30), stoneCream);
      court.position.y = 0.22;
      const body = new THREE.Mesh(new THREE.BoxGeometry(18, 8.6, 16), whiteMarble);
      body.position.set(-3, 4.7, 2);
      const dome = this.kit.createOnionDome({ radius: 5.4, color: 0xf7f2e8 });
      dome.position.set(-3, 9.0, 2);
      [[-11.5, -5.5], [5.5, -5.5], [-11.5, 9.5], [5.5, 9.5]].forEach(([mx, mz]) => {
        const minar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 16.5, 12), whiteMarble);
        minar.position.set(mx, 8.7, mz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 12), goldMat);
        cap.position.set(mx, 17.8, mz);
        g.add(minar, cap);
      });
      const arcade = this.kit.createArchedGate({ width: 14, height: 6.4, color: 0xf0e8d8, title: 'JAMA MASJID' });
      arcade.position.set(8, 0.4, -12.5);
      g.add(court, body, dome, arcade);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-58, 52, 9.2, 8.2, 16.0, 'marble');
    }

    // === 4. OLD SHIV MANDIR (-100, 50, 18×18×13) — Temple w/ Mosque-Style Arched Gate ===
    {
      const g = new THREE.Group();
      g.name = 'OldShivMandir';
      g.position.set(-100, 0, 50);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 18), stoneCream);
      plinth.position.y = 0.25;
      const shrine = new THREE.Mesh(new THREE.BoxGeometry(10.5, 5.8, 10.5), stoneCream);
      shrine.position.set(0, 3.4, 2.5);
      const shikhara = this.kit.createShikhara({ radius: 3.1, height: 6.8, color: 0xe6d4b2 });
      shikhara.position.set(0, 6.3, 2.5);
      const blendGate = this.kit.createArchedGate({ width: 11.2, height: 6.2, color: 0xf2e9dc, title: 'OLD SHIV MANDIR' });
      blendGate.position.set(0, 0.4, -6.8);
      g.add(plinth, shrine, shikhara, blendGate);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-100, 52.5, 5.4, 5.4, 13.0, 'stone');
    }

    // === 5. GUR MANDI BAZAAR (-70, 22, 70×14×7) — Jaggery Sacks & Spice Shops ===
    {
      const g = new THREE.Group();
      g.name = 'GurMandiBazaar';
      g.position.set(-70, 0, 22);
      const shops = [
        { name: 'Doaba Gur Store', sub: 'Organic Jaggery', bg: '#78350f', aw: '#d97706' },
        { name: 'Kartar Masala', sub: 'Whole Spices', bg: '#991b1b', aw: '#dc2626' },
        { name: 'Punjab Grain Co.', sub: 'Wheat & Dal', bg: '#1e3a5f', aw: '#0284c7' },
        { name: 'Pind Dry Fruits', sub: 'Figs & Almonds', bg: '#451a03', aw: '#b45309' },
        { name: 'Amrit Halwai', sub: 'Pinni & Gajjak', bg: '#831843', aw: '#db2777' },
      ];
      shops.forEach((sh, i) => {
        const sx = -28 + i * 14;
        const body = new THREE.Mesh(new THREE.BoxGeometry(13.2, 6.8, 12.6), i % 2 === 0 ? stoneCream : redBrick);
        body.position.set(sx, 3.4, 0);
        const aw = new THREE.Mesh(
          new THREE.PlaneGeometry(12.0, 2.3),
          new THREE.MeshStandardMaterial({ map: this.kit.getStripedAwningTex(sh.aw, '#fff7e6'), side: THREE.DoubleSide })
        );
        aw.rotation.x = Math.PI * 0.34;
        aw.rotation.y = Math.PI;
        aw.position.set(sx, 3.05, -7.0);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(11.4, 1.45),
          new THREE.MeshStandardMaterial({ map: this.kit.getPaintedSignTex(sh.name, sh.sub, sh.bg) })
        );
        sign.rotation.y = Math.PI;
        sign.position.set(sx, 4.1, -6.38);
        g.add(body, aw, sign);
        // Golden jaggery sacks & bright spice mounds outside
        for (let k = -1; k <= 1; k++) {
          const sack = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.55, 0),
            new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xb47b3c : (k === 0 ? 0xea580c : 0xfacc15), roughness: 0.92 })
          );
          sack.position.set(sx + k * 1.4, 0.52, -6.85);
          g.add(sack);
        }
      });
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-70, 22, 34.8, 6.5, 7.2, 'brick');
    }

    // === 6. SODAL MANDIR (-140, -80, 24×24×12) — Shrine, Small Tank & Fair Banners ===
    {
      const g = new THREE.Group();
      g.name = 'SodalMandir';
      g.position.set(-140, 0, -80);
      const court = new THREE.Mesh(new THREE.BoxGeometry(24, 0.45, 24), stoneCream);
      court.position.y = 0.22;
      const body = new THREE.Mesh(new THREE.BoxGeometry(12.5, 5.8, 10), redBrick);
      body.position.set(0, 3.3, -5.2);
      const shik = this.kit.createShikhara({ radius: 2.8, height: 5.8, color: 0xf59e0b });
      shik.position.set(0, 6.2, -5.2);
      const tank = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 8.0), tealWater);
      tank.rotation.x = -Math.PI / 2;
      tank.position.set(0, 0.48, 8.0);
      g.add(court, body, shik, tank);
      // Fluttering colourful fair banners
      [-9.5, -4.5, 4.5, 9.5].forEach((bx, idx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 6.5, 6), ironMat);
        pole.position.set(bx, 3.25, 10.6);
        const ban = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), idx % 2 === 0 ? phulkariPink : saffronMat);
        ban.position.set(bx + 1.0, 6.0, 10.6);
        g.add(pole, ban);
      });
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-140, -85.2, 6.4, 5.2, 12.0, 'brick');
    }

    // === 7. TALHAN GURUDWARA (70, -50, 28×26×14) — White Dome + Shelves of Toy Aeroplanes ===
    {
      const g = new THREE.Group();
      g.name = 'TalhanGurudwara';
      g.position.set(70, 0, -50);
      const court = new THREE.Mesh(new THREE.BoxGeometry(28, 0.45, 26), whiteMarble);
      court.position.y = 0.22;
      const body = new THREE.Mesh(new THREE.BoxGeometry(16, 7.6, 15), whiteMarble);
      body.position.set(0, 4.2, -3);
      const mainDome = this.kit.createOnionDome({ radius: 4.6, color: 0xf8f5ee });
      mainDome.position.set(0, 8.0, -3);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.9, 8), goldMat);
      finial.position.set(0, 13.4, -3);
      // Tall Nishan Sahib
      const nPole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 14.5, 8), goldMat);
      nPole.position.set(11, 7.4, 9.5);
      const nFlag = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.8, 3), saffronMat);
      nFlag.rotation.z = -Math.PI / 2;
      nFlag.position.set(12.4, 13.5, 9.5);
      g.add(court, body, mainDome, finial, nPole, nFlag);

      // Display shelves gleaming with miniature toy aeroplane offerings!
      [-9.5, 9.5].forEach((sx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 1.4), whiteMarble);
        shelf.position.set(sx, 1.8, 7.6);
        g.add(shelf);
        const planeCols = [0xef4444, 0x0284c7, 0xf59e0b, 0x10b981, 0xec4899];
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 4; c++) {
            const pMat = new THREE.MeshStandardMaterial({ color: planeCols[(r * 4 + c) % planeCols.length], roughness: 0.35 });
            const plane = new THREE.Group();
            plane.position.set(sx - 2.0 + c * 1.32, 1.4 + r * 1.25, 8.35);
            const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.9, 6), pMat);
            fus.rotation.z = Math.PI / 2;
            const wing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.95), pMat);
            plane.add(fus, wing);
            g.add(plane);
          }
        }
      });
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(10.5, 1.4),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('TALHAN GURUDWARA', '#1e3a5f', '#fff7e0', '#facc15', 'Toy Aeroplane Offerings Shrine') })
      );
      sign.position.set(0, 7.2, 4.6);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(70, -53, 8.2, 7.6, 14.0, 'marble');
    }

    // === 8. MODEL TOWN MARKET (45, 20, 60×14×8) — Cafés, Fairy Lights & HAVELI HOST LASSI BENCH ===
    {
      const g = new THREE.Group();
      g.name = 'ModelTownMarket';
      g.position.set(45, 0, 20);
      const shops = [
        { name: 'Doaba Brews', sub: 'Cold Coffee & Pastries', bg: '#1e293b', aw: '#0d9488' },
        { name: 'Phulkari Studio', sub: 'Dupattas & Kurtas', bg: '#831843', aw: '#db2777' },
        { name: 'PIND LASSI BAR', sub: 'Tall Kulhad Mango Lassi', bg: '#9a3412', aw: '#f59e0b', isHost: true },
        { name: 'Chai & Kulcha Co.', sub: 'Amritsari Kulcha', bg: '#7c2d12', aw: '#ea580c' },
        { name: 'Balle Bakery', sub: 'Cakes & Biscuits', bg: '#312e81', aw: '#6366f1' },
      ];
      shops.forEach((sh, i) => {
        const sx = -24 + i * 12;
        const body = new THREE.Mesh(new THREE.BoxGeometry(11.6, 7.6, 12.6), i % 2 === 0 ? stoneCream : new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 }));
        body.position.set(sx, 3.8, 0);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.8), warmWindowMat);
        win.position.set(sx, 5.6, -6.35);
        win.rotation.y = Math.PI;
        const aw = new THREE.Mesh(
          new THREE.PlaneGeometry(10.8, 2.2),
          new THREE.MeshStandardMaterial({ map: this.kit.getStripedAwningTex(sh.aw, '#fff7e6'), side: THREE.DoubleSide })
        );
        aw.rotation.x = Math.PI * 0.34;
        aw.rotation.y = Math.PI;
        aw.position.set(sx, 3.05, -7.0);
        const sBoard = new THREE.Mesh(
          new THREE.PlaneGeometry(10.2, 1.45),
          new THREE.MeshStandardMaterial({ map: this.kit.getPaintedSignTex(sh.name, sh.sub, sh.bg) })
        );
        sBoard.rotation.y = Math.PI;
        sBoard.position.set(sx, 4.1, -6.38);
        g.add(body, win, aw, sBoard);

        if (sh.isHost) {
          const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.2), woodMat);
          counter.position.set(sx, 0.52, -7.05);
          const lassiPot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.9, 12), goldMat);
          lassiPot.position.set(sx - 0.8, 1.45, -7.05);
          g.add(counter, lassiPot);
        }
      });
      // Twinkling fairy light strand across Model Town facade
      for (let fx = -28; fx <= 28; fx += 4) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), this.kit.sharedMats.lampGlobe);
        bulb.position.set(fx, 7.6, -6.5);
        g.add(bulb);
      }
      shadowify(g);
      group.add(g);
      this._addBoxCollider(45, 20, 29.8, 6.4, 8.0, 'stone');

      // Dedicated teak eating bench for Jeetu's chilled mango lassi right beside Haveli Host!
      const lassiBench = this.kit.createTeakBench(2.4);
      lassiBench.position.set(39.4, 0, 11.4);
      lassiBench.rotation.y = Math.PI;
      group.add(lassiBench);
      this.benches.push({
        id: 'jalandhar_lassi_bench',
        label: 'Model Town Lassi Bench',
        x: 39.4,
        y: 0,
        z: 11.4,
        rotY: Math.PI,
        seatY: 0.56,
        shopHint: 'lassi',
      });
    }

    // === 9. SPORTS GOODS MARKET (120, 20, 60×14×7) — Cricket Bats, Balls & Hockey Sticks ===
    {
      const g = new THREE.Group();
      g.name = 'SportsGoodsMarket';
      g.position.set(120, 0, 20);
      const body = new THREE.Mesh(new THREE.BoxGeometry(58, 6.8, 12.6), new THREE.MeshStandardMaterial({ color: 0xe6eef5, roughness: 0.75 }));
      body.position.set(0, 3.4, 0);
      const band = new THREE.Mesh(new THREE.BoxGeometry(58.4, 1.3, 13.0), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.6 }));
      band.position.set(0, 5.4, 0);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(18.0, 2.0),
        new THREE.MeshStandardMaterial({ map: this.kit.getPaintedSignTex('SPORTS GOODS MARKET', 'World-Famous Cricket Bats & Hockey Sticks', '#0c4a6e') })
      );
      sign.rotation.y = Math.PI;
      sign.position.set(0, 5.5, -6.58);
      // Giant decorative cricket bat, red leather ball & hockey stick displays
      const willow = new THREE.MeshStandardMaterial({ color: 0xe6c38d, roughness: 0.65 });
      [-16, 16].forEach((bx) => {
        const batBlade = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 0.25), willow);
        batBlade.position.set(bx, 2.5, -7.2);
        const batHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 8), ironMat);
        batHandle.position.set(bx, 5.4, -7.2);
        g.add(batBlade, batHandle);
      });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 }));
      ball.position.set(0, 1.1, -7.6);
      const hockey = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.5, 0.22), phulkariTeal);
      hockey.position.set(7.5, 2.5, -7.2);
      const hHook = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 0.22), phulkariTeal);
      hHook.position.set(8.0, 0.4, -7.2);
      g.add(body, band, sign, ball, hockey, hHook);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(120, 20, 29.2, 6.5, 7.2, 'stone');
    }

    // === 10. ST. MARY'S CATHEDRAL (45, 50, 22×34×20) — Cross, Pointed Windows & Quiet Garden ===
    {
      const g = new THREE.Group();
      g.name = 'StMarysCathedral';
      g.position.set(45, 0, 50);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 34), lawnMat);
      lawn.position.y = 0.18;
      const nave = new THREE.Mesh(new THREE.BoxGeometry(15, 11.2, 24), whiteMarble);
      nave.position.set(0, 5.8, 2);
      const steeple = new THREE.Mesh(new THREE.ConeGeometry(3.8, 8.8, 4), redBrick);
      steeple.rotation.y = Math.PI / 4;
      steeple.position.set(0, 15.6, -7.5);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.6, 0.32), goldMat);
      crossV.position.set(0, 20.6, -7.5);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.32), goldMat);
      crossH.position.set(0, 21.1, -7.5);
      // Pointed glowing stained-glass windows along sides
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: new THREE.Color(0x60a5fa), emissiveIntensity: 0.45, roughness: 0.2 });
      [-4, 2, 8].forEach((wz) => {
        [-7.6, 7.6].forEach((wx) => {
          const w = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 1.8), glassMat);
          w.position.set(wx, 6.2, wz);
          g.add(w);
        });
      });
      g.add(lawn, nave, steeple, crossV, crossH);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(45, 52, 7.6, 12.2, 19.0, 'marble');
    }

    // === 11. NIKKU PARK (110, 55, 50×40×6) — Rideable Merry-Go-Round, Swings, Slides & Musical Fountain ===
    let nikkuCarousel = null;
    const nikkuJets = [];
    {
      const g = new THREE.Group();
      g.name = 'NikkuPark';
      g.position.set(110, 0, 55);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(50, 0.35, 40), lawnMat);
      lawn.position.y = 0.18;
      g.add(lawn);

      // Rideable Merry-Go-Round (synced to PARK_RIDE camera mode!)
      const mgr = new THREE.Group();
      mgr.position.set(-10, 0.35, -4);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.5, 18), phulkariPink);
      disc.position.y = 0.25;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.2, 10), goldMat);
      pole.position.y = 2.2;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(5.1, 1.8, 12), laneYellow);
      canopy.position.y = 4.5;
      mgr.add(disc, pole, canopy);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), whiteMarble);
        bar.position.set(Math.cos(a) * 3.6, 2.0, Math.sin(a) * 3.6);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 1.2), i % 2 === 0 ? phulkariTeal : saffronMat);
        seat.position.set(Math.cos(a) * 3.6, 1.35, Math.sin(a) * 3.6);
        mgr.add(bar, seat);
      }
      g.add(mgr);
      nikkuCarousel = mgr;

      // Musical Fountain
      const fPool = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.5, 0.85, 22), tealWater);
      fPool.position.set(11, 0.5, 4);
      g.add(fPool);
      const jetMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 });
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2;
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 3.6, 8), jetMat);
        jet.position.set(11 + Math.cos(a) * 3.2, 2.3, 4 + Math.sin(a) * 3.2);
        g.add(jet);
        nikkuJets.push({ mesh: jet, phase: j * 0.7 });
      }
      // Slide & swing frame
      const slide = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 6.2), saffronMat);
      slide.rotation.x = 0.42;
      slide.position.set(10, 2.1, -11);
      g.add(slide);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.8, 1.3),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('NIKKU PARK', '#14532d', '#fef9c3', '#f59e0b', 'Rideable Merry-Go-Round & Musical Fountain') })
      );
      sign.rotation.y = Math.PI;
      sign.position.set(0, 4.2, -19.2);
      g.add(sign);
      shadowify(g);
      group.add(g);
    }

    // === 12. JALANDHAR CITY STATION (-150, 30, 60×22×9) — Arrival & Departure to Eastwood ===
    {
      const sp = city.stationPos || { x: -150, z: 30 };
      const sx = sp.x;
      const sz = sp.z;
      const st = new THREE.Group();
      st.name = 'JalandharCityStation';

      const trackZ = sz - 8.5;
      const ballast = new THREE.Mesh(new THREE.BoxGeometry(128, 0.2, 5.2), new THREE.MeshStandardMaterial({ color: 0x57524c, roughness: 0.96 }));
      ballast.position.set(sx - 24, 0.08, trackZ);
      const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.35, metalness: 0.8 });
      [-0.85, 0.85].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(128, 0.14, 0.14), railMat);
        rail.position.set(sx - 24, 0.22, trackZ + rz);
        st.add(rail);
      });
      st.add(ballast);

      const plat = new THREE.Mesh(new THREE.BoxGeometry(58, 0.88, 12.6), concreteMat);
      plat.position.set(sx, 0.44, sz);
      plat.receiveShadow = true;
      const yellowLine = new THREE.Mesh(new THREE.BoxGeometry(58, 0.04, 0.45), laneYellow);
      yellowLine.position.set(sx, 0.89, sz - 5.9);
      st.add(plat, yellowLine);

      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(46, 0.28, 9.6),
        new THREE.MeshStandardMaterial({ map: this.textures.corrugatedRoof('#3a536d', [12, 2]), roughness: 0.45, metalness: 0.45 })
      );
      canopy.position.set(sx, 9.1, sz - 0.8);
      st.add(canopy);
      for (let px = sx - 20; px <= sx + 20; px += 10) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8.3, 8), ironMat);
        col.position.set(px, 4.95, sz - 3.6);
        st.add(col);
      }

      const officeX = sx - 4.0;
      const officeZ = sz + 5.8;
      const office = new THREE.Mesh(new THREE.BoxGeometry(14.5, 8.8, 5.4), redBrick);
      office.position.set(officeX, 5.2, officeZ);
      const officeTrim = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.5, 5.8), stoneCream);
      officeTrim.position.set(officeX, 9.7, officeZ);
      const winLedge = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.2, 0.65), concreteMat);
      winLedge.position.set(sx - 1.6, 1.95, officeZ - 2.95);
      const clerk = new THREE.Group();
      clerk.position.set(sx - 1.6, 2.02, officeZ - 2.75);
      const cTorso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.26), stoneCream);
      cTorso.position.y = 0.32;
      const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc9926c }));
      cHead.position.y = 0.82;
      clerk.add(cTorso, cHead);
      const jnSign = new THREE.Mesh(
        new THREE.PlaneGeometry(12.2, 1.85),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('JALANDHAR CITY', '#991b1b', '#fff4d6', '#facc15', 'BDAY EXP → Eastwood Village') })
      );
      jnSign.rotation.y = Math.PI;
      jnSign.position.set(officeX, 7.9, officeZ - 2.76);
      const jnSignF = jnSign.clone();
      jnSignF.rotation.y = 0;
      jnSignF.position.set(officeX, 7.9, officeZ + 2.76);
      st.add(office, officeTrim, winLedge, clerk, jnSign, jnSignF);

      shadowify(st);
      group.add(st);
      this._addBoxCollider(officeX, officeZ, 7.3, 2.8, 9.6, 'brick');
    }

    // === 13. WONDERLAND PARK (-120, 135, 80×60×20) — Coaster, Wave Pool, Haunted House & Rain Dance ===
    let coasterCar = null;
    const waveStripes = [];
    const rainTiles = [];
    {
      const g = new THREE.Group();
      g.name = 'WonderlandPark';
      g.position.set(-120, 0, 135);
      const base = new THREE.Mesh(new THREE.BoxGeometry(80, 0.4, 60), lawnMat);
      base.position.y = 0.2;
      g.add(base);

      // Animated Roller Coaster elevated circular/oval loop + moving train car
      const trackRing = new THREE.Mesh(new THREE.TorusGeometry(14.5, 0.48, 8, 36), new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35, metalness: 0.5 }));
      trackRing.rotation.x = Math.PI / 2;
      trackRing.position.set(-18, 12.0, -8);
      g.add(trackRing);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 12.0, 8), whiteMarble);
        sup.position.set(-18 + Math.cos(a) * 14.5, 6.0, -8 + Math.sin(a) * 14.5);
        g.add(sup);
      }
      coasterCar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 4.2), laneYellow);
      coasterCar.position.set(-3.5, 12.9, -8);
      g.add(coasterCar);

      // Wave Pool (SE quadrant of Wonderland matching waterZone (-102, 147))
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(27, 17), tealWater);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(18, 0.48, 12);
      g.add(pool);
      for (let i = 0; i < 4; i++) {
        const crest = new THREE.Mesh(new THREE.BoxGeometry(24, 0.14, 0.9), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 }));
        crest.position.set(18, 0.58, 5 + i * 4.5);
        g.add(crest);
        waveStripes.push({ mesh: crest, idx: i });
      }

      // Haunted House (spooky dark slate & glowing arched door)
      const hh = new THREE.Mesh(new THREE.BoxGeometry(15, 10.5, 13), new THREE.MeshStandardMaterial({ color: 0x312e47, roughness: 0.88 }));
      hh.position.set(20, 5.5, -13);
      const hhRoof = new THREE.Mesh(new THREE.ConeGeometry(11, 5.5, 4), ironMat);
      hhRoof.rotation.y = Math.PI / 4;
      hhRoof.position.set(20, 13.4, -13);
      g.add(hh, hhRoof);

      // Rain-Dance glowing tiled floor
      const tileCols = [0xec4899, 0x38bdf8, 0xfacc15, 0x22c55e];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const mat = new THREE.MeshStandardMaterial({ color: tileCols[(r + c) % 4], emissive: new THREE.Color(tileCols[(r + c) % 4]), emissiveIntensity: 0.35 });
          const tile = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 3.2), mat);
          tile.position.set(-22 + c * 3.4, 0.52, 12 + r * 3.4);
          g.add(tile);
          rainTiles.push({ mat, phase: r * 0.7 + c * 0.5 });
        }
      }
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(14.0, 2.0),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('WONDERLAND PARK', '#831843', '#fef3c7', '#f472b6', 'Coaster · Wave Pool · Rain Dance') })
      );
      sign.rotation.y = Math.PI;
      sign.position.set(0, 6.5, -29.2);
      g.add(sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-100, 122, 7.6, 6.6, 15.0, 'stone');
    }

    // === 14. JANG-E-AZADI MEMORIAL (-150, -155, 60×60×45) — Petal Domes + 45 m Minar + Kartarpur Sign ===
    {
      const g = new THREE.Group();
      g.name = 'JangEAzadiMemorial';
      g.position.set(-150, 0, -155);
      const court = new THREE.Mesh(new THREE.BoxGeometry(60, 0.65, 60), whiteMarble);
      court.position.y = 0.32;
      g.add(court);
      // Iconic 45 m Martyrs' Minar
      const minar = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 4.4, 44.0, 16), whiteMarble);
      minar.position.set(0, 22.4, 0);
      const minarTip = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.2, 12), goldMat);
      minarTip.position.set(0, 45.2, 0);
      g.add(minar, minarTip);
      // Ring of petal-shaped domes
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(5.6, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), whiteMarble);
        petal.scale.set(0.85, 1.35, 0.85);
        petal.position.set(Math.cos(a) * 14.5, 4.2, Math.sin(a) * 14.5);
        g.add(petal);
      }
      const kartarpurSign = new THREE.Mesh(
        new THREE.PlaneGeometry(16.5, 2.4),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('JANG-E-AZADI MEMORIAL', '#1e293b', '#fef3c7', '#d4a437', 'Real life location: Kartarpur') })
      );
      kartarpurSign.position.set(0, 4.8, 28.5);
      g.add(kartarpurSign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(-150, -155, 4.6, 4.6, 45.0, 'marble');
    }

    // === 15. SCIENCE CITY (125, -130, 80×60×18) — Dome Space Theatre + Dinosaurs + Kapurthala Road Sign ===
    {
      const g = new THREE.Group();
      g.name = 'ScienceCity';
      g.position.set(125, 0, -130);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(80, 0.4, 60), lawnMat);
      lawn.position.y = 0.2;
      // Silver Space-Theatre Dome
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(13.5, 20, 14),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.78 })
      );
      dome.position.set(-14, 7.5, -4);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.7, 8, 32), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }));
      ring.rotation.x = Math.PI * 0.42;
      ring.position.set(-14, 8.2, -4);
      g.add(lawn, dome, ring);

      // Sculpted Dinosaur Park silhouettes
      const dinoMat = new THREE.MeshStandardMaterial({ color: 0x3f7d43, roughness: 0.75 });
      const dino = new THREE.Group();
      dino.position.set(18, 0.4, 4);
      const dBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 7.5), dinoMat);
      dBody.position.y = 4.2;
      const dNeck = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.2, 1.8), dinoMat);
      dNeck.rotation.x = 0.28;
      dNeck.position.set(0, 8.6, 4.6);
      const dHead = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.6, 3.2), dinoMat);
      dHead.position.set(0, 12.6, 6.2);
      const dTail = new THREE.Mesh(new THREE.ConeGeometry(1.6, 7.5, 6), dinoMat);
      dTail.rotation.x = -Math.PI * 0.56;
      dTail.position.set(0, 3.4, -6.5);
      dino.add(dBody, dNeck, dHead, dTail);
      g.add(dino);

      const kapSign = new THREE.Mesh(
        new THREE.PlaneGeometry(16.5, 2.4),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('SCIENCE CITY', '#0c4a6e', '#f0f9ff', '#38bdf8', 'Real life location: Kapurthala Road') })
      );
      kapSign.position.set(0, 5.2, 28.5);
      g.add(kapSign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(111, -134, 13.0, 13.0, 18.0, 'metal');
    }

    // === 16. DESH BHAGAT YADGAR HALL (60, 135, 36×24×11) — Memorial Hall w/ Wide Front Stair ===
    {
      const g = new THREE.Group();
      g.name = 'DeshBhagatHall';
      g.position.set(60, 0, 135);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 1.6, 24), stoneCream);
      plinth.position.y = 0.8;
      const body = new THREE.Mesh(new THREE.BoxGeometry(30, 8.4, 16), redBrick);
      body.position.set(0, 5.8, 2);
      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(31.5, 0.9, 17.5), stoneCream);
      roofTrim.position.set(0, 10.3, 2);
      // Wide grand front staircase facing north toward GT Road
      for (let s = 0; s < 4; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 1.6), stoneCream);
        step.position.set(0, 0.2 + s * 0.4, -10.8 + s * 1.4);
        g.add(step);
      }
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(14.0, 1.8),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('DESH BHAGAT YADGAR HALL', '#7c2d12', '#fff7e0', '#d4a437', 'Freedom Memorial Hall') })
      );
      sign.rotation.y = Math.PI;
      sign.position.set(0, 8.2, -6.2);
      g.add(plinth, body, roofTrim, sign);
      shadowify(g);
      group.add(g);
      this._addBoxCollider(60, 137, 15.2, 8.2, 11.0, 'brick');
    }

    // Punjabi tractors parked brightly beside markets
    const tr1 = makeTractor(0xdc2626);
    tr1.position.set(-22, 0, 12.2);
    tr1.rotation.y = Math.PI / 2;
    const tr2 = makeTractor(0x16a34a);
    tr2.position.set(164, 0, 12.2);
    tr2.rotation.y = -Math.PI / 2;
    group.add(tr1, tr2);

    // Instanced houses, trees & street lamps
    this.kit.addInstancedHouses(group, city.outerHouses || []);
    this.kit.addInstancedTrees(group, city.trees || []);

    const roadLamps = [];
    for (let x = -180; x <= 180; x += 28) {
      if (Math.abs(x) < 12) continue;
      roadLamps.push({ x, z: -8.2 });
      roadLamps.push({ x, z: 8.2 });
    }
    for (let z = -170; z <= 170; z += 28) {
      if (Math.abs(z) < 12) continue;
      roadLamps.push({ x: -6.4, z });
      roadLamps.push({ x: 6.4, z });
    }
    this.kit.addInstancedLamps(group, roadLamps);

    this.jalandharAnim = { coasterCar, waveStripes, rainTiles, nikkuCarousel, nikkuJets };
    this._buildGardenButterflies(group, city);
    this._buildCourtyardSparrows(group);

    scene.add(group);
    return {
      group,
      sun,
      animatedProps: this.animatedProps,
      colliders: this.colliders,
      waterColliders: this.waterColliders,
      benches: this.benches,
      sarovarCenter: this.sarovarCenter,
    };
  }

  /**
   * Builds the 280 × 280 m European-inspired Eastwood Village open-air high street
   * (x, z ∈ [-140, 140]) along the Jalandhar–Phagwara highway (z = 100, 16 m wide),
   * featuring a car-free promenade (x = 0, 18 m wide, z = 70..-60), all 10 landmarks,
   * rideable Play Zone Toy Train, Celebration Lawn Birthday Gazebo at (0, -100),
   * and animated Rangla Punjab Haveli heritage village + golden mustard fields next door.
   */
  _buildEastwoodHighStreet(city, scene, group, preset) {
    const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiInt * 1.15);
    const sun = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity * 1.15);
    sun.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 360;
    sun.shadow.camera.left = -155;
    sun.shadow.camera.right = 155;
    sun.shadow.camera.top = 155;
    sun.shadow.camera.bottom = -155;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    const rim = new THREE.DirectionalLight(0xa3c2e6, 0.55);
    rim.position.set(-110, 48, -95);
    group.add(hemi, sun, rim);
    this._cityLights = { hemi, sun, rim, baseHemi: hemi.intensity, baseSun: sun.intensity, baseRim: rim.intensity };

    const shadowify = (obj) => {
      obj.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
    };

    // Core shared PBR materials (verified ProceduralTextures & TownshipKit methods only)
    const whiteMarble = this.kit.sharedMats.marble;
    const goldMat = this.kit.sharedMats.brass;
    const ironMat = this.kit.sharedMats.iron;
    const warmWindowMat = this.kit.sharedMats.glassNightWarm;
    const coolWindowMat = this.kit.sharedMats.glassNight;
    const lawnMat = new THREE.MeshStandardMaterial({
      map: this.textures.grassField('#3d6a3e', [26, 26]),
      roughness: 0.94,
    });
    const highStreetMat = new THREE.MeshStandardMaterial({
      map: this.textures.cobblestone('#cfc2ae', '#7d7160', [8, 42]),
      bumpMap: this.textures.cobblestoneBump([8, 42]),
      bumpScale: 0.025,
      roughness: 0.78,
    });
    const plazaMat = new THREE.MeshStandardMaterial({
      map: this.textures.cobblestone('#d9cdba', '#8a7e6e', [10, 10]),
      roughness: 0.76,
    });
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphalt([24, 3], '#32353d'),
      roughness: 0.92,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#d6cbb8'),
      roughness: 0.8,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      map: this.textures.woodGrain('#6a4428'),
      roughness: 0.82,
    });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f5e32, roughness: 0.9 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf4f0e4 });
    const tileRoof = new THREE.MeshStandardMaterial({ color: 0x6f392c, roughness: 0.76 });

    // Ground base plane (340 × 340 m)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), lawnMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    // === HIGHWAY (z = 100, 16 m wide, east-west Jalandhar–Phagwara Highway) ===
    const hw = new THREE.Mesh(new THREE.PlaneGeometry(320, 16), roadMat);
    hw.rotation.x = -Math.PI / 2;
    hw.position.set(0, 0.03, 100);
    hw.receiveShadow = true;
    group.add(hw);
    for (const cz of [91.4, 108.6]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(320, 0.24, 1.2), curbMat);
      curb.position.set(0, 0.12, cz);
      group.add(curb);
    }
    for (let x = -140; x <= 140; x += 14) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 0.36), whiteLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.045, 100);
      group.add(dash);
    }
    // Pedestrian crosswalk & arrival apron linking highway to Entrance Arch
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), plazaMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, 0.04, 80);
    apron.receiveShadow = true;
    group.add(apron);

    // Highway directional signboards
    for (const [sx, title, sub] of [
      [-32, '← JALANDHAR 12 KM', 'GT Road · Highway'],
      [34, 'PHAGWARA 9 KM →', 'Eastwood Village Exit'],
    ]) {
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.8, 8), ironMat);
      p1.position.set(sx, 2.4, 90.2);
      const sb = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 2.0, 0.24),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard(title, '#1b4332', '#fff7e6', '#d4a437', sub) })
      );
      sb.position.set(sx, 4.6, 90.2);
      group.add(p1, sb);
    }

    // === CAR-FREE HIGH STREET (x = 0, 18 m wide, z = 70..-60) + Plaza & Celebration Walkway ===
    const hs = new THREE.Mesh(new THREE.PlaneGeometry(18, 150), highStreetMat);
    hs.rotation.x = -Math.PI / 2;
    hs.position.set(0, 0.05, 0);
    hs.receiveShadow = true;
    group.add(hs);

    // Cross pedestrian walkways to Play Zone (-70, 0), Cinema (65, 25), Food Court (60, -30) & Haveli (95, -90)
    const westPath = new THREE.Mesh(new THREE.PlaneGeometry(34, 9), plazaMat);
    westPath.rotation.x = -Math.PI / 2;
    westPath.position.set(-28, 0.04, 0);
    const eastCinemaPath = new THREE.Mesh(new THREE.PlaneGeometry(34, 8), plazaMat);
    eastCinemaPath.rotation.x = -Math.PI / 2;
    eastCinemaPath.position.set(32, 0.04, 25);
    const eastFoodPath = new THREE.Mesh(new THREE.PlaneGeometry(34, 8), plazaMat);
    eastFoodPath.rotation.x = -Math.PI / 2;
    eastFoodPath.position.set(32, 0.04, -30);
    const haveliPath = new THREE.Mesh(new THREE.PlaneGeometry(46, 8), plazaMat);
    haveliPath.rotation.x = -Math.PI / 2;
    haveliPath.position.set(56, 0.04, -74);
    const lawnWalk = new THREE.Mesh(new THREE.PlaneGeometry(18, 28), plazaMat);
    lawnWalk.rotation.x = -Math.PI / 2;
    lawnWalk.position.set(0, 0.045, -72);
    group.add(westPath, eastCinemaPath, eastFoodPath, haveliPath, lawnWalk);

    // Overhead high-street fairy-light festoon spans
    for (let z = 62; z >= -52; z -= 14) {
      for (const side of [-8.8, 8.8]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8), ironMat);
        post.position.set(side, 3.1, z);
        group.add(post);
      }
      const wirePts = [];
      for (let i = 0; i <= 10; i++) {
        const f = i / 10;
        const x = -8.8 + f * 17.6;
        const y = 6.05 - Math.sin(f * Math.PI) * 1.15;
        wirePts.push(new THREE.Vector3(x, y, z));
        if (i > 0 && i < 10) {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bulbMat);
          bulb.position.set(x, y - 0.12, z);
          group.add(bulb);
        }
      }
      const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePts);
      group.add(new THREE.Line(wireGeo, new THREE.LineBasicMaterial({ color: 0x2c3038 })));
    }

    // === 1. ENTRANCE ARCH (0, 75, 26×4×10) ===
    {
      const g = new THREE.Group();
      g.name = 'EastwoodEntranceArch';
      g.position.set(0, 0, 75);
      const arch = this.kit.createArchedGate({ width: 22, height: 10.2, color: 0xf4ead8, title: 'EASTWOOD VILLAGE' });
      g.add(arch);
      // Flanking European wing piers
      for (const side of [-11.5, 11.5]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.4, 3.8), curbMat);
        pier.position.set(side, 3.2, 0);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.6, 4.4), whiteMarble);
        cap.position.set(side, 6.5, 0);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), this.kit.sharedMats.lampGlobe);
        orb.position.set(side, 7.25, 0);
        g.add(pier, cap, orb);
        this._addBoxCollider(side, 75, 1.8, 2.0, 6.8, 'stone');
      }
      // Festoon bulb rim along lintel
      for (let bx = -9.5; bx <= 9.5; bx += 1.9) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 6), bulbMat);
        b.position.set(bx, 9.55, 1.35);
        const bBack = b.clone();
        bBack.position.z = -1.35;
        g.add(b, bBack);
      }
      const archLight = new THREE.PointLight(0xffdca0, 4.6, 30, 2);
      archLight.position.set(0, 7.6, 2.5);
      g.add(archLight);
      shadowify(g);
      group.add(g);
    }

    // === 2. PARKING (-70, 70, 80×30×2) ===
    {
      const g = new THREE.Group();
      g.name = 'EastwoodParking';
      g.position.set(-70, 0, 70);
      const lot = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), roadMat);
      lot.rotation.x = -Math.PI / 2;
      lot.position.y = 0.04;
      lot.receiveShadow = true;
      g.add(lot);
      // Low perimeter curbs
      for (const [cx, cz, cw, cd] of [
        [0, -15, 80, 0.7],
        [-40, 0, 0.7, 30],
        [40, 0, 0.7, 30],
      ]) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.35, cd), curbMat);
        c.position.set(cx, 0.175, cz);
        g.add(c);
      }
      // White marked bays (2 rows)
      for (let bx = -32; bx <= 32; bx += 6.4) {
        for (const bz of [-8.5, 8.5]) {
          const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 9.5), whiteLineMat);
          ln.rotation.x = -Math.PI / 2;
          ln.position.set(bx, 0.055, bz);
          g.add(ln);
        }
      }
      // Stylized parked cars
      const carCols = [0xc94a3d, 0x2f5d8a, 0xe8e2d5, 0x3b6e5c, 0xd49c3a, 0x4b5563];
      const carSpots = [
        [-28.8, -8.5, 0], [-16.0, -8.5, 0], [3.2, -8.5, 0],
        [-22.4, 8.5, Math.PI], [9.6, 8.5, Math.PI], [22.4, 8.5, Math.PI],
      ];
      carSpots.forEach(([cx, cz, ry], idx) => {
        const car = new THREE.Group();
        car.position.set(cx, 0, cz);
        car.rotation.y = ry;
        const bodyMat = new THREE.MeshStandardMaterial({ color: carCols[idx % carCols.length], roughness: 0.38, metalness: 0.35 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 4.4), bodyMat);
        body.position.y = 0.72;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 2.3), coolWindowMat);
        cabin.position.set(0, 1.4, -0.2);
        const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff5c0 });
        for (const sx of [-0.72, 0.72]) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.12), hlMat);
          hl.position.set(sx, 0.78, 2.22);
          car.add(hl);
          for (const sz of [-1.4, 1.4]) {
            const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10), ironMat);
            wh.rotation.z = Math.PI / 2;
            wh.position.set(sx > 0 ? 1.05 : -1.05, 0.38, sz);
            car.add(wh);
          }
        }
        car.add(body, cabin);
        g.add(car);
        this._addBoxCollider(-70 + cx, 70 + cz, 1.25, 2.35, 1.8, 'car');
      });
      // Warm bollard lamps along parking spine
      for (let lx = -30; lx <= 30; lx += 15) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.4, 8), ironMat);
        pole.position.set(lx, 2.2, 0);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), this.kit.sharedMats.lampGlobe);
        globe.position.set(lx, 4.55, 0);
        g.add(pole, globe);
      }
      shadowify(g);
      group.add(g);
    }

    // Helper for European two-floor shop rows (West & East)
    const buildShopRow = (name, xPos, facingSign, palette, shops, benchZ) => {
      const g = new THREE.Group();
      g.name = name;
      g.position.set(xPos, 0, 0);
      const segD = 22;
      shops.forEach((sh, idx) => {
        const zC = -44 + idx * segD;
        const wallMat = new THREE.MeshStandardMaterial({ color: palette[idx % palette.length], roughness: 0.78 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.65 });
        const shutterMat = new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x3b5f4f : 0x455a75, roughness: 0.72 });
        const boxH = 9.2 + (idx % 2) * 0.8;

        const block = new THREE.Mesh(new THREE.BoxGeometry(15.2, boxH, segD - 0.6), wallMat);
        block.position.set(0, boxH / 2, zC);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.65, segD - 0.2), trimMat);
        cornice.position.set(0, boxH + 0.25, zC);
        const mansard = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.35, segD - 1.2), tileRoof);
        mansard.position.set(0, boxH + 1.15, zC);
        g.add(block, cornice, mansard);

        const faceX = facingSign * 7.62;
        // Ground-floor arched storefront glazing & striped awning
        const gfWin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 14.5), warmWindowMat);
        gfWin.position.set(faceX, 1.9, zC);
        const awTex = this.kit.getStripedAwningTex(sh.awnA, sh.awnB);
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.16, 15.2),
          new THREE.MeshStandardMaterial({ map: awTex, roughness: 0.82 })
        );
        awning.position.set(facingSign * 8.75, 3.75, zC);
        awning.rotation.z = -facingSign * 0.28;
        g.add(gfWin, awning);

        // Fascia shop signboard
        const signTex = this.kit.getPaintedSignTex(sh.title, sh.signBg, '#fff6e0');
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 1.5), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 }));
        sign.position.set(facingSign * 7.72, 4.75, zC);
        sign.rotation.y = facingSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        g.add(sign);

        // Upper-floor shuttered windows & flower boxes
        for (const wz of [zC - 5.5, zC, zC + 5.5]) {
          const uw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 1.75), warmWindowMat);
          uw.position.set(faceX, 7.05, wz);
          const shL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.25, 0.55), shutterMat);
          shL.position.set(faceX + facingSign * 0.04, 7.05, wz - 1.18);
          const shR = shL.clone();
          shR.position.z = wz + 1.18;
          const fBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 2.1), woodMat);
          fBox.position.set(faceX + facingSign * 0.3, 5.8, wz);
          const blooms = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.35, 1.85),
            new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xe0607e : 0xf4b942, roughness: 0.8 })
          );
          blooms.position.set(faceX + facingSign * 0.3, 6.12, wz);
          g.add(uw, shL, shR, fBox, blooms);
        }

        // Outdoor café tables along East Shop Row
        if (facingSign < 0) {
          for (const tz of [zC - 5.0, zC + 5.0]) {
            const tbl = new THREE.Group();
            tbl.position.set(facingSign * 10.6, 0, tz);
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 14), whiteMarble);
            top.position.y = 0.85;
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.82, 8), ironMat);
            stem.position.y = 0.42;
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), woodMat);
            pole.position.y = 1.9;
            const umb = new THREE.Mesh(
              new THREE.ConeGeometry(1.55, 0.55, 8),
              new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xa33245 : 0x2b5f52, roughness: 0.8 })
            );
            umb.position.y = 2.95;
            tbl.add(top, stem, pole, umb);
            g.add(tbl);
          }
        }
      });

      this._addBoxCollider(xPos, 0, 8.0, 55.0, 10.0, 'building');
      shadowify(g);
      group.add(g);

      // Dedicated teak eating bench for the café gift NPC on this row
      const bench = this.kit.createTeakBench();
      bench.position.set(xPos + facingSign * 10.6, 0, benchZ);
      bench.rotation.y = facingSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(bench);
      this.benches.push({
        id: name === 'WestShopRow' ? 'ew_west_bench' : 'ew_east_bench',
        x: xPos + facingSign * 10.6,
        z: benchZ,
        rotY: bench.rotation.y,
        label: name === 'WestShopRow' ? 'Gully Brew Terrace Bench' : 'Artisan Bakery Terrace Bench',
      });
    };

    // === 3. WEST SHOP ROW (-22, 0, 16×110×10) ===
    buildShopRow(
      'WestShopRow',
      -22,
      1,
      [0xebd8be, 0xd9a082, 0xc3d1c0, 0xd8c3c6, 0xe2cfa8],
      [
        { title: 'VELVET ATELIER', signBg: '#2e3848', awnA: '#8b2f3f', awnB: '#f7f0e2' },
        { title: 'LANTERN BOOKS', signBg: '#233b32', awnA: '#2c5545', awnB: '#f4ecd8' },
        { title: 'BRIAR PERFUMES', signBg: '#4c2c3f', awnA: '#6c3b55', awnB: '#f9e5ed' },
        { title: 'GULLY BREW HOUSE', signBg: '#1c2b3a', awnA: '#1f4e5f', awnB: '#f5ecd9' },
        { title: 'MARIGOLD FLORIST', signBg: '#4a3321', awnA: '#b56c28', awnB: '#fff6e0' },
      ],
      12.6
    );

    // === 4. EAST SHOP ROW (22, 0, 16×110×10) ===
    buildShopRow(
      'EastShopRow',
      22,
      -1,
      [0xf0dfb0, 0xe5c4c0, 0xbed2d1, 0xefe9db, 0xe3ba88],
      [
        { title: 'COPPER ROASTERY', signBg: '#3e2723', awnA: '#7a4424', awnB: '#faedd8' },
        { title: 'ARTISAN BAKERY', signBg: '#6b2232', awnA: '#9f2c42', awnB: '#fff4e6' },
        { title: 'SOLSTICE GELATO', signBg: '#1f4b5e', awnA: '#2b7a91', awnB: '#eff9fc' },
        { title: 'AMBER BOUTIQUE', signBg: '#3d3328', awnA: '#8a6933', awnB: '#fbf3e0' },
        { title: 'NOCTURNE STUDIO', signBg: '#25263a', awnA: '#3d405b', awnB: '#eef0f7' },
      ],
      -19.4
    );

    // === 5. PLAZA FOUNTAIN (0, -10, 10×10×4) — Colour-Shifting Photo Spot ===
    let fountainLight = null;
    let fountainWaterMat = null;
    const fountainJets = [];
    {
      const g = new THREE.Group();
      g.name = 'PlazaFountain';
      g.position.set(0, 0, -10);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.85, 16), whiteMarble);
      rim.position.y = 0.42;
      fountainWaterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        roughness: 0.14,
        metalness: 0.25,
        transparent: true,
        opacity: 0.9,
      });
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.18, 16), fountainWaterMat);
      pool.position.y = 0.8;
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 1.6, 12), whiteMarble);
      tier1.position.y = 1.25;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.85, 0.55, 14), whiteMarble);
      bowl.position.y = 2.05;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.55, 1.6, 10), goldMat);
      spire.position.y = 2.95;
      g.add(rim, pool, tier1, bowl, spire);
      const jetMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 1.9, 6), jetMat);
        jet.position.set(Math.cos(a) * 1.9, 1.75, Math.sin(a) * 1.9);
        jet.rotation.z = Math.cos(a) * 0.22;
        jet.rotation.x = -Math.sin(a) * 0.22;
        g.add(jet);
        fountainJets.push({ mesh: jet, phase: i * 1.05 });
      }
      fountainLight = new THREE.PointLight(0x38bdf8, 5.2, 22, 2);
      fountainLight.position.set(0, 2.8, 0);
      g.add(fountainLight);
      shadowify(g);
      group.add(g);

      // 4 teak benches around the Plaza Fountain photo spot
      for (let i = 0; i < 4; i++) {
        const a = i * (Math.PI / 2) + Math.PI / 4;
        const bx = Math.cos(a) * 6.5;
        const bz = -10 + Math.sin(a) * 6.5;
        const b = this.kit.createTeakBench();
        b.position.set(bx, 0, bz);
        b.rotation.y = Math.atan2(-bx, -10 - bz);
        group.add(b);
        this.benches.push({
          id: `ew_fountain_bench_${i}`,
          x: bx,
          z: bz,
          rotY: b.rotation.y,
          label: 'Plaza Fountain Bench',
        });
      }
    }

    // === 6. FOOD COURT (60, -30, 40×30×8) ===
    {
      const g = new THREE.Group();
      g.name = 'EastwoodFoodCourt';
      g.position.set(60, 0, -30);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(40, 0.25, 30), plazaMat);
      deck.position.y = 0.125;
      deck.receiveShadow = true;
      g.add(deck);
      // Warm overhead timber pergola frame
      for (const px of [-18, -6, 6, 18]) {
        for (const pz of [-13, 13]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 0.45), woodMat);
          post.position.set(px, 2.7, pz);
          g.add(post);
        }
      }
      for (let bz = -12; bz <= 12; bz += 3) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(38, 0.22, 0.24), woodMat);
        beam.position.set(0, 5.45, bz);
        g.add(beam);
      }
      // 4 Original Food Court Counters along the north & east back wall
      const counters = [
        { x: -12, z: -11, title: 'TANDOOR CRAFT', bg: '#7c2d12', col: 0xd97706 },
        { x: 0, z: -11, title: 'WAFFLE TERRACE', bg: '#831843', col: 0xf472b6 },
        { x: 12, z: -11, title: 'FIZZ BAR', bg: '#1e3a5f', col: 0x38bdf8 },
        { x: 14, z: 3, title: 'BANYAN LEAF ROASTERS', bg: '#3c2a4d', col: 0xb07d62, rotY: -Math.PI / 2 },
      ];
      counters.forEach((c) => {
        const stall = new THREE.Group();
        stall.position.set(c.x, 0.25, c.z);
        if (c.rotY) stall.rotation.y = c.rotY;
        const body = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.8, 4.2), new THREE.MeshStandardMaterial({ color: c.col, roughness: 0.72 }));
        body.position.y = 1.9;
        const win = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.5, 0.16), warmWindowMat);
        win.position.set(0, 1.9, 2.12);
        const sBoard = new THREE.Mesh(
          new THREE.PlaneGeometry(8.4, 1.25),
          new THREE.MeshStandardMaterial({ map: this.kit.getPaintedSignTex(c.title, c.bg, '#fff8e7') })
        );
        sBoard.position.set(0, 3.35, 2.18);
        stall.add(body, win, sBoard);
        g.add(stall);
      });
      this._addBoxCollider(60, -41, 18.0, 2.6, 5.2, 'stall');
      this._addBoxCollider(74, -27, 2.6, 5.2, 5.2, 'stall');

      // Open-air picnic dining tables
      for (const [tx, tz] of [[-10, 2], [0, 2], [-10, 9], [0, 9]]) {
        const tTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.8), woodMat);
        tTop.position.set(tx, 1.02, tz);
        const tBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 0.9), ironMat);
        tBase.position.set(tx, 0.6, tz);
        g.add(tTop, tBase);
      }
      const fcLight = new THREE.PointLight(0xffdca0, 4.5, 34, 2);
      fcLight.position.set(0, 5.0, 0);
      g.add(fcLight);
      shadowify(g);
      group.add(g);
    }

    // === 7. CINEMA (65, 25, 44×36×14) — Animated Marquee & Original Posters ===
    const cinemaBulbs = [];
    {
      const g = new THREE.Group();
      g.name = 'EastwoodCinema';
      g.position.set(65, 0, 25);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x26293c, roughness: 0.65 });
      const goldTrim = goldMat;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(40, 12.2, 32), bodyMat);
      hall.position.y = 6.1;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(18, 4.2, 3.6), bodyMat);
      crown.position.set(-19.5, 11.8, 0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(41.2, 0.7, 33.2), goldTrim);
      trim.position.y = 12.3;
      g.add(hall, crown, trim);

      // Rooftop marquee sign facing West toward the High Street
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 2.8, 16.5),
        new THREE.MeshStandardMaterial({
          map: this.textures.signBoard('EASTWOOD CINEMA', '#7f1d1d', '#fff4d2', '#facc15', 'Evening Premiere Shows'),
        })
      );
      sign.position.set(-20.4, 10.6, 0);
      g.add(sign);

      // Projecting marquee canopy with animated chasing bulbs
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.75, 22), new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 }));
      canopy.position.set(-22.2, 5.2, 0);
      g.add(canopy);
      for (let i = 0; i < 14; i++) {
        const bz = -9.8 + (i / 13) * 19.6;
        const bm = new THREE.MeshBasicMaterial({ color: 0xffe49e });
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), bm);
        b.position.set(-24.8, 5.2, bz);
        g.add(b);
        cinemaBulbs.push({ mat: bm, phase: i * 0.65 });
      }

      // 4 Framed Original Movie Posters
      const posters = [
        { title: 'STARLIGHT', sub: 'EXPRESS', bg: '#1e1b4b', fg: '#fde047' },
        { title: 'MONSOON', sub: 'DREAMS', bg: '#134e4a', fg: '#99f6e4' },
        { title: 'GOLDEN', sub: 'COURTYARD', bg: '#78350f', fg: '#fef3c7' },
        { title: 'MIDNIGHT', sub: 'CHAI CLUB', bg: '#4c1d95', fg: '#f5d0fe' },
      ];
      posters.forEach((p, idx) => {
        const pz = -11.5 + idx * 7.6;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.1, 2.9), goldTrim);
        frame.position.set(-20.1, 2.7, pz);
        const art = new THREE.Mesh(
          new THREE.PlaneGeometry(2.55, 3.65),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard(p.title, p.bg, p.fg, p.fg, p.sub),
            emissive: 0x2a241b,
            emissiveIntensity: 0.45,
          })
        );
        art.position.set(-20.32, 2.7, pz);
        art.rotation.y = -Math.PI / 2;
        g.add(frame, art);
      });
      const cinLight = new THREE.PointLight(0xffcb77, 5.0, 32, 2);
      cinLight.position.set(-23.5, 4.5, 0);
      g.add(cinLight);
      this._addBoxCollider(65, 25, 20.4, 16.4, 13.0, 'building');
      shadowify(g);
      group.add(g);
    }

    // === 8. PLAY ZONE & RIDEABLE TOY TRAIN (-70, 0, 60×50×6) ===
    let toyTrainGroup = null;
    let teacupGroup = null;
    const trainSteam = [];
    {
      const g = new THREE.Group();
      g.name = 'EastwoodPlayZone';
      g.position.set(-70, 0, 0);
      const pzLawn = new THREE.Mesh(new THREE.BoxGeometry(60, 0.22, 50), new THREE.MeshStandardMaterial({
        map: this.textures.grassField('#4b8544', [8, 6]),
        roughness: 0.92,
      }));
      pzLawn.position.y = 0.11;
      pzLawn.receiveShadow = true;
      g.add(pzLawn);

      // Low colorful picket fence around perimeter (open on east entrance side)
      const fenceCol = [0xef4444, 0xfacc15, 0x38bdf8, 0xf472b6];
      for (let i = -28; i <= 28; i += 2.8) {
        for (const fz of [-24.5, 24.5]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.22), new THREE.MeshStandardMaterial({ color: fenceCol[Math.abs(Math.round(i)) % 4] }));
          p.position.set(i, 0.72, fz);
          g.add(p);
        }
      }

      // Oval miniature gravel bed & sleepers (rx = 21.5, rz = 15.5)
      const rx = 21.5;
      const rz = 15.5;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const sleeper = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.36), woodMat);
        sleeper.position.set(Math.cos(a) * rx, 0.28, Math.sin(a) * rz);
        sleeper.rotation.y = Math.atan2(Math.sin(a) * rx, Math.cos(a) * rz);
        g.add(sleeper);
      }

      // Mini ticket arch on the east track side
      const hut = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.0, 4.6), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.7 }));
      hut.position.set(27.2, 1.6, 0);
      const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.6, 4), new THREE.MeshStandardMaterial({ color: 0xf4a261 }));
      hutRoof.rotation.y = Math.PI / 4;
      hutRoof.position.set(27.2, 3.85, 0);
      const hutSign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 1.0),
        new THREE.MeshStandardMaterial({ map: this.kit.getPaintedSignTex('TOY TRAIN', '#1d3557', '#ffe66d') })
      );
      hutSign.position.set(28.86, 2.5, 0);
      hutSign.rotation.y = Math.PI / 2;
      g.add(hut, hutRoof, hutSign);

      // Animated Toy Train (Locomotive + 2 colorful open coaches)
      toyTrainGroup = new THREE.Group();
      const buildLoco = () => {
        const l = new THREE.Group();
        const ch = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 3.6), ironMat);
        ch.position.y = 0.52;
        const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.2, 12), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45 }));
        boiler.rotation.x = Math.PI / 2;
        boiler.position.set(0, 1.25, 0.6);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.6, 1.45), new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 }));
        cab.position.set(0, 1.6, -1.05);
        const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.9, 10), ironMat);
        chimney.position.set(0, 2.1, 1.2);
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), bulbMat);
        hl.position.set(0, 1.25, 1.75);
        l.add(ch, boiler, cab, chimney, hl);
        return l;
      };
      const buildCoach = (col) => {
        const c = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.85, 2.8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }));
        base.position.y = 0.72;
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.18, 2.9), whiteMarble);
        canopy.position.y = 2.4;
        for (const px of [-0.82, 0.82]) {
          for (const pz of [-1.22, 1.22]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), goldMat);
            post.position.set(px, 1.65, pz);
            c.add(post);
          }
        }
        c.add(base, canopy);
        return c;
      };
      const loco = buildLoco();
      const coach1 = buildCoach(0x2a9d8f);
      const coach2 = buildCoach(0x3b82f6);
      toyTrainGroup.add(loco, coach1, coach2);
      toyTrainGroup.userData = { loco, coach1, coach2, rx, rz };
      g.add(toyTrainGroup);

      // Cute cotton steam puffs above locomotive
      const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), puffMat);
        g.add(p);
        trainSteam.push({ mesh: p, phase: i * 0.8 });
      }

      // Inner Play Zone Mini-Rides (Spinning Teacups + Colorful Slide)
      teacupGroup = new THREE.Group();
      teacupGroup.position.set(-4, 0.22, 0);
      const tcDeck = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.0, 0.35, 16), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.6 }));
      tcDeck.position.y = 0.18;
      teacupGroup.add(tcDeck);
      const cupCols = [0xf472b6, 0xfacc15, 0x34d399, 0xfb7185];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 0.9, 10), new THREE.MeshStandardMaterial({ color: cupCols[i], roughness: 0.4 }));
        cup.position.set(Math.cos(a) * 3.4, 0.8, Math.sin(a) * 3.4);
        teacupGroup.add(cup);
      }
      g.add(teacupGroup);

      // Slide
      const slideRamp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 4.6), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
      slideRamp.position.set(8.5, 1.5, 2);
      slideRamp.rotation.x = 0.58;
      const slideLadder = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.0, 0.4), ironMat);
      slideLadder.position.set(8.5, 1.6, -0.4);
      g.add(slideRamp, slideLadder);

      shadowify(g);
      group.add(g);
    }

    // === 9. CELEBRATION LAWN (0, -100, 90×50×4) + Stage + Starry Birthday Gazebo ===
    {
      const g = new THREE.Group();
      g.name = 'CelebrationLawn';
      g.position.set(0, 0, -100);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(90, 0.2, 50), new THREE.MeshStandardMaterial({
        map: this.textures.grassField('#2f6e3a', [10, 6]),
        roughness: 0.94,
      }));
      lawn.position.y = 0.1;
      lawn.receiveShadow = true;
      g.add(lawn);
      // Border hedge walls on left, right, and north
      for (const [hx, hz, hw, hd] of [
        [-44.5, 0, 1.2, 50],
        [44.5, 0, 1.2, 50],
        [0, -24.5, 90, 1.2],
      ]) {
        const hedge = new THREE.Mesh(new THREE.BoxGeometry(hw, 2.2, hd), hedgeMat);
        hedge.position.set(hx, 1.2, hz);
        g.add(hedge);
      }

      // Live Event Stage behind the Gazebo
      const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, 9), woodMat);
      stageDeck.position.set(0, 0.7, -18.5);
      const backdrop = new THREE.Mesh(
        new THREE.BoxGeometry(24, 6.2, 0.6),
        new THREE.MeshStandardMaterial({
          map: this.textures.signBoard('HAPPY BIRTHDAY JEETU', '#1e1b4b', '#fde68a', '#f472b6', 'Eastwood Celebration Lawn'),
        })
      );
      backdrop.position.set(0, 4.2, -22.2);
      g.add(stageDeck, backdrop);

      // Towering overhead fairy-light canopy crossing the entire lawn
      for (let lx = -38; lx <= 38; lx += 19) {
        for (const lz of [-21, 21]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 7.6, 8), ironMat);
          pole.position.set(lx, 3.8, lz);
          g.add(pole);
        }
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const f = i / 12;
          const z = -21 + f * 42;
          const y = 7.4 - Math.sin(f * Math.PI) * 1.4;
          pts.push(new THREE.Vector3(lx, y, z));
          if (i % 2 === 1) {
            const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), bulbMat);
            bulb.position.set(lx, y - 0.14, z);
            g.add(bulb);
          }
        }
        g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x2c3038 })));
      }

      // Starry Birthday Gazebo centered at (0, 0) inside Celebration Lawn → world (0, -100)
      const gaz = new THREE.Group();
      gaz.name = 'StarryBirthdayGazebo';
      const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(6.95, 7.25, 0.28, 8), whiteMarble);
      stoneBase.position.y = 0.14;
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(6.45, 6.55, 0.24, 8), woodMat);
      deck.position.y = 0.36;
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 1.0), whiteMarble);
      step.position.set(0, 0.11, 6.45);
      const fascia = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.1, 0.42, 8), whiteMarble);
      fascia.position.y = 6.05;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.1, 8), tileRoof);
      roof.position.y = 7.75;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), goldMat);
      finial.position.y = 9.45;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 8), goldMat);
      spike.position.y = 9.95;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.58), whiteMarble);
        colBase.position.set(Math.cos(a) * 5.35, 0.65, Math.sin(a) * 5.35);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 5.15, 10), whiteMarble);
        col.position.set(Math.cos(a) * 5.35, 3.35, Math.sin(a) * 5.35);
        const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 0.58), whiteMarble);
        colCap.position.set(Math.cos(a) * 5.35, 5.9, Math.sin(a) * 5.35);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bulbMat);
        b.position.set(Math.cos(a) * 5.65, 5.78, Math.sin(a) * 5.65);
        gaz.add(colBase, col, colCap, b);
      }
      const gazLight = new THREE.PointLight(0xffdfb0, 6.0, 28, 2);
      gazLight.position.set(0, 5.2, 0);
      gaz.add(stoneBase, deck, step, fascia, roof, finial, spike, gazLight);
      g.add(gaz);

      shadowify(g);
      group.add(g);
    }

    // === 10. RANGLA PUNJAB HAVELI (95, -90, 70×60×9) — Animated Heritage Village & Mustard Fields ===
    const puppetNodes = [];
    const bhangraDancers = [];
    let potterWheel = null;
    let loomShuttle = null;
    {
      const g = new THREE.Group();
      g.name = 'RanglaPunjabHaveli';
      g.position.set(95, 0, -90);
      const mudMat = new THREE.MeshStandardMaterial({ color: 0xc99661, roughness: 0.94 });
      const mudDark = new THREE.MeshStandardMaterial({ color: 0xa46d3d, roughness: 0.94 });
      const courtMat = new THREE.MeshStandardMaterial({
        map: this.textures.sandstone('#d6b283'),
        roughness: 0.9,
      });
      const court = new THREE.Mesh(new THREE.BoxGeometry(70, 0.22, 60), courtMat);
      court.position.y = 0.11;
      court.receiveShadow = true;
      g.add(court);

      // Heritage Entrance Gate facing south-west toward the high street
      const gate = this.kit.createArchedGate({ width: 11.5, height: 6.8, color: 0xc99661, title: 'RANGLA PUNJAB' });
      gate.position.set(-18, 0.2, 29);
      g.add(gate);

      // Main Mud-Plaster Haveli along north side
      const havMain = new THREE.Mesh(new THREE.BoxGeometry(44, 7.6, 12), mudMat);
      havMain.position.set(0, 4.0, -14);
      const havTrim = new THREE.Mesh(new THREE.BoxGeometry(45, 0.65, 13), mudDark);
      havTrim.position.set(0, 7.9, -14);
      const havSign = new THREE.Mesh(
        new THREE.PlaneGeometry(14.0, 1.8),
        new THREE.MeshStandardMaterial({ map: this.textures.signBoard('RANGLA PUNJAB HAVELI', '#7c2d12', '#fef3c7', '#f59e0b', 'Living Heritage Village') })
      );
      havSign.position.set(0, 6.2, -7.86);
      g.add(havMain, havTrim, havSign);
      for (const px of [-16, -8, 0, 8, 16]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.8, 8), woodMat);
        pillar.position.set(px, 2.6, -5.8);
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 0.2), warmWindowMat);
        win.position.set(px, 5.2, -7.9);
        g.add(pillar, win);
      }
      this._addBoxCollider(95, -104, 22.0, 6.4, 8.2, 'building');

      // Brick Village Well with pulley beam & brass pot
      const well = new THREE.Group();
      well.position.set(-18, 0.22, -2);
      const wBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 1.35, 14), new THREE.MeshStandardMaterial({ color: 0xa14a32, roughness: 0.9 }));
      wBase.position.y = 0.68;
      const wWater = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x1e6091, roughness: 0.2 }));
      wWater.position.y = 1.25;
      for (const sx of [-1.8, 1.8]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 6), woodMat);
        post.position.set(sx, 2.6, 0);
        well.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.28), woodMat);
      beam.position.y = 4.35;
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), goldMat);
      pot.position.set(2.3, 1.7, 0.8);
      well.add(wBase, wWater, beam, pot);
      g.add(well);

      // Woven Charpoys (rope cots) in courtyard
      for (const [cx, cz, ry] of [[-12, 10, 0.2], [-6, 12, -0.35], [-18, 14, 0.1]]) {
        const cot = new THREE.Group();
        cot.position.set(cx, 0.22, cz);
        cot.rotation.y = ry;
        const weave = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.15), new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.95 }));
        weave.position.y = 0.52;
        cot.add(weave);
        for (const lx of [-0.95, 0.95]) {
          for (const lz of [-0.46, 0.46]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.52, 6), woodMat);
            leg.position.set(lx, 0.26, lz);
            cot.add(leg);
          }
        }
        g.add(cot);
      }

      // Animated Puppet Show Booth
      const pBooth = new THREE.Group();
      pBooth.position.set(16, 0.22, 0);
      const pFrame = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.4, 3.6), new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 }));
      pFrame.position.y = 2.2;
      const pStage = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 0.25), new THREE.MeshStandardMaterial({ color: 0x2b120e }));
      pStage.position.set(0, 2.35, 1.82);
      pBooth.add(pFrame, pStage);
      const pupCols = [0xf43f5e, 0xfacc15, 0x22d3ee];
      for (let i = 0; i < 3; i++) {
        const pup = new THREE.Group();
        pup.position.set(-2.0 + i * 2.0, 2.1, 2.05);
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 6), new THREE.MeshStandardMaterial({ color: pupCols[i] }));
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfde047 }));
        head.position.y = 0.65;
        pup.add(body, head);
        pBooth.add(pup);
        puppetNodes.push({ mesh: pup, phase: i * 1.9, baseY: 2.1 });
      }
      g.add(pBooth);

      // Animated Pottery Stall & Spinning Wheel
      const potStall = new THREE.Group();
      potStall.position.set(22, 0.22, 16);
      potterWheel = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.25, 16), mudDark);
      potterWheel.position.set(0, 0.52, 0);
      const clayPot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 }));
      clayPot.position.y = 0.42;
      potterWheel.add(clayPot);
      potStall.add(potterWheel);
      for (const [mx, mz] of [[-2.0, -1.2], [-1.2, -1.4], [1.8, -1.1]]) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78 }));
        m.position.set(mx, 0.45, mz);
        potStall.add(m);
      }
      g.add(potStall);

      // Animated Weaving Loom Stall
      const loomStall = new THREE.Group();
      loomStall.position.set(8, 0.22, 18);
      const warp = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.6), new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.85 }));
      warp.position.y = 1.1;
      loomShuttle = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.55), goldMat);
      loomShuttle.position.set(0, 1.25, 0);
      loomStall.add(warp, loomShuttle);
      for (const lx of [-1.9, 1.9]) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 1.8), woodMat);
        f.position.set(lx, 1.1, 0);
        loomStall.add(f);
      }
      g.add(loomStall);

      // Raised Bhangra Stage with Animated Folk Dancers & Dhol Drum
      const bStage = new THREE.Group();
      bStage.position.set(0, 0.22, 4);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, 9), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 }));
      plinth.position.y = 0.45;
      const dhol = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 12), goldMat);
      dhol.rotation.z = Math.PI / 2;
      dhol.position.set(0, 1.45, -2.2);
      bStage.add(plinth, dhol);
      const dancerCols = [0xfacc15, 0x22c55e, 0xe879f9, 0x38bdf8];
      for (let i = 0; i < 4; i++) {
        const dn = new THREE.Group();
        dn.position.set(-4.2 + i * 2.8, 0.95, 0.4);
        const kurta = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1.35, 8), new THREE.MeshStandardMaterial({ color: dancerCols[i] }));
        kurta.position.y = 0.72;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshStandardMaterial({ color: 0xd9a074 }));
        head.position.y = 1.62;
        const turb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshStandardMaterial({ color: dancerCols[(i + 1) % 4] }));
        turb.scale.y = 0.7;
        turb.position.y = 1.82;
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), new THREE.MeshStandardMaterial({ color: dancerCols[i] }));
        armL.position.set(-0.55, 1.48, 0);
        armL.rotation.z = 0.5;
        const armR = armL.clone();
        armR.position.x = 0.55;
        armR.rotation.z = -0.5;
        dn.add(kurta, head, turb, armL, armR);
        bStage.add(dn);
        bhangraDancers.push({ mesh: dn, armL, armR, phase: i * 1.35, baseY: 0.95 });
      }
      g.add(bStage);

      // Golden Mustard Fields (Sarson ke Khet) stretching behind the haveli to north edge
      const mustardGreen = new THREE.MeshStandardMaterial({ color: 0x3f7d20, roughness: 0.95 });
      const mustardGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.88 });
      const fieldBase = new THREE.Mesh(new THREE.BoxGeometry(68, 0.3, 18), mustardGreen);
      fieldBase.position.set(0, 0.15, -39);
      g.add(fieldBase);
      for (let mx = -30; mx <= 30; mx += 4.5) {
        for (let mz = -45; mz <= -33; mz += 3.8) {
          const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), mustardGold);
          clump.position.set(mx + (Math.sin(mz * 3) * 0.6), 1.05, mz);
          clump.scale.set(1.2, 0.85, 1.2);
          g.add(clump);
        }
      }

      const hLight = new THREE.PointLight(0xffb86c, 5.4, 38, 2);
      hLight.position.set(0, 6.2, 2);
      g.add(hLight);
      shadowify(g);
      group.add(g);
    }

    // === Instanced Trees & High-Street Streetlamps ===
    this.kit.addInstancedTrees(group, city.trees || []);
    const lamps = [];
    for (let z = 68; z >= -52; z -= 20) {
      lamps.push({ x: -10.2, z });
      lamps.push({ x: 10.2, z });
    }
    for (let x = -34; x <= 34; x += 17) {
      lamps.push({ x, z: -76 });
    }
    this.kit.addInstancedLamps(group, lamps);

    this.eastwoodAnim = {
      fountainLight,
      fountainWaterMat,
      fountainJets,
      cinemaBulbs,
      toyTrainGroup,
      trainSteam,
      teacupGroup,
      puppetNodes,
      potterWheel,
      loomShuttle,
      bhangraDancers,
    };
    this._buildGardenButterflies(group, city);
    this._buildCourtyardSparrows(group);

    scene.add(group);
    return {
      group,
      sun,
      animatedProps: this.animatedProps,
      colliders: this.colliders,
      waterColliders: this.waterColliders,
      benches: this.benches,
      sarovarCenter: this.sarovarCenter,
    };
  }

  _buildCentralGardenAndFountain(group, preset, isEastwood = false) {
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#e6dfd2'),
      bumpMap: this.textures.sandstoneBump(),
      bumpScale: 0.03,
      roughness: 0.62,
    });
    const darkStone = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#9f9484'),
      roughness: 0.78,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89a38, roughness: 0.25, metalness: 0.88 });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x2b95b0,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1.0,
    });
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xdff5ff, transparent: true, opacity: 0.82 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: preset.stars ? 0x25492b : 0x346930, roughness: 0.9 });
    const teakMat = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#633d22'), roughness: 0.75 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.48, metalness: 0.74 });

    // Flowerbeds & low trimmed hedges arranged symmetrically around the circular garden ring
    const bedCols = [0xe86b28, 0xd93d5a, 0xe8b92e, 0xd65f95];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const fx = Math.sin(a) * 6.4;
      const fz = Math.cos(a) * 6.4;
      const bed = new THREE.Group();
      bed.position.set(fx, 0.11, fz);
      bed.rotation.y = a;
      // Low carved garden border + bushes + blossoms
      const rim = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 1.05), darkStone);
      rim.position.y = 0.08;
      bed.add(rim);
      for (let b = -0.9; b <= 0.9; b += 0.6) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), hedgeMat);
        bush.position.set(b, 0.34, 0);
        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 6, 6),
          new THREE.MeshStandardMaterial({ color: bedCols[i % bedCols.length], roughness: 0.7 })
        );
        bloom.position.set(b + 0.08, 0.62, 0.1);
        bed.add(bush, bloom);
      }
      group.add(bed);
      if (!isEastwood) {
        this._addBoxCollider(fx, fz, 1.15, 0.65, 1.0, 'hedge');
      }
    }

    // 4 curved-facing park benches tucked neatly around the outer rim of the circular garden (facing fountain!)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bx = Math.sin(a) * 9.5;
      const bz = Math.cos(a) * 9.5;
      const bench = this._createWoodenBench(2.4, teakMat, ironMat);
      bench.position.set(bx, 0.06, bz);
      bench.rotation.y = a;
      group.add(bench);
      const rhw = 1.2 * Math.abs(Math.cos(a)) + 0.42 * Math.abs(Math.sin(a));
      const rhd = 1.2 * Math.abs(Math.sin(a)) + 0.42 * Math.abs(Math.cos(a));
      this._addBoxCollider(bx, bz, rhw, rhd, 1.2, 'wood');
      const sitYaw = a + Math.PI;
      this.benches.push({
        x: bx,
        z: bz,
        groundY: 0.06,
        seatY: 0.57,
        yaw: sitYaw,
        facingX: Math.sin(sitYaw),
        facingZ: Math.cos(sitYaw),
        length: 2.4,
        label: 'Garden Courtyard Bench',
      });
    }

    // In Eastwood Village, the central Birthday Gazebo occupies (0,0), so add 4 ornate mini pedestal fountains around it!
    if (isEastwood) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const fx = Math.sin(a) * 11.2;
        const fz = Math.cos(a) * 11.2;
        const mf = new THREE.Group();
        mf.position.set(fx, 0.06, fz);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.56, 16), stoneMat);
        rim.position.y = 0.28;
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 16), waterMat);
        w.position.y = 0.49;
        const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.15, 10), stoneMat);
        spout.position.y = 0.85;
        const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.18, 0.26, 12), brassMat);
        topBowl.position.y = 1.45;
        mf.add(rim, w, spout, topBowl);
        for (let j = 0; j < 6; j++) {
          const ja = (j / 6) * Math.PI * 2;
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), dropMat);
          mf.add(drop);
          this.animatedProps.push({
            type: 'fountainDrop',
            mesh: drop,
            angle: ja,
            originY: 1.56,
            speed: 2.6,
            spread: 0.72,
            phase: j * 0.18 + i * 0.3,
          });
        }
        group.add(mf);
        this._addCylCollider(fx, fz, 1.28, 1.8, 'stone');
      }
      return;
    }

    // === GRAND 3-TIER SCULPTED CENTRAL FOUNTAIN AT (0, 0) ===
    const fg = new THREE.Group();
    fg.name = 'CentralGardenFountain';

    // Octagonal stepped plinth apron
    const step = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.65, 0.22, 24), darkStone);
    step.position.y = 0.18;
    // Outer carved marble basin wall (hollow look via dark recessed water surface)
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.42, 10, 32), stoneMat);
    outerRim.rotation.x = Math.PI / 2;
    outerRim.position.y = 0.72;
    const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.25, 0.65, 32), stoneMat);
    basinWall.position.y = 0.45;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.65, 0.16, 32), waterMat);
    water.position.y = 0.72;
    // Subtle concentric water ripple torus
    const ripple = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.035, 6, 32),
      new THREE.MeshBasicMaterial({ color: 0xccf2ff, transparent: true, opacity: 0.55 })
    );
    ripple.rotation.x = Math.PI / 2;
    ripple.position.y = 0.81;
    this.animatedProps.push({ type: 'ripple', mesh: ripple });

    // Central fluted pedestal & 3 cascading lotus bowls
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 0.85, 16), stoneMat);
    pedBase.position.y = 1.05;
    const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 0.85, 0.42, 20), stoneMat);
    bowl1.position.y = 1.62;
    const bowl1Water = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 1.98, 0.08, 20), waterMat);
    bowl1Water.position.y = 1.81;
    const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.15, 14), stoneMat);
    ped2.position.y = 2.3;
    const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.48, 0.34, 18), stoneMat);
    bowl2.position.y = 2.95;
    const ped3 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.85, 12), brassMat);
    ped3.position.y = 3.45;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), brassMat);
    finial.position.y = 3.95;
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 10), brassMat);
    nozzle.position.y = 4.25;

    fg.add(step, basinWall, outerRim, water, ripple, pedBase, bowl1, bowl1Water, ped2, bowl2, ped3, finial, nozzle);

    // Ballistic physics-driven arcing fountain jets (8 outer arcs + 8 upper crown arcs!)
    for (let i = 0; i < 12; i++) {
      const ja = (i / 12) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 7), dropMat);
      fg.add(drop);
      this.animatedProps.push({
        type: 'fountainDrop',
        mesh: drop,
        angle: ja,
        originY: 4.42,
        speed: 4.2,
        spread: 2.3,
        phase: (i % 4) * 0.25,
      });
    }
    for (let i = 0; i < 8; i++) {
      const ja = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const drop2 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), dropMat);
      fg.add(drop2);
      this.animatedProps.push({
        type: 'fountainDrop',
        mesh: drop2,
        angle: ja,
        originY: 1.86,
        speed: 3.1,
        spread: 3.0,
        phase: (i % 3) * 0.33,
      });
    }

    fg.traverse((m) => {
      if (m.isMesh && !m.material?.transparent) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    group.add(fg);
    // Solid cylindrical collider so nobody walks through the fountain!
    this._addCylCollider(0, 0, 4.45, 4.9, 'stone');
  }

  _addSteamPlume(parent, x, y, z, { color = 0xf5f2ec, count = 4, size = 0.24, rise = 1.65, speed = 0.62, maxOpacity = 0.38, sizzle = false } = {}) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: maxOpacity,
        depthWrite: false,
      });
      const puff = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 7), mat);
      puff.position.set(x, y, z);
      parent.add(puff);
      this.animatedProps.push({
        type: 'steamPlume',
        mesh: puff,
        baseX: x,
        baseY: y,
        baseZ: z,
        rise,
        speed,
        phase: i / count,
        drift: 0.28 + Math.random() * 0.22,
        maxOpacity,
      });
    }
    if (sizzle) {
      for (let i = 0; i < 4; i++) {
        const spark = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 5, 5),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfbbf24 : 0xf97316, transparent: true, opacity: 0.85 })
        );
        spark.position.set(x, y - 0.12, z);
        parent.add(spark);
        this.animatedProps.push({
          type: 'tadkaSpark',
          mesh: spark,
          baseX: x,
          baseY: y - 0.12,
          baseZ: z,
          phase: Math.random(),
          angle: (i / 4) * Math.PI * 2 + Math.random() * 0.8,
        });
      }
    }
  }

  _buildGardenButterflies(group, city) {
    const palettes = [
      [0xf59e0b, 0x92400e], // monarch amber
      [0xfde047, 0xca8a04], // marigold
      [0x38bdf8, 0x1d4ed8], // sky blue
      [0xfafaf9, 0xe7e5e4], // ivory white
      [0xfb7185, 0x9f1239], // rose
      [0xa3e635, 0x4d7c0f], // lime swallowtail
    ];
    const anchors = [{ x: 0, z: 0, rMin: 4.9, rMax: 9.2, count: 10 }];
    (city.landmarks || []).forEach((lm) => {
      if (lm.type === 'childrens_park') {
        anchors.push({ x: lm.x, z: lm.z || 0, rMin: 2.0, rMax: 6.5, count: 4 });
      }
    });

    const wingGeo = new THREE.PlaneGeometry(0.24, 0.18);
    const bodyGeo = new THREE.CapsuleGeometry(0.018, 0.11, 3, 5);
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0x261a14 });

    anchors.forEach((anc) => {
      for (let i = 0; i < anc.count; i++) {
        const [colA] = palettes[(i + Math.floor(Math.random() * palettes.length)) % palettes.length];
        const wingMat = new THREE.MeshBasicMaterial({
          color: colA,
          side: THREE.DoubleSide,
        });
        const bf = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.rotation.x = Math.PI / 2;
        const leftWing = new THREE.Mesh(wingGeo, wingMat);
        leftWing.position.set(-0.11, 0, 0);
        const rightWing = new THREE.Mesh(wingGeo, wingMat);
        rightWing.position.set(0.11, 0, 0);
        bf.add(body, leftWing, rightWing);
        group.add(bf);

        const baseAngle = (i / anc.count) * Math.PI * 2 + Math.random() * 0.5;
        const radius = anc.rMin + Math.random() * (anc.rMax - anc.rMin);
        this.butterflies.push({
          mesh: bf,
          leftWing,
          rightWing,
          cx: anc.x,
          cz: anc.z,
          radius,
          angle: baseAngle,
          speed: 0.28 + Math.random() * 0.34,
          dir: i % 2 === 0 ? 1 : -1,
          baseY: 1.05 + Math.random() * 1.15,
          phase: Math.random() * Math.PI * 2,
          flapSpeed: 14 + Math.random() * 7,
        });
      }
    });
  }

  _buildCourtyardSparrows(group) {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8b6748, roughness: 0.88 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd8cab8, roughness: 0.9 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x5d422d, roughness: 0.86 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.6 });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x1a1410 });

    const count = 10;
    for (let i = 0; i < count; i++) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 7), bodyMat);
      body.scale.set(0.85, 0.82, 1.25);
      body.position.y = 0.17;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.088, 7, 6), bellyMat);
      belly.position.set(0, 0.145, 0.03);
      const head = new THREE.Group();
      head.position.set(0, 0.24, 0.11);
      const hMesh = new THREE.Mesh(new THREE.SphereGeometry(0.072, 7, 6), bodyMat);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.068, 5), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.005, 0.078);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.012, 4, 4), darkMat);
      eyeL.position.set(-0.044, 0.018, 0.048);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.044;
      head.add(hMesh, beak, eyeL, eyeR);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, 0.14), wingMat);
      tail.position.set(0, 0.21, -0.15);
      tail.rotation.x = 0.36;
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.068, 0.14), wingMat);
      wL.position.set(-0.095, 0.18, -0.01);
      const wR = wL.clone();
      wR.position.x = 0.095;
      bird.add(body, belly, head, tail, wL, wR);
      group.add(bird);

      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const rad = 9.0 + Math.random() * 5.2;
      const sx = Math.sin(ang) * rad;
      const sz = Math.cos(ang) * rad;
      bird.position.set(sx, 0, sz);

      this.sparrows.push({
        mesh: bird,
        head,
        tail,
        x: sx,
        z: sz,
        targetX: sx,
        targetZ: sz,
        yaw: ang + Math.PI * 0.5,
        mode: 'peck', // 'peck' | 'hop'
        timer: 0.5 + Math.random() * 2.2,
        hopProgress: 0,
        hopStartX: sx,
        hopStartZ: sz,
        hopDur: 0.26,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  // ------------------------------------------------------------------
  // SHARED ARCHITECTURAL SUB-BUILDERS
  // ------------------------------------------------------------------

  _createSkyDome(topHex, horizonHex, showStars) {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(topHex) },
        bottomColor: { value: new THREE.Color(horizonHex) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y * 1.35, 0.0, 1.0);
          gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.72)), 1.0);
        }
      `,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16), mat);
    this._skyMat = mat;
    const starPos = [];
    for (let i = 0; i < 520; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 190;
      starPos.push(
        Math.sin(phi) * Math.cos(theta) * r,
        Math.cos(phi) * r,
        Math.sin(phi) * Math.sin(theta) * r
      );
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: 0xf4f0df, size: 1.25, transparent: true, opacity: 1 })
    );
    stars.visible = !!showStars;
    this._starPoints = stars;
    dome.add(stars);
    return dome;
  }

  _buildSurroundingHills(group, preset, stationPos = null, isBus = false) {
    const hillMat = new THREE.MeshStandardMaterial({
      color: preset.stars ? 0x1e2538 : 0x67755f,
      roughness: 0.96,
    });
    const corridorZ = stationPos ? stationPos.z - (isBus ? 8.3 : 11.2) : null;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const dist = 122 + (i % 3) * 18;
      const hx = Math.cos(a) * dist;
      const hz = Math.sin(a) * dist;
      // Keep the north rail / highway tunnel approaches completely clear of stray hills!
      if (corridorZ !== null && Math.abs(hz - corridorZ) < 34) continue;
      const h = 16 + (i % 4) * 6;
      const r = 24 + (i % 3) * 8;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), hillMat);
      hill.position.set(hx, h * 0.42, hz);
      hill.scale.set(1.25, 1, 1.1);
      hill.rotation.y = a;
      group.add(hill);
      // Solid cylindrical collider on every surrounding mountain hill!
      this._addCylCollider(hx, hz, r * 0.92, h + 4, 'rock');
    }
  }

  /**
   * Builds a finely detailed carved-stone mountain tunnel portal + deep pitch-black
   * recessed tunnel bore + rocky hillside massing flanking & arching cleanly OVER
   * the tracks / highway so trains and buses visibly emerge from & enter the tunnel!
   */
  _buildMountainTunnel(group, portalX, centerZ, spanW, openH, facingDir, titleText, preset) {
    // facingDir: +1 means mouth opens toward +X (West portal); -1 means mouth opens toward -X (East portal)
    const tg = new THREE.Group();
    tg.position.set(portalX, 0, centerZ);
    // Build locally assuming mouth opens toward +X, tunnel bore goes into -X
    if (facingDir < 0) tg.rotation.y = Math.PI;

    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#7d7265'),
      bumpMap: this.textures.sandstoneBump(),
      bumpScale: 0.06,
      roughness: 0.9,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#5b5248'),
      roughness: 0.94,
    });
    const rockMat = new THREE.MeshStandardMaterial({
      color: preset.stars ? 0x262d3d : 0x5c6655,
      roughness: 0.95,
    });
    const rockDarkMat = new THREE.MeshStandardMaterial({
      color: preset.stars ? 0x1b212e : 0x4b4842,
      roughness: 0.96,
    });
    const blackVoidMat = new THREE.MeshBasicMaterial({ color: 0x050608, side: THREE.DoubleSide });
    const warnYellow = new THREE.MeshBasicMaterial({ color: 0xe6b830 });
    const warnDark = new THREE.MeshBasicMaterial({ color: 0x181a1f });

    const halfSpan = spanW / 2;
    const pierW = 2.4;
    const wallH = openH + 2.6;
    const boreDepth = 36;

    // === 1. DRESSED STONE PORTAL FACADE (LEFT PIER, RIGHT PIER, UPPER HEADWALL) ===
    [-halfSpan - pierW / 2, halfSpan + pierW / 2].forEach((pz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, wallH, pierW), stoneMat);
      pier.position.set(0, wallH / 2, pz);
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.4, wallH * 0.72, 1.3), darkStoneMat);
      buttress.position.set(1.2, wallH * 0.36, pz);
      // Caution clearance stripes on inside edge facing arriving/departing traffic
      const stripeSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 0.45), warnYellow);
      stripeSign.position.set(1.16, 1.6, pz > 0 ? pz - pierW / 2 + 0.25 : pz + pierW / 2 - 0.25);
      const stripeMid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.46), warnDark);
      stripeMid.position.set(1.17, 1.6, stripeSign.position.z);
      tg.add(pier, buttress, stripeSign, stripeMid);
    });

    // Upper stone headwall & stepped parapet above portal opening
    const headW = spanW + pierW * 2 + 0.8;
    const headH = wallH - openH + 0.6;
    const headwall = new THREE.Mesh(new THREE.BoxGeometry(2.4, headH, headW), stoneMat);
    headwall.position.set(-0.1, openH + headH / 2 - 0.2, 0);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.58, headW + 0.8), darkStoneMat);
    parapet.position.set(0, wallH + 0.25, 0);
    // Keystone crown & tunnel name plaque
    const keystone = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.1, 1.15), darkStoneMat);
    keystone.position.set(0.15, openH + 0.45, 0);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(7.8, spanW * 0.82), 1.05),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard(titleText, '#232830', '#f0dfb4', '#c29332', 'Mountain Pass Tunnel'),
      })
    );
    plaque.rotation.y = Math.PI / 2;
    plaque.position.set(1.16, openH + 1.55, 0);
    tg.add(headwall, parapet, keystone, plaque);

    // Flared masonry wing walls guiding into the mouth
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.6, 0.9), stoneMat);
      wing.position.set(2.8, 1.8, side * (halfSpan + pierW + 0.9));
      wing.rotation.y = side * -0.45;
      tg.add(wing);
    });

    // Arched stone voussoir ring lining the portal mouth
    const archR = halfSpan;
    const archVert = new THREE.Mesh(
      new THREE.TorusGeometry(archR * 0.94, 0.48, 8, 18, Math.PI),
      darkStoneMat
    );
    archVert.rotation.y = Math.PI / 2;
    archVert.scale.set(1, (openH * 0.34) / archR, 1);
    archVert.position.set(0.95, openH - 0.15, 0);
    tg.add(archVert);

    // === 2. HOLLOW DARK TUNNEL BORE (OPEN ON +X, SEALED BLACK AT -X END) ===
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(boreDepth, openH + 0.2, 0.8), blackVoidMat);
    sideL.position.set(-boreDepth / 2 - 0.6, openH / 2, -halfSpan - 0.1);
    const sideR = sideL.clone();
    sideR.position.z = halfSpan + 0.1;
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(boreDepth, 0.8, spanW + 1.0), blackVoidMat);
    ceil.position.set(-boreDepth / 2 - 0.6, openH + 0.15, 0);
    // Solid black back curtain deep inside the bore so trains/buses disappear seamlessly into darkness
    const backCurtain = new THREE.Mesh(new THREE.PlaneGeometry(spanW + 1.4, openH + 0.6), blackVoidMat);
    backCurtain.rotation.y = Math.PI / 2;
    backCurtain.position.set(-boreDepth + 0.8, openH / 2, 0);
    tg.add(sideL, sideR, ceil, backCurtain);

    // === 3. LAYERED ROCKY MOUNTAIN MASSIF (LEFT, RIGHT, AND OVER TOP — ZERO BLOCKING MOUTH!) ===
    // Ridge OVER top of tunnel bore
    const topCap1 = new THREE.Mesh(new THREE.BoxGeometry(boreDepth + 2, 7.5, headW + 18), rockMat);
    topCap1.position.set(-boreDepth / 2 - 1.2, openH + 5.3, 0);
    const topPeak1 = new THREE.Mesh(new THREE.ConeGeometry(16, 17, 7), rockMat);
    topPeak1.scale.set(1.5, 1, 1.35);
    topPeak1.position.set(-14, openH + 12.2, -3);
    const topPeak2 = new THREE.Mesh(new THREE.ConeGeometry(14, 15, 7), rockDarkMat);
    topPeak2.scale.set(1.3, 1, 1.15);
    topPeak2.position.set(-22, openH + 11.0, 9);
    const topPeak3 = new THREE.Mesh(new THREE.ConeGeometry(13, 13, 6), rockMat);
    topPeak3.scale.set(1.2, 1, 1.2);
    topPeak3.position.set(-9, openH + 9.5, 10);
    tg.add(topCap1, topPeak1, topPeak2, topPeak3);

    // Flanking rocky mountain cliffs beside the left & right wing walls
    [-1, 1].forEach((side) => {
      const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(11, 1), rockDarkMat);
      cliff.scale.set(1.8, 1.35, 1.0);
      cliff.position.set(-14, 6.2, side * (halfSpan + 11.8));
      const shoulder = new THREE.Mesh(new THREE.ConeGeometry(12, 18, 7), rockMat);
      shoulder.position.set(-8, 8.8, side * (halfSpan + 12.8));
      shoulder.scale.set(1.3, 1, 0.9);
      tg.add(cliff, shoulder);
      // Add world-space collider for each mountain flank so player/camera stay outside the rock!
      const colWorldX = portalX + facingDir * -10;
      const colWorldZ = centerZ + side * (halfSpan + 9.5);
      this._addBoxCollider(colWorldX, colWorldZ, 12, 7.5, 18);
    });

    // Subtle trees on top of the mountain ridge for realism
    [[-10, openH + 9.0, -7], [-16, openH + 9.0, 8], [-6, openH + 9.0, 6]].forEach(([tx, ty, tz], idx) => {
      const tr = this._createTree(tx, tz, idx + 2);
      tr.position.y = ty;
      tr.scale.setScalar(0.95);
      tg.add(tr);
    });

    // Solid colliders for portal piers & back mountain wall so nothing ever enters the mountain!
    const colDir = facingDir > 0 ? -1 : 1;
    this._addBoxCollider(portalX + colDir * 1.0, centerZ - (halfSpan + pierW / 2), 1.4, pierW * 0.6, wallH + 1, 'rock');
    this._addBoxCollider(portalX + colDir * 1.0, centerZ + (halfSpan + pierW / 2), 1.4, pierW * 0.6, wallH + 1, 'rock');
    this._addBoxCollider(portalX + colDir * 28, centerZ, 12, spanW + 10, openH + 18, 'rock');

    group.add(tg);
  }

  _populateTrees(group, townRadius, landmarks, stationPos) {
    const spots = [];
    // Inner scenic ring just outside the inward-facing buildings (radius 37m..44m)
    const count = 24;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = townRadius + 2.5 + (i % 3) * 3.8;
      spots.push([Math.sin(a) * r, Math.cos(a) * r]);
    }
    // Outer lush grove ring
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.16;
      const r = townRadius + 15 + (i % 2) * 5;
      spots.push([Math.sin(a) * r, Math.cos(a) * r]);
    }

    spots.forEach(([x, z], i) => {
      // Keep north station / rail / bus corridor completely clear of trees
      if (stationPos && z < -28 && Math.abs(x - stationPos.x) < 70) return;
      if (stationPos && Math.abs(x - stationPos.x) < 11.5 && z < 0) return;
      if (landmarks.some((l) => Math.hypot(l.x - x, (l.z || 0) - z) < 10.5)) return;
      group.add(this._createTree(x, z, i));
      // Solid tree trunk collider!
      this._addCylCollider(x, z, 0.45, 6.2, 'wood');
    });
  }

  _createTree(x, z, seed) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const scale = 0.88 + (seed % 4) * 0.13;
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x4f3522, roughness: 0.94 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 3.4, 9), barkMat);
    trunk.position.y = 1.7;
    // Exposed roots for realism
    for (let r = 0; r < 3; r++) {
      const a = (r / 3) * Math.PI * 2 + seed * 0.5;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.9, 6), barkMat);
      root.position.set(Math.cos(a) * 0.25, 0.2, Math.sin(a) * 0.25);
      root.rotation.z = -Math.cos(a) * 0.5;
      root.rotation.x = Math.sin(a) * 0.5;
      g.add(root);
    }
    const baseCol = [0x3d6336, 0x4b743f, 0x355732][seed % 3];
    const lMat = new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.9 });
    const lMatLight = new THREE.MeshStandardMaterial({ color: new THREE.Color(baseCol).offsetHSL(0.01, 0.02, 0.06), roughness: 0.88 });
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), lMat);
    c1.position.set(0, 4.15, 0);
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), lMatLight);
    c2.position.set(1.0, 3.55, 0.35);
    const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 1), lMat);
    c3.position.set(-0.95, 3.6, -0.35);
    const c4 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), lMatLight);
    c4.position.set(0.15, 5.0, -0.25);
    g.add(trunk, c1, c2, c3, c4);
    g.scale.setScalar(scale);
    g.traverse((m) => {
      if (m.isMesh) m.castShadow = true;
    });
    return g;
  }

  _createStreetLamp(x, z, lit) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const iron = new THREE.MeshStandardMaterial({ color: 0x26292d, roughness: 0.45, metalness: 0.78 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xba8f3c, roughness: 0.34, metalness: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.52, 8), iron);
    base.position.y = 0.26;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 8), brass);
    collar.position.y = 0.54;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.13, 4.7, 10), iron);
    pole.position.y = 2.85;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.85), iron);
    arm.position.set(0, 5.15, 0.38);
    // Decorative scroll bracket under lamp arm
    const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 6, 12, Math.PI), iron);
    scroll.rotation.y = Math.PI / 2;
    scroll.rotation.z = Math.PI * 0.5;
    scroll.position.set(0, 4.92, 0.22);
    // Six-sided lantern cage
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), iron);
    cap.position.set(0, 5.05, 0.74);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), brass);
    finial.position.set(0, 5.2, 0.74);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.13, 0.34, 6),
      new THREE.MeshBasicMaterial({ color: lit ? 0xffe9b0 : 0xcfcac2 })
    );
    glass.position.set(0, 4.78, 0.74);
    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.09, 0.1, 6), iron);
    baseCap.position.set(0, 4.58, 0.74);
    g.add(base, collar, pole, arm, scroll, cap, finial, glass, baseCap);
    if (lit) {
      const pt = new THREE.PointLight(0xf6ca7a, 2.0, 14, 2);
      pt.position.set(0, 4.6, 0.74);
      g.add(pt);
    }
    return g;
  }

  _createShutteredWindow(w, h, frameMat, shutterMat, glassMat, hoodMat = null) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.14), frameMat);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), glassMat);
    pane.position.z = 0.08;
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.08), frameMat);
    mullionV.position.z = 0.09;
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.08), frameMat);
    mullionH.position.z = 0.09;
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.12, 0.3), frameMat);
    sill.position.set(0, -h / 2 - 0.08, 0.08);
    g.add(frame, pane, mullionV, mullionH, sill);

    if (shutterMat) {
      [-1, 1].forEach((side) => {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.38, h, 0.06), shutterMat);
        sh.position.set(side * (w / 2 + w * 0.2), 0, 0.12);
        sh.rotation.y = side * -0.22;
        g.add(sh);
      });
    }
    if (hoodMat) {
      // Classic Indian chhajja sun-hood with small corbel brackets
      const hood = new THREE.Mesh(new THREE.BoxGeometry(w + 0.56, 0.1, 0.5), hoodMat);
      hood.position.set(0, h / 2 + 0.18, 0.22);
      hood.rotation.x = 0.26;
      g.add(hood);
      [-w / 2 - 0.12, w / 2 + 0.12].forEach((bx) => {
        const corb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.3), hoodMat);
        corb.position.set(bx, h / 2 + 0.06, 0.16);
        g.add(corb);
      });
    }
    return g;
  }

  _createPlanterBox(w = 1.4, h = 0.65, d = 0.65) {
    const g = new THREE.Group();
    const terra = new THREE.MeshStandardMaterial({ color: 0xa45638, roughness: 0.88 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x8f472b, roughness: 0.86 });
    const soil = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.96 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.72, d), terra);
    box.position.y = h * 0.36;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.1, d + 0.12), rimMat);
    rim.position.y = h * 0.72;
    const dirt = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.08, d - 0.1), soil);
    dirt.position.y = h * 0.71;
    g.add(box, rim, dirt);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3d6e35, roughness: 0.86 });
    const bloomMat = new THREE.MeshStandardMaterial({ color: 0xe67c35, roughness: 0.72 });
    const count = Math.max(2, Math.round(w / 0.48));
    for (let i = 0; i < count; i++) {
      const px = -w * 0.34 + (count === 1 ? 0 : (i / (count - 1)) * w * 0.68);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + (i % 2) * 0.05, 0), leafMat);
      bush.position.set(px, h * 0.92, (i % 2 === 0 ? 1 : -1) * 0.04);
      g.add(bush);
      if (i % 2 === 0) {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), bloomMat);
        fl.position.set(px + 0.1, h * 1.12, 0.14);
        g.add(fl);
      }
    }
    return g;
  }

  _createMatkaPot(scale = 1) {
    const g = new THREE.Group();
    const clay = new THREE.MeshStandardMaterial({ color: 0xb15c3d, roughness: 0.84 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), clay);
    body.position.y = 0.3;
    body.scale.set(1, 0.9, 1);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.18, 10), clay);
    neck.position.y = 0.56;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 12), clay);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.65;
    g.add(body, neck, lip);
    g.scale.setScalar(scale);
    return g;
  }

  _createBistroSet(umbrellaHex = '#2e4c5c') {
    const g = new THREE.Group();
    const iron = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.48, metalness: 0.72 });
    const marble = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.38 });
    const wood = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#694328'), roughness: 0.74 });
    const cloth = new THREE.MeshStandardMaterial({
      map: this._getStripedAwningTex(umbrellaHex, '#f2eadc'),
      roughness: 0.82,
      side: THREE.DoubleSide,
    });

    // Round marble table on cast-iron pedestal
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.08, 12), iron);
    base.position.y = 0.04;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.74, 8), iron);
    stem.position.y = 0.42;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.66, 0.07, 18), marble);
    top.position.y = 0.8;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.025, 6, 20), iron);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.79;
    g.add(base, stem, top, trim);

    // Market umbrella
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 2.35, 8), wood);
    pole.position.y = 1.98;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.56, 8, 1, true), cloth);
    canopy.position.y = 2.86;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), iron);
    finial.position.y = 3.16;
    g.add(pole, canopy, finial);

    // Two opposing café chairs
    [-0.95, 0.95].forEach((cx, i) => {
      const ch = new THREE.Group();
      ch.position.set(cx, 0, 0);
      ch.rotation.y = i === 0 ? Math.PI / 2 : -Math.PI / 2;
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.05, 10), wood);
      seat.position.y = 0.46;
      const back = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 12, Math.PI), iron);
      back.position.set(0, 0.76, -0.2);
      const backPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 6), iron);
      backPostL.position.set(-0.21, 0.62, -0.2);
      const backPostR = backPostL.clone();
      backPostR.position.x = 0.21;
      [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), iron);
        leg.position.set(lx, 0.23, lz);
        ch.add(leg);
      });
      ch.add(seat, back, backPostL, backPostR);
      g.add(ch);
    });
    return g;
  }

  _createWoodenBench(length = 2.4, woodMat, ironMat) {
    const bench = new THREE.Group();
    bench.userData.isSeatBench = true;
    bench.userData.benchLength = length;
    const boltMat = new THREE.MeshStandardMaterial({ color: 0xc99c38, roughness: 0.3, metalness: 0.85 });
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(length, 0.065, 0.165), woodMat);
      slat.position.set(0, 0.48, -0.19 + s * 0.19);
      bench.add(slat);
      [-length * 0.4, length * 0.4].forEach((bx) => {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.015, 6), boltMat);
        bolt.position.set(bx, 0.515, -0.19 + s * 0.19);
        bench.add(bolt);
      });
    }
    for (let b = 0; b < 2; b++) {
      const backSlat = new THREE.Mesh(new THREE.BoxGeometry(length, 0.145, 0.062), woodMat);
      backSlat.position.set(0, 0.77 + b * 0.19, 0.28 + b * 0.03);
      backSlat.rotation.x = 0.18;
      bench.add(backSlat);
      [-length * 0.4, length * 0.4].forEach((bx) => {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6), boltMat);
        bolt.rotation.x = Math.PI / 2 + 0.18;
        bolt.position.set(bx, 0.77 + b * 0.19, 0.246 + b * 0.03);
        bench.add(bolt);
      });
    }
    [-length * 0.4, length * 0.4].forEach((lx) => {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.5, 0.095), ironMat);
      legF.position.set(lx, 0.25, -0.2);
      const footF = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.04, 8), ironMat);
      footF.position.set(lx, 0.02, -0.2);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.06, 0.095), ironMat);
      legB.position.set(lx, 0.53, 0.25);
      const footB = footF.clone();
      footB.position.z = 0.25;
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.46), ironMat);
      brace.position.set(lx, 0.24, 0.02);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.54), ironMat);
      arm.position.set(lx, 0.67, 0.02);
      const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12), ironMat);
      scroll.rotation.y = Math.PI / 2;
      scroll.position.set(lx, 0.59, -0.18);
      bench.add(legF, footF, legB, footB, brace, arm, scroll);
    });
    return bench;
  }

  _createAwningBox(w, d, colA, colB = '#f2eadc') {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      map: this._getStripedAwningTex(colA, colB),
      roughness: 0.84,
      side: THREE.DoubleSide,
    });
    const slope = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), mat);
    slope.rotation.x = 0.3;
    const valance = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, 0.06), mat);
    valance.position.set(0, -Math.sin(0.3) * d * 0.5 - 0.12, Math.cos(0.3) * d * 0.5);
    g.add(slope, valance);
    return g;
  }

  _createChhatri(radius, stoneMat, brassMat) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.15, radius * 1.25, 0.32, 8), stoneMat);
    base.position.y = 0.16;
    g.add(base);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.55, 8), stoneMat);
      p.position.set(Math.cos(a) * radius * 0.72, 1.08, Math.sin(a) * radius * 0.72);
      g.add(p);
    }
    const cornice = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.2, radius * 1.05, 0.18, 8), stoneMat);
    cornice.position.y = 1.9;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.92, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      stoneMat
    );
    dome.position.y = 1.94;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 8), brassMat);
    finial.position.y = 1.94 + radius * 0.98;
    g.add(cornice, dome, finial);
    return g;
  }

  // ------------------------------------------------------------------
  // FINELY DETAILED INTERCITY BUS STAND (Betma → Indore)
  // ------------------------------------------------------------------

  _buildDetailedBusStation(group, pos, cityName, preset) {
    const lit = preset.lampsOn;
    const sx = pos.x;
    const sz = pos.z;
    const st = new THREE.Group();
    st.name = `BusStand_${cityName}`;

    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.92 });
    const concreteMat = new THREE.MeshStandardMaterial({
      map: this.textures.platformConcrete([14, 2]),
      roughness: 0.88,
    });
    const brickMat = new THREE.MeshStandardMaterial({ map: this.textures.brick('#8e4430', [4, 2]), roughness: 0.88 });
    const plasterMat = new THREE.MeshStandardMaterial({ color: 0xebe1ce, roughness: 0.82 });
    const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x1a4173, roughness: 0.45, metalness: 0.25 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.48, metalness: 0.72 });
    const teakMat = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#5c381f'), roughness: 0.76 });
    const canopyMat = new THREE.MeshStandardMaterial({
      map: this.textures.corrugatedRoof('#32537a', [10, 2]),
      roughness: 0.46,
      metalness: 0.4,
      side: THREE.DoubleSide,
    });
    const laneMat = new THREE.MeshBasicMaterial({ color: 0xe6be46 });

    // Wide asphalt highway bus bay lane stretching cleanly THROUGH both mountain tunnels!
    const laneZ = sz - 8.3;
    const road = new THREE.Mesh(new THREE.BoxGeometry(176, 0.14, 9.2), asphaltMat);
    road.position.set(sx, 0.06, laneZ);
    road.receiveShadow = true;
    st.add(road);

    for (let dx = -82; dx <= 82; dx += 6.5) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.22), laneMat);
      dash.position.set(sx + dx, 0.14, laneZ);
      st.add(dash);
    }

    // West & East Highway Mountain Tunnels cleanly outside the circular village ring (x = ±52)!
    this._buildMountainTunnel(group, sx - 52, laneZ, 9.0, 6.8, +1, 'BETMA WEST PASS', preset);
    this._buildMountainTunnel(group, sx + 52, laneZ, 9.0, 6.8, -1, 'INDORE HIGHWAY', preset);

    // Spacious widened raised passenger boarding bay platform
    const platLen = 40;
    const platDepth = 11.2;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(platLen, 0.85, platDepth), concreteMat);
    plat.position.set(sx, 0.42, sz);
    plat.receiveShadow = true;
    st.add(plat);

    // Yellow curb edge safety strip
    const curb = new THREE.Mesh(new THREE.BoxGeometry(platLen, 0.05, 0.56), laneMat);
    curb.position.set(sx, 0.86, sz - platDepth / 2 + 0.4);
    st.add(curb);

    // Sloped access ramp on west side
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 6.4), concreteMat);
    ramp.position.set(sx - platLen / 2 - 3.1, 0.14, sz + 1.4);
    ramp.rotation.z = 0.125;
    st.add(ramp);

    // Grand TALL blue shelter canopy over Bay 1 (doubled airy clearance up to 10.6m!)
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(30.0, 0.3, 8.2), canopyMat);
    canopy.position.set(sx + 1.0, 13.8, sz - 0.8);
    canopy.rotation.x = 0.07;
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(30.2, 0.46, 0.2), blueTrimMat);
    fascia.position.set(sx + 1.0, 13.36, sz - 4.82);
    st.add(canopy, fascia);
    for (let px = sx - 11; px <= sx + 13; px += 6.0) {
      const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.52, 8), ironMat);
      pBase.position.set(px, 1.11, sz + 1.1);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 12.8, 10), ironMat);
      p.position.set(px, 7.35, sz + 1.1);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), ironMat);
      brace.position.set(px, 12.45, sz + 0.1);
      brace.rotation.x = 0.72;
      st.add(pBase, p, brace);
      this._addCylCollider(px, sz + 1.1, 0.46, 14.0, 'iron');
    }

    // SOARING HIGH-CEILING Bus Stand Ticket Office (~23.4m grand terminal hall!)
    const officeX = sx - 4.0;
    const officeZ = sz + 5.8;
    const offBase = new THREE.Mesh(new THREE.BoxGeometry(14.8, 5.0, 6.2), brickMat);
    offBase.position.set(officeX, 3.35, officeZ);
    const offUpper = new THREE.Mesh(new THREE.BoxGeometry(14.5, 14.0, 6.0), plasterMat);
    offUpper.position.set(officeX, 13.05, officeZ);
    const offMidBand = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.44, 6.4), blueTrimMat);
    offMidBand.position.set(officeX, 5.95, officeZ);
    const offBand = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.65, 6.4), blueTrimMat);
    offBand.position.set(officeX, 20.25, officeZ);
    const offParapet = new THREE.Mesh(new THREE.BoxGeometry(14.8, 2.2, 6.2), plasterMat);
    offParapet.position.set(officeX, 21.6, officeZ);
    const offCrown = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.48, 6.5), blueTrimMat);
    offCrown.position.set(officeX, 22.9, officeZ);
    st.add(offBase, offUpper, offMidBand, offBand, offParapet, offCrown);

    // Tall upper-story arched heritage windows on the soaring terminal facade
    [-4.8, -1.6, 1.6, 4.8].forEach((wx) => {
      const uWin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.6, 0.16), new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.45, metalness: 0.25 }));
      uWin.position.set(officeX + wx, 14.6, officeZ - 3.02);
      const uFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.3), plasterMat);
      uFrame.position.set(officeX + wx, 12.75, officeZ - 3.1);
      st.add(uWin, uFrame);
    });

    // High-ceiling ticket counter opening + raised awning + visible Ticket Clerk (reachable ground level)
    const winRecess = new THREE.Mesh(new THREE.BoxGeometry(2.85, 3.65, 0.16), new THREE.MeshStandardMaterial({ color: 0x22201d, roughness: 0.9 }));
    winRecess.position.set(officeX + 2.4, 3.76, officeZ - 3.06);
    const winLedge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.65), concreteMat);
    winLedge.position.set(officeX + 2.4, 1.94, officeZ - 3.3);
    const awning = this._createAwningBox(3.5, 1.35, '#1a4173', '#f2e8d4');
    awning.position.set(officeX + 2.4, 6.25, officeZ - 3.55);
    awning.rotation.y = Math.PI;
    // Ticket Clerk
    const clerk = new THREE.Group();
    clerk.position.set(officeX + 2.4, 2.02, officeZ - 3.14);
    const cBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.26), new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.72 }));
    cBody.position.y = 0.34;
    const cTie = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.28), blueTrimMat);
    cTie.position.y = 0.36;
    const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), new THREE.MeshStandardMaterial({ color: 0xc9926c, roughness: 0.62 }));
    cHead.position.y = 0.82;
    const cCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12), blueTrimMat);
    cCap.position.y = 0.99;
    clerk.add(cBody, cTie, cHead, cCap);
    st.add(clerk, winRecess, winLedge, awning);

    for (let bi = -0.96; bi <= 1.0; bi += 0.38) {
      if (Math.abs(bi) < 0.25) {
        const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.75, 6), ironMat);
        sb.position.set(officeX + 2.4 + bi, 4.03, officeZ - 3.26);
        st.add(sb);
      } else {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.48, 6), ironMat);
        bar.position.set(officeX + 2.4 + bi, 3.69, officeZ - 3.26);
        st.add(bar);
      }
    }

    const ticketSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.78, 0.16),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('BUS TICKETS', '#d9b120', '#16202c', '#16202c', 'To Indore Express'),
      })
    );
    ticketSign.rotation.y = Math.PI;
    ticketSign.position.set(officeX + 2.4, 7.15, officeZ - 3.12);

    const standSign = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 2.0),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard(`${cityName.toUpperCase()} BUS STAND`, '#1a4173', '#f2e8d4', '#d9a941', 'Bay 1 · Indore AC Express'),
      })
    );
    standSign.rotation.y = Math.PI;
    standSign.position.set(officeX, 9.65, officeZ - 3.06);
    st.add(ticketSign, standSign);
    this._addBoxCollider(officeX, officeZ, 7.55, 3.25, 23.4, 'brick');

    // Waiting benches & 2x taller Bay 1 sign post (with solid colliders!)
    [-11.5, -1.0, 9.5].forEach((bx) => {
      const bench = this._createWoodenBench(2.8, teakMat, ironMat);
      bench.position.set(sx + bx, 0.85, sz + 1.85);
      st.add(bench);
      this._addBoxCollider(sx + bx, sz + 1.85, 1.4, 0.36, 1.9, 'wood');
    });
    const busPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 8.2, 8), blueTrimMat);
    busPost.position.set(sx + 16.2, 4.9, sz - 3.5);
    const busBadge = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.32, 0.18),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('BAY 1', '#1a4173', '#fff6e0', '#d9a941', 'INDORE BUS'),
      })
    );
    busBadge.position.set(sx + 16.2, 8.85, sz - 3.5);
    st.add(busPost, busBadge);
    this._addCylCollider(sx + 16.2, sz - 3.5, 0.32, 9.8, 'iron');

    if (lit) {
      const l = new THREE.PointLight(0xf3d49b, 3.2, 26, 2);
      l.position.set(sx, 9.2, sz - 0.5);
      st.add(l);
    }

    group.add(st);
  }

  // ------------------------------------------------------------------
  // FINELY DETAILED INDIAN RAILWAYS STATION (Indore / Khandwa / Jalandhar)
  // ------------------------------------------------------------------

  _buildDetailedRailwayStation(group, pos, cityName, preset) {
    const lit = preset.lampsOn;
    const sx = pos.x;
    const sz = pos.z;
    const st = new THREE.Group();
    st.name = `Station_${cityName}`;

    const concreteMat = new THREE.MeshStandardMaterial({
      map: this.textures.platformConcrete([16, 2]),
      roughness: 0.9,
    });
    const ballastMat = new THREE.MeshStandardMaterial({
      map: this.textures.ballastGravel([26, 4]),
      roughness: 0.96,
    });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.45, metalness: 0.78 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x828b94, roughness: 0.3, metalness: 0.88 });
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.92 });
    const brickMat = new THREE.MeshStandardMaterial({ map: this.textures.brick('#8a3e2e', [4, 2]), roughness: 0.88 });
    const plasterMat = new THREE.MeshStandardMaterial({ color: 0xe6dac3, roughness: 0.84 });
    const roofTileMat = new THREE.MeshStandardMaterial({ map: this.textures.terracottaTiles('#8c3d28', [4, 2]), roughness: 0.82 });
    const canopyMat = new THREE.MeshStandardMaterial({
      map: this.textures.corrugatedRoof('#4d5763', [12, 2]),
      roughness: 0.54,
      metalness: 0.48,
      side: THREE.DoubleSide,
    });
    const teakMat = new THREE.MeshStandardMaterial({ map: this.textures.woodGrain('#5c381f'), roughness: 0.76 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd2, roughness: 0.25, metalness: 0.86 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc29332, roughness: 0.3, metalness: 0.82 });

    // Gravel ballast bed extending straight THROUGH both mountain tunnels!
    const trackZ = sz - 8.5;
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(184, 0.26, 13.0), ballastMat);
    ballast.position.set(sx, 0.1, trackZ - 2.4);
    ballast.receiveShadow = true;
    st.add(ballast);

    // Twin railway tracks (main line + passing siding) with sleepers & clips
    [trackZ, trackZ - 5.4].forEach((tz) => {
      [-1.1, 1.1].forEach((offset) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(184, 0.18, 0.14), railMat);
        rail.position.set(sx, 0.33, tz + offset);
        st.add(rail);
      });
      for (let x = sx - 89; x <= sx + 89; x += 2.0) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 2.8), tieMat);
        tie.position.set(x, 0.24, tz);
        st.add(tie);
      }
    });

    // West & East carved-stone Mountain Tunnels spanning BOTH railway tracks!
    this._buildMountainTunnel(group, sx - 56, trackZ - 2.7, 12.2, 7.2, +1, `${cityName.toUpperCase()} WEST TUNNEL`, preset);
    this._buildMountainTunnel(group, sx + 56, trackZ - 2.7, 12.2, 7.2, -1, 'BDAY EXP TUNNEL', preset);

    // Spacious widened raised concrete Platform 1 + stone edge coping
    const platLen = 54;
    const platDepth = 11.2;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(platLen, 0.85, platDepth), concreteMat);
    plat.position.set(sx, 0.42, sz);
    plat.receiveShadow = true;
    st.add(plat);

    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(platLen + 0.1, 0.14, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xb9b2a7, roughness: 0.85 })
    );
    coping.position.set(sx, 0.82, sz - platDepth / 2 + 0.24);
    st.add(coping);

    // Yellow tactile safety strip along track edge
    const yellowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(platLen, 0.04, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xd9b120, roughness: 0.78 })
    );
    yellowStrip.position.set(sx, 0.86, sz - platDepth / 2 + 0.58);
    st.add(yellowStrip);

    // Walkable sloped access ramp on the west side with iron handrails
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.85, 6.2), concreteMat);
    ramp.position.set(sx - platLen / 2 - 3.3, 0.14, sz + 1.4);
    ramp.rotation.z = 0.118;
    ramp.receiveShadow = true;
    st.add(ramp);
    [-1.4, 4.2].forEach((rz) => {
      const hr = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 0.08), ironMat);
      hr.position.set(sx - platLen / 2 - 3.3, 1.38, sz + rz);
      hr.rotation.z = 0.118;
      st.add(hr);
    });

    // SOARING HIGH-CEILING Cantilevered Steel Truss Canopy Roof (raised 10.8m → 14.0m!)
    const canopyL = new THREE.Mesh(new THREE.BoxGeometry(40.0, 0.28, 5.2), canopyMat);
    canopyL.position.set(sx, 14.0, sz - 3.1);
    canopyL.rotation.x = -0.14;
    canopyL.castShadow = true;
    const canopyR = new THREE.Mesh(new THREE.BoxGeometry(40.0, 0.28, 5.2), canopyMat);
    canopyR.position.set(sx, 14.0, sz + 1.6);
    canopyR.rotation.x = 0.14;
    canopyR.castShadow = true;
    const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(40.2, 0.34, 0.46), ironMat);
    ridgeCap.position.set(sx, 14.45, sz - 0.75);
    st.add(canopyL, canopyR, ridgeCap);

    // Scalloped edge fascia beams
    [-5.55, 4.05].forEach((fz) => {
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(40.0, 0.46, 0.16), new THREE.MeshStandardMaterial({ color: 0x3b4d5e, roughness: 0.6, metalness: 0.5 }));
      fascia.position.set(sx, 13.55, sz + fz);
      st.add(fascia);
    });

    for (let px = sx - 16; px <= sx + 16; px += 8) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 12.8, 10), ironMat);
      col.position.set(px, 7.35, sz + 0.9);
      const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.52, 8), ironMat);
      colBase.position.set(px, 1.12, sz + 0.9);
      const truss = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 9.2), ironMat);
      truss.position.set(px, 13.55, sz - 0.75);
      // Decorative wrought-iron diagonal knee brackets
      const braceF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.14), ironMat);
      braceF.position.set(px, 12.55, sz - 0.2);
      braceF.rotation.x = 0.72;
      const braceB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), ironMat);
      braceB.position.set(px, 12.55, sz + 1.95);
      braceB.rotation.x = -0.68;
      // Scrollwork ring inside bracket
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 6, 12), ironMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(px, 12.95, sz - 0.35);
      st.add(col, colBase, truss, braceF, braceB, ring);
      this._addCylCollider(px, sz + 0.9, 0.44, 14.0, 'iron');
    }

    // Hanging overhead Platform Indicator Board ("PF 1")
    const pfBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.12, 0.18),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('PF 1', '#1a2736', '#f2e2b5', '#d9b120', 'UP / DOWN'),
      })
    );
    pfBoard.position.set(sx - 8, 10.2, sz - 1.8);
    [-0.85, 0.85].forEach((rx) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 3.3, 6), ironMat);
      rod.position.set(sx - 8 + rx, 12.0, sz - 1.8);
      st.add(rod);
    });
    st.add(pfBoard);

    // Hanging circular brass-rimmed platform clock beneath soaring canopy
    const clkRim = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.3, 20), ironMat);
    clkRim.rotation.z = Math.PI / 2;
    clkRim.position.set(sx, 10.25, sz - 1.8);
    const clkBezel = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.06, 8, 24), brassMat);
    clkBezel.rotation.y = Math.PI / 2;
    clkBezel.position.set(sx + 0.15, 10.25, sz - 1.8);
    const dialMat = new THREE.MeshBasicMaterial({ map: this.textures.clockDial() });
    const d1 = new THREE.Mesh(new THREE.CircleGeometry(0.74, 18), dialMat);
    d1.rotation.y = Math.PI / 2;
    d1.position.set(sx + 0.16, 10.25, sz - 1.8);
    const d2 = d1.clone();
    d2.rotation.y = -Math.PI / 2;
    d2.position.x = sx - 0.16;
    const d2Bezel = clkBezel.clone();
    d2Bezel.position.x = sx - 0.15;
    [-0.22, 0.22].forEach((rz) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 6), ironMat);
      rod.position.set(sx, 12.05, sz - 1.8 + rz);
      st.add(rod);
    });
    st.add(clkRim, clkBezel, d2Bezel, d1, d2);

    // SOARING HIGH-CEILING Station Master's / Ticket Building (~26.0m grand junction hall!)
    const officeX = sx - 4;
    const officeZ = sz + 5.8;
    const offBase = new THREE.Mesh(new THREE.BoxGeometry(15.2, 5.0, 6.2), brickMat);
    offBase.position.set(officeX, 3.35, officeZ);
    const offBand = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.4, 6.45), plasterMat);
    offBand.position.set(officeX, 5.95, officeZ);
    const offUpper = new THREE.Mesh(new THREE.BoxGeometry(15.0, 14.2, 6.0), plasterMat);
    offUpper.position.set(officeX, 13.15, officeZ);
    const offCornice = new THREE.Mesh(new THREE.BoxGeometry(15.7, 0.56, 6.65), plasterMat);
    offCornice.position.set(officeX, 20.5, officeZ);
    const offRoof = new THREE.Mesh(new THREE.ConeGeometry(11.4, 5.2, 4), roofTileMat);
    offRoof.rotation.y = Math.PI / 4;
    offRoof.scale.set(1.12, 1, 0.6);
    offRoof.position.set(officeX, 23.25, officeZ);
    // Corner pilasters spanning full soaring upper hall
    [-7.4, -2.5, 2.5, 7.4].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 14.4, 0.32), plasterMat);
      pil.position.set(officeX + px, 13.15, officeZ - 3.08);
      st.add(pil);
    });
    // Tall arched heritage upper windows
    [-5.0, 0.0, 5.0].forEach((wx) => {
      const uWin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.8, 0.16), new THREE.MeshStandardMaterial({ color: 0x243242, roughness: 0.42, metalness: 0.25 }));
      uWin.position.set(officeX + wx, 14.8, officeZ - 3.04);
      const uSill = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 0.34), plasterMat);
      uSill.position.set(officeX + wx, 12.85, officeZ - 3.12);
      st.add(uWin, uSill);
    });
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.1, 0.24), teakMat);
    door.position.set(officeX - 3.6, 2.4, officeZ - 3.08);
    // High-ceiling recessed ticket window with extended iron grille bars, raised awning, visible Ticket Clerk & TICKETS sign
    const winRecess = new THREE.Mesh(new THREE.BoxGeometry(2.85, 3.65, 0.16), new THREE.MeshStandardMaterial({ color: 0x26201a, roughness: 0.9 }));
    winRecess.position.set(officeX + 2.4, 3.76, officeZ - 3.06);
    const winLedge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.65), concreteMat);
    winLedge.position.set(officeX + 2.4, 1.94, officeZ - 3.3);
    const ticketAwning = this._createAwningBox(3.5, 1.35, '#7c2b1e', '#f2e8d4');
    ticketAwning.position.set(officeX + 2.4, 6.25, officeZ - 3.55);
    ticketAwning.rotation.y = Math.PI;
    // Ticket Clerk visible inside window opening
    const clerk = new THREE.Group();
    clerk.position.set(officeX + 2.4, 2.02, officeZ - 3.14);
    const clerkTorso = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.62, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.72 })
    );
    clerkTorso.position.y = 0.34;
    const clerkTie = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.36, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x1d406b, roughness: 0.65 })
    );
    clerkTie.position.y = 0.36;
    const clerkHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xc9926c, roughness: 0.62 })
    );
    clerkHead.position.y = 0.82;
    const clerkCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0x1b2d47, roughness: 0.65 })
    );
    clerkCap.position.y = 0.99;
    const capBrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.04, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x12161d, roughness: 0.5 })
    );
    capBrim.position.set(0, 0.93, -0.18);
    clerk.add(clerkTorso, clerkTie, clerkHead, clerkCap, capBrim);
    st.add(clerk);
    // Warm subtle counter lamp inside high booth
    const boothGlow = new THREE.PointLight(0xffe1a6, 2.4, 8.5, 2);
    boothGlow.position.set(officeX + 2.4, 4.9, officeZ - 3.45);
    st.add(boothGlow);
    // Iron grille bars leaving a wide pass-through slot at bottom for handing tickets
    for (let bi = -0.96; bi <= 1.0; bi += 0.38) {
      if (Math.abs(bi) < 0.25) {
        const shortBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.75, 6), ironMat);
        shortBar.position.set(officeX + 2.4 + bi, 4.03, officeZ - 3.26);
        st.add(shortBar);
      } else {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.48, 6), ironMat);
        bar.position.set(officeX + 2.4 + bi, 3.69, officeZ - 3.26);
        st.add(bar);
      }
    }
    const ticketSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.78, 0.16),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('TICKETS HERE', '#d9b120', '#16202c', '#16202c', 'BDAY EXP Counter'),
      })
    );
    ticketSign.rotation.y = Math.PI;
    ticketSign.position.set(officeX + 2.4, 7.15, officeZ - 3.12);
    const offSign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 1.85),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('STATION MASTER', '#1e2c3a', '#e6dac3', '#c29332', 'Tickets & Timetable'),
      })
    );
    offSign.rotation.y = Math.PI;
    offSign.position.set(officeX, 9.65, officeZ - 3.08);
    st.add(offBase, offBand, offUpper, offCornice, offRoof, door, winRecess, winLedge, ticketAwning, ticketSign, offSign);
    this._addBoxCollider(officeX, officeZ, 7.75, 3.25, 26.0);

    // Grand Yellow-and-Black Indian Railways Junction Nameboard (2x taller!)
    const jnSign = new THREE.Group();
    jnSign.position.set(sx + 19.5, 0.85, sz + 0.8);
    [-3.2, 3.2].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 5.8, 8), ironMat);
      p.position.set(px, 2.9, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), brassMat);
      cap.position.set(px, 5.9, 0);
      jnSign.add(p, cap);
    });
    const jnBoard = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 2.1, 0.28),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard(`${cityName.toUpperCase()} JN.`, '#d9b120', '#14171a', '#14171a', 'Indian Railways · Platform 1'),
        roughness: 0.65,
      })
    );
    jnBoard.position.set(0, 5.1, 0);
    jnSign.add(jnBoard);
    st.add(jnSign);

    // Taller Stainless Steel Platform Water Cooler Kiosk
    const wcX = sx - 18.0;
    const wcZ = sz + 2.2;
    const wcBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 1.6), brickMat);
    wcBase.position.set(wcX, 1.52, wcZ);
    const wcBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.2, 1.25), steelMat);
    wcBody.position.set(wcX, 3.3, wcZ);
    const wcTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 1.35), ironMat);
    wcTop.position.set(wcX, 4.45, wcZ);
    const wcSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 0.56),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('DRINKING WATER', '#1c4f75', '#f4f7fa', '#f4f7fa'),
      })
    );
    wcSign.rotation.y = Math.PI;
    wcSign.position.set(wcX, 3.85, wcZ - 0.64);
    [-0.36, 0.36].forEach((tx) => {
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6), brassMat);
      tap.rotation.x = Math.PI / 2;
      tap.position.set(wcX + tx, 2.55, wcZ - 0.72);
      st.add(tap);
    });
    st.add(wcBase, wcBody, wcTop, wcSign);
    this._addBoxCollider(wcX, wcZ, 1.1, 0.85, 4.6, 'iron');

    // Slatted Teak & Cast-Iron Platform Benches spread across widened platform (with solid colliders!)
    [-12, -1, 11].forEach((bx) => {
      const bench = this._createWoodenBench(2.8, teakMat, ironMat);
      bench.position.set(sx + bx, 0.85, sz + 1.95);
      st.add(bench);
      this._addBoxCollider(sx + bx, sz + 1.95, 1.4, 0.36, 1.9, 'wood');
    });

    // Stacked Vintage Luggage Trunks & Wooden Cargo Crates (solid!)
    const trunk1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.6, 0.76),
      new THREE.MeshStandardMaterial({ color: 0x385869, roughness: 0.52, metalness: 0.55 })
    );
    trunk1.position.set(sx + 6.5, 1.15, sz + 2.0);
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), teakMat);
    crate1.position.set(sx + 7.75, 1.32, sz + 2.1);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), teakMat);
    crate2.position.set(sx + 7.7, 2.14, sz + 2.1);
    crate2.rotation.y = 0.25;
    st.add(trunk1, crate1, crate2);
    this._addBoxCollider(sx + 7.1, sz + 2.05, 1.25, 0.6, 2.6, 'wood');

    // Traditional Semaphore Railway Signal Post (west end of tracks)
    const sigX = sx - 28.0;
    const sigZ = sz - 6.0;
    const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 11.4, 8), ironMat);
    sigPole.position.set(sigX, 5.7, sigZ);
    const sigArmRed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.1), new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.55 }));
    sigArmRed.position.set(sigX + 1.0, 10.2, sigZ);
    sigArmRed.rotation.z = -0.35;
    const sigStripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.12), new THREE.MeshBasicMaterial({ color: 0xf4f0e8 }));
    sigStripe.position.set(sigX + 1.45, 10.03, sigZ);
    sigStripe.rotation.z = -0.35;
    const sigLamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: lit ? 0x57d478 : 0x3b8a52 }));
    sigLamp.position.set(sigX, 10.2, sigZ + 0.18);
    st.add(sigPole, sigArmRed, sigStripe, sigLamp);

    // Grand Tall Pedestrian Foot-Over-Bridge (FOB) clearing the taller canopy cleanly!
    const fobX = sx + 22.5;
    [-7.8, 3.8].forEach((fz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.7, 12.6, 1.7), ironMat);
      pier.position.set(fobX, 6.3, sz + fz - 5.2);
      st.add(pier);
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.34, 14.8), ironMat);
    deck.position.set(fobX, 12.4, sz - 7.2);
    st.add(deck);
    [-1.45, 1.45].forEach((rx) => {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 14.8), ironMat);
      topRail.position.set(fobX + rx, 13.95, sz - 7.2);
      st.add(topRail);
      // Cross-braced lattice diagonal bays
      for (let dz = -6.6; dz <= 5.6; dz += 2.2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.65, 0.12), ironMat);
        post.position.set(fobX + rx, 13.2, sz - 7.2 + dz);
        const diag1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.55, 0.07), ironMat);
        diag1.position.set(fobX + rx, 13.2, sz - 7.2 + dz + 1.1);
        diag1.rotation.x = 0.88;
        const diag2 = diag1.clone();
        diag2.rotation.x = -0.88;
        st.add(post, diag1, diag2);
      }
    });
    // Platform staircase descending onto Platform 1
    const stair = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 12.4), ironMat);
    stair.position.set(fobX, 6.6, sz + 3.0);
    stair.rotation.x = -0.96;
    st.add(stair);

    // Subtle warm platform lamp under canopy if sunset/night
    if (lit) {
      const pLight = new THREE.PointLight(0xf3d49b, 3.0, 22, 2);
      pLight.position.set(sx, 6.7, sz - 0.5);
      st.add(pLight);
    }

    st.traverse((m) => {
      if (m.isMesh && !m.material?.transparent) {
        m.receiveShadow = true;
      }
    });
    group.add(st);
  }

  _buildEastwoodStringLights(group) {
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x222225 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xf7e1a0 });
    // Graceful radial canopy of warm string lights radiating from the central Gazebo out to lamp ring!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(a) * 5.6, 5.75, Math.cos(a) * 5.6),
        new THREE.Vector3(Math.sin(a) * 10.2, 4.95, Math.cos(a) * 10.2),
        new THREE.Vector3(Math.sin(a) * 14.3, 5.15, Math.cos(a) * 14.3),
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.024, 5, false), wireMat));
      for (let k = 1; k < 7; k++) {
        const pt = curve.getPoint(k / 7);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), bulbMat);
        bulb.position.copy(pt);
        group.add(bulb);
      }
    }
  }

  // ------------------------------------------------------------------
  // INTRICATE 3D LANDMARKS & ARCHITECTURAL STRUCTURES
  // ------------------------------------------------------------------

  _buildLandmark(lm, lit) {
    const sandMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#cfa174'),
      bumpMap: this.textures.sandstoneBump(),
      bumpScale: 0.045,
      roughness: 0.86,
    });
    const deepSandMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#b68152'),
      bumpMap: this.textures.sandstoneBump(),
      bumpScale: 0.05,
      roughness: 0.88,
    });
    const whiteStone = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone('#e3ddd0'),
      bumpMap: this.textures.sandstoneBump(),
      bumpScale: 0.035,
      roughness: 0.8,
    });
    const creamPlaster = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.84 });
    const brickMat = new THREE.MeshStandardMaterial({
      map: this.textures.brick('#8f4030', [4, 2]),
      roughness: 0.88,
    });
    const darkWood = new THREE.MeshStandardMaterial({
      map: this.textures.woodGrain('#4e301d'),
      roughness: 0.78,
    });
    const teakMat = new THREE.MeshStandardMaterial({
      map: this.textures.woodGrain('#6a4024'),
      roughness: 0.74,
    });
    const tileRoof = new THREE.MeshStandardMaterial({
      map: this.textures.terracottaTiles('#91432b', [4, 2]),
      roughness: 0.84,
    });
    const shutterGreen = new THREE.MeshStandardMaterial({ color: 0x3b6356, roughness: 0.75 });
    const shutterBlue = new THREE.MeshStandardMaterial({ color: 0x2f5370, roughness: 0.75 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: lit ? 0xe7cfa1 : 0x7c95aa,
      roughness: 0.18,
      metalness: 0.25,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89935, roughness: 0.26, metalness: 0.86 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87442, roughness: 0.34, metalness: 0.76 });
    const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xd96b14, roughness: 0.82 });
    const yellowFlower = new THREE.MeshStandardMaterial({ color: 0xe6b422, roughness: 0.8 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.46, metalness: 0.76 });
    const saffronFlag = new THREE.MeshStandardMaterial({ color: 0xd95f18, roughness: 0.82, side: THREE.DoubleSide });

    const g = new THREE.Group();
    let collider = null;

    switch (lm.type) {
      case 'gurudwara_betma': {
        // Gurudwara Betma Sahib (Sri Charan Paduka Sahib / Square Baoli Sarovar)
        const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.36, metalness: 0.04 });
        const stepMarble = new THREE.MeshStandardMaterial({ color: 0xe6e0d5, roughness: 0.45 });
        const goldTrim = new THREE.MeshStandardMaterial({ color: 0xc89935, roughness: 0.24, metalness: 0.88 });
        const saffronCloth = new THREE.MeshStandardMaterial({ color: 0xe66d14, roughness: 0.78, side: THREE.DoubleSide });

        // Wide white-marble parikrama courtyard base
        const court = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.34, 20.5), marbleMat);
        court.position.set(0, 0.17, 2.2);
        g.add(court);

        // === 10m × 10m SQUARE STEPPED MARBLE SAROVAR POND (local center: 0, 6.4) ===
        const pondZ = 6.4;
        const bedFloor = new THREE.Mesh(
          new THREE.BoxGeometry(8.5, 0.14, 8.5),
          new THREE.MeshStandardMaterial({ color: 0x0f515e, roughness: 0.8 })
        );
        bedFloor.position.set(0, 0.14, pondZ);
        g.add(bedFloor);

        // Outer wide marble coping frame (4 walls forming crisp 10×10 square rim)
        const rimThick = 0.85;
        const rimH = 0.56;
        const rimN = new THREE.Mesh(new THREE.BoxGeometry(10.8, rimH, rimThick), marbleMat);
        rimN.position.set(0, rimH / 2, pondZ + 4.95);
        const rimS = rimN.clone();
        rimS.position.z = pondZ - 4.95;
        const rimE = new THREE.Mesh(new THREE.BoxGeometry(rimThick, rimH, 9.2), marbleMat);
        rimE.position.set(4.95, rimH / 2, pondZ);
        const rimW = rimE.clone();
        rimW.position.x = -4.95;
        g.add(rimN, rimS, rimE, rimW);

        // 3 descending stepped marble ghat ledges on ALL 4 SIDES of the square pond!
        [0, 1, 2].forEach((si) => {
          const halfSpan = 4.32 - si * 0.34;
          const sy = 0.42 - si * 0.12;
          const dW = 0.34;
          const sN = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + dW, 0.14, dW), stepMarble);
          sN.position.set(0, sy, pondZ + halfSpan);
          const sS = sN.clone();
          sS.position.z = pondZ - halfSpan;
          const sE = new THREE.Mesh(new THREE.BoxGeometry(dW, 0.14, halfSpan * 2 - dW), stepMarble);
          sE.position.set(halfSpan, sy, pondZ);
          const sW = sE.clone();
          sW.position.x = -halfSpan;
          g.add(sN, sS, sE, sW);
        });

        // Translucent shimmering turquoise water surface inside the square ghat steps
        const water = new THREE.Mesh(
          new THREE.BoxGeometry(8.35, 0.1, 8.35),
          new THREE.MeshPhysicalMaterial({
            color: 0x2494ad,
            roughness: 0.08,
            metalness: 0.12,
            transparent: true,
            opacity: 0.62,
            clearcoat: 1.0,
          })
        );
        water.position.set(0, 0.41, pondZ);
        g.add(water);

        // Corner marble bollards with brass finials around square Sarovar
        [[-5.0, pondZ - 5.0], [5.0, pondZ - 5.0], [-5.0, pondZ + 5.0], [5.0, pondZ + 5.0]].forEach(([bx, bz]) => {
          const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.98, 10), marbleMat);
          bol.position.set(bx, 0.72, bz);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), goldTrim);
          cap.position.set(bx, 1.3, bz);
          g.add(bol, cap);
        });

        // 2 peaceful seated devotees on the East & West stepped shores
        [[-4.7, pondZ + 0.6, Math.PI / 2, 0xf2e4c9, 0xd96e26], [4.7, pondZ - 0.8, -Math.PI / 2, 0xe8d9ec, 0x1e4c6b]].forEach(([dx, dz, rot, robeCol, turbCol]) => {
          const dev = new THREE.Group();
          dev.position.set(dx, 0.46, dz);
          dev.rotation.y = rot;
          const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.62, 10), new THREE.MeshStandardMaterial({ color: robeCol, roughness: 0.78 }));
          torso.position.y = 0.42;
          const lap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.46), new THREE.MeshStandardMaterial({ color: robeCol, roughness: 0.8 }));
          lap.position.set(0, 0.14, 0.16);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: 0xc9926c, roughness: 0.65 }));
          head.position.y = 0.88;
          const turb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: turbCol, roughness: 0.76 }));
          turb.scale.set(1.06, 0.78, 1.06);
          turb.position.y = 0.98;
          dev.add(torso, lap, head, turb);
          g.add(dev);
        });

        // === 14 COLORFUL ANIMATED SWIMMING FISH INSIDE THE SQUARE SAROVAR ===
        const fishGroup = new THREE.Group();
        fishGroup.position.set(0, 0.34, pondZ);
        const fishPalette = [0xf97316, 0xfacc15, 0xef4444, 0xfef3c7, 0x38bdf8, 0xfb7185, 0xfb923c];
        for (let fi = 0; fi < 14; fi++) {
          const fg = new THREE.Group();
          const col = fishPalette[fi % fishPalette.length];
          const fMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.15 });
          const bodyLen = 0.22 + (fi % 3) * 0.05;
          const fBody = new THREE.Mesh(new THREE.SphereGeometry(bodyLen, 10, 8), fMat);
          fBody.scale.set(0.55, 0.58, 1.45);
          const tail = new THREE.Mesh(new THREE.ConeGeometry(bodyLen * 0.62, bodyLen * 1.1, 4), fMat);
          tail.rotation.x = Math.PI / 2;
          tail.scale.set(0.26, 1, 1);
          tail.position.z = -bodyLen * 1.65;
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, bodyLen * 0.45, bodyLen * 0.75), fMat);
          fin.position.set(0, bodyLen * 0.48, -0.02);
          fg.add(fBody, tail, fin);
          // Optional koi white spot on alternating fish
          if (fi % 2 === 0) {
            const spot = new THREE.Mesh(
              new THREE.SphereGeometry(bodyLen * 0.36, 7, 6),
              new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
            );
            spot.position.set(0, bodyLen * 0.36, 0.06);
            spot.scale.set(0.8, 0.45, 0.9);
            fg.add(spot);
          }
          const angle = (fi / 14) * Math.PI * 2;
          const rad = 1.0 + (fi % 3) * 0.95;
          fg.position.set(Math.cos(angle) * rad, (fi % 2 === 0 ? 0.03 : -0.03), Math.sin(angle) * rad);
          fg.rotation.y = angle + Math.PI / 2;
          fishGroup.add(fg);
          this.sarovarFish.push({
            mesh: fg,
            tail,
            x: fg.position.x,
            z: fg.position.z,
            y: fg.position.y,
            angle: angle + Math.PI / 2,
            speed: 0.85 + (fi % 4) * 0.24,
            turnTimer: 1 + (fi % 5) * 0.6,
            targetAngle: angle + Math.PI / 2,
            phase: fi * 0.7,
          });
        }
        this.sarovarFishGroup = fishGroup;
        g.add(fishGroup);

        // === MAIN WHITE-MARBLE SANCTUARY (TALL & STATELY) ===
        const sanctumBase = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.7, 7.6), marbleMat);
        sanctumBase.position.set(0, 0.65, -2.5);
        const hall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 6.2, 6.8), marbleMat);
        hall.position.set(0, 4.1, -2.5);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.36, 7.4), goldTrim);
        cornice.position.set(0, 7.25, -2.5);
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.85, 7.1), marbleMat);
        parapet.position.set(0, 7.82, -2.5);

        // Graceful arched Deori entrance portal facing the Sarovar
        const archFrame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.4, 0.45), goldTrim);
        archFrame.position.set(0, 3.0, 0.95);
        const archDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.38), new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.72 }));
        archDoor.position.set(0, 2.75, 1.06);
        [-3.4, 3.4].forEach((ax) => {
          const fl = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.1, 0.25), new THREE.MeshStandardMaterial({ color: 0xddd7cc, roughness: 0.55 }));
          fl.position.set(ax, 2.8, 0.92);
          const trim = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 0.32), goldTrim);
          trim.position.set(ax, 4.42, 0.95);
          g.add(fl, trim);
        });

        // Prominent central ribbed white Sikh onion dome + inverted lotus + gilded kalash
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.65, 1.35, 16), marbleMat);
        drum.position.set(0, 8.75, -2.5);
        const mainDome = new THREE.Mesh(new THREE.SphereGeometry(2.85, 22, 16), marbleMat);
        mainDome.scale.set(1, 1.12, 1);
        mainDome.position.set(0, 10.6, -2.5);
        const kalashBase = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.65, 12), goldTrim);
        kalashBase.rotation.x = Math.PI;
        kalashBase.position.set(0, 13.8, -2.5);
        const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), goldTrim);
        kalash.position.set(0, 14.35, -2.5);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.4, 8), goldTrim);
        spire.position.set(0, 15.25, -2.5);
        [[-4.3, -4.7], [4.3, -4.7], [-4.3, -0.3], [4.3, -0.3]].forEach(([cx, cz]) => {
          const ch = this._createChhatri(0.95, marbleMat, goldTrim);
          ch.position.set(cx, 8.2, cz);
          g.add(ch);
        });

        // Iconic tall saffron-wrapped Nishan Sahib flagpole with Khanda emblem
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 14.5, 10), saffronCloth);
        pole.position.set(7.8, 7.6, 2.0);
        const poleBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 1.4), marbleMat);
        poleBase.position.set(7.8, 0.65, 2.0);
        const nishanFlag = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.2, 3), saffronCloth);
        nishanFlag.rotation.z = -Math.PI / 2;
        nishanFlag.position.set(9.3, 13.2, 2.0);
        const khanda = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 14), goldTrim);
        khanda.position.set(7.8, 15.1, 2.0);
        g.add(pole, poleBase, nishanFlag, khanda);

        // Crisp Gurudwara Nameboard
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(7.6, 1.38),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('GURUDWARA BETMA SAHIB', '#1a365d', '#fff4d6', '#d9a941', 'Charan Paduka · Square Sarovar'),
          })
        );
        sign.position.set(0, 6.25, 0.96);

        g.add(sanctumBase, hall, cornice, parapet, archFrame, archDoor, drum, mainDome, kalashBase, kalash, spire, sign);
        return {
          mesh: g,
          collider: null,
          extraColliders: [
            { shape: 'box', lx: 0, lz: -2.5, hw: 6.2, hd: 3.9, maxY: 16.0, mat: 'stone' },
            { shape: 'box', lx: 0, lz: pondZ, hw: 4.35, hd: 4.35, maxY: 0.7, mat: 'stone' },
            { shape: 'cyl', lx: 7.8, lz: 2.0, r: 0.5, maxY: 15.6, mat: 'iron' },
          ],
        };
      }

      case 'betma_mandir': {
        // Open-front walk-in Kundeshwar Mahadev Mandir displaying the sculpted Shivling & Nandi!
        const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.4 });
        const floor = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.26, 8.8), sandMat);
        floor.position.set(0, 0.13, 0);
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.4, 5.8, 0.55), deepSandMat);
        backWall.position.set(0, 3.05, -4.05);
        const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.8, 7.6), sandMat);
        sideL.position.set(-4.45, 3.05, -0.45);
        const sideR = sideL.clone();
        sideR.position.x = 4.45;
        g.add(floor, backWall, sideL, sideR);

        // Front carved pillars leaving wide open view to the Shivling & Nandi
        [-3.9, -2.3, 2.3, 3.9].forEach((px) => {
          const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.56), deepSandMat);
          pBase.position.set(px, 0.5, 3.35);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 4.9, 10), marbleMat);
          col.position.set(px, 3.1, 3.35);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.28, 0.6), brassMat);
          cap.position.set(px, 5.65, 3.35);
          g.add(pBase, col, cap);
        });

        // Nagara Shikhara spire + Amalaka + Kalash + swaying saffron flag
        const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.52, 9.2), sandMat);
        roof.position.set(0, 6.05, -0.1);
        const eave = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.16, 9.8), deepSandMat);
        eave.position.set(0, 5.8, -0.05);
        const shikharaMain = new THREE.Mesh(new THREE.ConeGeometry(3.45, 5.6, 8), sandMat);
        shikharaMain.position.set(0, 8.85, -1.25);
        const amalaka = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.22, 8, 12), deepSandMat);
        amalaka.rotation.x = Math.PI / 2;
        amalaka.position.set(0, 11.45, -1.25);
        const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), brassMat);
        kalash.position.set(0, 11.95, -1.25);
        const spirePin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.0, 8), brassMat);
        spirePin.position.set(0, 12.68, -1.25);
        const flagPivot = new THREE.Group();
        flagPivot.position.set(0.02, 12.95, -1.25);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.62), saffronFlag);
        flag.position.x = 0.65;
        flagPivot.add(flag);
        this.templeFlags.push({ pivot: flagPivot, phase: 0.4 });
        g.add(roof, eave, shikharaMain, amalaka, kalash, spirePin, flagPivot);

        // Brass temple bell visibly hanging straight down from the temple ceiling beam on a wrought chain!
        const bPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 12), brassMat);
        bPlate.position.set(0, 5.76, 2.65);
        g.add(bPlate);
        const bellPivot = new THREE.Group();
        bellPivot.position.set(0, 5.72, 2.65);
        for (let ci = 0; ci < 9; ci++) {
          const link = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 6, 10), brassMat);
          link.position.y = -0.11 - ci * 0.23;
          link.rotation.y = ci % 2 === 0 ? 0 : Math.PI / 2;
          bellPivot.add(link);
        }
        const bChainCore = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.15, 8), brassMat);
        bChainCore.position.y = -1.08;
        const bCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.16, 12), brassMat);
        bCrown.position.y = -2.22;
        const bBell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.44, 18), brassMat);
        bBell.position.y = -2.5;
        const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.036, 8, 20), brassMat);
        bRim.rotation.x = Math.PI / 2;
        bRim.position.y = -2.72;
        const bClapper = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), brassMat);
        bClapper.position.y = -2.78;
        bellPivot.add(bChainCore, bCrown, bBell, bRim, bClapper);
        g.add(bellPivot);
        this.templeBells.push({ pivot: bellPivot, swingAmp: 0, type: lm.type });

        // Marigold toran garland across open front
        for (let i = 0; i <= 12; i++) {
          const u = i / 12;
          const x = -3.6 + u * 7.2;
          const sag = Math.sin(u * Math.PI) * 0.5;
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), i % 2 === 0 ? marigoldMat : yellowFlower);
          bead.position.set(x, 5.52 - sag, 3.55);
          g.add(bead);
        }

        // Sculpted Kundeshwar Mahadev Shivling & resting Nandi bull inside!
        buildShivlingShrine(g, { marbleMat, animatedProps: this.animatedProps });

        // Interactive Brass Aarti Thali (orbits in front of Shivling when player waves Aarti!)
        const aartiPivot = this._createAartiThali(brassMat);
        aartiPivot.position.set(0, 2.55, 0.15);
        aartiPivot.visible = false;
        g.add(aartiPivot);
        this.templeAartis.push({ type: lm.type, group: aartiPivot, timer: 0, cx: 0, cy: 2.55, cz: 0.15 });

        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.8, 1.15),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('KUNDESHWAR MAHADEV', '#7c2d12', '#fff3cf', '#d4a437', 'Om Namah Shivaya · Walk In'),
          })
        );
        sign.position.set(0, 6.68, 4.35);
        g.add(sign);

        return {
          mesh: g,
          collider: null,
          extraColliders: [
            { lx: 0, lz: -4.05, hw: 4.8, hd: 0.45, maxY: 8 },
            { lx: -4.45, lz: -0.45, hw: 0.45, hd: 3.9, maxY: 8 },
            { lx: 4.45, lz: -0.45, hw: 0.45, hd: 3.9, maxY: 8 },
            { lx: 0, lz: -1.65, hw: 1.9, hd: 1.7, maxY: 5 },
          ],
        };
      }

      case 'football_ground': {
        const pitch = buildFootballGround();
        g.add(pitch.group);
        this.footballPitch = {
          landmark: lm,
          worldGroup: g,
          ball: pitch.ball,
          goalie: pitch.goalie,
          flags: pitch.flags,
        };
        return {
          mesh: g,
          collider: null,
          extraColliders: [],
        };
      }

      case 'chai_stall': {
        // Raised brick plinth & TALL wainscot back wall (~5.5m shed roof!)
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 5.4), brickMat);
        plinth.position.set(0, 0.12, 0.2);
        const back = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.0, 3.6), brickMat);
        back.position.set(0, 2.62, -0.7);
        const backUpper = new THREE.Mesh(new THREE.BoxGeometry(6.85, 2.9, 3.65), creamPlaster);
        backUpper.position.set(0, 3.68, -0.7);
        const counter = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.22, 1.35), darkWood);
        counter.position.set(0, 0.72, 1.68);
        const counterTop = new THREE.Mesh(new THREE.BoxGeometry(6.85, 0.1, 1.55), teakMat);
        counterTop.position.set(0, 1.34, 1.68);
        // Tall sloped corrugated roof with fascia beams & knee braces
        const roof = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.22, 5.9), tileRoof);
        roof.position.set(0, 5.45, 0.55);
        roof.rotation.x = 0.16;
        const fascia = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.26, 0.14), darkWood);
        fascia.position.set(0, 5.0, 3.4);
        [-3.25, 0, 3.25].forEach((px) => {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.9, 0.2), darkWood);
          p.position.set(px, 2.58, 2.65);
          g.add(p);
          const brace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.11), darkWood);
          brace.position.set(px, 4.55, 2.32);
          brace.rotation.x = 0.65;
          g.add(brace);
        });
        // Display shelf with snack jars & stacked clay kulhad cups
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 0.6), teakMat);
        shelf.position.set(0.6, 2.35, 1.15);
        [-0.9, -0.2, 0.5].forEach((jx, idx) => {
          const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 10), new THREE.MeshStandardMaterial({ color: [0xd99b43, 0xb86d29, 0xcf8932][idx], roughness: 0.28, transparent: true, opacity: 0.85 }));
          jar.position.set(jx + 0.6, 2.6, 1.15);
          const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 10), ironMat);
          lid.position.set(jx + 0.6, 2.83, 1.15);
          g.add(jar, lid);
        });
        // Pyramid stack of clay kulhad cups on counter
        const clayMat = new THREE.MeshStandardMaterial({ color: 0xb55e3c, roughness: 0.86 });
        for (let row = 0; row < 3; row++) {
          for (let c = 0; c < 3 - row; c++) {
            const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.16, 8), clayMat);
            cup.position.set(1.6 + c * 0.2 + row * 0.1, 1.46 + row * 0.16, 1.85);
            g.add(cup);
          }
        }
        // Stove burner + brass kettle + animated steam
        const stove = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.65), ironMat);
        stove.position.set(-1.35, 1.46, 1.72);
        const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), brassMat);
        kettle.position.set(-1.35, 1.84, 1.72);
        const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.34, 8), brassMat);
        spout.position.set(-1.02, 1.94, 1.72);
        spout.rotation.z = -0.8;
        this._addSteamPlume(g, -1.35, 2.22, 1.72, { color: 0xf4f4f2, count: 4, size: 0.22, rise: 1.55, speed: 0.65, maxOpacity: 0.42 });
        this._addSteamPlume(g, -0.92, 2.08, 1.72, { color: 0xf8f6f2, count: 3, size: 0.14, rise: 1.05, speed: 0.85, maxOpacity: 0.34 });
        // Chalkboard menu board & elevated sign
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(6.1, 1.28, 0.2),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('CHAI & POHA', '#5a2414', '#f2dcb0', '#c29332', 'Betma Special'),
          })
        );
        sign.position.set(0, 6.2, 2.4);
        const chalk = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.25, 0.08),
          new THREE.MeshStandardMaterial({ map: this._getChalkboardTex('MENU', ['Masala Chai ₹15', 'Indori Poha ₹25', 'Hot Samosa ₹20', 'Kulhad Tea ₹20']) })
        );
        chalk.position.set(-3.85, 0.85, 2.55);
        chalk.rotation.y = 0.25;
        chalk.rotation.x = -0.14;
        // Slatted customer bench outside stall
        const bench = this._createWoodenBench(2.6, teakMat, ironMat);
        bench.position.set(1.4, 0, 3.35);
        bench.rotation.y = Math.PI;
        g.add(plinth, back, backUpper, counter, counterTop, roof, fascia, shelf, stove, kettle, spout, sign, chalk, bench);
        collider = { hw: 3.7, hd: 2.6, maxY: 6.9 };
        break;
      }

      case 'pasture_gate': {
        [-4.2, 4.2].forEach((px) => {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.95), deepSandMat);
          base.position.set(px, 0.27, 0);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.9, 0.55), darkWood);
          post.position.set(px, 2.15, 0);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.35, 4), deepSandMat);
          cap.rotation.y = Math.PI / 4;
          cap.position.set(px, 4.25, 0);
          g.add(base, post, cap);
        });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.44, 0.34), darkWood);
        bar.position.set(0, 3.65, 0);
        const banner = new THREE.Mesh(
          new THREE.BoxGeometry(4.9, 1.08, 0.18),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('PASTURE GATE', '#3c5220', '#f4e4bd', '#a88332'),
          })
        );
        banner.position.set(0, 3.65, 0.18);
        [-7.2, 7.2].forEach((fx) => {
          const rail1 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 0.14), darkWood);
          rail1.position.set(fx, 1.28, 0);
          const rail2 = rail1.clone();
          rail2.position.y = 0.72;
          const postEnd = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.72, 0.28), darkWood);
          postEnd.position.set(fx + (fx > 0 ? 2.8 : -2.8), 0.86, 0);
          g.add(rail1, rail2, postEnd);
        });
        g.add(bar, banner);
        // Open walk-through gateway! Solid colliders on left/right posts & fences only.
        return {
          mesh: g,
          collider: null,
          extraColliders: [
            { shape: 'box', lx: -4.2, lz: 0, hw: 0.55, hd: 0.55, maxY: 4.5, mat: 'wood' },
            { shape: 'box', lx: 4.2, lz: 0, hw: 0.55, hd: 0.55, maxY: 4.5, mat: 'wood' },
            { shape: 'box', lx: -7.2, lz: 0, hw: 2.8, hd: 0.35, maxY: 1.8, mat: 'wood' },
            { shape: 'box', lx: 7.2, lz: 0, hw: 2.8, hd: 0.35, maxY: 1.8, mat: 'wood' },
          ],
        };
      }

      case 'mp_cottage': {
        // Raised stone plinth & TALL stucco walls (~8.1m ridge!)
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.48, 6.9), deepSandMat);
        plinth.position.set(0, 0.24, 0.4);
        const wall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 5.4), whiteStone);
        wall.position.set(0, 3.08, -0.15);
        // Sloped terracotta tiled roof with ridge cap & rafters
        const roof = new THREE.Mesh(new THREE.ConeGeometry(6.3, 2.6, 4), tileRoof);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(1.08, 1, 0.92);
        roof.position.set(0, 6.9, 0.1);
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.24), deepSandMat);
        ridge.position.set(0, 8.15, 0.1);
        // Tall airy veranda shed roof with carved timber pillars
        const verandaRoof = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.22, 1.75), tileRoof);
        verandaRoof.position.set(0, 4.25, 3.32);
        verandaRoof.rotation.x = 0.16;
        [-3.2, -1.1, 1.1, 3.2].forEach((px) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.72, 8), darkWood);
          p.position.set(px, 2.34, 3.85);
          g.add(p);
        });
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.65, 0.22), darkWood);
        door.position.set(0, 1.8, 2.58);
        const winL = this._createShutteredWindow(1.1, 1.2, darkWood, shutterBlue, glassMat, deepSandMat);
        winL.position.set(-2.25, 3.1, 2.56);
        const winR = this._createShutteredWindow(1.1, 1.2, darkWood, shutterBlue, glassMat, deepSandMat);
        winR.position.set(2.25, 3.1, 2.56);
        const pot1 = this._createMatkaPot(1.05);
        pot1.position.set(-2.6, 0.48, 3.25);
        const planter = this._createPlanterBox(1.2, 0.58, 0.58);
        planter.position.set(2.5, 0.48, 3.25);
        g.add(plinth, wall, roof, ridge, verandaRoof, door, winL, winR, pot1, planter);
        collider = { hw: 3.9, hd: 3.4, maxY: 8.5 };
        break;
      }

      case 'rajwada': {
        // Grand arched Maratha stone ground colonnade + studded teak Darwaza + fluted pilasters + jharokha balconies!
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.62, 8.6), deepSandMat);
        plinth.position.y = 0.31;
        const plinthStep = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 1.4), sandMat);
        plinthStep.position.set(0, 0.16, 4.75);
        const lower = new THREE.Mesh(new THREE.BoxGeometry(14.4, 5.0, 7.8), whiteStone);
        lower.position.y = 3.08;
        const lowerBand = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.34, 8.3), deepSandMat);
        lowerBand.position.y = 5.56;
        // Fluted stone pilasters along ground colonnade
        [-6.9, -3.4, 3.4, 6.9].forEach((px) => {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(0.48, 5.0, 0.46), deepSandMat);
          pil.position.set(px, 3.08, 3.92);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.64), brassMat);
          cap.position.set(px, 5.36, 3.94);
          g.add(pil, cap);
        });
        // Central grand scalloped arch doorway with teak doors, brass studs & lion knockers
        const archFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.25, 0.62), deepSandMat);
        archFrame.position.set(0, 2.7, 3.82);
        const archTop = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.18, 8, 22, Math.PI), brassMat);
        archTop.position.set(0, 3.35, 4.14);
        const door = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.7, 0.44), darkWood);
        door.position.set(0, 2.42, 3.92);
        for (let r = 0; r < 4; r++) {
          for (let c = -1; c <= 1; c += 2) {
            const stud = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), brassMat);
            stud.position.set(c * 0.68, 1.35 + r * 0.72, 4.16);
            g.add(stud);
          }
        }
        [-0.42, 0.42].forEach((kx) => {
          const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 6, 12), brassMat);
          knocker.position.set(kx, 2.25, 4.19);
          g.add(knocker);
        });
        // Flanking ground floor arched shuttered windows + carved stone sills
        [-5.1, 5.1].forEach((wx) => {
          const win = this._createShutteredWindow(1.55, 1.85, darkWood, shutterGreen, glassMat, deepSandMat);
          win.position.set(wx, 2.9, 3.94);
          const sill = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.2, 0.48), deepSandMat);
          sill.position.set(wx, 1.86, 4.06);
          g.add(win, sill);
        });
        // Royal flanking potted palms on entrance steps
        [-3.2, 3.2].forEach((px) => {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.65, 12), deepSandMat);
          pot.position.set(px, 0.75, 4.75);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 8), darkWood);
          trunk.position.set(px, 1.65, 4.75);
          for (let fi = 0; fi < 5; fi++) {
            const a = (fi / 5) * Math.PI * 2;
            const frond = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 6), shutterGreen);
            frond.position.set(px + Math.cos(a) * 0.42, 2.4, 4.75 + Math.sin(a) * 0.42);
            frond.rotation.z = -Math.cos(a) * 1.1;
            frond.rotation.x = Math.sin(a) * 1.1;
            g.add(frond);
          }
          g.add(pot, trunk);
        });
        g.add(plinth, plinthStep, lower, lowerBand, archFrame, archTop, door);

        // 5 stepped Maratha timber-and-plaster floors with carved corbel brackets & overhanging jharokha balconies!
        for (let f = 1; f <= 5; f++) {
          const w = 13.6 - f * 0.92;
          const d = 7.0 - f * 0.24;
          const fy = 5.65 + (f - 1) * 1.9;
          const level = new THREE.Mesh(
            new THREE.BoxGeometry(w, 1.8, d),
            f % 2 === 1 ? darkWood : sandMat
          );
          level.position.y = fy + 0.9;
          const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.62, 0.24, d + 0.62), deepSandMat);
          cornice.position.y = fy + 1.82;
          const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.66, 0.06, d + 0.66), brassMat);
          goldTrim.position.y = fy + 1.94;
          g.add(level, cornice, goldTrim);
          // Carved stone corbel brackets under cornice edge
          const corbelCount = Math.max(4, 10 - f);
          for (let ci = 0; ci < corbelCount; ci++) {
            const cx = -w * 0.44 + (ci / (corbelCount - 1)) * w * 0.88;
            const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.42), deepSandMat);
            corbel.position.set(cx, fy + 1.58, d / 2 + 0.16);
            g.add(corbel);
          }
          // Repeating projecting jharokha balconies & shuttered windows
          const bayCount = Math.max(2, 6 - Math.floor(f * 0.65));
          for (let b = 0; b < bayCount; b++) {
            const bx = -w * 0.36 + (bayCount === 1 ? 0 : (b / (bayCount - 1)) * w * 0.72);
            const win = this._createShutteredWindow(0.92, 0.98, darkWood, f === 1 ? shutterGreen : null, glassMat, deepSandMat);
            win.position.set(bx, fy + 0.92, d / 2 + 0.06);
            g.add(win);
            if (b === 0 || b === bayCount - 1 || f <= 2) {
              // Mini projecting jharokha canopy & railing
              const jDeck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.56), deepSandMat);
              jDeck.position.set(bx, fy + 0.28, d / 2 + 0.26);
              const jHood = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.36, 4), brassMat);
              jHood.rotation.y = Math.PI / 4;
              jHood.scale.set(1.1, 1, 0.58);
              jHood.position.set(bx, fy + 1.52, d / 2 + 0.24);
              g.add(jDeck, jHood);
            }
          }
        }
        // Rooftop crenellated balustrade parapet + 2 grand Chhatri pavilions + central brass finial spire
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.56, 5.8), deepSandMat);
        parapet.position.y = 15.25;
        for (let bx = -4.0; bx <= 4.0; bx += 1.0) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.24), sandMat);
          merlon.position.set(bx, 15.72, 2.8);
          g.add(merlon);
        }
        const midSpire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.55, 8), brassMat);
        midSpire.position.set(0, 16.2, 0);
        g.add(parapet, midSpire);
        [-3.5, 3.5].forEach((cx) => {
          const ch = this._createChhatri(0.84, sandMat, brassMat);
          ch.position.set(cx, 15.42, 0);
          g.add(ch);
        });
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.6, 1.38),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('RAJWADA PALACE', '#362116', '#f2dcb0', '#b88b3a', 'Indore Heritage'),
          })
        );
        sign.position.set(0, 5.05, 4.16);
        g.add(sign);
        collider = { hw: 7.4, hd: 4.2 };
        break;
      }

      case 'gandhi_hall': {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 8.6), deepSandMat);
        plinth.position.y = 0.28;
        const body = new THREE.Mesh(new THREE.BoxGeometry(9.8, 5.8, 7.6), whiteStone);
        body.position.y = 3.4;
        const midBand = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.28, 7.9), deepSandMat);
        midBand.position.y = 6.32;
        // Corner turrets with pointed domes
        [[-4.7, -3.6], [4.7, -3.6], [-4.7, 3.6], [4.7, 3.6]].forEach(([tx, tz]) => {
          const tur = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 7.2, 8), whiteStone);
          tur.position.set(tx, 3.9, tz);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.7, 8), copperMat);
          cap.position.set(tx, 8.35, tz);
          g.add(tur, cap);
        });
        // Tall central Indo-Gothic tower
        const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.8, 3.8), whiteStone);
        tower.position.y = 10.0;
        const twBand = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 4.2), deepSandMat);
        twBand.position.y = 9.2;
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.05, 1.2, 8), whiteStone);
        drum.position.y = 14.3;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), brassMat);
        dome.position.y = 14.75;
        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.4, 8), brassMat);
        finial.position.y = 17.55;
        // 4 brass-bezeled clock dials
        const dMat = new THREE.MeshBasicMaterial({ map: this.textures.clockDial() });
        [
          [0, 11.4, 1.94, 0],
          [0, 11.4, -1.94, Math.PI],
          [1.94, 11.4, 0, Math.PI / 2],
          [-1.94, 11.4, 0, -Math.PI / 2],
        ].forEach(([dx, dy, dz, ry]) => {
          const d = new THREE.Mesh(new THREE.CircleGeometry(1.08, 20), dMat);
          d.position.set(dx, dy, dz);
          d.rotation.y = ry;
          const bez = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.08, 8, 24), brassMat);
          bez.position.set(dx, dy, dz);
          bez.rotation.y = ry;
          g.add(d, bez);
        });
        // Arched entrance portal & lancet windows
        const porch = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 1.2), whiteStone);
        porch.position.set(0, 2.2, 4.1);
        const portal = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 0.35), darkWood);
        portal.position.set(0, 1.95, 4.6);
        [-3.0, 3.0].forEach((wx) => {
          const win = this._createShutteredWindow(1.3, 2.0, ironMat, null, glassMat, deepSandMat);
          win.position.set(wx, 3.2, 3.84);
          g.add(win);
        });
        g.add(plinth, body, midBand, tower, twBand, drum, dome, finial, porch, portal);
        collider = { hw: 5.1, hd: 4.1 };
        break;
      }

      case 'dukan_56': {
        const palettes = [
          ['#9e2b25', '#f2eadc'],
          ['#26635c', '#f2eadc'],
          ['#b87623', '#f2eadc'],
        ];
        palettes.forEach(([colA, colB], i) => {
          const sx = (i - 1) * 4.4;
          const stall = new THREE.Mesh(new THREE.BoxGeometry(4.0, 4.6, 3.4), creamPlaster);
          stall.position.set(sx, 2.3, 0);
          const trim = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.28, 3.55), darkWood);
          trim.position.set(sx, 4.68, 0);
          const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.12, 1.05), darkWood);
          counter.position.set(sx, 0.56, 2.05);
          const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.08, 1.2), whiteStone);
          counterTop.position.set(sx, 1.15, 2.05);
          const awning = this._createAwningBox(4.15, 1.65, colA, colB);
          awning.position.set(sx, 4.15, 2.28);
          const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.09, 14), brassMat);
          tray.position.set(sx, 1.24, 2.05);
          const win = this._createShutteredWindow(2.6, 1.55, darkWood, null, glassMat);
          win.position.set(sx, 2.35, 1.72);
          g.add(stall, trim, counter, counterTop, awning, tray, win);
          // Rising aromatic chaat steam & sizzling tadka wisps above every 56 Dukan counter
          this._addSteamPlume(g, sx, 1.48, 2.08, {
            color: i === 1 ? 0xf5ebd6 : 0xf2f0eb,
            count: 3,
            size: i === 1 ? 0.24 : 0.19,
            rise: 1.7,
            speed: 0.56 + i * 0.07,
            maxOpacity: 0.34,
            sizzle: i === 1,
          });
        });
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(7.6, 1.42, 0.22),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('56 DUKAN', '#232830', '#f4e0b2', '#b88b3a', 'Indore Food Street'),
          })
        );
        sign.position.set(0, 5.85, 1.55);
        // Outdoor café bistro sets in front
        [-3.4, 3.4].forEach((bx) => {
          const bistro = this._createBistroSet('#9e2b25');
          bistro.position.set(bx, 0, 4.4);
          g.add(bistro);
        });
        g.add(sign);
        collider = { hw: 6.5, hd: 2.3, maxY: 6.5 };
        break;
      }

      case 'sarafa_arch':
      case 'eastwood_arch': {
        const isEw = lm.type === 'eastwood_arch';
        const mat = isEw ? whiteStone : sandMat;
        const trim = isEw ? ironMat : deepSandMat;
        [-4.6, 4.6].forEach((px) => {
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.75, 1.75), trim);
          plinth.position.set(px, 0.38, 0);
          const p = new THREE.Mesh(new THREE.BoxGeometry(1.32, 6.0, 1.32), mat);
          p.position.set(px, 3.55, 0);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.35, 1.75), trim);
          cap.position.set(px, 6.6, 0);
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: lit ? 0xffe6a6 : 0xd9c391 }));
          lantern.position.set(px, 7.1, 0);
          g.add(plinth, p, cap, lantern);
        });
        const top = new THREE.Mesh(new THREE.BoxGeometry(11.0, 1.55, 1.48), mat);
        top.position.set(0, 6.55, 0);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.32, 1.85), trim);
        cornice.position.set(0, 7.42, 0);
        // Decorative keystone center ornament
        const keystone = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.9, 1.65), brassMat);
        keystone.position.set(0, 6.55, 0);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(8.2, 1.38),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard(
              isEw ? 'EASTWOOD VILLAGE' : 'SARAFA BAZAAR',
              isEw ? '#1e2633' : '#3d1c0c',
              '#f2dfb2',
              '#b88b3a',
              isEw ? 'Jalandhar Finale · GT Road' : 'Indore Night Market'
            ),
            side: THREE.DoubleSide,
          })
        );
        sign.position.set(0, 6.55, 0.86);
        const signBack = sign.clone();
        signBack.rotation.y = Math.PI;
        signBack.position.z = -0.86;
        g.add(top, cornice, keystone, sign, signBack);
        // Open archway walk-through! Solid colliders on the two side pillars only.
        return {
          mesh: g,
          collider: null,
          extraColliders: [
            { shape: 'box', lx: -4.6, lz: 0, hw: 0.9, hd: 0.9, maxY: 7.6, mat: 'stone' },
            { shape: 'box', lx: 4.6, lz: 0, hw: 0.9, hd: 0.9, maxY: 7.6, mat: 'stone' },
          ],
        };
      }

      case 'ghanta_ghar': {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.65, 6.8), deepSandMat);
        plinth.position.y = 0.32;
        const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.4, 5.8), sandMat);
        base.position.y = 2.8;
        const portal = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.8, 0.4), darkWood);
        portal.position.set(0, 2.0, 2.86);
        // Molded observation balcony with balustrade
        const balcony = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.32, 6.3), deepSandMat);
        balcony.position.y = 5.1;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.75, 6.1), whiteStone);
        rail.position.y = 5.58;
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.9, 9.2, 3.9), sandMat);
        shaft.position.y = 9.5;
        // Masonry corner quoins
        [[-1.95, -1.95], [1.95, -1.95], [-1.95, 1.95], [1.95, 1.95]].forEach(([qx, qz]) => {
          const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 9.2, 0.45), deepSandMat);
          quoin.position.set(qx, 9.5, qz);
          g.add(quoin);
        });
        const crown = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.4, 4.5), deepSandMat);
        crown.position.y = 14.15;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4.2, 4), brassMat);
        spire.rotation.y = Math.PI / 4;
        spire.position.y = 16.35;
        const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.2, 8), brassMat);
        finial.position.y = 18.85;
        const dMat = new THREE.MeshBasicMaterial({ map: this.textures.clockDial() });
        const hrHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.05), ironMat);
        hrHand.position.set(0, 11.75, 2.08);
        const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.98, 0.05), new THREE.MeshBasicMaterial({ color: 0x991b1b }));
        minHand.position.set(0, 11.75, 2.11);
        this.animatedProps.push({ type: 'clock', hrHand, minHand });
        [
          [0, 11.75, 1.99, 0],
          [0, 11.75, -1.99, Math.PI],
          [1.99, 11.75, 0, Math.PI / 2],
          [-1.99, 11.75, 0, -Math.PI / 2],
        ].forEach(([dx, dy, dz, ry]) => {
          const dial = new THREE.Mesh(new THREE.CircleGeometry(1.24, 22), dMat);
          dial.position.set(dx, dy, dz);
          dial.rotation.y = ry;
          const bez = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.09, 8, 26), brassMat);
          bez.position.set(dx, dy, dz);
          bez.rotation.y = ry;
          g.add(dial, bez);
        });
        g.add(plinth, base, portal, balcony, rail, shaft, crown, spire, finial, hrHand, minHand);
        collider = { hw: 3.3, hd: 3.3 };
        break;
      }

      case 'jalebi_shop': {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.3, 6.2), brickMat);
        plinth.position.set(0, 0.15, 0.45);
        const stall = new THREE.Mesh(new THREE.BoxGeometry(8.2, 5.6, 4.6), sandMat);
        stall.position.set(0, 3.05, -0.2);
        const band = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.28, 4.85), deepSandMat);
        band.position.set(0, 5.88, -0.2);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 6.4), tileRoof);
        roof.position.set(0, 6.15, 0.65);
        roof.rotation.x = 0.12;
        const counter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.24, 1.45), darkWood);
        counter.position.set(0, 0.92, 2.75);
        const counterTop = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.09, 1.62), whiteStone);
        counterTop.position.set(0, 1.56, 2.75);
        // Glass sneeze-guard display case over golden jalebi trays
        const glassCase = new THREE.Mesh(
          new THREE.BoxGeometry(2.8, 0.72, 1.05),
          new THREE.MeshStandardMaterial({ color: 0xeaf2f5, transparent: true, opacity: 0.3, roughness: 0.08 })
        );
        glassCase.position.set(-1.6, 1.96, 2.75);
        const tray = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.92, 0.1, 18), brassMat);
        tray.position.set(-1.6, 1.64, 2.75);
        const jalebiMat = new THREE.MeshPhysicalMaterial({
          color: 0xd9610b,
          roughness: 0.15,
          clearcoat: 0.92,
        });
        for (let i = 0; i < 9; i++) {
          const j = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.075, 8, 16), jalebiMat);
          j.rotation.x = Math.PI / 2;
          j.position.set(-1.6 + Math.cos(i * 1.1) * 0.42, 1.76 + Math.floor(i / 3) * 0.11, 2.75 + Math.sin(i * 1.1) * 0.42);
          g.add(j);
        }
        // Brick bhatti hearth + blackened iron kadhai + rising steam
        const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.38, 1.5), brickMat);
        hearth.position.set(1.85, 0.98, 2.75);
        const kadhai = new THREE.Mesh(
          new THREE.SphereGeometry(0.84, 16, 10, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56),
          ironMat
        );
        kadhai.position.set(1.85, 1.96, 2.75);
        this._addSteamPlume(g, 1.85, 2.48, 2.75, { color: 0xf7ecd7, count: 5, size: 0.28, rise: 2.05, speed: 0.58, maxOpacity: 0.4, sizzle: true });
        const bench = this._createWoodenBench(2.4, teakMat, ironMat);
        bench.position.set(-2.0, 0, 4.15);
        bench.rotation.y = Math.PI;
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(7.6, 1.38, 0.22),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('LALA JI JALEBI', '#5a2414', '#f4e0b2', '#c29332', 'Hot Desi Ghee Jalebis'),
          })
        );
        sign.position.set(0, 6.88, 2.65);
        g.add(plinth, stall, band, roof, counter, counterTop, glassCase, tray, hearth, kadhai, bench, sign);
        collider = { hw: 4.3, hd: 3.3, maxY: 7.6 };
        break;
      }

      case 'gauri_kunj':
      case 'dadaji_darbar': {
        const isDarbar = lm.type === 'dadaji_darbar';
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.55, 6.8), deepSandMat);
        plinth.position.y = 0.28;
        const body = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.0, 6.2), isDarbar ? sandMat : whiteStone);
        body.position.y = 3.0;
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.3, 6.7), deepSandMat);
        cornice.position.y = 5.6;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), brassMat);
        dome.position.y = 5.75;
        [-3.4, 3.4].forEach((cx) => {
          const ch = this._createChhatri(0.65, isDarbar ? sandMat : whiteStone, brassMat);
          ch.position.set(cx, 5.7, 0);
          g.add(ch);
          const win = this._createShutteredWindow(1.25, 1.4, darkWood, shutterGreen, glassMat, deepSandMat);
          win.position.set(cx, 2.8, 3.12);
          g.add(win);
        });
        const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.0, 0.28), darkWood);
        door.position.set(0, 2.05, 3.12);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.8, 1.28),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard(
              isDarbar ? 'DADAJI DARBAR' : 'GAURI KUNJ',
              '#3d1d11',
              '#f2dcb0',
              '#b88b3a',
              'Khandwa Landmark'
            ),
          })
        );
        sign.position.set(0, 4.65, 3.16);
        g.add(plinth, body, cornice, dome, door, sign);
        collider = { hw: 4.8, hd: 3.4 };
        break;
      }

      case 'jalandhar_junction': {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.55, 6.4), deepSandMat);
        plinth.position.y = 0.28;
        const hall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 5.6, 5.8), brickMat);
        hall.position.y = 3.3;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.28, 6.2), whiteStone);
        trim.position.y = 6.15;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 6.6), tileRoof);
        roof.position.y = 6.45;
        [-4.2, -1.8, 1.8, 4.2].forEach((wx) => {
          const w = this._createShutteredWindow(1.2, 1.8, whiteStone, shutterGreen, glassMat, whiteStone);
          w.position.set(wx, 3.0, 2.92);
          g.add(w);
        });
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(7.4, 1.35),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('JALANDHAR CITY', '#d9b120', '#14171a', '#14171a', 'Northern Railway Heritage'),
          })
        );
        sign.position.set(0, 5.1, 2.96);
        g.add(plinth, hall, trim, roof, sign);
        collider = { hw: 5.6, hd: 3.2 };
        break;
      }

      case 'devi_talab': {
        // Stepped marble ghat water tank + 4 corner chhatris + causeway bridge + golden temple
        const pool = new THREE.Mesh(
          new THREE.BoxGeometry(13.4, 0.14, 11.4),
          new THREE.MeshPhysicalMaterial({ color: 0x2f6c8f, roughness: 0.1, metalness: 0.2, clearcoat: 0.85 })
        );
        pool.position.set(0, 0.08, 0);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.36, 12.8), whiteStone);
        rim.position.set(0, 0.02, 0);
        const causeway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.38, 6.2), whiteStone);
        causeway.position.set(0, 0.22, 3.4);
        const shrine = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.4, 6.2), whiteStone);
        shrine.position.y = 2.4;
        const shCornice = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 6.8), brassMat);
        shCornice.position.y = 4.68;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), brassMat);
        dome.position.y = 4.8;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.4, 12), brassMat);
        spire.position.y = 8.4;
        // Corner golden chhatri cupolas on shrine roof
        [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([cx, cz]) => {
          const ch = this._createChhatri(0.62, whiteStone, brassMat);
          ch.position.set(cx, 4.8, cz);
          g.add(ch);
        });
        g.add(rim, pool, causeway, shrine, shCornice, dome, spire);
        // Solid shrine + water pool flanks (central causeway stays walkable!)
        return {
          mesh: g,
          collider: null,
          extraColliders: [
            { shape: 'box', lx: 0, lz: 0, hw: 3.5, hd: 3.5, maxY: 11.0, mat: 'stone' },
            { shape: 'box', lx: -4.2, lz: 3.2, hw: 2.5, hd: 2.6, maxY: 0.65, mat: 'stone' },
            { shape: 'box', lx: 4.2, lz: 3.2, hw: 2.5, hd: 2.6, maxY: 0.65, mat: 'stone' },
          ],
        };
      }

      case 'st_marys': {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.5, 7.2), deepSandMat);
        plinth.position.y = 0.25;
        const nave = new THREE.Mesh(new THREE.BoxGeometry(9.2, 6.6, 6.4), whiteStone);
        nave.position.y = 3.6;
        // Stepped gothic side buttresses
        [-4.5, -2.2, 2.2, 4.5].forEach((bx) => {
          const bt = new THREE.Mesh(new THREE.BoxGeometry(0.48, 6.2, 0.58), whiteStone);
          bt.position.set(bx, 3.3, 3.25);
          g.add(bt);
        });
        // Pitched nave roof
        const roof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.0, 4), ironMat);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(1.15, 1, 0.8);
        roof.position.y = 8.4;
        // Twin tiered Gothic steeples with cross finials
        [-3.4, 3.4].forEach((sx) => {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.0, 2.1), whiteStone);
          tower.position.set(sx, 8.2, 1.4);
          const spire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.6, 8), ironMat);
          spire.position.set(sx, 13.4, 1.4);
          const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), brassMat);
          crossV.position.set(sx, 17.0, 1.4);
          const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.12), brassMat);
          crossH.position.set(sx, 17.25, 1.4);
          g.add(tower, spire, crossV, crossH);
        });
        // Rose window & stained glass lancet
        const rose = new THREE.Mesh(
          new THREE.CircleGeometry(1.1, 20),
          new THREE.MeshStandardMaterial({ map: this.textures.stainedGlass(), roughness: 0.25 })
        );
        rose.position.set(0, 5.2, 3.24);
        const roseRim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.08, 8, 22), whiteStone);
        roseRim.position.set(0, 5.2, 3.26);
        const glass = new THREE.Mesh(
          new THREE.PlaneGeometry(2.4, 3.2),
          new THREE.MeshStandardMaterial({ map: this.textures.stainedGlass(), roughness: 0.25 })
        );
        glass.position.set(0, 2.4, 3.24);
        g.add(plinth, nave, roof, rose, roseRim, glass);
        collider = { hw: 4.8, hd: 3.5 };
        break;
      }

      case 'haveli': {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.5, 6.2), deepSandMat);
        plinth.position.y = 0.25;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.5, 5.6), sandMat);
        wall.position.y = 3.2;
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.34, 6.0), deepSandMat);
        cornice.position.y = 6.0;
        [-3.4, 3.4].forEach((bx) => {
          const jharokha = this._createShutteredWindow(1.6, 1.8, darkWood, shutterGreen, glassMat, deepSandMat);
          jharokha.position.set(bx, 3.2, 2.86);
          const ch = this._createChhatri(0.7, sandMat, brassMat);
          ch.position.set(bx, 6.1, 0);
          g.add(jharokha, ch);
        });
        const gate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 0.36), darkWood);
        gate.position.set(0, 2.2, 2.84);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(7.4, 1.38),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('RANGLA PUNJAB', '#691b2e', '#f4e0b2', '#c29332', 'Haveli · Jalandhar'),
          })
        );
        sign.position.set(0, 4.95, 2.88);
        g.add(plinth, wall, cornice, gate, sign);
        // Gentle tandoor smoke curling from Haveli kitchen corner
        this._addSteamPlume(g, 3.6, 6.3, -1.6, { color: 0xeae5dc, count: 4, size: 0.34, rise: 2.6, speed: 0.36, maxOpacity: 0.26 });
        collider = { hw: 5.4, hd: 3.0 };
        break;
      }

      case 'greko_espresso':
      case 'coffee_bean':
      case 'artisan_bakery': {
        const isGreko = lm.type === 'greko_espresso';
        const isBakery = lm.type === 'artisan_bakery';
        const wallCol = isGreko ? 0x263140 : isBakery ? 0x7c5a44 : 0x3b263c;
        const awningCol = isGreko ? '#2e4c5c' : isBakery ? '#8c3b2b' : '#572859';
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.35, 6.2), whiteStone);
        plinth.position.y = 0.18;
        const facade = new THREE.Mesh(
          new THREE.BoxGeometry(9.2, 6.4, 5.6),
          new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.68 })
        );
        facade.position.y = 3.55;
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.4, 6.0), whiteStone);
        cornice.position.y = 6.88;
        // Tall striped fabric café awning with valance
        const awning = this._createAwningBox(9.2, 2.1, awningCol, '#f2eadc');
        awning.position.set(0, 4.35, 3.65);
        // Framed mullioned display windows + central recessed door
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.8, 0.24), darkWood);
        door.position.set(0, 1.75, 2.84);
        [-2.85, 2.85].forEach((wx) => {
          const w = this._createShutteredWindow(2.6, 2.2, whiteStone, null, glassMat);
          w.position.set(wx, 2.15, 2.84);
          const pl = this._createPlanterBox(1.5, 0.62, 0.56);
          pl.position.set(wx, 0, 3.55);
          g.add(w, pl);
        });
        // Outdoor bistro table with chairs & market umbrella
        const bistro = this._createBistroSet(awningCol);
        bistro.position.set(2.9, 0, 5.4);
        const chalk = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.3, 0.08),
          new THREE.MeshStandardMaterial({
            map: this._getChalkboardTex(
              isGreko ? 'ESPRESSO' : isBakery ? 'BAKERY' : 'COFFEE',
              isGreko ? ['Flat White', 'Iced Mocha', 'Croissant', 'Matcha'] : ['Warm Tart', 'Sourdough', 'Cold Brew', 'Cupcakes']
            ),
          })
        );
        chalk.position.set(-1.7, 0.85, 4.1);
        chalk.rotation.y = 0.22;
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(7.2, 1.35),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard(
              isGreko ? 'GULLY BREW HOUSE' : isBakery ? 'ARTISAN BAKERY' : 'BANYAN LEAF',
              isGreko ? '#1a2330' : '#331c3d',
              '#f2e2bf',
              '#b88b3a',
              isBakery ? 'Artisan Bakery · Eastwood' : isGreko ? 'Eastwood Village' : 'Roasters · Eastwood'
            ),
          })
        );
        sign.position.set(0, 5.82, 2.86);
        g.add(plinth, facade, cornice, awning, door, bistro, chalk, sign);
        // Soft bakery / espresso steam plume rising from storefront vent
        this._addSteamPlume(g, -2.1, 4.7, 3.2, { color: 0xf6f3ee, count: 3, size: 0.2, rise: 1.55, speed: 0.48, maxOpacity: 0.28 });
        if (lit) {
          const glow = new THREE.PointLight(0xf3d49b, 2.1, 14, 2);
          glow.position.set(0, 3.7, 4.3);
          g.add(glow);
        }
        collider = { hw: 4.8, hd: 3.1, maxY: 7.4 };
        break;
      }

      case 'birthday_gazebo': {
        // Raised stone-edged octagonal timber deck with entry steps
        const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(6.95, 7.25, 0.28, 8), whiteStone);
        stoneBase.position.y = 0.14;
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(6.45, 6.55, 0.24, 8), darkWood);
        deck.position.y = 0.36;
        const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 1.0), whiteStone);
        step.position.set(-5.95, 0.11, 0);
        step.rotation.y = Math.PI / 2;
        // Shingled octagonal pavilion roof with molded fascia & brass finial
        const fascia = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.1, 0.42, 8), whiteStone);
        fascia.position.y = 6.05;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.1, 8), tileRoof);
        roof.position.y = 7.75;
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), brassMat);
        finial.position.y = 9.45;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 8), brassMat);
        spike.position.y = 9.95;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.58), whiteStone);
          colBase.position.set(Math.cos(a) * 5.35, 0.65, Math.sin(a) * 5.35);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 5.15, 10), whiteStone);
          col.position.set(Math.cos(a) * 5.35, 3.35, Math.sin(a) * 5.35);
          const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 0.58), whiteStone);
          colCap.position.set(Math.cos(a) * 5.35, 5.9, Math.sin(a) * 5.35);
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 6, 6),
            new THREE.MeshBasicMaterial({ color: 0xf7e1a0 })
          );
          bulb.position.set(Math.cos(a) * 5.65, 5.78, Math.sin(a) * 5.65);
          g.add(colBase, col, colCap, bulb);

          // Decorative railing segments (skip west side entrance)
          const nextA = ((i + 1) / 8) * Math.PI * 2;
          const midA = (a + nextA) / 2;
          if (Math.cos(midA) > -0.75) {
            const p1 = new THREE.Vector3(Math.cos(a) * 5.35, 0, Math.sin(a) * 5.35);
            const p2 = new THREE.Vector3(Math.cos(nextA) * 5.35, 0, Math.sin(nextA) * 5.35);
            const dist = p1.distanceTo(p2);
            const railTop = new THREE.Mesh(new THREE.BoxGeometry(dist, 0.12, 0.16), whiteStone);
            railTop.position.set((p1.x + p2.x) / 2, 1.48, (p1.z + p2.z) / 2);
            railTop.rotation.y = -Math.atan2(p2.z - p1.z, p2.x - p1.x);
            g.add(railTop);
            for (let k = 1; k <= 4; k++) {
              const t = k / 5;
              const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.96, 6), whiteStone);
              bal.position.set(p1.x + (p2.x - p1.x) * t, 0.96, p1.z + (p2.z - p1.z) * t);
              g.add(bal);
            }
          }
        }
        const gazLight = new THREE.PointLight(0xf7d8a3, 4.4, 24, 2);
        gazLight.position.set(0, 5.2, 0);
        g.add(stoneBase, deck, step, fascia, roof, finial, spike, gazLight);
        break;
      }

      case 'radha_krishna_temple':
      case 'eastwood_temple': {
        // Walk-In Open-Front Pillared Marble Shrine (idols clearly visible from outside!)
        const isRadhaKrishna = lm.type === 'radha_krishna_temple';
        const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf6f0e6, roughness: 0.38 });
        const roseSand = new THREE.MeshStandardMaterial({ color: isRadhaKrishna ? 0xd99b82 : 0xc7a278, roughness: 0.72 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a437, roughness: 0.24, metalness: 0.88 });
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });

        // Wide walkable floor plinth (no blocking step collider!)
        const floor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.26, 9.6), marbleMat);
        floor.position.set(0, 0.13, 0);
        g.add(floor);

        // Open-front Back Wall & Left/Right Side Walls — front (+Z) is 100% OPEN so Jeetu walks straight inside!
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.2, 6.2, 0.6), roseSand);
        backWall.position.set(0, 3.23, -4.35);
        const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.2, 8.2), marbleMat);
        sideL.position.set(-4.85, 3.23, -0.5);
        const sideR = sideL.clone();
        sideR.position.x = 4.85;
        g.add(backWall, sideL, sideR);

        // Decorative carved front marble pillars (wide 6m open view straight to Radha & Krishna!)
        [-4.2, -2.6, 2.6, 4.2].forEach((px) => {
          const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.5, 0.58), roseSand);
          pBase.position.set(px, 0.5, 3.7);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 5.2, 10), marbleMat);
          col.position.set(px, 3.25, 3.7);
          const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.62), goldMat);
          pCap.position.set(px, 5.95, 3.7);
          g.add(pBase, col, pCap);
        });

        // Roof slab, overhanging chhajja cornice & Nagara Shikhara dome
        const roof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.55, 9.8), marbleMat);
        roof.position.set(0, 6.35, -0.1);
        const eave = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.18, 10.4), roseSand);
        eave.position.set(0, 6.08, -0.05);
        const shikhara = new THREE.Mesh(new THREE.ConeGeometry(3.6, 5.6, 8), marbleMat);
        shikhara.position.set(0, 9.3, -1.6);
        const sTop = new THREE.Mesh(new THREE.ConeGeometry(2.0, 3.1, 8), roseSand);
        sTop.position.set(0, 11.4, -1.6);
        const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), goldMat);
        kalash.position.set(0, 13.0, -1.6);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.1, 8), goldMat);
        spire.position.set(0, 13.75, -1.6);
        const flagPivot = new THREE.Group();
        flagPivot.position.set(0.02, 14.0, -1.6);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.62), saffronFlag);
        flag.position.x = 0.65;
        flagPivot.add(flag);
        this.templeFlags.push({ pivot: flagPivot, phase: isRadhaKrishna ? 1.2 : 2.3 });
        g.add(roof, eave, shikhara, sTop, kalash, spire, flagPivot);

        // Marigold garland toran across open entrance arch
        for (let i = 0; i <= 14; i++) {
          const u = i / 14;
          const x = -3.8 + u * 7.6;
          const sag = Math.sin(u * Math.PI) * 0.58;
          const bead = new THREE.Mesh(
            new THREE.SphereGeometry(0.15, 7, 7),
            i % 2 === 0 ? marigoldMat : yellowFlower
          );
          bead.position.set(x, 5.82 - sag, 3.85);
          g.add(bead);
        }

        // Brass temple bell visibly hanging straight down from the temple ceiling beam on a wrought chain!
        const bPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.14, 12), goldMat);
        bPlate.position.set(0, 6.06, 2.65);
        g.add(bPlate);
        const bellPivot = new THREE.Group();
        bellPivot.position.set(0, 6.02, 2.65);
        for (let ci = 0; ci < 10; ci++) {
          const link = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 6, 10), goldMat);
          link.position.y = -0.11 - ci * 0.24;
          link.rotation.y = ci % 2 === 0 ? 0 : Math.PI / 2;
          bellPivot.add(link);
        }
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.42, 8), goldMat);
        chain.position.set(0, -1.21, 0);
        const bCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.16, 12), goldMat);
        bCrown.position.y = -2.48;
        const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.38, 0.48, 20), goldMat);
        bell.position.set(0, -2.76, 0);
        const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 8, 22), goldMat);
        bRim.rotation.x = Math.PI / 2;
        bRim.position.y = -3.0;
        const bClapper = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), goldMat);
        bClapper.position.y = -3.06;
        bellPivot.add(chain, bCrown, bell, bRim, bClapper);
        g.add(bellPivot);
        this.templeBells.push({ pivot: bellPivot, swingAmp: 0, type: lm.type });

        // Soft slanting golden sunbeam shafts inside the open mandapa
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xfff3c4,
          transparent: true,
          opacity: 0.11,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        [-1.35, 1.35].forEach((bx) => {
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.92, 6.2, 8, 1, true), beamMat);
          beam.position.set(bx, 3.25, -0.2);
          beam.rotation.z = bx > 0 ? 0.28 : -0.28;
          g.add(beam);
        });

        buildRadhaKrishnaShrine(g, {
          isRadhaKrishna,
          marbleMat,
          marigoldMat,
          yellowFlower,
          animatedProps: this.animatedProps,
        });
        // Interactive Brass Aarti Thali (orbits in front of Radha & Krishna when waved!)
        const aartiPivot = this._createAartiThali(goldMat);
        aartiPivot.position.set(0, 2.7, 0.15);
        aartiPivot.visible = false;
        g.add(aartiPivot);
        this.templeAartis.push({ type: lm.type, group: aartiPivot, timer: 0, cx: 0, cy: 2.7, cz: 0.15 });
        void flameMat;

        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(7.2, 1.25),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard(
              isRadhaKrishna ? 'RADHA KRISHNA MANDIR' : 'EASTWOOD MANDIR',
              '#7c2d12',
              '#fff3cf',
              '#d4a437',
              isRadhaKrishna ? 'Seek Birthday Aashirwaad' : 'Peace & Birthday Blessings'
            ),
          })
        );
        sign.position.set(0, 7.05, 4.82);
        g.add(sign);

        // Colliders ONLY on back wall, left wall, right wall & altar so Jeetu CAN walk straight inside!
        return {
          mesh: g,
          collider: null,
          extraColliders: [
            { shape: 'box', lx: 0, lz: -4.35, hw: 5.2, hd: 0.45, maxY: 7.0, mat: 'stone' },
            { shape: 'box', lx: -4.85, lz: -0.5, hw: 0.4, hd: 4.3, maxY: 7.0, mat: 'stone' },
            { shape: 'box', lx: 4.85, lz: -0.5, hw: 0.4, hd: 4.3, maxY: 7.0, mat: 'stone' },
            { shape: 'box', lx: 0, lz: -1.95, hw: 3.1, hd: 1.25, maxY: 2.2, mat: 'stone' },
          ],
        };
      }

      case 'childrens_park': {
        // Lush neighborhood Children's Park with Slide, Swing Set, See-Saw, Merry-Go-Round & 6 wild running kids!
        const lawn = new THREE.Mesh(
          new THREE.BoxGeometry(13.2, 0.14, 13.2),
          new THREE.MeshStandardMaterial({ map: this.textures.grassField('#498a3b', [4, 4]), roughness: 0.94 })
        );
        lawn.position.set(0, 0.07, 0);
        g.add(lawn);

        const fenceCols = [0xef4444, 0xf59e0b, 0x3b82f6, 0x10b981, 0xec4899];
        const addFenceSide = (len, fx, fz, rotY, leaveGate = false) => {
          const posts = Math.floor(len / 0.85);
          for (let i = 0; i <= posts; i++) {
            const offset = -len / 2 + (i / posts) * len;
            if (leaveGate && Math.abs(offset) < 2.2) continue;
            const picket = new THREE.Mesh(
              new THREE.BoxGeometry(0.18, 0.95, 0.1),
              new THREE.MeshStandardMaterial({ color: fenceCols[i % fenceCols.length], roughness: 0.72 })
            );
            picket.position.set(fx + Math.cos(rotY) * offset, 0.56, fz - Math.sin(rotY) * offset);
            picket.rotation.y = rotY;
            g.add(picket);
          }
        };
        addFenceSide(13.0, 0, -6.5, 0, false); // Back
        addFenceSide(13.0, -6.5, 0, Math.PI / 2, false); // Left
        addFenceSide(13.0, 6.5, 0, Math.PI / 2, false); // Right
        addFenceSide(13.0, 0, 6.5, 0, true); // Open front entrance gate!

        // Overhead colorful entrance arch signboard
        [-2.3, 2.3].forEach((px) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), darkWood);
          post.position.set(px, 1.8, 6.5);
          g.add(post);
        });
        const parkSign = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 1.1, 0.16),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard((lm.name || 'CHILDREN’S PARK').toUpperCase(), '#1d4ed8', '#fef9c3', '#facc15', 'Play Zone'),
          })
        );
        parkSign.position.set(0, 3.8, 6.5);
        g.add(parkSign);

        // 1. Colorful Slide
        const slideG = new THREE.Group();
        slideG.position.set(-3.4, 0.14, -3.2);
        const sMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
        const ladder = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 0.16), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 }));
        ladder.position.set(0, 1.2, -1.0);
        ladder.rotation.x = 0.25;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.1), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
        deck.position.set(0, 2.25, -0.3);
        const chute = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 3.4), sMat);
        chute.position.set(0, 1.18, 1.55);
        chute.rotation.x = 0.68;
        slideG.add(ladder, deck, chute);
        g.add(slideG);

        // 2. Animated Swing Set
        const swingFrame = new THREE.Group();
        swingFrame.position.set(3.2, 0.14, -3.0);
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4, metalness: 0.5 });
        const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.6, 8), frameMat);
        topBar.rotation.z = Math.PI / 2;
        topBar.position.y = 3.0;
        swingFrame.add(topBar);
        [-1.75, 1.75].forEach((sx) => {
          [-0.9, 0.9].forEach((sz) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.25, 8), frameMat);
            leg.position.set(sx, 1.5, sz * 0.5);
            leg.rotation.x = sz > 0 ? 0.28 : -0.28;
            swingFrame.add(leg);
          });
        });
        [-0.85, 0.85].forEach((ox, idx) => {
          const pivot = new THREE.Group();
          pivot.position.set(ox, 3.0, 0);
          [-0.24, 0.24].forEach((rx) => {
            const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.15, 5), ironMat);
            rope.position.set(rx, -1.08, 0);
            pivot.add(rope);
          });
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.36), new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xef4444 : 0xfacc15, roughness: 0.5 }));
          seat.position.y = -2.15;
          pivot.add(seat);
          swingFrame.add(pivot);
          this.parkRides.push({ type: 'swing', mesh: pivot, phase: idx * 1.4 });
        });
        g.add(swingFrame);

        // 3. Animated See-Saw
        const seeG = new THREE.Group();
        seeG.position.set(-2.9, 0.14, 2.2);
        const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.72, 6), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 }));
        fulcrum.position.y = 0.36;
        const plankPivot = new THREE.Group();
        plankPivot.position.y = 0.74;
        const plank = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.42), new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 }));
        plankPivot.add(plank);
        [-1.65, 1.65].forEach((ex) => {
          const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 6), ironMat);
          handle.position.set(ex * 0.72, 0.22, 0);
          plankPivot.add(handle);
        });
        seeG.add(fulcrum, plankPivot);
        this.parkRides.push({ type: 'seesaw', mesh: plankPivot, phase: (lm.x || 0) * 0.2 });
        g.add(seeG);

        // 4. Animated Merry-Go-Round
        const mgr = new THREE.Group();
        mgr.position.set(0.2, 0.14, -0.3);
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(1.75, 1.8, 0.18, 18),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
        );
        disc.position.y = 0.26;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.25, 10), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
        hub.position.y = 0.72;
        mgr.add(disc, hub);
        for (let hi = 0; hi < 4; hi++) {
          const ha = (hi / 4) * Math.PI * 2;
          const bar = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 12, Math.PI), ironMat);
          bar.position.set(Math.cos(ha) * 1.15, 0.48, Math.sin(ha) * 1.15);
          bar.rotation.y = -ha;
          mgr.add(bar);
        }
        g.add(mgr);
        this.parkRides.push({ type: 'merry', mesh: mgr });

        // Park wooden bench
        const bench = this._createWoodenBench(2.4, teakMat, ironMat);
        bench.position.set(3.8, 0.14, 3.6);
        bench.rotation.y = -Math.PI * 0.75;
        g.add(bench);

        // 6 Lively Animated 3D Kids Running Wild & Playing!
        const kidShirts = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x8b5cf6];
        for (let ki = 0; ki < 6; ki++) {
          const kid = new THREE.Group();
          const shirt = new THREE.MeshStandardMaterial({ color: kidShirts[ki % kidShirts.length], roughness: 0.65 });
          const shorts = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
          const skin = new THREE.MeshStandardMaterial({ color: ki % 2 === 0 ? 0xd9a07b : 0xc6865e, roughness: 0.6 });
          const hair = new THREE.MeshStandardMaterial({ color: 0x1e1512, roughness: 0.85 });

          const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.46, 10), shirt);
          torso.position.y = 0.68;
          const head = new THREE.Group();
          head.position.y = 1.08;
          const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skin);
          const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.192, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hair);
          hairCap.position.y = 0.02;
          head.add(skull, hairCap);
          [-1, 1].forEach((side) => {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), skin);
            ear.scale.set(0.45, 1.1, 0.7);
            ear.position.set(side * 0.17, 0, 0);
            const ew = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf8f5ef }));
            ew.position.set(side * 0.062, 0.02, 0.155);
            const ep = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), new THREE.MeshBasicMaterial({ color: 0x16110e }));
            ep.position.set(side * 0.062, 0.02, 0.175);
            head.add(ear, ew, ep);
          });
          const kNose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), skin);
          kNose.position.set(0, -0.02, 0.178);
          const kSmile = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.01, 5, 8, Math.PI), new THREE.MeshBasicMaterial({ color: 0x9b494e }));
          kSmile.position.set(0, -0.062, 0.155);
          kSmile.rotation.z = Math.PI;
          head.add(kNose, kSmile);

          const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.12), shorts);
          leftLeg.position.set(-0.09, 0.26, 0);
          const rightLeg = leftLeg.clone();
          rightLeg.position.x = 0.09;
          const kShoeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
          const lSh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.2), kShoeMat);
          lSh.position.set(-0.09, 0.05, 0.03);
          const rSh = lSh.clone();
          rSh.position.x = 0.09;
          const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.09), shirt);
          leftArm.position.set(-0.24, 0.74, 0);
          const rightArm = leftArm.clone();
          rightArm.position.x = 0.24;
          kid.add(torso, head, leftLeg, rightLeg, lSh, rSh, leftArm, rightArm);
          g.add(kid);
          this.parkKids.push({
            mesh: kid,
            leftLeg,
            rightLeg,
            leftArm,
            rightArm,
            radiusX: 2.2 + (ki % 3) * 1.45,
            radiusZ: 2.0 + ((ki + 1) % 3) * 1.3,
            speed: 0.95 + (ki % 4) * 0.32,
            phase: (ki / 6) * Math.PI * 2,
            dir: ki % 2 === 0 ? 1 : -1,
            fig8: ki % 2 === 1,
          });
        }

        // Playful bouncing soccer ball rolled around between the kids!
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 10),
          new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.42 })
        );
        const stripe = new THREE.Mesh(
          new THREE.TorusGeometry(0.23, 0.032, 5, 12),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
        );
        ball.add(stripe);
        ball.position.set(0, 0.38, 2.5);
        g.add(ball);
        this.parkBalls.push({ mesh: ball, phase: (lm.x || 0) * 0.3 });

        // Open front gate, solid side/back fence rails & bench only!
        return {
          mesh: g,
          collider: null,
          extraColliders: [
            { shape: 'box', lx: 0, lz: -6.5, hw: 6.6, hd: 0.3, maxY: 1.5, mat: 'wood' },
            { shape: 'box', lx: -6.5, lz: 0, hw: 0.3, hd: 6.6, maxY: 1.5, mat: 'wood' },
            { shape: 'box', lx: 6.5, lz: 0, hw: 0.3, hd: 6.6, maxY: 1.5, mat: 'wood' },
            { shape: 'box', lx: -4.4, lz: 6.5, hw: 2.2, hd: 0.3, maxY: 1.5, mat: 'wood' },
            { shape: 'box', lx: 4.4, lz: 6.5, hw: 2.2, hd: 0.3, maxY: 1.5, mat: 'wood' },
          ],
        };
      }

      case 'heritage_chhatri': {
        // Ornate carved octagonal Sandstone & Marble Pavilion Monument
        const base1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.75, 0.45, 8), deepSandMat);
        base1.position.y = 0.22;
        const base2 = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.1, 0.45, 8), sandMat);
        base2.position.y = 0.65;
        g.add(base1, base2);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 10), whiteStone);
          col.position.set(Math.cos(a) * 3.1, 2.75, Math.sin(a) * 3.1);
          g.add(col);
        }
        const cornice = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 3.45, 0.38, 8), deepSandMat);
        cornice.position.y = 4.78;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.9, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), whiteStone);
        dome.position.y = 4.92;
        const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), brassMat);
        kalash.position.y = 7.95;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.95, 8), brassMat);
        spire.position.y = 8.6;
        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(4.4, 0.95),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard((lm.name || 'HERITAGE CHHATRI').toUpperCase(), '#3d2817', '#f5e6c4', '#c89a38', 'Historic Monument'),
          })
        );
        plaque.position.set(0, 4.15, 3.32);
        g.add(cornice, dome, kalash, spire, plaque);
        collider = { hw: 3.8, hd: 3.8, maxY: 9.2 };
        break;
      }

      case 'kanch_mandir': {
        // Indore's mirrored Jain Glass Temple pavilion
        const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x2f858a, roughness: 0.14, metalness: 0.65 });
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.85, 7.6), whiteStone);
        plinth.position.y = 0.42;
        const body = new THREE.Mesh(new THREE.BoxGeometry(8.6, 6.2, 6.4), whiteStone);
        body.position.y = 3.9;
        const mirrorBand = new THREE.Mesh(new THREE.BoxGeometry(8.75, 1.35, 6.55), mirrorMat);
        mirrorBand.position.y = 4.2;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.45, 7.0), deepSandMat);
        roof.position.y = 7.2;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 12), mirrorMat);
        dome.position.y = 8.8;
        const kalash = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.2, 8), brassMat);
        kalash.position.y = 11.4;
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.8, 1.25),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('KANCH MANDIR', '#134e4a', '#f0fdfa', '#d4a437', 'Indore Glass Temple'),
          })
        );
        sign.position.set(0, 6.1, 3.24);
        g.add(plinth, body, mirrorBand, roof, dome, kalash, sign);
        collider = { hw: 4.8, hd: 3.8, maxY: 12 };
        break;
      }

      case 'kishore_memorial': {
        // Musical tribute monument for Khandwa legend Kishore Kumar
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.65, 6.0), sandMat);
        plinth.position.y = 0.32;
        const archBack = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 1.4), deepSandMat);
        archBack.position.set(0, 3.3, -1.2);
        const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.16, 24), ironMat);
        vinyl.rotation.x = Math.PI / 2;
        vinyl.position.set(0, 3.2, -0.35);
        const vinylLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.18, 18), brassMat);
        vinylLabel.rotation.x = Math.PI / 2;
        vinylLabel.position.set(0, 3.2, -0.34);
        [-2.8, 2.8].forEach((px) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 5.2, 10), whiteStone);
          p.position.set(px, 3.2, 1.2);
          g.add(p);
        });
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.5, 3.4), whiteStone);
        lintel.position.set(0, 5.95, 0.1);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.8, 1.22),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('KISHORE MEMORIAL', '#451a03', '#fef3c7', '#d4a437', 'Khandwa Musical Tribute'),
          })
        );
        sign.position.set(0, 5.95, 1.84);
        g.add(plinth, archBack, vinyl, vinylLabel, lintel, sign);
        collider = { hw: 4.5, hd: 3.0, maxY: 6.8 };
        break;
      }

      case 'jang_azadi': {
        // Tall heroic red-sandstone Punjab memorial minar
        const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1.2, 8), brickMat);
        base.position.y = 0.6;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.35, 11.5, 8), deepSandMat);
        shaft.position.y = 6.95;
        const collar = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.22, 8, 16), brassMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 12.6;
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.8, 10), brassMat);
        flame.position.y = 14.1;
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(5.6, 1.2),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('JANG-E-AZADI MINAR', '#7f1d1d', '#fef2f2', '#d4a437', 'Jalandhar Heritage'),
          })
        );
        sign.position.set(0, 3.2, 2.55);
        g.add(base, shaft, collar, flame, sign);
        collider = { hw: 4.0, hd: 4.0, maxY: 16 };
        break;
      }

      default:
        return null;
    }

    g.traverse((c) => {
      if (c.isMesh && !c.material?.transparent) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    return { mesh: g, collider };
  }

  tossBreadCrumb(count = 4) {
    if (!this.sarovarFishGroup) return;
    const crumbMat = new THREE.MeshStandardMaterial({ color: 0xe6be73, roughness: 0.9 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + Math.random() * 0.04, 0), crumbMat);
      // Start near north shore (local +Z inside fishGroup) facing south toward pond center
      const sx = (Math.random() - 0.5) * 1.1;
      const sz = 4.25;
      const sy = 1.4;
      m.position.set(sx, sy, sz);
      this.sarovarFishGroup.add(m);
      this.breadCrumbs.push({
        mesh: m,
        x: sx,
        y: sy,
        z: sz,
        vx: (Math.random() - 0.5) * 2.6,
        vy: 2.1 + Math.random() * 1.4,
        vz: -3.2 - Math.random() * 2.8,
        landed: false,
        life: 9.0 + Math.random() * 3.0,
      });
    }
  }

  _addWaitingPassengers(group, sp, isBus) {
    const spots = isBus
      ? [
          { x: sp.x + 8.6, z: sp.z + 1.5, col: 0x1d4ed8, bag: 0x92400e },
          { x: sp.x - 8.4, z: sp.z - 0.8, col: 0xbe123c, bag: 0x1e293b },
          { x: sp.x + 12.6, z: sp.z - 1.2, col: 0x0f766e, bag: 0x713f12 },
        ]
      : [
          { x: sp.x + 9.2, z: sp.z - 0.8, col: 0x0369a1, bag: 0x7c2d12 },
          { x: sp.x - 9.8, z: sp.z - 0.6, col: 0x9333ea, bag: 0x1e293b },
          { x: sp.x + 15.2, z: sp.z - 1.5, col: 0x15803d, bag: 0xb45309 },
          { x: sp.x - 16.0, z: sp.z - 1.5, col: 0xb91c1c, bag: 0x334155 },
        ];
    spots.forEach((p, idx) => {
      const g = new THREE.Group();
      const skin = new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xdba27c : 0xc68860, roughness: 0.68 });
      const outfit = new THREE.MeshStandardMaterial({ color: p.col, roughness: 0.8 });
      const pant = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.85, 10), outfit);
      body.position.y = 1.15;
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.72, 8), pant);
      legs.position.y = 0.36;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 10), skin);
      head.position.y = 1.82;
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.58),
        new THREE.MeshStandardMaterial({ color: 0x1c1411, roughness: 0.7 })
      );
      hair.position.y = 1.86;
      // Waiting suitcase beside passenger
      const caseM = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.56, 0.24),
        new THREE.MeshStandardMaterial({ color: p.bag, roughness: 0.65 })
      );
      caseM.position.set(0.48, 0.28, 0.08);
      g.add(body, legs, head, hair, caseM);
      g.position.set(p.x, 0.85, p.z);
      g.rotation.y = Math.PI + (idx % 2 === 0 ? 0.2 : -0.2);
      g.traverse((m) => {
        if (m.isMesh) m.castShadow = true;
      });
      group.add(g);
    });
  }

  releaseFloatingDiya() {
    if (!this.sarovarFishGroup) return;
    if (this.floatingDiyas.length > 14) {
      const old = this.floatingDiyas.shift();
      this.sarovarFishGroup.remove(old.mesh);
    }
    const diya = new THREE.Group();
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.12, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 })
    );
    const petalRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.032, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.65 })
    );
    petalRim.rotation.x = Math.PI / 2;
    petalRim.position.y = 0.03;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.18, 7),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    flame.position.y = 0.14;
    diya.add(bowl, petalRim, flame);
    const sx = (Math.random() - 0.5) * 1.4;
    const sz = 3.65;
    diya.position.set(sx, 0.08, sz);
    this.sarovarFishGroup.add(diya);
    this.floatingDiyas.push({
      mesh: diya,
      flame,
      x: sx,
      z: sz,
      vx: (Math.random() - 0.5) * 0.22,
      vz: -0.26 - Math.random() * 0.14,
      phase: Math.random() * Math.PI * 2,
    });
  }

  ringTempleBell(type) {
    let rang = false;
    for (const b of this.templeBells) {
      if (!type || b.type === type) {
        b.swingAmp = 0.62;
        rang = true;
      }
    }
    return rang;
  }

  _createAartiThali(goldMat) {
    const thali = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.06, 18), goldMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 6, 18), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.03;
    // Glowing brass diya lamp in the center
    const diya = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.09, 10), goldMat);
    diya.position.y = 0.08;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.28, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd54f })
    );
    flame.position.y = 0.26;
    // Tiny kumkum & haldi katoris + marigold petals
    const k1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.06, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
    k1.position.set(-0.2, 0.06, 0.14);
    const k2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.06, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }));
    k2.position.set(0.2, 0.06, 0.14);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.48, 16),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
    );
    halo.position.y = 0.25;
    thali.add(plate, rim, diya, flame, k1, k2, halo);
    return thali;
  }

  triggerTempleAarti(type) {
    let started = false;
    for (const a of this.templeAartis) {
      if (!type || a.type === type) {
        a.timer = 3.8;
        a.group.visible = true;
        started = true;
      }
    }
    return started;
  }

  applyWeather(mode = 'clear') {
    if (!this._cityLights || !this._cityMood) return;
    const { hemi, sun, scene } = this._cityLights;
    const p = this._cityMood;
    if (mode === 'golden') {
      sun.color.setHex(0xffbe6b);
      sun.intensity = p.sunIntensity * 1.08;
      hemi.color.setHex(0xffe0b2);
      scene.background = new THREE.Color(0xdca06b);
      scene.fog.color.setHex(0xdca06b);
      scene.fog.density = Math.max(0.0085, p.fogDensity * 1.15);
    } else if (mode === 'drizzle') {
      sun.color.setHex(0xb8c9d9);
      sun.intensity = p.sunIntensity * 0.62;
      hemi.color.setHex(0x9fb4c8);
      scene.background = new THREE.Color(0x8899ab);
      scene.fog.color.setHex(0x8899ab);
      scene.fog.density = 0.0155;
    } else {
      sun.color.setHex(p.sunColor);
      sun.intensity = p.sunIntensity;
      hemi.color.setHex(p.hemiSky);
      scene.background = new THREE.Color(p.fog);
      scene.fog.color.setHex(p.fog);
      scene.fog.density = p.fogDensity;
    }
  }

  /**
   * Smoothly drives sky dome, fog, sun/moon position, starfield, window glow, lamps, and clock hands
   * for any 24-hour clock value (0..24). Returns the computed nightFactor (0 = bright day, 1 = night).
   */
  setDayNight(hours) {
    if (!this._cityLights) return 0;
    const h = ((hours % 24) + 24) % 24;
    const { hemi, sun, scene } = this._cityLights;

    const kf = [
      { h: 0.0, top: 0x091024, hor: 0x1b2948, fog: 0x141d34, sunCol: 0xb9ccf2, sunInt: 0.88, hemiSky: 0x4c628d, hemiInt: 0.62, night: 1.0 },
      { h: 5.5, top: 0x202c52, hor: 0xbf7d6b, fog: 0x7a5c65, sunCol: 0xffb382, sunInt: 1.15, hemiSky: 0xa48ca2, hemiInt: 0.68, night: 0.65 },
      { h: 7.5, top: 0x4585c2, hor: 0xecd2a9, fog: 0xe6cfa8, sunCol: 0xffe6b8, sunInt: 2.25, hemiSky: 0xfff3d8, hemiInt: 0.84, night: 0.12 },
      { h: 12.5, top: 0x2c72b8, hor: 0xc2ddef, fog: 0xc7deee, sunCol: 0xfff6e5, sunInt: 2.55, hemiSky: 0xdceeff, hemiInt: 0.92, night: 0.0 },
      { h: 17.5, top: 0x423059, hor: 0xe69062, fog: 0xd68962, sunCol: 0xffb37a, sunInt: 2.1, hemiSky: 0xffca9f, hemiInt: 0.78, night: 0.35 },
      { h: 19.5, top: 0x161f38, hor: 0x5a436e, fog: 0x2e2a45, sunCol: 0xcfd6f5, sunInt: 1.1, hemiSky: 0x6b77ab, hemiInt: 0.7, night: 0.85 },
      { h: 24.0, top: 0x091024, hor: 0x1b2948, fog: 0x141d34, sunCol: 0xb9ccf2, sunInt: 0.88, hemiSky: 0x4c628d, hemiInt: 0.62, night: 1.0 },
    ];
    let a = kf[0];
    let b = kf[1];
    for (let i = 0; i < kf.length - 1; i++) {
      if (h >= kf[i].h && h <= kf[i + 1].h) {
        a = kf[i];
        b = kf[i + 1];
        break;
      }
    }
    const u = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h);
    const lerpCol = (c1, c2) => new THREE.Color(c1).lerp(new THREE.Color(c2), u);
    const topC = lerpCol(a.top, b.top);
    const horC = lerpCol(a.hor, b.hor);
    const fogC = lerpCol(a.fog, b.fog);
    const sunC = lerpCol(a.sunCol, b.sunCol);
    const hemiC = lerpCol(a.hemiSky, b.hemiSky);
    const nightF = a.night + (b.night - a.night) * u;

    if (this._skyMat) {
      this._skyMat.uniforms.topColor.value.copy(topC);
      this._skyMat.uniforms.bottomColor.value.copy(horC);
    }
    if (this._starPoints) {
      this._starPoints.visible = nightF > 0.3;
      if (this._starPoints.material) {
        this._starPoints.material.opacity = Math.min(1, Math.max(0, (nightF - 0.3) * 1.45));
      }
    }
    scene.background = fogC;
    if (scene.fog) scene.fog.color.copy(fogC);
    sun.color.copy(sunC);
    sun.intensity = a.sunInt + (b.sunInt - a.sunInt) * u;
    const arc = ((h - 6) / 12) * Math.PI;
    sun.position.set(
      Math.cos(arc) * 44,
      Math.max(14, Math.sin(arc) * 46),
      26
    );
    hemi.color.copy(hemiC);
    hemi.intensity = a.hemiInt + (b.hemiInt - a.hemiInt) * u;

    this.kit.setNightFactor(nightF);
    this.kit.setClockHours(h);

    // Live Day ↔ Night transformation at Indore Sarafa Bazaar!
    if (this.sarafaState) {
      const isNight = nightF > 0.42;
      this.sarafaState.shuttersGroup.visible = isNight;
      this.sarafaState.nightStallsGroup.visible = isNight;
      this.sarafaState.dayDisplayGroup.visible = !isNight;
      for (const sm of this.sarafaState.steamMeshes) {
        sm.visible = isNight;
      }
    }
    return nightF;
  }

  update(t, dt = 0.016, playerPos = null) {
    for (const prop of this.animatedProps) {
      if (prop.type === 'steam') {
        const cycle = (t * 0.72 + prop.baseY) % 1;
        prop.mesh.position.y = prop.baseY + cycle * 1.3;
        prop.mesh.scale.setScalar(0.55 + cycle * 1.1);
        prop.mesh.material.opacity = (1 - cycle) * 0.44;
      } else if (prop.type === 'steamPlume') {
        const u = (t * prop.speed + prop.phase) % 1;
        prop.mesh.position.set(
          prop.baseX + Math.sin(t * 1.6 + prop.phase * 6.28) * prop.drift * u + 0.14 * u,
          prop.baseY + u * prop.rise,
          prop.baseZ + Math.cos(t * 1.3 + prop.phase * 6.28) * prop.drift * 0.65 * u
        );
        prop.mesh.scale.setScalar(0.52 + u * 1.55);
        prop.mesh.material.opacity = Math.sin(u * Math.PI) * prop.maxOpacity;
      } else if (prop.type === 'tadkaSpark') {
        const u = (t * 1.65 + prop.phase) % 1;
        const r = 0.28 * u;
        prop.mesh.position.set(
          prop.baseX + Math.cos(prop.angle) * r,
          prop.baseY + Math.sin(u * Math.PI) * 0.58,
          prop.baseZ + Math.sin(prop.angle) * r
        );
        prop.mesh.material.opacity = (1 - u) * 0.9;
        prop.mesh.scale.setScalar(1 - u * 0.5);
      } else if (prop.type === 'flameFlicker') {
        prop.mesh.scale.set(
          prop.baseScale * (1 + Math.sin(t * 13 + prop.phase) * 0.11),
          prop.baseScale * (1 + Math.cos(t * 10.5 + prop.phase) * 0.18),
          prop.baseScale
        );
      } else if (prop.type === 'clock') {
        prop.minHand.rotation.z = -t * 0.45;
        prop.hrHand.rotation.z = -t * 0.04;
      } else if (prop.type === 'fountainDrop') {
        // Real ballistic gravity projectile arc: y(u) = y0 + v0*u - 0.5*g*u^2
        const u = (t * 0.95 + prop.phase) % 1;
        const r = prop.spread * u;
        const vy = prop.speed;
        const g = 9.8;
        const y = prop.originY + vy * u - 0.5 * g * u * u;
        prop.mesh.position.set(Math.sin(prop.angle) * r, Math.max(0.75, y), Math.cos(prop.angle) * r);
        prop.mesh.scale.setScalar(0.75 + (1 - u) * 0.55);
      } else if (prop.type === 'ripple') {
        const u = (t * 0.55) % 1;
        prop.mesh.scale.setScalar(0.55 + u * 1.05);
        prop.mesh.material.opacity = (1 - u) * 0.5;
      } else if (prop.type === 'waterDrop') {
        const u = (t * prop.speed) % 1;
        prop.mesh.position.y = prop.topY - u * (prop.topY - prop.botY);
      }
    }

    // Animate temple saffron flags swaying gently in the breeze
    for (const tf of this.templeFlags) {
      tf.pivot.rotation.y = Math.sin(t * 2.4 + tf.phase) * 0.28;
      tf.pivot.rotation.z = Math.cos(t * 1.8 + tf.phase) * 0.05;
    }

    // Animate waving brass Aarti thali orbiting CLOCKWISE in front of the temple deities!
    for (const a of this.templeAartis) {
      if (a.timer > 0) {
        a.timer = Math.max(0, a.timer - dt);
        const elapsed = 3.8 - a.timer;
        // Facing shrine (-Z), +X is screen-right & +Y is screen-up: PI/2 -> 0 -> -PI/2 -> -PI is TRUE CLOCKWISE!
        const ang = Math.PI / 2 - elapsed * 3.4;
        a.group.position.set(
          a.cx + Math.cos(ang) * 0.95,
          a.cy + Math.sin(ang) * 0.72,
          a.cz + Math.sin(ang * 0.5) * 0.14
        );
        a.group.rotation.y = Math.sin(t * 2) * 0.15;
        if (a.timer <= 0) a.group.visible = false;
      }
    }

    // Animate Khandwa Football Ground swaying corner flags
    if (this.footballPitch?.flags) {
      for (const fl of this.footballPitch.flags) {
        fl.mesh.rotation.y = Math.sin(t * 2.8 + fl.phase) * 0.34;
      }
    }

    // Animate Khandwa Dadaji sacred dhuni fire flames
    if (this.khandwaDhuniFlames?.length) {
      for (const f of this.khandwaDhuniFlames) {
        const flick = 0.85 + Math.sin(t * 11.2 + f.phase) * 0.22 + Math.cos(t * 17.5 + f.phase * 1.3) * 0.1;
        f.mesh.scale.set(0.92 + Math.sin(t * 9.0 + f.phase) * 0.1, flick, 0.92 + Math.cos(t * 8.4 + f.phase) * 0.1);
        f.mesh.position.y = f.baseY + (flick - 1.0) * 0.5;
      }
    }

    // Animate Ghanta Ghar bell swing on hourly chime
    if (this.ghantaGharBell && this.ghantaGharSwingTimer > 0) {
      this.ghantaGharSwingTimer = Math.max(0, this.ghantaGharSwingTimer - dt);
      const decay = Math.min(1, this.ghantaGharSwingTimer / 1.6);
      this.ghantaGharBell.rotation.z = Math.sin(t * 6.5) * 0.38 * decay;
      if (this.ghantaGharSwingTimer === 0) this.ghantaGharBell.rotation.z = 0;
    }

    // Animate Hanuwantiya Bay floating collectible cupcakes
    if (this.khandwaBoatCupcakes?.length) {
      for (const c of this.khandwaBoatCupcakes) {
        if (c.collected) continue;
        c.mesh.rotation.y = t * 2.1 + c.phase;
        c.mesh.position.y = 1.02 + Math.sin(t * 2.8 + c.phase) * 0.16;
      }
    }

    // Animate Jalandhar Wonderland coaster, wave pool, rain-dance tiles & Nikku Park
    if (this.jalandharAnim) {
      const ja = this.jalandharAnim;
      if (ja.coasterCar) {
        const a = t * 1.15;
        ja.coasterCar.position.set(-18 + Math.cos(a) * 14.5, 12.9 + Math.sin(a * 2) * 0.45, -8 + Math.sin(a) * 14.5);
        ja.coasterCar.rotation.y = -a;
      }
      if (ja.waveStripes?.length) {
        for (const ws of ja.waveStripes) {
          ws.mesh.position.z = 4.5 + ((t * 3.8 + ws.idx * 4.5) % 16.5);
        }
      }
      if (ja.rainTiles?.length) {
        for (const rt of ja.rainTiles) {
          rt.mat.emissiveIntensity = 0.25 + (Math.sin(t * 4.2 + rt.phase) * 0.5 + 0.5) * 0.95;
        }
      }
      if (ja.nikkuCarousel) {
        ja.nikkuCarousel.rotation.y = t * 0.85;
      }
      if (ja.nikkuJets?.length) {
        for (const jt of ja.nikkuJets) {
          const s = 0.55 + (Math.sin(t * 4.4 + jt.phase) * 0.5 + 0.5) * 0.85;
          jt.mesh.scale.y = s;
        }
      }
    }

    // Animate Eastwood Village Plaza Fountain, Cinema marquee, Toy Train, Teacups & Rangla Punjab Haveli
    if (this.eastwoodAnim) {
      const ea = this.eastwoodAnim;
      // Shifting RGB underwater glow at Plaza Fountain
      if (ea.fountainLight && ea.fountainWaterMat) {
        const hue = (t * 0.14) % 1;
        ea.fountainLight.color.setHSL(hue, 0.82, 0.58);
        ea.fountainWaterMat.emissive.setHSL(hue, 0.85, 0.42);
      }
      if (ea.fountainJets?.length) {
        for (const j of ea.fountainJets) {
          j.mesh.scale.y = 0.72 + (Math.sin(t * 4.2 + j.phase) * 0.5 + 0.5) * 0.52;
        }
      }
      // Chasing Cinema marquee bulbs
      if (ea.cinemaBulbs?.length) {
        for (const b of ea.cinemaBulbs) {
          const pulse = Math.sin(t * 5.6 - b.phase) > 0.15;
          b.mat.color.setHex(pulse ? 0xfff3b0 : 0xa16207);
        }
      }
      // Oval Play Zone Toy Train & puffing steam
      if (ea.toyTrainGroup) {
        const { loco, coach1, coach2, rx, rz } = ea.toyTrainGroup.userData;
        const speed = 0.42;
        const placeCar = (car, ang) => {
          car.position.set(Math.cos(ang) * rx, 0.28, Math.sin(ang) * rz);
          const dx = -Math.sin(ang) * rx;
          const dz = Math.cos(ang) * rz;
          car.rotation.y = Math.atan2(dx, dz);
        };
        const a0 = t * speed;
        placeCar(loco, a0);
        placeCar(coach1, a0 - 0.2);
        placeCar(coach2, a0 - 0.38);
        if (ea.trainSteam?.length) {
          const lx = Math.cos(a0) * rx;
          const lz = Math.sin(a0) * rz;
          for (const puff of ea.trainSteam) {
            const cyc = (t * 1.15 + puff.phase) % 1;
            puff.mesh.position.set(lx, 2.5 + cyc * 2.4, lz);
            puff.mesh.scale.setScalar(0.5 + cyc * 1.3);
          }
        }
      }
      if (ea.teacupGroup) {
        ea.teacupGroup.rotation.y = t * 0.7;
      }
      // Rangla Punjab Haveli living heritage animations
      if (ea.puppetNodes?.length) {
        for (const pn of ea.puppetNodes) {
          pn.mesh.position.y = pn.baseY + Math.abs(Math.sin(t * 4.5 + pn.phase)) * 0.36;
          pn.mesh.rotation.z = Math.sin(t * 3.8 + pn.phase) * 0.16;
        }
      }
      if (ea.potterWheel) {
        ea.potterWheel.rotation.y = t * 4.8;
      }
      if (ea.loomShuttle) {
        ea.loomShuttle.position.x = Math.sin(t * 3.4) * 1.55;
      }
      if (ea.bhangraDancers?.length) {
        for (const dn of ea.bhangraDancers) {
          const beat = Math.sin(t * 6.4 + dn.phase);
          dn.mesh.position.y = dn.baseY + Math.abs(beat) * 0.38;
          dn.armL.rotation.z = 0.55 + beat * 0.42;
          dn.armR.rotation.z = -0.55 - beat * 0.42;
        }
      }
    }

    // 1. Update tossed bread crumbs inside the Gurudwara square Sarovar
    for (let i = this.breadCrumbs.length - 1; i >= 0; i--) {
      const b = this.breadCrumbs[i];
      b.life -= dt;
      if (!b.landed) {
        b.vy -= 9.8 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.x = Math.max(-3.6, Math.min(3.6, b.x));
        b.z = Math.max(-3.6, Math.min(3.6, b.z));
        if (b.y <= 0.1) {
          b.y = 0.1;
          b.landed = true;
          b.vx = 0;
          b.vz = 0;
        }
      } else {
        b.y = 0.09 + Math.sin(t * 3.5 + i) * 0.02;
      }
      b.mesh.position.set(b.x, b.y, b.z);
      if (b.life <= 0) {
        if (this.sarovarFishGroup) this.sarovarFishGroup.remove(b.mesh);
        this.breadCrumbs.splice(i, 1);
      }
    }

    // 2. Animate 14 swimming fish (attracted straight toward floating bread crumbs!)
    for (const f of this.sarovarFish) {
      let nearestCrumb = null;
      let nearestDist = 4.6;
      for (const b of this.breadCrumbs) {
        if (!b.landed) continue;
        const d = Math.hypot(b.x - f.x, b.z - f.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearestCrumb = b;
        }
      }

      if (nearestCrumb) {
        f.targetAngle = Math.atan2(nearestCrumb.x - f.x, nearestCrumb.z - f.z);
        if (nearestDist < 0.36) {
          nearestCrumb.life -= dt * 3.2; // fish nibbles bread!
        }
      } else {
        f.turnTimer -= dt;
        if (f.turnTimer <= 0 || Math.abs(f.x) > 3.1 || Math.abs(f.z) > 3.1) {
          f.turnTimer = 1.6 + Math.random() * 2.2;
          if (Math.abs(f.x) > 2.9 || Math.abs(f.z) > 2.9) {
            f.targetAngle = Math.atan2(-f.x, -f.z) + (Math.random() - 0.5) * 0.6;
          } else {
            f.targetAngle = f.angle + (Math.random() - 0.5) * 1.8;
          }
        }
      }

      let da = f.targetAngle - f.angle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      f.angle += da * Math.min(1, dt * (nearestCrumb ? 5.2 : 2.2));
      const spd = nearestCrumb ? f.speed * 1.75 : f.speed;
      f.x = Math.max(-3.55, Math.min(3.55, f.x + Math.sin(f.angle) * spd * dt));
      f.z = Math.max(-3.55, Math.min(3.55, f.z + Math.cos(f.angle) * spd * dt));
      f.mesh.position.set(f.x, f.y + Math.sin(t * 2.1 + f.phase) * 0.025, f.z);
      f.mesh.rotation.y = f.angle;
      f.tail.rotation.y = Math.sin(t * (nearestCrumb ? 15 : 8.5) + f.phase) * 0.42;
    }

    // 2B. Animate gliding ducks on Betma Town Talab
    for (const d of this.talabDucks) {
      const a = t * d.speed * d.dir + d.phase;
      const x = Math.cos(a) * d.rx;
      const z = Math.sin(a) * d.rz;
      const vx = -Math.sin(a) * d.rx * d.dir;
      const vz = Math.cos(a) * d.rz * d.dir;
      d.mesh.position.set(x, 0.42 + Math.sin(t * 2.5 + d.phase) * 0.03, z);
      d.mesh.rotation.y = Math.atan2(vx, vz);
    }

    // 2C. Animate paddle boats drifting gently on Indore's Pipliyapala Lake
    for (const b of this.lakeBoats) {
      const a = t * b.speed * b.dir + b.phase;
      const x = Math.cos(a) * b.rx;
      const z = Math.sin(a) * b.rz;
      const vx = -Math.sin(a) * b.rx * b.dir;
      const vz = Math.cos(a) * b.rz * b.dir;
      b.mesh.position.set(x, 0.34 + Math.sin(t * 1.9 + b.phase) * 0.035, z);
      b.mesh.rotation.y = Math.atan2(vx, vz);
    }

    // 3. Animate Children's Park rides (swings, see-saw, merry-go-round)
    for (const ride of this.parkRides) {
      if (ride.type === 'swing') {
        ride.mesh.rotation.x = Math.sin(t * 2.1 + ride.phase) * 0.48;
      } else if (ride.type === 'seesaw') {
        ride.mesh.rotation.z = Math.sin(t * 1.8 + ride.phase) * 0.28;
      } else if (ride.type === 'merry') {
        ride.mesh.rotation.y = t * 1.15;
      }
    }

    // 4. Animate wild running & playing kids in EVERY town's Children's Park!
    for (const k of this.parkKids) {
      const a = t * k.speed * k.dir + k.phase;
      const x = Math.sin(a) * k.radiusX;
      const z = (k.fig8 ? Math.sin(a * 2) * 0.72 : Math.cos(a)) * k.radiusZ;
      const dx = Math.cos(a) * k.radiusX * k.speed * k.dir;
      const dz = (k.fig8 ? Math.cos(a * 2) * 1.44 : -Math.sin(a)) * k.radiusZ * k.speed * k.dir;
      const hop = Math.abs(Math.sin(t * 6.8 + k.phase)) * 0.2;
      k.mesh.position.set(x, 0.14 + hop, z);
      k.mesh.rotation.y = Math.atan2(dx, dz);
      const swing = Math.sin(t * 10.5 + k.phase) * 0.78;
      k.leftLeg.rotation.x = swing;
      k.rightLeg.rotation.x = -swing;
      k.leftArm.rotation.x = -swing * 1.1;
      k.rightArm.rotation.x = swing * 1.1;
    }

    // 5. Floating warm diyas gently drifting across Gurudwara Sarovar
    for (const d of this.floatingDiyas) {
      d.x = Math.max(-3.4, Math.min(3.4, d.x + d.vx * dt + Math.sin(t * 0.7 + d.phase) * 0.05 * dt));
      d.z = Math.max(-3.4, Math.min(3.7, d.z + d.vz * dt));
      if (d.z <= -3.35) d.vz = Math.abs(d.vz) * 0.65;
      if (Math.abs(d.x) >= 3.35) d.vx *= -1;
      d.mesh.position.set(d.x, 0.08 + Math.sin(t * 2.4 + d.phase) * 0.025, d.z);
      d.flame.scale.set(
        1 + Math.sin(t * 14 + d.phase) * 0.14,
        1 + Math.cos(t * 11 + d.phase) * 0.18,
        1
      );
    }

    // 6. Damped pendulum swing on brass temple bells
    for (const b of this.templeBells) {
      if (b.swingAmp > 0.005) {
        b.pivot.rotation.x = Math.sin(t * 9.5) * b.swingAmp;
        b.swingAmp *= Math.max(0, 1 - dt * 1.15);
      } else {
        b.pivot.rotation.x = 0;
      }
    }

    // 7. Playful bouncing football in every Children's Park
    for (const pb of this.parkBalls) {
      const a = t * 1.25 + pb.phase;
      pb.mesh.position.set(Math.cos(a) * 2.8, 0.36 + Math.abs(Math.sin(t * 4.2 + pb.phase)) * 0.42, 1.2 + Math.sin(a * 1.4) * 2.2);
      pb.mesh.rotation.x += dt * 4.5;
      pb.mesh.rotation.z += dt * 3.2;
    }

    // 8. Fluttering butterflies around the central garden & children's parks
    for (const bf of this.butterflies) {
      bf.angle += bf.speed * bf.dir * dt;
      const radWobble = Math.sin(t * 1.4 + bf.phase) * 0.85;
      const r = bf.radius + radWobble;
      const x = bf.cx + Math.sin(bf.angle) * r;
      const z = bf.cz + Math.cos(bf.angle) * r;
      const y = bf.baseY + Math.sin(t * 2.3 + bf.phase) * 0.36 + Math.sin(t * 4.7 + bf.phase * 2) * 0.08;
      bf.mesh.position.set(x, y, z);
      bf.mesh.rotation.y = bf.angle + (bf.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const flap = Math.sin(t * bf.flapSpeed + bf.phase) * 0.92;
      bf.leftWing.rotation.z = flap;
      bf.rightWing.rotation.z = -flap;
    }

    // 9. Hopping & pecking courtyard sparrows (gently hop away if Jeetu walks close!)
    for (const sp of this.sparrows) {
      if (sp.mode === 'peck') {
        sp.timer -= dt;
        const peckWave = Math.sin(t * 9.5 + sp.phase);
        sp.head.rotation.x = peckWave > 0.35 ? 0.65 : 0.05;
        sp.tail.rotation.x = 0.36 + Math.sin(t * 6.0 + sp.phase) * 0.14;

        let scared = false;
        if (playerPos) {
          const pdx = sp.x - playerPos.x;
          const pdz = sp.z - playerPos.z;
          const pd = Math.hypot(pdx, pdz);
          if (pd < 2.6 && pd > 0.05) {
            scared = true;
            sp.hopStartX = sp.x;
            sp.hopStartZ = sp.z;
            const nx = sp.x + (pdx / pd) * 2.3;
            const nz = sp.z + (pdz / pd) * 2.3;
            const distFromCenter = Math.hypot(nx, nz);
            if (distFromCenter < 6.0 || distFromCenter > 15.0) {
              const ang = Math.atan2(nx, nz);
              const clampedR = Math.max(7.2, Math.min(13.6, distFromCenter));
              sp.targetX = Math.sin(ang) * clampedR;
              sp.targetZ = Math.cos(ang) * clampedR;
            } else {
              sp.targetX = nx;
              sp.targetZ = nz;
            }
          }
        }
        if (scared || sp.timer <= 0) {
          if (!scared) {
            sp.hopStartX = sp.x;
            sp.hopStartZ = sp.z;
            const curAng = Math.atan2(sp.x, sp.z) + (Math.random() - 0.5) * 0.32;
            const curR = Math.max(7.4, Math.min(13.8, Math.hypot(sp.x, sp.z) + (Math.random() - 0.5) * 1.9));
            sp.targetX = Math.sin(curAng) * curR;
            sp.targetZ = Math.cos(curAng) * curR;
          }
          sp.yaw = Math.atan2(sp.targetX - sp.x, sp.targetZ - sp.z);
          sp.hopProgress = 0;
          sp.hopDur = scared ? 0.22 : 0.28 + Math.random() * 0.08;
          sp.mode = 'hop';
        }
      } else {
        sp.hopProgress += dt / sp.hopDur;
        const u = Math.min(1, sp.hopProgress);
        sp.x = sp.hopStartX + (sp.targetX - sp.hopStartX) * u;
        sp.z = sp.hopStartZ + (sp.targetZ - sp.hopStartZ) * u;
        const hopY = Math.sin(u * Math.PI) * 0.34;
        sp.mesh.position.set(sp.x, hopY, sp.z);
        sp.mesh.rotation.y = sp.yaw;
        sp.head.rotation.x = -0.1;
        if (u >= 1) {
          sp.mode = 'peck';
          sp.timer = 1.1 + Math.random() * 2.8;
          sp.mesh.position.y = 0;
        }
      }
    }

    // 10. Floating memory photos, quest collectibles, lit kund diyas & Eastwood rising sky lanterns + family sway
    if (this.extrasAnim) {
      const ex = this.extrasAnim;
      if (ex.photoNode && ex.photoNode.visible) {
        ex.photoNode.position.y = 2.65 + Math.sin(t * 2.2) * 0.28;
        ex.photoNode.rotation.y = t * 0.65;
      }
      for (const item of ex.spinningNodes) {
        if (!item.node.visible) continue;
        item.node.position.y = item.baseY + Math.sin(t * 2.6 + item.phase) * 0.2;
        item.node.rotation.y = t * item.spin;
      }
      for (const diya of ex.diyaFlames) {
        if (diya.visible) {
          diya.scale.setScalar(0.88 + Math.sin(t * 14 + diya.userData.phase) * 0.14);
        }
      }
      for (const ln of ex.risingLanterns) {
        const cyc = (t * ln.speed + ln.phase) % 1;
        ln.mesh.position.y = 2.2 + cyc * 24;
        ln.mesh.position.x = ln.bx + Math.sin(t * 0.7 + ln.phase * 6) * 2.2;
        ln.mesh.position.z = ln.bz + Math.cos(t * 0.55 + ln.phase * 6) * 1.8;
      }
      for (const fm of ex.familyGuests) {
        const sway = Math.sin(t * 2.4 + fm.phase);
        fm.mesh.position.y = fm.baseY + Math.abs(sway) * 0.12;
        fm.armL.rotation.z = 0.25 + sway * 0.22;
        fm.armR.rotation.z = -0.25 - sway * 0.22;
      }
    }
  }

  /**
   * Attaches Prompt 7 cross-city extras onto any built city group:
   * - Glowing floating memory polaroid photo
   * - Signature city quest props (langar beacon, Bhoj plate, Sarafa night foods,
   *   4 Khandwa kund diyas, Jalandhar toy aeroplane & Talhan shelf aura, Eastwood lanterns)
   * - Eastwood Celebration Lawn gathered families + slowly rising sky lanterns
   */
  attachCityExtras(group, city, foundPhotos = new Set(), completedSteps = new Set()) {
    const texLoader = new THREE.TextureLoader();
    const goldMat = this.kit.sharedMats.brass;
    const whiteMat = this.kit.sharedMats.marble;
    const spinningNodes = [];
    const questNodes = new Map();
    const diyaFlames = [];
    const risingLanterns = [];
    const familyGuests = [];
    let photoNode = null;

    // 1. Floating Memory Polaroid Photo
    if (city.memoryPhoto) {
      const mp = city.memoryPhoto;
      const g = new THREE.Group();
      g.name = `MemoryPhoto_${mp.id}`;
      g.position.set(mp.x, 2.65, mp.z);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.5, 0.14), whiteMat);
      const border = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.66, 0.08), goldMat);
      const imgTex = texLoader.load(mp.image);
      imgTex.colorSpace = THREE.SRGBColorSpace;
      const imgMat = new THREE.MeshBasicMaterial({ map: imgTex });
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.78), imgMat);
      front.position.set(0, 0.16, 0.08);
      const back = front.clone();
      back.position.z = -0.08;
      back.rotation.y = Math.PI;
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.65, 0.06, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde68a })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = -1.6;
      const light = new THREE.PointLight(0xffe08a, 3.6, 14, 2);
      g.add(frame, border, front, back, halo, light);
      g.visible = !foundPhotos.has(mp.id);
      group.add(g);
      photoNode = g;
    }

    // 2. Quest world collectibles & beacons
    if (city.cityQuest?.steps?.length) {
      for (const st of city.cityQuest.steps) {
        if (st.kind === 'ride') continue; // Play Zone Toy Train itself is the prop
        const g = new THREE.Group();
        g.position.set(st.x, 0, st.z);

        if (st.kind === 'diya') {
          // Carved plinth + terracotta diya + toggleable glowing flame
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 0.72, 10), whiteMat);
          plinth.position.y = 0.36;
          const bowl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.28, 0.26, 12),
            new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 })
          );
          bowl.position.y = 0.82;
          const flame = new THREE.Mesh(
            new THREE.ConeGeometry(0.18, 0.56, 8),
            new THREE.MeshBasicMaterial({ color: 0xffd166 })
          );
          flame.position.y = 1.24;
          flame.userData.phase = Math.random() * 6.28;
          const fLight = new THREE.PointLight(0xffb74d, 4.2, 14, 2);
          fLight.position.y = 1.45;
          const isLit = completedSteps.has(st.id);
          flame.visible = isLit;
          fLight.visible = isLit;
          g.add(plinth, bowl, flame, fLight);
          diyaFlames.push(flame);
          questNodes.set(st.id, { group: g, step: st, flame, light: fLight, isDiya: true });
        } else if (st.id === 'betma_plate') {
          // Gleaming Bhoj Copper Plate on stand
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 1.35, 8), this.kit.sharedMats.stoneCream);
          stand.position.y = 0.68;
          const plate = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 1.05, 0.14),
            new THREE.MeshStandardMaterial({ color: 0xd97745, metalness: 0.78, roughness: 0.26 })
          );
          plate.position.y = 1.95;
          const light = new THREE.PointLight(0xffb074, 3.2, 12, 2);
          light.position.y = 2.0;
          g.add(stand, plate, light);
          g.visible = !completedSteps.has(st.id);
          spinningNodes.push({ node: plate, baseY: 1.95, spin: 1.1, phase: 0.5 });
          questNodes.set(st.id, { group: g, step: st });
        } else if (st.id === 'jal_plane') {
          // Colourful spinning Toy Aeroplane collectible for Talhan Gurudwara
          const plane = new THREE.Group();
          plane.position.y = 1.9;
          const red = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.3 });
          const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 2.2, 10), red);
          body.rotation.x = Math.PI / 2;
          const wings = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.58), yellow);
          wings.position.set(0, 0.1, 0.15);
          const tail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.36), yellow);
          tail.position.set(0, 0.18, -0.95);
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.38), red);
          fin.position.set(0, 0.42, -0.95);
          plane.add(body, wings, tail, fin);
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(1.15, 0.06, 8, 20),
            new THREE.MeshBasicMaterial({ color: 0xfef08a })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.15;
          g.add(plane, ring);
          g.visible = !completedSteps.has(st.id);
          spinningNodes.push({ node: plane, baseY: 1.9, spin: 1.8, phase: 1.2 });
          questNodes.set(st.id, { group: g, step: st });
        } else if (st.kind === 'action' || st.kind === 'offer') {
          // Glowing golden floor circle + bobbing diamond beacon
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(1.9, 0.1, 8, 26),
            new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.16;
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.52, 0),
            new THREE.MeshBasicMaterial({ color: 0xffe8a3 })
          );
          gem.position.y = 2.0;
          g.add(ring, gem);
          g.visible = !completedSteps.has(st.id);
          spinningNodes.push({ node: gem, baseY: 2.0, spin: 1.5, phase: 0.9 });
          questNodes.set(st.id, { group: g, step: st });
        } else {
          // Sarafa Night Foods OR Eastwood Paper Lanterns
          const isLantern = st.id.startsWith('ew_lantern');
          const orb = new THREE.Mesh(
            isLantern ? new THREE.CylinderGeometry(0.45, 0.36, 0.98, 10) : new THREE.SphereGeometry(0.52, 12, 10),
            new THREE.MeshStandardMaterial({
              color: isLantern ? 0xfbbf24 : st.id === 'indore_jalebi' ? 0xf97316 : st.id === 'indore_bhutte' ? 0xfacc15 : 0xfef3c7,
              emissive: isLantern ? 0xd97706 : 0xb45309,
              emissiveIntensity: isLantern ? 0.9 : 0.45,
              roughness: 0.35,
            })
          );
          orb.position.y = isLantern ? 2.2 : 1.55;
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.95, 0.06, 8, 20),
            new THREE.MeshBasicMaterial({ color: 0xfef08a })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.16;
          const glow = new THREE.PointLight(0xffcb6b, isLantern ? 4.0 : 2.8, 12, 2);
          glow.position.y = isLantern ? 2.2 : 1.7;
          g.add(orb, ring, glow);
          g.visible = !completedSteps.has(st.id);
          spinningNodes.push({ node: orb, baseY: isLantern ? 2.2 : 1.55, spin: 1.2, phase: Math.random() * 6 });
          questNodes.set(st.id, { group: g, step: st });
        }

        group.add(g);
      }
    }

    // 3. Eastwood Village Celebration Lawn: Gathered Family Guests + Rising Sky Lanterns
    if (city.id === 'eastwood') {
      const famColors = [0xf43f5e, 0x3b82f6, 0xfacc15, 0x10b981, 0xa855f7, 0xf97316, 0xec4899, 0x14b8a6, 0xeab308, 0x6366f1];
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * 0.18 + (i / 9) * Math.PI * 0.64; // semicircle on south/side facing Gazebo
        const r = 11.2 + (i % 2) * 2.2;
        const fx = Math.cos(a) * r;
        const fz = -100 + Math.sin(a) * r;
        const fg = new THREE.Group();
        fg.position.set(fx, 0.2, fz);
        fg.rotation.y = Math.atan2(-fx, -100 - fz);
        const dress = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.44, 1.32, 8),
          new THREE.MeshStandardMaterial({ color: famColors[i % famColors.length], roughness: 0.72 })
        );
        dress.position.y = 0.68;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.7 })
        );
        head.position.y = 1.56;
        const armL = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.68, 0.16),
          new THREE.MeshStandardMaterial({ color: famColors[i % famColors.length] })
        );
        armL.position.set(-0.46, 1.25, 0);
        const armR = armL.clone();
        armR.position.x = 0.46;
        fg.add(dress, head, armL, armR);
        group.add(fg);
        familyGuests.push({ mesh: fg, armL, armR, baseY: 0.2, phase: i * 0.8 });
      }

      // Slowly rising golden sky lanterns over the Celebration Lawn
      const lnMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      for (let i = 0; i < 10; i++) {
        const bx = (Math.sin(i * 2.1) * 28);
        const bz = -100 + (Math.cos(i * 1.7) * 16);
        const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.76, 8), lnMat);
        lantern.position.set(bx, 3 + i * 2, bz);
        group.add(lantern);
        risingLanterns.push({ mesh: lantern, bx, bz, phase: i / 10, speed: 0.045 + (i % 3) * 0.012 });
      }
    }

    this.extrasAnim = { photoNode, spinningNodes, questNodes, diyaFlames, risingLanterns, familyGuests };
  }

  syncExtrasState(foundPhotos, completedSteps, photoId) {
    if (!this.extrasAnim) return;
    if (this.extrasAnim.photoNode && photoId) {
      this.extrasAnim.photoNode.visible = !foundPhotos.has(photoId);
    }
    this.extrasAnim.questNodes.forEach((entry, id) => {
      if (entry.isDiya) {
        const lit = completedSteps.has(id);
        entry.flame.visible = lit;
        entry.light.visible = lit;
      } else {
        entry.group.visible = !completedSteps.has(id);
      }
    });
  }
}
