import * as THREE from 'three';

/**
 * JAIUU & CO. ARMORY & BALLOON TARGET GALLERY
 * A richly detailed daylight heritage armory and carnival balloon-shooting gallery
 * located just north of the Windmill Quarter (open courtyard archway at x: -52..-41, z: 12.2).
 *
 * Includes 3 ultra-detailed, multi-part 3D firearms (reusable both on showroom racks
 * and equipped in Jeetu's hands) plus 40 floating balloon targets with instanced
 * confetti bursts and respawn timers. Zero violence, pure fairground balloon popping.
 * Crisp bright daylight PBR — zero fog, zero bloom, zero emissive glow.
 */
export const ARMORY_WEAPONS = {
  revolver: {
    id: 'revolver',
    name: 'Peacemaker .45 Revolver',
    shortName: 'Peacemaker .45',
    magSize: 6,
    fireCooldown: 0.34,
    recoil: 0.14,
    spread: 0.008,
    range: 85,
    pedestal: { x: -59.5, z: -6.2 },
    desc: 'Fluted 6-chamber cylinder with visible .45 brass rims & primers, octagonal barrel, ejector rod, loading gate & pearl grip.',
  },
  lever_rifle: {
    id: 'lever_rifle',
    name: 'Marigold .30-30 Lever Rifle',
    shortName: 'Lever Rifle',
    magSize: 8,
    fireCooldown: 0.42,
    recoil: 0.18,
    spread: 0.005,
    range: 110,
    pedestal: { x: -59.5, z: -9.4 },
    desc: 'Solid-brass receiver, side loading gate, twin barrel bands, tubular magazine, curved finger lever & carved walnut stock.',
  },
  bolt_rifle: {
    id: 'bolt_rifle',
    name: 'Precision .308 Bolt Rifle',
    shortName: 'Scoped Rifle',
    magSize: 5,
    fireCooldown: 0.62,
    recoil: 0.22,
    spread: 0.002,
    range: 150,
    pedestal: { x: -59.5, z: -12.6 },
    desc: 'Fluted free-float barrel, multi-port muzzle brake, brass telescopic scope with turrets, right-side bolt knob & bipod.',
  },
  derringer: {
    id: 'derringer',
    name: 'Brass Pocket Derringer',
    shortName: 'Derringer',
    magSize: 2,
    fireCooldown: 0.28,
    recoil: 0.11,
    spread: 0.011,
    range: 55,
    pedestal: { x: -55.8, z: -13.6 },
    desc: 'Twin over-under blued barrels, chamfered sight rib, solid-brass scroll frame, hinge pin, spur trigger & bird’s-head walnut grip.',
  },
  semi_pistol: {
    id: 'semi_pistol',
    name: 'Marigold Compact .380',
    shortName: 'Compact .380',
    magSize: 10,
    fireCooldown: 0.18,
    recoil: 0.09,
    spread: 0.007,
    range: 72,
    pedestal: { x: -55.8, z: -11.6 },
    desc: 'Two-tone serrated steel slide, brass chamber hood, 3-dot sights, accessory rail, slide lock, beavertail & diamond walnut grips.',
  },
  snub_revolver: {
    id: 'snub_revolver',
    name: 'Detective .38 Snub-Nose',
    shortName: 'Snub .38',
    magSize: 5,
    fireCooldown: 0.26,
    recoil: 0.13,
    spread: 0.01,
    range: 65,
    pedestal: { x: -55.8, z: -6.4 },
    desc: 'Compact 2-inch ribbed barrel, 5-chamber fluted cylinder with brass rims, red-ramp front sight, thumb latch & rosewood boot grip.',
  },
  target_revolver: {
    id: 'target_revolver',
    name: 'Gold Cup .22 Target Revolver',
    shortName: 'Target .22',
    magSize: 6,
    fireCooldown: 0.24,
    recoil: 0.075,
    spread: 0.003,
    range: 98,
    pedestal: { x: -55.8, z: -4.4 },
    desc: 'Ventilated-rib bull barrel, micro-adjustable target sights, fluted stainless cylinder, checkered spur hammer & ergonomic walnut grip.',
  },
  machine_gun: {
    id: 'machine_gun',
    name: 'Marigold M249 Range LMG',
    shortName: 'M249 LMG',
    magSize: 60,
    fireCooldown: 0.088,
    recoil: 0.068,
    spread: 0.014,
    range: 120,
    fullAuto: true,
    pedestal: { x: -62.6, z: -9.4 },
    desc: 'Perforated heat shield, linked brass 5.56 ammo belt, olive 200-rd drum, quick-change carry handle, folding bipod, open reflex optic & telescoping stock.',
  },
};

let _cachedGunTex = null;

/** Generate crisp cached procedural PBR CanvasTextures for brushed steel, heat shield slots, olive canvas, walnut grain & checkered grip. */
function getGunTextures() {
  if (_cachedGunTex) return _cachedGunTex;

  const makeTex = (w, h, draw, repeatX = 1, repeatY = 1) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    return tex;
  };

  // Brushed parkerized steel + micro bead-blast speckles
  const parkerizedMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2c323b';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const shade = 36 + ((y * 17) % 16);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
      ctx.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 1600; i++) {
      const px = (i * 73) % w;
      const py = (i * 137) % h;
      const b = i % 3 === 0 ? 74 : 26;
      ctx.fillStyle = `rgba(${b},${b + 4},${b + 8},0.28)`;
      ctx.fillRect(px, py, 2, 1);
    }
    // Crisp machined panel seam
    ctx.strokeStyle = 'rgba(180,192,205,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
  parkerizedMap.colorSpace = THREE.SRGBColorSpace;

  const parkerizedBump = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = 112 + ((y * 19) % 32);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 1400; i++) {
      const v = i % 2 === 0 ? 158 : 96;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect((i * 89) % w, (i * 53) % h, 2, 2);
    }
  });

  // Perforated heat-shield barrel jacket with oval cooling slots
  const heatShieldMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#363d47';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        const cx = col * 42 + (row % 2 ? 21 : 8);
        const cy = row * 32 + 16;
        ctx.fillStyle = '#0e1116';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(160,172,186,0.38)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }, 1, 2);
  heatShieldMap.colorSpace = THREE.SRGBColorSpace;

  // Olive-drab woven polymer/canvas ammo drum box with authentic yellow stencil
  const oliveBoxMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4f5d3e';
    ctx.fillRect(0, 0, w, h);
    // Ribbed molding bars & fabric weave
    for (let i = 0; i < h; i += 4) {
      ctx.fillStyle = i % 8 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, i, w, 2);
    }
    for (let x = 24; x < w; x += 48) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, 0, 5, h);
      ctx.fillStyle = 'rgba(210,220,185,0.08)';
      ctx.fillRect(x + 5, 0, 3, h);
    }
    ctx.strokeStyle = '#d4b55e';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 28, w - 36, h - 56);
    ctx.fillStyle = '#e7cf7a';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('5.56 BALL', w / 2, 108);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('200 RD LINK', w / 2, 146);
    ctx.fillText('RANGE SPEC', w / 2, 184);
  });
  oliveBoxMap.colorSpace = THREE.SRGBColorSpace;

  // Rich diamond-checkered dark rubber grip texture
  const checkeredMap = makeTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1d2026';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#383e49';
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
  }, 2, 2);
  checkeredMap.colorSpace = THREE.SRGBColorSpace;

  // Warm walnut wood grain
  const walnutMap = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#5c341d';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const wave = Math.sin(y * 0.14) * 14;
      ctx.strokeStyle = y % 6 === 0 ? 'rgba(38,18,8,0.42)' : 'rgba(130,78,42,0.28)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.33, y + wave, w * 0.66, y - wave, w, y);
      ctx.stroke();
    }
  });
  walnutMap.colorSpace = THREE.SRGBColorSpace;

  _cachedGunTex = { parkerizedMap, parkerizedBump, heatShieldMap, oliveBoxMap, checkeredMap, walnutMap };
  return _cachedGunTex;
}

/**
 * Build stylized, detailed two-handed Jeetu arms gripping the M249 LMG naturally in camera space.
 * Camera space: +X right, +Y up, -Z forward. Returns { group, setJacketColor(hex) }.
 */
