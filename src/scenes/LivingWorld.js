import * as THREE from 'three';

/**
 * LivingWorld adds ambient environmental life to every city with zero external assets:
 * - Strolling articulated villagers along the circular town promenade
 * - Perched & circling pigeons that scatter into the air when Jeetu runs/dashes near
 * - Rising chai/jalebi stall steam & serene temple incense wisps
 * - City-tailored floating motes (morning pollen, drifting marigold petals, fireflies)
 * - Concentric expanding water ripples (fountains & Gurudwara Sarovar)
 * - Soft run/dash dust puffs
 * - Floating crinkled yellow Jaiuu Sticky Notes hidden in each city
 */
export class LivingWorld {
  constructor() {
    this.group = new THREE.Group();
    this.villagers = [];
    this.pigeons = [];
    this.wisps = [];
    this.motes = [];
    this.ripples = [];
    this.dustPuffs = [];
    this.stickyNotes = [];
    this.buntings = [];
    this.traffic = [];
    this.skyBirds = [];
    this.balloons = [];
    this.rainLines = null;
    this.rainPositions = null;
    this.weather = 'clear';
    this._cityId = null;
    this._rippleGeo = new THREE.RingGeometry(0.16, 0.24, 24);
    this._rippleGeo.rotateX(-Math.PI / 2);
    this._dustGeo = new THREE.SphereGeometry(0.14, 7, 7);
    this._wispGeo = new THREE.SphereGeometry(0.16, 7, 7);
  }

  clear(scene) {
    if (this.group.parent) this.group.parent.remove(this.group);
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.villagers = [];
    this.pigeons = [];
    this.wisps = [];
    this.motes = [];
    this.ripples = [];
    this.dustPuffs = [];
    this.stickyNotes = [];
    this.buntings = [];
    this.traffic = [];
    this.skyBirds = [];
    this.balloons = [];
    this.rainLines = null;
    this.rainPositions = null;
    if (scene && !this.group.parent) {
      // will be re-attached on build()
    }
  }

  build(city, scene, collectedNoteIds = new Set()) {
    this.clear(scene);
    this._cityId = city.id;
    scene.add(this.group);

    this._buildVillagers(city);
    this._buildPigeons(city);
    this._buildSteamAndIncense(city);
    if (city.id !== 'test_town') {
      this._buildAmbientMotes(city);
      this._buildSwayingBunting(city);
      this._buildStickyNotes(city, collectedNoteIds);
      this._buildRingTraffic(city);
      this._buildHandCarts(city);
    }
    this._buildSkyBirds();
    this._buildRainStreaks();
  }

  setWeather(mode = 'clear') {
    this.weather = mode;
    if (this.rainLines) {
      this.rainLines.visible = mode === 'drizzle';
    }
  }

