import * as THREE from 'three';
import { ASGARD_SEED, mulberry32, smoothstep } from './noise.js';
import { ASGARD_CONFIG, ASGARD_REGIONS, AsgardTerrainBuilder } from './AsgardTerrainBuilder.js';
import { AsgardCosmosBuilder } from './AsgardCosmosBuilder.js';
import { AsgardMountainsBuilder } from './AsgardMountainsBuilder.js';
import { AsgardVegetationBuilder } from './AsgardVegetationBuilder.js';
import { AsgardWaterBuilder } from './AsgardWaterBuilder.js';
import { AsgardPalaceBuilder } from './AsgardPalaceBuilder.js';
import { AsgardBifrostBuilder } from './AsgardBifrostBuilder.js';
import { AsgardCityBuilder } from './AsgardCityBuilder.js';

/**
 * PHASES 1–7 — COMPLETE FLOATING REALM OF ASGARD ORCHESTRATOR
 * Integrates:
 *  - Phase 1: Irregular kilometer-scale floating continental landmass & deep violet-indigo nebula cosmos
 *  - Phase 2: Nordic mountains, green valleys/forests/wildflowers, 6 lakes, 6 rivers, 16 edge waterfalls into space
 *  - Phase 3: Monumental Thor: Ragnarok organ-pipe Royal Palace, courtyard & terraced gardens
 *  - Phase 4: Heimdall's Golden Observatory, rotating orbital rings & crystalline prismatic Bifrost bridge
 *  - Phase 5: Organic multi-district Asgardian city, plazas, marketplace, bridges, obelisk, fountains & banners
 *  - Phase 6: Unified warm-cool cinematic lighting, atmospheric haze wisps & restrained golden cosmic motes
 *  - Phase 7: 6 camera presets, 7-shot skippable cinematic arrival tour & real High/Med/Low quality toggles
 */

export const ASGARD_CAMERA_PRESETS = {
  overview: {
    id: 'overview',
    label: 'Overview',
    yaw: 0.62,
    pitch: 0.25,
    dist: 1760,
    target: new THREE.Vector3(24, 18, 22),
  },
  palace: {
    id: 'palace',
    label: 'Royal Palace',
    yaw: 0.28,
    pitch: 0.22,
    dist: 420,
    target: new THREE.Vector3(-24, 185, -18),
  },
  bifrost: {
    id: 'bifrost',
    label: 'Bifrost',
    yaw: 0.92,
    pitch: 0.26,
    dist: 460,
    target: new THREE.Vector3(415, 76, 205),
  },
  city: {
    id: 'city',
    label: 'City',
    yaw: -0.45,
    pitch: 0.30,
    dist: 520,
    target: new THREE.Vector3(65, 58, 175),
  },
  waterfalls: {
    id: 'waterfalls',
    label: 'Waterfalls',
    yaw: 0.88,
    pitch: 0.04,
    dist: 1120,
    target: new THREE.Vector3(210, -85, 310),
  },
  underside: {
    id: 'underside',
    label: 'Underside',
    yaw: 0.78,
    pitch: -0.34,
    dist: 1460,
    target: new THREE.Vector3(0, -145, 0),
  },
};

export const ASGARD_CINEMATIC_SHOTS = [
  {
    id: 'cosmos',
    label: 'The Cosmos',
    t0: 0.0,
    t1: 0.14,
    posA: new THREE.Vector3(1950, 560, 2150),
    posB: new THREE.Vector3(1560, 340, 1720),
    lookA: new THREE.Vector3(0, 60, -240),
    lookB: new THREE.Vector3(0, -15, 0),
  },
  {
    id: 'silhouette',
    label: 'Floating Continent',
    t0: 0.14,
    t1: 0.28,
    posA: new THREE.Vector3(1480, -120, 1280),
    posB: new THREE.Vector3(1140, -165, 1100),
    lookA: new THREE.Vector3(0, -90, 0),
    lookB: new THREE.Vector3(120, -80, 120),
  },
  {
    id: 'waterfalls',
    label: 'Cascades Into Space',
    t0: 0.28,
    t1: 0.44,
    posA: new THREE.Vector3(1060, -40, 1020),
    posB: new THREE.Vector3(780, 95, 920),
    lookA: new THREE.Vector3(340, -120, 420),
    lookB: new THREE.Vector3(240, 20, 240),
  },
  {
    id: 'civilization',
    label: 'The Golden City',
    t0: 0.44,
    t1: 0.59,
    posA: new THREE.Vector3(560, 220, 540),
    posB: new THREE.Vector3(180, 210, 480),
    lookA: new THREE.Vector3(80, 55, 120),
    lookB: new THREE.Vector3(-24, 145, -18),
  },
  {
    id: 'palace',
    label: 'The Royal Palace',
    t0: 0.59,
    t1: 0.74,
    posA: new THREE.Vector3(165, 225, 360),
    posB: new THREE.Vector3(-140, 290, 320),
    lookA: new THREE.Vector3(-24, 195, -24),
    lookB: new THREE.Vector3(-24, 185, -24),
  },
  {
    id: 'bifrost',
    label: 'Bifrost & Observatory',
    t0: 0.74,
    t1: 0.88,
    posA: new THREE.Vector3(790, 195, 590),
    posB: new THREE.Vector3(860, 240, 460),
    lookA: new THREE.Vector3(440, 82, 215),
    lookB: new THREE.Vector3(260, 68, 125),
  },
  {
    id: 'realm',
    label: 'Realm of Asgard',
    t0: 0.88,
    t1: 1.0,
    posA: new THREE.Vector3(980, 360, 1180),
    posB: new THREE.Vector3(
      24 + Math.sin(0.62) * Math.cos(0.25) * 1760,
      18 + Math.sin(0.25) * 1760,
      22 + Math.cos(0.62) * Math.cos(0.25) * 1760
    ),
    lookA: new THREE.Vector3(40, 35, 20),
    lookB: new THREE.Vector3(24, 18, 22),
  },
];

