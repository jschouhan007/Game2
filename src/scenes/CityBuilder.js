import * as THREE from 'three';
import { buildRadhaKrishnaShrine } from './RadhaKrishnaShrine.js';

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
  constructor(textures) {
    this.textures = textures;
    this.animatedProps = [];
    this.colliders = [];
    this.sarovarFish = [];
    this.sarovarFishGroup = null;
    this.breadCrumbs = [];
    this.floatingDiyas = [];
    this.templeBells = [];
    this.parkKids = [];
    this.parkRides = [];
    this.parkBalls = [];
    this._cityLights = null;
    this._cityMood = null;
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
    const group = new THREE.Group();
    group.name = `City_${city.id}`;
    const preset = MOOD_PRESETS[city.mood] || MOOD_PRESETS.morning_golden;
    this._cityMood = preset;

    // Sky dome gradient
    const sky = this._createSkyDome(preset.skyTop, preset.skyHorizon, preset.stars);
    group.add(sky);
    scene.background = new THREE.Color(preset.fog);
    scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);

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

    // 1. Middle circular cobblestone town plaza ring (r = 15.2 .. 22.8m)
    const townBase = new THREE.Mesh(
      new THREE.RingGeometry(15.2, 22.8, 64),
      roadMat
    );
    townBase.rotation.x = -Math.PI / 2;
    townBase.position.y = 0.012;
    townBase.receiveShadow = true;
    group.add(townBase);

    // 1B. Outer connecting circular ring boulevard linking all outer monuments, temples & parks!
    const outerRingRoad = new THREE.Mesh(
      new THREE.RingGeometry(33.2, 37.8, 72),
      roadMat
    );
    outerRingRoad.rotation.x = -Math.PI / 2;
    outerRingRoad.position.y = 0.014;
    outerRingRoad.receiveShadow = true;
    group.add(outerRingRoad);

    // 2. Inner circular promenade walkway around the central garden (r = 8.4 .. 13.8m)
    const innerProm = new THREE.Mesh(
      new THREE.CylinderGeometry(13.8, 14.0, 0.08, 64),
      new THREE.MeshStandardMaterial({
        map: this.textures.cobblestone('#998b79', '#52493f', [8, 8]),
        bumpMap: this.textures.cobblestoneBump([8, 8]),
        bumpScale: 0.03,
        roughness: 0.86,
      })
    );
    innerProm.position.set(0, 0.02, 0);
    innerProm.receiveShadow = true;
    group.add(innerProm);

    // Stepped stone curbs separating garden, inner promenade, middle ring & outer boulevard
    [8.4, 13.85, 15.25, 22.8, 33.2, 37.8].forEach((cr, idx) => {
      const curbRing = new THREE.Mesh(
        new THREE.TorusGeometry(cr, idx === 0 ? 0.2 : 0.14, 8, 72),
        curbMat
      );
      curbRing.rotation.x = Math.PI / 2;
      curbRing.position.set(0, idx === 0 ? 0.09 : 0.055, 0);
      curbRing.receiveShadow = true;
      group.add(curbRing);
    });

    // 3. Lush circular central garden ring (r = 0 .. 8.3m)
    const gardenLawn = new THREE.Mesh(
      new THREE.CylinderGeometry(8.35, 8.45, 0.12, 48),
      gardenGrassMat
    );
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
      }
    });

    // Living Courtyard Wildlife: fluttering butterflies & hopping sparrows
    this._buildGardenButterflies(group, city);
    this._buildCourtyardSparrows(group);

    scene.add(group);
    return { group, sun, animatedProps: this.animatedProps, colliders: this.colliders };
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
    if (showStars) {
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
      dome.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xf4f0df, size: 1.25 })));
    }
    return dome;
  }

  _buildSurroundingHills(group, preset, stationPos = null, isBus = false) {
    const hillMat = new THREE.MeshStandardMaterial({
      color: preset.stars ? 0x1e2538 : 0x67755f,
      roughness: 0.96,
    });
    const corridorZ = stationPos ? stationPos.z - (isBus ? 6.2 : 9.2) : null;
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
      if (stationPos && z < -28 && Math.abs(x - stationPos.x) < 62) return;
      if (stationPos && Math.abs(x - stationPos.x) < 10.5 && z < 0) return;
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
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(length, 0.06, 0.16), woodMat);
      slat.position.set(0, 0.48, -0.19 + s * 0.19);
      bench.add(slat);
    }
    for (let b = 0; b < 2; b++) {
      const backSlat = new THREE.Mesh(new THREE.BoxGeometry(length, 0.14, 0.06), woodMat);
      backSlat.position.set(0, 0.76 + b * 0.19, 0.28 + b * 0.03);
      backSlat.rotation.x = 0.18;
      bench.add(backSlat);
    }
    [-length * 0.4, length * 0.4].forEach((lx) => {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.1), ironMat);
      legF.position.set(lx, 0.25, -0.2);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.05, 0.1), ironMat);
      legB.position.set(lx, 0.52, 0.25);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.52), ironMat);
      arm.position.set(lx, 0.66, 0.02);
      bench.add(legF, legB, arm);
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
    const laneZ = sz - 6.2;
    const road = new THREE.Mesh(new THREE.BoxGeometry(164, 0.14, 8.2), asphaltMat);
    road.position.set(sx, 0.06, laneZ);
    road.receiveShadow = true;
    st.add(road);

    for (let dx = -76; dx <= 76; dx += 6.5) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.22), laneMat);
      dash.position.set(sx + dx, 0.14, laneZ);
      st.add(dash);
    }

    // West & East Highway Mountain Tunnels cleanly outside the circular village ring (x = ±46)!
    this._buildMountainTunnel(group, sx - 46, laneZ, 8.0, 5.8, +1, 'BETMA WEST PASS', preset);
    this._buildMountainTunnel(group, sx + 46, laneZ, 8.0, 5.8, -1, 'INDORE HIGHWAY', preset);

    // Raised passenger boarding bay platform
    const platLen = 28;
    const platDepth = 8.4;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(platLen, 0.85, platDepth), concreteMat);
    plat.position.set(sx, 0.42, sz);
    plat.receiveShadow = true;
    st.add(plat);

    // Yellow curb edge safety strip
    const curb = new THREE.Mesh(new THREE.BoxGeometry(platLen, 0.05, 0.48), laneMat);
    curb.position.set(sx, 0.86, sz - platDepth / 2 + 0.35);
    st.add(curb);

    // Sloped access ramp on west side
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.85, 5.2), concreteMat);
    ramp.position.set(sx - platLen / 2 - 2.8, 0.14, sz + 1.2);
    ramp.rotation.z = 0.135;
    st.add(ramp);

    // TALL spacious blue shelter canopy over Bay 1 (raised from 5.1m → 7.45m!)
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.24, 6.4), canopyMat);
    canopy.position.set(sx + 1.0, 7.45, sz - 0.6);
    canopy.rotation.x = 0.08;
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.3, 0.16), blueTrimMat);
    fascia.position.set(sx + 1.0, 7.12, sz - 3.72);
    st.add(canopy, fascia);
    for (let px = sx - 7; px <= sx + 9; px += 5.3) {
      const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.38, 8), ironMat);
      pBase.position.set(px, 1.04, sz + 0.8);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.55, 10), ironMat);
      p.position.set(px, 4.18, sz + 0.8);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 0.12), ironMat);
      brace.position.set(px, 6.6, sz + 0.05);
      brace.rotation.x = 0.72;
      st.add(pBase, p, brace);
      this._addCylCollider(px, sz + 0.8, 0.36, 7.6, 'iron');
    }

    // Tall grand Bus Stand Ticket Office (~9.2m tall so camera frames cleanly below roof!)
    const officeX = sx - 4.0;
    const officeZ = sz + 4.4;
    const offBase = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.65, 5.2), brickMat);
    offBase.position.set(officeX, 1.65, officeZ);
    const offUpper = new THREE.Mesh(new THREE.BoxGeometry(11.2, 5.5, 5.0), plasterMat);
    offUpper.position.set(officeX, 5.2, officeZ);
    const offBand = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.4, 5.3), blueTrimMat);
    offBand.position.set(officeX, 7.98, officeZ);
    const offParapet = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.1, 5.1), plasterMat);
    offParapet.position.set(officeX, 8.72, officeZ);
    st.add(offBase, offUpper, offBand, offParapet);

    // Taller Ticket window opening + raised awning + visible Ticket Clerk
    const winRecess = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.9, 0.14), new THREE.MeshStandardMaterial({ color: 0x22201d, roughness: 0.9 }));
    winRecess.position.set(officeX + 2.2, 2.9, officeZ - 2.5);
    const winLedge = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.16, 0.56), concreteMat);
    winLedge.position.set(officeX + 2.2, 1.92, officeZ - 2.72);
    const awning = this._createAwningBox(3.0, 1.15, '#1a4173', '#f2e8d4');
    awning.position.set(officeX + 2.2, 4.45, officeZ - 3.0);
    awning.rotation.y = Math.PI;
    // Ticket Clerk
    const clerk = new THREE.Group();
    clerk.position.set(officeX + 2.2, 1.98, officeZ - 2.58);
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

    for (let bi = -0.82; bi <= 0.86; bi += 0.34) {
      if (Math.abs(bi) < 0.25) {
        const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 6), ironMat);
        sb.position.set(officeX + 2.2 + bi, 3.12, officeZ - 2.7);
        st.add(sb);
      } else {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.76, 6), ironMat);
        bar.position.set(officeX + 2.2 + bi, 2.86, officeZ - 2.7);
        st.add(bar);
      }
    }

    const ticketSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.66, 0.14),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('BUS TICKETS', '#d9b120', '#16202c', '#16202c', 'To Indore Express'),
      })
    );
    ticketSign.rotation.y = Math.PI;
    ticketSign.position.set(officeX + 2.2, 4.95, officeZ - 2.58);

    const standSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.4),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard(`${cityName.toUpperCase()} BUS STAND`, '#1a4173', '#f2e8d4', '#d9a941', 'Bay 1 · Indore AC Express'),
      })
    );
    standSign.rotation.y = Math.PI;
    standSign.position.set(officeX, 6.55, officeZ - 2.56);
    st.add(ticketSign, standSign);
    this._addBoxCollider(officeX, officeZ, 5.9, 2.75, 9.4, 'brick');

    // Waiting benches & tall Bay 1 post (with solid colliders!)
    [-6.5, 5.5].forEach((bx) => {
      const bench = this._createWoodenBench(2.5, teakMat, ironMat);
      bench.position.set(sx + bx, 0.85, sz + 1.4);
      st.add(bench);
      this._addBoxCollider(sx + bx, sz + 1.4, 1.25, 0.36, 1.9, 'wood');
    });
    const busPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 5.0, 8), blueTrimMat);
    busPost.position.set(sx + 11.2, 3.3, sz - 2.6);
    const busBadge = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.92, 0.14),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('BAY 1', '#1a4173', '#fff6e0', '#d9a941', 'INDORE BUS'),
      })
    );
    busBadge.position.set(sx + 11.2, 5.55, sz - 2.6);
    st.add(busPost, busBadge);
    this._addCylCollider(sx + 11.2, sz - 2.6, 0.25, 6.1, 'iron');

    if (lit) {
      const l = new THREE.PointLight(0xf3d49b, 2.8, 20, 2);
      l.position.set(sx, 6.7, sz - 0.5);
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
    const trackZ = sz - 6.6;
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(176, 0.26, 12.2), ballastMat);
    ballast.position.set(sx, 0.1, trackZ - 2.1);
    ballast.receiveShadow = true;
    st.add(ballast);

    // Twin railway tracks (main line + passing siding) with sleepers & clips
    [trackZ, trackZ - 5.2].forEach((tz) => {
      [-1.1, 1.1].forEach((offset) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(176, 0.18, 0.14), railMat);
        rail.position.set(sx, 0.33, tz + offset);
        st.add(rail);
      });
      for (let x = sx - 85; x <= sx + 85; x += 2.0) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 2.8), tieMat);
        tie.position.set(x, 0.24, tz);
        st.add(tie);
      }
    });

    // West & East carved-stone Mountain Tunnels spanning BOTH railway tracks!
    this._buildMountainTunnel(group, sx - 50, trackZ - 2.6, 11.4, 6.4, +1, `${cityName.toUpperCase()} WEST TUNNEL`, preset);
    this._buildMountainTunnel(group, sx + 50, trackZ - 2.6, 11.4, 6.4, -1, 'BDAY EXP TUNNEL', preset);

    // Raised concrete Platform 1 + stone edge coping
    const platLen = 40;
    const platDepth = 8.4;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(platLen, 0.85, platDepth), concreteMat);
    plat.position.set(sx, 0.42, sz);
    plat.receiveShadow = true;
    st.add(plat);

    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(platLen + 0.1, 0.14, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xb9b2a7, roughness: 0.85 })
    );
    coping.position.set(sx, 0.82, sz - platDepth / 2 + 0.2);
    st.add(coping);

    // Yellow tactile safety strip along track edge
    const yellowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(platLen, 0.04, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xd9b120, roughness: 0.78 })
    );
    yellowStrip.position.set(sx, 0.86, sz - platDepth / 2 + 0.52);
    st.add(yellowStrip);

    // Walkable sloped access ramp on the west side with iron handrails
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.85, 5.2), concreteMat);
    ramp.position.set(sx - platLen / 2 - 2.9, 0.14, sz + 1.2);
    ramp.rotation.z = 0.135;
    ramp.receiveShadow = true;
    st.add(ramp);
    [-1.25, 3.65].forEach((rz) => {
      const hr = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.08, 0.08), ironMat);
      hr.position.set(sx - platLen / 2 - 2.9, 1.38, sz + rz);
      hr.rotation.z = 0.135;
      st.add(hr);
    });

    // TALL Cantilevered Steel Truss Canopy Roof (raised 5.38m → 7.55m for airy heritage proportions!)
    const canopyL = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.2, 4.1), canopyMat);
    canopyL.position.set(sx, 7.55, sz - 2.45);
    canopyL.rotation.x = -0.14;
    canopyL.castShadow = true;
    const canopyR = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.2, 4.1), canopyMat);
    canopyR.position.set(sx, 7.55, sz + 1.25);
    canopyR.rotation.x = 0.14;
    canopyR.castShadow = true;
    const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.26, 0.38), ironMat);
    ridgeCap.position.set(sx, 7.92, sz - 0.6);
    st.add(canopyL, canopyR, ridgeCap);

    // Saw-tooth scalloped edge fascia beams
    [-4.35, 3.15].forEach((fz) => {
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.34, 0.12), new THREE.MeshStandardMaterial({ color: 0x3b4d5e, roughness: 0.6, metalness: 0.5 }));
      fascia.position.set(sx, 7.18, sz + fz);
      st.add(fascia);
    });

    for (let px = sx - 12; px <= sx + 12; px += 6) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 6.5, 10), ironMat);
      col.position.set(px, 4.1, sz + 0.6);
      const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.4, 8), ironMat);
      colBase.position.set(px, 1.05, sz + 0.6);
      const truss = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 6.8), ironMat);
      truss.position.set(px, 7.22, sz - 0.6);
      // Decorative wrought-iron diagonal knee brackets
      const braceF = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.85, 0.11), ironMat);
      braceF.position.set(px, 6.52, sz - 0.25);
      braceF.rotation.x = 0.72;
      const braceB = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.75, 0.11), ironMat);
      braceB.position.set(px, 6.52, sz + 1.45);
      braceB.rotation.x = -0.68;
      // Scrollwork ring inside bracket
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 12), ironMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(px, 6.76, sz - 0.35);
      st.add(col, colBase, truss, braceF, braceB, ring);
      this._addCylCollider(px, sz + 0.6, 0.36, 7.6, 'iron');
    }

    // Hanging overhead Platform Indicator Board ("PF 1")
    const pfBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.85, 0.14),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('PF 1', '#1a2736', '#f2e2b5', '#d9b120', 'UP / DOWN'),
      })
    );
    pfBoard.position.set(sx - 6, 6.15, sz - 1.5);
    [-0.65, 0.65].forEach((rx) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.95, 6), ironMat);
      rod.position.set(sx - 6 + rx, 6.95, sz - 1.5);
      st.add(rod);
    });
    st.add(pfBoard);

    // Hanging circular brass-rimmed platform clock beneath canopy
    const clkRim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.24, 20), ironMat);
    clkRim.rotation.z = Math.PI / 2;
    clkRim.position.set(sx, 6.15, sz - 1.5);
    const clkBezel = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.048, 8, 24), brassMat);
    clkBezel.rotation.y = Math.PI / 2;
    clkBezel.position.set(sx + 0.12, 6.15, sz - 1.5);
    const dialMat = new THREE.MeshBasicMaterial({ map: this.textures.clockDial() });
    const d1 = new THREE.Mesh(new THREE.CircleGeometry(0.54, 18), dialMat);
    d1.rotation.y = Math.PI / 2;
    d1.position.set(sx + 0.13, 6.15, sz - 1.5);
    const d2 = d1.clone();
    d2.rotation.y = -Math.PI / 2;
    d2.position.x = sx - 0.13;
    const d2Bezel = clkBezel.clone();
    d2Bezel.position.x = sx - 0.12;
    [-0.18, 0.18].forEach((rz) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.85, 6), ironMat);
      rod.position.set(sx, 7.02, sz - 1.5 + rz);
      st.add(rod);
    });
    st.add(clkRim, clkBezel, d2Bezel, d1, d2);

    // Grand Tall Station Master's Office (~10.8m tall!)
    const officeX = sx - 4;
    const officeZ = sz + 4.4;
    const offBase = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.65, 5.2), brickMat);
    offBase.position.set(officeX, 1.65, officeZ);
    const offBand = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.2, 5.4), plasterMat);
    offBand.position.set(officeX, 2.5, officeZ);
    const offUpper = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.5, 5.1), plasterMat);
    offUpper.position.set(officeX, 5.28, officeZ);
    const offCornice = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.32, 5.55), plasterMat);
    offCornice.position.set(officeX, 8.1, officeZ);
    const offRoof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 2.6, 4), roofTileMat);
    offRoof.rotation.y = Math.PI / 4;
    offRoof.scale.set(1.12, 1, 0.62);
    offRoof.position.set(officeX, 9.48, officeZ);
    // Corner pilasters
    [-5.65, -0.35, 5.65].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.6, 0.24), plasterMat);
      pil.position.set(officeX + px, 3.65, officeZ - 2.58);
      st.add(pil);
    });
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.75, 0.22), teakMat);
    door.position.set(officeX - 2.8, 2.22, officeZ - 2.58);
    // Recessed tall ticket window with iron grille bars, raised awning, visible Ticket Clerk & TICKETS sign
    const winRecess = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.85, 0.14), new THREE.MeshStandardMaterial({ color: 0x26201a, roughness: 0.9 }));
    winRecess.position.set(officeX + 2.2, 2.86, officeZ - 2.55);
    const winLedge = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.16, 0.56), concreteMat);
    winLedge.position.set(officeX + 2.2, 1.92, officeZ - 2.75);
    const ticketAwning = this._createAwningBox(3.0, 1.15, '#7c2b1e', '#f2e8d4');
    ticketAwning.position.set(officeX + 2.2, 4.45, officeZ - 3.0);
    ticketAwning.rotation.y = Math.PI;
    // Ticket Clerk visible inside window opening
    const clerk = new THREE.Group();
    clerk.position.set(officeX + 2.2, 1.98, officeZ - 2.62);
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
    // Warm subtle counter lamp inside booth
    const boothGlow = new THREE.PointLight(0xffe1a6, 1.7, 6.0, 2);
    boothGlow.position.set(officeX + 2.2, 3.4, officeZ - 2.95);
    st.add(boothGlow);
    // Iron grille bars leaving a wide pass-through slot at bottom for handing tickets
    for (let bi = -0.82; bi <= 0.86; bi += 0.34) {
      if (Math.abs(bi) < 0.25) {
        const shortBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 6), ironMat);
        shortBar.position.set(officeX + 2.2 + bi, 3.08, officeZ - 2.74);
        st.add(shortBar);
      } else {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.74, 6), ironMat);
        bar.position.set(officeX + 2.2 + bi, 2.86, officeZ - 2.74);
        st.add(bar);
      }
    }
    const ticketSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.66, 0.14),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('TICKETS HERE', '#d9b120', '#16202c', '#16202c', 'BDAY EXP Counter'),
      })
    );
    ticketSign.rotation.y = Math.PI;
    ticketSign.position.set(officeX + 2.2, 4.92, officeZ - 2.62);
    const offSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 1.25),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('STATION MASTER', '#1e2c3a', '#e6dac3', '#c29332', 'Tickets & Timetable'),
      })
    );
    offSign.rotation.y = Math.PI;
    offSign.position.set(officeX, 6.38, officeZ - 2.58);
    st.add(offBase, offBand, offUpper, offCornice, offRoof, door, winRecess, winLedge, ticketAwning, ticketSign, offSign);
    this._addBoxCollider(officeX, officeZ, 5.95, 2.75, 10.8);

    // Classic Yellow-and-Black Indian Railways Junction Nameboard
    const jnSign = new THREE.Group();
    jnSign.position.set(sx + 13.5, 0.85, sz + 0.5);
    [-2.4, 2.4].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.3, 8), ironMat);
      p.position.set(px, 1.65, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), brassMat);
      cap.position.set(px, 3.35, 0);
      jnSign.add(p, cap);
    });
    const jnBoard = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 1.55, 0.22),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard(`${cityName.toUpperCase()} JN.`, '#d9b120', '#14171a', '#14171a', 'Indian Railways · Platform 1'),
        roughness: 0.65,
      })
    );
    jnBoard.position.set(0, 2.9, 0);
    jnSign.add(jnBoard);
    st.add(jnSign);

    // Stainless Steel Platform Water Cooler Kiosk
    const wcX = sx - 12.8;
    const wcZ = sz + 1.6;
    const wcBase = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 1.3), brickMat);
    wcBase.position.set(wcX, 1.3, wcZ);
    const wcBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 0.95), steelMat);
    wcBody.position.set(wcX, 2.42, wcZ);
    const wcTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 1.05), ironMat);
    wcTop.position.set(wcX, 3.12, wcZ);
    const wcSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 0.42),
      new THREE.MeshStandardMaterial({
        map: this.textures.signBoard('DRINKING WATER', '#1c4f75', '#f4f7fa', '#f4f7fa'),
      })
    );
    wcSign.rotation.y = Math.PI;
    wcSign.position.set(wcX, 2.7, wcZ - 0.49);
    [-0.3, 0.3].forEach((tx) => {
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), brassMat);
      tap.rotation.x = Math.PI / 2;
      tap.position.set(wcX + tx, 1.98, wcZ - 0.56);
      st.add(tap);
    });
    st.add(wcBase, wcBody, wcTop, wcSign);
    this._addBoxCollider(wcX, wcZ, 0.9, 0.72, 3.2, 'iron');

    // Slatted Teak & Cast-Iron Platform Benches (with solid colliders!)
    [-9, 3, 9.5].forEach((bx) => {
      const bench = this._createWoodenBench(2.6, teakMat, ironMat);
      bench.position.set(sx + bx, 0.85, sz + 1.4);
      st.add(bench);
      this._addBoxCollider(sx + bx, sz + 1.4, 1.3, 0.36, 1.9, 'wood');
    });

    // Stacked Vintage Luggage Trunks & Wooden Cargo Crates (solid!)
    const trunk1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.55, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x385869, roughness: 0.52, metalness: 0.55 })
    );
    trunk1.position.set(sx + 6.5, 1.12, sz + 1.55);
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), teakMat);
    crate1.position.set(sx + 7.6, 1.28, sz + 1.65);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), teakMat);
    crate2.position.set(sx + 7.55, 2.02, sz + 1.65);
    crate2.rotation.y = 0.25;
    st.add(trunk1, crate1, crate2);
    this._addBoxCollider(sx + 7.0, sz + 1.6, 1.15, 0.55, 2.4, 'wood');

    // Traditional Semaphore Railway Signal Post (west end of tracks)
    const sigX = sx - 21.5;
    const sigZ = sz - 4.5;
    const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 8), ironMat);
    sigPole.position.set(sigX, 3.8, sigZ);
    const sigArmRed = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.34, 0.08), new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.55 }));
    sigArmRed.position.set(sigX + 0.85, 6.9, sigZ);
    sigArmRed.rotation.z = -0.35;
    const sigStripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.1), new THREE.MeshBasicMaterial({ color: 0xf4f0e8 }));
    sigStripe.position.set(sigX + 1.25, 6.76, sigZ);
    sigStripe.rotation.z = -0.35;
    const sigLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: lit ? 0x57d478 : 0x3b8a52 }));
    sigLamp.position.set(sigX, 6.9, sigZ + 0.16);
    st.add(sigPole, sigArmRed, sigStripe, sigLamp);

    // Pedestrian Foot-Over-Bridge (FOB) raised cleanly above taller canopy!
    const fobX = sx + 16.5;
    [-6.0, 2.8].forEach((fz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.5, 8.8, 1.5), ironMat);
      pier.position.set(fobX, 4.4, sz + fz - 4.5);
      st.add(pier);
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 12.2), ironMat);
    deck.position.set(fobX, 8.65, sz - 6.0);
    st.add(deck);
    [-1.25, 1.25].forEach((rx) => {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 12.2), ironMat);
      topRail.position.set(fobX + rx, 10.05, sz - 6.0);
      st.add(topRail);
      // Cross-braced lattice diagonal bays
      for (let dz = -5.4; dz <= 4.6; dz += 2.0) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.45, 0.1), ironMat);
        post.position.set(fobX + rx, 9.35, sz - 6.0 + dz);
        const diag1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.25, 0.06), ironMat);
        diag1.position.set(fobX + rx, 9.35, sz - 6.0 + dz + 1.0);
        diag1.rotation.x = 0.88;
        const diag2 = diag1.clone();
        diag2.rotation.x = -0.88;
        st.add(post, diag1, diag2);
      }
    });
    // Platform staircase descending onto Platform 1
    const stair = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 9.6), ironMat);
    stair.position.set(fobX, 4.85, sz + 2.6);
    stair.rotation.x = -0.82;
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
        // Stepped carved Adhishthana plinth with corner stone bollards & entry steps
        const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.55, 10.0), deepSandMat);
        plinth1.position.y = 0.28;
        const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 9.2), sandMat);
        plinth2.position.y = 0.82;
        const step1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 1.8), deepSandMat);
        step1.position.set(0, 0.18, 5.5);
        const step2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.36, 1.1), sandMat);
        step2.position.set(0, 0.54, 5.05);
        g.add(plinth1, plinth2, step1, step2);
        // Stone entry bollards & diya lamp stands
        [-2.7, 2.7].forEach((bx) => {
          const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.9, 8), deepSandMat);
          bollard.position.set(bx, 0.45, 5.9);
          const diya = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.18, 10), brassMat);
          diya.position.set(bx, 0.98, 5.9);
          g.add(bollard, diya);
        });

        // Garbhagriha Sanctum with pilasters & horizontal carved cornice moldings
        const sanctum = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.6, 6.2), sandMat);
        sanctum.position.set(0, 3.35, -0.8);
        const midBand = new THREE.Mesh(new THREE.BoxGeometry(7.55, 0.28, 6.55), deepSandMat);
        midBand.position.set(0, 3.1, -0.8);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(7.85, 0.38, 6.85), deepSandMat);
        cornice.position.set(0, 5.65, -0.8);
        g.add(sanctum, midBand, cornice);
        [-3.5, -1.7, 1.7, 3.5].forEach((px) => {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.5, 0.26), deepSandMat);
          pil.position.set(px, 3.35, 2.35);
          g.add(pil);
        });

        // Main ribbed Nagara Shikhara + 4 Urushringa miniature corner spires + Amalaka + Kalash
        const shikharaMain = new THREE.Mesh(new THREE.ConeGeometry(3.85, 6.2, 8), sandMat);
        shikharaMain.position.set(0, 8.9, -0.8);
        const shikharaUpper = new THREE.Mesh(new THREE.ConeGeometry(2.35, 4.0, 8), deepSandMat);
        shikharaUpper.position.set(0, 11.4, -0.8);
        const amalaka = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.26, 8, 12), deepSandMat);
        amalaka.rotation.x = Math.PI / 2;
        amalaka.position.set(0, 13.0, -0.8);
        const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), brassMat);
        kalash.position.set(0, 13.55, -0.8);
        const spirePin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.2, 8), brassMat);
        spirePin.position.set(0, 14.4, -0.8);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65), saffronFlag);
        flag.position.set(0.66, 14.7, -0.8);
        g.add(shikharaMain, shikharaUpper, amalaka, kalash, spirePin, flag);
        [[-2.2, -2.5], [2.2, -2.5], [-2.2, 0.9], [2.2, 0.9]].forEach(([ux, uz]) => {
          const miniSpire = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.2, 6), deepSandMat);
          miniSpire.position.set(ux, 7.25, uz);
          const miniKal = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), brassMat);
          miniKal.position.set(ux, 8.95, uz);
          g.add(miniSpire, miniKal);
        });

        // Pillared Mandapa front porch with sloped chhajja eaves & arched brackets
        const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 3.4), sandMat);
        porchRoof.position.set(0, 4.9, 3.15);
        const porchEave = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.16, 4.0), deepSandMat);
        porchEave.position.set(0, 4.65, 3.25);
        const porchDome = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.2, 4), deepSandMat);
        porchDome.rotation.y = Math.PI / 4;
        porchDome.position.set(0, 6.2, 3.15);
        g.add(porchRoof, porchEave, porchDome);
        [-2.8, -1.35, 1.35, 2.8].forEach((px) => {
          const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.45, 0.56), deepSandMat);
          colBase.position.set(px, 1.3, 4.15);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.1, 10), sandMat);
          col.position.set(px, 3.05, 4.15);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.62), deepSandMat);
          cap.position.set(px, 4.6, 4.15);
          g.add(colBase, col, cap);
        });

        // Recessed carved doorway, beaded marigold toran & hanging brass bell on chain
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.4, 0.36), deepSandMat);
        doorFrame.position.set(0, 2.75, 2.35);
        const door = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.95, 0.26), darkWood);
        door.position.set(0, 2.6, 2.46);
        for (let i = 0; i <= 10; i++) {
          const a = (i / 10) * Math.PI;
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), i % 2 === 0 ? marigoldMat : yellowFlower);
          bead.position.set(Math.cos(a) * 1.3, 4.08 - Math.sin(a) * 0.42, 2.62);
          g.add(bead);
        }
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), brassMat);
        chain.position.set(0, 4.35, 3.85);
        const bell = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.38, 12), brassMat);
        bell.position.set(0, 3.92, 3.85);
        g.add(doorFrame, door, chain, bell);

        // Courtyard planters flanking steps
        [-4.2, 4.2].forEach((px) => {
          const pl = this._createPlanterBox(1.4, 0.65, 0.65);
          pl.position.set(px, 0, 5.2);
          g.add(pl);
        });
        collider = { hw: 5.5, hd: 4.8 };
        break;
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
        // Grand arched Maratha stone ground colonnade + studded teak Darwaza
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.55, 8.2), deepSandMat);
        plinth.position.y = 0.27;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(14.2, 4.9, 7.6), whiteStone);
        lower.position.y = 3.0;
        const lowerBand = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.3, 8.0), deepSandMat);
        lowerBand.position.y = 5.45;
        // Central grand doorway with teak doors & brass studs
        const archFrame = new THREE.Mesh(new THREE.BoxGeometry(3.9, 4.1, 0.55), deepSandMat);
        archFrame.position.set(0, 2.6, 3.72);
        const door = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.6, 0.42), darkWood);
        door.position.set(0, 2.35, 3.84);
        for (let r = 0; r < 3; r++) {
          for (let c = -1; c <= 1; c += 2) {
            const stud = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), brassMat);
            stud.position.set(c * 0.65, 1.4 + r * 0.9, 4.08);
            g.add(stud);
          }
        }
        // Flanking ground floor shuttered windows
        [-4.8, 4.8].forEach((wx) => {
          const win = this._createShutteredWindow(1.5, 1.75, darkWood, shutterGreen, glassMat, deepSandMat);
          win.position.set(wx, 2.85, 3.84);
          g.add(win);
        });
        g.add(plinth, lower, lowerBand, archFrame, door);

        // 5 stepped Maratha timber-and-plaster floors with overhanging jharokha balconies
        for (let f = 1; f <= 5; f++) {
          const w = 13.4 - f * 0.95;
          const d = 6.9 - f * 0.25;
          const fy = 5.5 + (f - 1) * 1.85;
          const level = new THREE.Mesh(
            new THREE.BoxGeometry(w, 1.75, d),
            f % 2 === 1 ? darkWood : sandMat
          );
          level.position.y = fy + 0.88;
          const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.48, 0.22, d + 0.48), deepSandMat);
          ledge.position.y = fy + 1.8;
          g.add(level, ledge);
          // Repeating carved window bays / jharokha balconies
          const bayCount = Math.max(2, 6 - Math.floor(f * 0.65));
          for (let b = 0; b < bayCount; b++) {
            const bx = -w * 0.36 + (bayCount === 1 ? 0 : (b / (bayCount - 1)) * w * 0.72);
            const win = this._createShutteredWindow(0.88, 0.92, darkWood, null, glassMat, deepSandMat);
            win.position.set(bx, fy + 0.88, d / 2 + 0.04);
            g.add(win);
          }
        }
        // Rooftop crenellated parapet + 2 corner Chhatri pavilions
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.52, 5.6), deepSandMat);
        parapet.position.y = 14.95;
        g.add(parapet);
        [-3.4, 3.4].forEach((cx) => {
          const ch = this._createChhatri(0.75, sandMat, brassMat);
          ch.position.set(cx, 15.1, 0);
          g.add(ch);
        });
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.4, 1.32),
          new THREE.MeshStandardMaterial({
            map: this.textures.signBoard('RAJWADA PALACE', '#362116', '#f2dcb0', '#b88b3a', 'Indore Heritage'),
          })
        );
        sign.position.set(0, 4.95, 4.02);
        g.add(sign);
        collider = { hw: 7.2, hd: 4.0 };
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
              isGreko ? 'GREKO ESPRESSO' : isBakery ? 'ARTISAN BAKERY' : 'COFFEE BEAN',
              isGreko ? '#1a2330' : '#331c3d',
              '#f2e2bf',
              '#b88b3a',
              isBakery ? 'Haldiram’s · Eastwood' : 'Eastwood Village'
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
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.58), saffronFlag);
        flag.position.set(0.62, 14.0, -1.6);
        g.add(roof, eave, shikhara, sTop, kalash, spire, flag);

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

        // Hanging brass temple bell on swinging pivot at open doorway
        const bellPivot = new THREE.Group();
        bellPivot.position.set(0, 6.02, 3.15);
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 6), goldMat);
        chain.position.set(0, -0.57, 0);
        const bell = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 12), goldMat);
        bell.position.set(0, -1.24, 0);
        bellPivot.add(chain, bell);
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
          { x: sp.x + 6.4, z: sp.z + 1.2, col: 0x1d4ed8, bag: 0x92400e },
          { x: sp.x - 6.8, z: sp.z - 0.6, col: 0xbe123c, bag: 0x1e293b },
          { x: sp.x + 9.2, z: sp.z - 0.9, col: 0x0f766e, bag: 0x713f12 },
        ]
      : [
          { x: sp.x + 6.8, z: sp.z - 0.5, col: 0x0369a1, bag: 0x7c2d12 },
          { x: sp.x - 7.8, z: sp.z - 0.4, col: 0x9333ea, bag: 0x1e293b },
          { x: sp.x + 11.4, z: sp.z - 1.1, col: 0x15803d, bag: 0xb45309 },
          { x: sp.x - 12.2, z: sp.z - 1.1, col: 0xb91c1c, bag: 0x334155 },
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
  }
}
