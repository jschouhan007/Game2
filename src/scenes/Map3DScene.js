import * as THREE from 'three';

// Recognizable geographic outline of India [lon, lat] ordered counter-clockwise
const INDIA_OUTLINE_LON_LAT = [
  // J&K / Ladakh crown
  [74.2, 36.8], [75.8, 37.05], [77.6, 35.65], [79.1, 34.85], [79.95, 33.4],
  // Himachal / Uttarakhand
  [78.8, 31.8], [80.85, 30.25], [80.2, 28.9],
  // Nepal south border -> Sikkim -> Bhutan -> Arunachal Pradesh
  [82.8, 27.6], [85.2, 26.8], [88.0, 26.4], [88.1, 27.95], [88.85, 27.95],
  [89.5, 26.8], [91.6, 26.9], [92.1, 27.8], [94.8, 29.35], [97.35, 28.1],
  // Eastern NE arm (Nagaland, Manipur, Mizoram, Tripura)
  [96.2, 26.6], [95.0, 24.8], [94.3, 23.6], [93.1, 22.0], [92.5, 22.8],
  [91.8, 24.2], [90.2, 25.1], [89.1, 25.6],
  // West Bengal / Sundarbans
  [89.1, 22.2], [88.4, 21.6],
  // Odisha / Andhra / Tamil Nadu east coast
  [86.9, 20.8], [85.2, 19.3], [83.3, 17.7], [82.2, 16.5], [80.9, 15.8],
  [80.2, 13.8], [80.3, 12.2], [79.8, 10.6], [79.2, 9.2], [77.55, 8.05],
  // Kerala / Karnataka / Goa / Konkan west coast
  [76.4, 9.4], [75.8, 11.2], [74.9, 12.9], [74.1, 14.9], [73.4, 16.9],
  [72.8, 19.0], [72.7, 20.8], [72.5, 21.7],
  // Gujarat (Gulf of Khambhat -> Kathiawar -> Kutch)
  [71.6, 21.0], [69.9, 20.8], [68.85, 22.2], [70.2, 22.9], [68.18, 23.6],
  // Rajasthan desert border -> Punjab -> J&K
  [69.8, 25.1], [70.6, 26.8], [71.8, 28.0], [73.4, 29.9], [74.6, 31.6],
  [74.2, 33.4], [73.5, 34.8], [74.0, 35.9],
];

const SRI_LANKA_LON_LAT = [
  [80.1, 9.8], [81.2, 8.9], [81.8, 7.2], [80.6, 5.95], [79.7, 7.1], [79.8, 8.7],
];

const LON_CENTER = 82.0;
const LAT_CENTER = 22.2;
const SCALE = 0.9;

export function geoToWorld(lon, lat) {
  return {
    x: (lon - LON_CENTER) * SCALE,
    z: (LAT_CENTER - lat) * SCALE,
  };
}

function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegmentSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = 0;
  if (l2 > 0) t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2;
}

function minEdgeDist(lon, lat, poly) {
  let minSq = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = distToSegmentSq(lon, lat, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
    if (d < minSq) minSq = d;
  }
  return Math.sqrt(minSq);
}

// Multi-octave ridged fBM for hyper-realistic mountain chains, gullies & foothills
function fbmRidge(x, y) {
  const n1 = 1 - Math.abs(Math.sin(x * 0.95 + y * 0.62) * Math.cos(y * 1.1 - x * 0.45));
  const n2 = 1 - Math.abs(Math.sin(x * 2.1 - y * 1.75) * Math.cos(x * 1.4 + y * 1.9));
  const n3 = Math.abs(Math.sin(x * 4.4 + y * 3.8));
  const n4 = Math.abs(Math.cos(x * 8.2 - y * 6.9));
  return n1 * 0.5 + n2 * 0.28 + n3 * 0.14 + n4 * 0.08;
}

