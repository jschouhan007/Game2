import * as THREE from 'three';

function addShadowDisc(parent, rx = 0.65, rz = 0.55, opacity = 0.34) {
  const geo = new THREE.CircleGeometry(1, 20);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x120d0a,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.025;
  parent.add(m);
  return m;
}

function setShadow(obj, cast = true, receive = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

/**
 * Builds detailed 3D models for every shop's specialty birthday gift dish, snack, or shake.
 */
export function createGiftDishMesh(dishType = 'default') {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a73a, roughness: 0.24, metalness: 0.84 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xdde2e8, roughness: 0.22, metalness: 0.88 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.36, metalness: 0.08 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xb55f32, roughness: 0.82 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x5c853a, roughness: 0.88, side: THREE.DoubleSide });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xe6f3f8, roughness: 0.12, transparent: true, opacity: 0.48 });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.65 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.38 });
  const sevMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.72 });
  const cilantroMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 });
  const onionMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.55 });
  const peanutMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.66 });
  const lemonMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.48 });
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false });

  // Helper: scatter fine crispy Ratlami sev strands on top of any mound
  const addSevStrands = (parent, cx, cy, cz, radius, count = 26) => {
    for (let i = 0; i < count; i++) {
      const a = i * 2.3999;
      const r = Math.sqrt((i + 0.5) / count) * radius;
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.065 + (i % 3) * 0.015, 5), sevMat);
      s.position.set(cx + Math.cos(a) * r, cy + (i % 2) * 0.008, cz + Math.sin(a) * r);
      s.rotation.set(Math.PI / 2 + (Math.sin(i) * 0.25), i * 1.1, Math.cos(i) * 0.35);
      parent.add(s);
    }
  };

  if (dishType === 'chai_poha') {
    // Scalloped hammered brass serving tray with rolled lip
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.032, 24), brassMat);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.014, 8, 28), brassMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.018;
    g.add(tray, lip);

    // Steel katori plate for steaming Indori Poha
    const pPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.036, 22), silverMat);
    pPlate.position.set(-0.095, 0.036, 0.015);
    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.218, 0.01, 6, 22), silverMat);
    pRim.rotation.x = Math.PI / 2;
    pRim.position.set(-0.095, 0.055, 0.015);
    g.add(pPlate, pRim);

    // Fluffy turmeric-yellow flattened rice mound + individual poha grains
    const pohaMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.78 });
    const pohaBase = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), pohaMat);
    pohaBase.scale.set(1.0, 0.42, 1.0);
    pohaBase.position.set(-0.095, 0.048, 0.015);
    g.add(pohaBase);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 24) * 0.145;
      const grain = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 4), pohaMat);
      grain.scale.set(1.3, 0.42, 0.85);
      grain.position.set(-0.095 + Math.cos(a) * r, 0.105 + Math.cos(r * 10) * 0.012, 0.015 + Math.sin(a) * r);
      grain.rotation.y = a;
      g.add(grain);
    }
    // Ratlami sev, roasted peanuts, diced red onions, mustard seeds & coriander leaves
    addSevStrands(g, -0.095, 0.125, 0.015, 0.14, 24);
    [[-0.04, 0.04], [-0.14, -0.02], [-0.11, 0.09], [-0.02, -0.04], [-0.17, 0.05]].forEach(([px, pz]) => {
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), peanutMat);
      nut.scale.set(1.35, 0.8, 0.9);
      nut.position.set(px, 0.128, pz);
      g.add(nut);
    });
    for (let i = 0; i < 8; i++) {
      const a = i * 0.82;
      const on = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.02), onionMat);
      on.position.set(-0.095 + Math.cos(a) * 0.075, 0.132, 0.015 + Math.sin(a) * 0.075);
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.016, 5), cilantroMat);
      leaf.rotation.x = -Math.PI / 2;
      leaf.position.set(-0.095 + Math.cos(a + 0.4) * 0.095, 0.136, 0.015 + Math.sin(a + 0.4) * 0.095);
      g.add(on, leaf);
    }
    // Halved fresh yellow lemon wedge on the side of the poha plate!
    const lemon = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 10, 1, false, 0, Math.PI), lemonMat);
    lemon.position.set(-0.22, 0.088, 0.11);
    lemon.rotation.set(0.35, 0.8, -0.45);
    const pulp = new THREE.Mesh(new THREE.CircleGeometry(0.042, 10, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 }));
    pulp.position.set(-0.218, 0.098, 0.112);
    pulp.rotation.set(-Math.PI / 2 + 0.35, 0.8, -0.45);
    g.add(lemon, pulp);

    // Curry leaves, mustard seed tadka specks & mini steel spoon resting on poha plate
    const mustardMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55 });
    for (let mi = 0; mi < 10; mi++) {
      const ma = mi * 1.9;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 4, 4), mustardMat);
      dot.position.set(-0.095 + Math.cos(ma) * 0.11, 0.132, 0.015 + Math.sin(ma) * 0.11);
      g.add(dot);
    }
    for (let ci = 0; ci < 3; ci++) {
      const cl = new THREE.Mesh(new THREE.CircleGeometry(0.022, 6), cilantroMat);
      cl.scale.set(1.4, 0.72, 1);
      cl.rotation.x = -Math.PI / 2;
      cl.rotation.z = ci * 1.1;
      cl.position.set(-0.06 - ci * 0.04, 0.138, 0.03 - ci * 0.035);
      g.add(cl);
    }
    const pSpoonH = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.007, 0.22), silverMat);
    pSpoonH.position.set(0.04, 0.075, 0.13);
    pSpoonH.rotation.set(-0.22, -0.5, 0);
    const pSpoonBowl = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), silverMat);
    pSpoonBowl.scale.set(0.82, 0.28, 1.25);
    pSpoonBowl.position.set(-0.01, 0.058, 0.05);
    g.add(pSpoonH, pSpoonBowl);
    // Tiny ruby pomegranate jewels & golden saffron flecks on the fluffy poha
    const pomMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.22 });
    [[-0.07, 0.06], [-0.13, 0.03], [-0.08, -0.04], [-0.15, -0.01], [-0.03, 0.0]].forEach(([rx, rz]) => {
      const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), pomMat);
      jewel.position.set(rx, 0.136, rz);
      g.add(jewel);
    });
    const cardamom = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.018, 4, 6), new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.7 }));
    cardamom.position.set(0.185, 0.204, 0.02);
    cardamom.rotation.set(Math.PI / 2, 0.4, 0.6);
    g.add(cardamom);
    // Textured terracotta Kulhad cup + brass coaster filled with frothy Masala Chai
    const kSaucer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.016, 16), brassMat);
    kSaucer.position.set(0.185, 0.022, -0.02);
    const kulhad = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.058, 0.185, 16), clayMat);
    kulhad.position.set(0.185, 0.105, -0.02);
    const kBand = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.008, 6, 16), clayMat);
    kBand.rotation.x = Math.PI / 2;
    kBand.position.set(0.185, 0.155, -0.02);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.076, 14), new THREE.MeshStandardMaterial({ color: 0x8b4a22, roughness: 0.28 }));
    tea.rotation.x = -Math.PI / 2;
    tea.position.set(0.185, 0.198, -0.02);
    const froth = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.008, 6, 14), foamMat);
    froth.rotation.x = Math.PI / 2;
    froth.position.set(0.185, 0.2, -0.02);
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), steamMat);
    s1.position.set(0.18, 0.27, -0.02);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), steamMat);
    s2.position.set(0.2, 0.33, -0.03);
    g.add(kSaucer, kulhad, kBand, tea, froth, s1, s2);
  } else if (dishType === 'chaat') {
    // Traditional stitched green Sal-leaf dona bowl
    const dona = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.17, 0.11, 14), leafMat);
    dona.position.y = 0.055;
    const donaRim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.015, 6, 14), new THREE.MeshStandardMaterial({ color: 0x4b702d, roughness: 0.9 }));
    donaRim.rotation.x = Math.PI / 2;
    donaRim.position.y = 0.11;
    g.add(dona, donaRim);

    // Bhutte ka kees / chaat base + mint & tamarind chutney swirls + curd + pomegranate + crisp sev!
    const kees = new THREE.Mesh(new THREE.SphereGeometry(0.225, 16, 10), new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.72 }));
    kees.scale.set(1, 0.4, 1);
    kees.position.y = 0.108;
    const mintDrizzle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 14, Math.PI * 1.4), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 }));
    mintDrizzle.rotation.x = Math.PI / 2;
    mintDrizzle.position.y = 0.172;
    const tamarind = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 12, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.25 }));
    tamarind.rotation.x = Math.PI / 2;
    tamarind.position.y = 0.18;
    const curd = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), foamMat);
    curd.scale.set(1.2, 0.5, 1.2);
    curd.position.set(0, 0.185, 0);
    g.add(kees, mintDrizzle, tamarind, curd);
    addSevStrands(g, 0, 0.178, 0, 0.18, 28);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const aril = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.24 }));
      aril.position.set(Math.cos(a) * (0.06 + (i % 2) * 0.055), 0.192, Math.sin(a) * (0.06 + (i % 2) * 0.055));
      g.add(aril);
    }
    // Crushed crispy papdi shards & tiny fresh lemon wedge on chaat rim
    for (let pi = 0; pi < 5; pi++) {
      const pa = pi * 1.25 + 0.3;
      const papdi = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.009, 0.036), new THREE.MeshStandardMaterial({ color: 0xd9a74a, roughness: 0.65 }));
      papdi.position.set(Math.cos(pa) * 0.16, 0.184, Math.sin(pa) * 0.16);
      papdi.rotation.set(0.25, pa, -0.18);
      g.add(papdi);
    }
    const cLemon = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 10, 1, false, 0, Math.PI), lemonMat);
    cLemon.position.set(-0.2, 0.15, 0.14);
    cLemon.rotation.set(0.4, 0.6, -0.35);
    g.add(cLemon);
    // Resting brass tasting spoon + finely diced red onion & crisp puffed boondi micro-dots
    const boondiDotMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.62 });
    for (let bi = 0; bi < 10; bi++) {
      const ba = bi * 1.45;
      const br = 0.05 + (bi % 3) * 0.045;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), bi % 2 === 0 ? boondiDotMat : onionMat);
      dot.position.set(Math.cos(ba) * br, 0.188, Math.sin(ba) * br);
      g.add(dot);
    }
    const spoonH = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.01, 0.26), brassMat);
    spoonH.position.set(0.14, 0.195, 0.06);
    spoonH.rotation.set(-0.32, 0.45, 0);
    const spoonB = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), brassMat);
    spoonB.scale.set(0.85, 0.28, 1.2);
    spoonB.position.set(0.095, 0.16, 0.145);
    g.add(spoonH, spoonB);
  } else if (dishType === 'malpua') {
    const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.29, 0.034, 24), silverMat);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.014, 8, 24), silverMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.018;
    g.add(thali, lip);
    const puaMat = new THREE.MeshStandardMaterial({ color: 0xc26c17, roughness: 0.34, metalness: 0.12 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 });
    const pistaMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.72 });
    const roseMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.6 });
    [[-0.1, 0.06], [0.1, -0.05]].forEach(([mx, mz]) => {
      const pua = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.148, 0.042, 18), puaMat);
      pua.position.set(mx, 0.042, mz);
      const crispEdge = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.012, 6, 18), rimMat);
      crispEdge.rotation.x = Math.PI / 2;
      crispEdge.position.set(mx, 0.042, mz);
      const rabri = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }));
      rabri.scale.set(1.0, 0.42, 1.0);
      rabri.position.set(mx, 0.072, mz);
      g.add(pua, crispEdge, rabri);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.01, 0.014), i % 2 === 0 ? pistaMat : roseMat);
        p.position.set(mx + Math.cos(a) * 0.048, 0.104, mz + Math.sin(a) * 0.048);
        p.rotation.y = a;
        g.add(p);
      }
      // Silver varq leaf shimmer, golden saffron threads & glossy ghee-syrup sheen pool
      const varq = new THREE.Mesh(
        new THREE.PlaneGeometry(0.065, 0.055),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.96, side: THREE.DoubleSide })
      );
      varq.rotation.x = -Math.PI / 2;
      varq.rotation.z = mx * 4;
      varq.position.set(mx, 0.114, mz);
      const saffronThread = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.052, 4), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 }));
      saffronThread.rotation.set(Math.PI / 2, 0, mx * 5);
      saffronThread.position.set(mx + 0.025, 0.112, mz - 0.02);
      const sheen = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.38 }));
      sheen.rotation.x = -Math.PI / 2;
      sheen.position.set(mx, 0.021, mz);
      g.add(varq, saffronThread, sheen);
    });
    const mSpoon = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.24), silverMat);
    mSpoon.position.set(0.21, 0.052, 0.14);
    mSpoon.rotation.set(-0.08, 0.65, 0);
    g.add(mSpoon);
  } else if (dishType === 'jalebi') {
    // Hammered golden brass plate + dona paper liner + true coiled spiral jalebis + rabri katori!
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.29, 0.036, 22), brassMat);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.014, 8, 22), brassMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.018;
    const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.008, 18), new THREE.MeshStandardMaterial({ color: 0xfff8dc, roughness: 0.92 }));
    paper.position.y = 0.022;
    g.add(tray, lip, paper);

    const jalMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.22, metalness: 0.14 });
    const makeSpiralJalebi = (sx, sy, sz, rotY) => {
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const k = i / 32;
        const ang = k * Math.PI * 4.5;
        const rad = 0.018 + k * 0.088;
        pts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(k * Math.PI * 2) * 0.004, Math.sin(ang) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.019, 7, false), jalMat);
      mesh.position.set(sx, sy, sz);
      mesh.rotation.y = rotY;
      return mesh;
    };
    g.add(
      makeSpiralJalebi(-0.11, 0.052, 0.06, 0.2),
      makeSpiralJalebi(0.08, 0.052, 0.09, 1.3),
      makeSpiralJalebi(-0.02, 0.052, -0.1, 2.4),
      makeSpiralJalebi(-0.04, 0.092, 0.02, 0.9),
      makeSpiralJalebi(0.04, 0.092, -0.02, 3.1)
    );
    // Crushed pistachio & saffron threads on top of the jalebi stack
    const pMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.72 });
    for (let i = 0; i < 8; i++) {
      const a = i * 0.85;
      const speck = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.012), pMat);
      speck.position.set(Math.cos(a) * 0.085, 0.118, Math.sin(a) * 0.085);
      g.add(speck);
    }
    // Mini glossy sugar syrup beads on jalebis + brass katori of thick rabri
    const syrupMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.08, metalness: 0.35 });
    [[-0.08, 0.08], [0.05, 0.1], [-0.02, -0.05], [0.06, -0.02]].forEach(([sx, sz]) => {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), syrupMat);
      bead.position.set(sx, 0.115, sz);
      g.add(bead);
    });
    const katori = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.056, 0.075, 14), brassMat);
    katori.position.set(0.18, 0.056, -0.11);
    const rab = new THREE.Mesh(new THREE.CircleGeometry(0.074, 14), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));
    rab.rotation.x = -Math.PI / 2;
    rab.position.set(0.18, 0.096, -0.11);
    const jRose = new THREE.Mesh(new THREE.CircleGeometry(0.022, 6), new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.55 }));
    jRose.rotation.x = -Math.PI / 2;
    jRose.position.set(0.16, 0.1, -0.1);
    const jSaffron = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.042, 4), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 }));
    jSaffron.rotation.set(Math.PI / 2, 0, 0.9);
    jSaffron.position.set(0.195, 0.102, -0.12);
    g.add(katori, rab, jRose, jSaffron);
  } else if (dishType === 'lassi') {
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.025, 16), brassMat);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.092, 0.36, 18), clayMat);
    cup.position.y = 0.19;
    const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.01, 6, 18), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 }));
    band1.rotation.x = Math.PI / 2;
    band1.position.y = 0.28;
    const malai = new THREE.Mesh(new THREE.SphereGeometry(0.126, 14, 10), foamMat);
    malai.scale.set(1, 0.62, 1);
    malai.position.y = 0.365;
    const saffron = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 6, 12, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));
    saffron.rotation.x = Math.PI / 2;
    saffron.position.y = 0.422;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const gSpeck = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.01, 0.016), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x65a30d : 0xf43f5e, roughness: 0.65 }));
      gSpeck.position.set(Math.cos(a) * 0.052, 0.432, Math.sin(a) * 0.052);
      g.add(gSpeck);
    }
    const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.009, 6, 18), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
    band2.rotation.x = Math.PI / 2;
    band2.position.y = 0.16;
    const mintL = new THREE.Mesh(new THREE.CircleGeometry(0.032, 6), cilantroMat);
    mintL.rotation.set(-Math.PI / 2 + 0.35, 0, 0.4);
    mintL.position.set(-0.045, 0.436, 0.04);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 8), strawMat);
    straw.position.set(0.052, 0.45, 0.02);
    straw.rotation.z = -0.22;
    g.add(coaster, cup, band1, band2, malai, saffron, mintL, straw);
  } else if (dishType === 'espresso') {
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.72 }));
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.088, 0.34, 16), glassMat);
    cup.position.y = 0.18;
    const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.078, 0.13, 14), new THREE.MeshStandardMaterial({ color: 0xead5bc, roughness: 0.45 }));
    milk.position.y = 0.1;
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.1, 0.14, 14), new THREE.MeshStandardMaterial({ color: 0x4b2610, roughness: 0.26 }));
    coffee.position.y = 0.21;
    // Translucent ice cubes peeking out at the top!
    [[-0.035, 0.275, 0.03], [0.038, 0.285, -0.02], [0.0, 0.29, 0.02]].forEach(([ix, iy, iz]) => {
      const ice = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.055), new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.1, transparent: true, opacity: 0.78 }));
      ice.position.set(ix, iy, iz);
      ice.rotation.set(0.3, ix * 10, 0.25);
      g.add(ice);
    });
    const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.108, 0.058, 14), foamMat);
    foam.position.y = 0.32;
    const caramel = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 6, 14), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.24 }));
    caramel.rotation.x = Math.PI / 2;
    caramel.position.y = 0.352;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }));
    straw.position.set(0.045, 0.41, 0);
    straw.rotation.z = -0.18;
    g.add(coaster, cup, milk, coffee, foam, caramel, straw);
  } else if (dishType === 'pastry') {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.27, 0.034, 22), plateMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.01, 6, 22), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    g.add(plate, rim);
    // Segmented golden flaky butter croissant
    const crMat = new THREE.MeshStandardMaterial({ color: 0xc87d2e, roughness: 0.56 });
    for (let i = -3; i <= 3; i++) {
      const k = 1 - Math.abs(i) / 4.2;
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.056 * k, 10, 8), crMat);
      seg.scale.set(0.85, 0.78, 1.15);
      const a = i * 0.28;
      seg.position.set(-0.11 + Math.sin(a) * 0.12, 0.056 + k * 0.012, 0.09 - Math.cos(a) * 0.06);
      seg.rotation.y = a;
      g.add(seg);
    }
    // Layered berry cream pastry slice
    const cake = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.16), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.58 }));
    cake.position.set(0.11, 0.062, -0.04);
    const creamLayer = new THREE.Mesh(new THREE.BoxGeometry(0.182, 0.028, 0.162), foamMat);
    creamLayer.position.set(0.11, 0.118, -0.04);
    const cakeTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.042, 0.16), new THREE.MeshStandardMaterial({ color: 0x5c2308, roughness: 0.55 }));
    cakeTop.position.set(0.11, 0.15, -0.04);
    const icing = new THREE.Mesh(new THREE.BoxGeometry(0.186, 0.024, 0.166), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.34 }));
    icing.position.set(0.11, 0.18, -0.04);
    const berry1 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 }));
    berry1.position.set(0.085, 0.215, -0.04);
    const berry2 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.32 }));
    berry2.position.set(0.145, 0.208, -0.02);
    const mint = new THREE.Mesh(new THREE.CircleGeometry(0.025, 5), cilantroMat);
    mint.rotation.x = -Math.PI / 2 + 0.3;
    mint.position.set(0.11, 0.228, -0.075);
    g.add(cake, creamLayer, cakeTop, icing, berry1, berry2, mint);
  } else if (dishType === 'shake') {
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.02, 16), brassMat);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.084, 0.34, 16), glassMat);
    cup.position.y = 0.18;
    const choco = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.076, 0.28, 14), new THREE.MeshStandardMaterial({ color: 0x62361c, roughness: 0.36 }));
    choco.position.y = 0.16;
    const whip = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.18, 14), foamMat);
    whip.position.y = 0.4;
    const chocoDrip = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 6, 14), new THREE.MeshStandardMaterial({ color: 0x2d1608, roughness: 0.24 }));
    chocoDrip.rotation.x = Math.PI / 2;
    chocoDrip.position.y = 0.34;
    const wafer = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 }));
    wafer.position.set(-0.045, 0.43, 0.02);
    wafer.rotation.z = 0.34;
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.22 }));
    cherry.position.set(0.0, 0.495, 0.0);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 }));
    straw.position.set(0.052, 0.44, 0);
    straw.rotation.z = -0.22;
    g.add(coaster, cup, choco, whip, chocoDrip, wafer, cherry, straw);
  } else if (dishType === 'laddoo_thali') {
    // Ornate scalloped hammered brass Pooja Thali piled with 7 saffron Motichoor Laddoos!
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.038, 26), brassMat);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.018, 8, 26), brassMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.022;
    g.add(tray, lip);
    const ladMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.54 });
    const boondiMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.48 });
    const pistaMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    const silverLeaf = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.94 });
    const spots = [
      [0, 0.095, 0],
      [0.16, 0.09, 0.06],
      [-0.16, 0.09, 0.06],
      [0.09, 0.09, -0.15],
      [-0.09, 0.09, -0.15],
      [0, 0.09, 0.18],
      [0, 0.21, -0.02],
    ];
    spots.forEach(([lx, ly, lz], idx) => {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), idx % 2 === 0 ? ladMat : boondiMat);
      ball.position.set(lx, ly, lz);
      const pista = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.018), pistaMat);
      pista.position.set(lx + 0.018, ly + 0.082, lz);
      pista.rotation.y = idx * 0.9;
      g.add(ball, pista);
      if (idx === 0 || idx === 6) {
        const varq = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), silverLeaf);
        varq.scale.set(1.2, 0.22, 1.0);
        varq.position.set(lx - 0.015, ly + 0.084, lz + 0.015);
        g.add(varq);
      }
    });
    // Tiny scattered rose petals around base of laddoo pyramid
    const roseMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const pet = new THREE.Mesh(new THREE.CircleGeometry(0.036, 6), roseMat);
      pet.rotation.x = -Math.PI / 2;
      pet.position.set(Math.cos(a) * 0.27, 0.026, Math.sin(a) * 0.27);
      g.add(pet);
    }
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.32), new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.6 }));
    box.position.y = 0.11;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.23, 0.06), brassMat);
    rib.position.y = 0.11;
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.23, 0.34), brassMat);
    rib2.position.y = 0.11;
    g.add(box, rib, rib2);
  }
  return g;
}

