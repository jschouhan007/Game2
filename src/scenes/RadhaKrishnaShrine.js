import * as THREE from 'three';

function createMandalaBackdropTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Deep royal crimson-maroon silk gradient
  const bg = ctx.createRadialGradient(256, 236, 30, 256, 256, 320);
  bg.addColorStop(0, '#7a1932');
  bg.addColorStop(0.55, '#4e0d1e');
  bg.addColorStop(1, '#2b0610');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle silk diagonal sheen lines
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.045)';
  ctx.lineWidth = 2;
  for (let i = -512; i < 1024; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }

  // Ornate golden concentric lotus mandala halo behind the deities
  ctx.save();
  ctx.translate(256, 236);
  for (let r of [205, 185, 148, 112]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = r === 185 ? 'rgba(244, 198, 88, 0.62)' : 'rgba(235, 182, 72, 0.28)';
    ctx.lineWidth = r === 185 ? 4 : 2;
    ctx.stroke();
  }

  // 24 radiant lotus petals
  for (let i = 0; i < 24; i++) {
    ctx.save();
    ctx.rotate((i / 24) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -112);
    ctx.quadraticCurveTo(18, -155, 0, -184);
    ctx.quadraticCurveTo(-18, -155, 0, -112);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 196, 82, 0.16)' : 'rgba(218, 150, 52, 0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(246, 206, 102, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  // Fine sunburst rays
  for (let i = 0; i < 48; i++) {
    ctx.save();
    ctx.rotate((i / 48) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(0, i % 2 === 0 ? -108 : -90);
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.22)';
    ctx.lineWidth = i % 2 === 0 ? 1.8 : 1;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Outer gold brocade border dots
  ctx.fillStyle = 'rgba(244, 196, 82, 0.55)';
  for (let x = 20; x < 500; x += 22) {
    ctx.beginPath();
    ctx.arc(x, 18, 3, 0, Math.PI * 2);
    ctx.arc(x, 494, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrocadeSilkTex(baseHex, accentHex, borderHex, isDhoti = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical pleated folds shading
  for (let x = 0; x < 256; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.16)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, 256);
  }

  // Fine golden zari motifs (butis)
  ctx.fillStyle = accentHex;
  for (let y = 26; y < 204; y += 34) {
    for (let x = 18; x < 256; x += 32) {
      const ox = (Math.floor(y / 34) % 2) * 16;
      ctx.beginPath();
      ctx.arc((x + ox) % 256, y, isDhoti ? 3.2 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc((x + ox) % 256, y - 6, 1.8, 0, Math.PI * 2);
      ctx.arc((x + ox + 5) % 256, y, 1.8, 0, Math.PI * 2);
      ctx.arc((x + ox - 5) % 256, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rich lower embroidered zari border
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 204, 256, 52);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 204, 256, 5);
  ctx.fillRect(0, 224, 256, 3);
  ctx.fillRect(0, 246, 256, 5);
  for (let x = 10; x < 256; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, 228);
    ctx.lineTo(x + 7, 236);
    ctx.lineTo(x, 244);
    ctx.lineTo(x - 7, 236);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createPeacockFeatherTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 192);

  // Outer iridescent teal barbs
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.ellipse(64, 78, 46, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bronze-gold mid ring
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.ellipse(64, 74, 34, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Emerald halo
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.ellipse(64, 72, 24, 33, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep royal sapphire eye
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.ellipse(64, 72, 16, 21, 0, 0, Math.PI * 2);
  ctx.fill();

  // Velvet dark core
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(64, 76, 8, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate feather shaft
  ctx.strokeStyle = '#d4a437';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 188);
  ctx.lineTo(64, 88);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addLotusPedestal(parent, goldMat, petalMat, radius = 0.56) {
  const base = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius * 1.08, 0.14, 24), goldMat);
  disc.position.y = 0.07;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.95, 0.032, 8, 24), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.14;
  base.add(disc, rim);

  // 14 curved upright pink lotus petals + 14 offset outer inverted petals
  const pGeo = new THREE.SphereGeometry(radius * 0.25, 10, 8);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const up = new THREE.Mesh(pGeo, petalMat);
    up.scale.set(0.72, 1.35, 0.34);
    up.position.set(Math.sin(a) * radius * 0.8, 0.22, Math.cos(a) * radius * 0.8);
    up.rotation.y = a;
    up.rotation.x = 0.42;
    base.add(up);

    const a2 = a + Math.PI / 14;
    const dn = new THREE.Mesh(pGeo, petalMat);
    dn.scale.set(0.68, 1.15, 0.32);
    dn.position.set(Math.sin(a2) * radius * 0.9, 0.1, Math.cos(a2) * radius * 0.9);
    dn.rotation.y = a2;
    dn.rotation.x = -0.68;
    base.add(dn);
  }
  const topPad = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.78, radius * 0.84, 0.12, 20), goldMat);
  topPad.position.y = 0.2;
  base.add(topPad);
  parent.add(base);
}

function addDetailedDeityFace(head, {
  r = 0.27,
  skinMat,
  eyeColor = 0x1e293b,
  lipColor = 0xb9384e,
  bindi = false,
  tilak = false,
  noseRing = false,
  goldMat,
}) {
  // Subtle sculpted nose bridge & tip
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(r * 0.15, r * 0.3, r * 0.2), skinMat);
  noseBridge.position.set(0, -r * 0.03, r * 0.94);
  noseBridge.rotation.x = 0.22;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.095, 8, 8), skinMat);
  noseTip.position.set(0, -r * 0.16, r * 1.0);
  head.add(noseBridge, noseTip);

  // Soft rosy cheek blush
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xe87b8a, transparent: true, opacity: 0.26 });
  [-1, 1].forEach((side) => {
    const blush = new THREE.Mesh(new THREE.CircleGeometry(r * 0.17, 10), blushMat);
    blush.position.set(side * r * 0.48, -r * 0.18, r * 0.85);
    blush.rotation.y = side * 0.42;
    head.add(blush);
  });

  // Large serene almond lotus eyes with sclera, iris, pupil, specular dot, winged liner & arched brows
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xfffaf5 });
  const irisMat = new THREE.MeshBasicMaterial({ color: eyeColor });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0b0b12 });
  const specMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshBasicMaterial({ color: 0x1f1414 });

  [-1, 1].forEach((side) => {
    const ex = side * r * 0.34;
    const ey = r * 0.09;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(r * 0.165, 10, 8), scleraMat);
    sclera.scale.set(1.18, 0.72, 0.42);
    sclera.position.set(ex, ey, r * 0.9);
    sclera.rotation.y = side * 0.2;

    const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.095, 10, 8), irisMat);
    iris.scale.set(1, 0.92, 0.45);
    iris.position.set(ex, ey - r * 0.01, r * 0.955);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.056, 8, 8), pupilMat);
    pupil.scale.set(1, 1, 0.4);
    pupil.position.set(ex, ey - r * 0.01, r * 0.985);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(r * 0.025, 6, 6), specMat);
    catchlight.position.set(ex + r * 0.032, ey + r * 0.03, r * 1.005);

    // Winged kajal upper lash line
    const lash = new THREE.Mesh(new THREE.TorusGeometry(r * 0.175, r * 0.02, 5, 12, Math.PI), browMat);
    lash.position.set(ex, ey - r * 0.015, r * 0.915);
    lash.rotation.z = side * 0.12;
    lash.scale.set(1.08, 0.72, 0.5);

    // Graceful arched eyebrow
    const brow = new THREE.Mesh(new THREE.TorusGeometry(r * 0.2, r * 0.022, 5, 12, Math.PI * 0.78), browMat);
    brow.position.set(ex, ey + r * 0.13, r * 0.9);
    brow.rotation.z = Math.PI * 0.11 + side * -0.06;
    brow.scale.set(1.05, 0.62, 0.5);

    // Sculpted ears
    const ear = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 8, 8), skinMat);
    ear.scale.set(0.42, 1.05, 0.68);
    ear.position.set(side * r * 0.98, -r * 0.04, 0);

    head.add(sclera, iris, pupil, catchlight, lash, brow, ear);
  });

  // Gentle serene smiling lips
  const lipMat = new THREE.MeshStandardMaterial({ color: lipColor, roughness: 0.35 });
  const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.19, r * 0.038, 6, 12, Math.PI), lipMat);
  lowerLip.rotation.x = Math.PI;
  lowerLip.position.set(0, -r * 0.33, r * 0.9);
  lowerLip.scale.set(1.12, 0.68, 0.5);
  head.add(lowerLip);

  if (tilak) {
    // Classic Vaishnava U-shaped white chandan tilak with tiny red kumkum bindu
    const chandanMat = new THREE.MeshBasicMaterial({ color: 0xfefce8 });
    const tilakU = new THREE.Mesh(new THREE.TorusGeometry(r * 0.11, r * 0.028, 5, 12, Math.PI), chandanMat);
    tilakU.rotation.x = Math.PI;
    tilakU.scale.set(0.75, 1.65, 0.4);
    tilakU.position.set(0, r * 0.44, r * 0.9);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(r * 0.06, r * 0.24, r * 0.03), chandanMat);
    stem.position.set(0, r * 0.22, r * 0.92);
    const kumkum = new THREE.Mesh(new THREE.SphereGeometry(r * 0.042, 6, 6), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    kumkum.position.set(0, r * 0.38, r * 0.945);
    head.add(tilakU, stem, kumkum);
  }

  if (bindi) {
    const bindiGem = new THREE.Mesh(new THREE.SphereGeometry(r * 0.068, 8, 8), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    bindiGem.scale.set(1, 1.15, 0.42);
    bindiGem.position.set(0, r * 0.34, r * 0.94);
    // Gold maang-tikka chain + pendant drop
    const chain = new THREE.Mesh(new THREE.BoxGeometry(r * 0.036, r * 0.34, r * 0.03), goldMat);
    chain.position.set(0, r * 0.64, r * 0.87);
    chain.rotation.x = -0.35;
    const tikka = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.085, 0), goldMat);
    tikka.position.set(0, r * 0.48, r * 0.93);
    head.add(bindiGem, chain, tikka);
  }

  if (noseRing) {
    const nath = new THREE.Mesh(new THREE.TorusGeometry(r * 0.095, r * 0.015, 6, 12), goldMat);
    nath.position.set(-r * 0.13, -r * 0.19, r * 0.98);
    nath.rotation.y = 0.65;
    const nPearl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.03, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfffdf5 }));
    nPearl.position.set(-r * 0.2, -r * 0.24, r * 0.96);
    head.add(nath, nPearl);
  }
}

