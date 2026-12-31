import * as THREE from 'three';
import { isClearForTree } from './worldClearance.js';

/**
 * GRAND CITY ARCHITECT
 * Builds lush, richly colored, multi-tiered signature landmarks, dense themed
 * street blocks, animated Tokyo rooftop billboards, rooftop gardens, balconies,
 * spinning AC condensers, glowing lanterns, shaded bus shelters, interactive
 * cafe seating, wishing fountains, a live ticking Clocktower Hall, architectural
 * night uplight cones, and living wildlife (swallows, butterflies, dusk fireflies)
 * across all three cities:
 *   - Little Tokyo  (Spring Sakura District)
 *   - Jaiuu's World (Southeast Asian Heritage Metropolis)
 *   - Jeetu's World (European Cobblestone Village)
 */

export const POSTCARD_VIEWPOINTS = [
  {
    id: 'tokyo',
    label: 'Little Tokyo',
    subtitle: '5-Tier Sakura Pagoda & Koi Pond',
    pos: { x: -216, y: 12.5, z: -50 },
    look: { x: -240, y: 8.5, z: -82 },
  },
  {
    id: 'jaiuu',
    label: "Jaiuu's World",
    subtitle: 'Twin Towers, Golden Dome & Lotus Plaza',
    pos: { x: 26, y: 13.5, z: -116 },
    look: { x: 8, y: 7.2, z: -158 },
  },
  {
    id: 'jeetu',
    label: "Jeetu's World",
    subtitle: 'Clocktower Hall & Market Arcade',
    pos: { x: 6, y: 10.5, z: 46 },
    look: { x: 22, y: 7.5, z: 66 },
  },
  {
    id: 'yggdrasil',
    label: 'World Tree',
    subtitle: 'Yggdrasil Sakura · Heart of Three Cities',
    pos: { x: -16, y: 30, z: 26 },
    look: { x: -68, y: 58, z: -64 },
  },
];

export class GrandCityArchitect {
  constructor(venue, scene) {
    this.v = venue;
    this.scene = scene || venue.scene;
    this.root = venue.root;

    this.group = new THREE.Group();
    this.group.name = 'GrandCityArchitect';
    this.root.add(this.group);

    this.addedColliders = [];
    this.interactiveSeats = [];
    this.interactiveFountains = [];
    this.busStops = [];

    // Shared animated & day/sunset/night material registries
    this.emissiveWindows = [];
    this.lanternMats = [];
    this.lampGlowMats = [];
    this.uplightCones = [];
    this.acFans = [];
    this.billboards = [];
    this.fountainJets = [];
    this.fountainRipples = [];
    this.wishEffects = [];
    this.clockHands = { hour: null, minute: null };
    this.lanternSways = [];

    // Wildlife
    this.birds = [];
    this.butterflies = [];
    this.fireflyPoints = null;
    this.fireflyBase = null;

    this._time = 0;
    this._nightFactor = 0; // 0 = day, 0.55 = sunset, 1.0 = night
    this._targetNight = 0;

    this._initSharedMaterials();
    this._buildLittleTokyoGrand();
    this._buildJaiuusWorldGrand();
    this._buildJeetusWorldGrand();
    this._buildBusShelters();
    this._buildWildlifeAndFireflies();
  }

