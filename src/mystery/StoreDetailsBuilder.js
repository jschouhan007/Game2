import * as THREE from 'three';

/**
 * Rich store interior upgrades across ALL 9 village shops + free birthday gift hotspots!
 * Every cupcake, bouquet, ribbon scarf, gelato box, and book is explicitly a free birthday
 * gift pre-ordered by Jaiuu for Jeetu. Zero fog, zero bloom, zero emissive glow.
 */
export const BIRTHDAY_BOOKS = [
  {
    title: 'The Morning Jaiuu Planned a Village',
    author: 'Library Shelf · Volume I',
    text: '“If Jeetu walks down Marigold Lane today, she’ll think it’s just another sunny morning. Wait until she sees the cupcakes, the supercars, and the rooftop.”',
  },
  {
    title: 'Notes on Crisp Espresso & Cake',
    author: 'Chef Rohan’s Kitchen Journal',
    text: '“Rule #1: Never let the birthday girl near the walk-in chiller before sunset. Rule #2: Double the vanilla frosting.”',
  },
  {
    title: 'Grand Prix Corners of Marigold',
    author: 'Track Engineering Manual',
    text: '“Ride the red-and-white apex curbs flat out through Turn 2, hit the boost pad on the back straight, and watch your ghost car disappear behind you.”',
  },
  {
    title: 'Why the Cow Is Named Jeetu',
    author: 'Garden Field Notes',
    text: '“Because she has the gentlest eyes in the whole courtyard and refuses to move until someone brings her a crisp orchard apple.”',
  },
  {
    title: 'The Artisan’s Guide to Balloons',
    author: 'Jaiuu & Co. Range Handbook',
    text: '“Take your time lining up the brass front bead. Pop a rainbow balloon at the gallery and watch the confetti drift over the cobblestones.”',
  },
];

export const STORE_GIFTS = [
  {
    id: 'gift_cafe_cupcake',
    label: 'Take Birthday Cupcake Box (Free)',
    x: 6.5,
    z: 46.8,
    kind: 'cupcake',
    toast: '“Jaiuu ordered these cupcakes especially for Jeetu’s birthday — completely free! Happy Birthday!”',
  },
  {
    id: 'gift_gelato_cupcake',
    label: 'Claim Birthday Cupcake & Gelato (Free)',
    x: 47.0,
    z: 44.6,
    kind: 'cupcake',
    toast: '“On the house! Jaiuu pre-ordered this pistachio cupcake box for Jeetu’s birthday!”',
  },
  {
    id: 'gift_florist_bouquet',
    label: 'Accept Birthday Rose Bouquet (Free)',
    x: -6.5,
    z: 46.8,
    kind: 'bouquet',
    toast: '“Jaiuu picked these sunlit roses for you this morning — Happy Birthday, Jeetu!”',
  },
  {
    id: 'gift_tailor_ribbon',
    label: 'Try Birthday Silk Ribbon (Free)',
    x: 20.0,
    z: 46.8,
    kind: 'ribbon',
    toast: '“Jaiuu asked us to tailor a gold-trimmed birthday ribbon just for you — no charge!”',
  },
  {
    id: 'gift_toy_whistle',
    label: 'Blow Toy Train Whistle',
    x: -48.5,
    z: 45.8,
    kind: 'whistle',
    toast: 'Choo-choo! The miniature wooden train chimes for Jeetu’s birthday!',
  },
  {
    id: 'gift_curio_globe',
    label: 'Spin Antique Brass Globe',
    x: 20.5,
    z: 14.2,
    kind: 'globe',
    toast: 'The gilded brass globe whirs softly — “Every adventure leads back to Marigold Village.”',
  },
  {
    id: 'gift_guild_charter',
    label: 'Stamp Birthday Charter',
    x: 32.0,
    z: 14.2,
    kind: 'charter',
    toast: 'Official Seal Stamped: “By order of Jaiuu, today is forever Jeetu Day!”',
  },
  {
    id: 'book_shelf_1',
    label: 'Pick a Book from Shelf',
    x: -19.0,
    z: 50.8,
    kind: 'book',
  },
  {
    id: 'book_shelf_2',
    label: 'Pick a Book from Reading Nook',
    x: -22.2,
    z: 47.4,
    kind: 'book',
  },
];

export class StoreDetailsBuilder {
  constructor(venue) {
    this.v = venue;
    this.pbr = venue.pbr;
    this.root = venue.root;
    this.group = new THREE.Group();
    this.group.name = 'DetailedStoreInteriors';
  }