function addFloralGarland(parent, points, beadColors, radius = 0.052) {
  const curve = new THREE.CatmullRomCurve3(points);
  const count = 22;
  const geo = new THREE.SphereGeometry(radius, 7, 6);
  const mats = beadColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));
  for (let i = 0; i <= count; i++) {
    const pt = curve.getPoint(i / count);
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    m.position.copy(pt);
    parent.add(m);
  }
}

function createBloomingLotus(radius = 0.18) {
  const lot = new THREE.Group();
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45, emissive: 0x831843, emissiveIntensity: 0.22 });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, emissive: 0x713f12, emissiveIntensity: 0.25 });
  const pGeo = new THREE.SphereGeometry(radius * 0.42, 7, 6);
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + layer * 0.4;
      const p = new THREE.Mesh(pGeo, petalMat);
      p.scale.set(0.65, 1.35, 0.28);
      p.position.set(Math.sin(a) * radius * (layer === 0 ? 0.62 : 0.34), radius * (layer === 0 ? 0.12 : 0.24), Math.cos(a) * radius * (layer === 0 ? 0.62 : 0.34));
      p.rotation.y = a;
      p.rotation.x = layer === 0 ? 0.85 : 0.42;
      lot.add(p);
    }
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.26, 8, 8), centerMat);
  core.position.y = radius * 0.22;
  lot.add(core);
  return lot;
}