/**
 * Sculpts an articulated anatomical human hand: wrist (with optional bangles),
 * cushioned contoured palm pad + thenar/hypothenar pads + optional henna dot,
 * opposable 2-segment thumb, and 4 graduated tapered fingers with knuckles & glossy nails!
 */
function buildSculptedHand(skinMat, side = 1, opts = {}) {
  const { scale = 1.0, bangles = false, hennaDot = false, nailColor = 0xf4c2be, bangleColor = 0xe6be4c } = opts;
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const skinDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinMat.color).multiplyScalar(0.86),
    roughness: 0.68,
  });
  const nailMat = new THREE.MeshStandardMaterial({ color: nailColor, roughness: 0.22, metalness: 0.08 });

  // Slender wrist connector
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.075, 10), skinMat);
  wrist.position.y = 0.028;
  g.add(wrist);

  if (bangles) {
    const bMat1 = new THREE.MeshStandardMaterial({ color: bangleColor, roughness: 0.22, metalness: 0.88 });
    const bMat2 = new THREE.MeshStandardMaterial({ color: 0xe8798a, roughness: 0.35, metalness: 0.4 });
    [0.052, 0.036, 0.02].forEach((by, bi) => {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0085, 6, 14), bi === 1 ? bMat2 : bMat1);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = by;
      g.add(bangle);
    });
  }

  // Contoured palm (main body + rounded thenar/hypothenar heel pads + inner palm crease)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.105, 0.048), skinMat);
  palm.position.set(0, -0.055, 0);
  const palmEdgeL = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.068, 4, 8), skinMat);
  palmEdgeL.position.set(-0.052, -0.055, 0);
  const palmEdgeR = palmEdgeL.clone();
  palmEdgeR.position.x = 0.052;
  const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), skinMat);
  thenar.scale.set(0.95, 1.15, 0.72);
  thenar.position.set(-side * 0.034, -0.038, 0.022);
  const hypo = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), skinMat);
  hypo.scale.set(0.85, 1.1, 0.65);
  hypo.position.set(side * 0.036, -0.046, 0.018);
  const crease = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.006, 0.006), skinDark);
  crease.position.set(0, -0.064, 0.025);
  crease.rotation.z = side * 0.12;
  g.add(palm, palmEdgeL, palmEdgeR, thenar, hypo, crease);

  if (hennaDot) {
    const hennaMat = new THREE.MeshBasicMaterial({ color: 0x7c2d12 });
    const hCenter = new THREE.Mesh(new THREE.CircleGeometry(0.015, 8), hennaMat);
    hCenter.position.set(0, -0.052, 0.026);
    g.add(hCenter);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 5), hennaMat);
      dot.position.set(Math.cos(a) * 0.025, -0.052 + Math.sin(a) * 0.025, 0.026);
      g.add(dot);
    }
  }

  // Opposable 2-segment thumb angled outward from the palm
  const thumbBase = new THREE.Group();
  thumbBase.position.set(-side * 0.058, -0.048, 0.018);
  thumbBase.rotation.set(-0.22, 0, -side * 0.62);
  const tProx = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.042, 4, 7), skinMat);
  tProx.position.y = -0.024;
  const thumbTip = new THREE.Group();
  thumbTip.position.set(0, -0.048, 0);
  thumbTip.rotation.x = -0.25;
  const tDist = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.032, 4, 7), skinMat);
  tDist.position.y = -0.018;
  const tNail = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.006), nailMat);
  tNail.position.set(0, -0.028, -0.013);
  thumbTip.add(tDist, tNail);
  thumbBase.add(tProx, thumbTip);
  g.add(thumbBase);

  // 4 graduated articulated fingers (Index, Middle, Ring, Pinky) with knuckles & glossy nails!
  const specs = [
    { x: -side * 0.043, len1: 0.048, len2: 0.038, r: 0.0135 }, // Index
    { x: -side * 0.015, len1: 0.056, len2: 0.042, r: 0.014 },  // Middle
    { x: side * 0.014, len1: 0.051, len2: 0.038, r: 0.013 },   // Ring
    { x: side * 0.042, len1: 0.038, len2: 0.029, r: 0.0112 },  // Pinky
  ];
  const fingerRefs = [];
  specs.forEach((sp, fi) => {
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(sp.r * 1.12, 6, 5), skinMat);
    knuckle.position.set(sp.x, -0.106, -0.006);
    g.add(knuckle);

    const fBase = new THREE.Group();
    fBase.position.set(sp.x, -0.106, 0);
    fBase.rotation.z = side * (fi - 1.5) * 0.04;
    const fProx = new THREE.Mesh(new THREE.CapsuleGeometry(sp.r, sp.len1, 4, 7), skinMat);
    fProx.position.y = -sp.len1 * 0.52;

    const fTip = new THREE.Group();
    fTip.position.set(0, -sp.len1, 0);
    const fDist = new THREE.Mesh(new THREE.CapsuleGeometry(sp.r * 0.88, sp.len2, 4, 7), skinMat);
    fDist.position.y = -sp.len2 * 0.52;
    const nail = new THREE.Mesh(new THREE.BoxGeometry(sp.r * 1.25, sp.len2 * 0.45, 0.005), nailMat);
    nail.position.set(0, -sp.len2 * 0.78, -sp.r * 0.82);

    fTip.add(fDist, nail);
    fBase.add(fProx, fTip);
    g.add(fBase);
    fingerRefs.push({ base: fBase, tip: fTip });
  });

  // Set natural gentle curl (0 = open palm, 1 = gripping spoon/cup)
  const setCurl = (amt = 0.28) => {
    const c = Math.max(0, Math.min(1.1, amt));
    fingerRefs.forEach((f, idx) => {
      f.base.rotation.x = -c * (0.48 + idx * 0.04);
      f.tip.rotation.x = -c * 0.72;
    });
    thumbBase.rotation.x = -0.18 - c * 0.36;
    thumbTip.rotation.x = -0.18 - c * 0.48;
  };
  setCurl(0.28);

  return { group: g, thumbBase, thumbTip, fingers: fingerRefs, setCurl };
}

