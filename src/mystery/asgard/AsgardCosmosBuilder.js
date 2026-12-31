import * as THREE from 'three';
import { ASGARD_SEED, mulberry32 } from './noise.js';

/**
 * PHASE 1 — ASGARD OUTER-SPACE COSMIC ENVIRONMENT
 * Inspired directly by reference image 4:
 *  - Almost-black navy, deep indigo, royal violet, muted magenta & soft cerulean-blue nebulae
 *  - Multi-distance layered starfields (~7,200 crisp varied-temperature stars + a few prominent beacons)
 *  - Two subtle distant celestial bodies for vast cosmic scale (never competing with Asgard)
 *  - Zero Earth-like daylight sky
 */

function makeStarSpriteTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.18, 'rgba(235,240,255,0.85)');
  g.addColorStop(0.45, 'rgba(170,190,255,0.22)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDistantPlanetTex(baseHex, bandHex, darkHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, darkHex);
  grad.addColorStop(0.32, baseHex);
  grad.addColorStop(0.55, bandHex);
  grad.addColorStop(0.78, baseHex);
  grad.addColorStop(1, darkHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);
  const rng = mulberry32(ASGARD_SEED + 3111);
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = `rgba(210,195,245,${0.04 + rng() * 0.08})`;
    ctx.fillRect(0, rng() * 128, 256, 2 + rng() * 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class AsgardCosmosBuilder {
  constructor(isSoftwareGl = false) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardCosmicBackdrop';
    this._uniforms = { uTime: { value: 0 } };
    this._disposables = [];

    const starTex = makeStarSpriteTex();
    this._disposables.push(starTex);
    this._starTex = starTex;

    this._buildNebulaDome();
    this._buildLayeredStarfields();
    this._buildDistantCelestials();
  }

  _buildNebulaDome() {
    const geo = new THREE.SphereGeometry(6200, this.isSoftwareGl ? 36 : 52, this.isSoftwareGl ? 24 : 36);
    const mat = new THREE.ShaderMaterial({
      uniforms: this._uniforms,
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
        uniform float uTime;
        varying vec3 vDir;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float vnoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(
              mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
              mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x),
              f.y
            ),
            mix(
              mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
              mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x),
              f.y
            ),
            f.z
          );
        }

        float fbm(vec3 p) {
          float s = 0.0;
          float a = 0.52;
          for (int i = 0; i < 5; i++) {
            s += a * vnoise(p);
            p = p * 2.04 + vec3(13.1, 7.7, 19.3);
            a *= 0.5;
          }
          return s;
        }

        void main() {
          vec3 d = normalize(vDir);
          // Deep almost-black navy -> midnight indigo zenith & nadir
          vec3 voidCol = vec3(0.012, 0.011, 0.042);
          vec3 indigoCol = vec3(0.048, 0.036, 0.145);
          vec3 violetCol = vec3(0.20, 0.075, 0.36);
          vec3 magentaCol = vec3(0.46, 0.11, 0.44);
          vec3 blueDust = vec3(0.14, 0.30, 0.56);
          vec3 coreGlow = vec3(0.76, 0.52, 0.88);

          // Tilted galactic nebula plane running organically behind Asgard
          float plane = abs(d.y * 0.90 + d.x * 0.30 - d.z * 0.24 - 0.06);
          float bandMask = exp(-plane * plane * 11.5);

          // Domain-warped organic nebula gas clouds
          vec3 q = d * 2.8 + vec3(uTime * 0.0025, 0.0, -uTime * 0.0018);
          float warp = fbm(q);
          float cloudA = fbm(q * 1.45 + vec3(warp * 1.25, -warp * 0.6, warp * 0.8));
          float cloudB = fbm(q * 2.55 - vec3(warp * 0.8, warp * 1.1, -warp * 0.5));

          vec3 col = mix(voidCol, indigoCol, smoothstep(0.0, 0.65, bandMask + warp * 0.25));

          // Sweeping royal violet & muted magenta nebula clouds
          float violetMask = smoothstep(0.32, 0.78, cloudA) * bandMask;
          float magentaMask = smoothstep(0.48, 0.84, cloudB) * bandMask;
          col = mix(col, violetCol, violetMask * 0.92);
          col += magentaCol * magentaMask * 0.62;

          // Luminous soft cerulean-blue nebula dust wisps
          float blueMask = smoothstep(0.42, 0.82, fbm(d * 3.8 + vec3(4.2, -1.7, 2.3))) * smoothstep(0.0, 0.65, bandMask + 0.18);
          col += blueDust * blueMask * 0.42;

          // Subtle luminous distant nebula heart behind the continent's horizon (echoing reference image 4)
          vec3 heartDir = normalize(vec3(-0.36, 0.16, -0.92));
          float heart = pow(max(0.0, dot(d, heartDir)), 12.0);
          col += coreGlow * heart * (0.28 + cloudA * 0.42);

          // Secondary subtle crimson-magenta wisp on opposite upper flank
          vec3 wispDir = normalize(vec3(0.68, 0.28, -0.68));
          float wisp = pow(max(0.0, dot(d, wispDir)), 9.0);
          col += vec3(0.32, 0.10, 0.28) * wisp * (0.25 + cloudB * 0.5);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const dome = new THREE.Mesh(geo, mat);
    dome.name = 'AsgardNebulaSkyDome';
    dome.frustumCulled = false;
    this.group.add(dome);
    this._disposables.push(geo, mat);
  }

  _buildLayeredStarfields() {
    const rng = mulberry32(ASGARD_SEED + 2027);
    const layers = [
      { count: this.isSoftwareGl ? 1800 : 4200, rMin: 3600, rMax: 5600, size: 14, opacity: 0.78 },
      { count: this.isSoftwareGl ? 950 : 2400, rMin: 2400, rMax: 3900, size: 22, opacity: 0.88 },
      { count: this.isSoftwareGl ? 120 : 260, rMin: 2100, rMax: 4400, size: 42, opacity: 0.96 },
    ];

    const starPalette = [
      new THREE.Color('#dbe8ff'), // cool blue-white
      new THREE.Color('#ffffff'), // pure crisp white
      new THREE.Color('#ffe9c2'), // soft pale gold
      new THREE.Color('#c8b6ff'), // faint lavender-blue
      new THREE.Color('#ffd3a8'), // muted warm amber
    ];

    layers.forEach((layer, li) => {
      const pos = new Float32Array(layer.count * 3);
      const col = new Float32Array(layer.count * 3);
      for (let i = 0; i < layer.count; i++) {
        // Cluster ~40% of stars slightly closer to the galactic nebula band
        const inBand = rng() < 0.42;
        const theta = rng() * Math.PI * 2;
        const u = inBand ? (rng() - 0.5) * 0.46 : rng() * 2 - 1;
        const phi = Math.acos(Math.max(-1, Math.min(1, u)));
        const r = layer.rMin + rng() * (layer.rMax - layer.rMin);

        pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = r * Math.cos(phi);
        pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

        const base = starPalette[Math.floor(rng() * starPalette.length)];
        const mag = li === 2 ? 0.82 + rng() * 0.18 : 0.35 + Math.pow(rng(), 1.8) * 0.65;
        col[i * 3] = base.r * mag;
        col[i * 3 + 1] = base.g * mag;
        col[i * 3 + 2] = base.b * mag;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({
        map: this._starTex,
        size: layer.size,
        vertexColors: true,
        transparent: true,
        opacity: layer.opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      const pts = new THREE.Points(geo, mat);
      pts.name = `AsgardStarLayer_${li}`;
      pts.frustumCulled = false;
      this.group.add(pts);
      this._disposables.push(geo, mat);
    });

    // Just 5 subtle prominent diffraction stars echoing reference image 4 (never cluttered)
    const brightCoords = [
      [-2850, 920, -3400, 195, '#d8e2ff'],
      [-2480, 610, -3600, 128, '#e8d0ff'],
      [2780, 1080, -3200, 132, '#fff0d6'],
      [1480, -520, 3950, 118, '#c8dfff'],
      [-920, 1620, 3650, 105, '#f2d9ff'],
    ];
    brightCoords.forEach(([x, y, z, sz, hex]) => {
      const spMat = new THREE.SpriteMaterial({
        map: this._starTex,
        color: hex,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(spMat);
      sp.position.set(x, y, z);
      sp.scale.set(sz, sz, 1);
      this.group.add(sp);
      this._disposables.push(spMat);
    });
  }

  /** Two distant subtle celestial bodies establishing immense cosmic scale */
  _buildDistantCelestials() {
    // 1. Far muted indigo-violet ringed giant tucked gently in distant left quadrant
    const giantTex = makeDistantPlanetTex('#3b3a66', '#5c4b7f', '#191832');
    const giantGeo = new THREE.SphereGeometry(210, 32, 24);
    const giantMat = new THREE.MeshStandardMaterial({
      map: giantTex,
      roughness: 0.88,
      metalness: 0.05,
    });
    const giant = new THREE.Mesh(giantGeo, giantMat);
    giant.position.set(-2950, 420, -2900);
    giant.name = 'DistantGasGiant';

    const ringGeo = new THREE.RingGeometry(285, 430, 64);
    ringGeo.rotateX(Math.PI * 0.42);
    ringGeo.rotateZ(-0.24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#8f84b8',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    giant.add(ring);
    this.group.add(giant);
    this._distantGiant = giant;
    this._disposables.push(giantTex, giantGeo, giantMat, ringGeo, ringMat);

    // 2. Faint icy distant moon on opposite far-right horizon
    const moonTex = makeDistantPlanetTex('#7d8aa8', '#9eb0cf', '#2b3246');
    const moonGeo = new THREE.SphereGeometry(78, 24, 18);
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.92,
      metalness: 0.04,
    });
    const moon = new THREE.Mesh(moonGeo, moonMat);
    moon.position.set(2750, 680, -2650);
    moon.name = 'DistantIcyMoon';
    this.group.add(moon);
    this._distantMoon = moon;
    this._disposables.push(moonTex, moonGeo, moonMat);
  }

  update(t, dt) {
    this._uniforms.uTime.value = t;
    if (this._distantGiant) {
      this._distantGiant.rotation.y += dt * 0.008;
    }
    if (this._distantMoon) {
      this._distantMoon.rotation.y -= dt * 0.011;
    }
  }

  dispose() {
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