export function buildJeetuArmPair(jacketColor = '#8d3048', skinColor = '#e3ac89') {
  const group = new THREE.Group();
  group.name = 'JeetuFpsArms';
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56, metalness: 0.02 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.68, metalness: 0.02 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0c756, roughness: 0.24, metalness: 0.88 });
  const nailMat = new THREE.MeshStandardMaterial({ color: 0xe68496, roughness: 0.35 });

  const makeArmSegment = (pStart, pEnd, rStart, rEnd, mat) => {
    const dir = new THREE.Vector3().subVectors(pEnd, pStart);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rEnd, rStart, len, 12), mat);
    m.position.copy(mid);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };

  const addHand = (pos, rot, fingerCurlDir = 1) => {
    const h = new THREE.Group();
    h.position.copy(pos);
    h.rotation.set(rot[0], rot[1], rot[2]);
    // Sculpted palm
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.044), skinMat);
    h.add(palm);
    // 4 curled fingers wrapping securely around pistol grip / foregrip
    for (let f = 0; f < 4; f++) {
      const fy = -0.024 + f * 0.0165;
      const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.028, 5, 8), skinMat);
      seg1.rotation.z = Math.PI / 2;
      seg1.position.set(fingerCurlDir * 0.036, fy, -0.016);
      const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.02, 5, 8), skinMat);
      seg2.position.set(fingerCurlDir * 0.052, fy, -0.032);
      seg2.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 6, 6), nailMat);
      tip.position.set(fingerCurlDir * 0.052, fy, -0.044);
      h.add(seg1, seg2, tip);
    }
    // Opposable thumb resting securely along frame
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.034, 5, 8), skinMat);
    thumb.position.set(-fingerCurlDir * 0.028, 0.036, -0.012);
    thumb.rotation.set(0.55, 0, -fingerCurlDir * 0.4);
    h.add(thumb);
    return h;
  };

  // --- RIGHT ARM: reaches from lower-right cleanly onto rear pistol grip & trigger ---
  const rShoulder = new THREE.Vector3(0.28, -0.34, 0.34);
  const rCuffPos = new THREE.Vector3(0.11, -0.145, 0.14);
  const rWristPos = new THREE.Vector3(0.068, -0.105, 0.095);
  const rHandPos = new THREE.Vector3(0.028, -0.072, 0.066);

  group.add(makeArmSegment(rShoulder, rCuffPos, 0.062, 0.048, sleeveMat));
  const rCuff = makeArmSegment(rCuffPos.clone().lerp(rShoulder, 0.14), rWristPos, 0.052, 0.044, cuffMat);
  const rBangle = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.0065, 8, 16), brassMat);
  rBangle.position.copy(rWristPos.clone().lerp(rHandPos, 0.38));
  rBangle.lookAt(rHandPos);
  group.add(rCuff, rBangle, makeArmSegment(rWristPos, rHandPos, 0.033, 0.03, skinMat));
  const rHand = addHand(rHandPos, [0.18, 0.25, -0.18], -1);
  // Trigger finger extended along guard
  const rTrigFinger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.048, 5, 8), skinMat);
  rTrigFinger.rotation.x = Math.PI / 2 - 0.12;
  rTrigFinger.position.set(0.026, -0.028, -0.015);
  group.add(rHand, rTrigFinger);

  // --- LEFT ARM: reaches across from lower-left to firmly cradle the forward handguard/rail ---
  const lShoulder = new THREE.Vector3(-0.31, -0.32, 0.26);
  const lCuffPos = new THREE.Vector3(-0.11, -0.125, -0.145);
  const lWristPos = new THREE.Vector3(-0.07, -0.092, -0.2);
  const lHandPos = new THREE.Vector3(-0.02, -0.068, -0.255);

  group.add(makeArmSegment(lShoulder, lCuffPos, 0.06, 0.047, sleeveMat));
  const lCuff = makeArmSegment(lCuffPos.clone().lerp(lShoulder, 0.14), lWristPos, 0.051, 0.043, cuffMat);
  const lBangle = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0065, 8, 16), brassMat);
  lBangle.position.copy(lWristPos.clone().lerp(lHandPos, 0.35));
  lBangle.lookAt(lHandPos);
  group.add(lCuff, lBangle, makeArmSegment(lWristPos, lHandPos, 0.032, 0.03, skinMat));
  const lHand = addHand(lHandPos, [0.15, -0.75, 1.38], 1);
  group.add(lHand);

  return {
    group,
    setJacketColor(hex) {
      if (hex) sleeveMat.color.set(hex);
    },
  };
}