export function buildRadhaKrishnaShrine(g, { isRadhaKrishna = true, marbleMat, marigoldMat, yellowFlower, animatedProps }) {
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    roughness: 0.2,
    metalness: 0.88,
    emissive: 0x6e4806,
    emissiveIntensity: 0.26,
  });
  const rubyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.22, metalness: 0.3, emissive: 0x450a0a, emissiveIntensity: 0.28 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.22, metalness: 0.3, emissive: 0x022c22, emissiveIntensity: 0.24 });
  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.28, metalness: 0.12 });
  const petalPink = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.48, emissive: 0x4c0519, emissiveIntensity: 0.18 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });

  // 1. Royal crimson mandala backdrop (Prabhamandal) + scalloped golden arch
  const mandalaTex = createMandalaBackdropTex();
  const velvetMat = new THREE.MeshStandardMaterial({ map: mandalaTex, roughness: 0.65, emissive: 0x2a0812, emissiveIntensity: 0.38 });
  const velvetSolidMat = new THREE.MeshStandardMaterial({ color: 0x3b0916, roughness: 0.72, emissive: 0x1c040b, emissiveIntensity: 0.35 });
  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(6.3, 4.35, 0.28), velvetMat);
  backdrop.position.set(0, 3.55, -3.12);
  const backdropArch = new THREE.Mesh(new THREE.CircleGeometry(3.15, 28, 0, Math.PI), velvetSolidMat);
  backdropArch.position.set(0, 5.7, -2.96);

  // Carved marble altar moved forward to z = -1.95 so clearly visible from outside the courtyard!
  const altar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.24, 2.35), marbleMat);
  altar.position.set(0, 0.75, -1.95);
  const altarTrim = new THREE.Mesh(new THREE.BoxGeometry(6.48, 0.2, 2.54), goldMat);
  altarTrim.position.set(0, 1.42, -1.95);
  const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(6.42, 0.16, 2.48), goldMat);
  lowerTrim.position.set(0, 0.22, -1.95);

  // Decorative carved scalloped golden Torana arch framing both deities
  const backArch = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.18, 12, 36, Math.PI), goldMat);
  backArch.position.set(0, 2.3, -2.85);
  const archCrest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), goldMat);
  archCrest.position.set(0, 5.38, -2.8);
  const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), rubyMat);
  crestGem.position.set(0, 5.38, -2.56);
  const crestSpire = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 8), goldMat);
  crestSpire.position.set(0, 5.8, -2.8);
  g.add(backdrop, backdropArch, altar, altarTrim, lowerTrim, backArch, archCrest, crestGem, crestSpire);

  // Pearl, ruby & emerald beaded studs + scalloped gold cusps along the golden arch
  for (let i = 1; i <= 15; i++) {
    const a = (i / 16) * Math.PI;
    const ax = Math.cos(a) * 2.92;
    const ay = 2.3 + Math.sin(a) * 2.92;
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 7, 7),
      i % 3 === 0 ? emeraldMat : i % 2 === 0 ? pearlMat : rubyMat
    );
    bead.position.set(ax, ay, -2.66);
    g.add(bead);
    if (i % 2 === 1) {
      const cusp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), goldMat);
      cusp.position.set(Math.cos(a) * 3.12, 2.3 + Math.sin(a) * 3.12, -2.82);
      cusp.rotation.z = a - Math.PI / 2;
      g.add(cusp);
    }
  }
  // Ornate twin golden Peacock (Mayura) finials perched atop the shrine arch shoulders
  [-2.62, 2.62].forEach((px) => {
    const dir = px > 0 ? -1 : 1;
    const pBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), goldMat);
    pBody.scale.set(0.85, 0.9, 1.25);
    pBody.position.set(px, 3.65, -2.72);
    const pNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.26, 8), goldMat);
    pNeck.position.set(px + dir * 0.08, 3.85, -2.68);
    pNeck.rotation.z = dir * -0.45;
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), goldMat);
    pHead.position.set(px + dir * 0.14, 3.98, -2.65);
    const pTail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 6), emeraldMat);
    pTail.position.set(px - dir * 0.18, 3.55, -2.76);
    pTail.rotation.z = dir * 1.1;
    g.add(pBody, pNeck, pHead, pTail);
  });

  // Hanging marigold garland across the top of the shrine arch
  addFloralGarland(
    g,
    [
      new THREE.Vector3(-2.65, 2.85, -2.68),
      new THREE.Vector3(-1.8, 4.35, -2.65),
      new THREE.Vector3(0, 4.88, -2.62),
      new THREE.Vector3(1.8, 4.35, -2.65),
      new THREE.Vector3(2.65, 2.85, -2.68),
    ],
    [0xf59e0b, 0xfacc15, 0xfb7185, 0xfffbeb],
    0.09
  );

  // =========================================================================
  // SHRI KRISHNA MURTI — graceful Tribhanga stance, silk Pitambara, Bansuri!
  // =========================================================================
  const kGroup = new THREE.Group();
  kGroup.position.set(-1.02, 1.52, -1.78);
  kGroup.scale.setScalar(1.24);
  addLotusPedestal(kGroup, goldMat, petalPink, 0.54);

  const kSkin = new THREE.MeshStandardMaterial({
    color: 0x3b7ae0,
    roughness: 0.3,
    metalness: 0.06,
    emissive: 0x162b63,
    emissiveIntensity: 0.24,
  });
  const dhotiTex = createBrocadeSilkTex('#f5b31a', '#fff3c4', '#b91c1c', true);
  const kDhotiMat = new THREE.MeshStandardMaterial({ map: dhotiTex, roughness: 0.42, emissive: 0x5c3708, emissiveIntensity: 0.14 });
  const kScarfMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.46, emissive: 0x4c0519, emissiveIntensity: 0.18 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x13101a, roughness: 0.56 });

  // Standing left leg + gracefully crossed right leg with golden anklets (payal)
  const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 1.0, 12), kDhotiMat);
  lLeg.position.set(-0.11, 0.72, -0.02);
  const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.105, 0.98, 12), kDhotiMat);
  rLeg.position.set(0.08, 0.72, 0.14);
  rLeg.rotation.z = 0.22;
  const kSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.39, 0.68, 18), kDhotiMat);
  kSkirt.position.set(-0.02, 1.04, 0.01);
  // Central silk pleated kachha drape
  const kPleat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.1), kDhotiMat);
  kPleat.position.set(0, 0.82, 0.29);
  // Ankle bells (payal) & feet
  [-0.12, 0.19].forEach((fx, idx) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), kSkin);
    foot.scale.set(0.85, 0.45, 1.35);
    foot.position.set(fx, 0.29, idx === 0 ? 0.04 : 0.22);
    const payal = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 12), goldMat);
    payal.rotation.x = Math.PI / 2;
    payal.position.set(fx, 0.34, idx === 0 ? -0.01 : 0.16);
    // Tiny golden ghungroo anklet bells
    for (let gi = 0; gi < 5; gi++) {
      const ga = (gi / 5) * Math.PI * 2;
      const gh = new THREE.Mesh(new THREE.SphereGeometry(0.022, 5, 5), goldMat);
      gh.position.set(fx + Math.cos(ga) * 0.1, 0.31, (idx === 0 ? -0.01 : 0.16) + Math.sin(ga) * 0.1);
      kGroup.add(gh);
    }
    kGroup.add(foot, payal);
  });

  // Gently swayed upper torso + beaded kamarbandh waist belt
  const kTorso = new THREE.Group();
  kTorso.position.set(-0.03, 1.38, 0);
  kTorso.rotation.z = -0.06;
  const kBelt = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.042, 8, 18), goldMat);
  kBelt.rotation.x = Math.PI / 2;
  kBelt.position.y = 0.02;
  for (let ki = 0; ki < 10; ki++) {
    const ka = (ki / 10) * Math.PI * 2;
    const kb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), ki % 2 === 0 ? pearlMat : rubyMat);
    kb.position.set(Math.cos(ka) * 0.285, -0.02, Math.sin(ka) * 0.285);
    kTorso.add(kb);
  }
  const kChest = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.23, 0.88, 16), kSkin);
  kChest.position.y = 0.44;
  // Layered pearl/gold necklaces (Haar)
  const kChoker = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.034, 7, 16), goldMat);
  kChoker.rotation.x = Math.PI / 2 + 0.15;
  kChoker.position.set(0, 0.83, 0.06);
  const kHaar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.032, 7, 18), pearlMat);
  kHaar.rotation.x = 1.05;
  kHaar.position.set(0, 0.65, 0.16);
  kTorso.add(kBelt, kChest, kChoker, kHaar);

  // Flowing sculpted uttariya scarf curving over shoulders and sides
  const scarfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.18, 0.16),
    new THREE.Vector3(-0.46, 0.72, 0.1),
    new THREE.Vector3(0, 0.82, -0.22),
    new THREE.Vector3(0.46, 0.72, 0.12),
    new THREE.Vector3(0.56, 0.14, 0.22),
  ]);
  const kScarf = new THREE.Mesh(new THREE.TubeGeometry(scarfCurve, 26, 0.068, 8, false), kScarfMat);
  kTorso.add(kScarf);

  // Long fragrant Vaijayanti jasmine/marigold/rose garland
  addFloralGarland(
    kTorso,
    [
      new THREE.Vector3(-0.22, 0.82, 0.08),
      new THREE.Vector3(-0.24, 0.24, 0.28),
      new THREE.Vector3(0, -0.34, 0.34),
      new THREE.Vector3(0.24, 0.24, 0.28),
      new THREE.Vector3(0.22, 0.82, 0.08),
    ],
    [0xf59e0b, 0xfffbeb, 0xfb7185, 0xfacc15],
    0.048
  );

  // Sculpted arms & delicate hands gracefully playing the golden Bansuri (flute)
  const armGeoK = new THREE.CapsuleGeometry(0.082, 0.44, 6, 10);
  const kArmL = new THREE.Group();
  kArmL.position.set(-0.34, 0.76, 0.02);
  kArmL.rotation.set(-1.12, 0.22, -0.62);
  const kALMesh = new THREE.Mesh(armGeoK, kSkin);
  kALMesh.position.y = -0.26;
  const kALBangle = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.02, 6, 12), goldMat);
  kALBangle.rotation.x = Math.PI / 2;
  kALBangle.position.y = -0.44;
  const kLHand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), kSkin);
  kLHand.position.y = -0.54;
  kArmL.add(kALMesh, kALBangle, kLHand);

  const kArmR = new THREE.Group();
  kArmR.position.set(0.34, 0.76, 0.02);
  kArmR.rotation.set(-1.26, -0.28, 0.42);
  const kARMesh = new THREE.Mesh(armGeoK, kSkin);
  kARMesh.position.y = -0.26;
  const kARBangle = kALBangle.clone();
  const kRHand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), kSkin);
  kRHand.position.y = -0.54;
  kArmR.add(kARMesh, kARBangle, kRHand);
  kTorso.add(kArmL, kArmR);

  // Ornate Bansuri flute with gold rings, finger holes & hanging silk tassel with pearl bead
  const fluteGroup = new THREE.Group();
  fluteGroup.position.set(0.24, 0.86, 0.34);
  fluteGroup.rotation.z = -0.16;
  const fluteTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.38, 12), goldMat);
  fluteTube.rotation.z = Math.PI / 2;
  fluteGroup.add(fluteTube);
  [-0.5, -0.18, 0.16, 0.5].forEach((fx) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.01, 5, 10), rubyMat);
    band.rotation.y = Math.PI / 2;
    band.position.x = fx;
    fluteGroup.add(band);
  });
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x261508 });
  [-0.36, -0.26, -0.08, 0.04, 0.24, 0.34].forEach((hx) => {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), holeMat);
    hole.position.set(hx, 0, 0.036);
    fluteGroup.add(hole);
  });
  const tBead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), pearlMat);
  tBead.position.set(0.68, -0.02, 0);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.25, 8), kScarfMat);
  tassel.position.set(0.68, -0.14, 0);
  fluteGroup.add(tBead, tassel);
  kTorso.add(fluteGroup);

  // Sculpted Head, Hair Curls, Makar Kundal Earrings, Tiered Crown & Painted Morpankh
  const kHead = new THREE.Group();
  kHead.position.set(0, 1.12, 0.02);
  kHead.rotation.set(0.04, 0.16, 0.08);
  const kNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.22, 12), kSkin);
  kNeck.position.y = -0.22;
  const kSkull = new THREE.Mesh(new THREE.SphereGeometry(0.275, 18, 16), kSkin);
  const kHair = new THREE.Mesh(new THREE.SphereGeometry(0.288, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), hairMat);
  kHair.position.set(0, 0.055, -0.025);
  kHair.rotation.x = -0.38;
  [-0.25, 0.25].forEach((side) => {
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), hairMat);
    curl.position.set(side, -0.05, -0.14);
    const kundal = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 6, 12), goldMat);
    kundal.position.set(side * 1.15, -0.11, 0);
    kundal.rotation.y = Math.PI / 2;
    kHead.add(curl, kundal);
  });

  // Multi-tiered golden Mukut crown with ruby & emerald jewels
  const mukut1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 14), goldMat);
  mukut1.position.y = 0.26;
  const mukut2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.23, 0.22, 14), goldMat);
  mukut2.position.y = 0.44;
  const mukutTop = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 10), goldMat);
  mukutTop.position.y = 0.66;
  [0, -0.13, 0.13].forEach((gx, idx) => {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(idx === 0 ? 0.062 : 0.045, 0), idx === 0 ? rubyMat : emeraldMat);
    gem.position.set(gx, 0.28, 0.24);
    kHead.add(gem);
  });

  // High-detail painted Peacock Feather (Morpankh!) curving above the crown
  const featherTex = createPeacockFeatherTex();
  const featherPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.66),
    new THREE.MeshBasicMaterial({ map: featherTex, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide })
  );
  featherPlane.position.set(0.2, 0.78, 0.04);
  featherPlane.rotation.z = -0.34;
  featherPlane.rotation.y = 0.14;

  // Radiant golden prabha halo behind Krishna's head
  const kHalo = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.042, 10, 28), goldMat);
  kHalo.position.set(0, 0.08, -0.26);

  addDetailedDeityFace(kHead, { r: 0.275, skinMat: kSkin, eyeColor: 0x162447, lipColor: 0xb9384e, tilak: true, goldMat });
  kHead.add(kNeck, kSkull, kHair, mukut1, mukut2, mukutTop, featherPlane, kHalo);
  kTorso.add(kHead);
  kGroup.add(lLeg, rLeg, kSkirt, kPleat, kTorso);
  g.add(kGroup);

  // =========================================================================
  // SHRI RADHA JI MURTI — brocade lehenga, translucent odhani, pink lotus!
  // =========================================================================
  const rGroup = new THREE.Group();
  rGroup.position.set(1.02, 1.52, -1.78);
  rGroup.scale.setScalar(1.2);
  addLotusPedestal(rGroup, goldMat, petalPink, 0.54);

  const rSkin = new THREE.MeshStandardMaterial({
    color: 0xf6cfb4,
    roughness: 0.34,
    emissive: 0x5c361d,
    emissiveIntensity: 0.18,
  });
  const lehengaTex = createBrocadeSilkTex(isRadhaKrishna ? '#d63384' : '#be123c', '#fde68a', '#991b1b', false);
  const rLehengaMat = new THREE.MeshStandardMaterial({ map: lehengaTex, roughness: 0.44, emissive: 0x45091d, emissiveIntensity: 0.18 });
  const rCholiMat = new THREE.MeshStandardMaterial({ color: 0xea8b1a, roughness: 0.42, emissive: 0x6b3505, emissiveIntensity: 0.15 });
  const rVeilMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    roughness: 0.46,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    emissive: 0x500724,
    emissiveIntensity: 0.2,
  });

  // Flared embroidered silk lehenga + lower zari border trim + shimmering pearl/gold hem drops
  const rSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.24, 24), rLehengaMat);
  rSkirt.position.y = 0.86;
  const rHemBorder = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 26), goldMat);
  rHemBorder.rotation.x = Math.PI / 2;
  rHemBorder.position.y = 0.28;
  for (let zi = 0; zi < 16; zi++) {
    const za = (zi / 16) * Math.PI * 2;
    const zDrop = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), zi % 2 === 0 ? pearlMat : goldMat);
    zDrop.position.set(Math.cos(za) * 0.535, 0.34, Math.sin(za) * 0.535);
    rGroup.add(zDrop);
  }
  rGroup.add(rSkirt, rHemBorder);

  const rTorso = new THREE.Group();
  rTorso.position.set(0.02, 1.38, 0);
  rTorso.rotation.z = 0.045;
  const rWaistBelt = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 18), goldMat);
  rWaistBelt.rotation.x = Math.PI / 2;
  rWaistBelt.position.y = 0.04;
  for (let ri = 0; ri < 10; ri++) {
    const ra = (ri / 10) * Math.PI * 2;
    const rb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), ri % 2 === 0 ? pearlMat : emeraldMat);
    rb.position.set(Math.cos(ra) * 0.255, 0.0, Math.sin(ra) * 0.255);
    rTorso.add(rb);
  }
  const rCholi = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.78, 16), rCholiMat);
  rCholi.position.y = 0.44;
  // Choker + long ruby pearl Rani Haar
  const rChoker = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.032, 7, 16), goldMat);
  rChoker.rotation.x = Math.PI / 2 + 0.16;
  rChoker.position.set(0, 0.78, 0.05);
  const rHaar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 7, 18), rubyMat);
  rHaar.rotation.x = 1.06;
  rHaar.position.set(0, 0.6, 0.15);
  rTorso.add(rWaistBelt, rCholi, rChoker, rHaar);

  // Fragrant rose & white mogra jasmine garland
  addFloralGarland(
    rTorso,
    [
      new THREE.Vector3(-0.2, 0.78, 0.08),
      new THREE.Vector3(-0.22, 0.25, 0.26),
      new THREE.Vector3(0, -0.25, 0.34),
      new THREE.Vector3(0.22, 0.25, 0.26),
      new THREE.Vector3(0.2, 0.78, 0.08),
    ],
    [0xfb7185, 0xfffbeb, 0xfde047],
    0.045
  );

  // Sculpted arms holding a blooming 3D Pink Sacred Lotus toward Krishna!
  const armGeoR = new THREE.CapsuleGeometry(0.074, 0.4, 6, 10);
  const rArmL = new THREE.Group();
  rArmL.position.set(-0.29, 0.72, 0.02);
  rArmL.rotation.set(-1.12, 0.15, -0.35);
  const rALMesh = new THREE.Mesh(armGeoR, rSkin);
  rALMesh.position.y = -0.24;
  const rChooda = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 6, 12), rubyMat);
  rChooda.rotation.x = Math.PI / 2;
  rChooda.position.y = -0.4;
  const rLHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), rSkin);
  rLHand.position.y = -0.5;
  rArmL.add(rALMesh, rChooda, rLHand);

  const rArmR = new THREE.Group();
  rArmR.position.set(0.29, 0.72, 0.02);
  rArmR.rotation.set(-1.1, -0.15, 0.38);
  const rARMesh = new THREE.Mesh(armGeoR, rSkin);
  rARMesh.position.y = -0.24;
  const rRChooda = rChooda.clone();
  const rRHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), rSkin);
  rRHand.position.y = -0.5;
  rArmR.add(rARMesh, rRChooda, rRHand);

  const lotus = createBloomingLotus(0.2);
  lotus.position.set(-0.1, 0.62, 0.44);
  rTorso.add(rArmL, rArmR, lotus);

  // Translucent draped Odhani veil curving behind shoulders & head (theta 0.52π..1.48π already sits on -Z)
  const veilBack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.64, 1.85, 16, 1, true, Math.PI * 0.52, Math.PI * 0.96), rVeilMat);
  veilBack.position.set(0.05, 0.25, -0.06);
  rTorso.add(veilBack);

  // Sculpted Head, Hair Bun with Mogra Buds, Jhumka Earrings, Maang Tikka, Nath & Crown
  const rHead = new THREE.Group();
  rHead.position.set(0, 1.06, 0.02);
  rHead.rotation.set(0.03, -0.16, -0.06);
  const rNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.112, 0.2, 12), rSkin);
  rNeck.position.y = -0.21;
  const rSkull = new THREE.Mesh(new THREE.SphereGeometry(0.255, 18, 16), rSkin);
  const rHair = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), hairMat);
  rHair.position.set(0, 0.048, -0.022);
  rHair.rotation.x = -0.38;
  const rBun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), hairMat);
  rBun.position.set(0, -0.04, -0.24);
  rHead.add(rBun);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mogra = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), pearlMat);
    mogra.position.set(Math.cos(a) * 0.11, -0.04 + Math.sin(a) * 0.09, -0.21);
    rHead.add(mogra);
  }
  const rVeilCap = new THREE.Mesh(new THREE.SphereGeometry(0.294, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), rVeilMat);
  rVeilCap.position.set(0, 0.075, -0.055);
  rVeilCap.rotation.x = -0.45;
  [-0.24, 0.24].forEach((side) => {
    const jhumka = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.12, 8), goldMat);
    jhumka.position.set(side * 1.12, -0.12, 0);
    const jDrop = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), pearlMat);
    jDrop.position.set(side * 1.12, -0.2, 0);
    rHead.add(jhumka, jDrop);
  });
  const rCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.22, 14), goldMat);
  rCrown.position.y = 0.28;
  const rCrownPeak = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 10), goldMat);
  rCrownPeak.position.y = 0.52;
  const rCrownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), rubyMat);
  rCrownGem.position.set(0, 0.3, 0.22);

  // Radiant golden prabha halo behind Radha Ji
  const rHalo = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.04, 10, 28), goldMat);
  rHalo.position.set(0, 0.08, -0.24);

  addDetailedDeityFace(rHead, {
    r: 0.255,
    skinMat: rSkin,
    eyeColor: 0x3b2416,
    lipColor: 0xc23b5a,
    bindi: true,
    noseRing: true,
    goldMat,
  });
  rHead.add(rNeck, rSkull, rHair, rVeilCap, rCrown, rCrownPeak, rCrownGem, rHalo);
  rTorso.add(rHead);
  rGroup.add(rTorso);
  g.add(rGroup);

  // 2. Flower Offering Thali & Brass Bowl of Saffron Motichoor Laddoos at their lotus feet!
  const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.06, 18), goldMat);
  thali.position.set(0, 1.54, -1.16);
  g.add(thali);
  [
    [-0.14, -1.18, 0xf59e0b],
    [0.14, -1.18, 0xfb7185],
    [0, -1.1, 0xfacc15],
    [-0.08, -1.06, 0xfffbeb],
    [0.09, -1.26, 0xf472b6],
  ].forEach(([ox, oz, col]) => {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }));
    fl.position.set(ox, 1.6, oz);
    g.add(fl);
  });
  const bhogBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.14, 16), goldMat);
  bhogBowl.position.set(1.12, 1.58, -1.06);
  g.add(bhogBowl);
  const laddooMat = new THREE.MeshStandardMaterial({ color: 0xf58216, roughness: 0.56 });
  [
    [0, 0, 0], [0.14, 0, 0.05], [-0.14, 0, 0.05], [0, 0, -0.14], [0, 0.12, -0.02],
  ].forEach(([lx, ly, lz]) => {
    const ld = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), laddooMat);
    ld.position.set(1.12 + lx, 1.68 + ly, -1.06 + lz);
    const pista = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.015, 0.02), emeraldMat);
    pista.position.set(1.12 + lx, 1.77 + ly, -1.06 + lz);
    g.add(ld, pista);
  });

  // 3. Brass incense holder with gently rising fragrant agarbatti smoke wisps
  const incenseBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.12, 10), goldMat);
  incenseBase.position.set(-1.95, 1.56, -1.05);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 5), new THREE.MeshBasicMaterial({ color: 0x5c341e }));
  stick.position.set(-1.95, 1.78, -1.05);
  stick.rotation.z = 0.18;
  g.add(incenseBase, stick);
  for (let i = 0; i < 4; i++) {
    const wisp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 7, 6),
      new THREE.MeshBasicMaterial({ color: 0xf7f3ea, transparent: true, opacity: 0.28, depthWrite: false })
    );
    wisp.position.set(-1.99, 1.98, -1.05);
    g.add(wisp);
    animatedProps.push({
      type: 'steamPlume',
      mesh: wisp,
      baseX: -1.99,
      baseY: 1.98,
      baseZ: -1.05,
      rise: 1.45,
      speed: 0.34,
      phase: i / 4,
      drift: 0.18,
      maxOpacity: 0.26,
    });
  }

  // 4. Tall flickering brass Aarti Diya lampstands flanking the altar
  [-2.42, 2.42].forEach((dx, idx) => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 0.88, 12), goldMat);
    stand.position.set(dx, 1.92, -1.32);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.14, 0.14, 12), goldMat);
    dish.position.set(dx, 2.38, -1.32);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 7), flameMat);
    flame.position.set(dx, 2.58, -1.32);
    g.add(stand, dish, flame);
    animatedProps.push({ type: 'flameFlicker', mesh: flame, baseScale: 1, phase: idx * 2.1 });
  });

  // 5. Focused luminous sanctuary lighting directly in front of the murtis (natural PBR, zero neon bloom)
  const sanctKey = new THREE.PointLight(0xffe9bf, 7.0, 22, 1.25);
  sanctKey.position.set(0, 4.05, 0.15);
  const altarUplight = new THREE.PointLight(0xffd48f, 4.0, 13, 1.3);
  altarUplight.position.set(0, 2.2, -0.35);
  g.add(sanctKey, altarUplight);
}

