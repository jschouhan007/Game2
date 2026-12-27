import * as THREE from 'three';
import {
  BIRTHDAY_FINALE_CONFIG,
  FinaleGuestConfig,
  FinaleMemoryPhoto,
  FinaleMuseumExhibit,
  formatFinaleText,
} from '../data/birthdayFinaleConfig';

export interface FinaleCollider {
  x: number;
  z: number;
  radius: number;
}

export type FinaleGuestMode = 'waiting' | 'surprise' | 'clapping' | 'dancing';

interface GuestRig {
  config: FinaleGuestConfig;
  group: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  ring: THREE.Mesh;
  baseX: number;
  baseZ: number;
  phaseOffset: number;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

interface SkyLantern {
  group: THREE.Group;
  glowMat: THREE.MeshBasicMaterial;
  baseX: number;
  baseZ: number;
  baseY: number;
  speed: number;
  driftPhase: number;
  rising: boolean;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  velY: number;
  life: number;
  maxLife: number;
  active: boolean;
}

interface StarburstParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: THREE.Color;
  life: number;
  maxLife: number;
}

export interface BuiltBirthdayFinale {
  root: THREE.Group;
  colliders: FinaleCollider[];
  interactiveObjects: THREE.Object3D[];
  museumDoorPos: [number, number, number];
  meadowCenterPos: [number, number, number];
  sampleGroundY: (x: number, z: number) => number;
  clampWalkable: (x: number, z: number) => { x: number; z: number };
  isInsideMuseum: (x: number, z: number) => boolean;
  getNearestExhibit: (x: number, z: number) => FinaleMuseumExhibit | null;
  setLightsOn: (on: boolean) => void;
  triggerSurprise: () => void;
  setGuestMode: (mode: FinaleGuestMode) => void;
  blowCandles: () => void;
  cutCake: () => void;
  startFireworks: () => void;
  resetFinale: () => void;
  tick: (
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    sunsetProgress: number
  ) => {
    skyColor: THREE.Color;
    fogColor: THREE.Color;
    hemiSky: THREE.Color;
    hemiGnd: THREE.Color;
    hemiInt: number;
    keyColor: THREE.Color;
    keyInt: number;
    exposure: number;
  };
  dispose: () => void;
}

function makeRoundedTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeBannerTexture(text: string): THREE.CanvasTexture {
  return makeRoundedTexture(1024, 224, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Scalloped cream & blush ribbon banner
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#fff3e6');
    grad.addColorStop(0.5, '#ffe6f0');
    grad.addColorStop(1, '#fff3e6');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(18, 22, w - 36, h - 44, 34);
    ctx.fill();

    ctx.lineWidth = 10;
    ctx.strokeStyle = '#f5b951';
    ctx.stroke();

    // Inner dashed gold trim
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#e36da1';
    ctx.beginPath();
    ctx.roundRect(34, 38, w - 68, h - 76, 22);
    ctx.stroke();
    ctx.restore();

    // Corner sparkles
    ctx.fillStyle = '#f5b951';
    ctx.font = 'bold 38px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦', 82, h / 2);
    ctx.fillText('✦', w - 82, h / 2);

    ctx.fillStyle = '#5a224d';
    ctx.font = 'bold 62px Georgia, serif';
    ctx.fillText(text, w / 2, h / 2 + 4, w - 210);
  });
}

function makeMemoryCardTexture(photo: FinaleMemoryPhoto): THREE.CanvasTexture {
  return makeRoundedTexture(256, 310, (ctx, w, h) => {
    ctx.fillStyle = '#fff9f2';
    ctx.fillRect(0, 0, w, h);

    // Photo inner square
    ctx.fillStyle = photo.tintHex;
    ctx.fillRect(18, 18, w - 36, 212);

    // Soft radial vignette sheen
    const rg = ctx.createRadialGradient(w / 2, 118, 14, w / 2, 118, 140);
    rg.addColorStop(0, 'rgba(255,255,255,0.42)');
    rg.addColorStop(1, 'rgba(60,25,55,0.18)');
    ctx.fillStyle = rg;
    ctx.fillRect(18, 18, w - 36, 212);

    ctx.font = '86px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(photo.emoji, w / 2, 124);

    ctx.fillStyle = '#472245';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(photo.title, w / 2, 258, w - 28);

    ctx.fillStyle = '#8b5e82';
    ctx.font = '15px sans-serif';
    ctx.fillText(photo.dateLabel, w / 2, 286, w - 28);
  });
}

function sampleNamePoints(name: string): THREE.Vector3[] {
  const text = (name || 'JEETU').trim().toUpperCase().slice(0, 12);
  const w = 180;
  const h = 44;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2, w - 10);

  const img = ctx.getImageData(0, 0, w, h).data;
  const pts: THREE.Vector3[] = [];
  const step = text.length > 7 ? 2 : 2;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const a = img[(y * w + x) * 4 + 3];
      if (a > 128) {
        const px = (x / w - 0.5) * 24;
        const py = (0.5 - y / h) * 6.2 + 14.5;
        const pz = -16.5 + (Math.random() - 0.5) * 0.6;
        pts.push(new THREE.Vector3(px, py, pz));
      }
    }
  }
  // Cap smoothly for fast mobile rendering while keeping crisp legibility
  const MAX_PTS = 220;
  if (pts.length > MAX_PTS) {
    const sampled: THREE.Vector3[] = [];
    const stride = pts.length / MAX_PTS;
    for (let i = 0; i < MAX_PTS; i++) {
      sampled.push(pts[Math.floor(i * stride)]);
    }
    return sampled;
  }
  return pts;
}