export function getIndiaElevation(lon, lat) {
  let h = 0.26;
  const r = fbmRidge(lon * 0.72, lat * 0.72);

  // Himalayas, Karakoram & Ladakh (dramatic sharp alpine peaks)
  const himLat = 30.6 - (lon - 75.0) * 0.14;
  if (lat > himLat - 3.0) {
    const t = Math.max(0, Math.min(1, (lat - (himLat - 3.0)) / 5.4));
    h += Math.pow(t, 1.3) * (2.2 + r * 2.65);
  }
  // Arunachal / Purvanchal hills
  if (lon > 89.8 && lat > 22.8) {
    const ne = Math.min(1, (lon - 89.8) / 5.2) * Math.min(1, (lat - 22.4) / 4.2);
    h += ne * (0.75 + r * 1.05);
  }
  // Western Ghats escarpment (Sahyadri spine)
  if (lat > 8.4 && lat < 21.2) {
    const wgLon = 73.65 + (21.2 - lat) * 0.255;
    const d = Math.abs(lon - wgLon);
    if (d < 1.9) h += Math.pow(1 - d / 1.9, 1.2) * (0.85 + r * 0.62);
  }
  // Deccan Plateau elevated tableland
  if (lat > 11.2 && lat < 21.4 && lon > 74.0 && lon < 81.2) {
    const dEdge = Math.min(lon - 74.0, 81.2 - lon, lat - 11.2, 21.4 - lat);
    h += Math.min(1, dEdge / 1.5) * 0.56;
  }
  // Vindhya & Satpura central ridges across MP
  if (lon > 73.4 && lon < 83.2 && lat > 20.5 && lat < 23.9) {
    const sat = Math.exp(-(((lat - 22.05) / 1.15) ** 2));
    h += sat * (0.36 + r * 0.44);
  }
  // Aravalli hills (Rajasthan diagonal)
  const aravalliLon = 72.4 + (lat - 23.8) * 0.56;
  if (lat > 23.4 && lat < 29.0 && Math.abs(lon - aravalliLon) < 1.25) {
    h += (1 - Math.abs(lon - aravalliLon) / 1.25) * (0.42 + r * 0.38);
  }
  // Eastern Ghats
  if (lat > 11.8 && lat < 19.6) {
    const egLon = 79.35 + (lat - 11.8) * 0.66;
    const d = Math.abs(lon - egLon);
    if (d < 1.45) h += (1 - d / 1.45) * (0.34 + r * 0.24);
  }
  // Thar Desert subtle rolling sand dunes
  if (lon < 73.8 && lat > 24.4 && lat < 29.5) {
    h += 0.1 + Math.abs(Math.sin(lon * 3.8 + lat * 2.2)) * 0.12;
  }
  h += r * 0.08;
  return h;
}

function getBiomeColor(lon, lat, elev, slopeFactor = 0) {
  const c = new THREE.Color();
  // Glacial snow-caps above treeline
  if (elev > 2.9) {
    c.setHex(0xeef3f7);
    if (slopeFactor > 0.45) c.lerp(new THREE.Color(0x6e7378), 0.38); // exposed rock cliff strata
    return c;
  }
  // Alpine granite/slate rock band
  if (elev > 2.05) {
    c.setHex(0x887f75).lerp(new THREE.Color(0xdce5ec), (elev - 2.05) / 0.85);
    return c;
  }
  // Thar Desert sand dunes
  if (lon < 73.8 && lat > 24.2 && lat < 29.6) {
    c.setHex(0xcfb17a).lerp(new THREE.Color(0xb8935c), Math.min(1, slopeFactor * 1.4));
    return c;
  }
  // Tropical lush Western Ghats, Kerala & Northeast
  if ((lon < 76.6 && lat < 17.5) || (lon > 89.2 && lat > 23.0)) {
    c.setHex(0x3a6437).lerp(new THREE.Color(0x527d43), 0.35);
    if (slopeFactor > 0.3) c.lerp(new THREE.Color(0x284729), 0.35);
    return c;
  }
  // Fertile Punjab & Indo-Gangetic Plains
  if (lat > 24.8 && lat < 31.8 && lon > 73.5 && lon < 89.0) {
    c.setHex(0x597e43).lerp(new THREE.Color(0x70914e), (fbmRidge(lon * 2.0, lat * 2.0) - 0.3) * 0.6);
    return c;
  }
  // Central MP Malwa/Nimar plateau
  if (lat >= 20.5 && lat <= 24.8 && lon >= 73.5 && lon <= 83.5) {
    c.setHex(0x7c8a4f).lerp(new THREE.Color(0xa68f5f), Math.max(0, (elev - 0.52) * 0.9));
    return c;
  }
  // Deccan Plateau
  if (lat >= 11.6 && lat < 20.8) {
    c.setHex(0x948957).lerp(new THREE.Color(0x5f7844), Math.max(0, (0.9 - elev) * 0.6));
    return c;
  }
  return c.setHex(0x567645);
}