/**
 * Sculpts realistic human facial anatomy (eyes w/ iris+pupil+catchlight+lashes+blinking,
 * contoured eyebrows, sculpted nose bridge+tip, upper/lower lips, ears, cheek blush,
 * optional mustache/beard/bindi/earrings).
 */
function attachRealisticFace(head, opts = {}) {
  const {
    r = 0.34,
    skinColor = 0xd9a07c,
    hairColor = 0x1c130f,
    irisColor = 0x4b2e1d,
    lipColor = 0xa95252,
    bindi = false,
    earrings = false,
    blush = false,
    mustache = false,
    beard = false,
    smileScale = 1.0,
  } = opts;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62, metalness: 0.02 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).multiplyScalar(0.84), roughness: 0.72 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f2ec, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x140e0b, roughness: 0.14 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.65 });
  const lipMat = new THREE.MeshStandardMaterial({ color: lipColor, roughness: 0.48 });

  // Head oval slightly taller for natural proportions
  const skull = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 18), skinMat);
  skull.scale.set(0.95, 1.04, 0.96);
  head.add(skull);

  // Ears on left & right with subtle inner concha recess
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * (r * 0.94), -0.02, -0.02);
    const outer = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 10, 10), skinMat);
    outer.scale.set(0.42, 1.18, 0.72);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 8, 8), earInnerMat);
    inner.scale.set(0.32, 0.92, 0.55);
    inner.position.set(side * 0.015, 0, 0.018);
    ear.add(outer, inner);
    if (earrings) {
      const stud = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xe6be4c, roughness: 0.25, metalness: 0.85 })
      );
      stud.position.set(side * 0.01, -r * 0.22, 0.02);
      ear.add(stud);
    }
    head.add(ear);
  });

  // Sculpted Nose (bridge + rounded tip + nostrils)
  const nose = new THREE.Group();
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(r * 0.14, r * 0.26, r * 0.18), skinMat);
  bridge.position.set(0, -0.01, r * 0.92);
  bridge.rotation.x = -0.22;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.115, 10, 10), skinMat);
  tip.scale.set(1.05, 0.82, 0.92);
  tip.position.set(0, -r * 0.13, r * 0.98);
  nose.add(bridge, tip);
  [-0.045, 0.045].forEach((nx) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(r * 0.036, 6, 6), earInnerMat);
    nostril.position.set(nx, -r * 0.18, r * 0.94);
    nose.add(nostril);
  });
  head.add(nose);

  // Expressive realistic eyes with iris, pupil, specular catchlight, lash line & blinking eyelids
  const eyelids = [];
  [-r * 0.34, r * 0.34].forEach((ex) => {
    const eyeG = new THREE.Group();
    eyeG.position.set(ex, r * 0.1, r * 0.84);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(r * 0.175, 12, 12), eyeWhiteMat);
    sclera.scale.set(1.08, 0.86, 0.62);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.105, 10, 10), irisMat);
    iris.scale.set(1, 1, 0.55);
    iris.position.z = r * 0.072;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.06, 8, 8), pupilMat);
    pupil.scale.set(1, 1, 0.45);
    pupil.position.z = r * 0.112;
    const catchLight = new THREE.Mesh(new THREE.SphereGeometry(r * 0.025, 6, 6), catchMat);
    catchLight.position.set(r * 0.03, r * 0.03, r * 0.132);
    const lash = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, r * 0.048, r * 0.08), hairMat);
    lash.position.set(0, r * 0.11, r * 0.065);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 0.185, 10, 8), skinMat);
    lid.scale.set(1.06, 0.08, 0.66);
    lid.position.set(0, r * 0.09, r * 0.02);
    eyeG.add(sclera, iris, pupil, catchLight, lash, lid);
    head.add(eyeG);
    eyelids.push(lid);
  });

  // Contoured Eyebrows
  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(r * 0.34, r * 0.065, r * 0.08), hairMat);
  leftBrow.position.set(-r * 0.34, r * 0.34, r * 0.84);
  leftBrow.rotation.z = 0.08;
  const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(r * 0.34, r * 0.065, r * 0.08), hairMat);
  rightBrow.position.set(r * 0.34, r * 0.34, r * 0.84);
  rightBrow.rotation.z = -0.08;
  head.add(leftBrow, rightBrow);

  // Subtle cheek blush for warmth
  if (blush) {
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xe38b8e, transparent: true, opacity: 0.28, depthWrite: false });
    [-r * 0.5, r * 0.5].forEach((bx) => {
      const ch = new THREE.Mesh(new THREE.CircleGeometry(r * 0.15, 10), blushMat);
      ch.position.set(bx, -r * 0.12, r * 0.82);
      ch.rotation.y = bx > 0 ? 0.45 : -0.45;
      head.add(ch);
    });
  }

  // Optional bindi
  if (bindi) {
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.022, 10), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
    b.position.set(0, r * 0.34, r * 0.96);
    head.add(b);
  }

  // Shaped Mouth / Lips
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.19 * smileScale, r * 0.036, 7, 14, Math.PI),
    lipMat
  );
  smile.position.set(0, -r * 0.34, r * 0.85);
  smile.rotation.z = Math.PI;
  const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(r * 0.2, r * 0.042, r * 0.06), lipMat);
  lowerLip.position.set(0, -r * 0.44, r * 0.87);
  head.add(smile, lowerLip);

  if (mustache) {
    [-0.08, 0.08].forEach((mx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r * 0.32, r * 0.095, r * 0.12), hairMat);
      m.position.set(mx, -r * 0.25, r * 0.91);
      m.rotation.z = mx > 0 ? -0.18 : 0.18;
      head.add(m);
    });
  }
  if (beard) {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.72, 12, 10, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      hairMat
    );
    b.position.set(0, -r * 0.22, r * 0.28);
    b.scale.set(0.95, 0.88, 0.86);
    head.add(b);
  }

  return {
    skinMat,
    leftBrow,
    rightBrow,
    smile,
    lowerLip,
    blink(t, phase = 0) {
      const b = Math.sin(t * 0.9 + phase) > 0.96;
      eyelids.forEach((lid) => {
        lid.scale.y = b ? 0.95 : 0.08;
      });
    },
    talk(on, t = 0) {
      if (on) {
        const ch = Math.max(0, Math.sin(t * 15.5));
        lowerLip.position.y = -r * (0.44 + ch * 0.08);
        lowerLip.scale.y = 1.0 + ch * 0.9;
        smile.scale.y = 0.85 + ch * 0.28;
      } else {
        lowerLip.position.y = -r * 0.44;
        lowerLip.scale.y = 1.0;
        smile.scale.y = 1.0;
      }
    },
  };
}

/**
 * High-detail adorable face sculptor exclusively for Jeetu:
 * big glossy sparkling eyes with dual catchlights & curved lash arcs,
 * warm rosy blush, tiny button nose, curved happy brows, soft smile,
 * gold flower-stud earrings, and dainty bindi.
 */
function attachCuteJeetuFace(head, opts = {}) {
  const {
    r = 0.37,
    skinColor = 0xe3ac89,
    hairColor = 0x211612,
    irisColor = 0x5c3620,
    irisWarm = 0xb87638,
    lipColor = 0xc95f6c,
  } = opts;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56, metalness: 0.02 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).multiplyScalar(0.86), roughness: 0.68 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfffcfa, roughness: 0.16 });
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.14 });
  const irisRingMat = new THREE.MeshStandardMaterial({ color: irisWarm, roughness: 0.16 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x160e0b, roughness: 0.1 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.5 });
  const lipMat = new THREE.MeshStandardMaterial({ color: lipColor, roughness: 0.38 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c756, roughness: 0.24, metalness: 0.85 });

  // Slightly wider, super-cute rounded cheek silhouette
  const skull = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 22), skinMat);
  skull.scale.set(1.04, 1.0, 0.98);
  head.add(skull);

  // Soft plump lower cheek fullness for adorable proportions
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 16, 12), skinMat);
    cheek.scale.set(1.05, 0.78, 0.82);
    cheek.position.set(side * r * 0.42, -r * 0.18, r * 0.56);
    head.add(cheek);
  });

  // Cute rounded ears with dainty gold flower-stud earrings
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * (r * 0.99), -0.02, -0.02);
    const outer = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 12, 12), skinMat);
    outer.scale.set(0.45, 1.12, 0.78);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 10, 10), earInnerMat);
    inner.scale.set(0.32, 0.85, 0.56);
    inner.position.set(side * 0.015, 0, 0.02);
    ear.add(outer, inner);
    const earring = new THREE.Group();
    earring.position.set(side * 0.015, -r * 0.22, 0.025);
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldMat);
    earring.add(center);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 6, 6),
        new THREE.MeshStandardMaterial({ color: 0xfdf2f4, roughness: 0.4 })
      );
      petal.position.set(0, Math.sin(a) * 0.024, Math.cos(a) * 0.024);
      earring.add(petal);
    }
    ear.add(earring);
    head.add(ear);
  });

  // Cute dainty button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.105, 14, 12), skinMat);
  nose.scale.set(1.12, 0.8, 0.88);
  nose.position.set(0, -r * 0.11, r * 0.96);
  head.add(nose);

  // Big glossy expressive storybook eyes with dual catchlights & curved upper lash arcs
  const eyelids = [];
  [-1, 1].forEach((side) => {
    const eyeG = new THREE.Group();
    eyeG.position.set(side * r * 0.36, r * 0.08, r * 0.82);
    eyeG.rotation.y = side * 0.24;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 18, 16), eyeWhiteMat);
    sclera.scale.set(1.06, 1.0, 0.56);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.148, 16, 14), irisMat);
    iris.scale.set(0.98, 1.05, 0.52);
    iris.position.set(0, -r * 0.008, r * 0.078);

    // Warm golden-amber lower crescent highlight inside the iris
    const warmArc = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.088, r * 0.02, 8, 16, Math.PI * 0.85),
      irisRingMat
    );
    warmArc.rotation.z = Math.PI * 1.075;
    warmArc.position.set(0, -r * 0.012, r * 0.144);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.082, 12, 12), pupilMat);
    pupil.scale.set(1, 1.06, 0.44);
    pupil.position.set(0, -r * 0.005, r * 0.125);

    // Dual crisp white catchlights (big sparkle + tiny lower sparkle)
    const catchBig = new THREE.Mesh(new THREE.SphereGeometry(r * 0.044, 10, 10), catchMat);
    catchBig.position.set(r * 0.045, r * 0.055, r * 0.156);
    const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(r * 0.022, 8, 8), catchMat);
    catchSmall.position.set(-r * 0.05, -r * 0.052, r * 0.154);

    // Smooth curved upper eyelash arch + cute outer wing lash
    const lashArc = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.215, r * 0.028, 8, 18, Math.PI * 0.86),
      hairMat
    );
    lashArc.rotation.z = Math.PI * 0.07;
    lashArc.position.set(0, r * 0.032, r * 0.09);

    const wing = new THREE.Mesh(new THREE.ConeGeometry(r * 0.032, r * 0.11, 8), hairMat);
    wing.position.set(side * r * 0.21, r * 0.12, r * 0.075);
    wing.rotation.z = side * -1.15;

    // Soft curved blinking eyelid
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 0.23, 14, 10), skinMat);
    lid.scale.set(1.06, 0.06, 0.62);
    lid.position.set(0, r * 0.14, r * 0.04);

    eyeG.add(sclera, iris, warmArc, pupil, catchBig, catchSmall, lashArc, wing, lid);
    head.add(eyeG);
    eyelids.push(lid);
  });

  // Soft curved happy eyebrows
  const leftBrow = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.18, r * 0.026, 8, 16, Math.PI * 0.7),
    hairMat
  );
  leftBrow.position.set(-r * 0.36, r * 0.28, r * 0.86);
  leftBrow.rotation.set(0, -0.22, Math.PI * 0.15 + 0.08);

  const rightBrow = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.18, r * 0.026, 8, 16, Math.PI * 0.7),
    hairMat
  );
  rightBrow.position.set(r * 0.36, r * 0.28, r * 0.86);
  rightBrow.rotation.set(0, 0.22, Math.PI * 0.15 - 0.08);
  head.add(leftBrow, rightBrow);

  // Soft layered rosy cheek blush decals
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xf27d8e, transparent: true, opacity: 0.34, depthWrite: false });
  const blushHiMat = new THREE.MeshBasicMaterial({ color: 0xffa6b3, transparent: true, opacity: 0.26, depthWrite: false });
  [-1, 1].forEach((side) => {
    const bx = side * r * 0.56;
    const ch = new THREE.Mesh(new THREE.CircleGeometry(r * 0.17, 16), blushMat);
    ch.scale.set(1.22, 0.82, 1);
    ch.position.set(bx, -r * 0.12, r * 0.805);
    ch.rotation.y = side * 0.52;
    const chCore = new THREE.Mesh(new THREE.CircleGeometry(r * 0.09, 12), blushHiMat);
    chCore.position.set(bx, -r * 0.12, r * 0.812);
    chCore.rotation.y = side * 0.52;
    head.add(ch, chCore);
  });

  // Tiny crimson bindi
  const bindi = new THREE.Mesh(
    new THREE.CircleGeometry(0.022, 12),
    new THREE.MeshBasicMaterial({ color: 0xc8233a })
  );
  bindi.position.set(0, r * 0.33, r * 0.945);
  head.add(bindi);

  // Sweet curved smile + soft plump lower lip
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.165, r * 0.032, 8, 18, Math.PI),
    lipMat
  );
  smile.position.set(0, -r * 0.3, r * 0.87);
  smile.rotation.z = Math.PI;

  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.088, 10, 8), lipMat);
  lowerLip.scale.set(1.35, 0.42, 0.55);
  lowerLip.position.set(0, -r * 0.4, r * 0.865);
  head.add(smile, lowerLip);

  return {
    skinMat,
    leftBrow,
    rightBrow,
    smile,
    lowerLip,
    blink(t, phase = 0) {
      const b = Math.sin(t * 0.92 + phase) > 0.962;
      eyelids.forEach((lid) => {
        lid.scale.y = b ? 1.0 : 0.06;
        lid.position.y = b ? 0.0 : r * 0.14;
      });
    },
    talk(on, t = 0) {
      if (on) {
        const ch = Math.max(0, Math.sin(t * 15.5));
        lowerLip.position.y = -r * (0.4 + ch * 0.075);
        lowerLip.scale.y = 0.42 + ch * 0.35;
        smile.scale.y = 0.88 + ch * 0.28;
      } else {
        lowerLip.position.y = -r * 0.4;
        lowerLip.scale.y = 0.42;
        smile.scale.y = 1.0;
      }
    },
  };
}