export function buildBirthdayFinaleScene(shadowTex: THREE.Texture): BuiltBirthdayFinale {
  const root = new THREE.Group();
  const colliders: FinaleCollider[] = [];
  const interactiveObjects: THREE.Object3D[] = [];
  const disposables: { dispose: () => void }[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- 1. SKY DOME (Golden Sunset -> Starry Night) ---
  const skyUniforms = {
    topColor: { value: new THREE.Color('#3b326e') },
    midColor: { value: new THREE.Color('#e08172') },
    bottomColor: { value: new THREE.Color('#ffd391') },
  };
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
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
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(bottomColor, midColor, smoothstep(-0.02, 0.24, h));
          col = mix(col, topColor, smoothstep(0.22, 0.72, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const skyGeo = track(new THREE.SphereGeometry(145, 28, 18));
  root.add(new THREE.Mesh(skyGeo, skyMat));

  // Sunset glow disc sinking on the horizon
  const sunMat = track(
    new THREE.MeshBasicMaterial({ color: '#ffd899', transparent: true, opacity: 0.92, fog: false })
  );
  const sunDisc = new THREE.Mesh(track(new THREE.CircleGeometry(6.5, 28)), sunMat);
  sunDisc.position.set(-14, 14, -95);
  root.add(sunDisc);

  // Crescent Moon fading in as night arrives
  const moonGroup = new THREE.Group();
  const moonMat = track(
    new THREE.MeshBasicMaterial({ color: '#fff7d9', transparent: true, opacity: 0.0, fog: false })
  );
  const moonDisc = new THREE.Mesh(track(new THREE.CircleGeometry(4.0, 24)), moonMat);
  const moonCutMat = track(
    new THREE.MeshBasicMaterial({ color: '#1a2042', transparent: true, opacity: 0.0, fog: false })
  );
  const moonCut = new THREE.Mesh(track(new THREE.CircleGeometry(3.5, 24)), moonCutMat);
  moonCut.position.set(1.4, 1.0, 0.15);
  moonGroup.add(moonDisc, moonCut);
  moonGroup.position.set(22, 34, -92);
  root.add(moonGroup);

  // Twinkling starfield (260 lightweight points)
  const STAR_COUNT = 260;
  const starPos = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82);
    const r = 112 + Math.random() * 18;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 4;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      color: '#fff9e6',
      size: 1.05,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      fog: false,
    })
  );
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);

  // --- 2. WIDE FLAT MEADOW, RIVER & ARCHED WOODEN BRIDGE ---
  const grassMat = track(new THREE.MeshStandardMaterial({ color: '#588c52', roughness: 0.96 }));
  const meadowMesh = new THREE.Mesh(track(new THREE.CircleGeometry(96, 56)), grassMat);
  meadowMesh.rotation.x = -Math.PI / 2;
  meadowMesh.receiveShadow = true;
  root.add(meadowMesh);

  // Soft circular sunlit lawn carpet beneath the celebration
  const innerLawnMat = track(new THREE.MeshStandardMaterial({ color: '#6ba35c', roughness: 0.94 }));
  const innerLawn = new THREE.Mesh(track(new THREE.CircleGeometry(15.2, 40)), innerLawnMat);
  innerLawn.rotation.x = -Math.PI / 2;
  innerLawn.position.y = 0.015;
  innerLawn.receiveShadow = true;
  root.add(innerLawn);

  // Subtle dirt/stone path from bridge through flower arch to cake plaza
  const pathMat = track(new THREE.MeshStandardMaterial({ color: '#e6d3b3', roughness: 0.92 }));
  const pathStrip = new THREE.Mesh(track(new THREE.PlaneGeometry(3.8, 13.0)), pathMat);
  pathStrip.rotation.x = -Math.PI / 2;
  pathStrip.position.set(0, 0.025, 8.2);
  pathStrip.receiveShadow = true;
  root.add(pathStrip);

  // Center round stone patio under the 3-tier cake
  const patioMat = track(new THREE.MeshStandardMaterial({ color: '#f2e4ce', roughness: 0.85 }));
  const patio = new THREE.Mesh(track(new THREE.CircleGeometry(3.6, 32)), patioMat);
  patio.rotation.x = -Math.PI / 2;
  patio.position.y = 0.03;
  patio.receiveShadow = true;
  root.add(patio);

  // Foreground flowing river separating approach bank from the celebration meadow
  const riverMat = track(
    new THREE.MeshStandardMaterial({
      color: '#3c9ab8',
      roughness: 0.22,
      metalness: 0.15,
      emissive: '#10354a',
      emissiveIntensity: 0.35,
    })
  );
  const riverMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(128, 7.2)), riverMat);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.position.set(0, 0.04, 18.8);
  root.add(riverMesh);

  // Shimmering animated water ripple streaks
  const rippleMat = track(
    new THREE.MeshBasicMaterial({ color: '#c4f2ff', transparent: true, opacity: 0.42 })
  );
  const ripples: THREE.Mesh[] = [];
  const rippleGeo = track(new THREE.PlaneGeometry(3.2, 0.24));
  for (let i = 0; i < 18; i++) {
    const rm = new THREE.Mesh(rippleGeo, rippleMat);
    rm.rotation.x = -Math.PI / 2;
    rm.position.set(-40 + (i * 80) / 18 + Math.random() * 2, 0.06, 16.5 + Math.random() * 4.6);
    root.add(rm);
    ripples.push(rm);
  }

  // Sandy river banks
  const bankMat = track(new THREE.MeshStandardMaterial({ color: '#d4be92', roughness: 0.95 }));
  for (const bz of [15.1, 22.5]) {
    const bank = new THREE.Mesh(track(new THREE.PlaneGeometry(128, 1.3)), bankMat);
    bank.rotation.x = -Math.PI / 2;
    bank.position.set(0, 0.03, bz);
    root.add(bank);
  }

  // Walkable arched wooden bridge over the river (z: 14.0 -> 23.6)
  const woodMat = track(new THREE.MeshStandardMaterial({ color: '#8a5d3b', roughness: 0.85 }));
  const plankMat = track(new THREE.MeshStandardMaterial({ color: '#a8764c', roughness: 0.82 }));
  const bridgeGroup = new THREE.Group();
  const bridgePlankGeo = track(new THREE.BoxGeometry(5.0, 0.22, 0.72));
  const sampleBridgeY = (z: number) => {
    const t = (z - 14.0) / 9.6;
    if (t <= 0 || t >= 1) return 0;
    return Math.sin(t * Math.PI) * 0.95;
  };
  for (let i = 0; i <= 14; i++) {
    const pz = 14.0 + (i / 14) * 9.6;
    const py = sampleBridgeY(pz);
    const plank = new THREE.Mesh(bridgePlankGeo, plankMat);
    plank.position.set(0, py + 0.02, pz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridgeGroup.add(plank);
  }
  const postGeo = track(new THREE.BoxGeometry(0.24, 1.25, 0.24));
  const bulbMatList: THREE.MeshBasicMaterial[] = [];
  const makeFairyBulbMat = (color: string) => {
    const m = track(new THREE.MeshBasicMaterial({ color }));
    bulbMatList.push(m);
    return m;
  };
  const bridgeBulbGeo = track(new THREE.SphereGeometry(0.14, 10, 8));
  for (const sx of [-2.35, 2.35]) {
    for (let i = 0; i <= 4; i++) {
      const pz = 14.2 + (i / 4) * 9.2;
      const py = sampleBridgeY(pz);
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(sx, py + 0.65, pz);
      bridgeGroup.add(post);
      if (i === 0 || i === 4) {
        const lantern = new THREE.Mesh(bridgeBulbGeo, makeFairyBulbMat('#ffe6a3'));
        lantern.position.set(sx, py + 1.38, pz);
        bridgeGroup.add(lantern);
      }
    }
    const railPts = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const z = 14.2 + t * 9.2;
      return new THREE.Vector3(sx, sampleBridgeY(z) + 1.15, z);
    });
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    bridgeGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(railCurve, 16, 0.08, 6, false)), woodMat));
  }
  root.add(bridgeGroup);

  // --- 3. PERIMETER TREES & FLOWER RING (kept well back for wide open sky!) ---
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.9 }));
  const leafMats = [
    track(new THREE.MeshStandardMaterial({ color: '#4f854d', roughness: 0.88 })),
    track(new THREE.MeshStandardMaterial({ color: '#629c57', roughness: 0.88 })),
    track(new THREE.MeshStandardMaterial({ color: '#7db06a', roughness: 0.88 })),
  ];
  const trunkGeo = track(new THREE.CylinderGeometry(0.32, 0.5, 3.2, 7));
  const crownGeo = track(new THREE.DodecahedronGeometry(2.15, 0));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const tx = Math.cos(a) * (24.5 + (i % 3) * 3.5);
    const tz = Math.sin(a) * (24.5 + (i % 3) * 3.5);
    // Keep foreground river entrance & bridge wide open + keep East Museum & walkway completely clear!
    if (tz > 11.5 && Math.abs(tx) < 9.5) continue;
    if (tz > 14 && tz < 23.5) continue;
    if (tx > 12.0 && tx < 42.0 && tz > -14.5 && tz < 11.5) continue;
    const tg = new THREE.Group();
    const tMesh = new THREE.Mesh(trunkGeo, trunkMat);
    tMesh.position.y = 1.6;
    const cMesh = new THREE.Mesh(crownGeo, leafMats[i % leafMats.length]);
    cMesh.position.y = 4.1 + (i % 2) * 0.5;
    cMesh.scale.set(1.0 + (i % 2) * 0.25, 1.15, 1.0);
    tg.add(tMesh, cMesh);
    tg.position.set(tx, 0, tz);
    root.add(tg);
  }

  // Cheerful scattered wildflowers around the meadow border
  const flowerColors = ['#ff85b3', '#ffd166', '#b89aff', '#fff5f7', '#ff9a62'];
  const flowerGeo = track(new THREE.OctahedronGeometry(0.22, 0));
  const flowerMats = flowerColors.map((c) => track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })));
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2 + (i % 3) * 0.04;
    const r = 13.8 + (i % 5) * 1.65;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    if (fz > 14.0 || (fz > 9 && Math.abs(fx) < 3.4)) continue;
    if (fx > 10.5 && fz > -5.5 && fz < 2.5) continue;
    const fm = new THREE.Mesh(flowerGeo, flowerMats[i % flowerMats.length]);
    fm.position.set(fx, 0.16, fz);
    fm.scale.y = 0.7;
    root.add(fm);
  }

  // --- 4. FLOWER ARCH ENTRANCE (z = 11.2) ---
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, 11.2);
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.0, 0, 0),
    new THREE.Vector3(-3.0, 2.8, 0),
    new THREE.Vector3(-2.1, 4.35, 0),
    new THREE.Vector3(0, 4.95, 0),
    new THREE.Vector3(2.1, 4.35, 0),
    new THREE.Vector3(3.0, 2.8, 0),
    new THREE.Vector3(3.0, 0, 0),
  ]);
  const archFrame = new THREE.Mesh(
    track(new THREE.TubeGeometry(archCurve, 28, 0.18, 8, false)),
    track(new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.6 }))
  );
  archGroup.add(archFrame);
  const archBloomGeo = track(new THREE.DodecahedronGeometry(0.32, 0));
  for (let i = 0; i <= 20; i++) {
    const p = archCurve.getPointAt(i / 20);
    const blossom = new THREE.Mesh(archBloomGeo, flowerMats[i % flowerMats.length]);
    blossom.position.set(p.x + (Math.random() - 0.5) * 0.25, p.y + (Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 0.35);
    archGroup.add(blossom);
    if (i % 2 === 1) {
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 8, 8)), makeFairyBulbMat('#ffe79c'));
      bulb.position.set(p.x, p.y - 0.22, p.z + 0.18);
      archGroup.add(bulb);
    }
  }
  root.add(archGroup);
  colliders.push({ x: -3.0, z: 11.2, radius: 0.45 }, { x: 3.0, z: 11.2, radius: 0.45 });

  // --- 5. FAIRY LIGHT POLES, BUNTING & STRINGS ---
  const poleMat = track(new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.85 }));
  const poleGeo = track(new THREE.CylinderGeometry(0.09, 0.12, 4.9, 6));
  const cordMat = track(new THREE.LineBasicMaterial({ color: '#3b2c35' }));
  const poleCoords: THREE.Vector3[] = [];
  const POLE_COUNT = 10;
  for (let i = 0; i < POLE_COUNT; i++) {
    const a = (i / POLE_COUNT) * Math.PI * 2 + Math.PI * 0.1;
    const px = Math.cos(a) * 14.5;
    const pz = Math.sin(a) * 13.5 - 0.5;
    if (pz > 10.2 && Math.abs(px) < 4.5) continue;
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(px, 2.45, pz);
    root.add(pole);
    poleCoords.push(new THREE.Vector3(px, 4.65, pz));
  }

  const buntingColors = ['#ff7b9c', '#ffd166', '#9b87f5', '#6fd6ff', '#8ae6a4'];
  const buntingMats = buntingColors.map((c) => track(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })));
  const flagGeo = track(new THREE.ConeGeometry(0.26, 0.5, 3));
  const stringBulbGeo = track(new THREE.SphereGeometry(0.11, 7, 6));

  const addFairySpan = (a: THREE.Vector3, b: THREE.Vector3, sag: number, withBunting: boolean) => {
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const pts = curve.getPoints(16);
    const lineGeo = track(new THREE.BufferGeometry().setFromPoints(pts));
    root.add(new THREE.Line(lineGeo, cordMat));
    for (let i = 1; i < 10; i++) {
      const p = curve.getPointAt(i / 10);
      const bulb = new THREE.Mesh(stringBulbGeo, makeFairyBulbMat(i % 2 === 0 ? '#ffe599' : '#ffc8dd'));
      bulb.position.copy(p);
      root.add(bulb);
      if (withBunting && i % 2 === 1) {
        const flag = new THREE.Mesh(flagGeo, buntingMats[i % buntingMats.length]);
        flag.position.set(p.x, p.y - 0.28, p.z);
        flag.rotation.x = Math.PI;
        root.add(flag);
      }
    }
  };

  for (let i = 0; i < poleCoords.length; i++) {
    const next = poleCoords[(i + 1) % poleCoords.length];
    addFairySpan(poleCoords[i], next, 0.95, true);
  }
  // Overhead crisscross fairy canopy strings across the meadow
  if (poleCoords.length >= 6) {
    addFairySpan(poleCoords[0], poleCoords[Math.floor(poleCoords.length / 2)], 1.35, false);
    addFairySpan(poleCoords[2], poleCoords[Math.floor(poleCoords.length * 0.72)], 1.25, false);
  }

  // Warm fairy celebration point lights (dim until Surprise lights switch on!)
  const fairyLights: THREE.PointLight[] = [];
  const flCoords: [number, number, number, string][] = [
    [0, 5.2, 0.5, '#ffda99'],
    [-8.5, 4.2, 2.0, '#ffc4d6'],
    [8.5, 4.2, 2.0, '#ffdf99'],
    [0, 4.6, 10.2, '#ffd6a5'],
  ];
  for (const [lx, ly, lz, lcol] of flCoords) {
    const pl = new THREE.PointLight(lcol, 0.0, 26, 1.5);
    pl.position.set(lx, ly, lz);
    root.add(pl);
    fairyLights.push(pl);
  }

  // --- 6. "HAPPY BIRTHDAY [NAME]" BANNER ---
  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(0, 0, -9.2);
  const bPostGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 7));
  for (const bx of [-5.8, 5.8]) {
    const bp = new THREE.Mesh(bPostGeo, poleMat);
    bp.position.set(bx, 3.1, 0);
    bannerGroup.add(bp);
    const finial = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.24, 10, 8)),
      makeFairyBulbMat('#ffd166')
    );
    finial.position.set(bx, 6.3, 0);
    bannerGroup.add(finial);
  }
  const bannerTex = track(makeBannerTexture(formatFinaleText(BIRTHDAY_FINALE_CONFIG.bannerText)));
  const bannerMat = track(
    new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide })
  );
  const bannerPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(11.4, 2.5)), bannerMat);
  bannerPlane.position.set(0, 4.85, 0);
  bannerGroup.add(bannerPlane);
  root.add(bannerGroup);

  // --- 7. BALLOON BUNCHES ---
  const balloonGroups: { group: THREE.Group; phase: number; baseY: number }[] = [];
  const balloonGeo = track(new THREE.SphereGeometry(0.46, 12, 10));
  const balloonCols = ['#ff7aa2', '#ffd166', '#b89aff', '#7fdfff', '#ff9a62'];
  const balloonSpots: [number, number][] = [
    [-4.3, 10.6],
    [4.3, 10.6],
    [-6.6, -5.8],
    [6.6, -5.8],
  ];
  balloonSpots.forEach(([bx, bz], sIdx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2;
      const topX = Math.cos(ang) * 0.48;
      const topZ = Math.sin(ang) * 0.48;
      const topY = 2.6 + (k % 3) * 0.35;
      const bm = track(
        new THREE.MeshStandardMaterial({ color: balloonCols[(k + sIdx) % balloonCols.length], roughness: 0.32, metalness: 0.08 })
      );
      const b = new THREE.Mesh(balloonGeo, bm);
      b.position.set(topX, topY, topZ);
      b.scale.y = 1.15;
      bg.add(b);
      const strGeo = track(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0.2, 0),
          new THREE.Vector3(topX, topY - 0.4, topZ),
        ])
      );
      bg.add(new THREE.Line(strGeo, cordMat));
    }
    root.add(bg);
    balloonGroups.push({ group: bg, phase: sIdx * 1.4, baseY: 0 });
  });

  // --- 8. GIFT PILE (Interactive -> Photo Album!) ---
  const giftsGroup = new THREE.Group();
  giftsGroup.position.set(-6.8, 0, -2.5);
  giftsGroup.userData = { finaleInteract: 'gifts' };
  const giftSpecs: [number, number, number, number, number, number, string, string][] = [
    [0, 0.45, 0, 1.35, 0.9, 1.25, '#e05780', '#ffd166'],
    [-0.95, 0.35, 0.4, 0.85, 0.7, 0.85, '#6ec5e9', '#fff3e6'],
    [0.9, 0.38, 0.32, 0.9, 0.76, 0.9, '#b88aff', '#ffd166'],
    [0.05, 1.12, -0.05, 0.82, 0.56, 0.82, '#ffd166', '#e05780'],
  ];
  for (const [gx, gy, gz, w, h, d, boxCol, ribCol] of giftSpecs) {
    const bm = track(new THREE.MeshStandardMaterial({ color: boxCol, roughness: 0.45 }));
    const rm = track(new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.35, metalness: 0.2 }));
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), bm);
    box.position.set(gx, gy, gz);
    box.userData = { finaleInteract: 'gifts' };
    box.castShadow = true;
    const rib1 = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.14)), rm);
    rib1.position.set(gx, gy, gz);
    const rib2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, h + 0.04, d + 0.04)), rm);
    rib2.position.set(gx, gy, gz);
    const bow = new THREE.Mesh(track(new THREE.TorusGeometry(0.16, 0.05, 6, 12)), rm);
    bow.position.set(gx, gy + h / 2 + 0.1, gz);
    giftsGroup.add(box, rib1, rib2, bow);
  }
  const giftRingMat = track(
    new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  const giftRing = new THREE.Mesh(track(new THREE.RingGeometry(1.45, 1.78, 28)), giftRingMat);
  giftRing.rotation.x = -Math.PI / 2;
  giftRing.position.y = 0.045;
  giftsGroup.add(giftRing);
  root.add(giftsGroup);
  interactiveObjects.push(giftsGroup);
  colliders.push({ x: -6.8, z: -2.5, radius: 1.3 });

  // --- 9. PHOTO WALL WITH MEMORIES (Interactive -> Photo Album!) ---
  const wallGroup = new THREE.Group();
  wallGroup.position.set(7.8, 0, -5.2);
  wallGroup.rotation.y = -0.45;
  wallGroup.userData = { finaleInteract: 'gifts' };
  const frameMat = track(new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.8 }));
  const backing = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.6, 3.3, 0.18)),
    track(new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.9 }))
  );
  backing.position.set(0, 2.35, 0);
  backing.userData = { finaleInteract: 'gifts' };
  wallGroup.add(backing);
  for (const fx of [-2.65, 2.65]) {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 4.15, 0.28)), frameMat);
    leg.position.set(fx, 2.05, 0);
    wallGroup.add(leg);
  }
  const cardGeo = track(new THREE.PlaneGeometry(1.38, 1.66));
  const loader = new THREE.TextureLoader();
  BIRTHDAY_FINALE_CONFIG.memoryPhotos.slice(0, 6).forEach((photo, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cardTex = track(makeMemoryCardTexture(photo));
    const cardMat = track(new THREE.MeshBasicMaterial({ map: cardTex }));
    if (photo.photoUrl && photo.photoUrl.trim().length > 0) {
      loader.load(photo.photoUrl, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        cardMat.map = loaded;
        cardMat.needsUpdate = true;
      });
    }
    const card = new THREE.Mesh(cardGeo, cardMat);
    card.position.set(-1.68 + col * 1.68, row === 0 ? 3.12 : 1.52, 0.12);
    card.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.05;
    card.userData = { finaleInteract: 'gifts' };
    wallGroup.add(card);
  });
  for (let i = 0; i < 6; i++) {
    const bulb = new THREE.Mesh(stringBulbGeo, makeFairyBulbMat('#ffe79c'));
    bulb.position.set(-2.2 + i * 0.88, 4.02, 0.18);
    wallGroup.add(bulb);
  }
  root.add(wallGroup);
  interactiveObjects.push(wallGroup);
  colliders.push({ x: 7.8, z: -5.2, radius: 1.9 });

  // --- 9B. WALK-IN MEMORY MUSEUM PAVILION (beside celebration at x = +28, z = -1.5) ---
  const museumCenterX = 28.0;
  const museumCenterZ = -1.5;
  const museumGroup = new THREE.Group();
  root.add(museumGroup);

  // Connecting golden-lit stone walkway from celebration meadow -> museum entrance
  const walkwayMat = track(new THREE.MeshStandardMaterial({ color: '#ede0cc', roughness: 0.84 }));
  const walkway = new THREE.Mesh(track(new THREE.PlaneGeometry(16.0, 4.4)), walkwayMat);
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(11.4, 0.032, museumCenterZ);
  walkway.receiveShadow = true;
  museumGroup.add(walkway);

  // Warm brass walkway garden bollards guiding the eye toward the Museum
  const bollardPostGeo = track(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8));
  const bollardGlobeGeo = track(new THREE.SphereGeometry(0.14, 10, 8));
  const brassMat = track(new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.35, metalness: 0.6 }));
  for (const bx of [11.2, 14.8, 18.2]) {
    for (const bz of [museumCenterZ - 2.45, museumCenterZ + 2.45]) {
      const bp = new THREE.Mesh(bollardPostGeo, brassMat);
      bp.position.set(bx, 0.45, bz);
      const bg = new THREE.Mesh(bollardGlobeGeo, track(new THREE.MeshBasicMaterial({ color: '#ffeab5' })));
      bg.position.set(bx, 0.96, bz);
      museumGroup.add(bp, bg);
    }
  }

  // Polished cream-marble museum floor & gilded border trim
  const marbleFloorMat = track(
    new THREE.MeshStandardMaterial({ color: '#f7efe6', roughness: 0.24, metalness: 0.12 })
  );
  const museumFloor = new THREE.Mesh(track(new THREE.BoxGeometry(18.6, 0.14, 18.4)), marbleFloorMat);
  museumFloor.position.set(museumCenterX, 0.04, museumCenterZ);
  museumFloor.receiveShadow = true;
  museumGroup.add(museumFloor);

  // Subtle gilded inlay carpet strip down the gallery aisle
  const carpetMat = track(
    new THREE.MeshStandardMaterial({ color: '#4d2b57', roughness: 0.72, metalness: 0.08 })
  );
  const aisleCarpet = new THREE.Mesh(track(new THREE.PlaneGeometry(14.5, 3.6)), carpetMat);
  aisleCarpet.rotation.x = -Math.PI / 2;
  aisleCarpet.position.set(museumCenterX - 0.8, 0.125, museumCenterZ);
  museumGroup.add(aisleCarpet);

  // Grand arched entrance doorway facing the birthday meadow (-X)
  const marbleMat = track(new THREE.MeshStandardMaterial({ color: '#f5ece4', roughness: 0.52, metalness: 0.06 }));
  const colGeo = track(new THREE.CylinderGeometry(0.4, 0.46, 6.2, 12));
  const capGeo = track(new THREE.BoxGeometry(1.12, 0.36, 1.12));
  const plinthGeo = track(new THREE.BoxGeometry(1.18, 0.42, 1.18));

  const placeColumn = (cx: number, cz: number, withCollider = true) => {
    const col = new THREE.Mesh(colGeo, marbleMat);
    col.position.set(cx, 3.2, cz);
    col.castShadow = true;
    const cap = new THREE.Mesh(capGeo, brassMat);
    cap.position.set(cx, 6.32, cz);
    const pl = new THREE.Mesh(plinthGeo, brassMat);
    pl.position.set(cx, 0.28, cz);
    museumGroup.add(col, cap, pl);
    if (withCollider) colliders.push({ x: cx, z: cz, radius: 0.56 });
  };

  // Perimeter colonnade (wide open doorway on -X side: z = -1.5 ± 3.3m)
  placeColumn(19.2, museumCenterZ - 3.6);
  placeColumn(19.2, museumCenterZ + 3.6);
  placeColumn(19.2, museumCenterZ - 8.2);
  placeColumn(19.2, museumCenterZ + 8.2);
  placeColumn(25.2, museumCenterZ - 8.2);
  placeColumn(25.2, museumCenterZ + 8.2);
  placeColumn(31.2, museumCenterZ - 8.2);
  placeColumn(31.2, museumCenterZ + 8.2);
  placeColumn(36.8, museumCenterZ - 8.2);
  placeColumn(36.8, museumCenterZ + 8.2);
  placeColumn(36.8, museumCenterZ - 3.2);
  placeColumn(36.8, museumCenterZ + 3.2);

  // Elegant translucent skylight glass crown + warm brass ring ribs overhead
  const roofBeamMat = track(new THREE.MeshStandardMaterial({ color: '#e6d7cb', roughness: 0.48 }));
  const eaveN = new THREE.Mesh(track(new THREE.BoxGeometry(18.6, 0.48, 0.9)), roofBeamMat);
  eaveN.position.set(museumCenterX, 6.62, museumCenterZ - 8.2);
  const eaveS = new THREE.Mesh(track(new THREE.BoxGeometry(18.6, 0.48, 0.9)), roofBeamMat);
  eaveS.position.set(museumCenterX, 6.62, museumCenterZ + 8.2);
  const eaveE = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.48, 17.4)), roofBeamMat);
  eaveE.position.set(36.8, 6.62, museumCenterZ);
  const eaveW = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.48, 17.4)), roofBeamMat);
  eaveW.position.set(19.2, 6.62, museumCenterZ);
  museumGroup.add(eaveN, eaveS, eaveE, eaveW);

  // Delicate low perimeter dado walls on North, South, and East (leaving West entrance wide open!)
  const lowWallMat = track(new THREE.MeshStandardMaterial({ color: '#efe3d8', roughness: 0.65 }));
  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 4.6, 16.4)), lowWallMat);
  backWall.position.set(36.9, 2.35, museumCenterZ);
  museumGroup.add(backWall);

  // Soft velvet gallery drapery band along back wall
  const drape = new THREE.Mesh(
    track(new THREE.PlaneGeometry(15.2, 3.4)),
    track(new THREE.MeshStandardMaterial({ color: '#42254c', roughness: 0.85, side: THREE.DoubleSide }))
  );
  drape.rotation.y = -Math.PI / 2;
  drape.position.set(36.64, 2.45, museumCenterZ);
  museumGroup.add(drape);

  // Open skylight arched beams overhead for dramatic starry-sky view inside museum!
  for (const bx of [22.2, 28.0, 33.8]) {
    const beamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 6.6, museumCenterZ - 8.2),
      new THREE.Vector3(bx, 8.25, museumCenterZ),
      new THREE.Vector3(bx, 6.6, museumCenterZ + 8.2),
    ]);
    museumGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(beamCurve, 18, 0.14, 7, false)), brassMat));
  }

  // Hanging central warm crystal chandelier orb inside the rotunda
  const chand = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.62, 1)),
    track(new THREE.MeshBasicMaterial({ color: '#fff0c4', transparent: true, opacity: 0.92 }))
  );
  chand.position.set(museumCenterX, 6.2, museumCenterZ);
  museumGroup.add(chand);
  const museumLight1 = new THREE.PointLight('#ffe2ad', 5.2, 26, 1.4);
  museumLight1.position.set(museumCenterX - 1.5, 5.4, museumCenterZ);
  const museumLight2 = new THREE.PointLight('#ffd8e8', 4.0, 24, 1.4);
  museumLight2.position.set(museumCenterX + 5.0, 5.0, museumCenterZ);
  museumGroup.add(museumLight1, museumLight2);

  // Grand illuminated "MEMORY MUSEUM" entrance sign above the archway
  const signTex = track(
    makeRoundedTexture(768, 176, (ctx, w, h) => {
      ctx.fillStyle = '#331d42';
      ctx.beginPath();
      ctx.roundRect(10, 12, w - 20, h - 24, 24);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#f5b951';
      ctx.stroke();
      ctx.fillStyle = '#ffeab5';
      ctx.font = 'bold 52px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MEMORY MUSEUM', w / 2, h / 2 - 6);
      ctx.fillStyle = '#ffb8d6';
      ctx.font = '24px sans-serif';
      ctx.fillText('✦  Enter for floating portraits & music  ✦', w / 2, h / 2 + 40);
    })
  );
  const signMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(6.8, 1.56)),
    track(new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }))
  );
  signMesh.rotation.y = -Math.PI / 2;
  signMesh.position.set(18.72, 7.25, museumCenterZ);
  museumGroup.add(signMesh);

  // --- 9C. 6 GORGEOUS 3D FLOATING PORTRAITS INSIDE THE MUSEUM ---
  interface FloatingPortraitRig {
    exhibit: FinaleMuseumExhibit;
    group: THREE.Group;
    frameGroup: THREE.Group;
    ringMat: THREE.MeshBasicMaterial;
    baseX: number;
    baseY: number;
    baseZ: number;
    baseYaw: number;
    phase: number;
  }

  const exhibitRigs: FloatingPortraitRig[] = [];
  const exhibitPlacements: [number, number, number][] = [
    [24.2, museumCenterZ - 5.6, 0.25],   // North-West facing inward-SE
    [24.2, museumCenterZ + 5.6, Math.PI - 0.25], // South-West facing inward-NE
    [29.5, museumCenterZ - 5.9, -0.15],  // North-East facing inward-SW
    [29.5, museumCenterZ + 5.9, Math.PI + 0.15], // South-East facing inward-NW
    [33.8, museumCenterZ - 2.9, -Math.PI * 0.5 + 0.22], // Back-North centerpiece
    [33.8, museumCenterZ + 2.9, -Math.PI * 0.5 - 0.22], // Back-South centerpiece
  ];

  const exFloorRingGeo = track(new THREE.RingGeometry(1.05, 1.32, 28));
  const exPlaqueGeo = track(new THREE.PlaneGeometry(2.35, 0.56));
  const exPhotoGeo = track(new THREE.PlaneGeometry(2.15, 2.86));
  const exBackGeo = track(new THREE.BoxGeometry(2.44, 3.16, 0.16));

  BIRTHDAY_FINALE_CONFIG.museumExhibits.slice(0, 6).forEach((ex, idx) => {
    const [exX, exZ, exYaw] = exhibitPlacements[idx] ?? [28, museumCenterZ, 0];
    const exGroup = new THREE.Group();
    exGroup.position.set(exX, 0, exZ);
    exGroup.rotation.y = exYaw;
    exGroup.userData = { finaleInteract: 'exhibit', exhibitId: ex.id };

    // Glowing floor spotlight plinth beneath each floating frame
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: ex.frameAccentHex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      })
    );
    const floorRing = new THREE.Mesh(exFloorRingGeo, ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.135;
    exGroup.add(floorRing);

    // Floating gilded 3D portrait frame
    const frameGroup = new THREE.Group();
    frameGroup.position.set(0, 2.65, 0);
    frameGroup.userData = { finaleInteract: 'exhibit', exhibitId: ex.id };

    const frameMat = track(
      new THREE.MeshStandardMaterial({
        color: ex.frameAccentHex,
        roughness: 0.28,
        metalness: 0.65,
      })
    );
    const backBox = new THREE.Mesh(exBackGeo, frameMat);
    backBox.userData = { finaleInteract: 'exhibit', exhibitId: ex.id };
    frameGroup.add(backBox);

    // Real Pinterest-aesthetic photo texture (bundled locally => zero CORS issues!)
    const photoMat = track(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    if (ex.photoUrl) {
      loader.load(ex.photoUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        photoMat.map = tex;
        photoMat.needsUpdate = true;
      });
    }
    const frontPhoto = new THREE.Mesh(exPhotoGeo, photoMat);
    frontPhoto.position.z = 0.095;
    frontPhoto.userData = { finaleInteract: 'exhibit', exhibitId: ex.id };
    const backPhoto = new THREE.Mesh(exPhotoGeo, photoMat);
    backPhoto.rotation.y = Math.PI;
    backPhoto.position.z = -0.095;
    backPhoto.userData = { finaleInteract: 'exhibit', exhibitId: ex.id };
    frameGroup.add(frontPhoto, backPhoto);

    // Crisp floating title + musical track plaque beneath the portrait
    const plaqueTex = track(
      makeRoundedTexture(512, 122, (ctx, w, h) => {
        ctx.fillStyle = 'rgba(42, 23, 56, 0.92)';
        ctx.beginPath();
        ctx.roundRect(6, 6, w - 12, h - 12, 20);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = ex.frameAccentHex;
        ctx.stroke();
        ctx.fillStyle = '#fff5e6';
        ctx.font = 'bold 34px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ex.title, w / 2, 46, w - 36);
        ctx.fillStyle = '#ffd166';
        ctx.font = '24px sans-serif';
        ctx.fillText(`♪  ${ex.musicTitle}`, w / 2, 88, w - 36);
      })
    );
    const plaqueMat = track(new THREE.MeshBasicMaterial({ map: plaqueTex, transparent: true, side: THREE.DoubleSide }));
    const plaque = new THREE.Mesh(exPlaqueGeo, plaqueMat);
    plaque.position.set(0, -1.98, 0.08);
    plaque.userData = { finaleInteract: 'exhibit', exhibitId: ex.id };
    frameGroup.add(plaque);

    exGroup.add(frameGroup);
    museumGroup.add(exGroup);
    interactiveObjects.push(exGroup);

    exhibitRigs.push({
      exhibit: ex,
      group: exGroup,
      frameGroup,
      ringMat,
      baseX: exX,
      baseY: 2.65,
      baseZ: exZ,
      baseYaw: exYaw,
      phase: idx * 1.15,
    });
  });

  // --- 10. TWO FOOD TABLES ---
  const clothMat = track(new THREE.MeshStandardMaterial({ color: '#fff5ee', roughness: 0.78 }));
  const foodColors = ['#ff8fab', '#ffd166', '#b89aff', '#9effbe', '#ff9a62'];
  const cupGeo = track(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 8));
  const tablePositions: [number, number][] = [
    [-9.5, 2.2],
    [9.5, 2.2],
  ];
  tablePositions.forEach(([tx, tz], tIdx) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.rotation.y = tIdx === 0 ? 0.35 : -0.35;
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.96, 1.5)), clothMat);
    top.position.y = 0.48;
    top.castShadow = true;
    tg.add(top);
    // Decorative cupcakes / plates / drink jar
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        cupGeo,
        track(new THREE.MeshStandardMaterial({ color: foodColors[(i + tIdx) % foodColors.length], roughness: 0.5 }))
      );
      m.position.set(-1.1 + (i % 3) * 0.65, 1.08, i < 3 ? -0.3 : 0.28);
      tg.add(m);
    }
    const jar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.26, 0.26, 0.62, 10)),
      track(new THREE.MeshStandardMaterial({ color: '#ffd97d', roughness: 0.2, transparent: true, opacity: 0.85 }))
    );
    jar.position.set(1.1, 1.27, 0);
    tg.add(jar);
    root.add(tg);
    colliders.push({ x: tx, z: tz, radius: 1.5 });
  });

  // --- 11. CENTER DECORATED TABLE + 3-TIER BIRTHDAY CAKE + CANDLES ---
  const cakeGroup = new THREE.Group();
  cakeGroup.position.set(0, 0, 0);
  const tableCloth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.65, 1.85, 1.05, 24)),
    track(new THREE.MeshStandardMaterial({ color: '#fff3f8', roughness: 0.72 }))
  );
  tableCloth.position.y = 0.525;
  tableCloth.castShadow = true;
  tableCloth.receiveShadow = true;
  cakeGroup.add(tableCloth);

  const goldTrim = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.66, 0.055, 8, 32)),
    track(new THREE.MeshStandardMaterial({ color: '#f5b951', roughness: 0.35, metalness: 0.45 }))
  );
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = 1.02;
  cakeGroup.add(goldTrim);

  // Cake pedestal stand
  const standMat = track(new THREE.MeshStandardMaterial({ color: '#f5d27a', roughness: 0.32, metalness: 0.4 }));
  const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(1.16, 1.05, 0.14, 24)), standMat);
  stand.position.y = 1.12;
  cakeGroup.add(stand);

  // 3-tier cake
  const tier1Mat = track(new THREE.MeshStandardMaterial({ color: '#ffe6ee', roughness: 0.55 }));
  const tier2Mat = track(new THREE.MeshStandardMaterial({ color: '#fff7f0', roughness: 0.55 }));
  const tier3Mat = track(new THREE.MeshStandardMaterial({ color: '#f8c8dc', roughness: 0.52 }));
  const frostingMat = track(new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.42 }));

  const tier1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.98, 1.02, 0.62, 24)), tier1Mat);
  tier1.position.y = 1.5;
  const tier2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.7, 0.73, 0.52, 24)), tier2Mat);
  tier2.position.y = 2.06;
  const tier3 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.48, 0.44, 22)), tier3Mat);
  tier3.position.y = 2.54;
  cakeGroup.add(tier1, tier2, tier3);

  // Decorative frosting trim rings
  for (const [rr, yy] of [
    [0.99, 1.22],
    [0.71, 1.82],
    [0.47, 2.33],
  ]) {
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(rr, 0.045, 7, 24)), frostingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = yy;
    cakeGroup.add(ring);
  }

  // Sliding celebratory cake slice wedge (slides outward on cutCake!)
  const sliceGeo = track(new THREE.CylinderGeometry(0.96, 0.99, 0.6, 10, 1, false, -0.32, 0.64));
  const cakeSlice = new THREE.Mesh(
    sliceGeo,
    track(new THREE.MeshStandardMaterial({ color: '#ff9ebd', roughness: 0.5 }))
  );
  cakeSlice.position.set(0, 1.5, 0);
  cakeSlice.rotation.y = Math.PI * 0.5;
  cakeGroup.add(cakeSlice);

  // 8 Candles with flickering emissive flames
  const candleBodyGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 6));
  const candleBodyMat = track(new THREE.MeshStandardMaterial({ color: '#fff3e6', roughness: 0.45 }));
  const flameGeo = track(new THREE.ConeGeometry(0.055, 0.16, 7));
  const flameMat = track(new THREE.MeshBasicMaterial({ color: '#ffd966' }));
  const flames: THREE.Mesh[] = [];
  const candlePositions: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cx = Math.cos(a) * 0.28;
    const cz = Math.sin(a) * 0.28;
    const cMesh = new THREE.Mesh(candleBodyGeo, candleBodyMat);
    cMesh.position.set(cx, 2.93, cz);
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(cx, 3.16, cz);
    cakeGroup.add(cMesh, flame);
    flames.push(flame);
    candlePositions.push(new THREE.Vector3(cx, 3.22, cz));
  }
  const cakeGlow = new THREE.PointLight('#ffca78', 1.4, 9, 1.8);
  cakeGlow.position.set(0, 3.35, 0);
  cakeGroup.add(cakeGlow);
  root.add(cakeGroup);
  colliders.push({ x: 0, z: 0, radius: 1.95 });

  // Candle smoke puffs pool (triggered when blowing candles out)
  const smokePool: SmokePuff[] = [];
  const smokeGeo = track(new THREE.SphereGeometry(0.11, 6, 5));
  const smokeMat = track(new THREE.MeshBasicMaterial({ color: '#ece6f2', transparent: true, opacity: 0.55 }));
  for (let i = 0; i < 12; i++) {
    const sm = new THREE.Mesh(smokeGeo, smokeMat);
    sm.visible = false;
    root.add(sm);
    smokePool.push({ mesh: sm, velY: 0.8, life: 0, maxLife: 1.1, active: false });
  }

  // --- 12. FAMILY & FRIENDS SEMICIRCLE AROUND THE CAKE ---
  const guests: GuestRig[] = [];
  const guestCount = BIRTHDAY_FINALE_CONFIG.guests.length;
  const bodyGeo = track(new THREE.CylinderGeometry(0.28, 0.36, 0.92, 10));
  const headGeo = track(new THREE.SphereGeometry(0.26, 12, 10));
  const hairGeo = track(new THREE.SphereGeometry(0.275, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const hatGeo = track(new THREE.ConeGeometry(0.19, 0.44, 10));
  const pomGeo = track(new THREE.SphereGeometry(0.055, 6, 6));
  const armGeo = track(new THREE.CapsuleGeometry(0.08, 0.44, 4, 6));
  const legGeo = track(new THREE.CylinderGeometry(0.09, 0.085, 0.54, 7));
  const legMat = track(new THREE.MeshStandardMaterial({ color: '#3b3247', roughness: 0.85 }));
  const eyeGeo = track(new THREE.SphereGeometry(0.028, 6, 5));
  const eyeMat = track(new THREE.MeshBasicMaterial({ color: '#1e1624' }));
  const ringGeo = track(new THREE.RingGeometry(0.56, 0.72, 22));
  const guestRingMat = track(
    new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );

  BIRTHDAY_FINALE_CONFIG.guests.forEach((cfg, idx) => {
    // Semicircle arc behind & flanking the cake so entrance stays wide open
    const frac = guestCount > 1 ? idx / (guestCount - 1) : 0.5;
    const angle = Math.PI + (frac - 0.5) * Math.PI * 1.12;
    const r = 5.45;
    const gx = Math.sin(angle) * r;
    const gz = Math.cos(angle) * r;

    const gRoot = new THREE.Group();
    gRoot.position.set(gx, 0, gz);
    gRoot.userData = { finaleInteract: 'guest', guestId: cfg.id };

    const shadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.1, 1.1)),
      track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.42, depthWrite: false }))
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    gRoot.add(shadow);

    const ring = new THREE.Mesh(ringGeo, guestRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    gRoot.add(ring);

    const bodyGroup = new THREE.Group();
    const outfitMat = track(new THREE.MeshStandardMaterial({ color: cfg.outfitColor, roughness: 0.65 }));
    const accentMat = track(new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.5 }));
    const skinMat = track(new THREE.MeshStandardMaterial({ color: cfg.skinTone, roughness: 0.7 }));
    const hairMat = track(new THREE.MeshStandardMaterial({ color: cfg.hairColor, roughness: 0.8 }));
    const hatMat = track(new THREE.MeshStandardMaterial({ color: cfg.hatColor, roughness: 0.5 }));

    const lLeg = new THREE.Mesh(legGeo, legMat);
    lLeg.position.set(-0.14, 0.27, 0);
    const rLeg = new THREE.Mesh(legGeo, legMat);
    rLeg.position.set(0.14, 0.27, 0);
    bodyGroup.add(lLeg, rLeg);

    const torso = new THREE.Mesh(bodyGeo, outfitMat);
    torso.position.y = 0.96;
    torso.castShadow = true;
    torso.userData = { finaleInteract: 'guest', guestId: cfg.id };
    const sash = new THREE.Mesh(track(new THREE.TorusGeometry(0.28, 0.048, 6, 14)), accentMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 1.32;
    bodyGroup.add(torso, sash);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.36, 1.32, 0);
    const lArmMesh = new THREE.Mesh(armGeo, outfitMat);
    lArmMesh.position.y = -0.22;
    leftArm.add(lArmMesh);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.36, 1.32, 0);
    const rArmMesh = new THREE.Mesh(armGeo, outfitMat);
    rArmMesh.position.y = -0.22;
    rightArm.add(rArmMesh);
    bodyGroup.add(leftArm, rightArm);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.66, 0);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.userData = { finaleInteract: 'guest', guestId: cfg.id };
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.y = 0.04;
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.085, 0.03, 0.235);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.085, 0.03, 0.235);
    const hat = new THREE.Mesh(hatGeo, hatMat);
    hat.position.set(0, 0.36, -0.02);
    hat.rotation.z = 0.08;
    const pom = new THREE.Mesh(pomGeo, accentMat);
    pom.position.set(0.02, 0.58, -0.02);
    headGroup.add(headMesh, hair, eyeL, eyeR, hat, pom);
    bodyGroup.add(headGroup);

    gRoot.add(bodyGroup);
    root.add(gRoot);
    interactiveObjects.push(gRoot);
    colliders.push({ x: gx, z: gz, radius: 0.58 });
    guests.push({
      config: cfg,
      group: gRoot,
      body: bodyGroup,
      leftArm,
      rightArm,
      head: headGroup,
      ring,
      baseX: gx,
      baseZ: gz,
      phaseOffset: idx * 0.9,
    });
  });

  // --- 13. FLOATING SKY LANTERNS (16 glowing paper lanterns) ---
  const lanterns: SkyLantern[] = [];
  const lanternBodyGeo = track(new THREE.CylinderGeometry(0.28, 0.2, 0.52, 8));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 9.5 + (i % 3) * 4.2;
    const lx = Math.cos(a) * r;
    const lz = Math.sin(a) * r - 3.5;
    const ly = 3.2 + (i % 4) * 1.1;
    const lg = new THREE.Group();
    const glowMat = track(
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffd07d' : '#ffad94', transparent: true, opacity: 0.25 })
    );
    const body = new THREE.Mesh(lanternBodyGeo, glowMat);
    lg.add(body);
    lg.position.set(lx, ly, lz);
    root.add(lg);
    lanterns.push({
      group: lg,
      glowMat,
      baseX: lx,
      baseZ: lz,
      baseY: ly,
      speed: 0.55 + Math.random() * 0.6,
      driftPhase: Math.random() * Math.PI * 2,
      rising: false,
    });
  }

  // --- 14. POOLED CONFETTI (140 lightweight quads) ---
  const confettiPool: ConfettiPiece[] = [];
  const confGeo = track(new THREE.PlaneGeometry(0.22, 0.14));
  const confMats = ['#ff7aa2', '#ffd166', '#9b87f5', '#7fdfff', '#9effbe'].map((c) =>
    track(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }))
  );
  for (let i = 0; i < 140; i++) {
    const cm = new THREE.Mesh(confGeo, confMats[i % confMats.length]);
    cm.visible = false;
    root.add(cm);
    confettiPool.push({
      mesh: cm,
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      life: 0,
      maxLife: 2.2,
      active: false,
    });
  }

  const burstConfetti = (ox: number, oy: number, oz: number, count: number, spread = 8.5) => {
    let spawned = 0;
    for (const c of confettiPool) {
      if (spawned >= count) break;
      if (c.active) continue;
      c.active = true;
      c.life = 0;
      c.maxLife = 2.0 + Math.random() * 1.4;
      c.mesh.visible = true;
      c.mesh.position.set(ox + (Math.random() - 0.5) * 2.5, oy, oz + (Math.random() - 0.5) * 2.0);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * spread;
      c.vel.set(Math.cos(a) * spd, 4.5 + Math.random() * 5.8, Math.sin(a) * spd);
      c.rotVel.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      spawned++;
    }
  };

  // --- 15. NAME-SPELLING & STARBURST FIREWORKS ---
  const namePts = sampleNamePoints(BIRTHDAY_FINALE_CONFIG.recipientName);
  const nameFwPos = new Float32Array(namePts.length * 3);
  const nameFwCol = new Float32Array(namePts.length * 3);
  const namePalette = [new THREE.Color('#ffd166'), new THREE.Color('#ff85b3'), new THREE.Color('#b89aff'), new THREE.Color('#fff2cc')];
  for (let i = 0; i < namePts.length; i++) {
    nameFwPos[i * 3] = namePts[i].x;
    nameFwPos[i * 3 + 1] = namePts[i].y;
    nameFwPos[i * 3 + 2] = namePts[i].z;
    const c = namePalette[i % namePalette.length];
    nameFwCol[i * 3] = c.r;
    nameFwCol[i * 3 + 1] = c.g;
    nameFwCol[i * 3 + 2] = c.b;
  }
  const nameFwGeo = track(new THREE.BufferGeometry());
  nameFwGeo.setAttribute('position', new THREE.BufferAttribute(nameFwPos, 3));
  nameFwGeo.setAttribute('color', new THREE.BufferAttribute(nameFwCol, 3));
  const nameFwMat = track(
    new THREE.PointsMaterial({
      size: 0.72,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const nameFireworks = new THREE.Points(nameFwGeo, nameFwMat);
  root.add(nameFireworks);

  // Side starburst fireworks pool
  const BURST_MAX = 140;
  const burstParticles: StarburstParticle[] = [];
  const burstPosArr = new Float32Array(BURST_MAX * 3);
  const burstColArr = new Float32Array(BURST_MAX * 3);
  const burstGeo = track(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPosArr, 3));
  burstGeo.setAttribute('color', new THREE.BufferAttribute(burstColArr, 3));
  const burstMat = track(
    new THREE.PointsMaterial({
      size: 0.65,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  root.add(burstPoints);

  const launchStarburst = (cx: number, cy: number, cz: number, colorHex: string) => {
    const baseCol = new THREE.Color(colorHex);
    for (let i = 0; i < 34; i++) {
      if (burstParticles.length >= BURST_MAX) burstParticles.shift();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 2.8 + Math.random() * 5.2;
      burstParticles.push({
        x: cx,
        y: cy,
        z: cz,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 1.4,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        color: baseCol,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.7,
      });
    }
  };

  // --- STATE FLAGS ---
  let lightsOn = false;
  let guestMode: FinaleGuestMode = 'waiting';
  let candlesLit = true;
  let cakeCut = false;
  let sliceSlide = 0;
  let fireworksActive = false;
  let fwTimer = 0;
  let surpriseTimer = 0;
  let lightsBlend = 0;

  // Color scratch objects for sunset -> starry night interpolation
  const skyTopDay = new THREE.Color('#473575');
  const skyTopNight = new THREE.Color('#0c122e');
  const skyMidDay = new THREE.Color('#e68270');
  const skyMidNight = new THREE.Color('#1d2754');
  const skyBotDay = new THREE.Color('#ffd38c');
  const skyBotNight = new THREE.Color('#2d2c59');
  const fogDay = new THREE.Color('#d49381');
  const fogNight = new THREE.Color('#192145');
  const hemiSkyDay = new THREE.Color('#f7bda6');
  const hemiSkyNight = new THREE.Color('#4c60a3');
  const hemiGndDay = new THREE.Color('#5a514d');
  const hemiGndNight = new THREE.Color('#20263a');
  const keyDay = new THREE.Color('#ffb578');
  const keyNight = new THREE.Color('#b6ccff');

  const outLighting = {
    skyColor: new THREE.Color('#d49381'),
    fogColor: new THREE.Color('#d49381'),
    hemiSky: new THREE.Color('#f7bda6'),
    hemiGnd: new THREE.Color('#5a514d'),
    hemiInt: 0.42,
    keyColor: new THREE.Color('#ffb578'),
    keyInt: 1.15,
    exposure: 0.82,
  };

  const applyLightsImmediate = (on: boolean) => {
    lightsOn = on;
    for (const m of bulbMatList) {
      m.color.set(on ? '#ffebad' : '#4a3f4a');
    }
    bannerMat.color.set(on ? '#ffffff' : '#635361');
    giftRingMat.opacity = on ? 0.48 : 0.0;
    guestRingMat.opacity = on ? 0.36 : 0.0;
  };
  applyLightsImmediate(false);

  const isInsideMuseumFn = (x: number, z: number) =>
    x >= 18.8 && x <= 37.2 && z >= museumCenterZ - 8.8 && z <= museumCenterZ + 8.8;

  return {
    root,
    colliders,
    interactiveObjects,
    museumDoorPos: [19.8, 0, museumCenterZ],
    meadowCenterPos: [0, 0, 3.2],
    sampleGroundY: (x: number, z: number) => {
      if (Math.abs(x) <= 2.6 && z >= 13.8 && z <= 23.8) return sampleBridgeY(z);
      if (isInsideMuseumFn(x, z)) return 0.11;
      return 0;
    },
    clampWalkable: (x: number, z: number) => {
      // 1. River bridge approach
      if (z > 14.0) {
        return {
          x: THREE.MathUtils.clamp(x, -2.05, 2.05),
          z: THREE.MathUtils.clamp(z, 14.0, 23.2),
        };
      }
      // 2. Inside the Memory Museum hall
      if (x >= 19.0) {
        return {
          x: THREE.MathUtils.clamp(x, 19.0, 35.8),
          z: THREE.MathUtils.clamp(z, museumCenterZ - 7.4, museumCenterZ + 7.4),
        };
      }
      // 3. Connecting golden walkway between meadow & museum
      if (x > 10.0 && z >= museumCenterZ - 2.25 && z <= museumCenterZ + 2.25) {
        return {
          x: THREE.MathUtils.clamp(x, 10.0, 19.2),
          z: THREE.MathUtils.clamp(z, museumCenterZ - 2.1, museumCenterZ + 2.1),
        };
      }
      // 4. Wide open birthday celebration meadow
      const r = Math.hypot(x, z);
      if (r > 18.2) {
        return { x: (x / r) * 18.2, z: (z / r) * 18.2 };
      }
      return { x, z };
    },
    isInsideMuseum: isInsideMuseumFn,
    getNearestExhibit: (x: number, z: number) => {
      if (!isInsideMuseumFn(x, z)) return null;
      let best: FinaleMuseumExhibit | null = null;
      let bestDist = 4.9;
      for (const rig of exhibitRigs) {
        const d = Math.hypot(x - rig.baseX, z - rig.baseZ);
        if (d < bestDist) {
          bestDist = d;
          best = rig.exhibit;
        }
      }
      return best;
    },
    setLightsOn: (on: boolean) => applyLightsImmediate(on),
    triggerSurprise: () => {
      applyLightsImmediate(true);
      guestMode = 'surprise';
      surpriseTimer = 2.6;
      burstConfetti(0, 3.6, 5.5, 65, 9.5);
      burstConfetti(0, 3.8, 0.2, 55, 8.5);
    },
    setGuestMode: (mode: FinaleGuestMode) => {
      guestMode = mode;
    },
    blowCandles: () => {
      if (!candlesLit) return;
      candlesLit = false;
      flames.forEach((f) => (f.visible = false));
      cakeGlow.intensity = 0.0;
      smokePool.forEach((sp, i) => {
        const src = candlePositions[i % candlePositions.length];
        sp.active = true;
        sp.life = 0;
        sp.mesh.visible = true;
        sp.mesh.position.set(src.x, src.y, src.z);
        sp.velY = 0.65 + Math.random() * 0.45;
      });
    },
    cutCake: () => {
      cakeCut = true;
      burstConfetti(0, 2.8, 0, 80, 9.5);
    },
    startFireworks: () => {
      fireworksActive = true;
      fwTimer = 0;
      lanterns.forEach((l) => {
        l.rising = true;
        l.glowMat.opacity = 0.92;
      });
      launchStarburst(-11, 13.5, -14, '#ff85b3');
      launchStarburst(11, 14.5, -14, '#ffd166');
    },
    resetFinale: () => {
      applyLightsImmediate(false);
      guestMode = 'waiting';
      candlesLit = true;
      cakeCut = false;
      sliceSlide = 0;
      cakeSlice.position.set(0, 1.5, 0);
      flames.forEach((f) => (f.visible = true));
      cakeGlow.intensity = 1.4;
      fireworksActive = false;
      fwTimer = 0;
      nameFwMat.opacity = 0;
      burstParticles.length = 0;
      lightsBlend = 0;
      confettiPool.forEach((c) => {
        c.active = false;
        c.mesh.visible = false;
      });
      lanterns.forEach((l) => {
        l.rising = false;
        l.glowMat.opacity = 0.25;
        l.group.position.set(l.baseX, l.baseY, l.baseZ);
      });
    },
    tick: (dt: number, time: number, playerPos: THREE.Vector3, sunsetProgress: number) => {
      const p = THREE.MathUtils.clamp(sunsetProgress, 0, 1);

      // Update sunset -> starry night sky dome
      skyUniforms.topColor.value.copy(skyTopDay).lerp(skyTopNight, p);
      skyUniforms.midColor.value.copy(skyMidDay).lerp(skyMidNight, p);
      skyUniforms.bottomColor.value.copy(skyBotDay).lerp(skyBotNight, p);

      sunDisc.position.y = THREE.MathUtils.lerp(13.5, -12, p);
      sunMat.opacity = THREE.MathUtils.clamp(1 - p * 1.45, 0, 0.92);

      const moonAlpha = THREE.MathUtils.clamp((p - 0.35) / 0.55, 0, 1);
      moonMat.opacity = moonAlpha;
      moonCutMat.opacity = moonAlpha;
      moonGroup.position.y = THREE.MathUtils.lerp(22, 34, moonAlpha);

      starMat.opacity = THREE.MathUtils.clamp(0.08 + p * 0.9 + Math.sin(time * 2.2) * 0.06, 0, 1);

      // Water ripples gently drift downstream
      for (const rm of ripples) {
        rm.position.x += dt * 1.85;
        if (rm.position.x > 46) rm.position.x = -46;
      }

      // Gently bobbing balloon bunches
      for (const b of balloonGroups) {
        b.group.position.y = b.baseY + Math.sin(time * 1.6 + b.phase) * 0.14;
      }

      // Smoothly floating 3D portraits & reactive floor spotlights in the Memory Museum
      for (const rig of exhibitRigs) {
        rig.frameGroup.position.y = rig.baseY + Math.sin(time * 1.45 + rig.phase) * 0.18;
        rig.frameGroup.rotation.y = Math.sin(time * 0.72 + rig.phase) * 0.08;
        rig.frameGroup.rotation.z = Math.cos(time * 0.9 + rig.phase) * 0.018;
        const d = Math.hypot(playerPos.x - rig.baseX, playerPos.z - rig.baseZ);
        const targetOp = d < 4.9 ? 0.92 : 0.36;
        rig.ringMat.opacity = THREE.MathUtils.lerp(rig.ringMat.opacity, targetOp, 1 - Math.exp(-6 * dt));
      }
      chand.rotation.y = time * 0.45;

      // Smoothly ramp fairy lights ON when arrival surprise triggers
      lightsBlend = THREE.MathUtils.lerp(lightsBlend, lightsOn ? 1 : 0, 1 - Math.exp(-5.0 * dt));
      fairyLights.forEach((pl, idx) => {
        const flicker = lightsOn ? 0.94 + Math.sin(time * 4.2 + idx * 1.7) * 0.06 : 1;
        pl.intensity = lightsBlend * 4.6 * flicker;
      });

      // Flicker candle flames
      if (candlesLit) {
        flames.forEach((f, i) => {
          const s = 0.88 + Math.sin(time * 11 + i * 2.1) * 0.14;
          f.scale.set(1, s, 1);
        });
        cakeGlow.intensity = 1.25 + Math.sin(time * 7.5) * 0.18;
      }

      // Smoothly slide cut cake slice outward
      if (cakeCut && sliceSlide < 0.72) {
        sliceSlide = Math.min(0.72, sliceSlide + dt * 0.95);
        cakeSlice.position.set(sliceSlide, 1.5, 0);
      }

      // Rising candle smoke puffs
      for (const sp of smokePool) {
        if (!sp.active) continue;
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sp.active = false;
          sp.mesh.visible = false;
          continue;
        }
        sp.mesh.position.y += sp.velY * dt;
        sp.mesh.position.x += Math.sin(time * 3 + sp.life * 4) * dt * 0.2;
        const sc = 0.7 + sp.life * 1.3;
        sp.mesh.scale.setScalar(sc);
      }

      // Animate guests: turn to face player + waiting / surprise / clapping / dancing
      if (surpriseTimer > 0) surpriseTimer -= dt;
      for (const g of guests) {
        const targetYaw = Math.atan2(playerPos.x - g.baseX, playerPos.z - g.baseZ);
        let diff = targetYaw - g.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        g.group.rotation.y += diff * (1 - Math.exp(-6.5 * dt));

        if (guestMode === 'waiting') {
          g.body.position.y = Math.sin(time * 1.5 + g.phaseOffset) * 0.025;
          g.leftArm.rotation.set(0, 0, 0.12);
          g.rightArm.rotation.set(0, 0, -0.12);
        } else if (guestMode === 'surprise') {
          const hop = Math.abs(Math.sin(time * 6.5 + g.phaseOffset)) * 0.34;
          g.body.position.y = hop;
          g.leftArm.rotation.set(0, 0, 2.55 + Math.sin(time * 11 + g.phaseOffset) * 0.28);
          g.rightArm.rotation.set(0, 0, -2.55 - Math.sin(time * 11 + g.phaseOffset) * 0.28);
        } else if (guestMode === 'clapping') {
          g.body.position.y = Math.abs(Math.sin(time * 4.2 + g.phaseOffset)) * 0.08;
          const clap = Math.sin(time * 12.5) * 0.24;
          g.leftArm.rotation.set(-1.15, 0.45 + clap, 0.35);
          g.rightArm.rotation.set(-1.15, -0.45 - clap, -0.35);
        } else {
          // Joyful dancing!
          g.body.position.y = Math.abs(Math.sin(time * 5.2 + g.phaseOffset)) * 0.22;
          g.body.rotation.z = Math.sin(time * 2.6 + g.phaseOffset) * 0.11;
          g.leftArm.rotation.set(0, 0, 1.9 + Math.sin(time * 5.2 + g.phaseOffset) * 0.65);
          g.rightArm.rotation.set(0, 0, -1.9 + Math.sin(time * 5.2 + g.phaseOffset) * 0.65);
        }
        g.ring.rotation.z = time * 0.6;
      }

      // Floating sky lanterns rising slowly into the starry sky
      for (const l of lanterns) {
        if (l.rising) {
          l.group.position.y += l.speed * dt;
          l.group.position.x = l.baseX + Math.sin(time * 0.6 + l.driftPhase) * 1.4;
          if (l.group.position.y > 32) {
            l.group.position.y = 4.2;
          }
        } else {
          l.group.position.y = l.baseY + Math.sin(time * 1.1 + l.driftPhase) * 0.18;
        }
      }

      // Update confetti quads
      for (const c of confettiPool) {
        if (!c.active) continue;
        c.life += dt;
        if (c.life >= c.maxLife || c.mesh.position.y < -0.5) {
          c.active = false;
          c.mesh.visible = false;
          continue;
        }
        c.vel.y -= 5.8 * dt;
        c.vel.x *= 1 - 0.8 * dt;
        c.vel.z *= 1 - 0.8 * dt;
        c.mesh.position.addScaledVector(c.vel, dt);
        c.mesh.rotation.x += c.rotVel.x * dt;
        c.mesh.rotation.y += c.rotVel.y * dt;
        c.mesh.rotation.z += c.rotVel.z * dt;
      }

      // Update name-spelling & starburst fireworks
      if (fireworksActive) {
        fwTimer += dt;
        const pulse = 0.72 + Math.sin(time * 5.5) * 0.25;
        nameFwMat.opacity = Math.min(1, fwTimer * 0.85) * pulse;
        if (Math.random() < dt * 1.15) {
          const cols = ['#ff85b3', '#ffd166', '#9b87f5', '#7fdfff', '#9effbe'];
          launchStarburst(
            (Math.random() - 0.5) * 28,
            11 + Math.random() * 10,
            -15 - Math.random() * 6,
            cols[Math.floor(Math.random() * cols.length)]
          );
        }
      }

      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const bp = burstParticles[i];
        bp.life += dt;
        if (bp.life >= bp.maxLife) {
          burstParticles.splice(i, 1);
          continue;
        }
        bp.vy -= 3.2 * dt;
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;
        bp.z += bp.vz * dt;
      }
      for (let i = 0; i < BURST_MAX; i++) {
        if (i < burstParticles.length) {
          const bp = burstParticles[i];
          burstPosArr[i * 3] = bp.x;
          burstPosArr[i * 3 + 1] = bp.y;
          burstPosArr[i * 3 + 2] = bp.z;
          const fade = 1 - bp.life / bp.maxLife;
          burstColArr[i * 3] = bp.color.r * fade;
          burstColArr[i * 3 + 1] = bp.color.g * fade;
          burstColArr[i * 3 + 2] = bp.color.b * fade;
        } else {
          burstPosArr[i * 3] = 0;
          burstPosArr[i * 3 + 1] = -999;
          burstPosArr[i * 3 + 2] = 0;
        }
      }
      (burstGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (burstGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;

      // Return smooth ambient lighting targets matching the sky
      const darkQuietDim = lightsOn ? 1.0 : 0.48;
      outLighting.skyColor.copy(skyBotDay).lerp(skyBotNight, p);
      outLighting.fogColor.copy(fogDay).lerp(fogNight, p);
      outLighting.hemiSky.copy(hemiSkyDay).lerp(hemiSkyNight, p);
      outLighting.hemiGnd.copy(hemiGndDay).lerp(hemiGndNight, p);
      outLighting.hemiInt = THREE.MathUtils.lerp(0.46, 0.32, p) * (lightsOn ? 1.0 : 0.65);
      outLighting.keyColor.copy(keyDay).lerp(keyNight, p);
      outLighting.keyInt = THREE.MathUtils.lerp(1.22, 0.56, p) * darkQuietDim;
      outLighting.exposure = THREE.MathUtils.lerp(0.84, 0.88, p);
      return outLighting;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
