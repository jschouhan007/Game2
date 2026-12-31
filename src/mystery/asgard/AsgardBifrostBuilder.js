import * as THREE from 'three';
import { ASGARD_SEED, mulberry32 } from './noise.js';
import { getAsgardCoastPoint, sampleAsgardHeight } from './AsgardTerrainBuilder.js';

/**
 * PHASE 4 — HEIMDALL'S GOLDEN OBSERVATORY & CRYSTALLINE BIFROST BRIDGE
 * Inspired by the attached reference artwork:
 *  - Massive ribbed antique-gold domed Observatory perched on a dramatic outer peninsula,
 *    with flared armored buttress skirts, carved meridian cleft glowing gold, and vaulted gateway portal
 *  - Giant engraved central golden spherical mechanism with circular apertures & luminous core
 *  - Multiple thick concentric orbital rings rotating smoothly on tilted axes, visibly supported
 *    by heavy curved golden suspension arms & brackets
 *  - Enormous 3D curved crystalline Bifrost Bridge spanning gracefully from the Observatory's
 *    gateway inward across the harbor toward the main Asgardian city (plus subtle forward beacon deck)
 *  - Custom GLSL internal prismatic rainbow shader (embedded light caustics, Fresnel sheen,
 *    gentle energy pulses traveling along the crystal volume — zero flat rainbow stripes!)
 */

function makeEngravedBronzeTex() {
  const size = 256;
  const rng = mulberry32(ASGARD_SEED + 8201);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9c7838';
  ctx.fillRect(0, 0, size, size);

  // Subtle metallic mottled patina (never flat plastic yellow!)
  for (let i = 0; i < 1800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1 + rng() * 4;
    const d = Math.floor((rng() - 0.5) * 48);
    ctx.fillStyle = `rgba(${156 + d},${120 + Math.floor(d * 0.78)},${56 + Math.floor(d * 0.45)},0.25)`;
    ctx.fillRect(x, y, r, r);
  }

  // Engraved concentric Norse celestial rings & meridian lines
  ctx.strokeStyle = 'rgba(245, 204, 112, 0.55)';
  ctx.lineWidth = 2;
  for (let r = 24; r <= 120; r += 24) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(54, 38, 16, 0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(size / 2, size / 2);
    ctx.lineTo(size / 2 + Math.cos(a) * 128, size / 2 + Math.sin(a) * 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createBifrostCrystalShader(uTime) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime,
    },
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      // Smooth cosine spectral palette for embedded crystalline rainbow refraction
      vec3 prismPalette(float t) {
        vec3 a = vec3(0.56, 0.56, 0.62);
        vec3 b = vec3(0.44, 0.44, 0.38);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.02, 0.32, 0.64);
        return a + b * cos(6.28318 * (c * t + d));
      }

      float hash21(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec3 vDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalW), vDir)), 2.4);

        // Internal flowing energy ripples & crystal facet shimmer along the span
        float wave = vnoise(vec2(vUv.x * 16.0 - uTime * 1.45, vUv.y * 5.5 + sin(uTime * 0.4) * 0.4));
        float facet = vnoise(vec2(vUv.x * 42.0 - uTime * 0.6, vUv.y * 18.0));
        float pulse = 0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 2.8);

        // Rainbow spectrum flows organically through crystal width + gentle longitudinal shift
        float specT = vUv.y * 0.92 + wave * 0.22 + vUv.x * 0.14 - uTime * 0.08;
        vec3 spectrum = prismPalette(specT);

        // Luminous warm-white & golden core running smoothly down the crystal roadway centerline
        float core = 1.0 - abs(vUv.y * 2.0 - 1.0);
        vec3 col = mix(spectrum, vec3(0.95, 0.98, 1.0), smoothstep(0.55, 1.0, core) * 0.34 + facet * 0.16);
        col += spectrum * (0.28 + pulse * 0.18 + fresnel * 0.55);

        // Restrained crystalline opacity so it feels like massive luminous crystal, not thin air
        float alpha = mix(0.76, 0.94, fresnel * 0.65 + pulse * 0.25 + core * 0.15);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
  });
}

export class AsgardBifrostBuilder {
  constructor(isSoftwareGl = false) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardBifrostAndObservatory';
    this.uTime = { value: 0 };
    this._rings = [];
    this._particles = null;
    this._disposables = [];