/**
 * Detailed, cute articulated Jeetu rig (faces +Z locally for clean 3D yaw heading).
 * Preserves full return contract & pose animations for MysteryEngine.js.
 */
export function createJeetuRig() {
  const root = new THREE.Group();
  root.name = 'Jeetu';
  addShadowDisc(root, 0.62, 0.54, 0.36);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3ac89, roughness: 0.56, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xb82444, roughness: 0.68, metalness: 0.02 });
  const jacketTrimMat = new THREE.MeshStandardMaterial({ color: 0x8a1832, roughness: 0.72 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.76 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x2c4366, roughness: 0.82 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.76 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xfff7ee, roughness: 0.48 });
  const shoeAccentMat = new THREE.MeshStandardMaterial({ color: 0xb82444, roughness: 0.56 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x211612, roughness: 0.48, metalness: 0.05 });
  const hairShineMat = new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.38, metalness: 0.08 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xeab43e, roughness: 0.76 });
  const bowMat = new THREE.MeshStandardMaterial({ color: 0xe04863, roughness: 0.52 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0c756, roughness: 0.24, metalness: 0.86 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x73442a, roughness: 0.64 });
  const leatherTrimMat = new THREE.MeshStandardMaterial({ color: 0x4c2b18, roughness: 0.7 });

  const body = new THREE.Group();
  root.add(body);

  // Articulated Legs with cute cuffed jeans, soft ankle socks & rounded Mary-Jane sneakers
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xd9c2a8, roughness: 0.72 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xfff9f2, roughness: 0.8 });
  const makeArticulatedLeg = (lx) => {
    const hip = new THREE.Group();
    hip.position.set(lx, 0.9, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.26, 8, 14), jeansMat);
    thigh.position.y = -0.19;
    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.104, 12, 10), jeansMat);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.096, 0.24, 8, 14), jeansMat);
    shin.position.y = -0.17;
    // Cute rolled denim cuff
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.028, 8, 16), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.29;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.074, 0.085, 12), sockMat);
    sock.position.y = -0.34;

    // Rounded cute sneaker / bootie with berry stripe, cream sole & tiny bow
    const shoe = new THREE.Group();
    shoe.position.set(0, -0.4, 0.055);
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.14, 6, 12), soleMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.0, 1.0, 0.36);
    sole.position.set(0, -0.044, 0.02);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.13, 8, 14), shoeMat);
    upper.rotation.x = Math.PI / 2;
    upper.scale.set(0.98, 1.02, 0.62);
    upper.position.set(0, 0.004, 0.015);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), shoeAccentMat);
    toeCap.scale.set(1.02, 0.62, 0.85);
    toeCap.position.set(0, -0.002, 0.105);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 14, Math.PI), shoeAccentMat);
    strap.position.set(0, 0.04, 0.01);
    const buckleTiny = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), brassMat);
    buckleTiny.position.set(0, 0.09, 0.05);
    shoe.add(sole, upper, toeCap, strap, buckleTiny);
    knee.add(kneeCap, shin, cuff, sock, shoe);
    hip.add(thigh, knee);
    body.add(hip);
    return { hip, knee };
  };
  const leftLegRig = makeArticulatedLeg(-0.165);
  const rightLegRig = makeArticulatedLeg(0.165);
  const leftLeg = leftLegRig.hip;
  const rightLeg = rightLegRig.hip;

  // Tailored storybook-detective coat torso (tapered upper + cute flared pleated peplum skirt!)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.34, 0.86, 20), jacketMat);
  torso.position.y = 1.42;
  body.add(torso);

  // Flared pleated berry coat skirt hem with crisp darker trim band
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.49, 0.42, 24), jacketMat);
  coatSkirt.position.y = 0.94;
  body.add(coatSkirt);
  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.478, 0.032, 8, 28), jacketTrimMat);
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = 0.745;
  body.add(skirtTrim);

  // Soft vertical pleat ridges on front & back of the flared coat hem
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pleat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.05), jacketTrimMat);
    pleat.position.set(Math.sin(a) * 0.4, 0.93, Math.cos(a) * 0.4);
    pleat.rotation.y = a;
    pleat.rotation.x = -0.34;
    body.add(pleat);
  }

  // Cream ruffled inner blouse V-panel + pearl buttons on double-breasted coat!
  const tee = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.56, 12), topMat);
  tee.scale.set(1.0, 1.0, 0.55);
  tee.position.set(0, 1.5, 0.25);
  body.add(tee);
  for (let i = 0; i < 3; i++) {
    const btnL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), brassMat);
    btnL.position.set(-0.11, 1.5 - i * 0.16, 0.325 + i * 0.014);
    const btnR = btnL.clone();
    btnR.position.x = 0.11;
    body.add(btnL, btnR);
  }

  // Cute leather satchel backpack on back with rounded flap, straps & brass buckles
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 1.42, -0.31);
  const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.19), leatherMat);
  const packTop = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.42, 12), leatherMat);
  packTop.rotation.z = Math.PI / 2;
  packTop.position.set(0, 0.2, 0);
  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.215), leatherTrimMat);
  packFlap.position.set(0, 0.12, -0.015);
  const claspL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.04), brassMat);
  claspL.position.set(-0.12, 0.03, -0.12);
  const claspR = claspL.clone(); claspR.position.x = 0.12;
  const sidePocket = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 10), topMat);
  sidePocket.position.set(0.24, 0.04, 0);
  const pocketRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 12), bowMat);
  pocketRibbon.rotation.x = Math.PI / 2; pocketRibbon.position.set(0.24, 0.04, 0);
  packGroup.add(packBody, packTop, packFlap, claspL, claspR, sidePocket, pocketRibbon);
  body.add(packGroup);
  // Leather shoulder straps arching over shoulders
  [-0.18, 0.18].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 16, Math.PI * 1.15), leatherTrimMat);
    strap.rotation.y = Math.PI / 2;
    strap.rotation.x = -0.3;
    strap.position.set(sx, 1.54, -0.04);
    body.add(strap);
  });

  // Cozy knitted golden neck scarf + dual soft rounded tasseled swaying tails!
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.082, 12, 24), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 1.83;
  body.add(scarfRing);
  const scarfRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.068, 10, 22), scarfMat);
  scarfRing2.rotation.x = Math.PI / 2 + 0.08;
  scarfRing2.position.y = 1.9;
  body.add(scarfRing2);
  // Front cute scarf knot
  const sKnot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), scarfMat);
  sKnot.position.set(-0.14, 1.78, 0.28);
  body.add(sKnot);

  const scarfTail = new THREE.Group();
  scarfTail.position.set(-0.18, 1.78, -0.26);
  const tailBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.44, 6, 12), scarfMat);
  tailBody.scale.set(1.05, 1.0, 0.42);
  tailBody.position.set(0, -0.28, -0.04);
  const tasselL = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 8), topMat);
  tasselL.position.set(-0.04, -0.56, -0.04);
  tasselL.rotation.z = Math.PI;
  const tasselR = tasselL.clone(); tasselR.position.x = 0.04;
  scarfTail.add(tailBody, tasselL, tasselR);
  scarfTail.rotation.x = 0.24;
  body.add(scarfTail);

  // Cute short scarf front tab fluttering under her chin
  const frontTab = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 10), scarfMat);
  frontTab.scale.set(1.05, 1.0, 0.38);
  frontTab.position.set(-0.15, 1.62, 0.32);
  frontTab.rotation.z = 0.16;
  body.add(frontTab);

  // Puffed cute sleeves + cream folded cuffs + sculpted hands with gold bangles!
  const armGeo = new THREE.CapsuleGeometry(0.088, 0.42, 8, 12);
  const puffGeo = new THREE.SphereGeometry(0.128, 14, 12);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 1.75, 0);
  const lPuff = new THREE.Mesh(puffGeo, jacketMat);
  lPuff.position.y = -0.04;
  const lArmM = new THREE.Mesh(armGeo, jacketMat);
  lArmM.position.y = -0.26;
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.026, 8, 14), topMat);
  lCuff.rotation.x = Math.PI / 2; lCuff.position.y = -0.45;
  const lHandRig = buildSculptedHand(skinMat, -1, { scale: 1.05, bangles: true, hennaDot: true });
  lHandRig.group.position.set(0, -0.5, 0);
  leftArm.add(lPuff, lArmM, lCuff, lHandRig.group);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 1.75, 0);
  const rPuff = new THREE.Mesh(puffGeo, jacketMat);
  rPuff.position.y = -0.04;
  const rArmM = new THREE.Mesh(armGeo, jacketMat);
  rArmM.position.y = -0.26;
  const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.026, 8, 14), topMat);
  rCuff.rotation.x = Math.PI / 2; rCuff.position.y = -0.45;
  const rHandRig = buildSculptedHand(skinMat, 1, { scale: 1.05, bangles: true, hennaDot: true });
  rHandRig.group.position.set(0, -0.5, 0);
  rightArm.add(rPuff, rArmM, rCuff, rHandRig.group);
  body.add(rightArm);

  // Smooth neck connecting adorable slightly larger head to coat
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 14), skinMat);
  neck.position.set(0, 1.92, 0);
  body.add(neck);

  // Cute rounded cream Peter-Pan collar petals + belted waist sash with gold bow-buckle
  [-1, 1].forEach((side) => {
    const peterCollar = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), topMat);
    peterCollar.scale.set(1.1, 0.24, 0.9);
    peterCollar.position.set(side * 0.135, 1.805, 0.24);
    peterCollar.rotation.set(0.36, side * 0.35, side * -0.25);
    body.add(peterCollar);
  });
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.34, 0.085, 20), leatherTrimMat);
  belt.position.y = 1.09;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.095, 0.05), brassMat);
  buckle.position.set(0, 1.09, 0.338);
  body.add(belt, buckle);

  // Adorable Larger Head with Sparkling Layered Eyes & Lush Sculpted Hair!
  const head = new THREE.Group();
  head.position.set(0, 2.27, 0);
  const face = attachCuteJeetuFace(head, {
    r: 0.37,
    skinColor: 0xe3ac89,
    hairColor: 0x211612,
    irisColor: 0x5c3620,
    irisWarm: 0xb87638,
    lipColor: 0xc95f6c,
  });
  const { leftBrow, rightBrow, smile } = face;

  // Voluminous rounded hair crown + glossy hair-shine halo band
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.415, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat
  );
  hairCap.scale.set(1.03, 1.02, 1.01);
  hairCap.position.y = 0.045;
  head.add(hairCap);
  const hairShine = new THREE.Mesh(
    new THREE.TorusGeometry(0.33, 0.025, 8, 24, Math.PI * 0.9),
    hairShineMat
  );
  hairShine.rotation.set(-0.95, 0, Math.PI * 0.05);
  hairShine.position.set(0, 0.24, 0.06);
  head.add(hairShine);

  // Full rounded hair back-volume so she looks gorgeous from behind while exploring!
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), hairMat);
  backHair.scale.set(1.05, 0.95, 0.72);
  backHair.position.set(0, 0.02, -0.14);
  head.add(backHair);

  // Layered curved swoop bangs (5 soft tapered locks framing her forehead!)
  const bangSpecs = [
    [-0.22, 0.24, 0.28, 0.075, 0.22, 0.36, 0.28],
    [-0.10, 0.27, 0.32, 0.072, 0.2, 0.38, 0.14],
    [0.02, 0.28, 0.33, 0.076, 0.21, 0.4, -0.04],
    [0.14, 0.26, 0.31, 0.072, 0.2, 0.38, -0.18],
    [0.24, 0.23, 0.27, 0.075, 0.21, 0.34, -0.32],
  ];
  bangSpecs.forEach(([bx, by, bz, br, blen, rx, rz]) => {
    const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(br, blen, 6, 10), hairMat);
    tuft.scale.set(1.15, 0.85, 0.7);
    tuft.position.set(bx, by, bz);
    tuft.rotation.set(rx, 0, rz);
    head.add(tuft);
  });

  // Soft cheek-framing curved side locks tapering gracefully inward
  [-1, 1].forEach((side) => {
    const lockTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 6, 10), hairMat);
    lockTop.scale.set(0.75, 1.0, 1.08);
    lockTop.position.set(side * 0.355, 0.04, 0.11);
    lockTop.rotation.z = side * -0.12;
    const lockTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.18, 6, 10), hairMat);
    lockTip.position.set(side * 0.325, -0.17, 0.14);
    lockTip.rotation.z = side * 0.22;
    head.add(lockTop, lockTip);
  });

  // Cute signature satin headband + tiny side bow on top of her head!
  const hairBand = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.032, 8, 28, Math.PI * 1.15), bowMat);
  hairBand.rotation.set(-0.22, 0, -Math.PI * 0.075);
  hairBand.position.set(0, 0.15, -0.02);
  head.add(hairBand);

  const bowGroup = new THREE.Group();
  bowGroup.position.set(-0.24, 0.36, 0.12);
  bowGroup.rotation.set(-0.2, 0.35, 0.45);
  const bLoopL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), bowMat);
  bLoopL.scale.set(1.25, 0.72, 0.48); bLoopL.position.x = -0.095;
  const bLoopR = bLoopL.clone(); bLoopR.position.x = 0.095;
  const bKnot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), bowMat);
  bowGroup.add(bLoopL, bLoopR, bKnot);
  head.add(bowGroup);

  // Lush bouncy wavy ponytail with satin ribbon scrunchie & fluttering ribbons!
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.11, -0.37);
  const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.036, 10, 18), bowMat);
  scrunchie.position.z = -0.02;
  const ptSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.24, 8, 12), hairMat);
  ptSeg1.rotation.x = 0.52; ptSeg1.position.set(0, -0.1, -0.14);
  const ptSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.26, 8, 12), hairMat);
  ptSeg2.rotation.x = 0.2; ptSeg2.position.set(0, -0.32, -0.22);
  const ptCurl = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), hairMat);
  ptCurl.position.set(0, -0.49, -0.23);
  // Twin trailing red ribbon tails
  [-1, 1].forEach((side) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.018), bowMat);
    rib.position.set(side * 0.055, -0.16, -0.06);
    rib.rotation.set(0.38, 0, side * 0.28);
    ponytail.add(rib);
  });
  ponytail.add(scrunchie, ptSeg1, ptSeg2, ptCurl);
  head.add(ponytail);
  body.add(head);


  // Anger steaming effect (only visible during COW_RAGE_CUTSCENE)
  const angerGroup = new THREE.Group();
  angerGroup.visible = false;
  const steamMat = new THREE.MeshStandardMaterial({ color: 0xf0e9e9, roughness: 1, transparent: true, opacity: 0.72 });
  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), steamMat);
    p.position.set((i % 2 === 0 ? -1 : 1) * 0.48, 2.35 + (i % 3) * 0.22, 0);
    angerGroup.add(p);
    steamPuffs.push(p);
  }
  root.add(angerGroup);

  // Wearable Chest Rewards on Jeetu!
  const goldAccMat = new THREE.MeshStandardMaterial({ color: 0xe6be4c, roughness: 0.28, metalness: 0.82 });
  const roseAccMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.38, metalness: 0.2 });

  // Vintage Birthday Pin (betma_chest_1)
  const bdayPin = new THREE.Group();
  bdayPin.visible = false;
  const pinDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12), goldAccMat);
  pinDisc.rotation.x = Math.PI / 2;
  const pinGem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), roseAccMat);
  pinGem.position.z = 0.025;
  bdayPin.add(pinDisc, pinGem);
  bdayPin.position.set(0.18, 1.56, 0.35);
  body.add(bdayPin);

  // Golden Rajwada Crown (indore_chest_2)
  const crown = new THREE.Group();
  crown.visible = false;
  const cBand = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 18), goldAccMat);
  cBand.rotation.x = Math.PI / 2;
  crown.add(cBand);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), goldAccMat);
    tip.position.set(Math.sin(a) * 0.22, 0.09, Math.cos(a) * 0.22);
    crown.add(tip);
  }
  const cGem = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), roseAccMat);
  cGem.position.set(0, 0.05, 0.24);
  crown.add(cGem);
  crown.position.set(0, 0.45, 0.02);
  head.add(crown);

  // Meadow Flower Crown (Wardrobe option)
  const flowerCrown = new THREE.Group();
  flowerCrown.visible = false;
  const vineRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.285, 0.024, 6, 20),
    new THREE.MeshStandardMaterial({ color: 0x3b8042, roughness: 0.85 })
  );
  vineRing.rotation.x = Math.PI / 2;
  flowerCrown.add(vineRing);
  const fcCols = [0xf27d9e, 0xf5cf58, 0xfff8ec, 0x9b6ed1, 0xf28b50];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 8, 8),
      new THREE.MeshStandardMaterial({ color: fcCols[i % fcCols.length], roughness: 0.6 })
    );
    petal.position.set(Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29);
    flowerCrown.add(petal);
  }
  flowerCrown.position.set(0, 0.36, 0.02);
  head.add(flowerCrown);

  // Cute Detective / Birthday Beret (Wardrobe option)
  const detectiveBeret = new THREE.Group();
  detectiveBeret.visible = false;
  const beretMat = new THREE.MeshStandardMaterial({ color: 0xa8323e, roughness: 0.82 });
  const beretCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.14, 16), beretMat);
  beretCap.scale.set(1.08, 0.85, 1.12);
  beretCap.rotation.z = -0.18;
  const beretStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 6), beretMat);
  beretStem.position.set(0.02, 0.09, 0);
  detectiveBeret.add(beretCap, beretStem);
  detectiveBeret.position.set(0.03, 0.42, -0.02);
  head.add(detectiveBeret);

  // Festive VIP Birthday Sash (jal_chest_2)
  const vipSash = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.02, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.45 })
  );
  vipSash.visible = false;
  vipSash.position.set(0.0, 1.42, 0.37);
  vipSash.rotation.z = -0.58;
  body.add(vipSash);

  // Handheld Chai/Snack Cup (shown briefly during 'eat_sip' tasting animation)
  const snackCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.065, 0.17, 10),
    new THREE.MeshStandardMaterial({ color: 0xc2703e, roughness: 0.8 })
  );
  snackCup.visible = false;
  snackCup.position.set(0, -0.68, 0.08);
  rightArm.add(snackCup);

  // Hand-held Double-Scoop Artisan Gelato Cone (from Harbor Gelato!)
  const gelatoCone = new THREE.Group();
  gelatoCone.visible = false;
  const coneMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.24, 12),
    new THREE.MeshStandardMaterial({ color: 0xd9a15b, roughness: 0.82 })
  );
  coneMesh.rotation.x = Math.PI;
  const scoop1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf27d9e, roughness: 0.42 })
  );
  scoop1.position.y = 0.13;
  const scoop2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.078, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x7cc09e, roughness: 0.42 })
  );
  scoop2.position.set(0.02, 0.23, 0.0);
  gelatoCone.add(coneMesh, scoop1, scoop2);
  gelatoCone.position.set(0.02, -0.56, 0.16);
  gelatoCone.rotation.x = 0.38;
  rightArm.add(gelatoCone);

  // Bite / Tasting Prop held in Jeetu's sculpted right fingers during bench_eat!
  const biteSpoonGroup = new THREE.Group();
  const bsHandle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.22), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 }));
  bsHandle.position.set(0, 0, -0.05);
  const bsBowl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 }));
  bsBowl.scale.set(0.85, 0.28, 1.2);
  bsBowl.position.set(0, -0.004, -0.155);
  const bsFood = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }));
  bsFood.scale.set(1.0, 0.68, 1.0);
  bsFood.position.set(0, 0.014, -0.155);
  biteSpoonGroup.add(bsHandle, bsBowl, bsFood);
  biteSpoonGroup.position.set(0, -0.11, 0.03);
  biteSpoonGroup.rotation.set(Math.PI * 0.48, 0, 0);
  biteSpoonGroup.visible = false;
  rHandRig.group.add(biteSpoonGroup);

  const biteHandMorsel = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.016, 6, 14), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.25 }));
  biteHandMorsel.position.set(0, -0.125, 0.025);
  biteHandMorsel.rotation.x = Math.PI * 0.4;
  biteHandMorsel.visible = false;
  rHandRig.group.add(biteHandMorsel);

  const giftAnchor = new THREE.Group();
  giftAnchor.visible = false;
  giftAnchor.position.set(0, 1.24, 0.72);
  body.add(giftAnchor);
  let activeGiftDish = null;
  let currentBiteStyle = 'spoon';
  let blissActive = false;

  setShadow(root);
  return {
    root,
    parts: { body, head, leftArm, rightArm, lHandRig, rHandRig },
    setBiteStyle(style = 'spoon', dishType = '') {
      currentBiteStyle = style || 'spoon';
      if (dishType === 'pastry') {
        biteHandMorsel.material.color.setHex(0xc87d2e);
      } else {
        biteHandMorsel.material.color.setHex(0xea580c);
      }
      if (dishType === 'chaat') bsFood.material.color.setHex(0xf4c430);
      else if (dishType === 'malpua') bsFood.material.color.setHex(0xfef3c7);
      else bsFood.material.color.setHex(0xeab308);
    },
    setHappyEating(on) {
      blissActive = !!on;
      if (on) {
        leftBrow.rotation.z = Math.PI * 0.15 + 0.22;
        rightBrow.rotation.z = Math.PI * 0.15 - 0.22;
        smile.scale.set(1.18, 1.15, 1);
      } else {
        leftBrow.rotation.z = Math.PI * 0.15 + 0.08;
        rightBrow.rotation.z = Math.PI * 0.15 - 0.08;
        smile.scale.set(1, 1, 1);
      }
    },
    setGiftDish(dishType) {
      if (activeGiftDish) {
        giftAnchor.remove(activeGiftDish);
        activeGiftDish = null;
      }
      if (dishType) {
        activeGiftDish = createGiftDishMesh(dishType);
        activeGiftDish.scale.setScalar(0.85);
        giftAnchor.add(activeGiftDish);
        giftAnchor.visible = true;
      } else {
        giftAnchor.visible = false;
      }
    },
    setOutfitColors({ jacketColor, scarfColor } = {}) {
      if (jacketColor) jacketMat.color.set(jacketColor);
      if (scarfColor) scarfMat.color.set(scarfColor);
    },
    setTalking(on, t = 0) {
      face.talk(on, t);
    },
    setAccessories(unlockedIds = new Set()) {
      bdayPin.visible = unlockedIds.has('betma_chest_1');
      crown.visible = unlockedIds.has('indore_chest_2');
      vipSash.visible = unlockedIds.has('jal_chest_2');
      if (unlockedIds.has('khandwa_chest_2') && scarfMat.color.getHex() === 0xcf9b3a) {
        scarfMat.color.setHex(0xec4899);
      }
    },
    setWardrobe({ jacketColor, scarfColor, hat = 'bow', holdingGelato = false } = {}) {
      if (jacketColor) jacketMat.color.set(jacketColor);
      if (scarfColor) scarfMat.color.set(scarfColor);
      crown.visible = hat === 'tiara';
      flowerCrown.visible = hat === 'flowers';
      detectiveBeret.visible = hat === 'beret';
      if (hat === 'beret' && scarfColor) {
        beretMat.color.set(scarfColor);
      } else if (hat === 'beret' && jacketColor) {
        beretMat.color.set(jacketColor);
      }
      gelatoCone.visible = Boolean(holdingGelato);
    },
    setAngry(angry, t = 0) {
      angerGroup.visible = angry;
      if (angry) {
        leftBrow.rotation.z = Math.PI * 0.15 - 0.42;
        rightBrow.rotation.z = Math.PI * 0.15 + 0.42;
        smile.rotation.z = 0;
        skinMat.color.setHex(0xde7a6c);
        face.skinMat.color.setHex(0xde7a6c);
        steamPuffs.forEach((p, idx) => {
          const phase = (t * 2.4 + idx * 0.37) % 1;
          p.position.set((idx % 2 === 0 ? -1 : 1) * (0.45 + phase * 0.4), 2.35 + phase * 1.1, Math.sin(t * 10 + idx) * 0.14);
          p.scale.setScalar(0.55 + phase * 0.85);
        });
      } else {
        leftBrow.rotation.z = Math.PI * 0.15 + 0.08;
        rightBrow.rotation.z = Math.PI * 0.15 - 0.08;
        smile.rotation.z = Math.PI;
        skinMat.color.setHex(0xe3ac89);
        face.skinMat.color.setHex(0xe3ac89);
      }
    },
    animate(t, speed, grounded, hugging = false, pose = 'normal') {
      face.blink(t, 0.2);
      // Reset articulated knee bends & hand curls every frame unless pose overrides
      leftLegRig.knee.rotation.x = 0;
      rightLegRig.knee.rotation.x = 0;
      lHandRig.group.rotation.set(0, 0, 0);
      rHandRig.group.rotation.set(0, 0, 0);
      lHandRig.setCurl(0.28);
      rHandRig.setCurl(0.28);
      biteSpoonGroup.visible = false;
      biteHandMorsel.visible = false;

      snackCup.visible = pose === 'eat_sip' && !activeGiftDish;
      giftAnchor.visible =
        !!activeGiftDish &&
        (pose === 'eat_sip' ||
          pose === 'gift_hold' ||
          pose === 'offer_laddoo' ||
          pose === 'bench_eat_walk' ||
          pose === 'bench_eat');

      if (pose === 'bench_eat_walk') {
        // Walking happily to the nearest stall bench carrying the dish carefully in both sculpted palms!
        const stride = t * 10.2;
        leftLeg.rotation.x = Math.sin(stride) * 0.5;
        rightLeg.rotation.x = -Math.sin(stride) * 0.5;
        leftLegRig.knee.rotation.x = Math.max(0, -Math.sin(stride)) * 0.42;
        rightLegRig.knee.rotation.x = Math.max(0, Math.sin(stride)) * 0.42;
        leftArm.rotation.x = -1.2;
        leftArm.rotation.z = 0.24;
        rightArm.rotation.x = -1.2;
        rightArm.rotation.z = -0.24;
        lHandRig.group.rotation.x = -1.3;
        rHandRig.group.rotation.x = -1.3;
        lHandRig.setCurl(0.18);
        rHandRig.setCurl(0.18);
        giftAnchor.position.set(0, 1.24 + Math.abs(Math.sin(stride)) * 0.03, 0.72);
        body.position.y = Math.abs(Math.sin(stride)) * 0.055;
        body.rotation.x = 0.05;
        head.rotation.x = 0.06;
        head.rotation.z = Math.sin(stride * 0.5) * 0.04;
        ponytail.rotation.x = 0.22 + Math.sin(t * 7) * 0.09;
        scarfTail.rotation.x = 0.34 + Math.sin(t * 6) * 0.1;
        return;
      }

      if (pose === 'drive_car') {
        const flutter = Math.min(1.0, Math.abs(speed) / 14);
        body.position.y = -0.36;
        body.rotation.x = -0.20;
        leftLeg.rotation.x = -1.18;
        rightLeg.rotation.x = -1.18;
        leftLegRig.knee.rotation.x = 0.86;
        rightLegRig.knee.rotation.x = 0.86;
        leftArm.rotation.x = -1.32;
        leftArm.rotation.z = 0.22;
        rightArm.rotation.x = -1.32;
        rightArm.rotation.z = -0.22;
        lHandRig.setCurl(0.65);
        rHandRig.setCurl(0.65);
        head.rotation.x = 0.1;
        head.rotation.z = Math.sin(t * 2.2) * 0.02;
        ponytail.rotation.x = 0.28 + flutter * 0.55 + Math.sin(t * (6 + flutter * 14)) * (0.06 + flutter * 0.14);
        scarfTail.rotation.x = 0.42 + flutter * 0.75 + Math.sin(t * (5 + flutter * 16)) * (0.08 + flutter * 0.16);
        return;
      }

      if (pose === 'drive_scooter') {
        const flutter = Math.min(1.0, Math.abs(speed) / 10);
        body.position.y = -0.16 + Math.sin(t * (8 + flutter * 12)) * 0.008 * flutter;
        body.rotation.x = 0.12;
        leftLeg.rotation.x = -1.12;
        rightLeg.rotation.x = -1.12;
        leftLegRig.knee.rotation.x = 1.24;
        rightLegRig.knee.rotation.x = 1.24;
        leftArm.rotation.x = -1.18;
        leftArm.rotation.z = 0.28;
        rightArm.rotation.x = -1.18;
        rightArm.rotation.z = -0.28;
        lHandRig.setCurl(0.75);
        rHandRig.setCurl(0.75);
        head.rotation.x = -0.06;
        ponytail.rotation.x = 0.36 + flutter * 0.68 + Math.sin(t * (7 + flutter * 15)) * (0.08 + flutter * 0.15);
        scarfTail.rotation.x = 0.48 + flutter * 0.85 + Math.sin(t * (6 + flutter * 17)) * (0.1 + flutter * 0.18);
        return;
      }

      if (pose === 'bench_eat') {
        // Seated cleanly ON the wooden bench slats: thighs horizontal, knees bent 90° down, sneakers planted!
        const cycle = (t * 0.38) % 1; // ~2.6s per delicious bite/sip
        // 0..0.28 reach to plate, 0.28..0.55 lift to mouth, 0.55..0.78 savor & chew happily, 0.78..1 lower
        let reach = 0;
        if (cycle < 0.28) reach = 0;
        else if (cycle < 0.55) reach = (cycle - 0.28) / 0.27;
        else if (cycle < 0.78) reach = 1;
        else reach = 1 - (cycle - 0.78) / 0.22;
        const smooth = reach * reach * (3 - 2 * reach);
        const chewing = cycle >= 0.52 && cycle <= 0.84;

        body.position.y = -0.34 + (chewing ? Math.sin(t * 14) * 0.008 : 0);
        body.rotation.x = 0.06 + (chewing ? Math.sin(t * 4.5) * 0.025 : 0);
        leftLeg.rotation.x = -Math.PI * 0.48;
        rightLeg.rotation.x = -Math.PI * 0.48;
        leftLegRig.knee.rotation.x = Math.PI * 0.48 + (chewing ? Math.sin(t * 5.2) * 0.04 : 0);
        rightLegRig.knee.rotation.x = Math.PI * 0.48 - (chewing ? Math.sin(t * 5.2) * 0.04 : 0);

        // Left sculpted hand/palm cups the plate/cup over lap
        leftArm.rotation.x = -0.96 - (currentBiteStyle === 'sip' ? smooth * 0.22 : 0);
        leftArm.rotation.z = 0.28;
        lHandRig.group.rotation.set(-1.18, 0.25, 0);
        lHandRig.setCurl(0.24);

        if (currentBiteStyle === 'sip') {
          // Both hands cradle the tall kulhad/glass gently lifting it to Jeetu's lips!
          giftAnchor.position.set(0, 1.06 + smooth * 0.44, 0.64 - smooth * 0.28);
          rightArm.rotation.x = -0.96 - smooth * 0.52;
          rightArm.rotation.z = -0.28;
          rHandRig.group.rotation.set(-1.12, -0.25, 0);
          rHandRig.setCurl(0.62);
          head.rotation.x = 0.14 - smooth * 0.24;
        } else {
          // Left palm holds plate steady; right sculpted fingers lift spoon or jalebi/pastry bite up to mouth!
          giftAnchor.position.set(-0.08, 1.02, 0.64);
          rightArm.rotation.x = -1.04 - smooth * 0.72;
          rightArm.rotation.z = -0.34 + smooth * 0.28;
          rHandRig.group.rotation.set(-0.62 - smooth * 0.45, -0.25, 0.12);
          rHandRig.setCurl(0.76);
          biteSpoonGroup.visible = currentBiteStyle === 'spoon';
          biteHandMorsel.visible = currentBiteStyle === 'hand';
          head.rotation.x = 0.2 - smooth * 0.18 + (chewing ? Math.sin(t * 11) * 0.045 : 0);
        }

        head.rotation.z = chewing ? Math.sin(t * 4.2) * 0.08 : Math.sin(t * 1.4) * 0.03;
        if (chewing || blissActive) {
          face.talk(true, t * 0.7);
          smile.scale.set(1.18, 1.12, 1);
        } else {
          face.talk(false, t);
          smile.scale.set(1.06, 1.04, 1);
        }
        ponytail.rotation.x = 0.16 + (chewing ? Math.sin(t * 6.5) * 0.05 : 0);
        scarfTail.rotation.x = 0.18;
        return;
      }

      if (pose === 'receive_gift') {
        // Reaching both open sculpted palms forward happily to accept the food plate from the shopkeeper!
        leftArm.rotation.x = -1.28 + Math.sin(t * 4.5) * 0.04;
        leftArm.rotation.z = 0.24;
        rightArm.rotation.x = -1.28 + Math.sin(t * 4.5) * 0.04;
        rightArm.rotation.z = -0.24;
        lHandRig.group.rotation.x = -1.32;
        rHandRig.group.rotation.x = -1.32;
        lHandRig.setCurl(0.12);
        rHandRig.setCurl(0.12);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        body.position.y = Math.sin(t * 2.8) * 0.02;
        body.rotation.x = 0.06;
        head.rotation.x = 0.05;
        head.rotation.z = Math.sin(t * 2.6) * 0.04;
        return;
      }
      if (pose === 'eat_sip') {
        const sip = Math.sin(t * 5.2);
        rightArm.rotation.x = -1.22 + sip * 0.18;
        rightArm.rotation.z = -0.26;
        leftArm.rotation.x = -1.16;
        leftArm.rotation.z = 0.26;
        lHandRig.group.rotation.x = -1.2;
        rHandRig.group.rotation.x = -1.2;
        lHandRig.setCurl(0.42);
        rHandRig.setCurl(0.58);
        giftAnchor.position.set(0, 1.32 + Math.max(0, sip) * 0.06, 0.62);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        body.position.y = Math.abs(Math.sin(t * 5.2)) * 0.03;
        body.rotation.x = -0.02;
        head.rotation.x = 0.08 + sip * 0.06;
        head.rotation.z = Math.sin(t * 3.0) * 0.05;
        return;
      }
      giftAnchor.position.set(0, 1.24, 0.72);
      if (pose === 'photo_pose') {
        // Joyful birthday selfie pose!
        rightArm.rotation.x = -2.55 + Math.sin(t * 6.5) * 0.12;
        rightArm.rotation.z = -0.42;
        leftArm.rotation.x = -0.35;
        leftArm.rotation.z = 0.48;
        lHandRig.setCurl(0.2);
        rHandRig.setCurl(0.15);
        leftLeg.rotation.x = -0.08;
        rightLeg.rotation.x = 0.12;
        body.position.y = Math.sin(t * 3.2) * 0.04;
        body.rotation.x = 0;
        head.rotation.x = -0.06;
        head.rotation.z = 0.16;
        ponytail.rotation.x = 0.18 + Math.sin(t * 5) * 0.08;
        return;
      }
      if (pose === 'park_ride') {
        // Seated happily on the spinning merry-go-round holding on!
        body.position.y = -0.36;
        body.rotation.x = -0.08;
        leftLeg.rotation.x = -1.25;
        rightLeg.rotation.x = -1.25;
        leftLegRig.knee.rotation.x = 1.1;
        rightLegRig.knee.rotation.x = 1.1;
        leftArm.rotation.x = -1.15;
        leftArm.rotation.z = 0.25;
        rightArm.rotation.x = -1.15;
        rightArm.rotation.z = -0.25;
        lHandRig.setCurl(0.85);
        rHandRig.setCurl(0.85);
        head.rotation.x = -0.05;
        head.rotation.z = Math.sin(t * 3.4) * 0.1;
        ponytail.rotation.x = 0.45 + Math.sin(t * 8) * 0.12;
        return;
      }
      if (pose === 'pray') {
        // Joined palms in Namaste at chest + gentle serene bow seeking blessings
        leftArm.rotation.x = -1.18;
        leftArm.rotation.z = 0.58;
        rightArm.rotation.x = -1.18;
        rightArm.rotation.z = -0.58;
        lHandRig.group.rotation.set(-0.35, Math.PI / 2, 0);
        rHandRig.group.rotation.set(-0.35, -Math.PI / 2, 0);
        lHandRig.setCurl(0.05);
        rHandRig.setCurl(0.05);
        leftLeg.rotation.x = -0.04;
        rightLeg.rotation.x = -0.04;
        body.position.y = Math.sin(t * 1.8) * 0.025;
        body.rotation.x = 0.14 + Math.sin(t * 1.4) * 0.03;
        head.rotation.x = 0.18 + Math.sin(t * 1.4) * 0.02;
        head.rotation.z = 0;
        ponytail.rotation.x = 0.18;
        return;
      }
      if (pose === 'ring_bell') {
        // Reach right arm high overhead straight forward-up to visibly hit the ceiling-hanging brass bell!
        const strike = Math.sin(t * 5.2);
        rightArm.rotation.x = -2.85 + Math.max(0, strike) * 0.28;
        rightArm.rotation.z = -0.08;
        rHandRig.setCurl(0.18);
        leftArm.rotation.x = -0.55;
        leftArm.rotation.z = 0.24;
        leftLeg.rotation.x = -0.05;
        rightLeg.rotation.x = 0.08;
        body.position.y = Math.max(0, strike) * 0.05;
        body.rotation.x = -0.08;
        head.rotation.x = -0.32;
        head.rotation.z = 0.04;
        ponytail.rotation.x = 0.26;
        return;
      }
      if (pose === 'wave_aarti') {
        // Right arm raised in front tracing a graceful CLOCKWISE aarti circle (Top -> Right -> Bottom -> Left)
        const ang = Math.PI / 2 - t * 3.4;
        rightArm.rotation.x = -1.45 - Math.sin(ang) * 0.34;
        rightArm.rotation.z = -0.18 - Math.cos(ang) * 0.34;
        rHandRig.setCurl(0.62);
        leftArm.rotation.x = -1.05;
        leftArm.rotation.z = 0.36;
        leftLeg.rotation.x = -0.04;
        rightLeg.rotation.x = -0.04;
        body.position.y = Math.sin(t * 2.2) * 0.02;
        body.rotation.x = 0.06;
        head.rotation.x = -0.06;
        head.rotation.z = Math.cos(ang) * 0.06;
        ponytail.rotation.x = 0.15;
        return;
      }
      if (pose === 'offer_laddoo') {
        // Both sculpted hands extended gracefully forward holding the saffron laddoo brass thali level!
        const lift = Math.sin(t * 2.6) * 0.04;
        giftAnchor.position.set(0, 1.38 + lift, 0.86);
        leftArm.rotation.x = -1.32 - lift;
        leftArm.rotation.z = 0.22;
        rightArm.rotation.x = -1.32 - lift;
        rightArm.rotation.z = -0.22;
        lHandRig.group.rotation.x = -1.32;
        rHandRig.group.rotation.x = -1.32;
        lHandRig.setCurl(0.18);
        rHandRig.setCurl(0.18);
        leftLeg.rotation.x = -0.03;
        rightLeg.rotation.x = -0.03;
        body.position.y = Math.sin(t * 2.0) * 0.02;
        body.rotation.x = 0.09;
        head.rotation.x = 0.06;
        head.rotation.z = 0;
        ponytail.rotation.x = 0.18;
        return;
      }
      if (pose === 'pet') {
        // Gentle affectionate petting motion reaching out to stroke Jeetu the Cow
        const stroke = Math.sin(t * 7.5);
        rightArm.rotation.x = -1.28 + stroke * 0.18;
        rightArm.rotation.z = -0.16 + stroke * 0.08;
        rHandRig.setCurl(0.08);
        leftArm.rotation.x = -0.35;
        leftArm.rotation.z = 0.18;
        leftLeg.rotation.x = -0.05;
        rightLeg.rotation.x = -0.05;
        body.position.y = Math.sin(t * 3.2) * 0.025;
        body.rotation.x = 0.12;
        head.rotation.x = 0.08;
        head.rotation.z = 0.14 + Math.sin(t * 3.2) * 0.04;
        ponytail.rotation.x = 0.12;
        return;
      }
      if (pose === 'sit_feed' || pose === 'sit_watch') {
        // Seated peacefully on the stepped marble Sarovar ghat shore with natural bent knees
        body.position.y = -0.46;
        body.rotation.x = 0.12;
        leftLeg.rotation.x = -1.35;
        rightLeg.rotation.x = -1.35;
        leftLegRig.knee.rotation.x = 1.25;
        rightLegRig.knee.rotation.x = 1.25;
        if (pose === 'sit_feed') {
          const toss = Math.max(0, Math.sin(t * 2.8));
          rightArm.rotation.x = -0.95 - toss * 0.68;
          rightArm.rotation.z = -0.14 + toss * 0.1;
          rHandRig.setCurl(0.18 + (1 - toss) * 0.45);
          leftArm.rotation.x = -0.52;
          leftArm.rotation.z = 0.16;
        } else {
          leftArm.rotation.x = -0.44;
          leftArm.rotation.z = 0.16;
          rightArm.rotation.x = -0.44;
          rightArm.rotation.z = -0.16;
        }
        head.rotation.x = 0.24 + Math.sin(t * 1.6) * 0.05;
        head.rotation.z = Math.sin(t * 0.9) * 0.05;
        ponytail.rotation.x = 0.1;
        return;
      }
      body.rotation.x = 0;
      head.rotation.x = 0;
      if (hugging) {
        leftArm.rotation.x = -1.25;
        leftArm.rotation.z = 0.42;
        rightArm.rotation.x = -1.25;
        rightArm.rotation.z = -0.42;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        body.position.y = Math.sin(t * 3.5) * 0.04;
        head.rotation.z = 0.14;
        return;
      }
      const moveAmt = Math.min(1, speed / 9);
      const stride = t * 11.5;
      if (grounded) {
        leftLeg.rotation.x = Math.sin(stride) * 0.62 * moveAmt;
        rightLeg.rotation.x = -Math.sin(stride) * 0.62 * moveAmt;
        leftLegRig.knee.rotation.x = Math.max(0, -Math.sin(stride)) * 0.48 * moveAmt;
        rightLegRig.knee.rotation.x = Math.max(0, Math.sin(stride)) * 0.48 * moveAmt;
        leftArm.rotation.x = -Math.sin(stride) * 0.52 * moveAmt;
        rightArm.rotation.x = Math.sin(stride) * 0.52 * moveAmt;
        body.position.y = Math.abs(Math.sin(stride)) * 0.07 * moveAmt + Math.sin(t * 2.2) * 0.02;
      } else {
        leftLeg.rotation.x = -0.35;
        rightLeg.rotation.x = 0.45;
        leftLegRig.knee.rotation.x = 0.55;
        rightLegRig.knee.rotation.x = 0.35;
        leftArm.rotation.x = -1.0;
        rightArm.rotation.x = -0.7;
      }
      leftArm.rotation.z = -0.1 - moveAmt * 0.04;
      rightArm.rotation.z = 0.1 + moveAmt * 0.04;
      head.rotation.z = Math.sin(t * 1.9) * 0.032 + Math.sin(stride * 0.5) * 0.04 * moveAmt;
      head.rotation.x = Math.sin(t * 1.5) * 0.022 + moveAmt * 0.035;
      ponytail.rotation.x = Math.sin(t * 7.2) * 0.14 + moveAmt * 0.48;
      ponytail.rotation.z = Math.sin(t * 5.8) * (0.06 + moveAmt * 0.12);
      scarfTail.rotation.x = 0.24 + moveAmt * 0.54 + Math.sin(t * 6.2) * 0.12;
      scarfTail.rotation.z = Math.cos(t * 4.5) * (0.05 + moveAmt * 0.09);
    },
  };
}

