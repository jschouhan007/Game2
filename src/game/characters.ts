import * as THREE from 'three';
import { CharacterStyle } from '../types/game';

export interface PlayerRig {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  skirt: THREE.Mesh;
  hairBackGroup: THREE.Group;
  shadow: THREE.Mesh;
  updateStyle: (style: CharacterStyle) => void;
  animate: (
    dt: number,
    speed: number,
    time: number,
    celebrating: boolean,
    airborne: boolean,
    vy: number,
    turnRate: number,
    squashY: number,
    waving?: boolean,
    slope?: number,
    climbing?: boolean
  ) => void;
}

export function createJeetuCharacter(style: CharacterStyle, shadowTex: THREE.Texture): PlayerRig {
  const group = new THREE.Group();

  // Dynamic grounded contact shadow (shrinks slightly during jump)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  const skinMat = new THREE.MeshPhysicalMaterial({ color: style.skinTone, roughness: 0.56, metalness: 0.0, sheen: 0.18, sheenColor: new THREE.Color('#ffd8d2'), sheenRoughness: 0.8 });
  const hairMat = new THREE.MeshPhysicalMaterial({ color: style.hairColor, roughness: 0.36, metalness: 0.08, clearcoat: 0.25, clearcoatRoughness: 0.45 });
  const dressMat = new THREE.MeshPhysicalMaterial({ color: style.outfitColor, roughness: 0.68, metalness: 0.02, sheen: 0.62, sheenColor: new THREE.Color('#ffe8f4'), sheenRoughness: 0.62 });
  const creamMat = new THREE.MeshPhysicalMaterial({ color: '#ece0d4', roughness: 0.8, metalness: 0.0, sheen: 0.42, sheenColor: new THREE.Color('#fff5ed'), sheenRoughness: 0.72 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: style.accentColor, roughness: 0.26, metalness: 0.35, clearcoat: 0.75 });
  const bootMat = new THREE.MeshPhysicalMaterial({ color: '#593646', roughness: 0.38, metalness: 0.08, clearcoat: 0.35 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: style.eyeColor, roughness: 0.06, metalness: 0.14, clearcoat: 1.0 });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#ff8fb0', roughness: 0.8, transparent: true, opacity: 0.52 });

  const body = new THREE.Group();
  group.add(body);

  // Graceful stylized fantasy adventure proportions (~1:4.8 head-to-body)
  const legGeo = new THREE.CapsuleGeometry(0.064, 0.46, 8, 12);
  const bootGeo = new THREE.CylinderGeometry(0.074, 0.086, 0.24, 14);
  const toeGeo = new THREE.SphereGeometry(0.082, 12, 10);
  const makeLeg = (x: number) => {
    const lg = new THREE.Group();
    lg.position.set(x, 0.68, 0);
    const leg = new THREE.Mesh(legGeo, skinMat);
    leg.position.y = -0.25;
    leg.castShadow = true;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.07, 0.14, 12), creamMat);
    sock.position.y = -0.4;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.018, 8, 16), creamMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.46;
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -0.56, 0.01);
    boot.castShadow = true;
    const toe = new THREE.Mesh(toeGeo, bootMat);
    toe.scale.set(0.88, 0.64, 1.32);
    toe.position.set(0, -0.63, 0.072);
    lg.add(leg, sock, cuff, boot, toe);
    return lg;
  };
  const leftLeg = makeLeg(-0.115);
  const rightLeg = makeLeg(0.115);
  body.add(leftLeg, rightLeg);

  // Flowing sculpted A-line storybook skirt using LatheGeometry + scalloped cream petticoat
  const skirtProfile = [
    new THREE.Vector2(0.19, 0.34),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.35, 0.04),
    new THREE.Vector2(0.45, -0.18),
    new THREE.Vector2(0.48, -0.3),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtProfile, 28), dressMat);
  skirt.position.y = 0.78;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  body.add(skirt);

  const underskirt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.49, 0.09, 24, 1, true), creamMat);
  underskirt.position.y = 0.48;
  body.add(underskirt);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, 0.045), creamMat);
  apron.position.set(0, 0.76, 0.31);
  apron.rotation.x = -0.32;
  body.add(apron);

  // Slender waist & bodice + sweetheart vest
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.162, 0.52, 16), creamMat);
  torso.position.y = 1.3;
  torso.castShadow = true;
  body.add(torso);

  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.178, 0.34, 16), dressMat);
  vest.position.y = 1.24;
  vest.castShadow = true;
  body.add(vest);

  // Delicate Peter-Pan collar + ribbon bow + gold belt clasp
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 8, 22), creamMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.54;
  body.add(collar);
  const chestBow = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), accentMat);
  chestBow.scale.set(1.5, 0.72, 0.5);
  chestBow.position.set(0, 1.46, 0.19);
  body.add(chestBow);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 8, 24), accentMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.07;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.03), new THREE.MeshStandardMaterial({ color: '#ffd978', metalness: 0.85, roughness: 0.22 }));
  buckle.position.set(0, 1.07, 0.195);
  body.add(belt, buckle);

  // Graceful neck connecting torso & refined head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.16, 12), skinMat);
  neck.position.y = 1.61;
  body.add(neck);

  // Slender arms with tailored puff sleeves & dainty cuffs
  const armGeo = new THREE.CapsuleGeometry(0.044, 0.38, 6, 10);
  const makeArm = (x: number) => {
    const ag = new THREE.Group();
    ag.position.set(x, 1.47, 0);
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), creamMat);
    sleeve.scale.set(0.95, 1.08, 0.95);
    const arm = new THREE.Mesh(armGeo, skinMat);
    arm.position.y = -0.25;
    arm.castShadow = true;
    const wristCuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 6, 12), creamMat);
    wristCuff.rotation.x = Math.PI / 2;
    wristCuff.position.y = -0.42;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
    hand.scale.set(0.9, 1.15, 0.78);
    hand.position.y = -0.47;
    ag.add(sleeve, arm, wristCuff, hand);
    return ag;
  };
  const leftArm = makeArm(-0.22);
  const rightArm = makeArm(0.22);
  body.add(leftArm, rightArm);

  // Refined expressive head (proportionally balanced for mature storybook look)
  const head = new THREE.Group();
  head.position.set(0, 1.82, 0);
  body.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.22, 26, 22), skinMat);
  face.scale.set(0.93, 1.02, 0.96);
  face.castShadow = true;
  head.add(face);

  // Subtle sculpted nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), skinMat);
  nose.scale.set(0.85, 1.1, 1.15);
  nose.position.set(0, -0.028, 0.212);
  head.add(nose);

  // Expressive blinking eyes with soft lashline & twin gleams
  const eyes: THREE.Group[] = [];
  const lashMat = new THREE.MeshBasicMaterial({ color: '#2b1a24' });
  const makeEye = (x: number) => {
    const eg = new THREE.Group();
    eg.position.set(x, 0.0, 0.186);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), eyeMat);
    iris.scale.set(0.88, 1.12, 0.34);
    eg.add(iris);
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 6, 12, Math.PI * 0.85), lashMat);
    lash.position.set(0, 0.014, 0.012);
    lash.rotation.z = 0.24;
    eg.add(lash);
    const gleam1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    gleam1.position.set(0.01, 0.016, 0.016);
    const gleam2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.007, 6, 6),
      new THREE.MeshBasicMaterial({ color: '#fff3fa' })
    );
    gleam2.position.set(-0.01, -0.012, 0.016);
    eg.add(gleam1, gleam2);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.01, 0.016), hairMat);
    brow.position.set(0, 0.072, 0.01);
    brow.rotation.z = x < 0 ? 0.06 : -0.06;
    eg.add(brow);
    eyes.push(eg);
    return eg;
  };
  head.add(makeEye(-0.072), makeEye(0.072));

  // Subtle warm cheeks & smile
  const cheekGeo = new THREE.SphereGeometry(0.034, 10, 8);
  const lCheek = new THREE.Mesh(cheekGeo, blushMat);
  lCheek.scale.set(1.3, 0.65, 0.25);
  lCheek.position.set(-0.118, -0.048, 0.172);
  const rCheek = lCheek.clone();
  rCheek.position.x = 0.118;
  head.add(lCheek, rCheek);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.007, 6, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#a84962', roughness: 0.45 })
  );
  smile.position.set(0, -0.076, 0.198);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Layered sculpted hair cap + wispy parted bangs + face-framing locks
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.236, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat);
  hairCap.position.set(0, 0.025, -0.012);
  hairCap.castShadow = true;
  head.add(hairCap);

  const bangGeo = new THREE.CapsuleGeometry(0.055, 0.14, 6, 10);
  const bLeft = new THREE.Mesh(bangGeo, hairMat);
  bLeft.position.set(-0.095, 0.125, 0.155);
  bLeft.rotation.set(-0.35, 0.18, 0.38);
  const bRight = new THREE.Mesh(bangGeo, hairMat);
  bRight.position.set(0.095, 0.125, 0.155);
  bRight.rotation.set(-0.35, -0.18, -0.38);
  head.add(bLeft, bRight);

  const lLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.28, 6, 10), hairMat);
  lLock.position.set(-0.188, -0.065, 0.075);
  lLock.rotation.z = -0.08;
  const rLock = lLock.clone();
  rLock.position.x = 0.188;
  rLock.rotation.z = 0.08;
  head.add(lLock, rLock);

  // Ribbon bow hairpiece
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0.115, 0.215, 0.04);
  bowGroup.rotation.z = -0.32;
  const bowLoopGeo = new THREE.SphereGeometry(0.068, 12, 8);
  const bowL = new THREE.Mesh(bowLoopGeo, accentMat);
  bowL.scale.set(1.3, 0.7, 0.45);
  bowL.position.x = -0.055;
  const bowR = bowL.clone();
  bowR.position.x = 0.055;
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), accentMat);
  bowGroup.add(bowL, bowR, bowKnot);
  head.add(bowGroup);

  const hairBackGroup = new THREE.Group();
  hairBackGroup.position.set(0, 0.02, -0.02);
  head.add(hairBackGroup);

  const rebuildHairBack = (hairStyle: CharacterStyle['hairStyle']) => {
    while (hairBackGroup.children.length > 0) {
      hairBackGroup.remove(hairBackGroup.children.pop()!);
    }
    if (hairStyle === 'long') {
      const longProfile = [
        new THREE.Vector2(0.16, 0.08),
        new THREE.Vector2(0.22, -0.18),
        new THREE.Vector2(0.27, -0.45),
        new THREE.Vector2(0.24, -0.66),
      ];
      const back = new THREE.Mesh(new THREE.LatheGeometry(longProfile, 20), hairMat);
      back.scale.set(0.95, 1.0, 0.78);
      back.position.set(0, -0.05, -0.12);
      back.castShadow = true;
      hairBackGroup.add(back);
    } else if (hairStyle === 'bob') {
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.34, 18), hairMat);
      bob.scale.set(1.0, 1.0, 0.85);
      bob.position.set(0, -0.1, -0.085);
      bob.castShadow = true;
      hairBackGroup.add(bob);
    } else {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.44, 8, 12), hairMat);
      tail.position.set(0, -0.11, -0.25);
      tail.rotation.x = 0.34;
      tail.castShadow = true;
      hairBackGroup.add(tail);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.022, 8, 14), accentMat);
      tie.position.set(0, 0.08, -0.19);
      hairBackGroup.add(tie);
    }
  };
  rebuildHairBack(style.hairStyle);

  let walkPhase = 0;
  let blinkTimer = 2.6;
  let currentStyle = style.hairStyle;

  return {
    group,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    skirt,
    hairBackGroup,
    shadow,
    updateStyle(next: CharacterStyle) {
      hairMat.color.set(next.hairColor);
      skinMat.color.set(next.skinTone);
      eyeMat.color.set(next.eyeColor);
      dressMat.color.set(next.outfitColor);
      accentMat.color.set(next.accentColor);
      if (next.hairStyle !== currentStyle) {
        currentStyle = next.hairStyle;
        rebuildHairBack(next.hairStyle);
      }
    },
    animate(dt, speed, time, celebrating, airborne, vy, turnRate, squashY, waving = false, slope = 0, climbing = false) {
      const k = 1 - Math.exp(-11 * dt);
      const kFast = 1 - Math.exp(-15 * dt);

      // Natural eyelid blink cycle
      blinkTimer -= dt;
      let eyeScaleY = 1;
      if (blinkTimer < 0.14) {
        eyeScaleY = Math.max(0.12, Math.abs(blinkTimer - 0.07) / 0.07);
      }
      if (blinkTimer <= 0) blinkTimer = 2.4 + Math.random() * 2.8;
      eyes.forEach((e) => {
        e.scale.y = eyeScaleY;
      });

      // Squash-and-stretch preservation of volume
      const sxz = 1 / Math.sqrt(Math.max(0.65, squashY));
      body.scale.set(sxz, squashY, sxz);

      // Dynamic banking into turns + forward lean when running or climbing uphill
      const isUphill = slope > 0.08 && speed > 0.35;
      const isDownhill = slope < -0.08 && speed > 0.35;
      const slopeLean = isUphill
        ? Math.min(0.28, slope * 0.72)
        : isDownhill
        ? Math.max(-0.14, slope * 0.35)
        : 0;
      const targetBank = THREE.MathUtils.clamp(-turnRate * 0.09, -0.18, 0.18);
      const targetLean = airborne
        ? THREE.MathUtils.clamp(-vy * 0.025, -0.16, 0.16)
        : Math.min(0.32, speed * 0.017 + slopeLean);
      body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, targetBank, k);
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, targetLean, k);

      // Secondary hair-back spring sway
      const hairTargetX = airborne ? 0.25 : Math.min(0.42, speed * 0.045) + Math.sin(time * 2.4) * 0.025;
      hairBackGroup.rotation.x = THREE.MathUtils.lerp(hairBackGroup.rotation.x, hairTargetX, k);
      hairBackGroup.rotation.z = THREE.MathUtils.lerp(hairBackGroup.rotation.z, targetBank * 1.4, k);

      if (celebrating) {
        body.position.y = THREE.MathUtils.lerp(body.position.y, Math.abs(Math.sin(time * 7.6)) * 0.3, kFast);
        leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -2.35 + Math.sin(time * 9.5) * 0.24, kFast);
        rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 2.35 - Math.sin(time * 9.5) * 0.24, kFast);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0, kFast);
        rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, 0, kFast);
        leftLeg.rotation.x = Math.sin(time * 7.6) * 0.24;
        rightLeg.rotation.x = -Math.sin(time * 7.6) * 0.24;
        head.rotation.y = Math.sin(time * 3.2) * 0.22;
        head.rotation.z = Math.sin(time * 3.2) * 0.08;
        return;
      }

      if (airborne) {
        const upPose = vy >= 0;
        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, upPose ? -0.45 : -0.18, k);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, upPose ? 0.3 : 0.14, k);
        leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.88, k);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.22, k);
        if (!waving) {
          rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.88, k);
          rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.22, k);
        }
        skirt.scale.lerp(new THREE.Vector3(1.07, 0.95, 1.07), k);
      } else if (speed > 0.2) {
        skirt.scale.lerp(new THREE.Vector3(1, 1, 1), k);
        const climbBoost = climbing || isUphill ? 1.24 : 1.0;
        walkPhase += dt * (4.8 + speed * 1.15) * (isUphill ? 1.08 : 1.0);
        const swing = Math.min(0.95, (0.22 + speed * 0.086) * climbBoost);
        const stepBias = climbing || isUphill ? -0.18 : isDownhill ? 0.08 : 0;

        leftLeg.rotation.x = Math.sin(walkPhase) * swing + stepBias;
        rightLeg.rotation.x = -Math.sin(walkPhase) * swing + stepBias;
        leftArm.rotation.x = -Math.sin(walkPhase) * swing * (climbing ? 0.92 : 0.76);
        leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, climbing ? -0.26 : -0.14, k);
        if (!waving) {
          rightArm.rotation.x = Math.sin(walkPhase) * swing * (climbing ? 0.92 : 0.76);
          rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, climbing ? 0.26 : 0.14, k);
        }
        const bobAmp = climbing || isUphill ? 0.095 : 0.055 + speed * 0.007;
        body.position.y = Math.abs(Math.sin(walkPhase)) * bobAmp;
        skirt.rotation.z = Math.sin(walkPhase) * 0.055;
        head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, isUphill ? -0.06 : 0.03, k);
      } else {
        skirt.scale.lerp(new THREE.Vector3(1, 1, 1), k);
        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, k);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, k);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0, k);
        leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.16 + Math.sin(time * 1.9) * 0.04, k);
        if (!waving) {
          rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, 0, k);
          rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.16 - Math.sin(time * 1.9) * 0.04, k);
        }
        body.position.y = THREE.MathUtils.lerp(body.position.y, Math.sin(time * 2.2) * 0.025, k);
        skirt.rotation.z = THREE.MathUtils.lerp(skirt.rotation.z, 0, k);
        head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, Math.sin(time * 1.4) * 0.03, k);
      }

      // Friendly raised two-beat hand wave (works seamlessly standing, walking, or jumping!)
      if (waving) {
        rightArm.rotation.z = THREE.MathUtils.lerp(
          rightArm.rotation.z,
          2.48 + Math.sin(time * 12.5) * 0.34,
          kFast
        );
        rightArm.rotation.x = THREE.MathUtils.lerp(
          rightArm.rotation.x,
          -0.25 + Math.cos(time * 12.5) * 0.1,
          kFast
        );
        head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, -0.11 + Math.sin(time * 4.2) * 0.04, k);
        head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.sin(time * 4.2) * 0.1, k);
      } else {
        head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, 0, k);
        head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, 0, k);
      }
    },
  };
}

