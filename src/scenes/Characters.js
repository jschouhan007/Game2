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
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.28, metalness: 0.78 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.42, metalness: 0.08 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xb86438, roughness: 0.82 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xe6f2f7, roughness: 0.14, transparent: true, opacity: 0.56 });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.65 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.4 });

  if (dishType === 'chai_poha') {
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.04, 18), brassMat);
    g.add(tray);
    const poha = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.86 }));
    poha.position.set(-0.08, 0.06, 0.02);
    const sev = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.9 }));
    sev.scale.set(1.5, 0.4, 1.4);
    sev.position.set(-0.08, 0.11, 0.02);
    const kulhad = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.17, 12), clayMat);
    kulhad.position.set(0.16, 0.1, -0.02);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), new THREE.MeshStandardMaterial({ color: 0x8b4d25, roughness: 0.35 }));
    tea.rotation.x = -Math.PI / 2;
    tea.position.set(0.16, 0.188, -0.02);
    g.add(poha, sev, kulhad, tea);
  } else if (dishType === 'chaat') {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.17, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0x658f43, roughness: 0.88 }));
    bowl.position.y = 0.05;
    const kees = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf5c842, roughness: 0.8 }));
    kees.scale.set(1, 0.42, 1);
    kees.position.y = 0.1;
    g.add(bowl, kees);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rub = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.4 }));
      rub.position.set(Math.cos(a) * 0.09, 0.18, Math.sin(a) * 0.09);
      g.add(rub);
    }
    const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.28), brassMat);
    spoon.position.set(0.1, 0.17, 0.06);
    spoon.rotation.set(-0.35, 0.4, 0);
    g.add(spoon);
  } else if (dishType === 'malpua') {
    const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.04, 20), new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.26, metalness: 0.84 }));
    g.add(thali);
    [[-0.08, 0.05], [0.09, -0.04]].forEach(([mx, mz]) => {
      const pua = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.045, 14), new THREE.MeshStandardMaterial({ color: 0xc26c17, roughness: 0.45 }));
      pua.position.set(mx, 0.045, mz);
      const rabri = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.025, 12), foamMat);
      rabri.position.set(mx, 0.072, mz);
      g.add(pua, rabri);
    });
  } else if (dishType === 'jalebi') {
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.04, 18), brassMat);
    g.add(tray);
    const jalMat = new THREE.MeshStandardMaterial({ color: 0xe86108, roughness: 0.34, metalness: 0.08 });
    [[-0.1, 0.05, 0.055], [0.1, 0.05, 0.055], [0, -0.08, 0.055], [0, 0.0, 0.105]].forEach(([jx, jz, jy]) => {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.026, 7, 16), jalMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(jx, jy, jz);
      g.add(coil);
    });
  } else if (dishType === 'lassi') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.085, 0.34, 14), clayMat);
    cup.position.y = 0.17;
    const malai = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), foamMat);
    malai.scale.set(1, 0.65, 1);
    malai.position.y = 0.34;
    const pista = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.08), new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.8 }));
    pista.position.y = 0.41;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6), strawMat);
    straw.position.set(0.05, 0.42, 0.02);
    straw.rotation.z = -0.22;
    g.add(cup, malai, pista, straw);
  } else if (dishType === 'espresso') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.085, 0.32, 14), glassMat);
    cup.position.y = 0.16;
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.22, 14), new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.3 }));
    coffee.position.y = 0.12;
    const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.102, 0.07, 14), new THREE.MeshStandardMaterial({ color: 0xe6cbb0, roughness: 0.7 }));
    foam.position.y = 0.265;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }));
    straw.position.set(0.04, 0.36, 0);
    straw.rotation.z = -0.18;
    g.add(cup, coffee, foam, straw);
  } else if (dishType === 'pastry') {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.035, 18), plateMat);
    g.add(plate);
    const croissant = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.048, 8, 14, Math.PI * 1.15), new THREE.MeshStandardMaterial({ color: 0xc27b2f, roughness: 0.65 }));
    croissant.rotation.x = Math.PI / 2;
    croissant.position.set(-0.08, 0.06, 0.04);
    const cake = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.16), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 }));
    cake.position.set(0.11, 0.08, -0.04);
    const icing = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.035, 0.165), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.38 }));
    icing.position.set(0.11, 0.155, -0.04);
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }));
    berry.position.set(0.11, 0.2, -0.04);
    g.add(croissant, cake, icing, berry);
  } else if (dishType === 'shake') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.08, 0.32, 14), glassMat);
    cup.position.y = 0.16;
    const choco = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.072, 0.26, 14), new THREE.MeshStandardMaterial({ color: 0x6f4222, roughness: 0.42 }));
    choco.position.y = 0.14;
    const whip = new THREE.Mesh(new THREE.ConeGeometry(0.098, 0.16, 12), foamMat);
    whip.position.y = 0.38;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 }));
    straw.position.set(0.04, 0.42, 0);
    straw.rotation.z = -0.2;
    g.add(cup, choco, whip, straw);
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
 * Naturalistic articulated Jeetu rig (faces +Z locally for clean 3D yaw heading).
 */