/**
 * Naturalistic 3D spotted cow ("Jeetu the Cow"), facing +Z locally for clean 3D yaw.
 */
export function createCowRig(textures) {
  const root = new THREE.Group();
  root.name = 'JeetuTheCow';
  addShadowDisc(root, 0.78, 1.25, 0.36);

  const hideMat = new THREE.MeshStandardMaterial({
    map: textures.cowHide(),
    roughness: 0.86,
    metalness: 0.01,
  });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.84 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x261f1c, roughness: 0.76 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0xdca5a8, roughness: 0.72 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xdad0b8, roughness: 0.48 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc29332, roughness: 0.3, metalness: 0.84 });
  const headbandMat = new THREE.MeshStandardMaterial({ color: 0xa81f32, roughness: 0.72 });

  const inner = new THREE.Group();
  inner.rotation.y = -Math.PI / 2; // align local +X cow body to +Z forward yaw
  root.add(inner);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.25, 10, 18), hideMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.set(0, 1.26, 0);
  inner.add(torso);

  const udder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), snoutMat);
  udder.position.set(-0.34, 0.76, 0);
  inner.add(udder);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.96, 1.46, 0);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.74, 8), creamMat);
  tailStem.position.y = -0.35;
  tailStem.rotation.z = -0.2;
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), darkMat);
  tailTuft.position.set(-0.09, -0.72, 0);
  tailPivot.add(tailStem, tailTuft);
  inner.add(tailPivot);

  const legs = [];
  [[0.58, 0.9, 0.29], [0.58, 0.9, -0.29], [-0.58, 0.9, 0.29], [-0.58, 0.9, -0.29]].forEach(([x, y, z]) => {
    const leg = new THREE.Group();
    leg.position.set(x, y, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.76, 10), creamMat);
    upper.position.y = -0.35;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.17, 10), darkMat);
    hoof.position.y = -0.8;
    leg.add(upper, hoof);
    inner.add(leg);
    legs.push(leg);
  });

  const headPivot = new THREE.Group();
  headPivot.position.set(0.86, 1.54, 0);
  inner.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.56, 12), hideMat);
  neck.rotation.z = -0.6;
  neck.position.set(0.06, -0.05, 0);
  headPivot.add(neck);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.042, 8, 18), headbandMat);
  collar.rotation.y = Math.PI / 2;
  collar.position.set(0.1, -0.06, 0);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.17, 12), brassMat);
  bell.position.set(0.24, -0.42, 0);
  headPivot.add(collar, bell);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.55, 0.56), hideMat);
  skull.position.set(0.42, 0.18, 0);
  headPivot.add(skull);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.5), snoutMat);
  muzzle.position.set(0.76, 0.06, 0);
  headPivot.add(muzzle);

  [-0.12, 0.12].forEach((nz) => {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkMat);
    n.position.set(0.92, 0.08, nz);
    headPivot.add(n);
  });

  const eyelids = [];
  [-0.285, 0.285].forEach((ez) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), darkMat);
    eye.position.set(0.55, 0.26, ez);
    headPivot.add(eye);
    eyelids.push(eye);
  });

  [-0.21, 0.21].forEach((hz) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 10), hornMat);
    horn.position.set(0.32, 0.54, hz);
    horn.rotation.x = hz > 0 ? 0.55 : -0.55;
    horn.rotation.z = -0.22;
    headPivot.add(horn);
  });

  const ears = [];
  [-0.36, 0.36].forEach((ez) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.13, 0.3), darkMat);
    ear.position.set(0.28, 0.32, ez);
    ear.rotation.x = ez > 0 ? -0.32 : 0.32;
    headPivot.add(ear);
    ears.push(ear);
  });

  const headband = new THREE.Group();
  headband.visible = false;
  const bandRing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.6), headbandMat);
  bandRing.position.set(0.4, 0.38, 0);
  const knotL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.075, 0.045), headbandMat);
  knotL.position.set(0.04, 0.36, 0.12);
  knotL.rotation.z = 0.26;
  const knotR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.045), headbandMat);
  knotR.position.set(0.04, 0.3, -0.1);
  knotR.rotation.z = 0.45;
  headband.add(bandRing, knotL, knotR);
  headPivot.add(headband);

  // Wearable Chest Rewards on Jeetu the Cow!
  // 1. Upgraded gleaming oversized Cow Bell Charm (betma_chest_2)
  const charmBell = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.2, metalness: 0.9 })
  );
  charmBell.visible = false;
  charmBell.position.set(0.28, -0.46, 0);
  headPivot.add(charmBell);

  // 2. Cool Aviator Sunglasses (indore_chest_1)
  const shades = new THREE.Group();
  shades.visible = false;
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.15, metalness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd9b120, roughness: 0.3, metalness: 0.85 });
  [-0.29, 0.29].forEach((sz) => {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.05), lensMat);
    lens.position.set(0.57, 0.27, sz);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.04), rimMat);
    rim.position.set(0.56, 0.27, sz);
    shades.add(rim, lens);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.56), rimMat);
  bridge.position.set(0.62, 0.28, 0);
  shades.add(bridge);
  headPivot.add(shades);

  // 3. Festive Marigold Garland (khandwa_chest_1)
  const garland = new THREE.Group();
  garland.visible = false;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fCol = i % 2 === 0 ? 0xf97316 : 0xfacc15;
    const bloom = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.085, 0),
      new THREE.MeshStandardMaterial({ color: fCol, roughness: 0.82 })
    );
    bloom.position.set(0.06 + Math.cos(a) * 0.14, -0.06 + Math.sin(a) * 0.38, Math.sin(a + 0.5) * 0.39);
    garland.add(bloom);
  }
  headPivot.add(garland);

  // 4. Embroidered Phulkari Ribbon Bow on right horn (jal_chest_1)
  const phulkariBow = new THREE.Group();
  phulkariBow.visible = false;
  const bowMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.65 });
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
  const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.05), bowMat);
  bowL.position.x = -0.09;
  bowL.rotation.z = 0.28;
  const bowR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.05), bowMat);
  bowR.position.x = 0.09;
  bowR.rotation.z = -0.28;
  phulkariBow.add(bowKnot, bowL, bowR);
  phulkariBow.position.set(0.35, 0.64, 0.34);
  phulkariBow.rotation.x = 0.45;
  headPivot.add(phulkariBow);

  setShadow(root);
  return {
    root,
    setHeadband(on) {
      headband.visible = !!on;
    },
    setHeadbandColor(hex) {
      if (hex) headbandMat.color.set(hex);
    },
    setAccessories(unlockedIds = new Set()) {
      charmBell.visible = unlockedIds.has('betma_chest_2');
      bell.visible = !charmBell.visible;
      shades.visible = unlockedIds.has('indore_chest_1');
      garland.visible = unlockedIds.has('khandwa_chest_1');
      phulkariBow.visible = unlockedIds.has('jal_chest_1');
    },
    animate(t, speed, headTiltAngle = 0, stamping = false, idleTime = 0, resting = false) {
      if (resting) {
        root.scale.y = 0.72;
        legs.forEach((l) => {
          l.rotation.z = 0.78;
        });
        headPivot.rotation.z = headTiltAngle * 0.6 + Math.sin(t * 1.4) * 0.04;
        tailPivot.rotation.x = Math.sin(t * 2.2) * 0.18;
        const blinkR = Math.sin(t * 0.7) > 0.94;
        eyelids.forEach((e) => (e.scale.y = blinkR ? 0.15 : 1));
        return;
      }
      root.scale.y = 1.0;
      const stride = t * (stamping ? 22 : 9.5);
      const amp = Math.min(1, speed / 7) * (stamping ? 0.62 : 0.4);
      legs[0].rotation.z = Math.sin(stride) * amp;
      legs[3].rotation.z = Math.sin(stride) * amp;
      legs[1].rotation.z = -Math.sin(stride) * amp;
      legs[2].rotation.z = -Math.sin(stride) * amp;

      // Playful idle cow moods when standing still: gentle grazing & occasional impatient hoof-stomp!
      let moodTilt = 0;
      if (speed < 0.8 && !stamping && idleTime > 2.2) {
        const cycle = (idleTime - 2.2) % 8.0;
        if (cycle < 3.6) {
          // Grazing dip down toward the grass
          moodTilt = -0.52 * Math.sin((cycle / 3.6) * Math.PI);
        } else if (cycle > 5.8 && cycle < 6.7) {
          // Cute impatient hoof-stomp!
          legs[0].rotation.z = Math.sin((cycle - 5.8) * 18) * 0.42;
        }
      }

      headPivot.rotation.z = headTiltAngle + moodTilt + Math.sin(t * 2.0) * 0.035;
      bell.rotation.z = Math.sin(stride) * amp * 0.5;
      charmBell.rotation.z = Math.sin(stride) * amp * 0.55;
      tailPivot.rotation.x = Math.sin(t * (idleTime > 2.2 ? 5.2 : 3.5)) * (idleTime > 2.2 ? 0.34 : 0.2);
      ears[0].rotation.x = -0.32 + Math.sin(t * 3.0) * 0.09;
      ears[1].rotation.x = 0.32 - Math.sin(t * 3.0) * 0.09;
      if (headband.visible) {
        knotL.rotation.z = 0.26 + Math.sin(t * 14) * 0.2;
        knotR.rotation.z = 0.42 - Math.sin(t * 12) * 0.16;
      }
      const blinking = Math.sin(t * 0.85) > 0.96;
      eyelids.forEach((e) => (e.scale.y = blinking ? 0.15 : 1));
    },
  };
}