  _buildRingTraffic(city) {
    // Cheerful outer-ring auto-rickshaws & scooter circling clear of buildings!
    const ringR = city.id === 'eastwood' ? 34.5 : 37.5;
    const count = city.id === 'eastwood' ? 2 : 3;
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.25 });
    const scooterCols = [0xe11d48, 0x0284c7, 0xd97706];

    for (let i = 0; i < count; i++) {
      const isAuto = i < count - 1;
      const veh = new THREE.Group();
      if (isAuto) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.95), greenMat);
        body.position.y = 0.62;
        const hood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.68, 1.85), yellowMat);
        hood.position.set(0, 1.26, -0.05);
        const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.46, 0.08), glassMat);
        windshield.position.set(0, 1.15, 0.88);
        const headLight = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        headLight.position.set(0, 0.68, 1.0);
        veh.add(body, hood, windshield, headLight);
        [[0, 0.8], [-0.52, -0.68], [0.52, -0.68]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10), darkMat);
          w.rotation.z = Math.PI / 2;
          w.position.set(wx, 0.24, wz);
          veh.add(w);
        });
      } else {
        const scMat = new THREE.MeshStandardMaterial({ color: scooterCols[city.act % scooterCols.length], roughness: 0.35 });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 1.35), scMat);
        deck.position.y = 0.36;
        const front = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.22), scMat);
        front.position.set(0, 0.72, 0.56);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.08), darkMat);
        bar.position.set(0, 1.1, 0.56);
        // Cute rider
        const rTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 }));
        rTorso.position.set(0, 1.02, -0.05);
        const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshStandardMaterial({ color: 0xdba27c, roughness: 0.65 }));
        rHead.position.set(0, 1.48, -0.05);
        veh.add(deck, front, bar, rTorso, rHead);
        [-0.48, 0.48].forEach((wz) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 10), darkMat);
          w.rotation.z = Math.PI / 2;
          w.position.set(0, 0.19, wz);
          veh.add(w);
        });
      }
      veh.traverse((m) => {
        if (m.isMesh) m.castShadow = true;
      });
      this.group.add(veh);
      this.traffic.push({
        mesh: veh,
        radius: ringR + (i % 2) * 1.4,
        angle: (i / count) * Math.PI * 2 + 0.8,
        speed: isAuto ? 0.11 : 0.16,
        dir: i % 2 === 0 ? 1 : -1,
      });
    }
  }

  _buildSkyBirds() {
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x2c3440, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group();
      const lW = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.16), birdMat);
      lW.rotation.x = Math.PI / 2;
      lW.position.x = -0.28;
      const rW = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.16), birdMat);
      rW.rotation.x = Math.PI / 2;
      rW.position.x = 0.28;
      b.add(lW, rW);
      this.group.add(b);
      this.skyBirds.push({
        mesh: b,
        lW,
        rW,
        radius: 18 + (i % 3) * 8,
        height: 15 + (i % 4) * 2.6,
        angle: (i / 6) * Math.PI * 2,
        speed: 0.28 + (i % 3) * 0.08,
        phase: i * 1.4,
      });
    }
  }

  _buildHandCarts(city) {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.86 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x3f2d21, roughness: 0.72 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a437, roughness: 0.28, metalness: 0.8 });

    const makeBaseCart = () => {
      const c = new THREE.Group();
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.1), woodMat);
      bed.position.y = 0.82;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 1.18), woodMat);
      rim.position.y = 0.96;
      const handleL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), woodMat);
      handleL.rotation.z = Math.PI / 2;
      handleL.position.set(1.25, 0.86, -0.35);
      const handleR = handleL.clone();
      handleR.position.z = 0.35;
      [-0.68, 0.68].forEach((wx) => {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 6, 12), wheelMat);
        wheel.position.set(wx, 0.36, 0.6);
        const w2 = wheel.clone();
        w2.position.z = -0.6;
        c.add(wheel, w2);
      });
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), woodMat);
      legL.position.set(0.7, 0.36, 0.42);
      const legR = legL.clone();
      legR.position.z = -0.42;
      c.add(bed, rim, handleL, handleR, legL, legR);
      return c;
    };

    const spots =
      city.id === 'khandwa'
        ? [
            { kind: 'flower', x: -13.2, z: -13.0, rotY: 0.5 },
            { kind: 'balloon', x: 11.5, z: -12.5, rotY: -0.6 },
            { kind: 'kulfi', x: -12.8, z: 13.0, rotY: 2.3 },
          ]
        : [
            { kind: 'flower', x: -12.8, z: 12.2, rotY: 0.6 },
            { kind: 'balloon', x: 13.2, z: 11.8, rotY: -0.5 },
            { kind: 'kulfi', x: 12.8, z: -12.2, rotY: 2.5 },
          ];

    spots.forEach((sp, sIdx) => {
      const cart = makeBaseCart();
      if (sp.kind === 'flower') {
        const cols = [0xf59e0b, 0xfb7185, 0xfacc15, 0xf472b6, 0xfffbeb];
        for (let i = 0; i < 16; i++) {
          const fl = new THREE.Mesh(
            new THREE.SphereGeometry(0.14 + (i % 2) * 0.03, 7, 6),
            new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7 })
          );
          fl.position.set(-0.68 + (i % 4) * 0.44, 1.08 + Math.floor(i / 8) * 0.14, -0.34 + ((i >> 2) % 2) * 0.62);
          cart.add(fl);
        }
        // Small canopy umbrella
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.85, 6), woodMat);
        pole.position.set(0, 1.85, 0);
        const shade = new THREE.Mesh(
          new THREE.ConeGeometry(1.18, 0.42, 8),
          new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.78 })
        );
        shade.position.set(0, 2.75, 0);
        cart.add(pole, shade);
      } else if (sp.kind === 'kulfi') {
        // Terracotta Matka Kulfi pot draped in red damp cloth + striped umbrella
        const matka = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 })
        );
        matka.position.set(-0.22, 1.32, 0);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 12), brassMat);
        lid.position.set(-0.22, 1.72, 0);
        const bell = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 8), brassMat);
        bell.position.set(0.62, 1.12, 0.25);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 6), brassMat);
        pole.position.set(0.1, 1.85, 0);
        const shade = new THREE.Mesh(
          new THREE.ConeGeometry(1.22, 0.45, 8),
          new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 })
        );
        shade.position.set(0.1, 2.78, 0);
        cart.add(matka, lid, bell, pole, shade);
      } else {
        // Festive Balloon Cart with gently floating multi-colored balloons!
        const bCols = [0xef4444, 0xfacc15, 0x3b82f6, 0xec4899, 0x10b981, 0xf97316];
        const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.65, 6), woodMat);
        bPole.position.set(0, 1.7, 0);
        cart.add(bPole);
        for (let b = 0; b < 6; b++) {
          const ang = (b / 6) * Math.PI * 2;
          const bx = Math.cos(ang) * 0.34;
          const bz = Math.sin(ang) * 0.34;
          const by = 2.68 + (b % 2) * 0.36;
          const bal = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 10, 9),
            new THREE.MeshStandardMaterial({ color: bCols[b], roughness: 0.28 })
          );
          bal.scale.set(0.95, 1.12, 0.95);
          bal.position.set(bx, by, bz);
          cart.add(bal);
          this.balloons.push({ mesh: bal, baseY: by, baseX: bx, phase: b * 1.1 + sIdx });
        }
      }
      cart.position.set(sp.x, 0, sp.z);
      cart.rotation.y = sp.rotY;
      cart.traverse((m) => {
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      this.group.add(cart);
    });
  }

  _buildRainStreaks() {
    const count = 260;
    const pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 76;
      const y = Math.random() * 24;
      const z = (Math.random() - 0.5) * 76;
      const k = i * 6;
      pos[k] = x;
      pos[k + 1] = y;
      pos[k + 2] = z;
      pos[k + 3] = x - 0.18;
      pos[k + 4] = y - 1.15;
      pos[k + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xcbe4f5,
      transparent: true,
      opacity: 0.52,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.visible = this.weather === 'drizzle';
    this.rainPositions = pos;
    this.rainLines = lines;
    this.group.add(lines);
  }

  _buildVillagers(city) {
    const palettes = [
      { kurta: 0xc2410c, pant: 0x334155, dup: 0xfde68a },
      { kurta: 0x0f766e, pant: 0x1e293b, dup: 0xf9a8d4 },
      { kurta: 0x9f1239, pant: 0xf5efe2, dup: 0xfbbf24 },
      { kurta: 0x1d4ed8, pant: 0x3f2e21, dup: 0xe2e8f0 },
      { kurta: 0x6d28d9, pant: 0x1f2937, dup: 0xfcd34d },
      { kurta: 0x15803d, pant: 0xf3e8d2, dup: 0xfb923c },
    ];
    const skinTones = [0xdba27c, 0xc88961, 0xe5b493, 0xb87852];
    const walkingLines = city.walkingLines || [];
    const walkingPaths = city.walkingPaths || null;
    const count = walkingPaths ? walkingPaths.length : (city.id === 'eastwood' ? 5 : 6);
    for (let i = 0; i < count; i++) {
      const p = palettes[(i + city.act) % palettes.length];
      const v = new THREE.Group();
      const skin = new THREE.MeshStandardMaterial({ color: skinTones[i % skinTones.length], roughness: 0.68 });
      const kurta = new THREE.MeshStandardMaterial({ color: p.kurta, roughness: 0.82 });
      const pant = new THREE.MeshStandardMaterial({ color: p.pant, roughness: 0.86 });
      const hair = new THREE.MeshStandardMaterial({ color: 0x1c1411, roughness: 0.7 });
      const dupMat = new THREE.MeshStandardMaterial({ color: p.dup, roughness: 0.85 });

      const lLeg = new THREE.Group();
      lLeg.position.set(-0.14, 0.78, 0);
      const ll = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.48, 5, 8), pant);
      ll.position.y = -0.34;
      const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.27), new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.65 }));
      lShoe.position.set(0, -0.71, 0.04);
      lLeg.add(ll, lShoe);

      const rLeg = new THREE.Group();
      rLeg.position.set(0.14, 0.78, 0);
      const rl = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.48, 5, 8), pant);
      rl.position.y = -0.34;
      const rShoe = lShoe.clone();
      rLeg.add(rl, rShoe);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.86, 12), kurta);
      torso.position.y = 1.2;

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.28, 0.075, 12), dupMat);
      belt.position.y = 0.84;

      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.052, 6, 12), dupMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 1.62;

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.18, 8), skin);
      neck.position.y = 1.71;

      const lArm = new THREE.Group();
      lArm.position.set(-0.32, 1.54, 0);
      const la = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.4, 5, 8), kurta);
      la.position.y = -0.24;
      const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 7), skin);
      lHand.position.y = -0.5;
      lArm.add(la, lHand);

      const rArm = new THREE.Group();
      rArm.position.set(0.32, 1.54, 0);
      const ra = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.4, 5, 8), kurta);
      ra.position.y = -0.24;
      const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 7), skin);
      rHand.position.y = -0.5;
      rArm.add(ra, rHand);

      const head = new THREE.Group();
      head.position.y = 1.94;
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skin);
      skull.scale.set(0.95, 1.04, 0.96);
      head.add(skull);

      // Ears
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), skin);
        ear.scale.set(0.45, 1.15, 0.72);
        ear.position.set(side * 0.225, -0.01, -0.01);
        head.add(ear);
      });
      // Nose
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 7), skin);
      nose.scale.set(0.85, 1.1, 1.1);
      nose.position.set(0, -0.025, 0.235);
      head.add(nose);
      // Eyes + pupils + brows
      const eyeW = new THREE.MeshBasicMaterial({ color: 0xf6f2ec });
      const pupilM = new THREE.MeshBasicMaterial({ color: 0x1e140f });
      [-0.082, 0.082].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.038, 7, 7), eyeW);
        ew.position.set(ex, 0.025, 0.205);
        ew.scale.set(1, 0.85, 0.6);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), pupilM);
        ep.position.set(ex, 0.025, 0.228);
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), hair);
        br.position.set(ex, 0.085, 0.205);
        head.add(ew, ep, br);
      });
      // Smiling lips
      const mouth = new THREE.Mesh(
        new THREE.TorusGeometry(0.048, 0.012, 5, 10, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0x9b494e })
      );
      mouth.position.set(0, -0.082, 0.205);
      mouth.rotation.z = Math.PI;
      head.add(mouth);

      // Hair / Turban
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.258, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
        i % 3 === 0 ? dupMat : hair
      );
      cap.position.y = 0.04;
      head.add(cap);
      if (i % 3 === 0) {
        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.08, 7, 12), dupMat);
        wrap.rotation.x = Math.PI / 2;
        wrap.position.y = 0.16;
        head.add(wrap);
      } else if (i % 2 === 1) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), hair);
        bun.position.set(0, 0.01, -0.25);
        head.add(bun);
      }

      v.add(lLeg, rLeg, torso, belt, scarf, neck, lArm, rArm, head);
      v.traverse((m) => {
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });

      const radius = 15.8 + (i % 3) * 1.45;
      const angle = (i / count) * Math.PI * 2 + 0.35;
      const dir = i % 2 === 0 ? 1 : -1;
      const speed = 0.075 + (i % 3) * 0.018;
      const lineMeta = walkingLines[i % Math.max(1, walkingLines.length)] || {
        name: `Townsperson ${i + 1}`,
        role: 'Resident',
        line: '“Namaste! Enjoy your walk through our town.”',
      };
      const pathCfg = walkingPaths ? walkingPaths[i] : null;
      if (pathCfg) {
        v.position.set(pathCfg.from.x, 0, pathCfg.from.z);
      } else {
        v.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      }
      v.userData.isWalkingNPC = true;
      v.userData.villagerIndex = i;
      v.traverse((m) => {
        if (m.isMesh) {
          m.userData.isWalkingNPC = true;
          m.userData.villagerIndex = i;
        }
      });
      this.group.add(v);
      this.villagers.push({
        mesh: v, lLeg, rLeg, lArm, rArm,
        radius, angle, dir, speed, phase: i * 1.7,
        info: lineMeta,
        pathCfg,
        pathT: (i * 0.27) % 1,
        pathDir: 1,
        pauseTimer: 0,
        faceX: 0,
        faceZ: 0,
      });
    }
  }

  getVillagerPickables() {
    return this.villagers.map((v) => v.mesh);
  }

  pauseVillager(index, playerX, playerZ, duration = 4.2) {
    const v = this.villagers[index];
    if (!v) return null;
    v.pauseTimer = duration;
    v.faceX = playerX;
    v.faceZ = playerZ;
    return v.info;
  }

  _buildPigeons(city) {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7b8794, roughness: 0.72 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x52606d, roughness: 0.68 });
    const chestMat = new THREE.MeshStandardMaterial({ color: 0x4b6a67, roughness: 0.55 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.6 });

    const count = city.id === 'eastwood' ? 6 : 10;
    for (let i = 0; i < count; i++) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bodyMat);
      body.scale.set(0.85, 0.78, 1.35);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), chestMat);
      head.position.set(0, 0.14, 0.16);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 5), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.13, 0.27);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.18), wingMat);
      tail.position.set(0, 0.02, -0.22);
      tail.rotation.x = 0.15;

      const lWing = new THREE.Group();
      lWing.position.set(-0.11, 0.04, 0);
      const lw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.22), wingMat);
      lw.position.x = -0.14;
      lWing.add(lw);

      const rWing = new THREE.Group();
      rWing.position.set(0.11, 0.04, 0);
      const rw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.22), wingMat);
      rw.position.x = 0.14;
      rWing.add(rw);

      bird.add(body, head, beak, tail, lWing, rWing);

      // Cluster most pigeons near the central square edge; a couple already circling above!
      const isAirborne = i >= count - 2;
      const a = (i / count) * Math.PI * 2 + 0.5;
      const rad = 5.4 + (i % 3) * 1.65;
      const homeX = Math.cos(a) * rad;
      const homeZ = Math.sin(a) * rad;
      const homeY = city.id === 'eastwood' ? 0.1 : 0.12;
      bird.position.set(homeX, isAirborne ? 7.5 + (i % 2) * 1.6 : homeY, homeZ);
      this.group.add(bird);

      this.pigeons.push({
        mesh: bird, lWing, rWing,
        homeX, homeZ, homeY,
        state: isAirborne ? 'circle' : 'perch',
        vx: 0, vy: 0, vz: 0,
        flightTimer: isAirborne ? 999 : 0,
        circleAngle: a,
        circleRadius: 7 + (i % 4) * 2.5,
        circleHeight: 6.8 + (i % 3) * 1.5,
        phase: i * 1.13,
      });
    }
  }

  _buildSteamAndIncense(city) {
    const addEmitter = (x, y, z, color, count, riseSpeed, maxHeight, baseScale) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        });
        const m = new THREE.Mesh(this._wispGeo, mat);
        m.position.set(x, y, z);
        this.group.add(m);
        this.wisps.push({
          mesh: m, mat,
          ox: x, oy: y, oz: z,
          phase: i / count + Math.random() * 0.1,
          riseSpeed, maxHeight, baseScale,
          drift: 0.28 + Math.random() * 0.22,
        });
      }
    };

    for (const lm of city.landmarks || []) {
      const ry = lm.rotY || 0;
      const fx = Math.sin(ry);
      const fz = Math.cos(ry);
      if (lm.type === 'chai_stall' || lm.type === 'dukan_56' || lm.type === 'jalebi_shop') {
        addEmitter(lm.x + fx * 1.6, 2.2, (lm.z || 0) + fz * 1.6, 0xf7f2e7, 5, 0.55, 2.2, 0.7);
      } else if (
        lm.type === 'betma_mandir' ||
        lm.type === 'radha_krishna_temple' ||
        lm.type === 'eastwood_temple' ||
        lm.type === 'devi_talab'
      ) {
        addEmitter(lm.x + fx * 3.1, 1.35, (lm.z || 0) + fz * 3.1, 0xeadbc8, 4, 0.32, 3.2, 0.52);
      } else if (lm.type === 'greko_espresso' || lm.type === 'coffee_bean') {
        addEmitter(lm.x + fx * 2.1, 2.0, (lm.z || 0) + fz * 2.1, 0xf3e9dc, 4, 0.42, 1.8, 0.55);
      }
    }
  }

  _buildAmbientMotes(city) {
    let color = 0xffe49e;
    let count = 34;
    let mode = 'pollen';
    if (city.id === 'eastwood') {
      color = 0xfef08a; // warm fireflies
      count = 42;
      mode = 'firefly';
    } else if (city.id === 'betma') {
      color = 0xfde68a; // golden morning motes & marigold
      count = 36;
      mode = 'petal';
    } else if (city.id === 'khandwa' || city.id === 'jalandhar') {
      color = 0xfb923c; // warm marigold petals
      count = 34;
      mode = 'petal';
    } else if (city.id === 'indore') {
      color = 0xfda4af; // bright blossoms
      count = 28;
      mode = 'petal';
    }

    const geo = mode === 'firefly'
      ? new THREE.SphereGeometry(0.085, 6, 6)
      : new THREE.BoxGeometry(0.14, 0.03, 0.14);

    for (let i = 0; i < count; i++) {
      const altColor = i % 3 === 0 ? 0xfacc15 : i % 3 === 1 ? color : 0xf97316;
      const mat = new THREE.MeshBasicMaterial({
        color: mode === 'firefly' ? color : altColor,
        transparent: true,
        opacity: mode === 'firefly' ? 0.85 : 0.78,
        depthWrite: false,
      });
      const m = new THREE.Mesh(geo, mat);
      const a = Math.random() * Math.PI * 2;
      const r = 3 + Math.random() * 28;
      const y = mode === 'firefly' ? 1.2 + Math.random() * 4.5 : 1.0 + Math.random() * 7.5;
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      this.group.add(m);
      this.motes.push({
        mesh: m, mat, mode,
        baseX: m.position.x, baseY: y, baseZ: m.position.z,
        speed: 0.4 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  _buildSwayingBunting(city) {
    // Festive overhead swaying pennant garlands bridging 4 light corners around the central square
    if (city.id === 'eastwood') return; // Eastwood already has fairy lights
    const colors = [0xf59e0b, 0xef4444, 0xfacc15, 0xec4899, 0x10b981];
    const radius = 12.2;
    const postH = 4.6;
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.75 });
    for (let i = 0; i < 4; i++) {
      const a0 = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const a1 = ((i + 1) / 4) * Math.PI * 2 + Math.PI / 4;
      const x0 = Math.cos(a0) * radius;
      const z0 = Math.sin(a0) * radius;
      const x1 = Math.cos(a1) * radius;
      const z1 = Math.sin(a1) * radius;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, postH, 6), postMat);
      pole.position.set(x0, postH * 0.5, z0);
      this.group.add(pole);

      const span = new THREE.Group();
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      span.position.set(mx, postH, mz);
      const len = Math.hypot(x1 - x0, z1 - z0);
      const rotY = Math.atan2(z1 - z0, x1 - x0);
      span.rotation.y = -rotY;

      const flags = 12;
      for (let f = 0; f < flags; f++) {
        const u = f / (flags - 1) - 0.5;
        const fx = u * len;
        const sag = -Math.sin((u + 0.5) * Math.PI) * 0.68;
        const flag = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.36, 3),
          new THREE.MeshStandardMaterial({ color: colors[(f + i) % colors.length], roughness: 0.75 })
        );
        flag.rotation.z = Math.PI;
        flag.position.set(fx, sag - 0.16, 0);
        span.add(flag);
      }
      this.group.add(span);
      this.buntings.push({ group: span, phase: i * 1.2 });
    }
  }

  _buildStickyNotes(city, collectedNoteIds) {
    for (const note of city.stickyNotes || []) {
      if (collectedNoteIds.has(note.id)) continue;
      const g = new THREE.Group();
      g.position.set(note.x, 1.55, note.z);

      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.68, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.85, emissive: 0xca8a04, emissiveIntensity: 0.18 })
      );
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
      );
      pin.position.set(0, 0.25, 0.05);

      const scribbleMat = new THREE.MeshBasicMaterial({ color: 0x713f12 });
      [-0.08, 0.06, -0.22].forEach((sy, idx) => {
        const line = new THREE.Mesh(new THREE.BoxGeometry(idx === 2 ? 0.3 : 0.44, 0.032, 0.015), scribbleMat);
        line.position.set(0, sy, 0.03);
        g.add(line);
      });

      g.add(paper, pin);
      this.group.add(g);
      this.stickyNotes.push({ data: note, mesh: g, baseY: 1.55, collected: false });
    }
  }

  markNoteCollected(noteId) {
    const item = this.stickyNotes.find((n) => n.data.id === noteId);
    if (item) {
      item.collected = true;
      item.mesh.visible = false;
    }
  }

  spawnWaterRipple(x, y, z, maxScale = 1.65) {
    if (this.ripples.length > 26) {
      const old = this.ripples.shift();
      this.group.remove(old.mesh);
      old.mat.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe6f4fb,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this._rippleGeo, mat);
    m.position.set(x, y, z);
    this.group.add(m);
    this.ripples.push({ mesh: m, mat, age: 0, life: 1.35, maxScale });
  }

  spawnDustPuff(x, y, z, count = 2) {
    for (let i = 0; i < count; i++) {
      if (this.dustPuffs.length > 36) {
        const old = this.dustPuffs.shift();
        this.group.remove(old.mesh);
        old.mat.dispose();
      }
      const mat = new THREE.MeshBasicMaterial({
        color: 0xd9cbb6,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      });
      const m = new THREE.Mesh(this._dustGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.14, z + (Math.random() - 0.5) * 0.45);
      this.group.add(m);
      this.dustPuffs.push({
        mesh: m, mat,
        vx: (Math.random() - 0.5) * 0.9,
        vy: 0.5 + Math.random() * 0.7,
        vz: (Math.random() - 0.5) * 0.9,
        age: 0, life: 0.55 + Math.random() * 0.2,
      });
    }
  }

  update(t, dt, player, isDashing, onBirdScatter) {
    // 1. Strolling villagers around the promenade or linear crossroad paths
    for (const v of this.villagers) {
      if (v.pauseTimer > 0) {
        v.pauseTimer = Math.max(0, v.pauseTimer - dt);
        const dx = v.faceX - v.mesh.position.x;
        const dz = v.faceZ - v.mesh.position.z;
        v.mesh.rotation.y = Math.atan2(dx, dz);
        v.lLeg.rotation.x *= 0.85;
        v.rLeg.rotation.x *= 0.85;
        v.lArm.rotation.x *= 0.85;
        v.rArm.rotation.x = -0.35 + Math.sin(t * 6.0 + v.phase) * 0.14;
        continue;
      }
      if (v.pathCfg) {
        const len = Math.max(1, Math.hypot(v.pathCfg.to.x - v.pathCfg.from.x, v.pathCfg.to.z - v.pathCfg.from.z));
        v.pathT += (v.pathCfg.speed / len) * v.pathDir * dt;
        if (v.pathT >= 1) { v.pathT = 1; v.pathDir = -1; }
        if (v.pathT <= 0) { v.pathT = 0; v.pathDir = 1; }
        const x = v.pathCfg.from.x + (v.pathCfg.to.x - v.pathCfg.from.x) * v.pathT;
        const z = v.pathCfg.from.z + (v.pathCfg.to.z - v.pathCfg.from.z) * v.pathT;
        const tx = (v.pathCfg.to.x - v.pathCfg.from.x) * v.pathDir;
        const tz = (v.pathCfg.to.z - v.pathCfg.from.z) * v.pathDir;
        v.mesh.position.set(x, 0, z);
        v.mesh.rotation.y = Math.atan2(tx, tz);
      } else {
        v.angle += v.speed * v.dir * dt;
        const x = Math.cos(v.angle) * v.radius;
        const z = Math.sin(v.angle) * v.radius;
        const tx = -Math.sin(v.angle) * v.dir;
        const tz = Math.cos(v.angle) * v.dir;
        v.mesh.position.set(x, 0, z);
        v.mesh.rotation.y = Math.atan2(tx, tz);
      }
      const stride = Math.sin(t * 5.2 + v.phase) * 0.42;
      v.lLeg.rotation.x = stride;
      v.rLeg.rotation.x = -stride;
      v.lArm.rotation.x = -stride * 0.65;
      v.rArm.rotation.x = stride * 0.65;
    }

    // 2. Pigeons: perch gently, scatter upward when Jeetu nears, circle, then glide home
    let scatteredAny = false;
    for (const p of this.pigeons) {
      if (p.state === 'perch') {
        const peck = Math.sin(t * 4.5 + p.phase) > 0.65 ? 0.16 : 0;
        p.mesh.position.set(p.homeX, p.homeY + Math.abs(Math.sin(t * 1.4 + p.phase)) * 0.03, p.homeZ);
        p.mesh.rotation.set(peck, p.phase + Math.sin(t * 0.7 + p.phase) * 0.5, 0);
        p.lWing.rotation.z = 0;
        p.rWing.rotation.z = 0;

        if (player) {
          const d = Math.hypot(player.x - p.homeX, player.z - p.homeZ);
          const trigger = isDashing ? 6.5 : 4.2;
          if (d < trigger) {
            p.state = 'scatter';
            const outA = Math.atan2(p.homeX - player.x, p.homeZ - player.z) + (Math.random() - 0.5) * 0.7;
            p.vx = Math.sin(outA) * (5.2 + Math.random() * 2.5);
            p.vz = Math.cos(outA) * (5.2 + Math.random() * 2.5);
            p.vy = 5.4 + Math.random() * 2.2;
            p.flightTimer = 3.2 + Math.random() * 2.4;
            scatteredAny = true;
          }
        }
      } else if (p.state === 'scatter') {
        p.flightTimer -= dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy = Math.max(-1.0, p.vy - dt * 1.9);
        p.mesh.rotation.set(-0.22, Math.atan2(p.vx, p.vz), 0);
        const flap = Math.sin(t * 28 + p.phase) * 0.85;
        p.lWing.rotation.z = flap;
        p.rWing.rotation.z = -flap;
        if (p.flightTimer <= 0 || p.mesh.position.y > 9.5) {
          p.state = 'return';
        }
      } else if (p.state === 'return') {
        const dx = p.homeX - p.mesh.position.x;
        const dy = p.homeY - p.mesh.position.y;
        const dz = p.homeZ - p.mesh.position.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 0.35) {
          p.state = 'perch';
        } else {
          const spd = 4.6;
          p.mesh.position.x += (dx / d) * spd * dt;
          p.mesh.position.y += (dy / d) * spd * dt;
          p.mesh.position.z += (dz / d) * spd * dt;
          p.mesh.rotation.set(0.1, Math.atan2(dx, dz), 0);
          const flap = Math.sin(t * 16 + p.phase) * 0.55;
          p.lWing.rotation.z = flap;
          p.rWing.rotation.z = -flap;
        }
      } else if (p.state === 'circle') {
        p.circleAngle += dt * 0.55;
        const x = Math.cos(p.circleAngle) * p.circleRadius;
        const z = Math.sin(p.circleAngle) * p.circleRadius;
        const y = p.circleHeight + Math.sin(t * 1.4 + p.phase) * 0.7;
        p.mesh.position.set(x, y, z);
        p.mesh.rotation.set(0, Math.atan2(-Math.sin(p.circleAngle), Math.cos(p.circleAngle)), 0.18);
        const flap = Math.sin(t * 15 + p.phase) * 0.58;
        p.lWing.rotation.z = flap;
        p.rWing.rotation.z = -flap;
      }
    }
    if (scatteredAny && onBirdScatter) onBirdScatter();

    // 3. Steam & temple incense wisps
    for (const w of this.wisps) {
      const u = (t * w.riseSpeed + w.phase) % 1;
      w.mesh.position.set(
        w.ox + Math.sin(t * 1.8 + w.phase * 6) * w.drift * u,
        w.oy + u * w.maxHeight,
        w.oz + Math.cos(t * 1.5 + w.phase * 5) * w.drift * u
      );
      w.mesh.scale.setScalar(w.baseScale * (0.6 + u * 1.35));
      w.mat.opacity = Math.sin(u * Math.PI) * 0.34;
    }

    // 4. Floating petals / morning motes / fireflies
    for (const m of this.motes) {
      if (m.mode === 'firefly') {
        m.mesh.position.set(
          m.baseX + Math.sin(t * m.speed + m.phase) * 1.6,
          m.baseY + Math.cos(t * m.speed * 1.3 + m.phase) * 0.65,
          m.baseZ + Math.cos(t * m.speed * 0.8 + m.phase) * 1.6
        );
        m.mat.opacity = 0.25 + Math.abs(Math.sin(t * 2.2 + m.phase)) * 0.75;
      } else {
        const fall = (t * 0.32 * m.speed + m.phase) % 1;
        m.mesh.position.set(
          m.baseX + Math.sin(t * 0.9 + m.phase) * 1.8,
          Math.max(0.25, 8.2 - fall * 8.0),
          m.baseZ + Math.cos(t * 0.7 + m.phase) * 1.8
        );
        m.mesh.rotation.set(t * 1.4 + m.phase, t * 1.1, m.phase);
      }
    }

    // 5. Gently swaying pennant bunting
    for (const b of this.buntings) {
      b.group.rotation.x = Math.sin(t * 1.7 + b.phase) * 0.06;
    }

    // 6. Floating sticky notes bob & shimmer
    for (const n of this.stickyNotes) {
      if (n.collected) continue;
      n.mesh.position.y = n.baseY + Math.sin(t * 2.6 + n.data.x) * 0.16;
      n.mesh.rotation.y = Math.sin(t * 1.3 + n.data.z) * 0.48;
    }

    // 7. Expanding concentric water ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.life) {
        this.group.remove(r.mesh);
        r.mat.dispose();
        this.ripples.splice(i, 1);
      } else {
        const u = r.age / r.life;
        r.mesh.scale.setScalar(0.55 + u * r.maxScale * 2.4);
        r.mat.opacity = (1 - u) * 0.56;
      }
    }

    // 8. Soft dash/run dust puffs
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const d = this.dustPuffs[i];
      d.age += dt;
      if (d.age >= d.life) {
        this.group.remove(d.mesh);
        d.mat.dispose();
        this.dustPuffs.splice(i, 1);
      } else {
        const u = d.age / d.life;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.scale.setScalar(0.7 + u * 1.45);
        d.mat.opacity = (1 - u) * 0.42;
      }
    }

    // 9. Outer ring road auto-rickshaws & scooter traffic (avoid north rail/bus corridor slightly by gentle fade)
    for (const tr of this.traffic) {
      tr.angle += tr.speed * tr.dir * dt;
      const x = Math.cos(tr.angle) * tr.radius;
      const z = Math.sin(tr.angle) * tr.radius;
      const tx = -Math.sin(tr.angle) * tr.dir;
      const tz = Math.cos(tr.angle) * tr.dir;
      tr.mesh.position.set(x, 0.02, z);
      tr.mesh.rotation.y = Math.atan2(tx, tz);
      // Keep north station/track corridor neat by tucking vehicle underground smoothly if passing straight through z < -30
      tr.mesh.visible = !(this._cityId !== 'eastwood' && z < -30 && Math.abs(x) < 16);
    }

    // 10. Distant soaring sky birds
    for (const sb of this.skyBirds) {
      sb.angle += sb.speed * dt;
      sb.mesh.position.set(
        Math.cos(sb.angle) * sb.radius,
        sb.height + Math.sin(t * 0.9 + sb.phase) * 0.85,
        Math.sin(sb.angle) * sb.radius
      );
      sb.mesh.rotation.y = Math.atan2(-Math.sin(sb.angle), Math.cos(sb.angle));
      const flap = Math.sin(t * 6.5 + sb.phase) * 0.45;
      sb.lW.rotation.z = flap;
      sb.rW.rotation.z = -flap;
    }

    // 10B. Gently bobbing festive balloons on hand-carts
    for (const b of this.balloons) {
      b.mesh.position.y = b.baseY + Math.sin(t * 2.1 + b.phase) * 0.1;
      b.mesh.position.x = b.baseX + Math.cos(t * 1.5 + b.phase) * 0.05;
    }

    // 11. Light drizzle rain streaks when enabled
    if (this.rainLines && this.rainLines.visible && this.rainPositions) {
      const pos = this.rainPositions;
      for (let i = 0; i < pos.length; i += 6) {
        pos[i + 1] -= 19.5 * dt;
        pos[i + 4] -= 19.5 * dt;
        pos[i] -= 2.2 * dt;
        pos[i + 3] -= 2.2 * dt;
        if (pos[i + 1] < 0) {
          const rx = (Math.random() - 0.5) * 76;
          const rz = (Math.random() - 0.5) * 76;
          const ry = 20 + Math.random() * 6;
          pos[i] = rx;
          pos[i + 1] = ry;
          pos[i + 2] = rz;
          pos[i + 3] = rx - 0.18;
          pos[i + 4] = ry - 1.15;
          pos[i + 5] = rz;
        }
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    this.clear();
    this._rippleGeo.dispose();
    this._dustGeo.dispose();
    this._wispGeo.dispose();
  }
}