export class AsgardRealm {
  constructor({ isSoftwareGl = false } = {}) {
    this.isSoftwareGl = Boolean(isSoftwareGl);
    this.group = new THREE.Group();
    this.group.name = 'AsgardFloatingRealm';
    this.quality = isSoftwareGl ? 'medium' : 'high';
    this._disposables = [];

    // Phase 1: Landmass & deep cosmic nebula sky
    this.cosmos = new AsgardCosmosBuilder(this.isSoftwareGl);
    this.terrain = new AsgardTerrainBuilder(this.isSoftwareGl);
    this.group.add(this.cosmos.group);
    this.group.add(this.terrain.group);

    // Phase 2: Nordic mountains, green valleys/forests & complete water/waterfall system
    this.mountains = new AsgardMountainsBuilder(this.isSoftwareGl);
    this.vegetation = new AsgardVegetationBuilder(this.isSoftwareGl, this.mountains.peaks);
    this.water = new AsgardWaterBuilder(this.isSoftwareGl);
    this.group.add(this.mountains.group);
    this.group.add(this.vegetation.group);
    this.group.add(this.water.group);

    // Phase 3: Hero Royal Palace of Asgard
    this.palace = new AsgardPalaceBuilder(this.isSoftwareGl);
    this.group.add(this.palace.group);

    // Phase 4: Heimdall's Observatory & 3D crystalline Bifrost Bridge
    this.bifrost = new AsgardBifrostBuilder(this.isSoftwareGl);
    this.group.add(this.bifrost.group);

    // Phase 5: Organic multi-district Asgardian civilization city
    this.city = new AsgardCityBuilder(this.isSoftwareGl);
    this.group.add(this.city.group);

    // Phase 6: Restrained magical golden-indigo atmospheric motes & valley cloud wisps
    this._buildAtmosphericMagicAndMist();

    // Unified cinematic exterior lighting rig (warm key sun + cool cosmic fill + underside rim)
    this.lightsGroup = new THREE.Group();
    this.lightsGroup.name = 'AsgardExteriorLights';

    this.keySun = new THREE.DirectionalLight('#fff0d2', 3.05);
    this.keySun.position.set(1650, 1480, 960);
    this.lightsGroup.add(this.keySun);

    this.cosmicHemi = new THREE.HemisphereLight('#8cb6ff', '#2c1f4d', 1.12);
    this.lightsGroup.add(this.cosmicHemi);

    this.underRim = new THREE.DirectionalLight('#6c5ec4', 0.96);
    this.underRim.position.set(-1100, -900, -680);
    this.lightsGroup.add(this.underRim);

    this.horizonRim = new THREE.DirectionalLight('#eb9ad2', 0.62);
    this.horizonRim.position.set(-1400, 340, -1600);
    this.lightsGroup.add(this.horizonRim);

    this.group.add(this.lightsGroup);

    // Export deterministic geometry metadata
    this.config = ASGARD_CONFIG;
    this.regions = ASGARD_REGIONS;
    this.waterfalls = this.water.waterfallSites;
    this.lakes = this.water.lakeSpecs;
    this.mountainPeaks = this.mountains.peaks;
  }