export function createJaiuuRig() {
  const root = new THREE.Group();
  root.name = 'Jaiuu';
  addShadowDisc(root, 0.62, 0.5, 0.34);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd69e7a, roughness: 0.62 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.78 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x2d7d4f, roughness: 0.68 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.84 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe6e2dc, roughness: 0.52 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x16110e, roughness: 0.56 });

  const body = new THREE.Group();
  root.add(body);

  const legGeo = new THREE.CapsuleGeometry(0.115, 0.52, 6, 10);
  [-0.17, 0.17].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, pantMat);
    leg.position.set(lx, 0.54, 0);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.34), shoeMat);
    shoe.position.set(lx, 0.08, 0.05);
    body.add(leg, shoe);
  });

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.36, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x2c221b, roughness: 0.6 }));
  belt.position.y = 0.92;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.98, 16), hoodieMat);
  torso.position.y = 1.4;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.54), stripeMat);
  stripe.position.set(0, 1.42, 0.14);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e2835, roughness: 0.82 }));
  pocket.position.set(0, 1.15, 0.34);
  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.075, 8, 16), hoodieMat);
  hoodCollar.rotation.x = Math.PI / 2;
  hoodCollar.position.y = 1.88;
  [-0.08, 0.08].forEach((dx) => {
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 6), shoeMat);
    str.position.set(dx, 1.72, 0.34);
    body.add(str);
  });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 12), skinMat);
  neck.position.y = 1.98;
  body.add(belt, torso, stripe, pocket, hoodCollar, neck);

  const armGeo = new THREE.CapsuleGeometry(0.095, 0.44, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.44, 1.8, 0);
  const lArmM = new THREE.Mesh(armGeo, hoodieMat);
  lArmM.position.y = -0.24;
  const lHandRig = buildSculptedHand(skinMat, -1, { scale: 1.05 });
  lHandRig.group.position.set(0, -0.5, 0);
  leftArm.add(lArmM, lHandRig.group);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.44, 1.8, 0);
  const rArmM = new THREE.Mesh(armGeo, hoodieMat);
  rArmM.position.y = -0.24;
  const rHandRig = buildSculptedHand(skinMat, 1, { scale: 1.05 });
  rHandRig.group.position.set(0, -0.5, 0);
  rightArm.add(rArmM, rHandRig.group);
  body.add(rightArm);

  const head = new THREE.Group();
  head.position.set(0, 2.3, 0);
  const face = attachRealisticFace(head, {
    r: 0.34,
    skinColor: 0xd69e7a,
    hairColor: 0x16110e,
    irisColor: 0x3b2314,
    lipColor: 0x9b504c,
    smileScale: 1.15,
  });
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.y = 0.05;
  const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.2), hairMat);
  tuft.position.set(0.03, 0.25, 0.22);
  tuft.rotation.set(0.28, 0, -0.1);
  head.add(hair, tuft);
  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.21, 0.42, 12),
    new THREE.MeshStandardMaterial({ color: 0xd4a33a, roughness: 0.5, metalness: 0.25 })
  );
  hat.position.set(0, 0.5, 0);
  hat.rotation.z = -0.14;
  head.add(hat);
  body.add(head);

  setShadow(root);
  return {
    root,
    parts: { body, head, leftArm, rightArm },
    animate(t, shivering = false, hugging = false) {
      face.blink(t, 1.3);
      if (hugging) {
        body.position.set(0, Math.sin(t * 3.5) * 0.04, 0);
        leftArm.rotation.x = -1.25;
        leftArm.rotation.z = 0.42;
        rightArm.rotation.x = -1.25;
        rightArm.rotation.z = -0.42;
        head.rotation.z = -0.14;
        return;
      }
      if (shivering) {
        body.position.x = Math.sin(t * 78) * 0.07;
        body.position.y = Math.abs(Math.sin(t * 52)) * 0.04;
        leftArm.rotation.x = -0.9;
        leftArm.rotation.z = -0.32 + Math.sin(t * 60) * 0.07;
        rightArm.rotation.x = -0.9;
        rightArm.rotation.z = 0.32 - Math.sin(t * 60) * 0.07;
      } else {
        body.position.set(0, Math.sin(t * 2.6) * 0.025, 0);
        leftArm.rotation.x = 0;
        leftArm.rotation.z = 0;
        rightArm.rotation.x = -2.2 + Math.sin(t * 6) * 0.25;
        rightArm.rotation.z = -0.25;
      }
      head.rotation.z = 0;
    },
  };
}