export interface MochiRig {
  group: THREE.Group;
  body: THREE.Group;
  animate: (dt: number, hopping: boolean, time: number, happy: boolean) => void;
}

export function createMochiCompanion(shadowTex: THREE.Texture): MochiRig {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 1.0),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Refined storybook plush bunny fur & silk collar (balanced tones so daylight never clips white!)
  const furMat = new THREE.MeshPhysicalMaterial({ color: '#ede3d7', roughness: 0.9, metalness: 0.0, sheen: 0.72, sheenColor: new THREE.Color('#fff1e6'), sheenRoughness: 0.72 });
  const cheekFurMat = new THREE.MeshPhysicalMaterial({ color: '#f5ece2', roughness: 0.88, sheen: 0.6 });
  const pinkMat = new THREE.MeshPhysicalMaterial({ color: '#e68fa9', roughness: 0.62, metalness: 0.0, sheen: 0.35 });
  const bowMat = new THREE.MeshPhysicalMaterial({ color: '#d85a8a', roughness: 0.36, metalness: 0.06, clearcoat: 0.45 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#21131d', roughness: 0.05, metalness: 0.16, clearcoat: 1.0 });
  const whiskerMat = new THREE.MeshBasicMaterial({ color: '#9c8b7f' });

  const body = new THREE.Group();
  group.add(body);

  // Sculpted tapered pear-profile bunny body via LatheGeometry
  const bodyProfile = [
    new THREE.Vector2(0.01, 0.06),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.31, 0.2),
    new THREE.Vector2(0.27, 0.34),
    new THREE.Vector2(0.18, 0.45),
    new THREE.Vector2(0.01, 0.47),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 24), furMat);
  torso.scale.set(0.96, 1.0, 1.18);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Rounded muscular hind haunches + tucked front & back paws
  for (const sx of [-0.15, 0.15]) {
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), furMat);
    haunch.scale.set(0.82, 0.96, 1.15);
    haunch.position.set(sx * 1.15, 0.18, -0.14);
    haunch.castShadow = true;
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.09, 6, 10), cheekFurMat);
    paw.rotation.x = Math.PI / 2;
    paw.position.set(sx * 0.72, 0.065, 0.24);
    const hindFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.16, 6, 10), cheekFurMat);
    hindFoot.rotation.x = Math.PI / 2;
    hindFoot.position.set(sx * 1.15, 0.065, -0.02);
    body.add(haunch, paw, hindFoot);
  }

  // Soft fluffy cotton puff tail
  const tail = new THREE.Mesh(new THREE.IcosahedronGeometry(0.115, 2), cheekFurMat);
  tail.position.set(0, 0.2, -0.35);
  body.add(tail);

  // Sculpted bunny head with rounded cheeks & tapered snout
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.215, 24, 18), furMat);
  head.scale.set(1.06, 0.95, 1.08);
  head.position.set(0, 0.56, 0.1);
  head.castShadow = true;
  body.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), cheekFurMat);
  snout.scale.set(1.18, 0.78, 0.98);
  snout.position.set(0, 0.51, 0.255);
  body.add(snout);

  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), cheekFurMat);
    cheek.scale.set(1.15, 0.85, 0.85);
    cheek.position.set(sx * 0.125, 0.515, 0.185);
    body.add(cheek);
  }

  // Sculpted tapered curved bunny ears using LatheGeometry + soft pink lining
  const earProfile = [
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.072, 0.14),
    new THREE.Vector2(0.065, 0.29),
    new THREE.Vector2(0.036, 0.4),
    new THREE.Vector2(0.008, 0.44),
  ];
  const earOuterGeo = new THREE.LatheGeometry(earProfile, 16);
  const makeEar = (x: number, rz: number) => {
    const eg = new THREE.Group();
    eg.position.set(x, 0.72, 0.06);
    eg.rotation.z = rz;
    eg.rotation.x = -0.14;
    const outer = new THREE.Mesh(earOuterGeo, furMat);
    outer.scale.set(0.92, 1.0, 0.55);
    outer.castShadow = true;
    const inner = new THREE.Mesh(earOuterGeo, pinkMat);
    inner.scale.set(0.58, 0.82, 0.25);
    inner.position.set(0, 0.03, 0.025);
    eg.add(outer, inner);
    return eg;
  };
  const earL = makeEar(-0.105, 0.22);
  const earR = makeEar(0.105, -0.22);
  body.add(earL, earR);

  // Silk ribbon collar + sculpted bow + trailing tails
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.034, 8, 24), bowMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.42, 0.09);
  body.add(scarf);
  const bow = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), bowMat);
  bow.scale.set(1.6, 0.82, 0.58);
  bow.position.set(0, 0.42, 0.265);
  body.add(bow);
  const tailRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, 0.2), bowMat);
  tailRibbon.position.set(0.075, 0.36, -0.12);
  tailRibbon.rotation.x = 0.48;
  body.add(tailRibbon);

  // Glossy dark expressive eyes, dainty pink nose, fine whiskers
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), eyeMat);
  eL.position.set(-0.092, 0.59, 0.292);
  const eR = eL.clone();
  eR.position.x = 0.092;
  const gL = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  gL.position.set(-0.084, 0.6, 0.318);
  const gR = gL.clone();
  gR.position.x = 0.1;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), pinkMat);
  nose.scale.set(1.2, 0.82, 0.9);
  nose.position.set(0, 0.53, 0.345);
  body.add(eL, eR, gL, gR, nose);

  for (const sx of [-1, 1]) {
    for (const wy of [0.515, 0.53]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.002, 0.14, 4), whiskerMat);
      w.rotation.z = Math.PI / 2 + (wy > 0.52 ? -0.14 : 0.1) * sx;
      w.position.set(sx * 0.135, wy, 0.31);
      body.add(w);
    }
  }

  let hopPhase = 0;

  return {
    group,
    body,
    animate(dt, hopping, time, happy) {
      if (happy) {
        const y = Math.abs(Math.sin(time * 9.5)) * 0.38;
        body.position.y = y;
        shadow.scale.setScalar(Math.max(0.65, 1 - y * 0.45));
        earL.rotation.z = 0.3 + Math.sin(time * 12) * 0.16;
        earR.rotation.z = -0.3 - Math.sin(time * 12) * 0.16;
        return;
      }
      if (hopping) {
        hopPhase += dt * 9.8;
        const y = Math.abs(Math.sin(hopPhase)) * 0.3;
        body.position.y = y;
        const squash = 1 + Math.sin(hopPhase * 2) * 0.1;
        body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
        shadow.scale.setScalar(Math.max(0.68, 1 - y * 0.5));
        earL.rotation.x = -Math.sin(hopPhase) * 0.35;
        earR.rotation.x = -Math.sin(hopPhase) * 0.35;
      } else {
        body.position.y = Math.sin(time * 2.5) * 0.02;
        body.scale.set(1, 1, 1);
        shadow.scale.setScalar(1);
        earL.rotation.x *= 0.85;
        earR.rotation.x *= 0.85;
      }
      earL.rotation.z = 0.18 + Math.sin(time * 3.1) * 0.06;
      earR.rotation.z = -0.18 - Math.sin(time * 3.4) * 0.06;
    },
  };
}