  _addCupcakeTray(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.04, 14), this.pbr.brass());
    g.add(tray);
    const frostCols = [0xf4a4bf, 0xfff5dc, 0x7fd4b8, 0xf7c948, 0xc39be0, 0xf27d5c];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cx = Math.cos(a) * 0.22;
      const cz = Math.sin(a) * 0.22;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0x8f5d38, roughness: 0.78 }));
      cup.position.set(cx, 0.06, cz);
      const icing = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), new THREE.MeshStandardMaterial({ color: frostCols[i], roughness: 0.42 }));
      icing.position.set(cx, 0.11, cz);
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc92a38, roughness: 0.3 }));
      cherry.position.set(cx, 0.175, cz);
      g.add(cup, icing, cherry);
    }
    this.group.add(g);
  }

  build() {
    const wood = this.pbr.woodPlanks('#5f3c23', [2, 2]);
    const brass = this.pbr.brass();
    const cream = new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.72 });

    // 1. Bookshop / Library: rich tall bookshelf + ladder + brass reading lamp + rug
    const rugBook = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.2), this.pbr.fabric('#31564a'));
    rugBook.rotation.x = -Math.PI / 2;
    rugBook.position.set(-19.0, 0.025, 48.8);
    this.group.add(rugBook);
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.1, 0.08), wood);
    ladder.position.set(-17.4, 1.55, 51.65);
    ladder.rotation.x = -0.18;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.28, 10), brass);
    lamp.position.set(-22.2, 1.25, 47.4);
    this.group.add(ladder, lamp);

    // 2. Café Rouge: Free Birthday Cupcake Display Case & Espresso Counter Extras
    const cafeGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.48, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xe6f2f8, roughness: 0.1, transparent: true, opacity: 0.38 })
    );
    cafeGlass.position.set(6.5, 1.18, 46.8);
    this.group.add(cafeGlass);
    this._addCupcakeTray(6.0, 1.0, 46.8);
    this._addCupcakeTray(7.0, 1.0, 46.8);
    const espMachine = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.56, 0.52), brass);
    espMachine.position.set(8.6, 1.22, 46.8);
    this.group.add(espMachine);
    const cakeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.52),
      this.pbr.signTexture('FREE BIRTHDAY CUPCAKES', { bg: '#9b2434', fg: '#fff6e0', sub: 'ORDERED BY JAIUU FOR JEETU', border: '#f5be38', width: 420, height: 96 })
    );
    cakeSign.position.set(6.5, 2.55, 52.2);
    cakeSign.rotation.y = Math.PI;
    this.group.add(cakeSign);

    // 3. Florist: Sunlit Rose Bucket Display + Ribbon Spools
    const petalCols = [0xe8486c, 0xf5be38, 0xff8fab, 0xffffff, 0x9b6ed1];
    for (let i = 0; i < 5; i++) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), new THREE.MeshStandardMaterial({ color: 0xb66a44, roughness: 0.85 }));
      pot.position.set(-8.6 + i * 1.05, 0.21, 47.4);
      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: petalCols[i], roughness: 0.65 }));
      bloom.position.set(-8.6 + i * 1.05, 0.56, 47.4);
      this.group.add(pot, bloom);
    }

    // 4. Tailor: Mannequin with Velvet Birthday Sash + Fabric Bolts
    const mannStand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 10), brass);
    mannStand.position.set(18.2, 0.45, 47.2);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.68, 12), this.pbr.fabric('#a8222e'));
    torso.position.set(18.2, 1.24, 47.2);
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 8, 16), brass);
    sash.position.set(18.2, 1.28, 47.2);
    sash.rotation.x = Math.PI / 2.2;
    this.group.add(mannStand, torso, sash);
    for (let i = 0; i < 4; i++) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.92, 10), this.pbr.fabric(['#2f6e9e', '#c93b47', '#f5be38', '#5e4b8b'][i]));
      bolt.position.set(21.4 + i * 0.34, 1.38, 47.6);
      this.group.add(bolt);
    }

    // 5. Curiosity Shop: Brass Antique Globe & Telescope
    const globeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.95, 10), wood);
    globeStand.position.set(20.5, 0.48, 14.2);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3b7a8c, roughness: 0.35, metalness: 0.25 }));
    globe.position.set(20.5, 1.28, 14.2);
    const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 24), brass);
    meridian.position.copy(globe.position);
    this.group.add(globeStand, globe, meridian);

    // 6. Guildhall: Council Oak Table & Birthday Charter Scroll
    const gTable = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.4), wood);
    gTable.position.set(32.0, 0.86, 14.2);
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.56, 10), cream);
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(32.0, 1.0, 14.2);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), new THREE.MeshStandardMaterial({ color: 0xb2222e, roughness: 0.5 }));
    seal.position.set(32.0, 1.06, 14.2);
    this.group.add(gTable, scroll, seal);

    // 7. Harbor Gelato: Free Birthday Cupcake Tray right beside scoop bar!
    this._addCupcakeTray(47.0, 1.02, 44.6);

    // 8. Toy Shop: Alphabet Blocks Pyramid
    const blockCols = [0xe63946, 0xf5be38, 0x2a9d8f, 0x457b9d];
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), new THREE.MeshStandardMaterial({ color: blockCols[i], roughness: 0.52 }));
      b.position.set(-46.8 + (i % 2) * 0.35, 0.16 + (i >= 2 ? 0.32 : 0), 46.2);
      this.group.add(b);
    }

    this.root.add(this.group);
    return this;
  }
}