export function createNPCRig(npc) {
  const root = new THREE.Group();
  root.name = npc.id;
  addShadowDisc(root, 0.62, 0.54, 0.34);

  const skinColor = npc.skin || 0xc88d68;
  const hairColor = npc.hair || 0x1e1612;
  const isFemale = !!npc.isFemale;
  const hatStyle = npc.hatStyle || 'turban'; // 'turban' | 'chef' | 'barista' | 'hair'
  const outfitColor = npc.tint || '#b45309';

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.64 });
  const kurtaMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.78 });
  const lowerMat = new THREE.MeshStandardMaterial({ color: npc.pantColor || 0xeae1d2, roughness: 0.86 });
  const apronMat = new THREE.MeshStandardMaterial({ color: npc.apronColor || 0xfaf6ee, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.62 });
  const headWearMat = new THREE.MeshStandardMaterial({ color: npc.turban || '#c96f32', roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.36, metalness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.66 });

  // Articulated two legs + shoes/sandals
  [-0.16, 0.16].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.108, 0.5, 6, 10), lowerMat);
    leg.position.set(lx, 0.5, 0);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.12, 0.32), shoeMat);
    shoe.position.set(lx, 0.07, 0.04);
    root.add(leg, shoe);
  });

  // Detailed Torso: Collared Kurta / Shirt + Waist Sash / Belt + Buttons + Optional Apron/Dupatta
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, 0.96, 16), kurtaMat);
  torso.position.y = 1.38;
  root.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.1, 14), accentMat);
  belt.position.y = 0.95;
  root.add(belt);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 14), kurtaMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.84;
  root.add(collar);

  // Placket + brass buttons OR shopkeeper apron
  if (hatStyle === 'chef' || hatStyle === 'barista') {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.84, 0.08), apronMat);
    apron.position.set(0, 1.18, 0.33);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 6, 12, Math.PI), apronMat);
    strap.position.set(0, 1.72, 0.12);
    strap.rotation.x = -0.35;
    root.add(apron, strap);
  } else {
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.04), accentMat);
    placket.position.set(0, 1.62, 0.32);
    root.add(placket);
    [1.72, 1.58, 1.44].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), new THREE.MeshStandardMaterial({ color: 0xfde68a, metalness: 0.7 }));
      btn.position.set(0, by, 0.35);
      root.add(btn);
    });
    if (isFemale) {
      const dupatta = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.06), new THREE.MeshStandardMaterial({ color: npc.turban || 0xf59e0b, roughness: 0.8 }));
      dupatta.position.set(-0.2, 1.38, 0.33);
      dupatta.rotation.z = -0.32;
      root.add(dupatta);
    }
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.22, 12), skinMat);
  neck.position.y = 1.94;
  root.add(neck);

  // Detailed Realistic Head & Face (eyes+iris+lashes+blinking, nose, ears, lips, mustache/beard/earrings)
  const head = new THREE.Group();
  head.position.set(0, 2.24, 0);
  const face = attachRealisticFace(head, {
    r: 0.32,
    skinColor,
    hairColor,
    irisColor: 0x3f2416,
    lipColor: isFemale ? 0xb8525d : 0x9b544c,
    bindi: isFemale,
    earrings: isFemale,
    blush: isFemale,
    mustache: !isFemale && npc.hasMustache !== false,
    beard: !!npc.hasBeard,
    smileScale: 1.08,
  });

  if (hatStyle === 'turban') {
    const tBase = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.125, 10, 18), headWearMat);
    tBase.rotation.x = Math.PI / 2;
    tBase.position.y = 0.22;
    const tFold = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), headWearMat);
    tFold.position.y = 0.2;
    const kalgi = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), accentMat);
    kalgi.position.set(0.08, 0.34, 0.29);
    head.add(tBase, tFold, kalgi);
  } else if (hatStyle === 'chef') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.3, 0.18, 16), apronMat);
    band.position.y = 0.26;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), apronMat);
    puff.scale.set(1.05, 0.78, 1.05);
    puff.position.y = 0.48;
    head.add(band, puff);
  } else if (hatStyle === 'barista') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), headWearMat);
    crown.position.y = 0.12;
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.04, 14, 1, false, -Math.PI * 0.35, Math.PI * 0.7), headWearMat);
    visor.position.set(0, 0.14, 0.15);
    head.add(crown, visor);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.345, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
    cap.position.y = 0.05;
    head.add(cap);
    if (isFemale) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), hairMat);
      bun.position.set(0, 0.02, -0.34);
      head.add(bun);
    }
  }
  root.add(head);

  // Full Articulated Left & Right Arms + Anatomical Sculpted Hands & Palms
  const armGeo = new THREE.CapsuleGeometry(0.086, 0.42, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 1.74, 0);
  const lArmM = new THREE.Mesh(armGeo, kurtaMat);
  lArmM.position.y = -0.22;
  const lHandRig = buildSculptedHand(skinMat, -1, { scale: 1.04, bangles: isFemale, hennaDot: isFemale });
  lHandRig.group.position.set(0, -0.46, 0);
  leftArm.add(lArmM, lHandRig.group);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 1.74, 0);
  const rArmM = new THREE.Mesh(armGeo, kurtaMat);
  rArmM.position.y = -0.22;
  const rHandRig = buildSculptedHand(skinMat, 1, { scale: 1.04, bangles: isFemale, hennaDot: isFemale });
  rHandRig.group.position.set(0, -0.46, 0);
  rightArm.add(rArmM, rHandRig.group);
  root.add(rightArm);

  // Live 3D Specialty Gift Dish/Snack/Shake held out by every shopkeeper!
  let giftHolder = null;
  if (npc.giftDish) {
    giftHolder = new THREE.Group();
    giftHolder.position.set(0, 1.24, 0.68);
    const dishMesh = createGiftDishMesh(npc.giftDish);
    giftHolder.add(dishMesh);
    root.add(giftHolder);
  }

  let offering = false;
  let talking = false;
  let waving = false;
  let waveBlend = 0;
  setShadow(root);
  return {
    root,
    setOffering(on) {
      offering = !!on;
    },
    setTalking(on) {
      talking = !!on;
    },
    setWaving(on) {
      waving = !!on;
    },
    setGiftVisible(vis) {
      if (giftHolder) giftHolder.visible = !!vis;
    },
    animate(t) {
      face.blink(t, (npc.x || 0) * 0.4);
      face.talk(talking, t);
      const targetWave = waving && !talking && !offering ? 1 : 0;
      waveBlend += (targetWave - waveBlend) * 0.14;

      if (giftHolder) {
        leftArm.rotation.x = offering ? -1.3 : -0.95;
        leftArm.rotation.z = 0.25;
        if (waveBlend > 0.04) {
          const baseX = offering ? -1.3 : -0.95;
          const waveX = -2.42 + Math.sin(t * 7.0) * 0.08;
          const waveZ = -0.45 + Math.sin(t * 10.5 + (npc.x || 0)) * 0.3;
          rightArm.rotation.x = baseX + (waveX - baseX) * waveBlend;
          rightArm.rotation.z = -0.25 + (waveZ - -0.25) * waveBlend;
        } else {
          rightArm.rotation.x = offering ? -1.3 : -0.95;
          rightArm.rotation.z = -0.25;
        }
        giftHolder.position.set(
          waveBlend > 0.1 ? -0.14 * waveBlend : 0,
          1.28 + Math.sin(t * 2.4) * 0.03,
          offering ? 0.96 : 0.64
        );
      } else {
        leftArm.rotation.x = talking ? -0.28 + Math.sin(t * 5.2) * 0.14 : 0;
        leftArm.rotation.z = 0.08;
        if (waveBlend > 0.04) {
          const baseX = talking ? -0.62 + Math.sin(t * 6.0) * 0.22 : -0.45;
          const baseZ = -0.55 + Math.sin(t * 3.8) * 0.2;
          const waveX = -2.45 + Math.sin(t * 7.0) * 0.08;
          const waveZ = -0.42 + Math.sin(t * 10.5 + (npc.x || 0)) * 0.32;
          rightArm.rotation.x = baseX + (waveX - baseX) * waveBlend;
          rightArm.rotation.z = baseZ + (waveZ - baseZ) * waveBlend;
        } else {
          rightArm.rotation.x = talking ? -0.62 + Math.sin(t * 6.0) * 0.22 : -0.45;
          rightArm.rotation.z = -0.55 + Math.sin(t * 3.8) * 0.2;
        }
      }
      head.rotation.y = Math.sin(t * 0.9 + (npc.x || 0)) * (waveBlend > 0.2 ? 0.05 : 0.1);
      head.rotation.x = talking ? Math.sin(t * 5.5) * 0.08 : waveBlend > 0.2 ? -0.05 : 0;
    },
  };
}