/** Build a highly detailed, multi-part 3D model of any armory firearm (barrel points +Z). */
export function buildDetailedWeapon(id) {
  const g = new THREE.Group();
  const blued = new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.24, metalness: 0.88 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.32, metalness: 0.8 });
  const stainless = new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.2, metalness: 0.9 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.22, metalness: 0.92 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.54, metalness: 0.06 });
  const rosewood = new THREE.MeshStandardMaterial({ color: 0x4b1f1c, roughness: 0.44, metalness: 0.08 });
  const pearl = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.2, metalness: 0.14 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.88, metalness: 0.04 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x6ba7d4, roughness: 0.08, metalness: 0.45 });
  const sightDot = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.3, metalness: 0.05 });
  const redInsert = new THREE.MeshStandardMaterial({ color: 0xc92c2c, roughness: 0.35, metalness: 0.1 });

  const addScrew = (x, y, z, axis = 'x', r = 0.0038, len = 0.006, mat = brass) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
    if (axis === 'x') s.rotation.z = Math.PI / 2;
    else if (axis === 'z') s.rotation.x = Math.PI / 2;
    s.position.set(x, y, z);
    g.add(s);
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'x' ? len + 0.001 : r * 1.65, axis === 'y' ? len + 0.001 : 0.0014, axis === 'z' ? len + 0.001 : r * 0.4),
      rubber
    );
    slot.position.set(x, y, z);
    g.add(slot);
  };

  if (id === 'revolver') {
    // 1. Octagonal tapered blued-steel barrel + collar + crowned hollow bore
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.025, 0.026, 10), gunmetal);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.06, 0.086);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.28, 8), blued);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.06, 0.22);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 8, 14), stainless);
    crown.position.set(0, 0.06, 0.36);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.014, 10), rubber);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(0, 0.06, 0.358);
    // Front blade sight (brass-tipped ramp)
    const fSight = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.024, 0.024), blued);
    fSight.position.set(0, 0.083, 0.335);
    const fTip = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.008, 0.016), brass);
    fTip.position.set(0, 0.094, 0.335);
    // Right-side (in shooter's POV after Y=PI) ejector rod housing + knurled brass button
    const ejector = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.22, 8), gunmetal);
    ejector.rotation.x = Math.PI / 2;
    ejector.position.set(-0.015, 0.036, 0.2);
    const ejCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.016, 10), brass);
    ejCollar.rotation.x = Math.PI / 2;
    ejCollar.position.set(-0.015, 0.036, 0.095);
    const ejTip = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 10), brass);
    ejTip.rotation.x = Math.PI / 2;
    ejTip.position.set(-0.015, 0.036, 0.312);

    // 2. Receiver frame, top strap with notch rear sight, recoil shield & loading gate
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.068, 0.145), gunmetal);
    frame.position.set(0, 0.042, 0.02);
    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.12), blued);
    topStrap.position.set(0, 0.082, 0.02);
    for (const sx of [-0.012, 0.012]) {
      const notchSide = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, 0.016), blued);
      notchSide.position.set(sx, 0.091, -0.026);
      g.add(notchSide);
    }
    const recoilShield = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 14), gunmetal);
    recoilShield.rotation.x = Math.PI / 2;
    recoilShield.position.set(0, 0.044, -0.045);
    const loadingGate = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.024), brass);
    loadingGate.position.set(-0.024, 0.042, -0.03);
    loadingGate.rotation.z = -0.18;
    // Frame side micro-screws
    for (const sx of [-0.023, 0.023]) {
      addScrew(sx, 0.022, -0.012, 'x', 0.0036, 0.004);
      addScrew(sx, 0.056, -0.022, 'x', 0.0034, 0.004);
      addScrew(sx, 0.024, 0.056, 'x', 0.0032, 0.004);
    }

    // 3. Fluted 6-chamber revolving cylinder + center pin + 6 brass cartridge rims & silver primers!
    const cylGroup = new THREE.Group();
    cylGroup.position.set(0, 0.045, 0.028);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.072, 16), blued);
    cyl.rotation.x = Math.PI / 2;
    cylGroup.add(cyl);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.096, 10), brass);
    pin.rotation.x = Math.PI / 2;
    pin.position.z = 0.006;
    cylGroup.add(pin);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cx = Math.cos(a) * 0.0185;
      const cy = Math.sin(a) * 0.0185;
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.0086, 0.0086, 0.076, 10), brass);
      ch.rotation.x = Math.PI / 2;
      ch.position.set(cx, cy, 0);
      cylGroup.add(ch);
      const primer = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.078, 8), stainless);
      primer.rotation.x = Math.PI / 2;
      primer.position.set(cx, cy, -0.001);
      cylGroup.add(primer);
      const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.052, 6), rubber);
      flute.rotation.x = Math.PI / 2;
      flute.position.set(Math.cos(a + Math.PI / 6) * 0.031, Math.sin(a + Math.PI / 6) * 0.031, 0);
      cylGroup.add(flute);
      const stopNotch = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.004, 0.008), rubber);
      stopNotch.position.set(Math.cos(a) * 0.032, Math.sin(a) * 0.032, -0.018);
      cylGroup.add(stopNotch);
    }

    // 4. Spurred single-action hammer with fine checkering lines
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.048, 0.032), gunmetal);
    hammer.position.set(0, 0.075, -0.068);
    hammer.rotation.x = 0.45;
    const spur = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.01, 0.028), brass);
    spur.position.set(0, 0.097, -0.088);
    spur.rotation.x = -0.3;
    for (let k = 0; k < 3; k++) {
      const ser = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.002, 0.002), rubber);
      ser.position.set(0, 0.102 - k * 0.002, -0.082 - k * 0.006);
      g.add(ser);
    }

    // 5. Curved brass trigger guard & inner trigger blade
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0055, 8, 18, Math.PI * 1.15), brass);
    guard.rotation.y = Math.PI / 2;
    guard.rotation.z = Math.PI;
    guard.position.set(0, 0.005, 0.01);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.032, 0.01), blued);
    trigger.position.set(0, 0.004, 0.015);
    trigger.rotation.x = -0.25;

    // 6. Contoured ivory-pearl grip panels + brass backstrap + heel cap + medallion screws
    const gripFrame = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.144, 0.052), brass);
    gripFrame.position.set(0, -0.048, -0.085);
    gripFrame.rotation.x = 0.42;
    const gripL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.132, 0.048), pearl);
    gripL.position.set(-0.018, -0.05, -0.087);
    gripL.rotation.x = 0.42;
    const gripR = gripL.clone();
    gripR.position.x = 0.018;
    const heelCap = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.012, 0.058), brass);
    heelCap.position.set(0, -0.109, -0.114);
    heelCap.rotation.x = 0.42;
    addScrew(-0.025, -0.046, -0.086, 'x', 0.005, 0.004);
    addScrew(0.025, -0.046, -0.086, 'x', 0.005, 0.004);

    g.add(collar, barrel, crown, bore, fSight, fTip, ejector, ejCollar, ejTip, frame, topStrap, recoilShield, loadingGate, cylGroup, hammer, spur, guard, trigger, gripFrame, gripL, gripR, heelCap);
    g.scale.setScalar(1.35);
    return g;
  }

  if (id === 'derringer') {
    // Twin over-under pocket derringer with minute brass frame & hinge craftsmanship
    for (const by of [0.052, 0.084]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.0145, 0.19, 10), blued);
      b.rotation.x = Math.PI / 2;
      b.position.set(0, by, 0.105);
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0024, 8, 12), stainless);
      crown.position.set(0, by, 0.2);
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.012, 8), rubber);
      bore.rotation.x = Math.PI / 2;
      bore.position.set(0, by, 0.198);
      g.add(b, crown, bore);
    }
    // Center barrel web rib & front brass bead
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.188), blued);
    rib.position.set(0, 0.068, 0.105);
    const fBase = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.018), blued);
    fBase.position.set(0, 0.098, 0.182);
    const fBead = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), brass);
    fBead.position.set(0, 0.106, 0.182);
    // Brass break-action hinge block & pin
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.038, 12), brass);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, 0.036, 0.025);
    addScrew(-0.021, 0.036, 0.025, 'x', 0.005, 0.005, stainless);
    addScrew(0.021, 0.036, 0.025, 'x', 0.005, 0.005, stainless);
    // Sculpted solid-brass frame + engraved side medallions + barrel latch lever
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.068, 0.088), brass);
    frame.position.set(0, 0.052, -0.024);
    const scrollPlateL = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.046, 0.058), walnut);
    scrollPlateL.position.set(-0.018, 0.052, -0.024);
    const scrollPlateR = scrollPlateL.clone();
    scrollPlateR.position.x = 0.018;
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.034), blued);
    latch.position.set(-0.022, 0.066, 0.008);
    // Exposed checkered hammer + spur trigger (classic pocket derringer)
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.042, 0.024), blued);
    hammer.position.set(0, 0.088, -0.068);
    hammer.rotation.x = 0.55;
    const spur = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, 0.022), brass);
    spur.position.set(0, 0.106, -0.082);
    const spurTrg = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.026, 0.018), blued);
    spurTrg.position.set(0, 0.006, 0.0);
    spurTrg.rotation.x = 0.35;
    const trgHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.032, 10), brass);
    trgHousing.rotation.z = Math.PI / 2;
    trgHousing.position.set(0, 0.014, -0.002);
    // Bird's-head sculpted walnut grip + brass strap + bottom lanyard ring
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.104, 0.042), brass);
    strap.position.set(0, -0.018, -0.072);
    strap.rotation.x = 0.56;
    const gL = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.094, 0.039), rosewood);
    gL.position.set(-0.014, -0.02, -0.073);
    gL.rotation.x = 0.56;
    const gR = gL.clone();
    gR.position.x = 0.014;
    const buttBall = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), rosewood);
    buttBall.scale.set(0.95, 1.0, 1.15);
    buttBall.position.set(0, -0.06, -0.098);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0025, 6, 12), brass);
    ring.position.set(0, -0.083, -0.105);
    addScrew(-0.021, -0.022, -0.074, 'x', 0.0042, 0.004);
    addScrew(0.021, -0.022, -0.074, 'x', 0.0042, 0.004);
    // Rear notch sight
    for (const sx of [-0.008, 0.008]) {
      const rs = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.014), blued);
      rs.position.set(sx, 0.096, -0.016);
      g.add(rs);
    }

    g.add(rib, fBase, fBead, hinge, frame, scrollPlateL, scrollPlateR, latch, hammer, spur, spurTrg, trgHousing, strap, gL, gR, buttBall, ring);
    g.scale.setScalar(1.38);
    return g;
  }

  if (id === 'semi_pistol') {
    // Two-tone compact .380 semi-auto pistol with serrations, brass chamber hood & 3-dot sights
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.04, 0.24), blued);
    frame.position.set(0, 0.036, 0.06);
    // Lower dust-cover rail with 3 machined cross-slots
    const railBase = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.09), gunmetal);
    railBase.position.set(0, 0.012, 0.13);
    for (const rz of [0.105, 0.13, 0.155]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.005, 0.008), rubber);
      slot.position.set(0, 0.006, rz);
      g.add(slot);
    }
    // Brushed stainless beveled slide
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.042, 0.246), stainless);
    slide.position.set(0, 0.073, 0.056);
    const topBevel = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.244), stainless);
    topBevel.position.set(0, 0.096, 0.056);
    // 8 rear & 6 front machined cocking serrations on both sides
    for (let i = 0; i < 8; i++) {
      const sz = -0.048 + i * 0.0085;
      for (const sx of [-0.0195, 0.0195]) {
        const groove = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.032, 0.0035), rubber);
        groove.position.set(sx, 0.072, sz);
        g.add(groove);
      }
    }
    for (let i = 0; i < 6; i++) {
      const sz = 0.122 + i * 0.008;
      for (const sx of [-0.0195, 0.0195]) {
        const groove = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.03, 0.0035), rubber);
        groove.position.set(sx, 0.072, sz);
        g.add(groove);
      }
    }
    // Ejection port cutout showing gleaming brass chamber hood & external extractor claw (right side in POV)
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.02, 0.068), brass);
    port.position.set(-0.015, 0.079, 0.066);
    const portTop = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.006, 0.064), brass);
    portTop.position.set(-0.004, 0.096, 0.066);
    const extractor = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.038), blued);
    extractor.position.set(-0.02, 0.079, 0.018);
    // Crowned hollow muzzle & recoil spring guide rod
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 10), rubber);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(0, 0.073, 0.181);
    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0028, 8, 14), brass);
    muzzleRing.position.set(0, 0.073, 0.18);
    const guideRod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8), blued);
    guideRod.rotation.x = Math.PI / 2;
    guideRod.position.set(0, 0.048, 0.178);
    // Dovetail 3-dot sights (two rear white dots + front blade white dot facing shooter)
    const fSight = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.016, 0.016), blued);
    fSight.position.set(0, 0.106, 0.164);
    const fDot = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 8), sightDot);
    fDot.rotation.y = Math.PI;
    fDot.position.set(0, 0.108, 0.155);
    for (const sx of [-0.011, 0.011]) {
      const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.014, 0.016), blued);
      rPost.position.set(sx, 0.105, -0.056);
      const rDot = new THREE.Mesh(new THREE.CircleGeometry(0.0024, 8), sightDot);
      rDot.rotation.y = Math.PI;
      rDot.position.set(sx, 0.107, -0.0648);
      g.add(rPost, rDot);
    }
    // Bobbed skeleton hammer, beavertail, slide-stop lever, thumb safety & mag release
    const beavertail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.048), blued);
    beavertail.position.set(0, 0.044, -0.068);
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.026, 0.02), gunmetal);
    hammer.position.set(0, 0.068, -0.072);
    hammer.rotation.x = 0.52;
    const slideStop = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.01, 0.042), brass);
    slideStop.position.set(0.02, 0.05, 0.018);
    const safety = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.028), brass);
    safety.position.set(0.021, 0.05, -0.042);
    const magBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8), brass);
    magBtn.rotation.z = Math.PI / 2;
    magBtn.position.set(0.02, 0.008, -0.004);
    // Squared trigger guard + curved ribbed trigger shoe
    const guardBot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.078), blued);
    guardBot.position.set(0, -0.02, 0.048);
    const guardFront = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.044, 0.009), blued);
    guardFront.position.set(0, 0.002, 0.088);
    guardFront.rotation.x = -0.22;
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.032, 0.01), gunmetal);
    trigger.position.set(0, 0.004, 0.036);
    trigger.rotation.x = -0.26;
    // Angled grip frame, diamond-textured walnut panels, 4 hex brass screws & mag floorplate
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.145, 0.068), blued);
    grip.position.set(0, -0.042, -0.046);
    grip.rotation.x = 0.28;
    const panelL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.118, 0.056), walnut);
    panelL.position.set(-0.018, -0.042, -0.046);
    panelL.rotation.x = 0.28;
    const panelR = panelL.clone();
    panelR.position.x = 0.018;
    for (const sx of [-0.024, 0.024]) {
      addScrew(sx, -0.008, -0.036, 'x', 0.004, 0.004);
      addScrew(sx, -0.078, -0.056, 'x', 0.004, 0.004);
    }
    const magPlate = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.074), gunmetal);
    magPlate.position.set(0, -0.114, -0.066);
    magPlate.rotation.x = 0.28;

    g.add(frame, railBase, slide, topBevel, port, portTop, extractor, bore, muzzleRing, guideRod, fSight, fDot, beavertail, hammer, slideStop, safety, magBtn, guardBot, guardFront, trigger, grip, panelL, panelR, magPlate);
    g.scale.setScalar(1.36);
    return g;
  }

  if (id === 'snub_revolver') {
    // Compact 2-inch Detective .38 snub-nose revolver with full underlug & rosewood boot grip
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.125, 12), blued);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.062, 0.135);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.122), blued);
    rib.position.set(0, 0.078, 0.135);
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.118), gunmetal);
    lug.position.set(0, 0.04, 0.132);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0028, 8, 12), stainless);
    crown.position.set(0, 0.062, 0.198);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 10), rubber);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(0, 0.062, 0.196);
    // Ramped front sight with crisp red daylight insert facing shooter!
    const fRamp = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 0.028), blued);
    fRamp.position.set(0, 0.092, 0.178);
    const fRed = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.013, 0.004), redInsert);
    fRed.position.set(0, 0.094, 0.163);
    // Compact frame, sideplate screws, crane yoke & cylinder release thumb latch
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.066, 0.13), blued);
    frame.position.set(0, 0.042, 0.016);
    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.115), blued);
    topStrap.position.set(0, 0.08, 0.016);
    const release = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.018, 0.024), stainless);
    release.position.set(0.024, 0.056, -0.024);
    for (const sx of [-0.022, 0.022]) {
      addScrew(sx, 0.022, -0.014, 'x', 0.0036, 0.004, stainless);
      addScrew(sx, 0.054, -0.036, 'x', 0.0032, 0.004, stainless);
      addScrew(sx, 0.02, 0.046, 'x', 0.0034, 0.004, stainless);
    }
    // 5-chamber fluted compact cylinder with visible brass cartridge rims & primers
    const cylGroup = new THREE.Group();
    cylGroup.position.set(0, 0.045, 0.022);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.064, 15), gunmetal);
    cyl.rotation.x = Math.PI / 2;
    cylGroup.add(cyl);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.082, 8), stainless);
    pin.rotation.x = Math.PI / 2;
    cylGroup.add(pin);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const cx = Math.cos(a) * 0.0165;
      const cy = Math.sin(a) * 0.0165;
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0078, 0.068, 8), brass);
      ch.rotation.x = Math.PI / 2;
      ch.position.set(cx, cy, 0);
      cylGroup.add(ch);
      const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.07, 6), stainless);
      pr.rotation.x = Math.PI / 2;
      pr.position.set(cx, cy, -0.001);
      cylGroup.add(pr);
      const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.046, 6), rubber);
      flute.rotation.x = Math.PI / 2;
      flute.position.set(Math.cos(a + Math.PI / 5) * 0.0285, Math.sin(a + Math.PI / 5) * 0.0285, 0);
      cylGroup.add(flute);
    }
    // Bobbed hammer, trigger guard & double-action curved trigger
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.036, 0.024), stainless);
    hammer.position.set(0, 0.074, -0.056);
    hammer.rotation.x = 0.42;
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 8, 16, Math.PI * 1.15), brass);
    guard.rotation.y = Math.PI / 2;
    guard.rotation.z = Math.PI;
    guard.position.set(0, 0.006, 0.012);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.028, 0.01), stainless);
    trigger.position.set(0, 0.006, 0.016);
    trigger.rotation.x = -0.3;
    // Compact rounded rosewood boot grip with brass medallion & finger grooves
    const gripCore = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.114, 0.048), brass);
    gripCore.position.set(0, -0.034, -0.068);
    gripCore.rotation.x = 0.4;
    const gL = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.106, 0.045), rosewood);
    gL.position.set(-0.017, -0.036, -0.07);
    gL.rotation.x = 0.4;
    const gR = gL.clone();
    gR.position.x = 0.017;
    addScrew(-0.024, -0.028, -0.067, 'x', 0.0046, 0.004);
    addScrew(0.024, -0.028, -0.067, 'x', 0.0046, 0.004);

    g.add(barrel, rib, lug, crown, bore, fRamp, fRed, frame, topStrap, release, cylGroup, hammer, guard, trigger, gripCore, gL, gR);
    g.scale.setScalar(1.38);
    return g;
  }

  if (id === 'target_revolver') {
    // Precision stainless Gold Cup .22 target revolver with ventilated rib & adjustable match sights
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.34, 14), stainless);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.064, 0.25);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0028, 8, 14), blued);
    crown.position.set(0, 0.064, 0.42);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 10), rubber);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(0, 0.064, 0.418);
    // Ventilated top rib + 4 recessed vent cutouts + counterweighted full underlug
    const ribTop = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.01, 0.33), stainless);
    ribTop.position.set(0, 0.09, 0.25);
    for (let v = 0; v < 4; v++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.044), rubber);
      vent.position.set(0, 0.08, 0.13 + v * 0.072);
      g.add(vent);
    }
    const underlug = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.32), gunmetal);
    underlug.position.set(0, 0.04, 0.245);
    const ejTip = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 10), brass);
    ejTip.rotation.x = Math.PI / 2;
    ejTip.position.set(0, 0.036, 0.408);
    // High-profile Patridge target front sight + micro-adjustable rear sight with brass turrets
    const fSight = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.026, 0.026), blued);
    fSight.position.set(0, 0.106, 0.398);
    const fDot = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.014, 0.004), redInsert);
    fDot.position.set(0, 0.108, 0.384);
    const rBase = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.016, 0.048), blued);
    rBase.position.set(0, 0.094, -0.02);
    const rWind = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.048, 8), brass);
    rWind.rotation.z = Math.PI / 2;
    rWind.position.set(0, 0.095, -0.028);
    const rElev = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8), brass);
    rElev.position.set(0, 0.106, -0.008);
    // Stainless frame, sideplate screws, thumb latch & 6-chamber fluted match cylinder
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.068, 0.148), stainless);
    frame.position.set(0, 0.044, 0.02);
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.018, 0.026), brass);
    latch.position.set(0.025, 0.056, -0.026);
    for (const sx of [-0.023, 0.023]) {
      addScrew(sx, 0.022, -0.012, 'x', 0.0036, 0.004);
      addScrew(sx, 0.056, -0.034, 'x', 0.0032, 0.004);
      addScrew(sx, 0.022, 0.056, 'x', 0.0034, 0.004);
    }
    const cylGroup = new THREE.Group();
    cylGroup.position.set(0, 0.045, 0.028);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.074, 16), stainless);
    cyl.rotation.x = Math.PI / 2;
    cylGroup.add(cyl);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.094, 10), brass);
    pin.rotation.x = Math.PI / 2;
    cylGroup.add(pin);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.078, 8), brass);
      ch.rotation.x = Math.PI / 2;
      ch.position.set(Math.cos(a) * 0.018, Math.sin(a) * 0.018, 0);
      cylGroup.add(ch);
      const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.054, 6), gunmetal);
      flute.rotation.x = Math.PI / 2;
      flute.position.set(Math.cos(a + Math.PI / 6) * 0.031, Math.sin(a + Math.PI / 6) * 0.031, 0);
      cylGroup.add(flute);
    }
    // Checkered wide target hammer, brass trigger & ergonomic thumb-rest walnut target grip
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.05, 0.032), blued);
    hammer.position.set(0, 0.078, -0.068);
    hammer.rotation.x = 0.44;
    const spur = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.009, 0.028), brass);
    spur.position.set(0, 0.099, -0.09);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0055, 8, 18, Math.PI * 1.15), stainless);
    guard.rotation.y = Math.PI / 2;
    guard.rotation.z = Math.PI;
    guard.position.set(0, 0.005, 0.01);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.034, 0.011), brass);
    trigger.position.set(0, 0.004, 0.015);
    trigger.rotation.x = -0.25;
    const gripFrame = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.146, 0.054), stainless);
    gripFrame.position.set(0, -0.048, -0.086);
    gripFrame.rotation.x = 0.42;
    const gL = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.14, 0.052), walnut);
    gL.position.set(-0.019, -0.05, -0.088);
    gL.rotation.x = 0.42;
    const gR = gL.clone();
    gR.position.x = 0.019;
    const thumbRest = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.042), walnut);
    thumbRest.position.set(0.028, 0.008, -0.074);
    const palmShelf = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.014, 0.068), brass);
    palmShelf.position.set(0, -0.114, -0.118);
    palmShelf.rotation.x = 0.42;
    addScrew(-0.027, -0.046, -0.088, 'x', 0.0046, 0.004);
    addScrew(0.027, -0.046, -0.088, 'x', 0.0046, 0.004);

    g.add(barrel, crown, bore, ribTop, underlug, ejTip, fSight, fDot, rBase, rWind, rElev, frame, latch, cylGroup, hammer, spur, guard, trigger, gripFrame, gL, gR, thumbRest, palmShelf);
    g.scale.setScalar(1.3);
    return g;
  }

  if (id === 'lever_rifle') {
    // 1. Long tapered blued barrel + hollow bore + front brass bead + rear buckhorn leaf sight
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 10), blued);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.068, 0.42);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 10), rubber);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(0, 0.068, 0.731);
    const fSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.024, 0.02), blued);
    fSight.position.set(0, 0.09, 0.7);
    const fBead = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), brass);
    fBead.position.set(0, 0.102, 0.7);
    const rSight = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.036), blued);
    rSight.position.set(0, 0.088, 0.24);

    // 2. Full-length tubular magazine underneath + twin brass barrel bands
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.56, 8), gunmetal);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, 0.036, 0.39);
    const magCap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 8), brass);
    magCap.rotation.x = Math.PI / 2;
    magCap.position.set(0, 0.036, 0.672);
    for (const bz of [0.38, 0.58]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.072, 0.024), brass);
      band.position.set(0, 0.052, bz);
      g.add(band);
    }

    // 3. Burnished solid-brass receiver box + side loading gate + exposed hammer
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.082, 0.21), brass);
    receiver.position.set(0, 0.048, 0.015);
    const loadingGate = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.028, 0.056), blued);
    loadingGate.position.set(-0.028, 0.046, 0.035);
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.052, 0.026), blued);
    hammer.position.set(0, 0.088, -0.092);
    hammer.rotation.x = 0.52;

    // 4. Sculpted curved lever-action loop + trigger
    const leverLoop = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.007, 8, 16), brass);
    leverLoop.scale.set(0.45, 0.72, 1.55);
    leverLoop.rotation.y = Math.PI / 2;
    leverLoop.position.set(0, -0.012, -0.055);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.03, 0.012), blued);
    trigger.position.set(0, -0.002, -0.02);

    // 5. Carved walnut forearm & buttstock + curved brass crescent buttplate
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.054, 0.28), walnut);
    forearm.position.set(0, 0.032, 0.255);
    const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.052, 0.14), walnut);
    wrist.position.set(0, 0.018, -0.155);
    wrist.rotation.x = 0.22;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.118, 0.34), walnut);
    stock.position.set(0, -0.022, -0.36);
    stock.rotation.x = 0.12;
    const buttplate = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.126, 0.018), brass);
    buttplate.position.set(0, -0.042, -0.53);
    buttplate.rotation.x = 0.12;

    g.add(barrel, bore, fSight, fBead, rSight, magTube, magCap, receiver, loadingGate, hammer, leverLoop, trigger, forearm, wrist, stock, buttplate);
    return g;
  }

  if (id === 'machine_gun') {
    // ULTRA-DETAILED TEXTURED M249 RANGE LMG (barrel points +Z)
    const tx = getGunTextures();
    const parkMat = new THREE.MeshStandardMaterial({
      map: tx.parkerizedMap,
      bumpMap: tx.parkerizedBump,
      bumpScale: 0.004,
      roughness: 0.36,
      metalness: 0.82,
    });
    const shieldMat = new THREE.MeshStandardMaterial({
      map: tx.heatShieldMap,
      bumpMap: tx.parkerizedBump,
      bumpScale: 0.003,
      roughness: 0.34,
      metalness: 0.84,
      side: THREE.DoubleSide,
    });
    const oliveMat = new THREE.MeshStandardMaterial({
      map: tx.oliveBoxMap,
      roughness: 0.68,
      metalness: 0.08,
    });
    const gripTexMat = new THREE.MeshStandardMaterial({
      map: tx.checkeredMap,
      bumpMap: tx.checkeredMap,
      bumpScale: 0.006,
      roughness: 0.86,
      metalness: 0.08,
    });
    const walnutTexMat = new THREE.MeshStandardMaterial({
      map: tx.walnutMap,
      roughness: 0.5,
      metalness: 0.06,
    });
    const linkMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.42, metalness: 0.86 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xc27038, roughness: 0.24, metalness: 0.9 });
    const redDotMat = new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.2, metalness: 0.1 });
    const opticGlassMat = new THREE.MeshStandardMaterial({
      color: 0x86c4e8,
      roughness: 0.06,
      metalness: 0.25,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });

    // 1. Heavy fluted barrel, gas tube, gas regulator block & slotted birdcage flash hider
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 0.54, 14), parkMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.068, 0.44);
    const barrelCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.02, 0.072, 12), blued);
    barrelCrown.rotation.x = Math.PI / 2;
    barrelCrown.position.set(0, 0.068, 0.725);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.012, 0.04), rubber);
      slot.position.set(Math.cos(a) * 0.021, 0.068 + Math.sin(a) * 0.021, 0.73);
      slot.rotation.z = a;
      g.add(slot);
    }
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 10), rubber);
    bore.rotation.x = Math.PI / 2;
    bore.position.set(0, 0.068, 0.758);

    // Lower stainless gas piston tube + gas block + adjustable brass regulator collar
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.38, 12), stainless);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.026, 0.38);
    const gasBlock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.095, 0.056), parkMat);
    gasBlock.position.set(0, 0.054, 0.545);
    const gasDial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.032, 10), brass);
    gasDial.rotation.x = Math.PI / 2;
    gasDial.position.set(0, 0.026, 0.585);
    // Tall front protective sight wing tower + brass post
    const fTower = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.068, 0.034), parkMat);
    fTower.position.set(0, 0.118, 0.545);
    for (const wx of [-0.016, 0.016]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.032, 0.032), blued);
      ear.position.set(wx, 0.156, 0.545);
      g.add(ear);
    }
    const fPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.026, 6), brass);
    fPin.position.set(0, 0.15, 0.545);

    // 2. Perforated steel upper heat-shield shroud + quick-change carry handle with walnut grip
    const shroud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.039, 0.31, 16, 1, true, -Math.PI * 0.62, Math.PI * 1.24),
      shieldMat
    );
    shroud.rotation.x = Math.PI / 2;
    shroud.rotation.z = Math.PI;
    shroud.position.set(0, 0.068, 0.31);
    // Rear barrel lock collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.042, 0.03, 14), parkMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.068, 0.16);
    // Quick-change carry handle angled off right-top side
    const chBase = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.056), parkMat);
    chBase.position.set(-0.028, 0.1, 0.24);
    const chArm = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.12, 8), gunmetal);
    chArm.position.set(-0.056, 0.145, 0.255);
    chArm.rotation.z = 0.55;
    chArm.rotation.x = 0.28;
    const chGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.115, 12), walnutTexMat);
    chGrip.rotation.x = Math.PI / 2;
    chGrip.position.set(-0.082, 0.192, 0.275);
    const chEndF = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 12), brass);
    chEndF.rotation.x = Math.PI / 2;
    chEndF.position.set(-0.082, 0.192, 0.335);
    const chEndR = chEndF.clone();
    chEndR.position.z = 0.215;
    g.add(chBase, chArm, chGrip, chEndF, chEndR);

    // 3. Vented lower quad-rail handguard + textured ladder rail covers + angled tactical foregrip
    const hGuard = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.058, 0.34), parkMat);
    hGuard.position.set(0, 0.014, 0.31);
    for (let rz = 0.16; rz <= 0.45; rz += 0.028) {
      const picBot = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.01, 0.013), gunmetal);
      picBot.position.set(0, -0.018, rz);
      g.add(picBot);
      for (const sx of [-0.04, 0.04]) {
        const picS = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.024, 0.013), gripTexMat);
        picS.position.set(sx, 0.016, rz);
        g.add(picS);
      }
    }
    const foreGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.118, 12), gripTexMat);
    foreGrip.position.set(0, -0.076, 0.355);
    foreGrip.rotation.x = 0.14;
    const fgCap = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.019, 0.016, 12), brass);
    fgCap.position.set(0, -0.135, 0.363);
    fgCap.rotation.x = 0.14;

    // 4. Folding front tactical bipod with spring pivot hinges, ribbed legs & rubber claw feet
    const bipodCollar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.054), parkMat);
    bipodCollar.position.set(0, -0.008, 0.505);
    for (const sx of [-1, 1]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 8), brass);
      hinge.rotation.x = Math.PI / 2;
      hinge.position.set(sx * 0.028, -0.022, 0.505);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.25, 8), blued);
      leg.position.set(sx * 0.044, -0.06, 0.385);
      leg.rotation.x = Math.PI / 2 + 0.28;
      leg.rotation.z = sx * -0.14;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.036), rubber);
      foot.position.set(sx * 0.06, -0.095, 0.268);
      g.add(hinge, leg, foot);
    }

    // 5. Heavy stamped steel receiver housing with rivets, side charging handle, ejection cover & brass screws
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.104, 0.36), parkMat);
    receiver.position.set(0, 0.042, -0.015);
    // Longitudinal stamping reinforcement ribs on both flanks
    for (const sx of [-0.046, 0.046]) {
      const ribTop = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.014, 0.3), gunmetal);
      ribTop.position.set(sx, 0.078, -0.02);
      const ribMid = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.24), gunmetal);
      ribMid.position.set(sx, 0.026, -0.05);
      g.add(ribTop, ribMid);
      for (let rz = -0.16; rz <= 0.12; rz += 0.056) {
        addScrew(sx * 1.04, 0.06, rz, 'x', 0.004, 0.005, stainless);
        addScrew(sx * 1.04, 0.008, rz, 'x', 0.004, 0.005, brass);
      }
    }
    // Right-side (in shooter POV: -X) reciprocating bolt charging handle & dust cover
    const chSlot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.14), rubber);
    chSlot.position.set(-0.045, 0.048, -0.01);
    const chHandle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.02), gunmetal);
    chHandle.position.set(-0.064, 0.048, 0.038);
    const chKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.028, 10), gripTexMat);
    chKnob.position.set(-0.08, 0.048, 0.038);
    const ejPort = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.038, 0.082), rubber);
    ejPort.position.set(-0.045, 0.018, 0.04);
    const ejCover = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.034, 0.078), blued);
    ejCover.position.set(-0.052, -0.006, 0.04);
    ejCover.rotation.z = 0.65;

    // 6. Hinged top feed tray cover + full Picatinny rail + open-frame reflex red-dot optic!
    const feedCover = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.028, 0.25), parkMat);
    feedCover.position.set(0, 0.106, -0.018);
    for (const sx of [-0.036, 0.036]) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.028), brass);
      latch.position.set(sx, 0.108, -0.135);
      g.add(latch);
    }
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.23), blued);
    topRail.position.set(0, 0.125, -0.02);
    for (let pz = -0.12; pz <= 0.08; pz += 0.022) {
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.006, 0.01), gunmetal);
      lug.position.set(0, 0.132, pz);
      g.add(lug);
    }
    // Open Reflex Red-Dot Optic mounted crisp and low on feed cover rail
    const opticBase = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.018, 0.074), blued);
    opticBase.position.set(0, 0.142, -0.03);
    const opticHoodT = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.006, 0.052), parkMat);
    opticHoodT.position.set(0, 0.194, -0.022);
    for (const ox of [-0.022, 0.022]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.048, 0.052), parkMat);
      wall.position.set(ox, 0.17, -0.022);
      g.add(wall);
    }
    const opticLens = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.038), opticGlassMat);
    opticLens.position.set(0, 0.17, -0.002);
    const opticDot = new THREE.Mesh(new THREE.CircleGeometry(0.0032, 8), redDotMat);
    opticDot.rotation.y = Math.PI;
    opticDot.position.set(0, 0.17, -0.003);
    const opticWind = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8), brass);
    opticWind.rotation.z = Math.PI / 2;
    opticWind.position.set(-0.028, 0.144, -0.03);
    const opticElev = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8), brass);
    opticElev.position.set(0, 0.2, -0.026);
    g.add(opticBase, opticHoodT, opticLens, opticDot, opticWind, opticElev);

    // 7. Olive-Drab 200-round Ammo Drum Box (mounted below left-front) + DRAPED BRASS 5.56 LINKED AMMO BELT!
    const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.148, 0.132), oliveMat);
    ammoBox.position.set(0.022, -0.098, 0.038);
    const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.02, 0.136), linkMat);
    boxLid.position.set(0.022, -0.018, 0.038);
    const beltGroup = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const f = i / 8;
      // Graceful curved arc feeding out of ammo box top up the LEFT side (+X) into the feed tray
      const bx = 0.068 + Math.sin(f * Math.PI) * 0.038 - f * 0.02;
      const by = -0.018 + f * 0.102;
      const bz = 0.042 - f * 0.008;
      const round = new THREE.Group();
      round.position.set(bx, by, bz);
      round.rotation.z = -0.35 + f * 0.72;
      const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.0056, 0.0064, 0.048, 8), brass);
      casing.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0054, 0.02, 8), copperMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.033;
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.013, 0.016), linkMat);
      link.position.z = -0.004;
      round.add(casing, tip, link);
      beltGroup.add(round);
    }

    // 8. Lower trigger housing, cross-bolt brass safety, curved guard, checkered pistol grip
    const lowerRec = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.048, 0.17), parkMat);
    lowerRec.position.set(0, -0.024, -0.145);
    const safety = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.066, 8), brass);
    safety.rotation.z = Math.PI / 2;
    safety.position.set(0, -0.014, -0.115);
    const guardBot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.009, 0.072), blued);
    guardBot.position.set(0, -0.062, -0.095);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.036, 0.012), stainless);
    trigger.position.set(0, -0.044, -0.095);
    trigger.rotation.x = -0.25;
    const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.132, 0.062), gripTexMat);
    pistolGrip.position.set(0, -0.094, -0.175);
    pistolGrip.rotation.x = 0.34;
    const gripBase = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.014, 0.066), brass);
    gripBase.position.set(0, -0.156, -0.197);
    gripBase.rotation.x = 0.34;

    // 9. Telescoping paratrooper dual-rail buttstock, cheek rest, sling swivel & ribbed rubber buttpad
    const stockHinge = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.088, 0.056), parkMat);
    stockHinge.position.set(0, 0.036, -0.215);
    for (const sx of [-0.024, 0.024]) {
      const railRod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.25, 10), stainless);
      railRod.rotation.x = Math.PI / 2;
      railRod.position.set(sx, 0.038, -0.35);
      g.add(railRod);
    }
    const cheekRest = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.036, 0.17), gripTexMat);
    cheekRest.position.set(0, 0.068, -0.355);
    const buttMain = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.142, 0.042), parkMat);
    buttMain.position.set(0, 0.01, -0.475);
    const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.148, 0.024), gripTexMat);
    buttPad.position.set(0, 0.01, -0.502);
    const slingLoop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0038, 6, 12), brass);
    slingLoop.position.set(0.034, 0.02, -0.455);
    slingLoop.rotation.y = Math.PI / 2;

    g.add(
      barrel, barrelCrown, bore, gasTube, gasBlock, gasDial, fTower, fPin,
      shroud, collar, hGuard, foreGrip, fgCap, bipodCollar,
      receiver, chSlot, chHandle, chKnob, ejPort, ejCover,
      feedCover, topRail, ammoBox, boxLid, beltGroup,
      lowerRec, safety, guardBot, trigger, pistolGrip, gripBase,
      stockHinge, cheekRest, buttMain, buttPad, slingLoop
    );
    g.scale.setScalar(1.06);
    return g;
  }

  // 3. Precision .308 Scoped Bolt-Action Rifle
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.68, 12), blued);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.068, 0.48);
  // Machined multi-port muzzle brake
  const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.072, 10), gunmetal);
  brake.rotation.x = Math.PI / 2;
  brake.position.set(0, 0.068, 0.84);
  for (const pz of [0.825, 0.855]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.012), rubber);
    slot.position.set(0, 0.068, pz);
    g.add(slot);
  }
  // Cylindrical receiver + swept bolt handle & sphere knob
  const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 12), gunmetal);
  rec.rotation.x = Math.PI / 2;
  rec.position.set(0, 0.068, 0.04);
  const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8), brass);
  boltStem.rotation.z = Math.PI / 2;
  boltStem.position.set(-0.04, 0.068, -0.02);
  const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), brass);
  boltKnob.position.set(-0.072, 0.062, -0.022);
  // Top Picatinny rail + dual scope rings
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.2), blued);
  rail.position.set(0, 0.098, 0.045);
  for (const rz of [-0.01, 0.1]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 12), gunmetal);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.128, rz);
    g.add(ring);
  }
  // Multi-tube brass/blued Telescopic Sight with turrets & daylight glass lenses
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.28, 12), blued);
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.position.set(0, 0.132, 0.045);
  const objBell = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.1, 14), blued);
  objBell.rotation.x = Math.PI / 2;
  objBell.position.set(0, 0.132, 0.215);
  const eyeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.075, 14), blued);
  eyeBell.rotation.x = Math.PI / 2;
  eyeBell.position.set(0, 0.132, -0.115);
  const lensF = new THREE.Mesh(new THREE.CircleGeometry(0.029, 12), glass);
  lensF.position.set(0, 0.132, 0.266);
  const lensR = new THREE.Mesh(new THREE.CircleGeometry(0.023, 12), glass);
  lensR.rotation.y = Math.PI;
  lensR.position.set(0, 0.132, -0.153);
  const elevTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 10), brass);
  elevTurret.position.set(0, 0.158, 0.045);
  const windTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 10), brass);
  windTurret.rotation.z = Math.PI / 2;
  windTurret.position.set(0.026, 0.132, 0.045);
  // Chassis forearm, detachable box mag, pistol grip & adjustable cheek-rest stock
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.062, 0.44), walnut);
  chassis.position.set(0, 0.026, 0.18);
  const boxMag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.078, 0.088), blued);
  boxMag.position.set(0, -0.025, 0.06);
  const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.12, 0.05), rubber);
  pGrip.position.set(0, -0.045, -0.1);
  pGrip.rotation.x = 0.28;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.105, 0.34), walnut);
  stock.position.set(0, 0.015, -0.32);
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.034, 0.18), rubber);
  cheek.position.set(0, 0.072, -0.29);
  const recoilPad = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.116, 0.026), rubber);
  recoilPad.position.set(0, 0.014, -0.5);
  // Folding front tactical bipod legs
  const bipodMount = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.028, 0.046), gunmetal);
  bipodMount.position.set(0, -0.014, 0.38);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.22, 8), blued);
    leg.position.set(sx * 0.065, -0.095, 0.42);
    leg.rotation.z = sx * 0.42;
    leg.rotation.x = 0.25;
    g.add(leg);
  }
  g.add(barrel, brake, rec, boltStem, boltKnob, rail, scopeTube, objBell, eyeBell, lensF, lensR, elevTurret, windTurret, chassis, boxMag, pGrip, stock, cheek, recoilPad, bipodMount);
  return g;
}

