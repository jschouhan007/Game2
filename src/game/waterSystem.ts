import * as THREE from 'three';
import { createHeartGeometry } from './props';
import { PbrTextureSet } from './textures';

export interface FountainSystem {
  group: THREE.Group;
  heartOrb: THREE.Mesh;
  update: (dt: number, time: number, awake: boolean) => void;
  dispose: () => void;
}

export interface PondSystem {
  group: THREE.Group;
  update: (dt: number, time: number) => void;
}

export interface WaterfallSystem {
  group: THREE.Group;
  update: (dt: number, time: number) => void;
}

interface DropletState {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  size: number;
  spoutIdx: number;
  isSplash: boolean;
}

interface RippleState {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  active: boolean;
}

const _dummy = new THREE.Object3D();
const _up = new THREE.Vector3(0, 1, 0);
const _velNorm = new THREE.Vector3();
const _quat = new THREE.Quaternion();

function attachWaterRippleShader(mat: THREE.MeshPhysicalMaterial, timeUniform: { value: number }, splashRadius = 1.72) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = timeUniform;
    shader.uniforms.uSplashR = { value: splashRadius };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWaterTime;
         uniform float uSplashR;
         varying vec3 vWaterLocalPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vWaterLocalPos = position;
         float dC = length(position.xy);
         float wave = sin(dC * 10.5 - uWaterTime * 3.8) * 0.018
                    + sin((dC - uSplashR) * 20.0 - uWaterTime * 6.2) * 0.014 * exp(-abs(dC - uSplashR) * 2.1);
         transformed.z += wave;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWaterTime;
         uniform float uSplashR;
         varying vec3 vWaterLocalPos;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float rDist = length(vWaterLocalPos.xy);
         float ringA = smoothstep(0.06, 0.0, abs(fract(rDist * 1.4 - uWaterTime * 0.68) - 0.5) * 0.25);
         float jetRing = exp(-abs(rDist - uSplashR) * 4.5) * (0.55 + 0.45 * sin(uWaterTime * 8.0));
         float caustic = pow(max(0.0, sin(vWaterLocalPos.x * 5.2 + uWaterTime * 1.6) * sin(vWaterLocalPos.y * 5.2 - uWaterTime * 1.4)), 2.0);
         totalEmissiveRadiance += vec3(0.45, 0.85, 1.0) * (caustic * 0.3 + ringA * 0.18 + jetRing * 0.44);`
      );
  };
}

export function createDetailedHeartFountain(
  marblePbr: PbrTextureSet,
  waterNormalTex: THREE.Texture,
  waterFlowTex: THREE.Texture
): FountainSystem {
  const group = new THREE.Group();
  const timeUniform = { value: 0 };

  const marbleMat = new THREE.MeshStandardMaterial({
    map: marblePbr.map,
    normalMap: marblePbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: marblePbr.roughnessMap,
    roughness: 0.72,
    metalness: 0.04,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#e8c16d',
    metalness: 0.88,
    roughness: 0.22,
  });

  // Sculpted outer basin via LatheGeometry profile
  const basinProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(3.15, 0),
    new THREE.Vector2(3.15, 0.14),
    new THREE.Vector2(2.96, 0.22),
    new THREE.Vector2(2.9, 0.34),
    new THREE.Vector2(2.8, 0.56),
    new THREE.Vector2(2.98, 0.68), // rolled coping lip
    new THREE.Vector2(2.92, 0.8),
    new THREE.Vector2(2.68, 0.82),
    new THREE.Vector2(2.54, 0.72),
    new THREE.Vector2(2.44, 0.28),
    new THREE.Vector2(0.01, 0.26),
  ];
  const basinGeo = new THREE.LatheGeometry(basinProfile, 48);
  const basinMesh = new THREE.Mesh(basinGeo, marbleMat);
  basinMesh.castShadow = true;
  basinMesh.receiveShadow = true;
  group.add(basinMesh);

  // Carved pedestal & upper scalloped tier bowl via LatheGeometry
  const pedProfile = [
    new THREE.Vector2(0.01, 0.26),
    new THREE.Vector2(0.92, 0.26),
    new THREE.Vector2(0.82, 0.48),
    new THREE.Vector2(0.56, 0.66),
    new THREE.Vector2(0.42, 1.05),
    new THREE.Vector2(0.52, 1.38), // classical baluster bulge
    new THREE.Vector2(0.36, 1.72),
    new THREE.Vector2(0.48, 1.88),
    new THREE.Vector2(1.22, 2.04), // upper wide bowl
    new THREE.Vector2(1.32, 2.16),
    new THREE.Vector2(1.22, 2.24),
    new THREE.Vector2(1.06, 2.16),
    new THREE.Vector2(0.44, 2.08),
    new THREE.Vector2(0.32, 2.42),
    new THREE.Vector2(0.01, 2.45),
  ];
  const pedGeo = new THREE.LatheGeometry(pedProfile, 36);
  const pedMesh = new THREE.Mesh(pedGeo, marbleMat);
  pedMesh.castShadow = true;
  pedMesh.receiveShadow = true;
  group.add(pedMesh);

  // Decorative carved stone collar ring & golden relief medallions around basin wall
  const reliefRing = new THREE.Mesh(new THREE.TorusGeometry(2.86, 0.055, 8, 40), brassMat);
  reliefRing.rotation.x = Math.PI / 2;
  reliefRing.position.y = 0.5;
  group.add(reliefRing);

  const SPOUTS = 6;
  const spoutPositions: THREE.Vector3[] = [];
  const spoutDirs: THREE.Vector3[] = [];
  for (let i = 0; i < SPOUTS; i++) {
    const a = (i / SPOUTS) * Math.PI * 2;
    const nx = Math.cos(a) * 0.45;
    const nz = Math.sin(a) * 0.45;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.24, 10), brassMat);
    nozzle.position.set(nx, 2.2, nz);
    nozzle.rotation.z = -Math.cos(a) * 0.72;
    nozzle.rotation.x = Math.sin(a) * 0.72;
    group.add(nozzle);

    // Basin outer medallion
    const med = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 12), brassMat);
    med.position.set(Math.cos(a) * 2.86, 0.5, Math.sin(a) * 2.86);
    med.rotation.z = Math.PI / 2;
    med.rotation.y = -a;
    group.add(med);

    spoutPositions.push(new THREE.Vector3(Math.cos(a) * 0.54, 2.26, Math.sin(a) * 0.54));
    spoutDirs.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
  }

  // Animated shimmering water surface with live concentric ripple shader
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#4fc3ff',
    emissive: '#1469a8',
    emissiveIntensity: 0.28,
    normalMap: waterNormalTex,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.88,
  });
  attachWaterRippleShader(waterMat, timeUniform, 1.72);

  const basinWater = new THREE.Mesh(new THREE.CircleGeometry(2.58, 40), waterMat);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.y = 0.64;
  basinWater.receiveShadow = true;
  group.add(basinWater);

  // Upper bowl shimmering water disk
  const topWater = new THREE.Mesh(new THREE.CircleGeometry(1.12, 28), waterMat);
  topWater.rotation.x = -Math.PI / 2;
  topWater.position.y = 2.15;
  group.add(topWater);

  // Tapered translucent arched water jets using TubeGeometry + flowing water texture
  const jetFlowTex = waterFlowTex.clone();
  jetFlowTex.needsUpdate = true;
  jetFlowTex.wrapS = jetFlowTex.wrapT = THREE.RepeatWrapping;
  jetFlowTex.repeat.set(1, 3);
  const jetMat = new THREE.MeshPhysicalMaterial({
    map: jetFlowTex,
    color: '#ccf3ff',
    emissive: '#6ad8ff',
    emissiveIntensity: 0.45,
    roughness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const jets: THREE.Mesh[] = [];
  for (let i = 0; i < SPOUTS; i++) {
    const a = (i / SPOUTS) * Math.PI * 2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 0.5, 2.22, Math.sin(a) * 0.5),
      new THREE.Vector3(Math.cos(a) * 1.24, 2.86, Math.sin(a) * 1.24),
      new THREE.Vector3(Math.cos(a) * 1.74, 0.62, Math.sin(a) * 1.74)
    );
    const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.044, 8, false), jetMat);
    group.add(jet);
    jets.push(jet);
  }

  // Real Ballistic Water Droplet Physics (150 instanced elongated drops + splash micro-spray)
  const DROP_COUNT = 150;
  const dropGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: '#e8faff',
    emissive: '#8adfff',
    emissiveIntensity: 0.5,
    roughness: 0.04,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  });
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, DROP_COUNT);
  dropInst.frustumCulled = false;
  group.add(dropInst);

  const droplets: DropletState[] = [];
  const resetJetDrop = (d: DropletState, idx: number, awake: boolean) => {
    const sIdx = idx % SPOUTS;
    d.spoutIdx = sIdx;
    d.isSplash = false;
    const origin = spoutPositions[sIdx];
    const dir = spoutDirs[sIdx];
    d.pos.copy(origin);
    const speed = (awake ? 2.55 : 2.15) + (Math.random() - 0.5) * 0.45;
    d.vel.set(
      dir.x * speed + (Math.random() - 0.5) * 0.34,
      (awake ? 3.25 : 2.65) + Math.random() * 0.6,
      dir.z * speed + (Math.random() - 0.5) * 0.34
    );
    d.age = 0;
    d.life = 0.72 + Math.random() * 0.4;
    d.size = 0.55 + Math.random() * 0.75;
  };
  for (let i = 0; i < DROP_COUNT; i++) {
    const d: DropletState = {
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      age: 0,
      life: 0.9,
      size: 0.8,
      spoutIdx: i % SPOUTS,
      isSplash: false,
    };
    resetJetDrop(d, i, false);
    // Pre-warm phase along arc so droplets are mid-air on frame 1!
    const preT = (i / DROP_COUNT) * 0.65;
    d.pos.addScaledVector(d.vel, preT);
    d.pos.y -= 0.5 * 14.2 * preT * preT;
    d.vel.y -= 14.2 * preT;
    d.age = preT;
    droplets.push(d);
  }

  // Expanding splash ripple rings where droplets strike the water surface
  const RIPPLE_COUNT = 18;
  const rippleGeo = new THREE.RingGeometry(0.11, 0.17, 20);
  const rippleMatBase = new THREE.MeshBasicMaterial({
    color: '#e8fbff',
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ripples: RippleState[] = [];
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    const mat = rippleMatBase.clone();
    const mesh = new THREE.Mesh(rippleGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.655;
    mesh.visible = false;
    group.add(mesh);
    ripples.push({ mesh, age: 0, maxAge: 0.75, active: false });
  }
  let rippleCursor = 0;
  const spawnRipple = (x: number, z: number) => {
    const r = ripples[rippleCursor];
    rippleCursor = (rippleCursor + 1) % RIPPLE_COUNT;
    r.mesh.position.set(x, 0.655, z);
    r.age = 0;
    r.active = true;
    r.mesh.visible = true;
  };

  // True Beveled 3D Heart crystal crowning the fountain
  const heartOrb = new THREE.Mesh(
    createHeartGeometry(0.62, 0.24),
    new THREE.MeshPhysicalMaterial({
      color: '#ff96ca',
      emissive: '#ff5ea8',
      emissiveIntensity: 1.4,
      roughness: 0.1,
      metalness: 0.16,
      clearcoat: 1.0,
    })
  );
  heartOrb.position.y = 3.05;
  group.add(heartOrb);

  // Delicate rising mist shimmer inside basin
  const mistMat = new THREE.MeshBasicMaterial({ color: '#eefaff', transparent: true, opacity: 0.18, depthWrite: false });
  const mistRing = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.28, 8, 28), mistMat);
  mistRing.rotation.x = Math.PI / 2;
  mistRing.position.y = 0.72;
  group.add(mistRing);

  return {
    group,
    heartOrb,
    update(dt: number, time: number, awake: boolean) {
      timeUniform.value = time;
      jetFlowTex.offset.y -= dt * (awake ? 2.8 : 1.7);
      waterNormalTex.offset.x += dt * 0.12;
      waterNormalTex.offset.y += dt * 0.08;

      const jetPulse = (awake ? 1.08 : 0.92) + Math.sin(time * 5.2) * 0.05;
      jets.forEach((j, idx) => {
        j.scale.set(1, jetPulse + Math.sin(time * 6.5 + idx) * 0.03, 1);
      });

      // Step ballistic droplets with gravity, velocity-aligned teardrop stretch, and splash bounce!
      for (let i = 0; i < DROP_COUNT; i++) {
        const d = droplets[i];
        d.age += dt;
        d.vel.y -= 14.2 * dt;
        d.pos.addScaledVector(d.vel, dt);

        if (d.pos.y <= 0.65 && d.vel.y < 0) {
          if (!d.isSplash) {
            if (Math.random() < 0.26) spawnRipple(d.pos.x, d.pos.z);
            // Small chance to rebound as a glistening micro-splash droplet
            if (Math.random() < 0.42) {
              d.isSplash = true;
              d.pos.y = 0.66;
              d.vel.set((Math.random() - 0.5) * 1.15, 1.35 + Math.random() * 1.2, (Math.random() - 0.5) * 1.15);
              d.size *= 0.6;
              d.age = 0;
            } else {
              resetJetDrop(d, i, awake);
            }
          } else {
            resetJetDrop(d, i, awake);
          }
        } else if (d.age > d.life + 0.5) {
          resetJetDrop(d, i, awake);
        }

        const speed = d.vel.length();
        const stretch = Math.min(2.6, Math.max(0.95, speed * 0.34));
        if (speed > 0.05) {
          _velNorm.copy(d.vel).multiplyScalar(1 / speed);
          _quat.setFromUnitVectors(_up, _velNorm);
        } else {
          _quat.identity();
        }
        _dummy.position.copy(d.pos);
        _dummy.quaternion.copy(_quat);
        _dummy.scale.set(d.size * 0.72, d.size * stretch, d.size * 0.72);
        _dummy.updateMatrix();
        dropInst.setMatrixAt(i, _dummy.matrix);
      }
      dropInst.instanceMatrix.needsUpdate = true;

      // Update expanding splash ripple rings
      for (const r of ripples) {
        if (!r.active) continue;
        r.age += dt;
        if (r.age >= r.maxAge) {
          r.active = false;
          r.mesh.visible = false;
          continue;
        }
        const t = r.age / r.maxAge;
        r.mesh.scale.setScalar(0.5 + t * 2.5);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.62;
      }

      // Heart orb & mist breathing
      heartOrb.rotation.y += dt * (awake ? 1.55 : 0.95);
      heartOrb.position.y = 3.05 + Math.sin(time * 2.1) * 0.14;
      (heartOrb.material as THREE.MeshPhysicalMaterial).emissiveIntensity = awake
        ? 2.1 + Math.sin(time * 3.4) * 0.35
        : 0.78 + Math.sin(time * 1.6) * 0.14;
      mistRing.scale.setScalar(1 + Math.sin(time * 2.2) * 0.05);
      mistMat.opacity = awake ? 0.24 : 0.14;
    },
    dispose() {
      jetFlowTex.dispose();
    },
  };
}

export function createAnimatedPond(
  radius: number,
  colorHex: string,
  emissiveHex: string,
  waterNormalTex: THREE.Texture,
  rockPbr: PbrTextureSet
): PondSystem {
  const group = new THREE.Group();
  const timeUniform = { value: 0 };

  // Recessed smooth pond surface with animated concentric ripple shader
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.32,
    normalMap: waterNormalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.07,
    metalness: 0.16,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  attachWaterRippleShader(waterMat, timeUniform, radius * 0.45);
  const surface = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), waterMat);
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.06;
  surface.receiveShadow = true;
  group.add(surface);

  // Smooth river pebbles ringing the pond edge
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    normalMap: rockPbr.normalMap,
    roughnessMap: rockPbr.roughnessMap,
    color: '#a89fa4',
    roughness: 0.65,
  });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + (i % 3) * 0.06;
    const pr = 0.34 + (i % 4) * 0.12;
    const pebble = new THREE.Mesh(new THREE.IcosahedronGeometry(pr, 1), rockMat);
    pebble.scale.set(1.25, 0.56, 1.0);
    pebble.position.set(Math.cos(a) * (radius + 0.08), 0.12, Math.sin(a) * (radius + 0.08));
    pebble.rotation.y = i * 1.1;
    pebble.castShadow = true;
    pebble.receiveShadow = true;
    group.add(pebble);
  }

  // Floating lily pads with layered pink/cream lotus blooms
  const padMat = new THREE.MeshStandardMaterial({ color: '#4d9c5f', roughness: 0.68, side: THREE.DoubleSide });
  const petalMat = new THREE.MeshStandardMaterial({ color: '#ffb5d6', emissive: '#ff6ba8', emissiveIntensity: 0.18, roughness: 0.45 });
  const lilies: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.55 + 0.4;
    const dist = radius * (0.34 + (i % 2) * 0.25);
    const lg = new THREE.Group();
    lg.position.set(Math.cos(a) * dist, 0.085, Math.sin(a) * dist);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.46 + (i % 2) * 0.14, 16, 0.25, Math.PI * 1.82), padMat);
    pad.rotation.x = -Math.PI / 2;
    lg.add(pad);
    if (i < 2) {
      for (let p = 0; p < 6; p++) {
        const pt = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), petalMat);
        pt.scale.set(0.7, 0.45, 1.5);
        const pa = (p / 6) * Math.PI * 2;
        pt.position.set(Math.cos(pa) * 0.12, 0.09, Math.sin(pa) * 0.12);
        pt.rotation.y = -pa;
        pt.rotation.x = 0.35;
        lg.add(pt);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffe078' }));
      center.position.y = 0.1;
      lg.add(center);
    }
    group.add(lg);
    lilies.push(lg);
  }

  return {
    group,
    update(_dt: number, time: number) {
      timeUniform.value = time;
      lilies.forEach((lg, idx) => {
        lg.position.y = 0.085 + Math.sin(time * 1.8 + idx * 1.4) * 0.018;
        lg.rotation.y = Math.sin(time * 0.45 + idx) * 0.18;
      });
    },
  };
}

export function createWaterfallCascade(
  width: number,
  height: number,
  waterFlowTex: THREE.Texture
): WaterfallSystem {
  const group = new THREE.Group();

  // Inner dense cyan water body + outer shimmering white foam veil
  const innerMat = new THREE.MeshPhysicalMaterial({
    map: waterFlowTex,
    color: '#5ec8ff',
    emissive: '#227cc4',
    emissiveIntensity: 0.48,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  });
  const inner = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.28), innerMat);
  group.add(inner);

  const veilMat = new THREE.MeshBasicMaterial({
    map: waterFlowTex,
    color: '#eafaff',
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const veil = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, height, 0.48), veilMat);
  veil.position.z = 0.12;
  group.add(veil);

  // Curved foamy crest lip at cliff edge
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, width * 1.06, 12), veilMat);
  crest.rotation.z = Math.PI / 2;
  crest.position.set(0, height / 2 - 0.1, 0.08);
  group.add(crest);

  // Tumbling instanced spray droplets falling alongside waterfall into mist
  const mistGeo = new THREE.SphereGeometry(0.18, 6, 6);
  const mistDropMat = new THREE.MeshBasicMaterial({ color: '#eefaff', transparent: true, opacity: 0.65 });
  const DROP_COUNT = 22;
  const spray = new THREE.InstancedMesh(mistGeo, mistDropMat, DROP_COUNT);
  spray.frustumCulled = false;
  group.add(spray);

  // Pulsing cloud mist puffs at plunge base
  const mistMat = new THREE.MeshBasicMaterial({ color: '#eef8ff', transparent: true, opacity: 0.48, depthWrite: false });
  const mists: THREE.Mesh[] = [];
  for (let m = 0; m < 3; m++) {
    const mp = new THREE.Mesh(new THREE.SphereGeometry(1.9 + (m % 2) * 0.6, 12, 10), mistMat);
    mp.scale.set(1.35, 0.68, 1.2);
    mp.position.set((m - 1) * width * 0.42, -height / 2 + 1.4, 0.35 + (m % 2) * 0.45);
    group.add(mp);
    mists.push(mp);
  }

  return {
    group,
    update(_dt: number, time: number) {
      for (let i = 0; i < DROP_COUNT; i++) {
        const phase = ((time * (0.48 + (i % 5) * 0.08)) + i * 0.17) % 1;
        _dummy.position.set(
          (((i * 37) % 100) / 100 - 0.5) * width * 1.15,
          height / 2 - phase * height,
          0.35 + phase * 0.65
        );
        _dummy.quaternion.identity();
        const s = 0.5 + Math.sin(phase * Math.PI) * 0.9;
        _dummy.scale.set(s, s * 1.8, s);
        _dummy.updateMatrix();
        spray.setMatrixAt(i, _dummy.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;

      mists.forEach((mp, idx) => {
        const s = 1 + Math.sin(time * 1.8 + idx * 1.9) * 0.1;
        mp.scale.set(1.35 * s, 0.68 * s, 1.2 * s);
      });
    },
  };
}