export function createFriendlyNpc(
  coatHex: string,
  hatHex: string,
  skinHex: string,
  shadowTex: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.35),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  const coatMat = new THREE.MeshPhysicalMaterial({ color: coatHex, roughness: 0.68, sheen: 0.52, sheenColor: new THREE.Color('#fff4f0') });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.58 });
  const hatMat = new THREE.MeshPhysicalMaterial({ color: hatHex, roughness: 0.5, sheen: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#ffe59d', roughness: 0.3, metalness: 0.35 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.39, 1.06, 16), coatMat);
  body.position.y = 0.55;
  body.castShadow = true;
  g.add(body);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 8, 18), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.04;
  g.add(collar);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.28, 0.96, 0);
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 6, 8), coatMat);
  leftArm.position.y = -0.16;
  leftArm.rotation.z = 0.18;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.28, 0.96, 0);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 6, 8), coatMat);
  rightArm.position.y = -0.16;
  rightArm.rotation.z = -0.18;
  rightArmPivot.add(rightArm);
  g.add(leftArmPivot, rightArmPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 16), skinMat);
  head.position.y = 1.3;
  head.castShadow = true;
  g.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#2b1e28' });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
  eL.position.set(-0.082, 1.31, 0.222);
  const eR = eL.clone();
  eR.position.x = 0.082;
  g.add(eL, eR);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.055, 16), hatMat);
  brim.position.y = 1.48;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.28, 14), hatMat);
  crown.position.y = 1.62;
  g.add(brim, crown);

  g.userData.isFriendlyNpc = true;
  g.userData.animateNpc = (time: number, shouldWave: boolean, lookYaw?: number) => {
    const breath = Math.sin(time * 2.1 + g.position.x) * 0.025;
    body.position.y = 0.55 + breath * 0.5;
    head.position.y = 1.3 + breath;
    brim.position.y = 1.48 + breath;
    crown.position.y = 1.62 + breath;
    eL.position.y = 1.31 + breath;
    eR.position.y = 1.31 + breath;

    if (shouldWave) {
      rightArmPivot.rotation.z = THREE.MathUtils.lerp(
        rightArmPivot.rotation.z,
        2.35 + Math.sin(time * 10.5) * 0.28,
        0.18
      );
      leftArmPivot.rotation.z = THREE.MathUtils.lerp(leftArmPivot.rotation.z, -0.1, 0.14);
    } else {
      rightArmPivot.rotation.z = THREE.MathUtils.lerp(
        rightArmPivot.rotation.z,
        Math.sin(time * 1.8) * 0.05,
        0.12
      );
      leftArmPivot.rotation.z = THREE.MathUtils.lerp(
        leftArmPivot.rotation.z,
        -Math.sin(time * 1.8) * 0.05,
        0.12
      );
    }

    if (typeof lookYaw === 'number') {
      let diff = lookYaw - g.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      g.rotation.y += diff * 0.08;
    }
  };

  return g;
}