/**
 * Detailed sculpted Kundeshwar Mahadev Shivling Shrine (open-front walk-in temple in Betma).
 * Features black basalt Shivling on marble Jaladhari/Yoni base, Tripundra chandan tilak,
 * coiled bronze Nag serpent hood, brass Trishul, overhead dripping copper Abhishek Kalash,
 * marigold/belpatra ring, flickering diyas, incense wisps, and resting Nandi bull facing sanctum.
 */
export function buildShivlingShrine(g, { marbleMat, animatedProps }) {
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0be4a,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x5c3a04,
    emissiveIntensity: 0.22,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc26d3c,
    roughness: 0.28,
    metalness: 0.82,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d24,
    roughness: 0.24,
    metalness: 0.18,
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const chandanMat = new THREE.MeshBasicMaterial({ color: 0xfefce8 });
  const kumkumMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const belMat = new THREE.MeshStandardMaterial({ color: 0x1f6b36, roughness: 0.6 });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.62 });

  // Deep sanctum backdrop panel with subtle Shiva aura arch
  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 4.4, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x3b1d17, roughness: 0.78 })
  );
  backPanel.position.set(0, 3.0, -3.15);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.14, 10, 32, Math.PI), goldMat);
  arch.position.set(0, 2.2, -2.9);
  g.add(backPanel, arch);

  // Raised circular marble vedi platform
  const vedi = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.98, 0.72, 24), marbleMat);
  vedi.position.set(0, 0.62, -1.65);
  const vediTrim = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.06, 8, 28), goldMat);
  vediTrim.rotation.x = Math.PI / 2;
  vediTrim.position.set(0, 0.98, -1.65);
  g.add(vedi, vediTrim);

  // Ornate Yoni / Jaladhari spouted base facing right (+X)
  const yoniBase = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.72, 0.52, 24), basaltMat);
  yoniBase.position.set(0, 1.24, -1.65);
  const yoniRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.075, 8, 24), goldMat);
  yoniRim.rotation.x = Math.PI / 2;
  yoniRim.position.set(0, 1.48, -1.65);
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.34), basaltMat);
  spout.position.set(1.05, 1.38, -1.65);
  g.add(yoniBase, yoniRim, spout);

  // Sculpted glossy black basalt Shivling + rounded dome top
  const lingBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.41, 0.95, 24), basaltMat);
  lingBody.position.set(0, 1.92, -1.65);
  const lingTop = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16), basaltMat);
  lingTop.position.set(0, 2.39, -1.65);
  g.add(lingBody, lingTop);

  // Classic white Tripundra three horizontal lines + red kumkum bindu facing front (+Z)
  [2.16, 2.25, 2.34].forEach((ty) => {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.036, 0.04), chandanMat);
    line.position.set(0, ty, -1.255);
    g.add(line);
  });
  const bindu = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), kumkumMat);
  bindu.position.set(0, 2.25, -1.23);
  g.add(bindu);

  // Marigold & Belpatra floral garland around base of the lingam
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 7, 6),
      i % 3 === 0 ? belMat : marigoldMat
    );
    fl.position.set(Math.cos(a) * 0.62, 1.54, -1.65 + Math.sin(a) * 0.62);
    g.add(fl);
  }

  // Coiled bronze Nag (serpent) rising behind & curving over the Shivling
  const nagCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 1.52, -1.96),
    new THREE.Vector3(-0.26, 2.15, -2.14),
    new THREE.Vector3(0, 2.85, -2.02),
    new THREE.Vector3(0, 3.05, -1.65),
  ]);
  const nagBody = new THREE.Mesh(new THREE.TubeGeometry(nagCurve, 22, 0.075, 10, false), copperMat);
  const nagHood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), copperMat);
  nagHood.scale.set(1.25, 1.05, 0.42);
  nagHood.position.set(0, 3.02, -1.78);
  g.add(nagBody, nagHood);

  // Tall Brass Trishul (trident) with sacred red cloth tie on the left of the altar
  const trishul = new THREE.Group();
  trishul.position.set(-1.35, 1.0, -1.75);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 3.2, 8), goldMat);
  staff.position.y = 1.6;
  const centerProng = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.72, 6), goldMat);
  centerProng.position.y = 3.48;
  const sideBar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 6, 14, Math.PI), goldMat);
  sideBar.rotation.z = Math.PI;
  sideBar.position.y = 3.22;
  const lp = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.44, 6), goldMat);
  lp.position.set(-0.24, 3.42, 0);
  const rp = lp.clone();
  rp.position.x = 0.24;
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.05), kumkumMat);
  ribbon.position.set(0.12, 2.38, 0.04);
  ribbon.rotation.z = -0.35;
  trishul.add(staff, centerProng, sideBar, lp, rp, ribbon);
  g.add(trishul);

  // Overhead suspended copper Abhishek Kalash dripping gleaming water droplets
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.65, 6), goldMat);
  chain.position.set(0, 4.95, -1.65);
  const kalashPot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), copperMat);
  kalashPot.scale.set(1, 0.88, 1);
  kalashPot.position.set(0, 3.92, -1.65);
  const kalashRim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.18, 12), goldMat);
  kalashRim.position.set(0, 4.22, -1.65);
  g.add(chain, kalashPot, kalashRim);

  // Falling Abhishek water drop animation using steamPlume-style loop
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xbfe7fb, transparent: true, opacity: 0.72, depthWrite: false });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 7), dropMat);
  drop.scale.set(0.75, 1.4, 0.75);
  drop.position.set(0, 3.55, -1.65);
  g.add(drop);
  animatedProps.push({ type: 'waterDrop', mesh: drop, topY: 3.58, botY: 2.75, speed: 1.55 });

  // Peaceful resting Nandi bull statue in white marble facing the Shivling!
  const nandi = new THREE.Group();
  nandi.position.set(0, 0.28, 0.95);
  nandi.rotation.y = Math.PI;
  const nBody = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, 1.38), marbleMat);
  nBody.position.y = 0.42;
  const nHump = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), marbleMat);
  nHump.position.set(0, 0.78, 0.28);
  const nHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.68), marbleMat);
  nHead.position.set(0, 0.68, 0.86);
  nHead.rotation.x = 0.12;
  [-0.22, 0.22].forEach((hx) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), goldMat);
    horn.position.set(hx, 0.98, 0.72);
    horn.rotation.z = hx > 0 ? -0.32 : 0.32;
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), marbleMat);
    ear.position.set(hx * 1.4, 0.74, 0.68);
    nandi.add(horn, ear);
  });
  const nGarland = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.048, 6, 12), marigoldMat);
  nGarland.rotation.x = Math.PI / 2 - 0.3;
  nGarland.position.set(0, 0.64, 0.54);
  const nBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 1.65), new THREE.MeshStandardMaterial({ color: 0xc9b79f, roughness: 0.78 }));
  nBase.position.y = 0.11;
  nandi.add(nBase, nBody, nHump, nHead, nGarland);
  g.add(nandi);

  // Flanking brass diya lampstands with flickering flames
  [-1.95, 1.95].forEach((dx, idx) => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.88, 12), goldMat);
    stand.position.set(dx, 0.7, -1.0);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.12, 12), goldMat);
    dish.position.set(dx, 1.18, -1.0);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 7), flameMat);
    flame.position.set(dx, 1.38, -1.0);
    g.add(stand, dish, flame);
    animatedProps.push({ type: 'flameFlicker', mesh: flame, baseScale: 1, phase: idx * 2.0 });
  });

  // Soft warm sanctuary lighting
  const sanctKey = new THREE.PointLight(0xffdfb0, 6.2, 20, 1.3);
  sanctKey.position.set(0, 3.85, 0.25);
  const altarWarm = new THREE.PointLight(0xffc980, 3.6, 12, 1.35);
  altarWarm.position.set(0, 1.95, -0.45);
  g.add(sanctKey, altarWarm);
}