/**
 * Hyper-Realistic Cloudless 3D India Tabletop Relief Map:
 * - Zero clouds obscuring any city!
 * - High-resolution terrain with slope-shaded snow peaks, rock strata, dunes, rivers
 * - Bathymetric coastal shelf gradient (turquoise shelf -> deep Arabian Sea / Bay of Bengal)
 * - Fine brass latitude/longitude graticule engraved on the sea
 * - Sculpted museum-grade enamel-and-brass architectural location markers + mini landmarks
 * - Full free OrbitControls (hover, drag rotate, pan, pinch-zoom)
 */
export class Map3DScene {
  constructor(storyConfig, textures) {
    this.config = storyConfig;
    this.textures = textures;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x13202e);
    this.scene.fog = new THREE.FogExp2(0x13202e, 0.0085);

    this.cityMarkers = new Map();
    this.pickMeshes = [];
    this.routeCurves = [];
    this.travelState = null;
    this.hoveredCityId = null;
    this._projVec = new THREE.Vector3();

    this._buildLighting();
    this._buildBathymetryAndPlinth();
    this._buildIndiaTerrain();
    this._buildSriLanka();
    this._buildMajorRivers();
    this._buildCityPinsAndRoutes();
    this._buildHologramJaiuu();
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0xf4f8fc, 0x3b483d, 0.92);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff0d4, 2.55);
    key.position.set(22, 30, 18);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 90;
    key.shadow.camera.left = -24;
    key.shadow.camera.right = 24;
    key.shadow.camera.top = 24;
    key.shadow.camera.bottom = -24;
    key.shadow.bias = -0.00035;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x9bc4e8, 0.72);
    fill.position.set(-20, 16, -18);
    this.scene.add(fill);
  }

  _buildBathymetryAndPlinth() {
    // Museum-grade bevelled walnut plinth
    const walnut = new THREE.MeshStandardMaterial({ color: 0x2c1c12, roughness: 0.62, metalness: 0.06 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(38, 1.8, 36), walnut);
    base.position.y = -1.1;
    base.receiveShadow = true;
    this.scene.add(base);

    // Inner chamfered brushed-brass bezel rim
    const brass = new THREE.MeshStandardMaterial({ color: 0xc29944, roughness: 0.28, metalness: 0.86 });
    [
      [0, -0.18, 17.55, 35.5, 0.42, 0.46],
      [0, -0.18, -17.55, 35.5, 0.42, 0.46],
      [17.55, -0.18, 0, 0.46, 0.42, 35.5],
      [-17.55, -0.18, 0, 0.46, 0.42, 35.5],
    ].forEach(([x, y, z, w, h, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brass);
      m.position.set(x, y, z);
      this.scene.add(m);
    });

    // Procedural bathymetric ocean canvas (shallow turquoise continental shelf around India!)
    const oceanCanvas = document.createElement('canvas');
    oceanCanvas.width = 1024;
    oceanCanvas.height = 1024;
    const ctx = oceanCanvas.getContext('2d');
    const bgGrad = ctx.createRadialGradient(512, 512, 120, 512, 512, 680);
    bgGrad.addColorStop(0, '#2a6f92');
    bgGrad.addColorStop(0.55, '#19496b');
    bgGrad.addColorStop(1, '#102d45');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Paint subtle shallow turquoise shelf halos following India's outline
    ctx.save();
    ctx.beginPath();
    INDIA_OUTLINE_LON_LAT.forEach(([lon, lat], idx) => {
      const w = geoToWorld(lon, lat);
      const u = ((w.x + 17.5) / 35.0) * 1024;
      const v = ((w.z + 17.5) / 35.0) * 1024;
      if (idx === 0) ctx.moveTo(u, v);
      else ctx.lineTo(u, v);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(72, 168, 194, 0.24)';
    ctx.lineWidth = 52;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(118, 200, 214, 0.28)';
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.restore();

    // Subtle engraved lat/lon cartographic gridlines
    ctx.strokeStyle = 'rgba(218, 205, 170, 0.12)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 10; i++) {
      const p = (i / 10) * 1024;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(1024, p);
      ctx.stroke();
    }

    const oceanTex = new THREE.CanvasTexture(oceanCanvas);
    oceanTex.colorSpace = THREE.SRGBColorSpace;
    oceanTex.anisotropy = 8;

    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(35, 35),
      new THREE.MeshPhysicalMaterial({
        map: oceanTex,
        roughness: 0.18,
        metalness: 0.1,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
      })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = 0.02;
    ocean.receiveShadow = true;
    this.scene.add(ocean);

    // Ornate brass Compass Rose in Arabian Sea
    const compass = new THREE.Group();
    compass.position.set(-12.2, 0.09, 10.6);
    const outer = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.66, 36), brass);
    outer.rotation.x = -Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.05, 36), brass);
    inner.rotation.x = -Math.PI / 2;
    compass.add(outer, inner);
    for (let i = 0; i < 8; i++) {
      const len = i % 2 === 0 ? 1.38 : 0.85;
      const ptr = new THREE.Mesh(
        new THREE.ConeGeometry(i % 2 === 0 ? 0.2 : 0.12, len, 4),
        i === 0 ? new THREE.MeshStandardMaterial({ color: 0x9e2228, roughness: 0.42 }) : brass
      );
      ptr.rotation.x = -Math.PI / 2;
      ptr.rotation.z = (i * Math.PI) / 4;
      ptr.position.set(Math.sin((i * Math.PI) / 4) * (len * 0.46), 0.05, -Math.cos((i * Math.PI) / 4) * (len * 0.46));
      compass.add(ptr);
    }
    this.scene.add(compass);
  }

  _buildIndiaTerrain() {
    const lonMin = 67.8;
    const lonMax = 97.6;
    const latMin = 7.6;
    const latMax = 37.3;
    const nx = 148;
    const ny = 158;
    const dLon = (lonMax - lonMin) / nx;
    const dLat = (latMax - latMin) / ny;

    const inside = new Uint8Array((nx + 1) * (ny + 1));
    const heights = new Float32Array((nx + 1) * (ny + 1));
    const idx = (i, j) => j * (nx + 1) + i;

    for (let j = 0; j <= ny; j++) {
      const lat = latMin + j * dLat;
      for (let i = 0; i <= nx; i++) {
        const lon = lonMin + i * dLon;
        const k = idx(i, j);
        const isIn = pointInPolygon(lon, lat, INDIA_OUTLINE_LON_LAT);
        inside[k] = isIn ? 1 : 0;
        if (isIn) {
          const edgeD = minEdgeDist(lon, lat, INDIA_OUTLINE_LON_LAT);
          const taper = Math.min(1, edgeD / 0.5);
          heights[k] = 0.08 + getIndiaElevation(lon, lat) * (0.4 + 0.6 * taper);
        }
      }
    }

    const positions = [];
    const colors = [];
    const edgeColor = new THREE.Color(0x8e7c66);

    const pushTri = (a, b, c) => {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      colors.push(a.col.r, a.col.g, a.col.b, b.col.r, b.col.g, b.col.b, c.col.r, c.col.g, c.col.b);
    };

    const pt = (i, j) => {
      const lon = lonMin + i * dLon;
      const lat = latMin + j * dLat;
      const w = geoToWorld(lon, lat);
      const y = heights[idx(i, j)];
      // Estimate local slope magnitude for realistic exposed-rock / valley AO tinting
      const hL = i > 0 ? heights[idx(i - 1, j)] : y;
      const hR = i < nx ? heights[idx(i + 1, j)] : y;
      const hD = j > 0 ? heights[idx(i, j - 1)] : y;
      const hU = j < ny ? heights[idx(i, j + 1)] : y;
      const slope = Math.hypot(hR - hL, hU - hD) * 4.5;
      return { x: w.x, y, z: w.z, col: getBiomeColor(lon, lat, y, slope) };
    };

    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        if (inside[idx(i, j)] && inside[idx(i + 1, j)] && inside[idx(i + 1, j + 1)] && inside[idx(i, j + 1)]) {
          const p00 = pt(i, j);
          const p10 = pt(i + 1, j);
          const p01 = pt(i, j + 1);
          const p11 = pt(i + 1, j + 1);
          pushTri(p00, p10, p11);
          pushTri(p00, p11, p01);
        }
      }
    }

    // Solid sculpted coastal cliff extrusion down to sea level
    const skirtPts = INDIA_OUTLINE_LON_LAT.map(([lon, lat]) => {
      const w = geoToWorld(lon, lat);
      const h = 0.08 + getIndiaElevation(lon, lat) * 0.4;
      return { x: w.x, y: h, z: w.z, col: edgeColor };
    });
    for (let k = 0; k < skirtPts.length; k++) {
      const a = skirtPts[k];
      const b = skirtPts[(k + 1) % skirtPts.length];
      pushTri(a, { x: a.x, y: 0, z: a.z, col: edgeColor }, { x: b.x, y: 0, z: b.z, col: edgeColor });
      pushTri(a, { x: b.x, y: 0, z: b.z, col: edgeColor }, b);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrain = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.86,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    );
    terrain.castShadow = true;
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Subtle crisp champagne coastline border line
    const rimPts = skirtPts.map((p) => new THREE.Vector3(p.x, p.y + 0.035, p.z));
    rimPts.push(rimPts[0].clone());
    this.scene.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(rimPts),
        new THREE.LineBasicMaterial({ color: 0xe6d4b5, transparent: true, opacity: 0.72 })
      )
    );
  }

  _buildSriLanka() {
    const shape = new THREE.Shape();
    SRI_LANKA_LON_LAT.forEach(([lon, lat], idx) => {
      const w = geoToWorld(lon, lat);
      if (idx === 0) shape.moveTo(w.x, -w.z);
      else shape.lineTo(w.x, -w.z);
    });
    shape.closePath();
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.08, bevelSegments: 2 }),
      new THREE.MeshStandardMaterial({ color: 0x456e3f, roughness: 0.88 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.02;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  _buildMajorRivers() {
    const riverMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b8ab5,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.65,
    });
    const rivers = [
      [[78.3, 30.8], [79.8, 28.4], [82.0, 25.8], [85.2, 25.5], [88.0, 24.4], [88.6, 22.0]], // Ganga
      [[77.8, 30.9], [77.2, 28.6], [78.8, 26.8], [81.8, 25.4]], // Yamuna
      [[78.2, 31.6], [76.3, 31.1], [74.9, 30.9], [73.2, 29.8]], // Sutlej
      [[81.6, 22.7], [79.0, 22.9], [76.4, 22.2], [73.0, 21.7]], // Narmada
      [[73.9, 19.9], [76.8, 19.1], [79.8, 18.6], [82.0, 16.8]], // Godavari
      [[73.8, 17.9], [76.2, 16.8], [78.8, 16.5], [80.9, 15.8]], // Krishna
    ];
    rivers.forEach((pts) => {
      const vecs = pts.map(([lon, lat]) => {
        const w = geoToWorld(lon, lat);
        const h = getIndiaElevation(lon, lat);
        return new THREE.Vector3(w.x, h + 0.1, w.z);
      });
      const curve = new THREE.CatmullRomCurve3(vecs);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.09, 6, false), riverMat);
      mesh.scale.y = 0.34;
      this.scene.add(mesh);
    });
  }

  _createSculptedPin(colorHex) {
    // Museum-grade architectural lacquered enamel & brushed-brass map pin
    const g = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: 0xd4a94c, roughness: 0.24, metalness: 0.88 });
    const enamel = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.18,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    // Stepped circular brass plinth disc flush on terrain
    const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 20), brass);
    plinth1.position.y = 0.04;
    const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.09, 20), enamel);
    plinth2.position.y = 0.12;
    // Tapered brass needle stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.025, 0.82, 10), brass);
    stem.position.y = 0.56;
    // Sculpted faceted teardrop / lantern head
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 8, 20), brass);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.96;
    const crown = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.18, 0.16),
      new THREE.Vector2(0.27, 0.38),
      new THREE.Vector2(0.22, 0.56),
      new THREE.Vector2(0.09, 0.66),
      new THREE.Vector2(0.0, 0.68),
    ], 20), enamel);
    crown.position.y = 0.82;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), brass);
    finial.position.y = 1.54;

    g.add(plinth1, plinth2, stem, collar, crown, finial);
    g.castShadow = true;
    return g;
  }

  _buildMiniLandmark(cityId) {
    const stone = new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.78 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc99c3c, roughness: 0.28, metalness: 0.82 });
    const g = new THREE.Group();
    if (cityId === 'betma') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.4), stone);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.58, 6), stone);
      spire.position.y = 0.4;
      g.add(base, spire);
    } else if (cityId === 'indore') {
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.34), stone);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.26), new THREE.MeshStandardMaterial({ color: 0x5c3820 }));
      p2.position.y = 0.3;
      g.add(p1, p2);
    } else if (cityId === 'khandwa') {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.28), stone);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 4), brass);
      top.position.y = 0.52;
      g.add(t, top);
    } else if (cityId === 'jalandhar') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.42), stone);
      const d = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 10), brass);
      d.position.y = 0.35;
      g.add(b, d);
    } else {
      const gDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.12, 8), stone);
      const gRoof = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.34, 8), brass);
      gRoof.position.y = 0.36;
      g.add(gDeck, gRoof);
    }
    return g;
  }

  _buildCityPinsAndRoutes() {
    const railMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.55, metalness: 0.65 });
    const brassTrackMat = new THREE.MeshStandardMaterial({ color: 0xd4a94c, roughness: 0.28, metalness: 0.85 });
    const cityColors = [0xa81f32, 0x136f63, 0xc76d18, 0x35478c, 0x227848];

    const worldPts = this.config.cities.map((c) => {
      const w = geoToWorld(c.geo.lon, c.geo.lat);
      const y = getIndiaElevation(c.geo.lon, c.geo.lat) + 0.08;
      return new THREE.Vector3(w.x, y, w.z);
    });

    // Twin-bordered railway corridor arcs connecting the 5 cities clearly
    for (let i = 0; i < this.config.cities.length - 1; i++) {
      const a = worldPts[i];
      const b = worldPts[i + 1];
      const mid = new THREE.Vector3(
        (a.x + b.x) / 2 - (i === 2 ? 0.5 : 0.12),
        Math.max(a.y, b.y) + 0.32,
        (a.z + b.z) / 2
      );
      const curve = new THREE.CatmullRomCurve3([a, mid, b]);
      const baseRail = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.09, 6, false), railMat);
      const brassLine = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.04, 6, false), brassTrackMat);
      brassLine.position.y = 0.05;
      this.scene.add(baseRail, brassLine);
      this.routeCurves.push({ from: this.config.cities[i].id, to: this.config.cities[i + 1].id, curve });
    }

    // Place gorgeous sculpted pins + miniature landmark silhouettes beside each city
    this.config.cities.forEach((city, idx) => {
      const p = worldPts[idx];
      const g = new THREE.Group();
      g.position.copy(p);

      const pin = this._createSculptedPin(cityColors[idx % cityColors.length]);
      g.add(pin);

      const miniLandmark = this._buildMiniLandmark(city.id);
      miniLandmark.position.set(0.56, 0.14, -0.2);
      g.add(miniLandmark);

      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.9;
      hit.userData.cityId = city.id;
      g.add(hit);
      this.pickMeshes.push(hit);

      this.scene.add(g);
      this.cityMarkers.set(city.id, { group: g, pin, basePos: p.clone(), city, visited: idx === 0 });
    });

    // Miniature detailed express train for inter-city travel
    const mini = new THREE.Group();
    const loco = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.24, 0.62),
      new THREE.MeshStandardMaterial({ color: 0x821922, roughness: 0.4, metalness: 0.28 })
    );
    loco.position.y = 0.15;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.06, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xd9d2c7, roughness: 0.5 })
    );
    roof.position.y = 0.29;
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.045, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0x1a1c20 })
    );
    stack.position.set(0, 0.38, 0.18);
    mini.add(loco, roof, stack);
    mini.visible = false;
    this.miniTrain = { group: mini };
    this.scene.add(mini);
  }

  _buildHologramJaiuu() {
    // Subtle comic silhouette perched near Jalandhar (no fog/clouds blocking view!)
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2e6f95,
      roughness: 0.42,
      transparent: true,
      opacity: 0.72,
    });
    const w = geoToWorld(75.35, 31.42);
    const y = getIndiaElevation(75.35, 31.42);
    const g = new THREE.Group();
    g.position.set(w.x - 0.8, y + 1.55, w.z - 0.5);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.45, 6, 10), mat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mat);
    head.position.y = 0.54;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), mat);
    arm.position.set(0.28, 0.4, 0);
    arm.rotation.z = -0.65;
    g.add(body, head, arm);
    this.holoJaiuu = { group: g, arm, baseY: y + 1.55 };
    this.scene.add(g);
  }

  resetFog() {
    // ZERO clouds on map! Every city is crystal clear immediately.
    this.cityMarkers.forEach((m, id) => {
      m.visited = id === 'betma';
    });
    this.miniTrain.group.visible = false;
    this.travelState = null;
  }

  revealCity(cityId) {
    const m = this.cityMarkers.get(cityId);
    if (m) m.visited = true;
  }

  startCloudTransition() {
    this.partProgress = 0;
  }

  startTravel(fromId, toId) {
    const route = this.routeCurves.find((r) => r.from === fromId && r.to === toId);
    if (!route) return false;
    this.travelState = { route, progress: 0 };
    this.miniTrain.group.visible = true;
    return true;
  }

  setHoveredCity(cityId) {
    this.hoveredCityId = cityId;
  }

  updateAmbient(t) {
    this.cityMarkers.forEach(({ pin }, id) => {
      const targetScale = this.hoveredCityId === id ? 1.28 : 1.0;
      pin.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.18);
    });
    if (this.holoJaiuu) {
      this.holoJaiuu.group.position.y = this.holoJaiuu.baseY + Math.sin(t * 2.5) * 0.12;
      this.holoJaiuu.arm.rotation.z = -0.6 + Math.sin(t * 7) * 0.28;
    }
  }

  updateCloudTransition(dt) {
    // Smooth rapid zoom-in transition straight to Betma (no obscuring clouds)
    this.partProgress = Math.min(1, (this.partProgress || 0) + dt * 1.9);
    return this.partProgress >= 1;
  }

  updateTravel(dt, t, camera) {
    this.updateAmbient(t);
    if (!this.travelState) return true;
    this.travelState.progress = Math.min(1, this.travelState.progress + dt * 0.32);
    const p = this.travelState.progress;
    const pos = this.travelState.route.curve.getPoint(p);
    const nextPos = this.travelState.route.curve.getPoint(Math.min(1, p + 0.03));
    this.miniTrain.group.position.copy(pos);
    this.miniTrain.group.lookAt(nextPos);
    camera.position.lerp(new THREE.Vector3(pos.x + 2.8, pos.y + 8.5, pos.z + 9.2), Math.min(1, dt * 3.5));
    camera.lookAt(pos.x, pos.y + 0.4, pos.z);
    return p >= 1;
  }

  getProjectedLabels(camera, width, height) {
    const out = [];
    this.cityMarkers.forEach(({ basePos, city, visited }) => {
      this._projVec.set(basePos.x, basePos.y + 1.85, basePos.z);
      this._projVec.project(camera);
      if (this._projVec.z >= -1 && this._projVec.z <= 1) {
        out.push({
          id: city.id,
          name: city.name,
          act: city.act,
          visited,
          hovered: this.hoveredCityId === city.id,
          x: (this._projVec.x * 0.5 + 0.5) * width,
          y: (-this._projVec.y * 0.5 + 0.5) * height,
        });
      }
    });
    return out;
  }
}
