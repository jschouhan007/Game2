import * as THREE from 'three';

/**
 * Eastwood Village Finale Staging:
 * - Floating heart particles & golden fairy bokeh for the Hug cutscene
 * - Hyper-detailed 3-Tier Miraculous Ladybug & Cat Noir Cake
 * - 7 flickering animated candles with smoke wisps on blow-out
 * - Gleaming 3D knife that slices downward & pulls out a layered sponge/cream/berry wedge
 * - Crimson, emerald, and gold celebratory fireworks
 */
export class FinaleScene {
  constructor(textures) {
    this.textures = textures;
    this.group = new THREE.Group();
    this.group.name = 'FinaleStaging';
    this.cakeGroup = new THREE.Group();
    this.candleFlames = [];
    this.smokeWisps = [];
    this.hearts = [];
    this.fireworks = [];
    this.candlesBlown = false;
    this.cakeCut = false;
    this.cutProgress = 0;

    this.originX = 0;
    this.group.position.set(this.originX, 0, 0);
    this._buildCakeTable();
    this._buildHearts();
    this._buildFireworks();
    this.cakeGroup.visible = false;
    this.group.add(this.cakeGroup);
  }

  _buildCakeTable() {
    // Draped velvet tabletop pedestal
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.8, 1.8, 24),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 })
    );
    table.position.y = 0.9;
    const goldEdge = new THREE.Mesh(
      new THREE.TorusGeometry(2.62, 0.08, 8, 32),
      new THREE.MeshStandardMaterial({ color: 0xf5b951, roughness: 0.25, metalness: 0.85 })
    );
    goldEdge.rotation.x = Math.PI / 2;
    goldEdge.position.y = 1.76;
    this.cakeGroup.add(table, goldEdge);

    // Tier 1 (Bottom): Glossy crimson Ladybug polka-dot fondant + black satin ribbon + Eiffel Tower band
    const tier1Mat = new THREE.MeshPhysicalMaterial({
      map: this.textures.cakeLadybugBottom(),
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    });
    const tier1Top = new THREE.MeshPhysicalMaterial({ color: 0xdc143c, roughness: 0.18, clearcoat: 0.8 });
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 1.25, 32), [tier1Mat, tier1Top, tier1Top]);
    tier1.position.y = 2.42;
    this.cakeGroup.add(tier1);

    // Tier 2 (Middle): Matte black fondant + glowing emerald Cat Noir paw prints + golden bells
    const tier2Mat = new THREE.MeshStandardMaterial({
      map: this.textures.cakeCatNoirMiddle(),
      roughness: 0.76,
      metalness: 0.06,
      emissive: 0x052e16,
      emissiveIntensity: 0.22,
    });
    const tier2Top = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.72 });
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 1.05, 32), [tier2Mat, tier2Top, tier2Top]);
    tier2.position.y = 3.57;
    this.cakeGroup.add(tier2);

    // Golden bell charms ringing tier 2 base
    const goldBellMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.9 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), goldBellMat);
      bell.position.set(Math.cos(a) * 1.32, 3.12, Math.sin(a) * 1.32);
      this.cakeGroup.add(bell);
    }

    // Tier 3 (Top): Split crimson/black crown + buttercream rosettes + sculpted mask/yo-yo & Cat Noir ears/ring
    const tier3Mat = new THREE.MeshPhysicalMaterial({
      map: this.textures.cakeSplitTop(),
      roughness: 0.24,
      clearcoat: 0.65,
    });
    const tier3Cap = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
    const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.86, 28), [tier3Mat, tier3Cap, tier3Cap]);
    tier3.position.y = 4.52;
    this.cakeGroup.add(tier3);

    // Buttercream rosettes around top rim
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const ros = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xfda4af : 0x4ade80, roughness: 0.45 })
      );
      ros.position.set(Math.cos(a) * 0.82, 4.96, Math.sin(a) * 0.82);
      this.cakeGroup.add(ros);
    }

    // Sculpted 3D Cat Noir ears on top
    const earMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.62 });
    [-0.36, 0.36].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 4), earMat);
      ear.position.set(ex, 5.14, -0.22);
      ear.rotation.z = ex > 0 ? -0.18 : 0.18;
      this.cakeGroup.add(ear);
    });

    // Sculpted emerald Cat Noir ring emblem + crimson Ladybug yo-yo disc
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.045, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 0.75, metalness: 0.6, roughness: 0.25 })
    );
    ring.position.set(0.32, 5.02, 0.56);
    const yoyo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xdc143c, clearcoat: 1, roughness: 0.15 })
    );
    yoyo.rotation.x = Math.PI / 2;
    yoyo.position.set(-0.32, 5.02, 0.56);
    this.cakeGroup.add(ring, yoyo);

    // 7 Animated flickering candles + smoke wisps
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = 0.54;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.46, 8),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xfef08a : 0xfda4af, roughness: 0.5 })
      );
      stick.position.set(cx, 5.18, cz);
      this.cakeGroup.add(stick);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.065, 0.22, 8),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      flame.position.set(cx, 5.52, cz);
      this.cakeGroup.add(flame);
      this.candleFlames.push(flame);

      const wisp = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0 })
      );
      wisp.position.set(cx, 5.54, cz);
      this.cakeGroup.add(wisp);
      this.smokeWisps.push({ mesh: wisp, baseY: 5.52, x: cx, z: cz, age: 99 });
    }

    const cakeLight = new THREE.PointLight(0xffedd5, 4.2, 16);
    cakeLight.position.set(0, 6.2, 2.2);
    this.cakeGroup.add(cakeLight);

    // Gleaming 3D cake knife
    this.knife = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.34, 2.15),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.96 })
    );
    blade.position.set(0, 0, -0.6);
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 })
    );
    handle.position.set(0, 0.04, 0.92);
    this.knife.add(blade, handle);
    this.knife.position.set(0, 6.6, 1.5);
    this.knife.visible = false;
    this.cakeGroup.add(this.knife);

    // Layered sponge/cream/berry triangular wedge that slides out when cut!
    this.sliceWedge = new THREE.Group();
    const spongeMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.5 });
    const berryMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 });
    [
      { y: 0.15, h: 0.3, m: spongeMat },
      { y: 0.36, h: 0.12, m: creamMat },
      { y: 0.54, h: 0.24, m: spongeMat },
      { y: 0.72, h: 0.12, m: berryMat },
      { y: 0.92, h: 0.28, m: spongeMat },
    ].forEach(({ y, h, m }) => {
      const layer = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, h, 3, 1, false, 0, Math.PI * 0.45), m);
      layer.position.y = y;
      this.sliceWedge.add(layer);
    });
    this.sliceWedge.position.set(0, 2.0, 0.9);
    this.sliceWedge.visible = false;
    this.cakeGroup.add(this.sliceWedge);
  }

  _buildHearts() {
    const heartMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 20; i++) {
      const h = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), heartMat);
      h.visible = false;
      this.group.add(h);
      this.hearts.push({
        mesh: h,
        angle: (i / 20) * Math.PI * 2,
        speed: 0.7 + (i % 4) * 0.25,
        phase: Math.random() * 6,
      });
    }
  }

  _buildFireworks() {
    const colors = [0xdc143c, 0x22c55e, 0xfacc15];
    for (let f = 0; f < 3; f++) {
      const burst = new THREE.Group();
      burst.visible = false;
      burst.position.set((f - 1) * 7.5, 11 + f * 1.6, -5);
      const particles = [];
      for (let i = 0; i < 26; i++) {
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 6, 6),
          new THREE.MeshBasicMaterial({ color: colors[(i + f) % colors.length], transparent: true })
        );
        burst.add(dot);
        particles.push({ mesh: dot, dir });
      }
      this.group.add(burst);
      this.fireworks.push({ group: burst, particles, age: 99, delay: f * 0.7 });
    }
  }

  showCake(visible) {
    this.cakeGroup.visible = visible;
  }

  blowOutCandles() {
    if (this.candlesBlown) return;
    this.candlesBlown = true;
    this.candleFlames.forEach((f) => (f.visible = false));
    this.smokeWisps.forEach((w) => {
      w.age = 0;
      w.mesh.material.opacity = 0.78;
    });
    this.knife.visible = true;
  }

  sliceCake() {
    if (this.cakeCut) return;
    this.cakeCut = true;
    this.cutProgress = 0;
    this.sliceWedge.visible = true;
    this.fireworks.forEach((fw, i) => {
      fw.age = -i * 0.45;
      fw.group.visible = true;
    });
  }

  reset() {
    this.candlesBlown = false;
    this.cakeCut = false;
    this.cutProgress = 0;
    this.cakeGroup.visible = false;
    this.knife.visible = false;
    this.sliceWedge.visible = false;
    this.candleFlames.forEach((f) => (f.visible = true));
    this.smokeWisps.forEach((w) => {
      w.age = 99;
      w.mesh.material.opacity = 0;
    });
    this.hearts.forEach((h) => (h.mesh.visible = false));
    this.fireworks.forEach((fw) => (fw.group.visible = false));
  }

  update(dt, t, showHearts = false) {
    // Candle flicker
    if (!this.candlesBlown) {
      this.candleFlames.forEach((f, i) => {
        f.scale.set(1, 0.85 + Math.sin(t * 18 + i * 2) * 0.25, 1);
      });
    } else {
      this.smokeWisps.forEach((w) => {
        if (w.age < 2.2) {
          w.age += dt;
          const k = w.age / 2.2;
          w.mesh.position.set(w.x + Math.sin(t * 4 + w.x) * 0.14, w.baseY + k * 1.4, w.z);
          w.mesh.scale.setScalar(0.8 + k * 1.9);
          w.mesh.material.opacity = (1 - k) * 0.65;
        }
      });
    }

    // Cake slice & wedge lift animation
    if (this.cakeCut && this.cutProgress < 1) {
      this.cutProgress = Math.min(1, this.cutProgress + dt * 0.9);
      const ease = 1 - Math.pow(1 - this.cutProgress, 3);
      this.knife.position.y = 6.6 - Math.min(1, ease * 1.6) * 2.9;
      this.sliceWedge.position.z = 0.9 + ease * 2.4;
      this.sliceWedge.position.y = 2.0 + Math.sin(ease * Math.PI) * 0.9;
    }

    // Floating hearts for Hug cutscene
    this.hearts.forEach((h) => {
      h.mesh.visible = showHearts;
      if (showHearts) {
        const y = ((t * h.speed + h.phase) % 4.5) + 0.8;
        h.mesh.position.set(Math.cos(h.angle + t * 0.6) * 2.4, y, Math.sin(h.angle + t * 0.6) * 1.4 + 2.2);
        h.mesh.rotation.y = t * 2;
      }
    });

    // Fireworks loop after cake cut
    this.fireworks.forEach((fw) => {
      if (!this.cakeCut) return;
      fw.age += dt;
      if (fw.age < 0) return;
      const cycle = fw.age % 2.4;
      const k = cycle / 2.4;
      fw.group.visible = true;
      fw.particles.forEach((p) => {
        p.mesh.position.copy(p.dir).multiplyScalar(k * 6.8);
        p.mesh.position.y -= k * k * 2.2;
        p.mesh.material.opacity = 1 - k;
      });
    });
  }
}