export function createJeetuRig() {
  const root = new THREE.Group();
  root.name = 'Jeetu';
  addShadowDisc(root, 0.62, 0.54, 0.36);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdda480, roughness: 0.62, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xa8213e, roughness: 0.72, metalness: 0.02 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0xeae1d5, roughness: 0.82 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x2a3b57, roughness: 0.84 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xded9d2, roughness: 0.56 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1310, roughness: 0.55, metalness: 0.04 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xcf9b3a, roughness: 0.8 });

  const body = new THREE.Group();
  root.add(body);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.17, 0.92, 0);
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.56, 6, 12);
  const lLegM = new THREE.Mesh(legGeo, jeansMat);
  lLegM.position.y = -0.34;
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.34), shoeMat);
  lShoe.position.set(0, -0.78, 0.05);
  leftLeg.add(lLegM, lShoe);
  body.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.17, 0.92, 0);
  const rLegM = new THREE.Mesh(legGeo, jeansMat);
  rLegM.position.y = -0.34;
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.34), shoeMat);
  rShoe.position.set(0, -0.78, 0.05);
  rightLeg.add(rLegM, rShoe);
  body.add(rightLeg);

  // Torso & layered jacket
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, 0.96, 16), jacketMat);
  torso.position.y = 1.38;
  body.add(torso);
  const tee = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.52), topMat);
  tee.position.set(0, 1.46, 0.11);
  body.add(tee);

  // Subtle crossbody daypack on back
  const pack = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.48, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.78 })
  );
  pack.position.set(0, 1.44, -0.32);
  body.add(pack);

  // Scarf
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.068, 10, 20), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 1.84;
  body.add(scarfRing);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.68, 0.045), scarfMat);
  scarfTail.position.set(-0.2, 1.48, -0.25);
  scarfTail.rotation.x = 0.24;
  body.add(scarfTail);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.09, 0.5, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.78, 0);
  const lArmM = new THREE.Mesh(armGeo, jacketMat);
  lArmM.position.y = -0.28;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), skinMat);
  lHand.position.y = -0.6;
  leftArm.add(lArmM, lHand);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 1.78, 0);
  const rArmM = new THREE.Mesh(armGeo, jacketMat);
  rArmM.position.y = -0.28;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), skinMat);
  rHand.position.y = -0.6;
  rightArm.add(rArmM, rHand);
  body.add(rightArm);

  // Neck connecting head naturally to torso
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.24, 12), skinMat);
  neck.position.set(0, 1.94, 0);
  body.add(neck);

  // Jacket collar, front lapels, zipper & jeans belt
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.08), jacketMat);
  collarL.position.set(-0.14, 1.82, 0.29);
  collarL.rotation.z = 0.45;
  const collarR = collarL.clone();
  collarR.position.x = 0.14;
  collarR.rotation.z = -0.45;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.09, 16), new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.6 }));
  belt.position.y = 0.94;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.05), new THREE.MeshStandardMaterial({ color: 0xe6be4c, roughness: 0.25, metalness: 0.85 }));
  buckle.position.set(0, 0.94, 0.35);
  body.add(collarL, collarR, belt, buckle);

  // Detailed Sculpted Head (eyes+iris+lashes+blinking, nose, lips, ears, earrings, blush, hair)
  const head = new THREE.Group();
  head.position.set(0, 2.26, 0);
  const face = attachRealisticFace(head, {
    r: 0.34,
    skinColor: 0xdda480,
    hairColor: 0x1b1310,
    irisColor: 0x4b2e1b,
    lipColor: 0xb14f56,
    bindi: true,
    earrings: true,
    blush: true,
  });
  const { leftBrow, rightBrow, smile } = face;

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.372, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.y = 0.05;
  head.add(hairCap);
  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.13, 0.2), hairMat);
  bangs.position.set(0, 0.23, 0.22);
  bangs.rotation.x = 0.25;
  [-0.31, 0.31].forEach((sx) => {
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.12), hairMat);
    lock.position.set(sx, 0.02, 0.12);
    head.add(lock);
  });
  head.add(bangs);

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.12, -0.33);
  ponytail.add(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 14), scarfMat));
  const hairTail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 12), hairMat);
  hairTail.rotation.x = -Math.PI * 0.85;
  hairTail.position.set(0, -0.22, -0.18);
  ponytail.add(hairTail);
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
  crown.position.set(0, 0.39, 0.04);
  head.add(crown);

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

  const giftAnchor = new THREE.Group();
  giftAnchor.visible = false;
  giftAnchor.position.set(0, -0.68, 0.12);
  rightArm.add(giftAnchor);
  let activeGiftDish = null;

  setShadow(root);
  return {
    root,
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
    setAngry(angry, t = 0) {
      angerGroup.visible = angry;
      if (angry) {
        leftBrow.rotation.z = -0.45;
        rightBrow.rotation.z = 0.45;
        smile.rotation.z = 0;
        skinMat.color.setHex(0xde7a6c);
        face.skinMat.color.setHex(0xde7a6c);
        steamPuffs.forEach((p, idx) => {
          const phase = (t * 2.4 + idx * 0.37) % 1;
          p.position.set((idx % 2 === 0 ? -1 : 1) * (0.45 + phase * 0.4), 2.35 + phase * 1.1, Math.sin(t * 10 + idx) * 0.14);
          p.scale.setScalar(0.55 + phase * 0.85);
        });
      } else {
        leftBrow.rotation.z = 0.08;
        rightBrow.rotation.z = -0.08;
        smile.rotation.z = Math.PI;
        skinMat.color.setHex(0xdda480);
        face.skinMat.color.setHex(0xdda480);
      }
    },
    animate(t, speed, grounded, hugging = false, pose = 'normal') {
      face.blink(t, 0.2);
      snackCup.visible = pose === 'eat_sip' && !activeGiftDish;
      giftAnchor.visible = !!activeGiftDish && (pose === 'eat_sip' || pose === 'gift_hold');
      if (pose === 'eat_sip') {
        const sip = Math.sin(t * 5.2);
        rightArm.rotation.x = -2.0 + sip * 0.22;
        rightArm.rotation.z = -0.34;
        leftArm.rotation.x = -0.25;
        leftArm.rotation.z = 0.14;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        body.position.y = Math.abs(Math.sin(t * 5.2)) * 0.04;
        body.rotation.x = -0.05;
        head.rotation.x = -0.16 + sip * 0.08;
        head.rotation.z = Math.sin(t * 3.0) * 0.06;
        return;
      }
      if (pose === 'photo_pose') {
        // Joyful birthday selfie pose!
        rightArm.rotation.x = -2.55 + Math.sin(t * 6.5) * 0.12;
        rightArm.rotation.z = -0.42;
        leftArm.rotation.x = -0.35;
        leftArm.rotation.z = 0.48;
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
        leftLeg.rotation.x = -1.2;
        rightLeg.rotation.x = -1.2;
        leftArm.rotation.x = -1.15;
        leftArm.rotation.z = 0.25;
        rightArm.rotation.x = -1.15;
        rightArm.rotation.z = -0.25;
        head.rotation.x = -0.05;
        head.rotation.z = Math.sin(t * 3.4) * 0.1;
        ponytail.rotation.x = 0.45 + Math.sin(t * 8) * 0.12;
        return;
      }
      if (pose === 'pray') {
        // Joined hands in Namaste at chest + gentle serene bow seeking blessings
        leftArm.rotation.x = -1.18;
        leftArm.rotation.z = 0.58;
        rightArm.rotation.x = -1.18;
        rightArm.rotation.z = -0.58;
        leftLeg.rotation.x = -0.04;
        rightLeg.rotation.x = -0.04;
        body.position.y = Math.sin(t * 1.8) * 0.025;
        body.rotation.x = 0.14 + Math.sin(t * 1.4) * 0.03;
        head.rotation.x = 0.18 + Math.sin(t * 1.4) * 0.02;
        head.rotation.z = 0;
        ponytail.rotation.x = 0.18;
        return;
      }
      if (pose === 'pet') {
        // Gentle affectionate petting motion reaching out to stroke Jeetu the Cow
        const stroke = Math.sin(t * 7.5);
        rightArm.rotation.x = -1.28 + stroke * 0.18;
        rightArm.rotation.z = -0.16 + stroke * 0.08;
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
        // Seated peacefully on the stepped marble Sarovar ghat shore
        body.position.y = -0.46;
        body.rotation.x = 0.12;
        leftLeg.rotation.x = -1.35;
        rightLeg.rotation.x = -1.35;
        if (pose === 'sit_feed') {
          const toss = Math.max(0, Math.sin(t * 2.8));
          rightArm.rotation.x = -0.95 - toss * 0.68;
          rightArm.rotation.z = -0.14 + toss * 0.1;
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
        leftArm.rotation.x = -Math.sin(stride) * 0.52 * moveAmt;
        rightArm.rotation.x = Math.sin(stride) * 0.52 * moveAmt;
        body.position.y = Math.abs(Math.sin(stride)) * 0.07 * moveAmt + Math.sin(t * 2.2) * 0.02;
      } else {
        leftLeg.rotation.x = -0.35;
        rightLeg.rotation.x = 0.45;
        leftArm.rotation.x = -1.0;
        rightArm.rotation.x = -0.7;
      }
      leftArm.rotation.z = 0;
      rightArm.rotation.z = 0;
      head.rotation.z = 0;
      ponytail.rotation.x = Math.sin(t * 7) * 0.14 + moveAmt * 0.44;
      scarfTail.rotation.x = 0.22 + moveAmt * 0.52 + Math.sin(t * 6) * 0.12;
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

  const armGeo = new THREE.CapsuleGeometry(0.095, 0.48, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.44, 1.8, 0);
  const lArmM = new THREE.Mesh(armGeo, hoodieMat);
  lArmM.position.y = -0.26;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat);
  lHand.position.y = -0.58;
  leftArm.add(lArmM, lHand);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.44, 1.8, 0);
  const rArmM = new THREE.Mesh(armGeo, hoodieMat);
  rArmM.position.y = -0.26;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat);
  rHand.position.y = -0.58;
  rightArm.add(rArmM, rHand);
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

  // Full Articulated Left & Right Arms + Cuffs + Hands
  const armGeo = new THREE.CapsuleGeometry(0.088, 0.44, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 1.74, 0);
  const lArmM = new THREE.Mesh(armGeo, kurtaMat);
  lArmM.position.y = -0.24;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
  lHand.position.y = -0.52;
  leftArm.add(lArmM, lHand);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 1.74, 0);
  const rArmM = new THREE.Mesh(armGeo, kurtaMat);
  rArmM.position.y = -0.24;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
  rHand.position.y = -0.52;
  rightArm.add(rArmM, rHand);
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