export class ArmoryBuilder {
  constructor(venue) {
    this.v = venue;
    this.pbr = venue.pbr;
    this.root = venue.root;
    this.group = new THREE.Group();
    this.group.name = 'JaiuuArmoryAndGallery';
    this.balloons = []; // { id, x, y, z, baseY, phase, mesh, stringMesh, popped, respawnTimer }
    this.confetti = null;
    this.confettiData = [];
    this._confettiCursor = 0;
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
    this.poppedTotal = 0;
  }

  _col(x0, x1, z0, z1, y0 = 0, y1 = 5.0, blockCam = true, tag = '') {
    this.v._addCol(x0, x1, z0, z1, y0, y1, blockCam, tag);
  }

  build() {
    this._buildArmoryCourtyard();
    this._buildArmoryBuilding();
    this._buildArmoryInterior();
    this._buildBalloonRange();
    this._buildTownBalloons();
    this._buildPopConfettiPool();
    this.root.add(this.group);
    return this;
  }

  _buildArmoryCourtyard() {
    // Wide cobblestone path connecting Windmill Quarter (z: 12.2) straight to Armory & Gallery!
    const stone = this.pbr.footpathFlagstone([10, 10], '#b8aa92');
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), stone);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-51.5, -0.008, -5.5);
    pad.receiveShadow = true;
    this.group.add(pad);

    // Warm brick walk right from the NW gateway (x: -52..-41, z: 12.2)
    const walk = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 16),
      this.pbr.cobblestoneLane([4, 5], '#746a5f')
    );
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(-46.5, -0.004, 4.8);
    walk.receiveShadow = true;
    this.group.add(walk);

    // Welcome Timber & Brass Sign Arch at the NW Armory Gateway (x: -46.5, z: 12.2)
    const wood = this.pbr.woodPlanks('#4f311c', [1, 2]);
    for (const sx of [-5.2, 5.2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.4, 0.55), wood);
      p.position.set(-46.5 + sx, 2.7, 12.2);
      p.castShadow = true;
      this.group.add(p);
    }
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 1.35, 0.36),
      this.pbr.signTexture('JAIUU & CO. ARMORY', {
        bg: '#1c2a3a',
        fg: '#f7e5b4',
        sub: 'SPORTING ARMS · BALLOON TARGET GALLERY',
        border: '#d9a43d',
        width: 640,
        height: 128,
      })
    );
    sign.position.set(-46.5, 5.3, 12.2);
    this.group.add(sign);

    // Low perimeter stone garden wall framing the Armory Courtyard (leaves wide south entry open!)
    const wall = this.pbr.dressedStone('#c9bda8', [8, 1]);
    const addWall = (w, d, cx, cz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.3, d), wall);
      m.position.set(cx, 0.65, cz);
      m.receiveShadow = true;
      this.group.add(m);
      this._col(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, 0, 2.2, true);
    };
    addWall(35.0, 0.9, -51.5, -23.0);
    addWall(0.9, 35.0, -68.8, -5.5);
    addWall(0.9, 35.0, -34.2, -5.5);
  }

  _buildArmoryBuilding() {
    // Grand Stone & Timber Armory Showroom: x: -66..-52, z: -17..-1, wide 4m doorway facing East (+X) at z: -9.0
    const stone = this.pbr.dressedStone('#d4cab6', [4, 2]);
    const timber = this.pbr.halfTimberWall('#efe4ce', '#3b2416', [3, 2]);
    const roof = this.pbr.roofTiles('#3a4858', [5, 3]);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 16),
      this.pbr.parquetFloor('#5d3c23', [5, 6])
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-59.0, 0.015, -9.0);
    floor.receiveShadow = true;
    this.group.add(floor);

    // Crimson & gold heraldic runner rug inside showroom
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 4.6),
      this.pbr.fabric('#7c1e28')
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-58.2, 0.025, -9.0);
    this.group.add(rug);

    const addBoxWall = (w, h, d, cx, cy, cz, mat, collide = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(cx, cy, cz);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
      if (collide) {
        this._col(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, 0, h, true);
      }
    };

    // Back West wall, North wall, South wall
    addBoxWall(0.55, 5.2, 16.0, -66.0, 2.6, -9.0, stone);
    addBoxWall(14.0, 5.2, 0.55, -59.0, 2.6, -17.0, stone);
    addBoxWall(14.0, 5.2, 0.55, -59.0, 2.6, -1.0, stone);
    // East front wall with wide-open 4.4 m doorway centered at z = -9.0 (-11.2..-6.8)
    addBoxWall(0.55, 5.2, 5.8, -52.0, 2.6, -14.1, timber);
    addBoxWall(0.55, 5.2, 5.8, -52.0, 2.6, -3.9, timber);
    // Header lintel above doorway + crisp facade sign
    addBoxWall(0.6, 1.5, 4.8, -52.0, 4.45, -9.0, timber, false);
    const doorSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.05),
      this.pbr.signTexture('ARMORY SHOWROOM', {
        bg: '#1c2a3a',
        fg: '#f7e5b4',
        sub: 'FREE TARGET ARMS & AMMO',
        border: '#d9a43d',
        width: 512,
        height: 112,
      })
    );
    doorSign.rotation.y = Math.PI / 2;
    doorSign.position.set(-51.66, 4.35, -9.0);
    this.group.add(doorSign);

    // Pitched slate roof covering the armory
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.32, 17.6), roof);
    roofL.position.set(-62.5, 6.2, -9.0);
    roofL.rotation.z = 0.28;
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.32, 17.6), roof);
    roofR.position.set(-55.5, 6.2, -9.0);
    roofR.rotation.z = -0.28;
    this.group.add(roofL, roofR);

    // Brass lantern sconces flanking the showroom doorway
    for (const lz of [-11.8, -6.2]) {
      const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 8), this.pbr.brass());
      lan.position.set(-51.45, 3.0, lz);
      this.group.add(lan);
    }
  }

  _buildArmoryInterior() {
    const walnut = this.pbr.woodPlanks('#4f2c18', [2, 2]);
    const brass = this.pbr.brass();
    const greenFelt = this.pbr.fabric('#1d4b36');
    const crateMat = this.pbr.woodPlanks('#6d512d', [1, 1]);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xdbeaf5,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.36,
    });

    // 1. 3 Velvet Pickup Pedestals displaying each ultra-detailed firearm!
    Object.values(ARMORY_WEAPONS).forEach((w) => {
      const p = new THREE.Group();
      p.position.set(w.pedestal.x, 0, w.pedestal.z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.92, 1.55), walnut);
      base.position.y = 0.46;
      base.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 1.62), brass);
      trim.position.y = 0.94;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.05, 1.42), greenFelt);
      pad.position.y = 0.98;
      // Display stand weapon scaled generously so every screw, flute & lens pops!
      const gun = buildDetailedWeapon(w.id);
      gun.scale.multiplyScalar(1.38);
      gun.position.set(0, 1.24, 0.0);
      gun.rotation.set(0, 0.35, 0.12);
      gun.userData.dynamic = true;
      p.add(base, trim, pad, gun);
      // Small brass nameplate card on front of pedestal
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(1.28, 0.32),
        this.pbr.signTexture(w.shortName.toUpperCase(), {
          bg: '#1c2a3a',
          fg: '#f7e5b4',
          border: '#d9a43d',
          width: 256,
          height: 64,
        })
      );
      plate.rotation.y = Math.PI / 2;
      plate.position.set(0.59, 0.72, 0);
      p.add(plate);
      this.group.add(p);
      this._col(w.pedestal.x - 0.58, w.pedestal.x + 0.58, w.pedestal.z - 0.78, w.pedestal.z + 0.78, 0, 1.2, false);
    });

    // 2. Floor-to-ceiling Walnut Gun Rack along the West wall loaded with display rifles & handguns!
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 11.8), walnut);
    rack.position.set(-65.35, 1.8, -9.0);
    this.group.add(rack);
    const rackIds = ['machine_gun', 'lever_rifle', 'bolt_rifle', 'target_revolver', 'revolver', 'semi_pistol', 'snub_revolver', 'derringer'];
    rackIds.forEach((rid, i) => {
      const m = buildDetailedWeapon(rid);
      m.position.set(-64.95, 1.9, -13.9 + i * 1.4);
      m.rotation.set(Math.PI / 2 - 0.15, Math.PI / 2, 0);
      m.scale.multiplyScalar(rid === 'machine_gun' ? 1.05 : 1.25);
      this.group.add(m);
    });

    // 3. Glass-Topped Brass Counter & Ammo Showcase along North wall (+ brass cartridge displays & speedloaders!)
    const counter = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.92, 1.15), walnut);
    counter.position.set(-59.0, 0.46, -15.4);
    const glassTop = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.28, 1.05), glassMat);
    glassTop.position.set(-59.0, 1.06, -15.4);
    this.group.add(counter, glassTop);
    const ammoLabels = ['.45 COLT', '.38 SPL', '.380 ACP', '.22 LR', '.30-30 WIN', '.308 MATCH'];
    for (let i = 0; i < 6; i++) {
      const ammoBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.22, 0.42),
        this.pbr.signTexture(ammoLabels[i], {
          bg: i % 2 === 0 ? '#7c2426' : '#234232',
          fg: '#f7e5b4',
          border: '#cfa042',
          width: 192,
          height: 72,
        })
      );
      ammoBox.position.set(-62.2 + i * 1.25, 1.03, -15.55);
      this.group.add(ammoBox);
    }
    // Tiny standing brass cartridges & revolver speedloader rings inside glass case
    const cBrass = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.22, metalness: 0.92 });
    const cCopper = new THREE.MeshStandardMaterial({ color: 0xb86d3b, roughness: 0.28, metalness: 0.88 });
    for (let r = 0; r < 10; r++) {
      const cx = -61.8 + r * 0.62;
      const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.09, 8), cBrass);
      casing.position.set(cx, 0.965, -15.1);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.04, 8), cCopper);
      tip.position.set(cx, 1.03, -15.1);
      this.group.add(casing, tip);
    }

    // 4. Stacked Ammunition Crates & Refill Station along South wall (-57.5, -2.5)
    for (let c = 0; c < 4; c++) {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.85), crateMat);
      cr.position.set(-62.8 + (c % 2) * 1.25, 0.36 + (c >= 2 ? 0.72 : 0), -2.4);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.88), brass);
      band.position.copy(cr.position);
      this.group.add(cr, band);
    }
    const ammoSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.52, 0.08),
      this.pbr.signTexture('AMMO CRATES · REFILL', {
        bg: '#234232',
        fg: '#f7e5b4',
        border: '#cfa042',
        width: 320,
        height: 80,
      })
    );
    ammoSign.position.set(-62.2, 2.05, -1.65);
    this.group.add(ammoSign);
    this._col(-63.5, -60.8, -3.0, -1.8, 0, 1.5, false);

    // 5. Gunsmith Workbench on South-East side with brass vise & oil can
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.92, 1.1), walnut);
    bench.position.set(-55.6, 0.46, -2.5);
    const vise = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.26), brass);
    vise.position.set(-56.6, 1.04, -2.5);
    const oilCan = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.26, 10), brass);
    oilCan.position.set(-54.8, 1.05, -2.5);
    this.group.add(bench, vise, oilCan);
    this._col(-57.5, -53.7, -3.1, -1.9, 0, 1.2, false);

    // Hanging framed blue-steel blueprint plaque above counter
    const bp = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.8),
      this.pbr.signTexture('HERITAGE SCHEMATICS', {
        bg: '#1c3f63',
        fg: '#f0f5fa',
        sub: 'PRECISION RIFLING · BALANCED ACTIONS',
        border: '#f0f5fa',
        width: 512,
        height: 224,
      })
    );
    bp.position.set(-59.0, 3.15, -16.65);
    this.group.add(bp);
  }

  _addBalloon(id, x, y, z, colorHex, rangeTarget = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.userData.dynamic = true;
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.22, metalness: 0.08 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(rangeTarget ? 0.44 : 0.48, 12, 10), mat);
    bulb.scale.set(0.92, 1.18, 0.92);
    bulb.userData.dynamic = true;
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 8), mat);
    knot.position.y = -0.54;
    knot.rotation.x = Math.PI;
    knot.userData.dynamic = true;
    const strLen = Math.max(0.4, y - 0.55);
    const stringMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, strLen, 0.018),
      new THREE.MeshBasicMaterial({ color: 0xe6e0d4 })
    );
    stringMesh.position.y = -0.56 - strLen / 2;
    stringMesh.userData.dynamic = true;
    g.add(bulb, knot, stringMesh);
    this.group.add(g);
    this.balloons.push({
      id,
      x,
      y,
      z,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
      radius: rangeTarget ? 0.62 : 0.68,
      mesh: g,
      popped: false,
      respawnTimer: 0,
    });
  }

  _buildBalloonRange() {
    const wood = this.pbr.woodPlanks('#5c391f', [2, 1]);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.95, 0.55), wood);
    rail.position.set(-42.5, 0.48, -1.5);
    rail.receiveShadow = true;
    this.group.add(rail);
    const rSign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.95, 0.2),
      this.pbr.signTexture('BALLOON TARGET GALLERY', {
        bg: '#a8222e',
        fg: '#fff8ec',
        sub: 'CLICK OR PRESS F TO SHOOT · R RELOAD',
        border: '#f5be38',
        width: 512,
        height: 112,
      })
    );
    rSign.position.set(-42.5, 3.6, -21.2);
    this.group.add(rSign);

    const colors = [0xe63946, 0xf5be38, 0x2a9d8f, 0x457b9d, 0x9b5de5, 0xff6f91];
    // 18 staggered range balloons in 3 crisp rows!
    let idx = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        this._addBalloon(
          `range_${idx}`,
          -47.2 + col * 1.9,
          1.9 + row * 1.25,
          -9.5 - row * 4.5,
          colors[(idx + row) % colors.length],
          true
        );
        idx++;
      }
    }
  }

  _buildTownBalloons() {
    const colors = [0xe63946, 0xf5be38, 0x2a9d8f, 0x457b9d, 0x9b5de5, 0xff6f91];
    const spots = [
      // Marigold Lane
      [-16, 3.2, 26], [-8, 3.6, 34], [8, 3.4, 26], [18, 3.2, 34], [28, 3.5, 29],
      // Windmill Quarter
      [-44, 3.6, 23], [-54, 4.0, 26], [-64, 3.4, 36],
      // Festival Carousel Square
      [-16, 3.4, 58], [-12, 4.2, 68], [6, 3.6, 58], [10, 4.0, 72],
      // East Canal Bridge & Rose Park
      [48, 3.6, 24], [60, 4.2, 30], [70, 3.5, 32], [45, 3.8, -6], [51, 3.4, 2],
      // Grand Prix Main Straight Overlook
      [-14, 3.8, 86], [24, 3.8, 86],
    ];
    spots.forEach(([x, y, z], i) => {
      this._addBalloon(`town_${i}`, x, y, z, colors[i % colors.length], false);
    });
  }

  _buildPopConfettiPool() {
    const count = 120;
    const geo = new THREE.PlaneGeometry(0.18, 0.12);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.confetti = new THREE.InstancedMesh(geo, mat, count);
    this.confetti.userData.dynamic = true;
    this.confetti.frustumCulled = false;
    const cols = [0xf2b724, 0xe63946, 0x2a9d8f, 0x457b9d, 0xff6f91, 0xfaf6ee];
    this._dummy.scale.setScalar(0);
    this._dummy.updateMatrix();
    for (let i = 0; i < count; i++) {
      this._tmpColor.setHex(cols[i % cols.length]);
      this.confetti.setColorAt(i, this._tmpColor);
      this.confetti.setMatrixAt(i, this._dummy.matrix);
      this.confettiData.push({ x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    if (this.confetti.instanceColor) this.confetti.instanceColor.needsUpdate = true;
    this.group.add(this.confetti);
  }

  spawnPopBurst(x, y, z) {
    if (!this.confetti) return;
    for (let k = 0; k < 14; k++) {
      const p = this.confettiData[this._confettiCursor];
      this._confettiCursor = (this._confettiCursor + 1) % this.confettiData.length;
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(a) * spd;
      p.vy = 1.4 + Math.random() * 2.6;
      p.vz = Math.sin(a) * spd;
      p.life = 0.8 + Math.random() * 0.45;
    }
  }

  /** Cast a ray from origin along direction against all active unpopped balloons. */
  raycastBalloon(origin, dir, maxRange = 120) {
    let best = null;
    let bestT = maxRange;
    for (let i = 0; i < this.balloons.length; i++) {
      const b = this.balloons[i];
      if (b.popped) continue;
      const ocX = b.x - origin.x;
      const ocY = b.y - origin.y;
      const ocZ = b.z - origin.z;
      const tca = ocX * dir.x + ocY * dir.y + ocZ * dir.z;
      if (tca < 0 || tca > bestT) continue;
      const d2 = ocX * ocX + ocY * ocY + ocZ * ocZ - tca * tca;
      const hitR = b.radius + 0.14; // slightly generous carnival hitbox
      if (d2 <= hitR * hitR) {
        bestT = tca;
        best = b;
      }
    }
    if (best) {
      best.popped = true;
      best.respawnTimer = 14.0;
      best.mesh.visible = false;
      this.poppedTotal += 1;
      this.spawnPopBurst(best.x, best.y, best.z);
    }
    return best;
  }

  update(dt, t) {
    for (let i = 0; i < this.balloons.length; i++) {
      const b = this.balloons[i];
      if (b.popped) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.popped = false;
          b.mesh.visible = true;
        }
      } else {
        b.y = b.baseY + Math.sin(t * 1.9 + b.phase) * 0.16;
        b.mesh.position.y = b.y;
        b.mesh.rotation.z = Math.sin(t * 1.4 + b.phase) * 0.08;
      }
    }
    if (this.confetti) {
      let dirty = false;
      for (let i = 0; i < this.confettiData.length; i++) {
        const p = this.confettiData[i];
        if (p.life > 0) {
          p.life -= dt;
          p.vy -= 5.8 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const sc = p.life > 0.02 ? Math.min(1, p.life * 2.2) : 0;
          this._dummy.position.set(p.x, p.y, p.z);
          this._dummy.rotation.set(t * 6 + i, t * 4, i);
          this._dummy.scale.setScalar(sc);
          this._dummy.updateMatrix();
          this.confetti.setMatrixAt(i, this._dummy.matrix);
          dirty = true;
        }
      }
      if (dirty) this.confetti.instanceMatrix.needsUpdate = true;
    }
  }
}