  _buildAtmosphericMagicAndMist() {
    const rng = mulberry32(ASGARD_SEED + 9949);

    // Soft radial sprite texture for drifting mountain wisps & golden motes
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0.0, 'rgba(255,250,235,0.9)');
    g.addColorStop(0.35, 'rgba(205,222,250,0.42)');
    g.addColorStop(1.0, 'rgba(130,150,210,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const softTex = new THREE.CanvasTexture(c);
    softTex.colorSpace = THREE.SRGBColorSpace;
    this._disposables.push(softTex);

    // 1. Subtle drifting mountain/valley mist puffs (adds cinematic scale depth!)
    const wispCount = this.isSoftwareGl ? 36 : 78;
    const wPos = new Float32Array(wispCount * 3);
    for (let i = 0; i < wispCount; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 180 + rng() * 440;
      wPos[i * 3] = Math.cos(ang) * rad;
      wPos[i * 3 + 1] = 88 + rng() * 98;
      wPos[i * 3 + 2] = Math.sin(ang) * rad - 45;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
    const wMat = new THREE.PointsMaterial({
      size: 210,
      map: softTex,
      color: '#cfe2ff',
      transparent: true,
      opacity: 0.10,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this._valleyMist = new THREE.Points(wGeo, wMat);
    this._valleyMist.name = 'AsgardValleyMistWisps';
    this.group.add(this._valleyMist);

    // 2. Restrained luminous golden cosmic motes around the Royal Palace skyline
    const moteCount = this.isSoftwareGl ? 70 : 150;
    const mPos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 28 + rng() * 185;
      mPos[i * 3] = -24 + Math.cos(ang) * rad;
      mPos[i * 3 + 1] = 115 + rng() * 235;
      mPos[i * 3 + 2] = -26 + Math.sin(ang) * rad;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const mMat = new THREE.PointsMaterial({
      size: 5.5,
      map: softTex,
      color: '#ffd988',
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._magicMotes = new THREE.Points(mGeo, mMat);
    this._magicMotes.name = 'AsgardPalaceMagicMotes';
    this.group.add(this._magicMotes);

    this._disposables.push(wGeo, wMat, mGeo, mMat);
  }

  sampleCinematicShot(progress) {
    const p = Math.max(0, Math.min(1, progress));
    let shot = ASGARD_CINEMATIC_SHOTS[ASGARD_CINEMATIC_SHOTS.length - 1];
    for (let i = 0; i < ASGARD_CINEMATIC_SHOTS.length; i++) {
      if (p <= ASGARD_CINEMATIC_SHOTS[i].t1) {
        shot = ASGARD_CINEMATIC_SHOTS[i];
        break;
      }
    }
    const localT = smoothstep(shot.t0, shot.t1, p);
    const pos = shot.posA.clone().lerp(shot.posB, localT);
    const look = shot.lookA.clone().lerp(shot.lookB, localT);
    return { pos, look, shotId: shot.id, label: shot.label };
  }

  setQuality(level = 'high') {
    const q = level === 'low' || level === 'medium' ? level : 'high';
    this.quality = q;
    const isLow = q === 'low';
    const isMed = q === 'medium';

    // Real rendering cost toggles (not just cosmetic labels!)
    if (this.vegetation?.group) this.vegetation.group.visible = !isLow;
    if (this._valleyMist) this._valleyMist.visible = !isLow;
    if (this._magicMotes) this._magicMotes.visible = q === 'high';
    if (this.water?._mistSprites) {
      // Lower mist opacity gently on medium/low to curb transparent overdraw
      const mistPts = this.water.group.getObjectByName('AsgardWaterfallMistClouds');
      if (mistPts) mistPts.visible = !isLow;
    }
    if (this.water) {
      const dropPts = this.water.group.getObjectByName('AsgardSpaceDroplets');
      if (dropPts) dropPts.visible = !isLow;
    }
    if (this.horizonRim) this.horizonRim.intensity = isLow ? 0.35 : isMed ? 0.50 : 0.62;
    if (this.keySun) this.keySun.intensity = isLow ? 2.75 : 3.05;
  }

  getSurfaceHeight(x, z) {
    return this.terrain.getSurfaceHeight(x, z);
  }

  update(t, dt) {
    this.cosmos.update(t, dt);
    this.terrain.update(t);
    this.water.update(t, dt);
    this.palace.update(t);
    this.bifrost.update(t);
    if (this._valleyMist) {
      this._valleyMist.rotation.y = Math.sin(t * 0.03) * 0.08;
    }
    if (this._magicMotes) {
      this._magicMotes.rotation.y = t * 0.025;
      this._magicMotes.position.y = Math.sin(t * 0.38) * 3.5;
    }
  }

  dispose() {
    this.cosmos.dispose();
    this.terrain.dispose();
    this.mountains.dispose();
    this.vegetation.dispose();
    this.water.dispose();
    this.palace.dispose();
    this.bifrost.dispose();
    this.city.dispose();
    this._disposables.forEach((d) => d.dispose?.());
    this._disposables = [];
  }
}