  _initSharedMaterials() {
    this.stonePlinthMat = new THREE.MeshStandardMaterial({ color: 0x7e796f, roughness: 0.88 });
    this.sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xd9c3a3, roughness: 0.82 });
    this.warmPlasterMat = new THREE.MeshStandardMaterial({ color: 0xe6d3b2, roughness: 0.8 });
    this.darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b3120, roughness: 0.78 });
    this.teakMat = new THREE.MeshStandardMaterial({ color: 0x6e4226, roughness: 0.74 });
    this.cedarMat = new THREE.MeshStandardMaterial({ color: 0x8f5b38, roughness: 0.72 });
    this.kawaraMat = new THREE.MeshStandardMaterial({ color: 0x2d3a49, roughness: 0.58, metalness: 0.26 });
    this.slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x453b4e, roughness: 0.62, metalness: 0.2 });
    this.burgundyRoofMat = new THREE.MeshStandardMaterial({ color: 0x7a342b, roughness: 0.62, metalness: 0.16 });
    this.jadeRoofMat = new THREE.MeshStandardMaterial({ color: 0x2b6e52, roughness: 0.46, metalness: 0.24 });
    this.terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb85c3a, roughness: 0.72 });
    this.vermilionMat = new THREE.MeshStandardMaterial({ color: 0xc83226, roughness: 0.44, metalness: 0.12 });
    this.brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.28, metalness: 0.84 });
    this.goldDomeMat = new THREE.MeshStandardMaterial({ color: 0xe2b24a, roughness: 0.22, metalness: 0.88 });
    this.ironMat = new THREE.MeshStandardMaterial({ color: 0x283038, roughness: 0.46, metalness: 0.72 });
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x36647c, roughness: 0.14, metalness: 0.58 });
    this.skyGlassMat = new THREE.MeshStandardMaterial({
      color: 0x7ab4cc,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.66,
    });
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x2d8a9f,
      roughness: 0.12,
      metalness: 0.26,
      transparent: true,
      opacity: 0.88,
    });
    this.foliageMat = new THREE.MeshStandardMaterial({ color: 0x3f7f3c, roughness: 0.84 });
    this.foliageLightMat = new THREE.MeshStandardMaterial({ color: 0x5c9e47, roughness: 0.82 });
    this.sakuraMat = new THREE.MeshStandardMaterial({ color: 0xf4a1ba, roughness: 0.82 });
    this.flowerGoldMat = new THREE.MeshStandardMaterial({ color: 0xf2bf38, roughness: 0.78 });
    this.flowerRoseMat = new THREE.MeshStandardMaterial({ color: 0xe26a8b, roughness: 0.78 });
    this.acBodyMat = new THREE.MeshStandardMaterial({ color: 0xaab2ba, roughness: 0.48, metalness: 0.4 });
    this.acDarkMat = new THREE.MeshStandardMaterial({ color: 0x2c333a, roughness: 0.65 });

    // Auto-glowing evening windows & lanterns
    this.warmWinMat = new THREE.MeshStandardMaterial({
      color: 0xe6c382,
      emissive: 0xffb347,
      emissiveIntensity: 0.12,
      roughness: 0.28,
      metalness: 0.25,
    });
    this.emissiveWindows.push(this.warmWinMat);

    this.amberWinMat = new THREE.MeshStandardMaterial({
      color: 0xf0d295,
      emissive: 0xffa834,
      emissiveIntensity: 0.1,
      roughness: 0.32,
      metalness: 0.2,
    });
    this.emissiveWindows.push(this.amberWinMat);

    this.lanternMat = new THREE.MeshStandardMaterial({
      color: 0xf27149,
      emissive: 0xff6230,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    this.lanternMats.push(this.lanternMat);

    this.paperLanternGold = new THREE.MeshStandardMaterial({
      color: 0xf7ce74,
      emissive: 0xffb538,
      emissiveIntensity: 0.35,
      roughness: 0.42,
    });
    this.lanternMats.push(this.paperLanternGold);

    this.lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: 0xffd275,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    });
    this.lampGlowMats.push(this.lampGlowMat);
  }

  _groundFlush(obj, x, z, baseY = 0) {
    obj.position.set(x, baseY, z);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (Number.isFinite(box.min.y)) {
      obj.position.y += baseY - box.min.y;
      obj.updateMatrixWorld(true);
    }
  }

  _addCol(x, z, yaw, size, tag = 'grand', blockCam = true) {
    if (!this.v?.colliders) return;
    const c = Math.abs(Math.cos(yaw));
    const s = Math.abs(Math.sin(yaw));
    const wx = size.x * c + size.z * s;
    const wz = size.x * s + size.z * c;
    const pad = 0.14;
    const col = {
      x0: x - wx * 0.5 + pad,
      x1: x + wx * 0.5 - pad,
      z0: z - wz * 0.5 + pad,
      z1: z + wz * 0.5 - pad,
      y0: 0,
      y1: Math.max(2.2, size.y),
      blockCam: blockCam && size.y >= 3.2,
      tag: `grand_${tag}`,
    };
    this.v.colliders.push(col);
    this.addedColliders.push(col);
  }

  _addRoundCol(x, z, r, h = 2.6, tag = 'round', blockCam = false) {
    this._addCol(x, z, 0, new THREE.Vector3(r * 2, h, r * 2), tag, blockCam);
  }

  _makeSignMat(title, sub, bg, fg = '#fff7e8', border = '#e6b44b', fontFamily = 'Georgia, serif') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 148;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 148);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 136);
    ctx.fillStyle = fg;
    ctx.font = `bold 38px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 66);
    ctx.fillStyle = border;
    ctx.font = '600 21px sans-serif';
    ctx.fillText(sub, 256, 112);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.14,
      roughness: 0.42,
    });
    this.emissiveWindows.push(mat);
    return mat;
  }

  _addUplightCone(x, z, yBase, height, radius, colorHex = 0xffcf78) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 14, 1, true), mat);
    cone.position.set(x, yBase + height * 0.5, z);
    cone.rotation.x = Math.PI;
    this.group.add(cone);
    this.uplightCones.push(cone);
    return cone;
  }

  _makeAcUnit() {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.46), this.acBodyMat);
    box.position.y = 0.34;
    const grille = new THREE.Mesh(new THREE.CircleGeometry(0.24, 12), this.acDarkMat);
    grille.position.set(-0.14, 0.36, 0.24);
    const fan = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.04), this.ironMat);
    fan.position.set(-0.14, 0.36, 0.25);
    const fan2 = fan.clone();
    fan2.rotation.z = Math.PI / 2;
    const hub = new THREE.Group();
    hub.position.set(-0.14, 0.36, 0.25);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.03), this.acBodyMat);
    const b2 = b1.clone();
    b2.rotation.z = Math.PI / 2;
    hub.add(b1, b2);
    g.add(box, grille, hub);
    this.acFans.push(hub);
    return g;
  }

  _addRooftopGarden(parent, w, d, topY, style = 'sakura') {
    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 0.22, d * 0.64),
      new THREE.MeshStandardMaterial({ color: 0x4f783d, roughness: 0.92 })
    );
    soil.position.set(0, topY + 0.11, 0);
    parent.add(soil);
    // Low wooden planter curb
    const border = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.3, d * 0.68), this.teakMat);
    border.position.set(0, topY + 0.06, 0);
    parent.add(border);
    // Corner shrubs & blooms
    const flowerMat = style === 'sakura' ? this.sakuraMat : style === 'gold' ? this.flowerGoldMat : this.flowerRoseMat;
    for (const sx of [-w * 0.26, w * 0.26]) {
      for (const sz of [-d * 0.2, d * 0.2]) {
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), this.foliageLightMat);
        bush.position.set(sx, topY + 0.42, sz);
        bush.scale.set(1.2, 0.75, 1.1);
        parent.add(bush);
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flowerMat);
        bloom.position.set(sx + 0.18, topY + 0.62, sz + 0.12);
        parent.add(bloom);
      }
    }
    // Cute pergola / sun-shade frame
    const pMat = this.darkWoodMat;
    for (const px of [-1.0, 1.0]) {
      for (const pz of [-0.8, 0.8]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 0.12), pMat);
        post.position.set(px, topY + 0.88, pz);
        parent.add(post);
      }
    }
    const slats = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 2.0), this.cedarMat);
    slats.position.set(0, topY + 1.66, 0);
    parent.add(slats);
    // Spinning rooftop AC unit tucked neatly to one side
    const ac = this._makeAcUnit();
    ac.position.set(w * 0.3, topY, -d * 0.25);
    parent.add(ac);
  }

  _makeCafeSet(umbrellaHex = '#c83226', x, z, yaw = 0, label = 'Street Cafe') {
    const g = new THREE.Group();
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 16), this.warmPlasterMat);
    tableTop.position.y = 0.78;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.78, 10), this.ironMat);
    ped.position.y = 0.39;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 8), this.brassMat);
    pole.position.y = 1.15;
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.42, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: umbrellaHex, roughness: 0.72 })
    );
    umb.position.y = 2.38;
    umb.castShadow = true;
    // Two cute coffee cups on table
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.35 });
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 8), cupMat);
    cup1.position.set(0.22, 0.87, 0.1);
    const cup2 = cup1.clone();
    cup2.position.set(-0.22, 0.87, -0.1);
    g.add(tableTop, ped, pole, umb, cup1, cup2);

    // Two wrought-iron cafe chairs flanking table
    for (const sx of [-0.95, 0.95]) {
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.06, 12), this.teakMat);
      seat.position.set(sx, 0.48, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 0.46, 8), this.ironMat);
      leg.position.set(sx, 0.23, 0);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.48), this.ironMat);
      back.position.set(sx + Math.sign(sx) * 0.24, 0.72, 0);
      g.add(seat, leg, back);
    }

    g.rotation.y = yaw;
    this.group.add(g);
    this._groundFlush(g, x, z, 0.02);
    this._addRoundCol(x, z, 0.85, 1.8, 'cafe_table', false);

    // Register as interactive cafe seat!
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    this.interactiveSeats.push({
      id: `seat_${x.toFixed(0)}_${z.toFixed(0)}`,
      label,
      x,
      z,
      camOff: { x: fx * 0.35 + fz * 1.4, y: 1.55, z: fz * 0.35 - fx * 1.4 },
      look: { x: x - fx * 12, y: 1.6, z: z - fz * 12 },
    });
  }

  _makeWishingFountain(id, name, x, z, radius = 3.6, style = 'sandstone') {
    const g = new THREE.Group();
    const rimMat = style === 'lotus' ? this.brassMat : style === 'koi' ? this.stonePlinthMat : this.sandstoneMat;
    const basinMat = style === 'lotus' ? this.terracottaMat : style === 'koi' ? this.kawaraMat : this.sandstoneMat;

    // Outer stepped basin
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.35, 0.72, 20), basinMat);
    outer.position.y = 0.36;
    outer.receiveShadow = true;
    outer.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.22, 10, 24), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.72;
    const water = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.16, 20), this.waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.64;

    // Central carved pedestal & tiered bowl
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 2.2, 12), rimMat);
    stem.position.y = 1.1;
    stem.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 0.55, 0.48, 16), basinMat);
    bowl.position.y = 2.05;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), this.goldDomeMat);
    finial.position.y = 2.95;

    // Sparkling animated vertical water jet arcs
    const jetGroup = new THREE.Group();
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xbdeeff, transparent: true, opacity: 0.72 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 1.55, 6), jetMat);
      jet.position.set(Math.cos(ang) * 0.48, 2.35, Math.sin(ang) * 0.48);
      jet.rotation.z = -Math.cos(ang) * 0.38;
      jet.rotation.x = Math.sin(ang) * 0.38;
      jetGroup.add(jet);
    }
    const topJet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.05, 8), jetMat);
    topJet.position.y = 3.5;
    jetGroup.add(topJet);
    g.add(outer, rim, water, stem, bowl, finial, jetGroup);
    this.fountainJets.push(jetGroup);

    // Expanding ripple ring on water surface
    const ripMat = new THREE.MeshBasicMaterial({ color: 0xe8f9ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    const rip = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.78, 20), ripMat);
    rip.rotation.x = -Math.PI / 2;
    rip.position.y = 0.67;
    g.add(rip);
    this.fountainRipples.push({ mesh: rip, mat: ripMat, phase: x * 0.2 + z * 0.1 });

    // Lotus pads or floating rose petals
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const pad = new THREE.Mesh(
        new THREE.CircleGeometry(0.32, 10),
        style === 'koi' ? this.foliageLightMat : style === 'lotus' ? this.sakuraMat : this.foliageMat
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(Math.cos(a) * (radius * 0.62), 0.66, Math.sin(a) * (radius * 0.62));
      g.add(pad);
    }

    this.group.add(g);
    this._groundFlush(g, x, z, 0.01);
    this._addRoundCol(x, z, radius + 0.12, 2.2, `fountain_${id}`, false);

    this.interactiveFountains.push({ id, name, x, z, y: 0.68, radius });
  }

  /** Spawns a spinning gold wishing coin arc, water ripple & sparkle burst when player presses E at a fountain! */
  triggerFountainWish(fountain) {
    if (!fountain) return;
    const coinMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), coinMat);
    coin.position.set(fountain.x, 1.5, fountain.z + fountain.radius * 0.7);
    this.group.add(coin);

    const sparks = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffe680 : 0x9ef0ff }));
      sp.position.set(fountain.x, fountain.y + 0.1, fountain.z);
      sp.visible = false;
      this.group.add(sp);
      sparks.push({ mesh: sp, vx: Math.cos(a) * (1.2 + Math.random() * 1.1), vy: 2.6 + Math.random() * 1.4, vz: Math.sin(a) * (1.2 + Math.random() * 1.1) });
    }

    const burstRing = new THREE.Mesh(
      new THREE.RingGeometry(0.15, 0.34, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    burstRing.rotation.x = -Math.PI / 2;
    burstRing.position.set(fountain.x, fountain.y + 0.05, fountain.z);
    burstRing.visible = false;
    this.group.add(burstRing);

    this.wishEffects.push({
      age: 0,
      coin,
      sparks,
      burstRing,
      fx: fountain.x,
      fy: fountain.y,
      fz: fountain.z,
      splashed: false,
    });
  }

  _createAnimatedBillboard(w, h, slides) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const drawSlide = (idx) => {
      const s = slides[idx % slides.length];
      ctx.fillStyle = s.bg;
      ctx.fillRect(0, 0, 512, 256);
      // Bold crisp neon border frame
      ctx.strokeStyle = s.accent;
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 492, 236);
      ctx.fillStyle = s.accent;
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.kicker, 256, 72);
      ctx.fillStyle = '#fff9f0';
      ctx.font = 'bold 58px sans-serif';
      ctx.fillText(s.title, 256, 152);
      ctx.fillStyle = s.subColor || '#ffd98a';
      ctx.font = '600 26px sans-serif';
      ctx.fillText(s.sub, 256, 206);
      tex.needsUpdate = true;
    };
    drawSlide(0);

    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, h + 0.28, 0.24), this.ironMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    face.position.z = 0.14;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    back.position.z = -0.14;
    back.rotation.y = Math.PI;
    // Steel rooftop support struts
    for (const sx of [-w * 0.32, w * 0.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.3, 0.18), this.ironMat);
      leg.position.set(sx, -h * 0.5 - 0.55, 0);
      g.add(leg);
    }
    g.add(frame, face, back);
    this.billboards.push({ tex, ctx, slides, drawSlide, idx: 0, timer: Math.random() * 4 });
    return g;
  }

  _makeHangingLantern(x, y, z, gold = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), this.ironMat);
    cord.position.y = -0.22;
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      gold ? this.paperLanternGold : this.lanternMat
    );
    body.scale.set(0.9, 1.35, 0.9);
    body.position.y = -0.6;
    g.add(cord, body);
    this.lanternSways.push({ group: g, phase: x * 0.4 + z * 0.3 });
    return g;
  }

  /** Rich reusable multi-part building builder used across infill blocks in all 3 cities. */
  _makeLayeredBuilding({ w, h, d, wallHex, trimHex, roofHex, accentHex, style = 'tokyo', signText = '', signSub = '', rooftopGarden = false, neonSlides = null, storeys = 3 }) {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.64 });
    const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.52, metalness: 0.22 });
    const accMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.58 });

    // Stone plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.38, 0.42, d + 0.38), this.stonePlinthMat);
    plinth.position.y = 0.21;
    plinth.receiveShadow = true;
    g.add(plinth);

    // Main body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = 0.42 + h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Horizontal cornice bands per storey
    for (let s = 1; s < storeys; s++) {
      const fy = 0.42 + (h / storeys) * s;
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.2, d + 0.28), trimMat);
      band.position.y = fy;
      g.add(band);

      // Balconies & wrought-iron/wooden railings on front facade
      const bW = w * 0.68;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.14, 0.85), trimMat);
      deck.position.set(0, fy + 0.08, d * 0.5 + 0.42);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.56, 0.08), style === 'euro' ? this.ironMat : trimMat);
      rail.position.set(0, fy + 0.42, d * 0.5 + 0.82);
      g.add(deck, rail);
      // Flower boxes on balconies
      const fBox = new THREE.Mesh(new THREE.BoxGeometry(bW * 0.45, 0.22, 0.24), this.teakMat);
      fBox.position.set(-bW * 0.18, fy + 0.62, d * 0.5 + 0.86);
      const blooms = new THREE.Mesh(
        new THREE.BoxGeometry(bW * 0.42, 0.18, 0.26),
        style === 'tokyo' ? this.sakuraMat : style === 'jaiuu' ? this.flowerGoldMat : this.flowerRoseMat
      );
      blooms.position.set(-bW * 0.18, fy + 0.78, d * 0.5 + 0.86);
      g.add(fBox, blooms);
    }

    // Ground-floor awning & glass storefront
    const winW = Math.min(w - 1.2, w * 0.74);
    const storeGlass = new THREE.Mesh(new THREE.BoxGeometry(winW, 2.15, 0.12), this.warmWinMat);
    storeGlass.position.set(0, 0.42 + 1.15, d * 0.5 + 0.06);
    const awn = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.22, 1.35), accMat);
    awn.position.set(0, 3.05, d * 0.5 + 0.62);
    awn.rotation.x = 0.24;
    g.add(storeGlass, awn);

    // Upper glowing windows (front & back!)
    const cols = Math.max(2, Math.floor(w / 2.2));
    for (let s = 1; s < storeys; s++) {
      const wy = 0.42 + (h / storeys) * s + (h / storeys) * 0.46;
      for (let c = 0; c < cols; c++) {
        const wx = -w * 0.34 + (cols === 1 ? 0 : (c / (cols - 1)) * w * 0.68);
        const wm = (c + s) % 2 === 0 ? this.warmWinMat : this.amberWinMat;
        const wf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 0.1), wm);
        wf.position.set(wx, wy, d * 0.5 + 0.05);
        const wb = wf.clone();
        wb.position.z = -d * 0.5 - 0.05;
        g.add(wf, wb);
      }
    }

    // Hanging glowing lanterns under front awning
    for (const lx of [-w * 0.32, w * 0.32]) {
      g.add(this._makeHangingLantern(lx, 2.95, d * 0.5 + 1.05, style !== 'tokyo'));
    }

    // Roof silhouette tailored per city
    const rTop = 0.42 + h;
    if (rooftopGarden || neonSlides) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.28, d + 0.44), roofMat);
      slab.position.y = rTop + 0.14;
      const para = new THREE.Mesh(new THREE.BoxGeometry(w + 0.54, 0.55, d + 0.54), trimMat);
      para.position.y = rTop + 0.38;
      g.add(slab, para);
      if (rooftopGarden) {
        this._addRooftopGarden(g, w, d, rTop + 0.28, style === 'tokyo' ? 'sakura' : style === 'jaiuu' ? 'gold' : 'rose');
      }
      if (neonSlides) {
        const board = this._createAnimatedBillboard(Math.min(w * 0.9, 6.2), 2.8, neonSlides);
        board.position.set(0, rTop + 2.45, d * 0.32);
        g.add(board);
      }
    } else {
      const rH = style === 'euro' ? 3.2 : 2.35;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, rH, 4), roofMat);
      roof.position.y = rTop + rH * 0.5 - 0.1;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set((w / Math.max(w, d)) * 1.12, 1, (d / Math.max(w, d)) * 1.12);
      roof.castShadow = true;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.28, 0.42), this.brassMat);
      ridge.position.y = rTop + rH - 0.12;
      g.add(roof, ridge);
      if (style === 'euro') {
        // Charming brick chimney
        const chim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.2, 0.68), this.terracottaMat);
        chim.position.set(w * 0.28, rTop + rH * 0.65, -d * 0.15);
        g.add(chim);
      }
    }

    // Storefront fascia sign
    if (signText) {
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(w * 0.86, 4.8), 0.82),
        this._makeSignMat(signText, signSub, style === 'tokyo' ? '#1c2b3d' : style === 'jaiuu' ? '#3d2419' : '#2f2538')
      );
      board.position.set(0, 3.65, d * 0.5 + 0.12);
      g.add(board);
    }

    return g;
  }

  // ==================== 1. LITTLE TOKYO GRAND LANDMARKS & INFILL ====================
  _buildLittleTokyoGrand() {
    // 1A. Hero Landmark: 5-Tier Sakura Pagoda (-240, -82) with golden night uplights!
    const pagoda = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.35, 10.6), this.stonePlinthMat);
    plinth.position.y = 0.675;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const step = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.6, 9.2), this.stonePlinthMat);
    step.position.y = 1.65;
    pagoda.add(plinth, step);

    let cy = 1.95;
    for (let t = 0; t < 5; t++) {
      const scale = 1 - t * 0.135;
      const bw = 6.8 * scale;
      const bh = 3.0 - t * 0.22;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), this.vermilionMat);
      wall.position.y = cy + bh * 0.5;
      wall.castShadow = true;
      wall.receiveShadow = true;
      const win = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.44, bh * 0.55, bw + 0.12), this.warmWinMat);
      win.position.y = cy + bh * 0.52;
      const win2 = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.12, bh * 0.55, bw * 0.44), this.warmWinMat);
      win2.position.y = cy + bh * 0.52;
      const balc = new THREE.Mesh(new THREE.BoxGeometry(bw + 1.15, 0.32, bw + 1.15), this.darkWoodMat);
      balc.position.y = cy + 0.16;
      const eave = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.98, 1.75, 4), this.kawaraMat);
      eave.position.y = cy + bh + 0.62;
      eave.rotation.y = Math.PI / 4;
      eave.castShadow = true;
      const rimGold = new THREE.Mesh(new THREE.BoxGeometry(bw * 1.4, 0.16, bw * 1.4), this.brassMat);
      rimGold.position.y = cy + bh - 0.12;
      pagoda.add(wall, win, win2, balc, eave, rimGold);
      cy += bh + 0.95;
    }
    // Soaring golden sorin spire
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 5.2, 10), this.goldDomeMat);
    spire.position.y = cy + 2.6;
    pagoda.add(spire);
    for (let r = 0; r < 5; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38 - r * 0.04, 0.07, 6, 12), this.goldDomeMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = cy + 0.9 + r * 0.55;
      pagoda.add(ring);
    }
    this.group.add(pagoda);
    this._groundFlush(pagoda, -240, -82, 0);
    this._addCol(-240, -82, 0, new THREE.Vector3(10.6, 20, 10.6), 'sakura_pagoda');
    // Architectural night uplights framing the Pagoda
    for (const [ux, uz] of [[-246.5, -75.5], [-233.5, -75.5], [-246.5, -88.5], [-233.5, -88.5]]) {
      this._addUplightCone(ux, uz, 0.1, 14.5, 4.2, 0xffc66e);
    }

    // 1B. Koi Courtyard Wishing Fountain right south of the Pagoda (-240, -68.5)
    this._makeWishingFountain('koi', 'Sakura Koi Fountain', -240, -68.5, 3.3, 'koi');

    // 1C. Sakura Central Station Arcade (-147, -18) facing east to the express train platform
    const arc = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.45, 16.5), this.stonePlinthMat);
    base.position.y = 0.225;
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.2, 13.5), this.cedarMat);
    kiosk.position.set(-1.6, 0.45 + 2.1, 0);
    kiosk.castShadow = true;
    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 11.4), this.warmWinMat);
    glassWall.position.set(1.25, 2.1, 0);
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.0, 16.2, 14, 1, false, 0, Math.PI), this.skyGlassMat);
    vault.rotation.z = Math.PI / 2;
    vault.rotation.y = Math.PI / 2;
    vault.position.set(0, 4.5, 0);
    for (const rz of [-6.8, -2.3, 2.3, 6.8]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(5.05, 0.18, 6, 16, Math.PI), this.ironMat);
      rib.position.set(0, 4.5, rz);
      arc.add(rib);
    }
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 1.4),
      this._makeSignMat('SAKURA STATION ARCADE', 'EXPRESS PLATFORM · COFFEE · GIFTS', '#1e324a', '#fff8ec', '#f2a438', 'sans-serif')
    );
    sign.position.set(5.2, 4.7, 0);
    sign.rotation.y = Math.PI / 2;
    arc.add(base, kiosk, glassWall, vault, sign);
    this.group.add(arc);
    this._groundFlush(arc, -147, -18, 0);
    this._addCol(-147, -18, 0, new THREE.Vector3(6.2, 5.2, 14.0), 'tokyo_arcade');

    // 1D. Koi Garden Pavilion (-176, -84)
    const pav = new THREE.Group();
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.65, 8.2), this.teakMat);
    pBase.position.y = 0.325;
    pav.add(pBase);
    for (const sx of [-3.4, 3.4]) {
      for (const sz of [-3.4, 3.4]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.8, 10), this.vermilionMat);
        col.position.set(sx, 2.5, sz);
        pav.add(col);
      }
    }
    const pRoof = new THREE.Mesh(new THREE.ConeGeometry(6.9, 2.8, 4), this.jadeRoofMat);
    pRoof.position.y = 5.6;
    pRoof.rotation.y = Math.PI / 4;
    pRoof.castShadow = true;
    const pFin = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), this.goldDomeMat);
    pFin.position.y = 7.15;
    pav.add(pRoof, pFin, this._makeHangingLantern(0, 4.5, 0, true));
    this.group.add(pav);
    this._groundFlush(pav, -176, -84, 0);
    this._addCol(-176, -84, 0, new THREE.Vector3(7.4, 4.4, 7.4), 'koi_pavilion', false);

    // 1E. Dense Machiya & Boutique Infill Rows + Animated Neon Rooftop Billboards!
    const neonPackA = [
      { bg: '#1b1d3d', accent: '#ff70a6', kicker: 'LITTLE TOKYO', title: 'HANAMI 2026', sub: 'SPRING SAKURA SEASON' },
      { bg: '#14332a', accent: '#62e6a4', kicker: 'FRESH DAILY', title: 'MATCHA CAFE', sub: 'ICED LATTE · WAGASHI' },
      { bg: '#451a1d', accent: '#ffb74d', kicker: 'OPEN LATE', title: 'RAMEN ALLEY', sub: 'TONKOTSU · GYOZA' },
    ];
    const neonPackB = [
      { bg: '#152a45', accent: '#64d2ff', kicker: 'EXPRESS TRAIN', title: 'THREE CITIES', sub: 'TOKYO · JAIUU · JEETU' },
      { bg: '#3e2040', accent: '#ffd659', kicker: 'LEVEL UP', title: 'TOKYO ARCADE', sub: 'PRIZES · CAPSULES' },
    ];

    const tokyoBlocks = [
      { x: -269, z: 12, yaw: Math.PI / 2, w: 8.6, h: 9.8, d: 6.4, wall: 0xc97b52, trim: 0x4b3120, roof: 0x2c3b4c, acc: 0x24426b, st: 3, sign: 'KAZE HOTEL', sub: 'SPRING SUITES', garden: true },
      { x: -269, z: -2, yaw: Math.PI / 2, w: 8.2, h: 7.4, d: 6.4, wall: 0xd9a864, trim: 0x523720, roof: 0x323d46, acc: 0xa62d26, st: 2, sign: 'SORA BOOKS', sub: 'PRINTS & GIFTS' },
      { x: -269, z: -22, yaw: Math.PI / 2, w: 9.0, h: 11.2, d: 6.6, wall: 0x6f9188, trim: 0x2c3631, roof: 0x262c32, acc: 0xd97530, st: 3, sign: 'MIDORI TOWERS', sub: 'RESIDENCES', neon: neonPackA },
      { x: -269, z: -38, yaw: Math.PI / 2, w: 8.2, h: 9.2, d: 6.4, wall: 0x7388a6, trim: 0x2b323d, roof: 0x2d3a49, acc: 0xc94238, st: 3, sign: 'AOI GALLERY', sub: 'CERAMICS · ART', garden: true },
      { x: -269, z: -74, yaw: Math.PI / 2, w: 9.2, h: 9.8, d: 6.4, wall: 0xc66b4c, trim: 0x422a1e, roof: 0x2b323b, acc: 0x2b6e52, st: 3, sign: 'SAKURA INN', sub: 'GARDEN VIEW', garden: true },
      { x: -222, z: 3.5, yaw: Math.PI, w: 10.2, h: 9.6, d: 6.8, wall: 0xd4965b, trim: 0x4d3120, roof: 0x2c3b4c, acc: 0x24426b, st: 3, sign: 'TOKYO PLAZA', sub: 'FOOD HALL · TEA', neon: neonPackB },
      { x: -194, z: 3.5, yaw: Math.PI, w: 9.6, h: 9.0, d: 6.8, wall: 0xb85848, trim: 0x3b241d, roof: 0x2d3a49, acc: 0xe6a825, st: 3, sign: 'HANA MARKET', sub: 'FLOWERS · SWEETS', garden: true },
      { x: -224, z: -124, yaw: 0, w: 9.6, h: 8.4, d: 6.4, wall: 0x6f9188, trim: 0x333c39, roof: 0x2e353d, acc: 0xc83226, st: 3, sign: 'NORTH SAKURA', sub: 'BOUTIQUE FLATS', garden: true },
      { x: -190, z: -124, yaw: 0, w: 9.6, h: 8.4, d: 6.4, wall: 0xc97b52, trim: 0x4f3220, roof: 0x2b323b, acc: 0x24426b, st: 3, sign: 'KIRI COURT', sub: 'LIVING & CAFE' },
      { x: -148, z: 2, yaw: -Math.PI / 2, w: 8.2, h: 9.2, d: 6.2, wall: 0xd9a864, trim: 0x523720, roof: 0x2d3a49, acc: 0x2b6e52, st: 3, sign: 'STATION TEA', sub: 'MATCHA & BENTO', neon: neonPackA },
    ];
    tokyoBlocks.forEach((b) => {
      const m = this._makeLayeredBuilding({
        w: b.w, h: b.h, d: b.d, wallHex: b.wall, trimHex: b.trim, roofHex: b.roof, accentHex: b.acc,
        style: 'tokyo', signText: b.sign, signSub: b.sub, rooftopGarden: b.garden, neonSlides: b.neon, storeys: b.st,
      });
      m.rotation.y = b.yaw;
      this.group.add(m);
      this._groundFlush(m, b.x, b.z, 0);
      this._addCol(b.x, b.z, b.yaw, new THREE.Vector3(b.w, b.h + 1, b.d), 'tokyo_infill');
    });

    // Cozy Tokyo street cafes along Sakura Dori!
    this._makeCafeSet('#c83226', -215, 22.0, 0, 'Hanami Cafe');
    this._makeCafeSet('#24426b', -198, 37.8, Math.PI, 'Sakura Matcha Terrace');
  }

  // ==================== 2. JAIUU'S WORLD GRAND LANDMARKS & INFILL ====================
  _buildJaiuusWorldGrand() {
    // 2A. Tiered Lotus Courtyard Wishing Fountain on the ceremonial plaza (8, -132)
    this._makeWishingFountain('lotus', 'Lotus Heritage Fountain', 8, -132, 3.6, 'lotus');

    // 2B. Twin Nusantara Sky Towers connected by Glazed Sky-Bridge (106, -155)
    const twin = new THREE.Group();
    const podium = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.4, 24.5), this.sandstoneMat);
    podium.position.y = 2.2;
    podium.castShadow = true;
    podium.receiveShadow = true;
    twin.add(podium);
    const towerGlass = new THREE.MeshStandardMaterial({ color: 0x2c637e, roughness: 0.16, metalness: 0.62 });
    for (const tz of [-7.0, 7.0]) {
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(8.2, 32, 8.2), towerGlass);
      shaft.position.set(0, 4.4 + 16, tz);
      shaft.castShadow = true;
      twin.add(shaft);
      // Warm brass louver fins every 4m
      for (let fy = 7; fy <= 34; fy += 3.6) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.34, 8.6), this.brassMat);
        fin.position.set(0, fy, tz);
        twin.add(fin);
      }
      // Crown tiered pinnacle
      const crown = new THREE.Mesh(new THREE.ConeGeometry(5.6, 7.2, 4), this.jadeRoofMat);
      crown.position.set(0, 40.0, tz);
      crown.rotation.y = Math.PI / 4;
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 7.0, 8), this.goldDomeMat);
      needle.position.set(0, 45.8, tz);
      twin.add(crown, needle);
      this._addRooftopGarden(twin, 7.8, 7.8, 36.4, 'gold');
    }
    // Glazed Sky-Bridge spanning between Twin Towers!
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 7.2), this.skyGlassMat);
    bridge.position.set(0, 21.5, 0);
    const bridgeFloor = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 7.6), this.brassMat);
    bridgeFloor.position.set(0, 19.9, 0);
    twin.add(bridge, bridgeFloor);

    this.group.add(twin);
    this._groundFlush(twin, 106, -155, 0);
    this._addCol(106, -155, 0, new THREE.Vector3(11.6, 36, 24.5), 'twin_towers');
    this._addUplightCone(101, -162, 0.2, 26, 5.2, 0xffd27a);
    this._addUplightCone(101, -148, 0.2, 26, 5.2, 0xffd27a);

    // 2C. Golden-Domed Civic Heritage Hall (80, -216) — north-east greenbelt landmark
    const hall = new THREE.Group();
    const hPlinth = new THREE.Mesh(new THREE.BoxGeometry(19.5, 1.1, 14.5), this.sandstoneMat);
    hPlinth.position.y = 0.55;
    hPlinth.castShadow = true;
    const hBody = new THREE.Mesh(new THREE.BoxGeometry(17.4, 7.8, 12.6), this.warmPlasterMat);
    hBody.position.y = 1.1 + 3.9;
    hBody.castShadow = true;
    const hTrim = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.65, 13.2), this.terracottaMat);
    hTrim.position.y = 9.0;
    // Front grand colonnade pillars
    for (let px = -6.8; px <= 6.8; px += 3.4) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 7.6, 12), this.sandstoneMat);
      col.position.set(px, 4.9, 6.8);
      col.castShadow = true;
      hall.add(col);
    }
    // Glowing arched front windows
    for (const wx of [-5.2, -1.7, 1.7, 5.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.6, 0.16), this.warmWinMat);
      win.position.set(wx, 5.0, 6.32);
      hall.add(win);
    }
    // Drum + Gleaming Golden Dome + Brass Finial
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 3.4, 20), this.sandstoneMat);
    drum.position.y = 10.7;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), this.goldDomeMat);
    dome.position.y = 12.2;
    dome.castShadow = true;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 3.2, 8), this.brassMat);
    spire.position.y = 17.8;
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.3),
      this._makeSignMat("JAIUU'S CIVIC HALL", 'HERITAGE ARTS & ARCHIVES', '#3d2419', '#fff7e8', '#e5b84b')
    );
    banner.position.set(0, 8.2, 6.72);
    hall.add(hPlinth, hBody, hTrim, drum, dome, spire, banner);
    this.group.add(hall);
    this._groundFlush(hall, 80, -216, 0);
    this._addCol(80, -216, 0, new THREE.Vector3(19.5, 14, 14.5), 'civic_hall');
    this._addUplightCone(80, -206, 0.2, 18, 6.2, 0xffcc66);

    // 2D. Dense Peranakan & Tropical Colonial Street Blocks filling open lots
    const jaiuuBlocks = [
      { x: -105, z: -124, yaw: Math.PI / 2, w: 9.0, h: 10.2, d: 6.4, wall: 0xc97b4b, trim: 0x6e4226, roof: 0x2b6e52, acc: 0xd9a441, st: 3, sign: 'SPICE HOUSE', sub: 'HERITAGE MARKET', garden: true },
      { x: -105, z: -140, yaw: Math.PI / 2, w: 9.0, h: 8.6, d: 6.4, wall: 0x3b7a6c, trim: 0xdfd3bd, roof: 0x7a342b, acc: 0xd96b27, st: 3, sign: 'BATIK ATELIER', sub: 'TEXTILES · ART' },
      { x: -105, z: -170, yaw: Math.PI / 2, w: 9.2, h: 10.4, d: 6.4, wall: 0xd4a459, trim: 0x4b3120, roof: 0x2b6e52, acc: 0x9e3b33, st: 3, sign: 'PALM HOTEL', sub: 'TROPICAL SUITES', garden: true },
      { x: 26, z: -190, yaw: 0, w: 8.6, h: 9.6, d: 6.2, wall: 0xb85c3a, trim: 0xdfd3bd, roof: 0x2b6e52, acc: 0xe6b44b, st: 3, sign: 'KOPITIAM', sub: 'COFFEE & TOAST', garden: true },
      { x: 36, z: -190, yaw: 0, w: 8.2, h: 8.4, d: 6.2, wall: 0x456382, trim: 0xdfd3bd, roof: 0x7a342b, acc: 0xd9a441, st: 3, sign: 'JADE ARCADE', sub: 'SHOPS · TEA' },
      { x: -24, z: -190, yaw: 0, w: 8.8, h: 9.8, d: 6.2, wall: 0x2b6e52, trim: 0xdfd3bd, roof: 0x7a342b, acc: 0xf0be4a, st: 3, sign: 'TEAK HOUSE', sub: 'CRAFTS · DINING', garden: true },
      { x: 44, z: -134, yaw: -Math.PI / 2, w: 8.2, h: 9.2, d: 6.0, wall: 0xc97b4b, trim: 0x4b3120, roof: 0x2b6e52, acc: 0xd9a441, st: 3, sign: 'SATAY COURT', sub: 'STREET GRILL' },
      { x: -26, z: -134, yaw: Math.PI / 2, w: 8.2, h: 8.8, d: 6.0, wall: 0x9e3b33, trim: 0xdfd3bd, roof: 0x2d3a49, acc: 0xe5b84b, st: 3, sign: 'ROYAL BAKERY', sub: 'CAKES & PASTRY' },
      { x: -78, z: -222, yaw: 0, w: 9.8, h: 9.2, d: 6.6, wall: 0xd4a459, trim: 0x4b3120, roof: 0x7a342b, acc: 0x2b6e52, st: 3, sign: 'NORTH LODGE', sub: 'TERRACE SUITES', garden: true },
    ];
    jaiuuBlocks.forEach((b) => {
      const m = this._makeLayeredBuilding({
        w: b.w, h: b.h, d: b.d, wallHex: b.wall, trimHex: b.trim, roofHex: b.roof, accentHex: b.acc,
        style: 'jaiuu', signText: b.sign, signSub: b.sub, rooftopGarden: b.garden, storeys: b.st,
      });
      m.rotation.y = b.yaw;
      this.group.add(m);
      this._groundFlush(m, b.x, b.z, 0);
      this._addCol(b.x, b.z, b.yaw, new THREE.Vector3(b.w, b.h + 1, b.d), 'jaiuu_infill');
    });

    // Heritage street cafes near Split Gate & Lotus Fountain
    this._makeCafeSet('#d96b27', -6, -126.5, 0, 'Royal Kopitiam Patio');
    this._makeCafeSet('#2b6e52', 14.5, -127.0, Math.PI, 'Lotus Garden Cafe');
  }

  // ==================== 3. JEETU'S WORLD GRAND LANDMARKS & INFILL ====================
  _buildJeetusWorldGrand() {
    // 3A. Marigold Clocktower Town Hall (28, 66) — live ticking clock hands + uplights!
    const tower = new THREE.Group();
    const hallPlinth = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.85, 11.2), this.stonePlinthMat);
    hallPlinth.position.y = 0.425;
    hallPlinth.castShadow = true;
    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(13.2, 6.2, 9.8), this.sandstoneMat);
    hallBody.position.y = 0.85 + 3.1;
    hallBody.castShadow = true;
    const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(10.0, 3.8, 4), this.burgundyRoofMat);
    hallRoof.position.y = 8.95;
    hallRoof.rotation.y = Math.PI / 4;
    hallRoof.scale.set(1.06, 1, 0.8);
    hallRoof.castShadow = true;
    // Tall square clocktower belfry shaft
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.8, 12.8, 4.8), this.warmPlasterMat);
    shaft.position.set(0, 0.85 + 11.2, 0);
    shaft.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.55, 5.35), this.terracottaMat);
    trim.position.set(0, 18.2, 0);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 5.6, 4), this.slateRoofMat);
    spire.position.set(0, 21.1, 0);
    spire.rotation.y = Math.PI / 4;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), this.goldDomeMat);
    finial.position.set(0, 24.1, 0);

    // Illuminated Clock Dial Face + Real Ticking Hands on front face (and mirrored back face)
    const dialCanvas = document.createElement('canvas');
    dialCanvas.width = 256;
    dialCanvas.height = 256;
    const dctx = dialCanvas.getContext('2d');
    dctx.fillStyle = '#fff9eb';
    dctx.beginPath();
    dctx.arc(128, 128, 118, 0, Math.PI * 2);
    dctx.fill();
    dctx.strokeStyle = '#3b2e26';
    dctx.lineWidth = 10;
    dctx.stroke();
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      dctx.beginPath();
      dctx.moveTo(128 + Math.sin(a) * 86, 128 - Math.cos(a) * 86);
      dctx.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106);
      dctx.lineWidth = h % 3 === 0 ? 7 : 4;
      dctx.stroke();
    }
    const dialTex = new THREE.CanvasTexture(dialCanvas);
    dialTex.colorSpace = THREE.SRGBColorSpace;
    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      emissiveMap: dialTex,
      emissive: new THREE.Color(0xfff1c4),
      emissiveIntensity: 0.2,
      roughness: 0.32,
    });
    this.emissiveWindows.push(dialMat);

    const makeClockFace = (rotY, ox, oz) => {
      const fg = new THREE.Group();
      fg.position.set(ox, 15.2, oz);
      fg.rotation.y = rotY;
      const face = new THREE.Mesh(new THREE.CircleGeometry(1.42, 24), dialMat);
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.1, 8, 24), this.brassMat);
      fg.add(face, bezel);
      return fg;
    };
    tower.add(makeClockFace(0, 0, 2.48), makeClockFace(Math.PI, 0, -2.48));
    tower.add(makeClockFace(Math.PI / 2, 2.48, 0), makeClockFace(-Math.PI / 2, -2.48, 0));

    // Real-time ticking hour & minute hands on south & north faces
    const hHand = new THREE.Group();
    hHand.position.set(0, 15.2, -2.55);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.06), this.ironMat);
    hBar.position.y = 0.34;
    hHand.add(hBar);
    const mHand = new THREE.Group();
    mHand.position.set(0, 15.2, -2.58);
    const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.15, 0.06), this.vermilionMat);
    mBar.position.y = 0.48;
    mHand.add(mBar);
    tower.add(hHand, mHand);
    this.clockHands = { hour: hHand, minute: mHand };

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.2),
      this._makeSignMat("JEETU'S TOWN HALL", 'EST. MARIGOLD VILLAGE', '#2e2438', '#fff8ec', '#e5b84b')
    );
    sign.position.set(0, 6.2, -4.96);
    sign.rotation.y = Math.PI;
    tower.add(hallPlinth, hallBody, hallRoof, shaft, trim, spire, finial, sign);
    // Warm ground-floor arched entrance windows
    for (const wx of [-4.2, 0, 4.2]) {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.0, 0.14), this.warmWinMat);
      wMesh.position.set(wx, 2.6, -4.92);
      tower.add(wMesh);
    }

    this.group.add(tower);
    this._groundFlush(tower, 28, 66, 0);
    this._addCol(28, 66, 0, new THREE.Vector3(14.5, 20, 11.2), 'clocktower_hall');
    this._addUplightCone(28, 59, 0.2, 19, 5.5, 0xffd27a);

    // 3B. Grand Covered Market Arcade (-42, 66)
    const market = new THREE.Group();
    const mFloor = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.34, 11.5), this.sandstoneMat);
    mFloor.position.y = 0.17;
    market.add(mFloor);
    for (const sx of [-7.4, -2.5, 2.5, 7.4]) {
      for (const sz of [-5.0, 5.0]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.5, 8), this.ironMat);
        p.position.set(sx, 2.5, sz);
        p.castShadow = true;
        market.add(p);
      }
    }
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 16.8, 16, 1, false, 0, Math.PI), this.skyGlassMat);
    vault.rotation.z = Math.PI / 2;
    vault.position.set(0, 4.7, 0);
    market.add(vault);
    for (const rx of [-7.4, -2.5, 2.5, 7.4]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.18, 6, 16, Math.PI), this.ironMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(rx, 4.7, 0);
      market.add(arch);
    }
    // Colorful inside stalls
    const stallColors = [0xc83226, 0x2b6e52, 0xd9a441, 0x456382];
    for (let i = 0; i < 4; i++) {
      const sx = -5.4 + i * 3.6;
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.5), this.teakMat);
      counter.position.set(sx, 0.86, 0);
      const awn = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 1.9), new THREE.MeshStandardMaterial({ color: stallColors[i], roughness: 0.72 }));
      awn.position.set(sx, 2.65, 0);
      market.add(counter, awn, this._makeHangingLantern(sx, 3.8, 0, true));
    }
    const mSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.15),
      this._makeSignMat('MARIGOLD MARKET ARCADE', 'FLOWERS · PASTRIES · COFFEE', '#382538', '#fff8ec', '#e5b84b')
    );
    mSign.position.set(0, 5.2, -5.7);
    mSign.rotation.y = Math.PI;
    market.add(mSign);
    this.group.add(market);
    this._groundFlush(market, -42, 66, 0);
    this._addCol(-42, 66, 0, new THREE.Vector3(16.5, 4.8, 11.5), 'market_arcade', false);

    // 3C. Sandstone Town Plaza Wishing Fountain (12, 66.5)
    this._makeWishingFountain('sandstone', 'Marigold Wishing Fountain', 12, 66.5, 3.2, 'sandstone');

    // 3D. Dense European Half-Timbered & Burano-Pastel Townhouses filling open lots
    const euroBlocks = [
      { x: -64, z: 60, yaw: Math.PI, w: 8.6, h: 9.0, d: 6.2, wall: 0xe2c596, trim: 0x563928, roof: 0x7a342b, acc: 0x2b6e52, st: 3, sign: 'BRIAR BAKERY', sub: 'WARM CROISSANTS', garden: true },
      { x: -64, z: 72, yaw: 0, w: 8.6, h: 8.4, d: 6.2, wall: 0xb8545e, trim: 0xf4eee0, roof: 0x453b4e, acc: 0xe6b44b, st: 3, sign: 'ROSE APOTHECARY', sub: 'HERBS & TEAS' },
      { x: 46, z: 62, yaw: Math.PI, w: 8.8, h: 9.4, d: 6.2, wall: 0x53769c, trim: 0xf4eee0, roof: 0x7a342b, acc: 0xd9a441, st: 3, sign: 'CANAL HOTEL', sub: 'RIVERSIDE ROOMS', garden: true },
      { x: 58, z: 62, yaw: Math.PI, w: 8.8, h: 8.6, d: 6.2, wall: 0x789882, trim: 0x4f3220, roof: 0x453b4e, acc: 0xc83226, st: 3, sign: 'MEADOW BOOKS', sub: 'MAPS & NOVELS' },
      { x: 70, z: 62, yaw: Math.PI, w: 8.8, h: 9.8, d: 6.2, wall: 0xd99e5b, trim: 0x4d3120, roof: 0x7a342b, acc: 0x24426b, st: 3, sign: 'LINDEN HOUSE', sub: 'CAFE & PASTRY', garden: true },
      { x: 73, z: 18, yaw: -Math.PI / 2, w: 8.2, h: 8.8, d: 6.0, wall: 0xc97b52, trim: 0xf4eee0, roof: 0x2d3a49, acc: 0xd9a441, st: 3, sign: 'QUAY BISTRO', sub: 'FRESH GELATO' },
      { x: 73, z: 42, yaw: -Math.PI / 2, w: 8.2, h: 9.2, d: 6.0, wall: 0x5a7f9c, trim: 0xf4eee0, roof: 0x7a342b, acc: 0xe6a825, st: 3, sign: 'HARBOR INN', sub: 'BALCONY SUITES', garden: true },
      { x: -64, z: 8, yaw: 0, w: 9.0, h: 8.8, d: 6.2, wall: 0x789882, trim: 0x4f3220, roof: 0x7a342b, acc: 0xd9a441, st: 3, sign: 'WINDMILL FLATS', sub: 'NORTH TERRACE', garden: true },
    ];
    euroBlocks.forEach((b) => {
      if (!isClearForTree(b.x, b.z, 0.0) && b.z < 12) return;
      const m = this._makeLayeredBuilding({
        w: b.w, h: b.h, d: b.d, wallHex: b.wall, trimHex: b.trim, roofHex: b.roof, accentHex: b.acc,
        style: 'euro', signText: b.sign, signSub: b.sub, rooftopGarden: b.garden, storeys: b.st,
      });
      m.rotation.y = b.yaw;
      this.group.add(m);
      this._groundFlush(m, b.x, b.z, 0);
      this._addCol(b.x, b.z, b.yaw, new THREE.Vector3(b.w, b.h + 1, b.d), 'euro_infill');
    });

    // Interactive European Espresso Cafe Terraces
    this._makeCafeSet('#b83044', 12, 60.8, 0, 'Clocktower Fountain Cafe');
    this._makeCafeSet('#2b6e52', -32, 60.5, 0.25, 'Market Arcade Espresso');
  }

  // ==================== 4. SHADED BUS & ANGKOT SHELTERS ====================
  _buildBusShelters() {
    const specs = [
      { id: 'tokyo_bus', city: 'Little Tokyo', x: -208, z: 22.8, yaw: 0, roof: 0x24426b, accent: '#f2a438', label: 'SAKURA DORI STOP' },
      { id: 'jaiuu_bus', city: "Jaiuu's World", x: -20, z: -109.2, yaw: 0, roof: 0x7a342b, accent: '#e5b84b', label: 'SOUTH BLVD STOP' },
      { id: 'jeetu_bus', city: "Jeetu's World", x: -54, z: 35.8, yaw: Math.PI, roof: 0x2b6e52, accent: '#f2cf7e', label: 'VILLAGE LANE STOP' },
    ];
    specs.forEach((s) => {
      const g = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 2.2), this.stonePlinthMat);
      pad.position.y = 0.08;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 2.4), new THREE.MeshStandardMaterial({ color: s.roof, roughness: 0.55 }));
      roof.position.y = 2.65;
      roof.castShadow = true;
      const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.25, 0.1), this.skyGlassMat);
      backGlass.position.set(0, 1.38, -0.95);
      for (const px of [-2.3, 2.3]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 0.14), this.ironMat);
        post.position.set(px, 1.32, -0.95);
        g.add(post);
      }
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.52), this.teakMat);
      bench.position.set(0, 0.56, -0.52);
      const bLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.44), this.ironMat);
      bLeg1.position.set(-1.2, 0.28, -0.52);
      const bLeg2 = bLeg1.clone();
      bLeg2.position.x = 1.2;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 0.65),
        this._makeSignMat(s.label, s.city.toUpperCase(), '#1d2733', '#fff8ec', s.accent, 'sans-serif')
      );
      sign.position.set(0, 2.95, 0.9);
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.06, 0.14), this.lampGlowMat);
      lightBar.position.set(0, 2.52, 0);
      g.add(pad, roof, backGlass, bench, bLeg1, bLeg2, sign, lightBar);
      g.rotation.y = s.yaw;
      this.group.add(g);
      this._groundFlush(g, s.x, s.z, 0.02);
      this._addCol(s.x, s.z, s.yaw, new THREE.Vector3(5.0, 2.5, 1.2), `bus_${s.id}`, false);
      this.busStops.push({ id: s.id, x: s.x, z: s.z, city: s.city });
    });
  }

  // ==================== 5. BIRDS, BUTTERFLIES & DUSK FIREFLIES ====================
  _buildWildlifeAndFireflies() {
    // Circling swallows overhead around Sakura Pagoda, Jaiuu's Towers & Marigold Clocktower
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x262d36, side: THREE.DoubleSide });
    const centers = [
      { cx: -240, cy: 23, cz: -82, r: 16, spd: 0.42 },
      { cx: 8, cy: 28, cz: -177, r: 22, spd: 0.36 },
      { cx: 28, cy: 25, cz: 66, r: 17, spd: 0.46 },
    ];
    centers.forEach((c, ci) => {
      for (let i = 0; i < 4; i++) {
        const bg = new THREE.Group();
        const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), birdMat);
        wl.position.x = -0.3;
        wl.rotation.x = Math.PI / 2;
        const wr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), birdMat);
        wr.position.x = 0.3;
        wr.rotation.x = Math.PI / 2;
        bg.add(wl, wr);
        this.group.add(bg);
        this.birds.push({ group: bg, wl, wr, ...c, ang: (i / 4) * Math.PI * 2 + ci, bob: i * 1.4 });
      }
    });

    // Fluttering spring butterflies near lawns & gardens
    const bfColors = [0xffc44d, 0xf799be, 0x7be0ff, 0xfff0a6];
    const bfZones = [
      [-236, -64], [-212, -58], [-186, -74],
      [8, -124], [14, -140], [-14, -138],
      [12, 60], [-36, 58], [22, 58],
    ];
    bfZones.forEach(([bx, bz], i) => {
      const m = new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide });
      for (let k = 0; k < 2; k++) {
        const b = new THREE.Group();
        const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), m);
        l.position.x = -0.08;
        const r = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), m);
        r.position.x = 0.08;
        b.add(l, r);
        this.group.add(b);
        this.butterflies.push({
          group: b, l, r,
          bx: bx + (k - 0.5) * 4.5,
          bz: bz + (k - 0.5) * 3.0,
          phase: i * 1.3 + k * 2.1,
        });
      }
    });

    // Warm dusk/night fireflies near Koi Pond, Lotus Fountain & Sandstone Plaza Fountain
    const fCount = 84;
    const fPos = new Float32Array(fCount * 3);
    const fBase = new Float32Array(fCount * 3);
    const fCenters = [
      [-240, -68.5, 9],
      [8, -132, 11],
      [12, 66.5, 10],
    ];
    for (let i = 0; i < fCount; i++) {
      const [fx, fz, spread] = fCenters[i % fCenters.length];
      const px = fx + (Math.random() - 0.5) * spread * 2;
      const py = 0.9 + Math.random() * 2.4;
      const pz = fz + (Math.random() - 0.5) * spread * 2;
      fPos[i * 3] = fBase[i * 3] = px;
      fPos[i * 3 + 1] = fBase[i * 3 + 1] = py;
      fPos[i * 3 + 2] = fBase[i * 3 + 2] = pz;
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    const fMat = new THREE.PointsMaterial({
      color: 0xffeb7a,
      size: 0.34,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.fireflyPoints = new THREE.Points(fGeo, fMat);
    this.fireflyPoints.frustumCulled = false;
    this.fireflyBase = fBase;
    this.group.add(this.fireflyPoints);
  }

  /** Called by MysteryEngine when timeOfDay changes ('day' | 'sunset' | 'night'). */
  setTimeOfDayFactor(factor) {
    this._targetNight = THREE.MathUtils.clamp(factor, 0, 1);
  }

  update(dt) {
    this._time += dt;
    const t = this._time;

    // Smoothly blend architectural evening glow, uplight cones & fireflies
    this._nightFactor = THREE.MathUtils.damp(this._nightFactor, this._targetNight, 2.2, dt);
    const nf = this._nightFactor;

    const winEm = 0.1 + nf * 1.15;
    for (let i = 0; i < this.emissiveWindows.length; i++) {
      this.emissiveWindows[i].emissiveIntensity = winEm;
    }
    const lanEm = 0.3 + nf * 1.5;
    for (let i = 0; i < this.lanternMats.length; i++) {
      this.lanternMats[i].emissiveIntensity = lanEm;
    }
    const lampEm = 0.2 + nf * 1.9;
    for (let i = 0; i < this.lampGlowMats.length; i++) {
      this.lampGlowMats[i].emissiveIntensity = lampEm;
    }
    const coneOp = Math.max(0, (nf - 0.15) * 0.24);
    for (let i = 0; i < this.uplightCones.length; i++) {
      this.uplightCones[i].material.opacity = coneOp;
      this.uplightCones[i].visible = coneOp > 0.005;
    }

    // Live ticking Clocktower hands (reads real current clock time!)
    if (this.clockHands.hour && this.clockHands.minute) {
      const now = new Date();
      const secs = now.getSeconds() + now.getMilliseconds() / 1000;
      const mins = now.getMinutes() + secs / 60;
      const hrs = (now.getHours() % 12) + mins / 60;
      this.clockHands.minute.rotation.z = -(mins / 60) * Math.PI * 2;
      this.clockHands.hour.rotation.z = -(hrs / 12) * Math.PI * 2;
    }

    // Swaying lanterns
    for (let i = 0; i < this.lanternSways.length; i++) {
      const l = this.lanternSways[i];
      l.group.rotation.z = Math.sin(t * 1.35 + l.phase) * 0.06;
    }

    // Spinning rooftop AC fans
    for (let i = 0; i < this.acFans.length; i++) {
      this.acFans[i].rotation.z += dt * 7.5;
    }

    // Cycling animated Tokyo rooftop billboards
    for (let i = 0; i < this.billboards.length; i++) {
      const b = this.billboards[i];
      b.timer += dt;
      if (b.timer >= 4.2) {
        b.timer = 0;
        b.idx = (b.idx + 1) % b.slides.length;
        b.drawSlide(b.idx);
      }
    }

    // Animated courtyard fountain jets & concentric ripples
    for (let i = 0; i < this.fountainJets.length; i++) {
      this.fountainJets[i].scale.y = 0.92 + Math.sin(t * 4.5 + i) * 0.1;
    }
    for (let i = 0; i < this.fountainRipples.length; i++) {
      const rp = this.fountainRipples[i];
      const u = (t * 0.55 + rp.phase) % 1;
      rp.mesh.scale.setScalar(0.5 + u * 3.1);
      rp.mat.opacity = (1 - u) * 0.5;
    }

    // Active coin-toss wishing fountain effects
    for (let i = this.wishEffects.length - 1; i >= 0; i--) {
      const fx = this.wishEffects[i];
      fx.age += dt;
      if (fx.age < 0.55) {
        const u = fx.age / 0.55;
        fx.coin.position.y = fx.fy + 0.8 + Math.sin(u * Math.PI) * 2.1;
        fx.coin.position.z = fx.fz + (1 - u) * 2.0;
        fx.coin.rotation.x += dt * 16;
      } else {
        if (!fx.splashed) {
          fx.splashed = true;
          fx.coin.visible = false;
          fx.burstRing.visible = true;
          fx.sparks.forEach((s) => { s.mesh.visible = true; });
        }
        const st = fx.age - 0.55;
        const u = Math.min(1, st / 1.2);
        fx.burstRing.scale.setScalar(1 + u * 7.5);
        fx.burstRing.material.opacity = (1 - u) * 0.85;
        fx.sparks.forEach((s) => {
          s.vy -= 5.8 * dt;
          s.mesh.position.x += s.vx * dt;
          s.mesh.position.y += s.vy * dt;
          s.mesh.position.z += s.vz * dt;
          s.mesh.rotation.y += dt * 6;
        });
        if (st >= 1.25) {
          this.group.remove(fx.coin, fx.burstRing);
          fx.coin.geometry.dispose();
          fx.coin.material.dispose();
          fx.burstRing.geometry.dispose();
          fx.burstRing.material.dispose();
          fx.sparks.forEach((s) => {
            this.group.remove(s.mesh);
            s.mesh.geometry.dispose();
            s.mesh.material.dispose();
          });
          this.wishEffects.splice(i, 1);
        }
      }
    }

    // Circling swallows overhead
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      b.ang += b.spd * dt;
      const nx = b.cx + Math.cos(b.ang) * b.r;
      const nz = b.cz + Math.sin(b.ang) * b.r;
      b.group.position.set(nx, b.cy + Math.sin(t * 1.6 + b.bob) * 1.3, nz);
      b.group.rotation.y = -b.ang;
      const flap = Math.sin(t * 9.5 + b.bob) * 0.55;
      b.wl.rotation.z = flap;
      b.wr.rotation.z = -flap;
      b.group.visible = nf < 0.85;
    }

    // Fluttering spring butterflies
    for (let i = 0; i < this.butterflies.length; i++) {
      const bf = this.butterflies[i];
      bf.group.position.set(
        bf.bx + Math.sin(t * 0.8 + bf.phase) * 3.4,
        1.15 + Math.sin(t * 2.1 + bf.phase) * 0.55,
        bf.bz + Math.cos(t * 0.65 + bf.phase) * 3.2
      );
      bf.group.rotation.y = Math.cos(t * 0.8 + bf.phase) * 1.2;
      const flap = Math.sin(t * 18 + bf.phase) * 0.72;
      bf.l.rotation.y = flap;
      bf.r.rotation.y = -flap;
      bf.group.visible = nf < 0.75;
    }

    // Dusk / night fireflies drifting around water features
    if (this.fireflyPoints && this.fireflyBase) {
      const fOp = Math.max(0, (nf - 0.25) * 1.25);
      this.fireflyPoints.material.opacity = fOp;
      this.fireflyPoints.visible = fOp > 0.01;
      if (this.fireflyPoints.visible) {
        const attr = this.fireflyPoints.geometry.getAttribute('position');
        const arr = attr.array;
        const base = this.fireflyBase;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] = base[i] + Math.sin(t * 0.7 + i) * 1.2;
          arr[i + 1] = base[i + 1] + Math.sin(t * 1.15 + i * 0.5) * 0.6;
          arr[i + 2] = base[i + 2] + Math.cos(t * 0.62 + i) * 1.2;
        }
        attr.needsUpdate = true;
      }
    }
  }

  dispose() {
    if (this.v?.colliders && this.addedColliders.length > 0) {
      const rem = new Set(this.addedColliders);
      this.v.colliders = this.v.colliders.filter((c) => !rem.has(c));
    }
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          if (m.emissiveMap) m.emissiveMap.dispose();
          m.dispose?.();
        });
      }
    });
    this.root.remove(this.group);
  }
}