export function createTNTCrate(textures) {
  const root = new THREE.Group();
  root.name = 'TNT';
  addShadowDisc(root, 0.88, 0.82, 0.4);

  const mat = new THREE.MeshStandardMaterial({
    map: textures.tntFace(),
    roughness: 0.78,
    metalness: 0.06,
  });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.34, 1.34), mat);
  crate.position.y = 0.67;
  root.add(crate);

  const fuse = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 0.38, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.92 })
  );
  fuse.position.set(0, 1.5, 0);
  fuse.rotation.z = 0.25;
  root.add(fuse);

  const spark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0xf7cf65 })
  );
  spark.position.set(0.07, 1.72, 0);
  root.add(spark);

  setShadow(root);
  return {
    root,
    animate(t) {
      spark.scale.setScalar(0.75 + Math.sin(t * 24) * 0.35);
      spark.rotation.z = t * 12;
    },
  };
}

export function createPorcupine() {
  const root = new THREE.Group();
  root.name = 'Porcupine';
  addShadowDisc(root, 0.82, 0.65, 0.36);

  const inner = new THREE.Group();
  inner.rotation.y = -Math.PI / 2;
  root.add(inner);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3d2c23, roughness: 0.9 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0x8f715c, roughness: 0.78 });
  const quillMat = new THREE.MeshStandardMaterial({ color: 0xdccdb3, roughness: 0.56 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x9e2525, roughness: 0.52 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 12), bodyMat);
  body.scale.set(1.22, 0.8, 0.88);
  body.position.set(0, 0.5, 0);
  inner.add(body);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.56, 10), snoutMat);
  head.rotation.z = -Math.PI / 2;
  head.position.set(0.8, 0.42, 0);
  inner.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: 0x161412 }));
  nose.position.set(1.06, 0.42, 0);
  inner.add(nose);

  const quills = [];
  for (let i = 0; i < 20; i++) {
    const qGroup = new THREE.Group();
    const angleA = (i / 20) * Math.PI * 1.1 - Math.PI * 0.15;
    const angleB = Math.sin(i * 2.3) * 0.75;
    const base = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.54, 6), quillMat);
    base.position.y = 0.27;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 6), tipMat);
    tip.position.y = 0.56;
    qGroup.add(base, tip);
    qGroup.position.set(Math.cos(angleA) * 0.3 - 0.14, 0.65 + Math.sin(angleA) * 0.22, angleB * 0.52);
    qGroup.rotation.z = 0.4 + Math.cos(angleA) * 0.5;
    qGroup.rotation.x = angleB * 0.52;
    qGroup.userData.baseRotZ = qGroup.rotation.z;
    inner.add(qGroup);
    quills.push(qGroup);
  }

  setShadow(root);
  return {
    root,
    animate(t, nearPlayer = false) {
      const bristle = nearPlayer ? 1.44 : 1.0;
      quills.forEach((q, idx) => {
        q.scale.y += (bristle - q.scale.y) * 0.15;
        q.rotation.z = q.userData.baseRotZ + (nearPlayer ? Math.sin(t * 20 + idx) * 0.06 : 0);
      });
      body.position.y = 0.5 + Math.abs(Math.sin(t * 7.5)) * 0.035;
    },
  };
}

export function createCupcake() {
  const root = new THREE.Group();
  const wrapper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.21, 0.3, 14),
    new THREE.MeshStandardMaterial({ color: 0xc98c32, roughness: 0.52, metalness: 0.28 })
  );
  wrapper.position.y = 0.15;
  const frosting = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
    new THREE.MeshStandardMaterial({ color: 0xdf8ea0, roughness: 0.5 })
  );
  frosting.position.y = 0.3;
  const cherry = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xc81c2e, roughness: 0.25 })
  );
  cherry.position.y = 0.6;
  root.add(wrapper, frosting, cherry);
  setShadow(root, true, false);
  return root;
}

export function createTreasureChest(textures, kind = 'ornate') {
  const root = new THREE.Group();
  addShadowDisc(root, 1.0, 0.72, 0.36);
  const gilded = kind === 'gilded';
  const bodyMat = gilded
    ? new THREE.MeshStandardMaterial({ color: 0xc89a38, roughness: 0.32, metalness: 0.78 })
    : new THREE.MeshStandardMaterial({ map: textures.woodGrain('#5a341a'), roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: gilded ? 0xe6cb82 : 0xb58834,
    roughness: 0.3,
    metalness: 0.84,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.8, 0.98), bodyMat);
  base.position.y = 0.4;
  root.add(base);

  [-0.54, 0.54].forEach((bx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.84, 1.04), trimMat);
    strap.position.set(bx, 0.41, 0);
    root.add(strap);
  });

  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.12), trimMat);
  clasp.position.set(0, 0.7, 0.52);
  root.add(clasp);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.8, -0.48);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, 1.5, 14, 1, false, 0, Math.PI),
    bodyMat
  );
  lid.rotation.z = Math.PI / 2;
  lid.position.set(0, 0, 0.48);
  lidPivot.add(lid);
  root.add(lidPivot);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({ color: gilded ? 0x258f65 : 0xd4a338, roughness: 0.2, metalness: 0.65 })
  );
  gem.position.set(0, 0.85, 0);
  gem.visible = false;
  root.add(gem);

  setShadow(root);
  return {
    root,
    lidPivot,
    updateOpen(openProgress) {
      lidPivot.rotation.x = -openProgress * 1.55;
      gem.visible = openProgress > 0.05;
      gem.position.y = 0.85 + openProgress * 1.25;
      gem.rotation.y = openProgress * 5;
    },
  };
}