    // Strategic outer southeastern headland — clearly visible beside the Royal Palace
    this.obsXZ = { x: 540, z: 265 };
    const cp = getAsgardCoastPoint(Math.atan2(this.obsXZ.z, this.obsXZ.x));
    const u = Math.min(0.94, Math.hypot(this.obsXZ.x, this.obsXZ.z) / Math.max(1, Math.hypot(cp.x, cp.z)));
    this.obsY = Math.max(24, sampleAsgardHeight(this.obsXZ.x, this.obsXZ.z, u));

    // City gateway endpoint at eastern harbor plaza
    this.cityEnd = new THREE.Vector3(245, 48, 128);

    this.obsRoot = new THREE.Group();
    this.obsRoot.position.set(this.obsXZ.x, this.obsY, this.obsXZ.z);
    // Face gateway portal straight toward the city plaza
    this.obsYaw = Math.atan2(this.cityEnd.x - this.obsXZ.x, this.cityEnd.z - this.obsXZ.z);
    this.obsRoot.rotation.y = this.obsYaw;
    this.group.add(this.obsRoot);

    this._initMaterials();
    this._buildObservatoryPlatform();
    this._buildDomedObservatoryAndSphere();
    this._buildOrbitalRingsAndSupports();
    this._buildCrystallineBifrostBridge();
    this._buildEnergyMotes();
  }

  _initMaterials() {
    const engraved = makeEngravedBronzeTex();
    this._disposables.push(engraved);

    this.mats = {
      polishedGold: new THREE.MeshStandardMaterial({
        color: '#e6be6c',
        map: engraved,
        metalness: 0.90,
        roughness: 0.22,
      }),
      antiqueGold: new THREE.MeshStandardMaterial({
        color: '#a8833e',
        map: engraved,
        metalness: 0.78,
        roughness: 0.42,
      }),
      darkBronze: new THREE.MeshStandardMaterial({
        color: '#3c3024',
        map: engraved,
        metalness: 0.74,
        roughness: 0.52,
      }),
      stoneBase: new THREE.MeshStandardMaterial({
        color: '#525663',
        roughness: 0.88,
        metalness: 0.10,
      }),
      goldGlow: new THREE.MeshStandardMaterial({
        color: '#fff0bd',
        emissive: '#ffbf48',
        emissiveIntensity: 2.1,
        roughness: 0.18,
      }),
      cyanCrystal: new THREE.MeshStandardMaterial({
        color: '#b8f0ff',
        emissive: '#5ac8ff',
        emissiveIntensity: 1.5,
        roughness: 0.14,
        transparent: true,
        opacity: 0.88,
      }),
    };
    Object.values(this.mats).forEach((m) => this._disposables.push(m));
  }

  _buildObservatoryPlatform() {
    // Deeply anchored circular stepped foundation (zero floating on cliff shoulder!)
    const tiers = [
      { rt: 72, rb: 82, h: 48, y: -16, mat: this.mats.stoneBase },
      { rt: 60, rb: 66, h: 14, y: 12, mat: this.mats.darkBronze },
      { rt: 50, rb: 54, h: 8, y: 21, mat: this.mats.antiqueGold },
    ];
    tiers.forEach((t) => {
      const g = new THREE.CylinderGeometry(t.rt, t.rb, t.h, 24);
      const m = new THREE.Mesh(g, t.mat);
      m.position.y = t.y;
      m.receiveShadow = true;
      m.castShadow = true;
      this.obsRoot.add(m);
      this._disposables.push(g);
    });

    // Flared armored buttress skirts around base (signature Heimdall Observatory silhouette!)
    const skirtGeo = new THREE.ConeGeometry(28, 36, 4);
    skirtGeo.rotateY(Math.PI / 4);
    skirtGeo.scale(1.1, 1.0, 0.52);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.52;
      if (Math.abs(Math.sin(ang - Math.PI * 0.5)) < 0.2 && Math.cos(ang - Math.PI * 0.5) > 0) continue; // Keep portal clear
      const s = new THREE.Mesh(skirtGeo, this.mats.darkBronze);
      s.position.set(Math.sin(ang) * 44, 24, Math.cos(ang) * 44);
      s.rotation.y = ang;
      this.obsRoot.add(s);
    }
    this._disposables.push(skirtGeo);

    // Outer deck glowing ring rim & access walkway
    const rimGeo = new THREE.TorusGeometry(50, 1.4, 8, 48);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, this.mats.polishedGold);
    rim.position.y = 25.2;
    this.obsRoot.add(rim);
    this._disposables.push(rimGeo);
  }

  _buildDomedObservatoryAndSphere() {
    // 1. Massive Armored Outer Hemisphere Shell (with vertical glowing meridian slit like ref image!)
    const shellGeo = new THREE.SphereGeometry(40, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.68);
    const shell = new THREE.Mesh(shellGeo, this.mats.darkBronze);
    shell.position.y = 50;
    shell.scale.set(1.04, 1.08, 1.0);
    shell.castShadow = true;
    this.obsRoot.add(shell);

    // Glowing vertical meridian cleft slicing up the dome face
    const cleftGeo = new THREE.TorusGeometry(41.2, 1.85, 8, 36, Math.PI * 1.15);
    cleftGeo.rotateY(Math.PI / 2);
    cleftGeo.rotateZ(-0.2);
    const cleft = new THREE.Mesh(cleftGeo, this.mats.goldGlow);
    cleft.position.y = 50;
    this.obsRoot.add(cleft);

    // Monumental circular Gateway Portal aperture facing the Bifrost Bridge (+Z local)
    const portalOuterGeo = new THREE.TorusGeometry(13.5, 2.3, 10, 32);
    const portalOuter = new THREE.Mesh(portalOuterGeo, this.mats.polishedGold);
    portalOuter.position.set(0, 44, 38.5);
    this.obsRoot.add(portalOuter);

    const portalCoreGeo = new THREE.CircleGeometry(11.6, 28);
    const portalCore = new THREE.Mesh(portalCoreGeo, this.mats.goldGlow);
    portalCore.position.set(0, 44, 37.6);
    this.obsRoot.add(portalCore);

    // 2. Giant Central Engraved Golden Sphere Core visible through portal & upper oculus
    const coreGeo = new THREE.IcosahedronGeometry(22, 2);
    const core = new THREE.Mesh(coreGeo, this.mats.polishedGold);
    core.position.y = 50;
    this.obsRoot.add(core);
    this._coreSphere = core;

    // Equatorial bronze band inlaid with subtle crystalline apertures around dome
    const bandGeo = new THREE.TorusGeometry(41.8, 1.6, 8, 40);
    bandGeo.rotateX(Math.PI / 2);
    const band = new THREE.Mesh(bandGeo, this.mats.antiqueGold);
    band.position.y = 48;
    this.obsRoot.add(band);

    // Upper Crown Finial Spire rising atop the dome
    const topCrownGeo = new THREE.CylinderGeometry(4.2, 9.5, 24, 12);
    const topCrown = new THREE.Mesh(topCrownGeo, this.mats.polishedGold);
    topCrown.position.y = 100;
    this.obsRoot.add(topCrown);

    this._disposables.push(shellGeo, cleftGeo, portalOuterGeo, portalCoreGeo, coreGeo, bandGeo, topCrownGeo);
  }

  _buildOrbitalRingsAndSupports() {
    // 4 substantial thick concentric orbital rings rotating slowly on tilted axes
    const ringSpecs = [
      { r: 54, tube: 2.3, tiltX: 0.35, tiltZ: 0.22, speed: 0.14, mat: 'polishedGold', crystals: 8 },
      { r: 62, tube: 1.9, tiltX: -0.48, tiltZ: 0.42, speed: -0.10, mat: 'antiqueGold', crystals: 6 },
      { r: 70, tube: 2.6, tiltX: 0.18, tiltZ: -0.58, speed: 0.08, mat: 'polishedGold', crystals: 10 },
      { r: 47, tube: 1.6, tiltX: 1.15, tiltZ: 0.12, speed: 0.20, mat: 'darkBronze', crystals: 6 },
    ];
    const crysGeo = new THREE.OctahedronGeometry(2.2, 0);
    this._disposables.push(crysGeo);

    ringSpecs.forEach((s) => {
      const pivot = new THREE.Group();
      pivot.position.y = 54;
      pivot.rotation.set(s.tiltX, 0, s.tiltZ);

      const g = new THREE.TorusGeometry(s.r, s.tube, 10, 56);
      const mesh = new THREE.Mesh(g, this.mats[s.mat]);
      pivot.add(mesh);

      for (let i = 0; i < s.crystals; i++) {
        const a = (i / s.crystals) * Math.PI * 2;
        const c = new THREE.Mesh(crysGeo, i % 2 === 0 ? this.mats.cyanCrystal : this.mats.goldGlow);
        c.position.set(Math.cos(a) * s.r, Math.sin(a) * s.r, 0);
        pivot.add(c);
      }

      this.obsRoot.add(pivot);
      this._rings.push({ pivot, speed: s.speed, baseX: s.tiltX, baseZ: s.tiltZ });
      this._disposables.push(g);
    });

    // Heavy Curved Mechanical Suspension Arms anchoring rings visually to platform
    const armGeo = new THREE.BoxGeometry(5.2, 58, 7.5);
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(armGeo, this.mats.antiqueGold);
      arm.position.set(side * 46, 46, -8);
      arm.rotation.z = side * 0.34;
      this.obsRoot.add(arm);

      const backArm = new THREE.Mesh(armGeo, this.mats.darkBronze);
      backArm.position.set(side * 34, 42, -38);
      backArm.rotation.x = -0.35;
      this.obsRoot.add(backArm);
    });
    this._disposables.push(armGeo);

    // Warm observatory beacon light illuminating the bronze shell & Bifrost portal
    const portalLight = new THREE.PointLight('#ffd27a', 4200, 240, 1.35);
    portalLight.position.set(0, 48, 48);
    this.obsRoot.add(portalLight);
  }

  _buildCrystallineBifrostBridge() {
    // World-space curve sweeping seamlessly FROM the Observatory Gateway Portal TO the City Plaza!
    const dirToCity = new THREE.Vector3(this.cityEnd.x - this.obsXZ.x, 0, this.cityEnd.z - this.obsXZ.z).normalize();
    const startPt = new THREE.Vector3(
      this.obsXZ.x + dirToCity.x * 38,
      this.obsY + 42,
      this.obsXZ.z + dirToCity.z * 38
    );
    const mid1 = startPt.clone().lerp(this.cityEnd, 0.32);
    mid1.y += 12;
    const mid2 = startPt.clone().lerp(this.cityEnd, 0.68);
    mid2.y += 8;

    const curve = new THREE.CatmullRomCurve3([startPt, mid1, mid2, this.cityEnd.clone()]);
    this.bridgeCurve = curve;

    const segs = 48;
    const halfW = 11.5;
    const thick = 3.2;
    const up = new THREE.Vector3(0, 1, 0);

    // Build 3D thick extruded crystal deck geometry (top, bottom & bevel side faces)
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(Math.min(0.999, Math.max(0.001, t)));
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();

      // 4 corners of solid roadway cross section
      const tl = p.clone().addScaledVector(side, -halfW);
      const tr = p.clone().addScaledVector(side, halfW);
      const bl = tl.clone().add(new THREE.Vector3(0, -thick, 0));
      const br = tr.clone().add(new THREE.Vector3(0, -thick, 0));

      pos.push(
        tl.x, tl.y, tl.z,
        tr.x, tr.y, tr.z,
        br.x, br.y, br.z,
        bl.x, bl.y, bl.z
      );
      uvs.push(t, 0, t, 1, t, 0.8, t, 0.2);
    }

    for (let i = 0; i < segs; i++) {
      const b0 = i * 4;
      const b1 = (i + 1) * 4;
      // Top surface
      idx.push(b0 + 0, b0 + 1, b1 + 1, b0 + 0, b1 + 1, b1 + 0);
      // Right edge
      idx.push(b0 + 1, b0 + 2, b1 + 2, b0 + 1, b1 + 2, b1 + 1);
      // Bottom surface
      idx.push(b0 + 2, b0 + 3, b1 + 3, b0 + 2, b1 + 3, b1 + 2);
      // Left edge
      idx.push(b0 + 3, b0 + 0, b1 + 0, b0 + 3, b1 + 0, b1 + 3);
    }

    const deckGeo = new THREE.BufferGeometry();
    deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    deckGeo.setIndex(idx);
    deckGeo.computeVertexNormals();

    const bifrostMat = createBifrostCrystalShader(this.uTime);
    const deck = new THREE.Mesh(deckGeo, bifrostMat);
    deck.name = 'AsgardBifrostCrystalDeck';
    deck.renderOrder = 3;
    this.group.add(deck);
    this._disposables.push(deckGeo, bifrostMat);

    // Golden architectural side railings, arched ribs & grounded support piers along bridge
    const railGeo = new THREE.BoxGeometry(1.4, 2.6, 8.2);
    const ribGeo = new THREE.TorusGeometry(halfW + 0.8, 0.9, 6, 18, Math.PI);
    const pierGeo = new THREE.CylinderGeometry(3.2, 4.8, 120, 8);
    this._disposables.push(railGeo, ribGeo, pierGeo);

    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(Math.min(0.999, Math.max(0.001, t)));
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const yaw = Math.atan2(tan.x, tan.z);

      [-1, 1].forEach((s) => {
        const post = new THREE.Mesh(railGeo, this.mats.polishedGold);
        post.position.copy(p).addScaledVector(side, s * (halfW + 0.6));
        post.position.y += 1.4;
        post.rotation.y = yaw;
        this.group.add(post);
      });

      // Rhythmic golden gateway ribs every 3rd span segment
      if (i % 3 === 1 && i < 13) {
        const rib = new THREE.Mesh(ribGeo, this.mats.antiqueGold);
        rib.position.copy(p);
        rib.rotation.y = yaw;
        this.group.add(rib);
      }

      // Grounded stone-and-gold support piers anchoring the bridge into land below
      if (i === 4 || i === 9 || i === 13) {
        const pier = new THREE.Mesh(pierGeo, this.mats.darkBronze);
        pier.position.set(p.x, p.y - 60, p.z);
        this.group.add(pier);
      }
    }

    // Subtle soft prismatic glow light hovering above mid-bridge
    const mid = curve.getPointAt(0.5);
    const midLight = new THREE.PointLight('#a8e2ff', 2800, 200, 1.4);
    midLight.position.set(mid.x, mid.y + 18, mid.z);
    this.group.add(midLight);
  }

  _buildEnergyMotes() {
    const rng = mulberry32(ASGARD_SEED + 8887);
    const count = this.isSoftwareGl ? 120 : 260;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const base = [];
    const palette = [
      new THREE.Color('#ffd47a'),
      new THREE.Color('#8be2ff'),
      new THREE.Color('#d29bff'),
      new THREE.Color('#9effc9'),
    ];
    for (let i = 0; i < count; i++) {
      let p;
      if (i % 2 === 0 && this.bridgeCurve) {
        p = this.bridgeCurve.getPointAt(rng());
        p.x += (rng() - 0.5) * 26;
        p.y += 2 + rng() * 14;
        p.z += (rng() - 0.5) * 26;
      } else {
        const ang = rng() * Math.PI * 2;
        const rad = 28 + rng() * 48;
        p = new THREE.Vector3(
          this.obsXZ.x + Math.cos(ang) * rad,
          this.obsY + 30 + rng() * 68,
          this.obsXZ.z + Math.sin(ang) * rad
        );
      }
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
      base.push({ x: p.x, y: p.y, z: p.z, ph: rng() * Math.PI * 2, spd: 0.4 + rng() * 0.7 });
      const c = palette[Math.floor(rng() * palette.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 3.4,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    this.group.add(pts);
    this._particles = { geo, pos, base };
    this._disposables.push(geo, mat);
  }

  update(t) {
    this.uTime.value = t;
    if (this._coreSphere) {
      this._coreSphere.rotation.y = t * 0.12;
    }
    this._rings.forEach((r) => {
      r.pivot.rotation.y = t * r.speed;
      r.pivot.rotation.x = r.baseX + Math.sin(t * 0.18 + r.speed * 10) * 0.08;
    });
    if (this._particles) {
      const { geo, pos, base } = this._particles;
      for (let i = 0; i < base.length; i++) {
        const b = base[i];
        pos[i * 3 + 1] = b.y + Math.sin(t * b.spd + b.ph) * 2.4;
      }
      geo.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
