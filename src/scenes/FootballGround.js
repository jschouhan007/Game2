import * as THREE from 'three';

function createPitchTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Lush mowed alternating green turf stripes
  const stripes = 12;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f7f38' : '#3a9142';
    ctx.fillRect(i * sw, 0, sw + 1, c.height);
  }

  // Crisp white chalk pitch markings
  ctx.strokeStyle = 'rgba(255, 255, 250, 0.92)';
  ctx.lineWidth = 4;
  const pad = 18;
  ctx.strokeRect(pad, pad, c.width - pad * 2, c.height - pad * 2);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(c.width / 2, pad);
  ctx.lineTo(c.width / 2, c.height - pad);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.width / 2, c.height / 2, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fffef8';
  ctx.beginPath();
  ctx.arc(c.width / 2, c.height / 2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right Penalty boxes
  const boxW = 72;
  const boxH = 166;
  const gW = 28;
  const gH = 92;
  ctx.strokeRect(pad, c.height / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(c.width - pad - boxW, c.height / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(pad, c.height / 2 - gH / 2, gW, gH);
  ctx.strokeRect(c.width - pad - gW, c.height / 2 - gH / 2, gW, gH);

  // Penalty spots
  ctx.beginPath();
  ctx.arc(pad + 50, c.height / 2, 3.5, 0, Math.PI * 2);
  ctx.arc(c.width - pad - 50, c.height / 2, 3.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoccerBallTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fafaf8';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#18181b';
  const spots = [
    [32, 32], [96, 28], [160, 34], [224, 30],
    [64, 68], [128, 64], [192, 70], [16, 72],
    [36, 102], [102, 100], [168, 102], [228, 98],
  ];
  spots.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the interactive Khandwa Football Ground (oriented along local X-axis, width 18m x depth 12m).
 * Returns { group, ball, goalie, flags, bounds }.
 */
export function buildFootballGround() {
  const g = new THREE.Group();
  const pitchTex = createPitchTexture();
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  // Outer gravel apron + lush pitch turf
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(20.6, 0.06, 14.6),
    new THREE.MeshStandardMaterial({ color: 0xb7a78d, roughness: 0.95 })
  );
  apron.position.y = 0.015;
  apron.receiveShadow = true;

  const turf = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 12.0), pitchMat);
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = 0.052;
  turf.receiveShadow = true;
  g.add(apron, turf);

  // Two steel white Goalposts with netted backs on West (-X) and East (+X) ends
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.45 });
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    wireframe: true,
    transparent: true,
    opacity: 0.65,
  });
  [-8.6, 8.6].forEach((gx) => {
    const dir = gx > 0 ? 1 : -1;
    const goal = new THREE.Group();
    goal.position.set(gx, 0.05, 0);
    const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.25, 8), postMat);
    barL.position.set(0, 1.12, -1.9);
    const barR = barL.clone();
    barR.position.z = 1.9;
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.85, 8), postMat);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(0, 2.24, 0);
    const backNet = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 3.76, 4, 5, 8), netMat);
    backNet.position.set(dir * 0.58, 1.12, 0);
    goal.add(barL, barR, cross, backNet);
    g.add(goal);
  });

  // 4 swaying corner flags
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, roughness: 0.7 });
  const flags = [];
  [[-8.85, -5.85], [8.85, -5.85], [-8.85, 5.85], [8.85, 5.85]].forEach(([fx, fz], idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6), postMat);
    pole.position.set(fx, 0.66, fz);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), flagMat);
    fl.position.set(fx + 0.22, 1.12, fz);
    g.add(pole, fl);
    flags.push({ mesh: fl, phase: idx * 1.4 });
  });

  // 4 slim stadium floodlight masts around perimeter
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.5 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3cf });
  [[-9.7, -6.7], [9.7, -6.7], [-9.7, 6.7], [9.7, 6.7]].forEach(([mx, mz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 6.4, 8), mastMat);
    mast.position.set(mx, 3.2, mz);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 0.24), mastMat);
    head.position.set(mx, 6.4, mz);
    head.lookAt(0, 0, 0);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.22), bulbMat);
    panel.position.set(0, 0, 0.13);
    head.add(panel);
    g.add(mast, head);
  });

  // Wooden spectator bleacher bench on North (-Z) side
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
  [-1, 1].forEach((s) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.62), mastMat);
    leg.position.set(s * 2.4, 0.3, -6.9);
    g.add(leg);
  });
  const plank = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 0.68), benchMat);
  plank.position.set(0, 0.6, -6.9);
  g.add(plank);

  // Cute friendly goalkeeper standing near East (+X) goal!
  const goalie = new THREE.Group();
  const gkJersey = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 });
  const gkShort = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 });
  const gkSkin = new THREE.MeshStandardMaterial({ color: 0xc98f66, roughness: 0.68 });
  const gkHair = new THREE.MeshStandardMaterial({ color: 0x1c1411, roughness: 0.72 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.72, 10), gkJersey);
  body.position.y = 1.1;
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.22, 0.32, 10), gkShort);
  shorts.position.y = 0.62;
  const legsL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.36, 4, 7), gkSkin);
  legsL.position.set(-0.12, 0.28, 0);
  const legsR = legsL.clone();
  legsR.position.x = 0.12;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), gkSkin);
  head.position.y = 1.66;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.225, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), gkHair);
  cap.position.y = 1.7;
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.38, 4, 7), gkJersey);
  armL.position.set(0, 1.24, -0.34);
  armL.rotation.x = 0.65;
  const armR = armL.clone();
  armR.position.z = 0.34;
  armR.rotation.x = -0.65;
  goalie.add(body, shorts, legsL, legsR, head, cap, armL, armR);
  goalie.position.set(7.65, 0.05, 0);
  goalie.rotation.y = -Math.PI / 2;
  g.add(goalie);

  // Classic black & white 3D Football at the center spot!
  const ballTex = createSoccerBallTex();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 16, 14),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.42 })
  );
  ball.position.set(0, 0.34, 0);
  ball.castShadow = true;
  g.add(ball);

  return { group: g, ball, goalie, flags };
}