/**
 * Dedicated scenic window-ride backdrop shown briefly during the bus/train
 * transition between cities (scrolling trees, fields, telegraph poles, hills).
 */
export class ScenicRideBackdrop {
  constructor() {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.scrollProps = [];
    this.poles = [];
    this._build();
  }

  _build() {
    // Ground grassy plains strip
    this.grassMat = new THREE.MeshStandardMaterial({ color: 0x5d8d42, roughness: 0.96 });
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(180, 60), this.grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -1.2, -24);
    this.group.add(grass);

    // Route-themed field / Narmada river strip
    this.fieldMat = new THREE.MeshStandardMaterial({ color: 0xc9a23b, roughness: 0.92 });
    const field = new THREE.Mesh(new THREE.PlaneGeometry(180, 22), this.fieldMat);
    field.rotation.x = -Math.PI / 2;
    field.position.set(0, -1.18, -14);
    this.group.add(field);

    // Steel bridge truss posts (visible on Indore -> Khandwa Narmada river crossing!)
    this.bridgeGroup = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.55 });
    for (let i = 0; i < 8; i++) {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), steelMat);
      girder.position.set(-48 + i * 16, 1.2, -3.5);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(16, 0.35, 0.35), steelMat);
      brace.position.set(-40 + i * 16, 3.6, -3.5);
      this.bridgeGroup.add(girder, brace);
    }
    this.bridgeGroup.visible = false;
    this.group.add(this.bridgeGroup);

    // Window frame vignette bars (left/right/top/bottom wooden & steel coach frame)
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x222938, roughness: 0.45, metalness: 0.35 });
    const sillMat = new THREE.MeshStandardMaterial({ color: 0x8b6b4a, roughness: 0.65 });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 0.2), frameMat);
    topBar.position.set(0, 2.75, 2.4);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(10, 1.0, 0.26), sillMat);
    botBar.position.set(0, -1.45, 2.4);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 0.24), frameMat);
    leftBar.position.set(-4.1, 0.7, 2.4);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 0.24), frameMat);
    rightBar.position.set(4.1, 0.7, 2.4);
    this.group.add(topBar, botBar, leftBar, rightBar);

    // Distant rolling hills
    this.hillMat = new THREE.MeshStandardMaterial({ color: 0x627c6a, roughness: 0.95 });
    for (let i = 0; i < 6; i++) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(14 + (i % 3) * 4, 14, 10), this.hillMat);
      hill.scale.set(1.6, 0.42, 0.7);
      hill.position.set(-55 + i * 24, -1.8, -42 - (i % 2) * 8);
      this.group.add(hill);
    }

    // Twinkling village silhouette lights (visible approaching Eastwood!)
    this.villageLights = new THREE.Group();
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 18; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), bulbMat);
      b.position.set(-52 + i * 6.5, 0.6 + (i % 3) * 0.55, -26 - (i % 2) * 5);
      this.villageLights.add(b);
    }
    this.villageLights.visible = false;
    this.group.add(this.villageLights);

    // Scrolling roadside trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.9 });
    const leafCols = [0x2e6f38, 0x3b8440, 0x4b933b];
    for (let i = 0; i < 16; i++) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.4, 7), trunkMat);
      trunk.position.y = 0.2;
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.45 + (i % 3) * 0.35, 1),
        new THREE.MeshStandardMaterial({ color: leafCols[i % leafCols.length], roughness: 0.85 })
      );
      crown.position.y = 2.0;
      tree.add(trunk, crown);
      const x = -56 + i * 7.5;
      const z = -9.5 - (i % 3) * 5.2;
      tree.position.set(x, -1.1, z);
      this.group.add(tree);
      this.scrollProps.push({ mesh: tree, speed: z > -13 ? 28 : 19, span: 120 });
    }

    // Telegraph poles whipping past in the foreground
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x4a453f, roughness: 0.75 });
    for (let i = 0; i < 6; i++) {
      const pole = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.2, 6), poleMat);
      post.position.y = 1.9;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), poleMat);
      arm.position.y = 4.6;
      pole.add(post, arm);
      pole.position.set(-48 + i * 20, -1.1, -5.8);
      this.group.add(pole);
      this.poles.push({ mesh: pole, speed: 40, span: 120 });
    }
  }

  setRoute(fromId, toId) {
    this.bridgeGroup.visible = false;
    this.villageLights.visible = false;
    if (fromId === 'betma' && toId === 'indore') {
      // Malwa green & terracotta highway hills
      this.grassMat.color.setHex(0x6b8e4e);
      this.fieldMat.color.setHex(0xb37f56);
      this.hillMat.color.setHex(0x7c7459);
      return 0x93c5e8;
    }
    if (fromId === 'indore' && toId === 'khandwa') {
      // Shimmering Narmada river crossing & steel bridge!
      this.grassMat.color.setHex(0x4b7f48);
      this.fieldMat.color.setHex(0x2e88b5);
      this.hillMat.color.setHex(0x526b5c);
      this.bridgeGroup.visible = true;
      return 0xf3a86d;
    }
    if (fromId === 'khandwa' && toId === 'jalandhar') {
      // Golden Punjab mustard fields
      this.grassMat.color.setHex(0x5a8c3e);
      this.fieldMat.color.setHex(0xe3b829);
      this.hillMat.color.setHex(0x4c6878);
      return 0x7085b8;
    }
    // Jalandhar -> Eastwood starry fairy-light village evening
    this.grassMat.color.setHex(0x243b2c);
    this.fieldMat.color.setHex(0x1f3328);
    this.hillMat.color.setHex(0x1b2438);
    this.villageLights.visible = true;
    return 0x1a2238;
  }

  update(dt) {
    for (const p of this.scrollProps) {
      p.mesh.position.x -= p.speed * dt;
      if (p.mesh.position.x < -60) p.mesh.position.x += p.span;
    }
    for (const p of this.poles) {
      p.mesh.position.x -= p.speed * dt;
      if (p.mesh.position.x < -60) p.mesh.position.x += p.span;
    }
    if (this.bridgeGroup.visible) {
      this.bridgeGroup.position.x -= 36 * dt;
      if (this.bridgeGroup.position.x < -16) this.bridgeGroup.position.x += 16;
    }
    if (this.villageLights.visible) {
      this.villageLights.position.x -= 10 * dt;
      if (this.villageLights.position.x < -13) this.villageLights.position.x += 13;
    }
  }
}
